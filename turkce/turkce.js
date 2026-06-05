document.addEventListener('DOMContentLoaded', () => {
    // Sayfadaki tüm akordeon butonlarını seç
    const accordions = document.querySelectorAll('.accordion-btn');

    accordions.forEach(btn => {
        btn.addEventListener('click', function() {
            // Tıklanan butonun hemen altındaki içeriği (.accordion-content) bul
            const content = this.nextElementSibling;
            
            // Tıklanan butonun içindeki ikonu (.accordion-icon) bul
            const icon = this.querySelector('.accordion-icon');

            // Tailwind'in 'hidden' sınıfını kaldır/ekle (İçeriği göster/gizle)
            content.classList.toggle('hidden');
            
            // Bizim yazdığımız 'rotate' sınıfını ekle/kaldır (İkonu döndür)
            icon.classList.toggle('rotate');
        });
    });
});