// --- GERİ SAYIM ARACI ---
const countdownElement = document.getElementById('countdown');

if (countdownElement) {
    const targetDate = new Date("Oct 4, 2026 10:15:00").getTime();

    const updateCountdown = setInterval(() => {
        const now = new Date().getTime();
        const distance = targetDate - now;

        const days = Math.floor(distance / (1000 * 60 * 60 * 24));
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));

        countdownElement.innerHTML = `
            <div class="bg-white/20 backdrop-blur-sm rounded-xl p-3 min-w-[80px]">
                <div class="text-3xl font-bold">${days}</div>
                <div class="text-xs uppercase tracking-wider opacity-80">Gün</div>
            </div>
            <div class="bg-white/20 backdrop-blur-sm rounded-xl p-3 min-w-[80px]">
                <div class="text-3xl font-bold">${hours}</div>
                <div class="text-xs uppercase tracking-wider opacity-80">Saat</div>
            </div>
            <div class="bg-white/20 backdrop-blur-sm rounded-xl p-3 min-w-[80px]">
                <div class="text-3xl font-bold">${minutes}</div>
                <div class="text-xs uppercase tracking-wider opacity-80">Dakika</div>
            </div>
        `;

        if (distance < 0) {
            clearInterval(updateCountdown);
            countdownElement.innerHTML = "<div class='text-2xl font-bold'>Sınav Zamanı! Başarılar!</div>";
        }
    }, 1000);
}

