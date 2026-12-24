# Seranın ters açısı

`public/ters-fotograf.jpg` için yerleşik OpenAI görsel üretim aracıyla iki aday üretildi ve ikincisi 1684×1080 JPEG olarak kaydedildi. Seranın ve sepya baskının örneği `public/son-fotograf.jpg`, Bahçıvan'ın görünüşü için referans ise oyundan alınmış bir önce/sonra karşılaştırmasıydı.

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

Mobilyalar, bilgisayar, tüplü televizyon ve telefon Three.js geometrisidir. Ayaklı lambalar `period-lamps.js`, pikap ve hoparlörler `period-stereo.js`, bitkiler, tüller ve su birikintisi `period-decor.js` içindedir. 1950’ler salonundaki bavullar antredeki `luggage()` modelidir. Klavyenin Türkçe tuşları, kaset sırtları ve arşiv etiketleri Canvas ile çizilir. İkiz salonlarda aynı model, ışıklar ve çarpışma alanları birlikte döner. B6'nın tavan dizisi 30 cm kayar.

`npm run portable` ile oluşan `output/hazir/Donem-Salonlari.html` dosyasında veya `#donemler` önizlemesinde üst sıradaki 1–6 tuşları B1–B6 salonlarına götürür. Normal oyunda bu kısayollar kapalıdır.

# “KASIM 94” kaseti

`kaset.jpg` içindeki oda kareleri ve derinlikleri oyunun kendi motorundan, `node kaset-atlas.mjs` ile her ışık için ayrı ayrı çıkarılır. Kişilerin önden görünüşleri aile portresinden yola çıkılarak görsel üretim aracıyla hazırlandı, arkadan görünüşleri aynı karelerden boyanarak türetildi; hepsi kurgusaldır.

Hikâyenin sahneleri `tape-scenes.js`, çizimi `tape.js`, sesi `tape-sound.js` içindedir. 1990’lar salonunun modelleri değişirse atlası yeniden üretmek yeterlidir, kişiler eski atlastan alınır. `npm run test:kaset` kaseti baştan sona oynatır ve kareleri `tmp/kaset/serit` altına yazar.

# Son fotoğraf

`son-fotograf.jpg` finalde görünen aile fotoğrafıdır. Aile, 1950’ler salonundaki portrenin kendisidir; ortadan açılan boşluktaki çocuk Gemini ile üretildi ve yalnız onun bulunduğu şerit portreye işlendi. Çocuk da ötekiler gibi kurgusaldır.

# Görsel kontrol

`npm run test:donem` beş salonun saatlerini, tablolarını, aile fotoğraflarını ve eşyalarını yakından görüntüler. Kamera konumlarının yürünebilir olduğunu kontrol eder. Her salonda sabit pozlamayla 17 karede ortalama parlaklık değişimini ve beyaza yaklaşan alanı ölçer. `npm run test:donem -- --video` ile salon başına 64 kare alınır. Dosyalar `tmp/donem` altındadır.

`npm run test:salon` radyoyu, vitrini, kartı, çay takımını ve mektubu yakından görüntüler. Sabit pozlamada kamerayı lambanın önünden geçirirken 17 kare boyunca beyaza yaklaşan piksel sayısını ve ani değişimleri denetler. Görüntüler `tmp/salon` altına yazılır.

`npm test` yerel bir sunucuda Chrome ile on sabit kamera açısından görüntü üretir. Karşılaştırma için `tests/antre` klasöründeki referanslar kullanılır. Sonuçlar `tmp/after` altındadır. Bilinçli bir değişiklikten sonra görselleri inceleyip `npm test -- --update` komutuyla referansları yenileyebilirsin.

# Servis odaları ve geçitler

Ortak kapı kasasını `layout.js` geçit başına bir kere kurar. İki oda yalnız kendi pervazlarını ekler.

`service-kit.js` ve `service-rooms.js` atölye ve pompanın malzemelerini ve nesnelerini oluşturur, revir kendi dosyalarındadır. Görsel üretim aracıyla hazırlanan `servis-dokular.jpg` dokuz ayrı yüzey içerir. `servis-baski.jpg` botanik ve anatomi levhalarını, pompa çizimini ve eski bir seranın arşiv fotoğrafı görünümündeki illüstrasyonunu içerir. Hareketli kadranlar, çark ve manometre `puzzles.js` içinde çalışır.

