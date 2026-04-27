document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const loginBtn = document.getElementById('loginBtn');

    if(!loginForm) return;

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData(loginForm);
        const data = Object.fromEntries(formData.entries());
        
        loginBtn.disabled = true;
        loginBtn.innerText = "Kontrol Ediliyor...";

        try {
            console.log("Giriş denemesi:", data.identifier);
            const user = await window.loginUser(data.identifier, data.password);
            
            if(user) {
                console.log("Giriş başarılı, rol:", user.role);
                window.saveUser(user);
                
                window.customAlert("Giriş Başarılı! Yönlendiriliyorsunuz...", () => {
                    if(user.role === 'ROLE_ADMIN') {
                        window.location.href = 'admin.html';
                    } else if(user.role === 'ROLE_SHOP') {
                        window.location.href = 'merchant.html';
                    } else {
                        window.location.href = 'index.html';
                    }
                });
            }
        } catch (error) {
            console.error("Giriş Hatası:", error);
            window.customAlert(error.message || "Giriş yapılamadı. Bilgilerinizi kontrol edin.");
        } finally {
            loginBtn.disabled = false;
            loginBtn.innerText = "Giriş Yap";
        }
    });
});
