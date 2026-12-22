# Antredeki resimler

The Metropolitan Museum of Art, Open Access. Müze API'sinde her beş kayıt da kamu malı olarak işaretli. Görseller yerel olarak kayıt numaralarıyla saklanır ve çevrimdışı sürüme eklenir.

- Merdiven duvarı — Ingres, [Madame Jacques-Louis Leblanc](https://www.metmuseum.org/art/collection/search/436703)
- Merdiven duvarı — Corot, [A Lane through the Trees](https://www.metmuseum.org/art/collection/search/435975)
- Üst sahanlık — Hammershøi, [Moonlight, Strandgade 30](https://www.metmuseum.org/art/collection/search/441933)
- Konsol — Ingres, [Princesse de Broglie](https://www.metmuseum.org/art/collection/search/459106)
- Abajur — Monticelli, [Flowers in a Blue Vase](https://www.metmuseum.org/art/collection/search/437148)

Konsoldaki portre `portrait.js` içinde canlanır. `public/portre-zemin.jpg` dışarıdan alınmadı ve görsel üretim aracıyla yapılmadı: `araclar/portre-zemin.py` onu aynı Ingres dosyasından (`459106.jpg`) türetir. Sol yarısında kadının arkasında kalan duvar, kanepe ve koltuk çevredeki boyadan hesaplanarak tamamlanır, sağ yarısında figürün elle çizilmiş maskesi durur. Kapanan yerler Ingres'in boyası değildir. Dosya yalnız ayrıntı değişince yeniden üretilir (`python araclar/portre-zemin.py`, Pillow, NumPy ve SciPy ister). Duruşlar yalnız oyuncu bakarken ilerler, sıradaki duruş göz kaçırılınca kurulur.

`landing.js` merdiveni, üst sahanlığı ve kilitli kapıyı kurar. `npm run test:merdiven` oyunun kendi klavyesiyle merdiveni çıkıp iner, kapıyı dener ve portrenin beş bakışını 2 ve 3 metreden, ardından konfor modunda `tmp/merdiven` altına kaydeder.

# 1950’ler salonu

Bu oda için görsel üretim aracıyla üç özgün doku sayfası hazırlandı. `salon-1950-dokular.jpg` halı, duvar kâğıdı, döşeme ve perde kumaşını içerir. `salon-1950-resimler.jpg` sera ipucunu, aile portresini, Boğaz resmini ve pencereden görünen ağaçları içerir. `salon-1950-detay.jpg` eski kâğıt, porselen desenleri ve danteli içerir. Dördüncü kişinin kesik izi oyun yüklenirken portreye işlenir. Yan duvarlarda yukarıdaki müze koleksiyonundan üç eser tekrar kullanılır.

Kumaş kıvrımları, mobilyalar, porselenler ve aydınlatma elemanları Three.js geometrisidir. Kadranlar, mektup ve aşı kayıtlarının mürekkep izleri Canvas ile çizilir. Kitaplar antredeki `volumes.gltf` modellerini kullanır. `#salon-1950` adres eki oyuncuyu doğrudan güney girişine yerleştirir.

# Dönem salonları

Bu beş salon için görsel üretim aracıyla üç doku sayfası hazırlandı. `donem-dokular.jpg` duvar, döşeme, tavan ve kumaş örneklerini içerir. `donem-tablolar.jpg` sera köşesinin üç çağını ve vapur tablosunu, `donem-baskilar.jpg` iki plak kapağını, kar manzarasını ve seranın arşiv görüntüsünü içerir. Fotoğraflarda 1950’ler salonundaki aile portresinin aynı baskısı kullanılır. Eksik kişi her oda için ayrı kesilir.

Mobilyalar, ayaklı lambalar, bilgisayar, tüplü televizyon, pikap ve telefon Three.js geometrisidir. Klavyenin Türkçe tuşları, kaset sırtları ve arşiv etiketleri Canvas ile çizilir. İkiz salonlarda aynı model, ışıklar ve çarpışma alanları birlikte döner. B6'nın tavan dizisi 30 cm kayar.

`npm run portable` ile oluşan `output/hazir/Donem-Salonlari.html` dosyasında veya `#donemler` önizlemesinde üst sıradaki 1–6 tuşları B1–B6 salonlarına götürür. Normal oyunda bu kısayollar kapalıdır.

# Görsel kontrol

`npm run test:donem` beş salonun saatlerini, tablolarını, aile fotoğraflarını ve eşyalarını yakından görüntüler. Kamera konumlarının yürünebilir olduğunu kontrol eder. Her salonda sabit pozlamayla 17 karede ortalama parlaklık değişimini ve beyaza yaklaşan alanı ölçer. `npm run test:donem -- --video` ile salon başına 64 kare alınır. Dosyalar `tmp/donem` altındadır.

`npm run test:salon` radyoyu, vitrini, kartı, çay takımını ve mektubu yakından görüntüler. Sabit pozlamada kamerayı lambanın önünden geçirirken 17 kare boyunca beyaza yaklaşan piksel sayısını ve ani değişimleri denetler. Görüntüler `tmp/salon` altına yazılır.

`npm test` yerel bir sunucuda Chrome ile on sabit kamera açısından görüntü üretir. Karşılaştırma için `tests/antre` klasöründeki referanslar kullanılır. Sonuçlar `tmp/after` altındadır. Bilinçli bir değişiklikten sonra görselleri inceleyip `npm test -- --update` komutuyla referansları yenileyebilirsin.

# Servis odaları ve geçitler

Ortak kapı kasasını `layout.js` geçit başına bir kere kurar. İki oda yalnız kendi pervazlarını ekler. `output/Odalar-duzeltme-once-sonra.jpg` iki farklı eşikteki çakışmayı, VHS oynatıcıyı, bardağı ve dolapları gösterir.

`service-kit.js` ve `service-rooms.js` atölye, revir ve pompanın malzemelerini ve nesnelerini oluşturur. Görsel üretim aracıyla hazırlanan `servis-dokular.jpg` dokuz ayrı yüzey içerir. `servis-baski.jpg` botanik ve anatomi levhalarını, pompa çizimini ve eski bir seranın arşiv fotoğrafı görünümündeki illüstrasyonunu içerir. Hareketli kadranlar, çark ve manometre `puzzles.js` içinde çalışır.

`#odalar` önizlemesinde 7 atölyeye, 8 revire, 9 pompa odasına götürür. `npm run test:odalar` yakın planları ve yerleşimi kontrol eder. `npm run test:asi` geçitlerden bulmacalara yürünebildiğini ve oyunun tamamlanabildiğini sınar.

# Sera ve oda turu

`greenhouse.js` demir çatı makaslarını, camın arkasındaki gökyüzünü, ekim tezgâhını, fideleri ve gövdelere gömülen ipuçlarını kurar. Giriş ve camların yerleri korunur. Üç gövde aynı söğüt kabuğu malzemesini kullanır. Kökler ve ipuçları kendi gövdesine bağlıdır. Kesilen gövdenin yerine kütük ve etkileşimli kutu gelir.

`output/hazir/Odalar.html` içinde üst sıradaki 1–6 salonları, 7 atölyeyi, 8 reviri, 9 pompa odasını ve 0 serayı açar. L ile oda adları gösterilir. Oyun normal başladığında doğrudan geçiş kısayolları kapalıdır.

`npm run test:odalar -- --video` 29 sabit açıdan sonra kapı, atölye, revir, pompa ve sera rotalarında 48’er kare üretir. Kamera yükseklik salınımıyla hareket ederken sabit pozlamada beyaza yakın alanı ve kareler arasındaki ortalama parlaklık farkını ölçer. Test her kamera konumunda yürünebilir alanı denetler. Kayıtlar `tmp/odalar` dizinine yazılır.
