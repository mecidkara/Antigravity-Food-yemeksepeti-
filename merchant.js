let user = window.getUser();
let merchantId = user ? user.merchantId : null;

document.addEventListener('DOMContentLoaded', async () => {
    // Eğer giriş yapılmamışsa veya dükkan sahibi değilse test için ID sor
    if (!merchantId) {
        window.customPrompt("Dükkan Sahibi Girişi Yapılmadı. Takip etmek istediğiniz Dükkan ID'sini giriniz (Örn: 1):", "1", (val) => {
            if(val) {
                merchantId = val;
                initMerchant();
            } else {
                window.location.href = 'index.html';
            }
        });
    } else {
        initMerchant();
    }

    // Çıkış Yap Butonu
    const logoutBtn = document.getElementById('logoutBtn');
    if(logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            window.customConfirm('Dükkanı kapatıp çıkış yapmak istediğinize emin misiniz?', (confirmed) => {
                if(confirmed) {
                    window.logoutUser();
                }
            });
        });
    }

    await initMerchantSettings();
    await renderMerchantMenu();
    await startLiveOrders(); // Canlı dinlemeyi başlat
});

// Ayarları Başlat
async function initMerchantSettings() {
    const restaurants = await window.getRestaurants();
    const shop = restaurants.find(r => String(r.id) === String(merchantId));
    if(shop) {
        const sidebarName = document.getElementById('sidebarMerchantName');
        if(sidebarName) sidebarName.innerText = shop.name;
        
        const mName = document.getElementById('mName');
        const mCategory = document.getElementById('mCategory');
        const mMinOrder = document.getElementById('mMinOrder');
        const mImage = document.getElementById('mImage');
        
        if(mName) mName.value = shop.name;
        if(mCategory) mCategory.value = shop.category;
        if(mMinOrder) mMinOrder.value = shop.minOrder || 0;
        if(mImage) mImage.value = shop.image || '';
    }
}

// Ayarları Kaydet
window.saveMerchantSettings = async () => {
    const mName = document.getElementById('mName').value;
    const mCategory = document.getElementById('mCategory').value;
    const mMinOrder = parseFloat(document.getElementById('mMinOrder').value);
    const mImage = document.getElementById('mImage').value;
    
    if(!mName || !mCategory || isNaN(mMinOrder)) {
        window.customAlert("Lütfen gerekli tüm alanları doldurun!");
        return;
    }

    const restaurants = await window.getRestaurants();
    const shopIndex = restaurants.findIndex(r => String(r.id) === String(merchantId));
    if(shopIndex > -1) {
        restaurants[shopIndex].name = mName;
        restaurants[shopIndex].category = mCategory;
        restaurants[shopIndex].minOrder = mMinOrder;
        restaurants[shopIndex].image = mImage;
        
        await window.saveRestaurants(restaurants);
        await initMerchantSettings();
        window.customAlert("Restoran ayarları başarıyla güncellendi!");
    }
}

// Siparişleri Canlı Yükle (onSnapshot)
let ordersUnsubscribe = null;

async function startLiveOrders() {
    const board = document.querySelector('.orders-board');
    if(!board) return;
    
    // Eğer eski bir dinleyici varsa durdur
    if (ordersUnsubscribe) ordersUnsubscribe();

    board.innerHTML = '<p style="color:white; text-align:center; width:100%;">Canlı sipariş hattı bağlanıyor...</p>';

    // Firebase Compat onSnapshot kullanımı
    ordersUnsubscribe = window.db.collection("orders")
        .where("merchantId", "==", String(merchantId))
        .onSnapshot((snapshot) => {
            board.innerHTML = '';
            const orders = [];
            snapshot.forEach((doc) => {
                orders.push({ id: doc.id, ...doc.data() });
            });

            // Zaman damgasına göre sırala (Yeni en üstte)
            orders.sort((a, b) => b.time - a.time);

            if (orders.length === 0) {
                board.innerHTML = '<p style="color:var(--text-muted); text-align:center; width:100%; padding:20px;">Henüz aktif siparişiniz bulunmamaktadır.</p>';
                return;
            }

            orders.forEach(order => {
                if (order.status === 'İptal' || order.status === 'Teslim Edildi') return;

                let statusClass = order.status === 'Yeni' ? 'new-order' : 'prep-order';
                const timeDiff = Math.floor((new Date().getTime() - order.time) / 60000);
                const timeStr = timeDiff < 1 ? 'Şimdi' : timeDiff + ' dk. önce';

                let actionButtons = '';
                if (order.status === 'Yeni') {
                    actionButtons = `
                        <button class="btn-accept" onclick="window.changeOrderStatus('${order.id}', 'Hazırlanıyor')">Onayla</button>
                        <button class="btn-reject" onclick="window.changeOrderStatus('${order.id}', 'İptal')">Reddet</button>
                    `;
                } else if (order.status === 'Hazırlanıyor') {
                    actionButtons = `<button class="btn-deliver" onclick="window.changeOrderStatus('${order.id}', 'Yolda')">Kuryeye Ver</button>`;
                } else if (order.status === 'Yolda') {
                    actionButtons = `<button class="btn-accept" style="background:#2ed573;" onclick="window.changeOrderStatus('${order.id}', 'Teslim Edildi')">Teslim Edildi</button>`;
                }

                const itemsHtml = order.items.map(i => `<li>${i.quantity || 1}x ${i.name}</li>`).join('');

                const card = document.createElement('div');
                card.className = `order-card glass-panel ${statusClass}`;
                card.innerHTML = `
                    <div class="order-header">
                        <span class="order-id">#${order.id.slice(-5)}</span>
                        <span class="time">${timeStr}</span>
                    </div>
                    <div class="order-body">
                        <p class="customer-name"><strong>${order.customerName}</strong></p>
                        <p class="address"><small>${order.address}</small></p>
                        <hr style="border: 0.5px solid rgba(255,255,255,0.1); margin: 10px 0;">
                        <ul class="food-list">${itemsHtml}</ul>
                        <p class="total-price">Toplam: <strong>₺${(order.total || 0).toFixed(2)}</strong></p>
                    </div>
                    <div class="order-actions">${actionButtons}</div>
                `;
                board.appendChild(card);
            });
        }, (error) => {
            console.error("Canlı sipariş hatası:", error);
            board.innerHTML = '<p style="color:red; text-align:center;">Bağlantı hatası!</p>';
        });
}

