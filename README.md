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

## Bahçıvan

Evin sahibi. Elektrik gelmeden gelmez; makası 4 dakikada bulamazsan ya da makastan sonra suyu 5 dakikada boşaltamazsan girer. Kök kesilince altı saniyede gelir ve gitmez. Gelmeden önce uzak bir zil çalar, pompa odasının lambası kısılır, son altı saniyede hangi kapıda olduğu duyulur.

- **Gözü:** Duvar, kapalı kapı ve kolon görüşünü keser. Yanan fener seni uzaktan ele verir.
- **Kulağı:** Tahtada ve fayansta koşu 9 m, yürüyüş 4 m; halıda koşu 4,5 m, yürüyüş sessiz. Telefon görüşmesi 12 m.
- **Kaçmak:** İki köşe dön, kapıyı arkandan kapat, saklan (revirdeki yatak, B1'deki masa, pompadaki depo, seradaki kök; `E` ile gir ve çık) ya da televizyonu veya radyoyu açık bırakıp onu oraya çek.
- **Darbe:** Kancayı kaldırdığını görünce koşarak açıl. İlk darbe öldürmez: bayılır, üst kattaki odasında bağlı ve yaralı uyanırsın; bulmacalardaki ilerleme korunur. Yaralıyken yakalanmak ölümdür, oyun baştan başlar. Revirdeki iğne bir kez iyileştirir; iyileşmişken yakalanan yine üst kata çıkar.

**Üst kat.** Bahçıvan tezgâhta çalışırken `E`’yi basılı tutup ipi kırık kolçağa sürt. Makasın sesi kesilince dur: omzunun üstünden bakacak; sürterken görürse ipi sıkar. İp çözülünce aşağı iner ve kapıyı dışarıdan kilitler. Yedek anahtar kapının yanındaki dört tamburlu dolapta. Tamburların üstündeki bitkinin levhasını bul, daldaki kesikleri say; sayılar her yakalanışta değişir. Yaklaşık bir dakika sonra bir kez yukarı çıkar: ayak sesini duyunca sandalyeye geri otur ya da yatağın altına gir. Ayakta yakalarsa yeniden bağlar, bulduğun rakamlar kalır; odada ölüm yoktur. Kapı açıldığında o antrede, sırtı dönüktür. Merdivenin yarısında kapı arkandan kapanıp kilitlenir. Akış `captive.js`, oda `loft.js`, dolap `key-cabinet.js` içindedir; süreler `captive.js` başındaki `TIMES`’tadır.

Geliştirme sürümünde konsoldan `oyun.bahce.cagir()` altı saniye içinde çağırır, `oyun.bahce.git()` gönderir, `oyun.bahce.durum` ne düşündüğünü yazar. Süreler ve uzaklıklar `gardener.js` başındaki `RULES` içindedir.

`npm run test:bahcivan` kuralları, yolu, kapıları, saklanmayı, sonu ve dengeyi sınar. Tek bölüm için: `node tests/bahcivan.mjs yol` (bölümler dosyanın başında).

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
