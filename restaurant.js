let shopId = "1";

document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    shopId = urlParams.get('id') || "1";
    
    let restaurants = [];
    try {
        restaurants = await window.getRestaurants();
    } catch(e) {
        console.error("Restoranlar yüklenirken hata:", e);
    }
    
    const shop = restaurants.find(r => String(r.id) === String(shopId)) || restaurants[0];

    if (shop) {
        document.getElementById('rName').innerText = shop.name;
        document.getElementById('rCategory').innerText = shop.category;
        document.getElementById('rRating').innerText = `⭐ ${shop.rating || 0}`;
        document.getElementById('rMin').innerText = `₺${shop.minOrder || 0}`;
        
        const rIconEl = document.getElementById('rIcon');
        rIconEl.innerHTML = '';
        rIconEl.style.backgroundImage = `url('${shop.image}')`;
        rIconEl.style.backgroundSize = 'cover';
        rIconEl.style.backgroundPosition = 'center';

        const menuContainer = document.getElementById('menuItems');
        menuContainer.innerHTML = '';

        if (shop.menu && Array.isArray(shop.menu)) {
            shop.menu.forEach(item => {
                const div = document.createElement('div');
                div.className = 'menu-item-card';
                div.style.display = 'flex';
                div.style.alignItems = 'center';
                div.style.gap = '15px';
                div.innerHTML = `
                    ${item.image ? `<img src="${item.image}" alt="${item.name}" style="width: 80px; height: 80px; object-fit: cover; border-radius: 8px;">` : ''}
                    <div class="item-info" style="flex:1;">
                        <h4>${item.name}</h4>
                        <p>${item.desc}</p>
                        <div class="item-price">₺${(item.price || 0).toFixed(2)}</div>
                    </div>
                    <button class="btn-add" onclick="addLocalToCart('${item.id}')">+</button>
                `;
                menuContainer.appendChild(div);
            });
        }
    }

    // Oturum Kontrolü
    const user = window.getUser();
    const navLinks = document.getElementById('navLinks');
    if (user && navLinks) {
        navLinks.innerHTML = `
            <span style="color: var(--text-muted); margin-right: 15px; font-weight: 500;">👋 Hoş geldin, ${user.name}</span>
            <a href="profile.html" class="btn-login">Profilim</a>
            <a href="cart.html" class="btn-login" id="cartNavBtn" style="background: #e67e22;">🛒 Sepet (0)</a>
            <a href="#" class="btn-register" style="background: #ff4757;" id="logoutBtn">Çıkış Yap</a>
        `;
        window.updateCartIcon();
        document.getElementById('logoutBtn').addEventListener('click', (e) => {
            e.preventDefault();
            window.logoutUser();
        });
    }

    updateCartSidebar();
});

window.addLocalToCart = async (itemId) => {
    const restaurants = await window.getRestaurants();
    const shop = restaurants.find(r => String(r.id) === String(shopId));
    if (shop && shop.menu) {
        const item = shop.menu.find(m => String(m.id) === String(itemId));
        if (item) {
            window.addToGlobalCart(shopId, item);
            updateCartSidebar();
        }
    }
}

function updateCartSidebar() {
    const cartContainer = document.getElementById('cartItems');
    const totalEl = document.getElementById('totalPrice');
    const btn = document.getElementById('btnCheckout');
    
    const globalCart = window.getCart();
    
    if (globalCart.length === 0) {
        cartContainer.innerHTML = '<p class="empty-cart">Sepetiniz şu an boş.</p>';
        totalEl.innerText = "₺0.00";
        btn.disabled = true;
        btn.innerText = "Siparişi Tamamla";
        return;
    }

    cartContainer.innerHTML = '';
    let total = 0;

    globalCart.forEach(item => {
        const itemTotal = item.price * (item.quantity || 1);
        total += itemTotal;
        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
            <span class="cart-item-name">${item.quantity || 1}x ${item.name}</span>
            <span class="cart-item-price">₺${itemTotal.toFixed(2)}</span>
        `;
        cartContainer.appendChild(div);
    });

    totalEl.innerText = `₺${total.toFixed(2)}`;
    btn.disabled = false;
    btn.innerText = "Sepete Git & Öde";
}

window.checkout = () => {
    window.location.href = 'cart.html';
}
