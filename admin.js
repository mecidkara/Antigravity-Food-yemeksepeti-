document.addEventListener('DOMContentLoaded', async () => {
    // Admin yetkisi kontrolü
    const user = window.getUser();
    if (!user || user.role !== 'ROLE_ADMIN') {
        window.location.href = 'index.html';
        return;
    }

    const restaurantsList = document.getElementById('adminRestaurantsList');
    const ordersTable = document.getElementById('adminOrdersTable');

    // 1. Chart.js Grafik Kurulumu
    const ctx = document.getElementById('salesChart');
    if(ctx) {
        const context = ctx.getContext('2d');
        const gradient = context.createLinearGradient(0, 0, 0, 400);
        gradient.addColorStop(0, 'rgba(255, 165, 2, 0.5)'); 
        gradient.addColorStop(1, 'rgba(255, 165, 2, 0.0)');

        new Chart(context, {
            type: 'line',
            data: {
                labels: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cts', 'Paz'],
                datasets: [{
                    label: 'Sipariş Sayısı',
                    data: [420, 580, 450, 700, 1100, 1450, 1300],
                    borderColor: '#FFA502',
                    backgroundColor: gradient,
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: '#121212',
                    pointBorderColor: '#FFA502',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#A4B0BE' } },
                    x: { grid: { display: false }, ticks: { color: '#A4B0BE' } }
                }
            }
        });
    }

    await renderAdminDashboard();
    await renderRestaurantsAdmin();
    await renderOrdersAdmin();
    await renderUsersAdmin();
    await renderFinanceAdmin();

    // 3. Çıkış Yap Butonu
    const logoutBtn = document.getElementById('logoutBtn');
    if(logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            window.customConfirm('Sistemden çıkış yapmak istediğinize emin misiniz?', (confirmed) => {
                if(confirmed) window.logoutUser();
            });
        });
    }
});

// Admin Menü Geçiş (Tab) Sistemi
window.showAdminSection = (sectionId, element) => {
    document.querySelectorAll('.content-section').forEach(sec => sec.style.display = 'none');
    document.getElementById(sectionId).style.display = 'block';
    document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
    if(element) element.classList.add('active');
}

// ---------------------------
// RENDER FONKSİYONLARI
// ---------------------------

