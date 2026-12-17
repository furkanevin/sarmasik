# Antredeki resimler

The Metropolitan Museum of Art, Open Access. Müze API'sinde her beş kayıt da kamu malı olarak işaretli. Görseller yerel olarak kayıt numaralarıyla saklanır ve çevrimdışı sürüme eklenir.

- Merdiven duvarı — Ingres, [Madame Jacques-Louis Leblanc](https://www.metmuseum.org/art/collection/search/436703)
- Merdiven duvarı — Corot, [A Lane through the Trees](https://www.metmuseum.org/art/collection/search/435975)
- Üst sahanlık — Hammershøi, [Moonlight, Strandgade 30](https://www.metmuseum.org/art/collection/search/441933)
- Konsol — Ingres, [Princesse de Broglie](https://www.metmuseum.org/art/collection/search/459106)
- Abajur — Monticelli, [Flowers in a Blue Vase](https://www.metmuseum.org/art/collection/search/437148)

# Görsel kontrol

`npm test` yerel bir sunucuda Chrome ile on sabit kamera açısından görüntü üretir. Karşılaştırma için `tests/antre` klasöründeki referanslar kullanılır. Sonuçlar `tmp/after` altındadır. Bilinçli bir değişiklikten sonra görselleri inceleyip `npm test -- --update` komutuyla referansları yenileyebilirsin.