window.changeOrderStatus = async (orderId, newStatus) => {
    if (newStatus === 'İptal') {
        window.customConfirm("Siparişi iptal etmek istediğinize emin misiniz?", async (confirmed) => {
            if(confirmed) {
                await window.updateOrderStatus(orderId, newStatus);
                // Not: onSnapshot sayesinde renderOrdersBoard() çağırmaya gerek yok!
            }
        });
    } else {
        await window.updateOrderStatus(orderId, newStatus);
        if(newStatus === 'Yolda') window.customAlert("Sipariş kuryeye teslim edildi!");
    }
}

// Menü Geçiş (Tab) Sistemi
window.showSection = (sectionId, element) => {
    document.querySelectorAll('.content-section').forEach(sec => {
        sec.style.display = 'none';
    });
    document.getElementById(sectionId).style.display = 'block';
    document.querySelectorAll('.nav-item').forEach(nav => {
        nav.classList.remove('active');
    });
    if(element) element.classList.add('active');
}

// Render Menu
async function renderMerchantMenu() {
    const tbody = document.getElementById('merchantMenuBody');
    if(!tbody) return;
    
    tbody.innerHTML = '<tr><td colspan="5">Yükleniyor...</td></tr>';
    const restaurants = await window.getRestaurants();
    const shop = restaurants.find(r => String(r.id) === String(merchantId));
    
    tbody.innerHTML = '';
    if(!shop || !shop.menu) return;

    shop.menu.forEach(item => {
        const tr = document.createElement('tr');
        const imgHtml = item.image ? `<img src="${item.image}" style="width: 50px; height: 50px; border-radius: 8px; object-fit: cover;">` : `<div class="food-img">🍽️</div>`;
        tr.innerHTML = `
            <td>${imgHtml}</td>
            <td>${item.name}</td>
            <td>₺${(item.price || 0).toFixed(2)}</td>
            <td><span class="status-tag status-active">Satışta</span></td>
            <td>
                <button class="btn-edit" onclick="window.editMenuItem('${item.id}')">Düzenle</button>
                <button class="btn-edit" style="color:#ff4757; border-color:#ff4757;" onclick="window.deleteMenuItem('${item.id}')">Sil</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Yeni Ürün Ekle
function addMenuItem() {
    customPrompt("Yeni ürünün adını girin:", "", (name) => {
        if (!name) return;
        customPrompt("Ürünün fiyatını girin (Örn: 120.00):", "", (priceStr) => {
            const price = parseFloat(priceStr);
            if (!price || isNaN(price)) {
                customAlert("Geçersiz fiyat!");
                return;
            }
            customPrompt("Ürün açıklaması:", "", (desc) => {
                const restaurants = getRestaurants();
                const shopIndex = restaurants.findIndex(r => r.id === merchantId);
                if(shopIndex > -1) {
                    const newItem = {
                        id: Date.now(),
                        name: name,
                        desc: desc || "",
                        price: price,
                        image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=200&q=80" // Placeholder food image
                    };
                    restaurants[shopIndex].menu.push(newItem);
                    saveRestaurants(restaurants);
                    renderMerchantMenu();
                }
            });
        });
    });
}

// Ürün Düzenle
function editMenuItem(itemId) {
    const restaurants = getRestaurants();
    const shopIndex = restaurants.findIndex(r => r.id === merchantId);
    if(shopIndex > -1) {
        const menu = restaurants[shopIndex].menu;
        const itemIndex = menu.findIndex(m => m.id === itemId);
        if(itemIndex > -1) {
            const item = menu[itemIndex];
            customPrompt("Ürün adını güncelleyin:", item.name, (newName) => {
                if(newName) item.name = newName;
                customPrompt("Fiyatı güncelleyin:", item.price.toString(), (newPriceStr) => {
                    if(newPriceStr) {
                        const newPrice = parseFloat(newPriceStr);
                        if(!isNaN(newPrice)) {
                            item.price = newPrice;
                        }
                    }
                    saveRestaurants(restaurants);
                    renderMerchantMenu();
                });
            });
        }
    }
}

// Ürün Sil
function deleteMenuItem(itemId) {
    customConfirm("Bu ürünü menüden silmek istediğinize emin misiniz?", (confirmed) => {
        if(confirmed) {
            const restaurants = getRestaurants();
            const shopIndex = restaurants.findIndex(r => r.id === merchantId);
            if(shopIndex > -1) {
                restaurants[shopIndex].menu = restaurants[shopIndex].menu.filter(m => m.id !== itemId);
                saveRestaurants(restaurants);
                renderMerchantMenu();
            }
        }
    });
}