async function renderAdminDashboard() {
    const rests = await window.getRestaurants();
    const activeEl = document.getElementById('activeRestaurantCount');
    if(activeEl) activeEl.innerText = rests.length;

    const orders = await window.getOrdersDB();
    const tbody = document.getElementById('ordersTableBody');
    if(tbody) {
        tbody.innerHTML = '';
        orders.slice(0, 5).forEach(order => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>#${order.id.slice(-5)}</strong></td>
                <td>${order.customerName}</td>
                <td>₺${(order.total || 0).toFixed(2)}</td>
                <td><span class="status-tag status-new">${order.status}</span></td>
            `;
            tbody.appendChild(tr);
        });
    }
}

async function renderRestaurantsAdmin() {
    const tbody = document.getElementById('adminRestaurantsBody');
    if(!tbody) return;
    tbody.innerHTML = '<tr><td colspan="5">Yükleniyor...</td></tr>';
    const rests = await window.getRestaurants();
    
    tbody.innerHTML = '';
    rests.forEach(r => {
        const tr = document.createElement('tr');
        const imgHtml = r.image ? `<img src="${r.image}" style="width: 40px; height: 40px; border-radius: 8px; object-fit: cover;">` : '🍽️';
        tr.innerHTML = `
            <td>${imgHtml}</td>
            <td><strong>${r.name}</strong></td>
            <td>${r.category}</td>
            <td><span class="status-tag status-done">Aktif</span></td>
            <td>
                <button class="btn-primary-small" onclick="window.editRestaurantAdmin('${r.id}')">Düzenle</button>
                <button class="btn-primary-small" style="color:#ff4757; border-color:#ff4757;" onclick="window.deleteRestaurantAdmin('${r.id}')">Sil</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

async function renderOrdersAdmin() {
    const tbody = document.getElementById('allOrdersBody');
    if(!tbody) return;
    tbody.innerHTML = '<tr><td colspan="7">Yükleniyor...</td></tr>';
    
    const orders = await window.getOrdersDB();
    tbody.innerHTML = '';
    orders.forEach(o => {
        const tr = document.createElement('tr');
        const sClass = o.status === 'Teslim Edildi' ? 'status-done' : (o.status === 'İptal' ? 'status-new' : 'status-prep');
        const dateStr = o.time ? new Date(o.time).toLocaleString() : '-';
        tr.innerHTML = `
            <td><strong>#${o.id.slice(-5)}</strong></td>
            <td>${o.customerName}</td>
            <td>Restoran ID: ${o.merchantId}</td>
            <td>₺${(o.total || 0).toFixed(2)}</td>
            <td>${dateStr}</td>
            <td><span class="status-tag ${sClass}">${o.status}</span></td>
            <td><button class="btn-primary-small" onclick="window.customAlert('Sipariş detayı: ${o.id}')">Detay</button></td>
        `;
        tbody.appendChild(tr);
    });
}

async function renderUsersAdmin() {
    const tbody = document.getElementById('usersTableBody');
    if(!tbody) return;
    tbody.innerHTML = '<tr><td colspan="6">Yükleniyor...</td></tr>';

    const users = await window.getAllUsers();
    tbody.innerHTML = '';

    if(users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#A4B0BE;">Henüz kayıtlı kullanıcı yok.</td></tr>';
        return;
    }

    users.forEach(u => {
        const tr = document.createElement('tr');
        const roleText = u.role === 'ROLE_ADMIN' ? 'Yönetici' : (u.role === 'ROLE_SHOP' ? 'Restoran' : 'Müşteri');
        const roleClass = u.role === 'ROLE_ADMIN' ? 'status-new' : (u.role === 'ROLE_SHOP' ? 'status-prep' : 'status-done');
        tr.innerHTML = `
            <td><strong>${u.name}</strong></td>
            <td>${u.email}</td>
            <td><span class="status-tag ${roleClass}">${roleText}</span></td>
            <td>${u.merchantId || '-'}</td>
            <td>${new Date(u.createdAt || Date.now()).toLocaleDateString('tr-TR')}</td>
            <td><button class="btn-primary-small" onclick="window.customAlert('${u.name} — ${u.email}')">Detay</button></td>
        `;
        tbody.appendChild(tr);
    });
}


async function renderFinanceAdmin() {
    const tbody = document.getElementById('financeTableBody');
    if(!tbody) return;
    tbody.innerHTML = '';
    const rests = await window.getRestaurants();
    rests.forEach((r) => {
        const sales = (Math.random() * 50000 + 10000);
        const comission = sales * 0.15;
        const net = sales - comission;
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${r.name}</strong></td>
            <td>₺${sales.toFixed(2)}</td>
            <td>₺${comission.toFixed(2)}</td>
            <td><strong>₺${net.toFixed(2)}</strong></td>
            <td><button class="btn-primary-small" onclick="window.customAlert('${r.name} için ödeme talimatı verildi!')">Öde</button></td>
        `;
        tbody.appendChild(tr);
    });
}

// ---------------------------
// İŞLEM FONKSİYONLARI
// ---------------------------

window.addRestaurant = () => {
    window.customPrompt("Yeni restoranın adını girin:", "", (name) => {
        if (!name) return;
        window.customPrompt("Kategorisini girin (Örn: Kebap, Pizza):", "", async (category) => {
            if (!category) return;
            const rests = await window.getRestaurants();
            const newRest = {
                id: Date.now().toString(),
                name: name,
                category: category,
                rating: 0.0,
                minOrder: 100,
                image: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=500&q=80",
                menu: []
            };
            rests.push(newRest);
            await window.saveRestaurants(rests);
            await renderRestaurantsAdmin();
            await renderAdminDashboard();
            window.customAlert("Restoran başarıyla eklendi!");
        });
    });
}

window.editRestaurantAdmin = (rId) => {
    // Düzenleme mantığı eklenebilir
    window.customAlert("Düzenleme özelliği yakında!");
}

window.deleteRestaurantAdmin = async (rId) => {
    window.customConfirm("Bu restoranı silmek istediğinize emin misiniz?", async (confirmed) => {
        if(confirmed) {
            let rests = await window.getRestaurants();
            rests = rests.filter(r => String(r.id) !== String(rId));
            await window.saveRestaurants(rests);
            await renderRestaurantsAdmin();
            await renderAdminDashboard();
        }
    });
}
