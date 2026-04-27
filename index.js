document.addEventListener('DOMContentLoaded', async () => {
    const grid = document.getElementById('restaurantsGrid');
    
    // Firebase'den verileri çek (asenkron)
    let restaurants = [];
    try {
        restaurants = await window.getRestaurants();
    } catch (e) {
        console.error("Restoranlar yüklenirken hata:", e);
    }

    if(grid) {
        grid.innerHTML = ''; // Temizle
        if (restaurants.length === 0) {
            grid.innerHTML = '<p style="color:white; grid-column: 1/-1; text-align:center;">Henüz restoran eklenmemiş.</p>';
        }
        restaurants.forEach(res => {
            const card = document.createElement('div');
            card.className = 'restaurant-card';
            card.onclick = () => {
                window.location.href = `restaurant.html?id=${res.id}`;
            };

            card.innerHTML = `
                <div class="restaurant-img" style="background-image: url('${res.image}'); background-size: cover; background-position: center; border-radius: 12px 12px 0 0;"></div>
                <div class="restaurant-info">
                    <h3>${res.name}</h3>
                    <div class="restaurant-meta">
                        <span>${res.category}</span>
                        <span class="rating">⭐ ${res.rating || 0}</span>
                    </div>
                    <div class="restaurant-meta" style="margin-bottom: 20px;">
                        <span>Min: ₺${res.minOrder || 0}</span>
                        <span>30-40 dk</span>
                    </div>
                    <button class="btn-order-now">Menüyü Gör</button>
                </div>
            `;
            grid.appendChild(card);
        });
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
});