// --- İLERLEME TAKİBİ VE TEKRAR RADARI (1-7-30 KURALI) ---
document.addEventListener('DOMContentLoaded', () => {
    let userProgress = JSON.parse(localStorage.getItem('kpss2026_progress')) || {};

    // Eski verileri (sadece isim kaydeden sistemi) yeni akıllı formata dönüştür (Geriye dönük uyumluluk)
    Object.keys(userProgress).forEach(key => {
        if (typeof userProgress[key] === 'string') {
            userProgress[key] = {
                subject: userProgress[key],
                title: key.toUpperCase().replace('-', ' '), // Geçici İsim
                url: '#', 
                completionDate: new Date().getTime(),
                repetitionLevel: 0 // 0: 1.Gün, 1: 7.Gün, 2: 30.Gün
            };
        }
    });

    const totalTopics = {
        'turkce': 5,
        'matematik': 4,
        'tarih': 4,
        'cografya': 4,
        'vatandaslik': 3
    };

    // 1. KONU SAYFASI (Tamamlandı Butonu Mantığı)
    const completeBtn = document.getElementById('complete-btn');
    if (completeBtn) {
        const topicId = completeBtn.getAttribute('data-topic');
        const subjectId = completeBtn.getAttribute('data-subject');

        if (userProgress[topicId]) {
            setButtonCompleted(completeBtn);
        }

        completeBtn.addEventListener('click', () => {
            if (userProgress[topicId]) {
                delete userProgress[topicId]; // İşareti kaldır
                setButtonDefault(completeBtn);
            } else {
                // Sayfanın ismini ve URL'sini otomatik al
                const pageTitle = document.title.split('|')[0].trim();
                const pageUrl = window.location.pathname.split('/').slice(-2).join('/');
                
                userProgress[topicId] = {
                    subject: subjectId,
                    title: pageTitle,
                    url: pageUrl,
                    completionDate: new Date().getTime(), // Tamamlanma anı (Milisaniye)
                    repetitionLevel: 0 // İlk tekrar için sıraya girdi
                };
                setButtonCompleted(completeBtn);
            }
            localStorage.setItem('kpss2026_progress', JSON.stringify(userProgress));
        });
    }

    // 2. ANA SAYFA MANTIĞI (İlerleme Çubukları)
    Object.keys(totalTopics).forEach(subject => {
        const progressBar = document.getElementById(`progress-${subject}`);
        const progressText = document.getElementById(`progress-text-${subject}`);
        
        if (progressBar && progressText) {
            let completedCount = Object.values(userProgress).filter(item => item.subject === subject).length;
            let percentage = Math.round((completedCount / totalTopics[subject]) * 100);
            if (percentage > 100) percentage = 100;

            progressBar.style.width = `${percentage}%`;
            progressText.innerText = `%${percentage}`;
            
            if(percentage === 100) {
                progressBar.classList.remove('bg-indigo-500', 'bg-red-400', 'bg-blue-400', 'bg-amber-400', 'bg-emerald-400', 'bg-purple-400');
                progressBar.classList.add('bg-emerald-500');
            }
        }
    });

    // 3. TEKRAR RADARI (Dashboard Üzerinde)
    const radarContainer = document.getElementById('radar-container');
    if (radarContainer) {
        renderRadar();
    }

    function renderRadar() {
        radarContainer.innerHTML = ''; 
        const now = new Date().getTime();
        const ONE_DAY = 24 * 60 * 60 * 1000;
        let needsReviewCount = 0;

        const reviewTargets = [1, 7, 30]; // Gün periyotları

        Object.keys(userProgress).forEach(topicId => {
            const data = userProgress[topicId];
            
            // Eğer konu 3 tekrarı da (1, 7 ve 30) bitirdiyse radara girmez
            if (data.repetitionLevel < 3) {
                const daysElapsed = (now - data.completionDate) / ONE_DAY;
                const targetDays = reviewTargets[data.repetitionLevel];

                // Eğer geçen süre, hedef süreyi geçtiyse radarda göster
                if (daysElapsed >= targetDays) {
                    needsReviewCount++;
                    createRadarItem(topicId, data, targetDays);
                }
            }
        });

        if (needsReviewCount === 0) {
            radarContainer.innerHTML = `
                <div class="flex flex-col items-center justify-center p-6 bg-slate-50 rounded-xl border border-slate-100">
                    <i class="fa-solid fa-satellite-dish text-4xl text-slate-300 mb-3"></i>
                    <p class="text-sm font-medium text-slate-500 text-center">Radarda konu yok. Her şey kontrol altında!</p>
                </div>`;
        }
    }

    function createRadarItem(topicId, data, targetDays) {
        const div = document.createElement('div');
        div.className = "flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100 hover:border-emerald-300 transition-colors gap-4";
        
        const subjectColors = {
            'turkce': { color: 'red', icon: 'fa-book' },
            'matematik': { color: 'blue', icon: 'fa-calculator' },
            'tarih': { color: 'amber', icon: 'fa-landmark' },
            'cografya': { color: 'emerald', icon: 'fa-earth-europe' },
            'vatandaslik': { color: 'purple', icon: 'fa-scale-balanced' }
        };
        const sc = subjectColors[data.subject] || { color: 'indigo', icon: 'fa-file' };

        div.innerHTML = `
            <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-xl bg-${sc.color}-100 text-${sc.color}-500 flex items-center justify-center text-xl shrink-0">
                    <i class="fa-solid ${sc.icon}"></i>
                </div>
                <div>
                    <div class="flex flex-wrap items-center gap-2 mb-1">
                        <h4 class="text-sm font-bold text-slate-800">${data.title}</h4>
                        <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-700 animate-pulse">
                            <i class="fa-solid fa-fire mr-1"></i> ${targetDays}. Gün Tekrarı
                        </span>
                    </div>
                    <a href="${data.url}" class="text-xs text-indigo-500 font-medium hover:text-indigo-700 hover:underline inline-flex items-center">
                        Notlara Git ve Oku <i class="fa-solid fa-arrow-right ml-1"></i>
                    </a>
                </div>
            </div>
            <button onclick="window.completeReview('${topicId}')" class="w-full sm:w-auto px-4 py-2.5 bg-emerald-500 text-white text-xs font-bold rounded-lg hover:bg-emerald-600 transition-colors shadow-sm shrink-0">
                <i class="fa-solid fa-check mr-1"></i> Tekrar Ettim
            </button>
        `;
        radarContainer.appendChild(div);
    }

    // Butona tıklandığında seviyeyi atlatıp sayacı sıfırlar
    window.completeReview = function(topicId) {
        if (userProgress[topicId]) {
            userProgress[topicId].repetitionLevel += 1; 
            userProgress[topicId].completionDate = new Date().getTime(); // Bir sonraki periyot bugünden itibaren başlasın
            localStorage.setItem('kpss2026_progress', JSON.stringify(userProgress));
            renderRadar(); 
        }
    };

    function setButtonCompleted(btn) {
        btn.innerHTML = '<i class="fa-solid fa-check-circle mr-2"></i> Konu Tamamlandı';
        btn.classList.remove('bg-white', 'text-slate-600', 'border-slate-200');
        btn.classList.add('bg-emerald-50', 'text-emerald-600', 'border-emerald-200', 'shadow-sm');
    }

    function setButtonDefault(btn) {
        btn.innerHTML = '<i class="fa-regular fa-circle-check mr-2"></i> Konuyu Tamamladım Olarak İşaretle';
        btn.classList.remove('bg-emerald-50', 'text-emerald-600', 'border-emerald-200', 'shadow-sm');
        btn.classList.add('bg-white', 'text-slate-600', 'border-slate-200');
    }
});