`fittings.js` iki odanın ortak tesisat parçalarını (perçin, cıvata, flanş, dirsek, kelepçe, vana, çark) ve üç eksenden örneklenen aşınmış metal malzemelerini tutar. Modeller `pump-models.js`, `workshop-models.js` ve `puzzle-models.js` içindedir. Sulama hattı atölyedeki besleme vanasından cam boruya, oradan seraya ve tahliyeye kadar elle izlenebilir. `water.js` döşemedeki suyu 7,5 cm'lik hücrelerde akıtır. Yansıması, oda yüklenirken bir kez alınan küp haritasından gelir.

`#odalar` önizlemesinde 7 atölyeye, 8 revire, 9 pompa odasına götürür. `npm run test:odalar` yakın planları ve yerleşimi kontrol eder. `npm run test:asi` geçitlerden bulmacalara yürünebildiğini ve oyunun tamamlanabildiğini sınar.

# Revir

`infirmary-models.js` revirin yerleşimini, dolabı, ilaç masasını, duvardaki pansuman arabasını ve radyatörü kurar. Ortadaki araba `service-rooms.js` içindeki ortak `cart` işlevinden gelir. Karyola, başucu lambası, serum ve göz kartı `infirmary-bed.js`, pencere ile arkasındaki gece `infirmary-window.js`, boya, kumaş ve metaller `infirmary-materials.js` içindedir. Yeni doku dosyası yoktur, hepsi Canvas ile çizilir.

Çarşaf, battaniye ve yastığın kıvrımları kumaş benzetiminden gelir. `node tests/revir-kumas.mjs` benzetimi birkaç dakikada çalıştırır ve sonucu `infirmary-cloth.js` dosyasına yazar; oyun yalnız sonucu yükler. Şiltenin çukurları `infirmary-mattress.js` içindedir. Orayı değiştirince benzetimi yeniden çalıştır.

`forms.js` iki odanın ortak parçalarını (pahlı levha, dirsekli boru, gönyeli çerçeve, torna, kumaş, cıvata) üretir. Bu odalarda gölge atan ışık olmadığı için `settle()` dar aralıkların karanlığını açılışta köşe renklerine işler.

# Sera ve oda turu

`greenhouse.js` seranın yerleşimini, fideleri, gövdeleri, dikenleri ve su keselerini kurar. `greenhouse-models.js` demir çatı makaslarını, camın ardındaki gökyüzünü, ekim tezgâhını, aletleri ve gövdelere gömülen ipuçlarını içerir. Giriş ve camların yerleri korunur. Üç gövde aynı söğüt kabuğu malzemesini kullanır. Kökler ve ipuçları kendi gövdesine bağlıdır. Kesilen gövdenin yerine kütük ve etkileşimli kutu gelir. Kesiliş sahnesi `kok.js` içindedir: yarık ve reçine gövdenin gölgelendiricisinde çizilir, kopan gövde karanlıkta yukarı çekilir.

`output/hazir/Odalar.html` içinde üst sıradaki 1–6 salonları, 7 atölyeyi, 8 reviri, 9 pompa odasını ve 0 serayı açar. L ile oda adları gösterilir. Oyun normal başladığında doğrudan geçiş kısayolları kapalıdır.

`npm run test:odalar -- --video` 29 sabit açıdan sonra kapı, atölye, revir, pompa ve sera rotalarında 48’er kare üretir. Kamera yükseklik salınımıyla hareket ederken sabit pozlamada beyaza yakın alanı ve kareler arasındaki ortalama parlaklık farkını ölçer. Test her kamera konumunda yürünebilir alanı denetler. Kayıtlar `tmp/odalar` dizinine yazılır.

# Yankı salonundaki aile

`ruh-*.jpg` sayfalarının yüzleri ve giysi önleri `salon-1950-resimler.jpg` içindeki kurgusal aile portresinden alındı, böylece peşinizdekiler duvardaki fotoğrafın aynısıdır. Kollar, profiller ve sırt görünüşleri `ghost-bodies.js` modellerinin Three.js ile boyanmış karelerinden geldi; altı eklemli gövde kodla kurulur ve sayfadaki ön, yan, arka görünüş bu hacme yansıtılır.
