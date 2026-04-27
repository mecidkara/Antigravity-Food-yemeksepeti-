// Antigravity Veri Servisi (LocalStorage Versiyonu)
console.log("Antigravity: Yerel veri servisi başlatıldı (Veritabanı kaldırıldı).");

const DEFAULT_RESTAURANTS = [
    {
        id: 1,
        name: "Burger Station",
        category: "Fast Food",
        rating: 4.8,
        deliveryTime: "20-30",
        minOrder: 150,
        image: "https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=500&auto=format&fit=crop&q=60",
        menu: [
            { id: 101, name: "Antigravity Burger", price: 180, description: "Özel soslu dev burger", image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500" },
            { id: 102, name: "Çıtır Patates", price: 60, description: "Baharatlı büyük boy", image: "https://images.unsplash.com/photo-1573015613131-e39535cbeca0?w=500" }
        ]
    },
    {
        id: 2,
        name: "Sushi Zen",
        category: "Uzak Doğu",
        rating: 4.9,
        deliveryTime: "35-45",
        minOrder: 300,
        image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=500&auto=format&fit=crop&q=60",
        menu: [
            { id: 201, name: "California Roll", price: 240, description: "8 parça taze sushi", image: "https://images.unsplash.com/photo-1553621042-f6e147245754?w=500" }
        ]
    }
];

// Helper: Veriyi LocalStorage'dan al veya varsayılanı kullan
function getFromLS(key, defaultValue) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : defaultValue;
}

