# Sarmaşık

Göğüs kamerası (bodycam) bakış açısıyla oynanan, Three.js ile tarayıcıda çalışan bir korku oyunu. Ders kapsamında öğrencilerle birlikte geliştiriliyor.

## Çalıştırma

```
npm install
npm run dev
```

Tarayıcıda `http://127.0.0.1:5386` adresini aç.

## Kontroller

WASD yürü · Fare bak · E etkileşim (kesmek ve şalteri kaldırmak için basılı tut) · F fener · J kamera günlüğü · Sağ tık yakınlaş · Shift koş · C kamera konforu · H gösterge · Esc duraklat

Kayıt elektriksiz başlar. Işıklar açık denemek için adresin sonuna `#isikli` ekle. Geliştirme sürümünde tarayıcı konsolundan `oyun.events.fire('saklambac')` gibi bir çağrı istenen korku olayını hemen başlatır; adların listesi `oyun.events.names`.

## Modelleri değerlendirme

`http://127.0.0.1:5386/modeller.html` oyundaki bütün modelleri aynı ışıkta yan yana gösterir. Model büyütülüp döndürülür, `İyi` ya da `Yenile` diye işaretlenir, not düşülür; `Listeyi kopyala` yenilenecekleri metin olarak verir. Kararlar tarayıcıda saklanır. Yeni bir model eklenince yeri `modeller-liste.js` içine yazılır.

## Görsel testler

`npm test` sabit kamera açılarından görüntü üretip `tests/antre` altındaki referanslarla karşılaştırır. Bilinçli bir görsel değişiklikten sonra `npm test -- --update` ile referanslar yenilenir.

## Telefonlar

Ahize her kaldırıldığında başka bir görüşme çıkar. İlk açılışta hikâyenin kendi konuşması gelir; sonra evin o anki hâline uyanlar (karanlık, yankıda yakalanmak, makas, bahçıvan, anahtar), sonra henüz duyulmamış olanlar. Duyulanlar tarayıcıda saklanır; oyun yeniden açılınca telefon başa dönmez. Metinler `conversations.js` içindedir.

## Oyun sınaması

`npm run test:gerilim` oyunu karanlık açılıştan çıkışa kadar oynar, suyu, kapıları, günlüğü ve bütün olayları sınar. Tek bölüm için: `node tests/gerilim.mjs oyun` (bölümler: karanlik, oyun, su, kapilar, gunluk, olaylar-1, olaylar-2, yonetmen).

## Dallar

`main` onaylanmış sürümdür. Derste kullanılacak hazır parçalar ayrı dallarda bekler ve sırası gelince `main`'e birleştirilir.

Antredeki tabloların kaynakları için [SANAT.md](SANAT.md).
