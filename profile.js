document.addEventListener('DOMContentLoaded', () => {
    let user = window.getUser();
    if(!user) {
        window.location.href = 'login.html';
        return;
    }

    if (!user.addresses) user.addresses = [];

    document.getElementById('pName').value = user.name || "";
    document.getElementById('pEmail').value = user.email || "";
    document.getElementById('pPhone').value = user.phone || "";
    document.getElementById('avatarLetter').innerText = (user.name || "M")[0].toUpperCase();
    document.getElementById('profileTitle').innerText = user.name + " Profili";

    renderAddresses(user.addresses);

    document.getElementById('profileForm').addEventListener('submit', (e) => {
        e.preventDefault();
        user.name = document.getElementById('pName').value;
        user.email = document.getElementById('pEmail').value;
        user.phone = document.getElementById('pPhone').value;
        window.saveUser(user);
        window.customAlert("Profil başarıyla güncellendi!", () => {
            window.location.reload();
        });
    });
});

function renderAddresses(addresses) {
    const list = document.getElementById('addressList');
    if(!list) return;
    list.innerHTML = "";
    if (!addresses || addresses.length === 0) {
        list.innerHTML = "<p style='color: var(--text-muted);'>Henüz kayıtlı bir adresiniz yok.</p>";
        return;
    }

    addresses.forEach((addr, idx) => {
        const div = document.createElement('div');
        div.className = 'address-card';
        div.innerHTML = `
            <div>
                <strong>${addr.title}</strong><br>
                <small>${addr.detail}</small>
            </div>
            <button onclick="window.deleteAddress(${idx})" style="background:transparent; border:none; color:#ff4757; cursor:pointer;">Sil</button>
        `;
        list.appendChild(div);
    });
}

window.addAddress = () => {
    window.customPrompt("Adres Başlığı (Örn: Ev, İş):", "", (title) => {
        if(!title) return;
        window.customPrompt("Açık Adresiniz:", "", (detail) => {
            if(!detail) return;
            let user = window.getUser();
            if(!user.addresses) user.addresses = [];
            user.addresses.push({ title, detail });
            window.saveUser(user);
            window.location.reload();
        });
    });
}

window.deleteAddress = (idx) => {
    window.customConfirm("Bu adresi silmek istediğinize emin misiniz?", (confirmed) => {
        if(confirmed) {
            let user = window.getUser();
            user.addresses.splice(idx, 1);
            window.saveUser(user);
            window.location.reload();
        }
    });
}

window.logout = () => {
    window.customConfirm('Çıkış yapmak istediğinize emin misiniz?', (confirmed) => {
        if(confirmed) {
            window.logoutUser();
        }
    });
}
