# Antredeki resimler

The Metropolitan Museum of Art, Open Access. Müze API'sinde her beş kayıt da kamu malı olarak işaretli. Görseller yerel olarak kayıt numaralarıyla saklanır ve çevrimdışı sürüme eklenir.

- Merdiven duvarı — Ingres, [Madame Jacques-Louis Leblanc](https://www.metmuseum.org/art/collection/search/436703)
- Merdiven duvarı — Corot, [A Lane through the Trees](https://www.metmuseum.org/art/collection/search/435975)
- Üst sahanlık — Hammershøi, [Moonlight, Strandgade 30](https://www.metmuseum.org/art/collection/search/441933)
- Konsol — Ingres, [Princesse de Broglie](https://www.metmuseum.org/art/collection/search/459106)
- Abajur — Monticelli, [Flowers in a Blue Vase](https://www.metmuseum.org/art/collection/search/437148)

# 1950’ler salonu

Bu oda için görsel üretim aracıyla üç özgün doku sayfası hazırlandı. `salon-1950-dokular.jpg` halı, duvar kâğıdı, döşeme ve perde kumaşını içerir. `salon-1950-resimler.jpg` sera ipucunu, aile portresini, Boğaz resmini ve pencereden görünen ağaçları içerir. `salon-1950-detay.jpg` eski kâğıt, porselen desenleri ve danteli içerir. Dördüncü kişinin kesik izi oyun yüklenirken portreye işlenir. Yan duvarlarda yukarıdaki müze koleksiyonundan üç eser tekrar kullanılır.

Kumaş kıvrımları, mobilyalar, porselenler ve aydınlatma elemanları Three.js geometrisidir. Kadranlar, mektup ve aşı kayıtlarının mürekkep izleri Canvas ile çizilir. Kitaplar antredeki `volumes.gltf` modellerini kullanır. `#salon-1950` adres eki oyuncuyu doğrudan güney girişine yerleştirir.

# Görsel kontrol

`npm run test:salon` radyoyu, vitrini, kartı, çay takımını ve mektubu yakından görüntüler. Sabit pozlamada kamerayı lambanın önünden geçirirken 17 kare boyunca beyaza yaklaşan piksel sayısını ve ani değişimleri denetler. Görüntüler `tmp/salon` altına yazılır.

`npm test` yerel bir sunucuda Chrome ile on sabit kamera açısından görüntü üretir. Karşılaştırma için `tests/antre` klasöründeki referanslar kullanılır. Sonuçlar `tmp/after` altındadır. Bilinçli bir değişiklikten sonra görselleri inceleyip `npm test -- --update` komutuyla referansları yenileyebilirsin.
