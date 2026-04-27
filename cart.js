document.addEventListener('DOMContentLoaded', () => {
    renderCart();

    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', async () => {
            const cart = window.getCart();
            if (cart.length === 0) {
                window.customAlert("Sepetiniz boş!");
                return;
            }

            // Giriş yapılmamışsa isim sor, yapılmışsa kullanıcı adını al
            const user = window.getUser();
            let customerName = user ? user.name : null;
            let customerAddress = "";

            if (!customerName) {
                // Misafir Kullanıcıdan isim al
                customerName = await new Promise(resolve => {
                    window.customPrompt("Lütfen isminizi giriniz (Misafir Siparişi):", "Misafir", (val) => resolve(val));
                });
                if (!customerName) return; // İptal edildiyse dur
            }

            // Adres al
            customerAddress = await new Promise(resolve => {
                window.customPrompt("Teslimat adresi giriniz:", (user && user.addresses) ? (user.addresses[0] || "") : "", (val) => resolve(val));
            });
            if (!customerAddress) return;

            checkoutBtn.disabled = true;
            checkoutBtn.innerText = "Sipariş Gönderiliyor...";

            try {
                // Sepetteki ürünleri restoranlara göre grupla
                const ordersByMerchant = {};
                cart.forEach(item => {
                    if (!ordersByMerchant[item.restaurantId]) {
                        ordersByMerchant[item.restaurantId] = {
                            items: [],
                            total: 0
                        };
                    }
                    ordersByMerchant[item.restaurantId].items.push(item);
                    ordersByMerchant[item.restaurantId].total += (item.price * (item.quantity || 1));
                });

                // Her restoran için ayrı sipariş oluştur
                for (const merchantId in ordersByMerchant) {
                    const orderData = {
                        merchantId: String(merchantId),
                        customerName: customerName,
                        address: customerAddress,
                        items: ordersByMerchant[merchantId].items,
                        total: ordersByMerchant[merchantId].total,
                        status: 'Yeni',
                        time: new Date().getTime()
                    };
                    await window.saveOrder(orderData);
                }

                window.saveCart([]); // Sepeti boşalt
                window.customAlert("Siparişiniz başarıyla alındı! Dükkan sahibine iletildi.", () => {
                    window.location.href = 'index.html';
                });
            } catch (error) {
                console.error("Sipariş Hatası:", error);
                window.customAlert("Sipariş gönderilemedi: " + error.message);
            } finally {
                checkoutBtn.disabled = false;
                checkoutBtn.innerText = "Ödemeyi Tamamla";
            }
        });
    }
});

function renderCart() {
    const cart = window.getCart();
    const container = document.getElementById('cartItemsContainer');
    const totalEl = document.getElementById('cartTotalPrice');
    const checkoutBtn = document.getElementById('checkoutBtn');
    
    if(!container) return;
    container.innerHTML = '';
    
    if(!cart || cart.length === 0) {
        container.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 20px;">Sepetiniz şu an boş. Hemen lezzetleri keşfedin!</p>';
        totalEl.innerText = '₺0.00';
        if(checkoutBtn) checkoutBtn.disabled = true;
        return;
    }
    
    if(checkoutBtn) checkoutBtn.disabled = false;
    let total = 0;
    
    // Group by restaurant
    const groupedCart = {};
    cart.forEach(item => {
        if(!groupedCart[item.restaurantId]) groupedCart[item.restaurantId] = [];
        groupedCart[item.restaurantId].push(item);
    });
    
    for (let rId in groupedCart) {
        const restGroup = document.createElement('div');
        restGroup.style.marginBottom = '20px';
        restGroup.innerHTML = `<h3 style="color: var(--primary-color); border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 5px; margin-bottom: 10px;">🏪 Restoran ID: ${rId}</h3>`;
        
        groupedCart[rId].forEach((item) => {
            const itemTotal = item.price * (item.quantity || 1);
            total += itemTotal;
            
            const row = document.createElement('div');
            row.className = 'cart-item-row';
            row.innerHTML = `
                <div class="cart-item-info">
                    <strong>${item.name}</strong>
                    <small>Birim Fiyat: ₺${item.price.toFixed(2)}</small>
                </div>
                <div class="cart-item-actions">
                    <button class="qty-btn" onclick="window.updateQty('${rId}', '${item.id}', -1)">-</button>
                    <span>${item.quantity || 1}</span>
                    <button class="qty-btn" onclick="window.updateQty('${rId}', '${item.id}', 1)">+</button>
                    <span style="min-width: 80px; text-align: right; font-weight: bold;">₺${itemTotal.toFixed(2)}</span>
                    <button class="remove-btn" onclick="window.removeItem('${rId}', '${item.id}')">Sil</button>
                </div>
            `;
            restGroup.appendChild(row);
        });
        container.appendChild(restGroup);
    }
    
    totalEl.innerText = `₺${total.toFixed(2)}`;
}

window.updateQty = (rId, itemId, change) => {
    let cart = window.getCart();
    let item = cart.find(c => String(c.id) === String(itemId) && String(c.restaurantId) === String(rId));
    if(item) {
        item.quantity = (item.quantity || 1) + change;
        if(item.quantity <= 0) {
            cart = cart.filter(c => !(String(c.id) === String(itemId) && String(c.restaurantId) === String(rId)));
        }
        window.saveCart(cart);
        renderCart();
    }
}

window.removeItem = (rId, itemId) => {
    let cart = window.getCart();
    cart = cart.filter(c => !(String(c.id) === String(itemId) && String(c.restaurantId) === String(rId)));
    window.saveCart(cart);
    renderCart();
}
