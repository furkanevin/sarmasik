# Antredeki resimler

The Metropolitan Museum of Art, Open Access. Müze API'sinde her beş kayıt da kamu malı olarak işaretli. Görseller yerel olarak kayıt numaralarıyla saklanır ve çevrimdışı sürüme eklenir.

- Merdiven duvarı — Ingres, [Madame Jacques-Louis Leblanc](https://www.metmuseum.org/art/collection/search/436703)
- Merdiven duvarı — Corot, [A Lane through the Trees](https://www.metmuseum.org/art/collection/search/435975)
- Üst sahanlık — Hammershøi, [Moonlight, Strandgade 30](https://www.metmuseum.org/art/collection/search/441933)
- Konsol — Ingres, [Princesse de Broglie](https://www.metmuseum.org/art/collection/search/459106)
- Abajur — Monticelli, [Flowers in a Blue Vase](https://www.metmuseum.org/art/collection/search/437148)

# 1950’ler salonu

Bu oda için görsel üretim aracıyla iki özgün doku sayfası hazırlandı. `salon-1950-dokular.jpg` halı, duvar kâğıdı, döşeme ve perde kumaşını içerir. `salon-1950-resimler.jpg` sera ipucunu, aile portresini, Boğaz resmini ve pencereden görünen ağaçları içerir. Dördüncü kişinin kesik izi oyun yüklenirken portreye işlenir. Yan duvarlarda yukarıdaki müze koleksiyonundan üç eser tekrar kullanılır.

Kumaş kıvrımları, mobilyalar, porselenler ve aydınlatma elemanları Three.js geometrisidir. Radyo kadranı, dantel ve mektup Canvas ile çizilir. `#salon-1950` adres eki oyuncuyu doğrudan güney girişine yerleştirir.

# Görsel kontrol

`npm test` yerel bir sunucuda Chrome ile on sabit kamera açısından görüntü üretir. Karşılaştırma için `tests/antre` klasöründeki referanslar kullanılır. Sonuçlar `tmp/after` altındadır. Bilinçli bir değişiklikten sonra görselleri inceleyip `npm test -- --update` komutuyla referansları yenileyebilirsin.