// Helper: Veriyi LocalStorage'a kaydet
function saveToLS(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

window.getRestaurants = async () => {
    return getFromLS('restaurants', DEFAULT_RESTAURANTS);
};

window.saveRestaurants = async (rests) => {
    saveToLS('restaurants', rests);
};

window.getCart = () => getFromLS('cart', []);
window.saveCart = (cart) => {
    saveToLS('cart', cart);
    if(window.updateCartIcon) window.updateCartIcon();
};

window.getUser = () => getFromLS('loggedInUser', null);
window.saveUser = (user) => saveToLS('loggedInUser', user);

window.getOrdersDB = async () => {
    return getFromLS('orders', []);
};

window.saveOrder = async (order) => {
    const orders = await window.getOrdersDB();
    order.id = Date.now().toString(); // Basit ID üretimi
    orders.push(order);
    saveToLS('orders', orders);
};

window.updateOrderStatus = async (orderId, newStatus) => {
    const orders = await window.getOrdersDB();
    const index = orders.findIndex(o => o.id === orderId);
    if(index !== -1) {
        orders[index].status = newStatus;
        saveToLS('orders', orders);
    }
};

window.addToGlobalCart = (restaurantId, item) => {
    let cart = window.getCart();
    let existingItem = cart.find(c => String(c.id) === String(item.id) && String(c.restaurantId) === String(restaurantId));
    if(existingItem) {
        existingItem.quantity = (existingItem.quantity || 1) + 1;
    } else {
        cart.push({ ...item, restaurantId, quantity: 1 });
    }
    window.saveCart(cart);
    if(window.customAlert) window.customAlert(item.name + " sepete eklendi!");
};

window.updateCartIcon = () => {
    const cart = window.getCart();
    const count = cart.reduce((acc, c) => acc + (c.quantity || 1), 0);
    const cartBtn = document.getElementById('cartNavBtn');
    if(cartBtn) {
        cartBtn.innerText = `🛒 Sepet (${count})`;
    }
};

window.renderUsersAdmin = async () => {
    const tbody = document.getElementById('usersTableBody');
    if(!tbody) return;
    tbody.innerHTML = '<tr><td colspan="6">Yükleniyor...</td></tr>';
    
    const users = await window.getAllUsers();
    tbody.innerHTML = '';
    
    users.forEach(u => {
        const tr = document.createElement('tr');
        const roleText = u.role === 'ROLE_ADMIN' ? 'Yönetici' : (u.role === 'ROLE_SHOP' ? 'Restoran' : 'Müşteri');
        const roleClass = u.role === 'ROLE_ADMIN' ? 'status-new' : (u.role === 'ROLE_SHOP' ? 'status-prep' : 'status-done');
        
        tr.innerHTML = `
            <td><strong>${u.name}</strong></td>
            <td>${u.email}</td>
            <td><span class="status-tag ${roleClass}">${roleText}</span></td>
            <td>${u.merchantId || '-'}</td>
            <td>${new Date(u.createdAt || Date.now()).toLocaleDateString()}</td>
            <td>
                <button class="btn-primary-small" onclick="window.customAlert('${u.name} detayları yakında.')">Detay</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
};

window.registerUser = async (email, password, userData) => {
    const users = getFromLS('users', []);
    if (users.find(u => u.name === userData.name)) {
        throw new Error("Bu kullanıcı adı zaten alınmış!");
    }
    const newUser = { ...userData, email, password, createdAt: new Date().getTime() };
    users.push(newUser);
    saveToLS('users', users);
    return newUser;
};

window.loginUser = async (identifier, password) => {
    // Sabit Admin girişi
    if (identifier === 'admin') {
        if (password === '123') {
            return { email: 'admin@antigravity.com', role: 'ROLE_ADMIN', name: 'admin' };
        } else {
            throw new Error("Admin şifresi hatalı!");
        }
    }

    // Normal kullanıcı girişi (Kullanıcı adı/Ad Soyad bazlı)
    const users = getFromLS('users', []);
    const user = users.find(u => u.name === identifier || u.email === identifier);
    
    if (user) {
        if (user.password === password) {
            return user;
        } else {
            throw new Error("Şifre hatalı!");
        }
    }
    throw new Error("Kullanıcı bulunamadı!");
};

window.logoutUser = async () => {
    localStorage.removeItem('loggedInUser');
    window.location.href = 'index.html';
};

window.getAllUsers = async () => {
    return getFromLS('users', []);
};

// --- Modal Helpers ---
window.injectCustomModal = () => {
    if(document.getElementById('customModalOverlay')) return;
    const modalHTML = `
    <style>
        .custom-modal-overlay {
            position: fixed; top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(0,0,0,0.7); backdrop-filter: blur(5px);
            display: none; align-items: center; justify-content: center; z-index: 9999;
        }
        .custom-modal-box {
            background: #1e1e2f; border: 1px solid rgba(255,255,255,0.1);
            border-radius: 12px; padding: 25px; width: 90%; max-width: 400px;
            color: #fff; box-shadow: 0 10px 40px rgba(0,0,0,0.5);
            text-align: center; font-family: 'Inter', sans-serif;
        }
        .custom-modal-text { margin-bottom: 20px; font-size: 16px; line-height: 1.5; }
        .custom-modal-input {
            width: 100%; padding: 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.2);
            background: rgba(255,255,255,0.05); color: #fff; margin-bottom: 20px;
            display: none; outline: none; box-sizing: border-box;
        }
        .custom-modal-actions { display: flex; gap: 10px; justify-content: center; }
        .custom-modal-btn {
            padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer;
            font-weight: 600; transition: background 0.3s;
        }
        .custom-modal-btn.confirm { background: #ff4757; color: white; }
        .custom-modal-btn.cancel { background: rgba(255,255,255,0.1); color: white; }
    </style>
    <div class="custom-modal-overlay" id="customModalOverlay">
        <div class="custom-modal-box">
            <div class="custom-modal-text" id="customModalText"></div>
            <input type="text" class="custom-modal-input" id="customModalInput">
            <div class="custom-modal-actions" id="customModalActions"></div>
        </div>
    </div>`;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
};

window.showCustomModal = (options) => {
    window.injectCustomModal();
    const overlay = document.getElementById('customModalOverlay');
    const textEl = document.getElementById('customModalText');
    const inputEl = document.getElementById('customModalInput');
    const actionsEl = document.getElementById('customModalActions');

    textEl.innerText = options.text;
    actionsEl.innerHTML = '';
    
    if (options.type === 'prompt') {
        inputEl.style.display = 'block';
        inputEl.value = options.defaultValue || '';
    } else {
        inputEl.style.display = 'none';
    }

    const btnConfirm = document.createElement('button');
    btnConfirm.className = 'custom-modal-btn confirm';
    btnConfirm.innerText = options.type === 'alert' ? 'Tamam' : 'Onayla';
    btnConfirm.onclick = () => { 
        overlay.style.display = 'none'; 
        if(options.callback) options.callback(options.type === 'prompt' ? inputEl.value : true);
    };

    if (options.type !== 'alert') {
        const btnCancel = document.createElement('button');
        btnCancel.className = 'custom-modal-btn cancel';
        btnCancel.innerText = 'İptal';
        btnCancel.onclick = () => { overlay.style.display = 'none'; if(options.callback) options.callback(null); };
        actionsEl.appendChild(btnCancel);
    }
    actionsEl.appendChild(btnConfirm);
    overlay.style.display = 'flex';
};

window.customAlert = (text, cb) => window.showCustomModal({ type: 'alert', text, callback: cb });
window.customConfirm = (text, cb) => window.showCustomModal({ type: 'confirm', text, callback: cb });
window.customPrompt = (text, defaultValue, cb) => window.showCustomModal({ type: 'prompt', text, defaultValue, callback: cb });

// Initial setup
document.addEventListener('DOMContentLoaded', () => {
    window.updateCartIcon();
    window.injectCustomModal();
});