// --- KPSS PUAN HESAPLAMA MOTORU ---
document.addEventListener('DOMContentLoaded', () => {
    const hesaplaBtn = document.getElementById('hesapla-btn');
    
    if(hesaplaBtn) {
        hesaplaBtn.addEventListener('click', () => {
            // Değerleri al (Boşsa 0 kabul et)
            const gyDogru = Number(document.getElementById('gy-dogru').value) || 0;
            const gyYanlis = Number(document.getElementById('gy-yanlis').value) || 0;
            const gkDogru = Number(document.getElementById('gk-dogru').value) || 0;
            const gkYanlis = Number(document.getElementById('gk-yanlis').value) || 0;

            // Geçerlilik kontrolü
            if ((gyDogru + gyYanlis > 60) || (gkDogru + gkYanlis > 60)) {
                alert("Hata: Bir testte doğru ve yanlış sayıları toplamı 60'ı geçemez!");
                return;
            }

            // Net hesaplama (4 yanlış 1 doğruyu götürür)
            const gyNet = gyDogru - (gyYanlis / 4);
            const gkNet = gkDogru - (gkYanlis / 4);
            const toplamNet = gyNet + gkNet;

            // Tahmini P93 Puan Hesaplama
            // KPSS önlisans sınavında genelde taban puan 48-50 arası başlar.
            // Her bir net ortalama 0.42 ile 0.45 arası puan getirir (Sınavın zorluğuna göre değişir).
            // Biz burada gerçekçi bir ortalama katsayı (0.43) kullanıyoruz.
            let puan = 0;
            if (toplamNet > 0) {
                puan = 48.5 + (toplamNet * 0.43); 
                if(puan > 100) puan = 100; // Maksimum puan 100
            }

            // Sonucu ekrana yazdır (Virgülden sonra 3 basamak)
            const sonucElement = document.getElementById('sonuc-puan');
            sonucElement.innerText = puan.toFixed(3);
            
            // Tıklama anında rakamın mavi yanıp sönmesi efekti
            sonucElement.classList.remove('text-slate-800');
            sonucElement.classList.add('text-indigo-600', 'scale-110');
            
            setTimeout(() => {
                sonucElement.classList.remove('text-indigo-600', 'scale-110');
                sonucElement.classList.add('text-slate-800');
            }, 300);
        });
    }
});

// --- KARANLIK MOD (DARK MODE) ---
document.addEventListener('DOMContentLoaded', () => {
    const darkModeBtn = document.getElementById('dark-mode-btn');
    const body = document.body;
    
    // 1. Sayfa açıldığında hafızayı kontrol et
    if (localStorage.getItem('kpss2026_theme') === 'dark') {
        body.classList.add('dark-mode');
        // Eğer buton bu sayfada varsa ikonunu güneşe çevir
        if (darkModeBtn) darkModeBtn.innerHTML = '<i class="fa-solid fa-sun text-xl text-amber-400"></i>';
    }

    // 2. Butona tıklandığında temayı değiştir
    if (darkModeBtn) {
        darkModeBtn.addEventListener('click', () => {
            body.classList.toggle('dark-mode');
            
            // Eğer karanlık mod aktif edildiyse
            if (body.classList.contains('dark-mode')) {
                localStorage.setItem('kpss2026_theme', 'dark');
                darkModeBtn.innerHTML = '<i class="fa-solid fa-sun text-xl text-amber-400"></i>';
            } else {
                // Aydınlık moda dönüldüyse
                localStorage.setItem('kpss2026_theme', 'light');
                darkModeBtn.innerHTML = '<i class="fa-solid fa-moon text-xl"></i>';
            }
        });
    }
});

// --- MOBİL MENÜ KONTROLÜ ---
document.addEventListener('DOMContentLoaded', () => {
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const sidebar = document.getElementById('sidebar');

    if (mobileMenuBtn && sidebar) {
        mobileMenuBtn.addEventListener('click', () => {
            // Butona tıklandığında sol menüyü ekrana kaydır (-translate-x-full sınıfını iptal et)
            sidebar.classList.toggle('-translate-x-full');
        });

        // Menü açıkken menü dışına (ekrana) tıklanırsa menüyü kapat
        document.addEventListener('click', (event) => {
            const isClickInsideSidebar = sidebar.contains(event.target);
            const isClickOnButton = mobileMenuBtn.contains(event.target);

            // Eğer tıklanan yer menü veya buton değilse ve menü açıksa, kapat
            if (!isClickInsideSidebar && !isClickOnButton && !sidebar.classList.contains('-translate-x-full')) {
                sidebar.classList.add('-translate-x-full');
            }
        });
    }
});