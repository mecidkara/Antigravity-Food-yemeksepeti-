document.addEventListener('DOMContentLoaded', () => {
    const registerForm = document.getElementById('registerForm');
    const submitBtn = document.getElementById('submitBtn');

    if(!registerForm) return;

    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData(registerForm);
        const data = Object.fromEntries(formData.entries());
        
        submitBtn.disabled = true;
        submitBtn.innerText = "Kayıt Yapılıyor...";

        try {
            const userData = {
                name: data.name,
                email: data.email,
                role: data.role,
                merchantId: data.role === 'ROLE_SHOP' ? 'SHOP_' + Date.now() : null,
                addresses: [data.address || ""]
            };

            // Şifreli kayıt
            const user = await window.registerUser(data.email, data.password, userData);
            window.saveUser(user);
            
            window.customAlert("Aramıza hoş geldiniz! Kaydınız başarıyla tamamlandı.", () => {
                if (user.role === 'ROLE_SHOP') {
                    window.location.href = 'merchant.html';
                } else if (user.role === 'ROLE_ADMIN') {
                    window.location.href = 'admin.html';
                } else {
                    window.location.href = 'index.html';
                }
            });
        } catch (error) {
            console.error("Kayıt Hatası:", error);
            window.customAlert(error.message || "Kayıt sırasında bir hata oluştu.");
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerText = "Kayıt Ol";
        }
    });
});
