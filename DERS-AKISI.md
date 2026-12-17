# Ders akışı

Derste sırası gelen parçalar önceden hazırlanır ve kendi etiketlerinde bekler. Hoca derste o adımı isteyince Claude parçayı sıfırdan yazmaz: hazır etiketi `main`'e birleştirir, oyunu açar ve aşağıdaki gösterim planına göre anlatır.

- **Durum:** `hazır` = birleştirilmeye hazır, `derste gösterildi` = `main`'de, `planlandı` = henüz yazılmadı.
- **Tetik cümleleri** örnektir. Anlamı aynı olan her istek o adımı başlatır. Claude hangi adımın kastedildiğinden emin olamazsa birleştirmeden önce sorar.
- **Derste okunacak komutlar** aşağıda, "Derste söylenecek komutlar" bölümünde. Hoca onları yan ekrandan olduğu gibi ya da kendi sözleriyle söyleyebilir. Claude kelimelere değil anlama bakar: komut uzun da olsa, sırası değişse de, bir kısmı eksik de olsa doğru etiketi getirir. Komutta hazır parçada olmayan bir istek varsa ("bir de şunu ekle"), önce etiketi birleştirir, sonra o eki ayrıca yapar ve bunu söyler.
- **Sıra önemlidir:** Her adım bir öncekinin üstüne kurulur. Önceki adım `main`'de değilse önce o getirilir; Claude bunu söyler.

## Adımlar

| # | Hoca ne der | Claude ne getirir | Durum |
|---|---|---|---|
| 1 | "Odaların genel yerleşim şablonunu oluştur", "altı odayı kur", "kaba yerleşimi yap" | Etiket `ders/01-alti-oda` (commit `b64bc9c`, dal `hazir/oda-yerlesimi`) | hazır |
| 2 | "Sarı salonu labirente çevir", "ara odaları farklı dönemlerden yap", "labirenti kur" | Etiket `ders/02-labirent` (commit `8e51710`, dal `hazir/oda-yerlesimi`) | hazır |
| 3 | "Etkileşim sistemini kur", "kapıları açılır yap", "kitabı elde çevirelim" | Etiket `ders/03-etkilesim` (commit `7d25e4e`, dal `hazir/etkilesim`) | hazır |
| 4 | "Bulmacaları bağla", "makas kutusunu ve kilidi kur", "dış kapıdan çıkılabilsin" | Etiket `ders/04-bulmacalar` (commit `cb04891`, dal `hazir/bulmacalar`) | hazır |
| 5 | "Katili ekle" | Bahçıvan: devriye, ses ve görüş kararları | planlandı |

Yeni bir parça hazırlandıkça tabloya eklenir. Bir adım derste gösterilince durumu `derste gösterildi` olur.

---

## 1 · Altı odanın kaba yerleşimi

**Ne değişir.** Tasarım belgesindeki A–F odaları gerçek ölçüleriyle düz renkli kutular olarak kurulur. Antrenin doğu duvarına revir kapısı açılır. Antre dışındaki çarpışma oda ölçülerinden kendiliğinden üretilir. Kapı ışığı sarı salonun tavan paneli hizasına iner.

**Gösterim (yaklaşık 10 dk)**
1. Önce PDF'in 05. sayfasındaki şemayı aç. "Bugün bu şemayı yürünebilir hale getiriyoruz" de.
2. Önce/sonra görseli: `output/Yerlesim-antre-once-sonra.jpg`. Antrede tek görünür fark doğu duvarındaki revir kapısı.
3. Oyunu aç, G ile cam kapıyı geçilebilir yap. Sarı salona gir, L ile oda etiketlerini aç-kapat.
4. Revirden atölyeye, oradan pompa ve seraya yürü. Odalar arasında şemadaki bağlantıları göster.
5. `layout.js`'te `ROOMS` ve `DOORS` tablolarını aç. Bir odanın ölçüsünü canlı değiştir, kaydet, oyunda gör.

**Anlatılacaklar**
- Kaba yerleşim (graybox): önce ölçü ve akış, sonra malzeme. PDF'teki üretim sırasının 1. adımı.
- Çarpışma neden tablodan üretiliyor: oda eklemek, koordinat elle yazmaktan kolay.
- Kapı ışığının artık bir kaynağı var: salonun tavanındaki floresan.

**Öğrencilere görev:** `ROOMS` tablosuna kendi tasarladıkları küçük bir oda eklemek ve bir kapıyla bağlamak.

## 2 · Sarı salonun labirente dönüşmesi

**Ne değişir.**
- Antrenin arkasında 3×3'lük bir ızgara oluşur: ortada sera, çevresinde B1–B6 sarı hücreleri ile atölye ve pompa.
- Hücrelerin iskeleti aynıdır: dört kolon, duvar ortasında kapılar.
- Her hücre başka bir on yıldan döşenmiştir. İçeri girdikçe zaman geriye akar: 2010'lar → 1990'lar → 1970'ler → 1950'ler.
- İkiz hücreler (B2–B6, B3–B5) birbirinin döndürülmüş kopyasıdır. Onları yalnızca kesik aile fotoğrafı ve B6'nın kayan tavanı ayırır.
- Seranın yanları ve sahte salonlar görünür camlardır.
- Sera ile B1 arasındaki geçitte sarmaşık perdesi vardır.

**Gösterim (yaklaşık 15 dk)**
1. PDF'in 05 ve 06. sayfaları: yeni harita ve "Aynı salon, altı ayrı zaman".
2. Önce/sonra görselleri: `output/Labirent-once-sonra.jpg` ve `output/Labirent-hucreler.jpg`.
3. Oyunu aç, etiketler kapalıyken (L) bir öğrenciye B1'den B4'e gidip geri dönmesini söyle. Yolunu dönemlerden bulabiliyor mu?
4. B3'te durup seranın camına ve sahte salona bak: görülür ama girilmez.
5. B2 ile B6'yı art arda göster. Farkı sınıf bulsun: kesik fotoğraf ve kayan tavan.
6. G ile perdeyi kaldır, seradan B1'e kestirmeyi yürü.

**Anlatılacaklar**
- Neden ne tamamen aynı ne tamamen farklı: aynı iskelet tekinsizlik, dönem kaba yön, küçük izler kesin konum verir.
- Yerel koordinat ve döndürme: aynı eşya listesi farklı hücrelerde döndürülerek yeniden kullanılıyor.
- Görünür cam: oyuncu çarpmadan önce cam olduğunu anlamalı.

**Öğrencilere görev:** Gruplara birer dönem ver (2010, 1990, 1970, 1950). Her grup kendi dönemi için duvar kâğıdı ve bir eşya tasarlasın.

## 3 · Etkileşim sistemi

**Ne değişir.**
- Oyuncu bir nesneye baktığında ekranın ortasında "E · Aç", "E · İncele" gibi bir ipucu çıkar. E o nesnenin eylemini yapar.
- Cam kapı iki kanat halinde antreye doğru açılır. Açıkken kanatlar engel olur, ışık hüzmesindeki pencere deseni kaybolur. Eşikteyken kapatılamaz.
- Konsoldaki günlük ele alınır, fareyle her yöne çevrilir. Arka kapakta ipucu: "Duvarlar gençleşiyorsa doğru yoldasın." Elde bir şey varken yürünmez.
- Konsolun çekmeceleri açılır. Sağdakinde eksiksiz aile fotoğrafı var; arkasında "Ağustos 1957 · Sera kurulurken · Hepimiz buradayız."
- Revirdeki dolabın kapağı açılır (saklanma yeri, katil adımında işe yarayacak).
- Dış kapı, makas kutusu ve pompa odasındaki servis kapısı kilitli. E'ye basınca neyin eksik olduğunu söylerler.
- Sarmaşık perdesine bakınca "Kesmek için makas gerekiyor" der. G hâlâ perdeyi geçici olarak kaldırır.
- Sesler: mandal, gıcırtı, kilit, çekmece, sayfa.

**Gösterim (yaklaşık 15 dk)**
1. Önce/sonra görseli: `output/Etkilesim-once-sonra.jpg`.
2. Oyunu aç, cam kapıya yürü. İpucunun yalnızca bakınca çıktığını göster. E ile aç; ışığın değiştiğine dikkat çek.
3. Konsola dön, günlüğü al. Fareyle çevir, arka kapaktaki notu bir öğrenciye okut. "Bu cümle labirentte neye yarar?" diye sor (cevap: dönemler, 2. adım).
4. Sağ çekmeceyi aç, fotoğrafı incele. B hücrelerindeki kesik fotoğraflarla karşılaştır: burada altı kişi de var.
5. Dış kapıyı dene; kilit mesajını oku. Revir dolabını aç.
6. `interact.js`'i aç: `interactions` (bakılanı bulma), `motion` (menteşe ve ray), `inspector` (elde çevirme). `main.js`'te yeni bir nesnenin `act.add` ile nasıl kaydedildiğini göster.

**Anlatılacaklar**
- Işın atma (raycast): ekranın ortasından görünmez bir çizgi; ilk değdiği nesne hedeftir.
- Birleşik geometri ve hareketli parça: oda tek parça çizilir, hareket edecek kanat ve çekmeceler ayrı tutulur.
- Elde inceleme: nesne kameraya göre konumlanır, dönüş kuaterniyonla tutulur; bu yüzden hiçbir açıda takılmaz.
- Kilitli kapının mesajı bir sonraki bulmacayı haber verir: oyuncu neyi araması gerektiğini öğrenir.

**Öğrencilere görev:** `act.add` ile odaya kendi incelenebilir nesnelerini eklesinler (bir mektup, bir anahtar). Arkasına kendi ipuçlarını yazsınlar.

## 4 · Bulmacalar

**Ne değişir.** Tasarım belgesinin 07. ve 08. sayfaları oynanır hale gelir. Çözüm sırası:

1. **Ters büyüyen dal (B4 → C).**
   - B4'te üç panel var. Yalnız üçüncüsünde dal süpürgeliğin üzerinden geçiyor ve alttan üste damla, göz, yaprak okunuyor.
   - C'deki kutunun kapağında "Döşemeyi aşan dalı kökten oku" yazıyor. Duvardaki düğmelere o sırayla basılınca mandallar kalkıyor.
   - Yanlış düğme yalnız o adımı reddediyor. Kutudan budama makası çıkıyor.
2. **Basıncı düşür (C → F → E).**
   - C'deki besleme çarkını ince bir dal tutuyor. Makasla kesmek için E'yi 0,8 sn basılı tutmak gerekiyor; erken bırakılırsa dal geri sarıyor. Ardından besleme kapatılıyor.
   - F'deki levhada "Önce beslemeyi durdur, sonra suyu boşalt" yazıyor. Tahliye erken açılırsa su geri püskürüyor; vanayı kapatıp yeniden denemek gerekiyor.
   - İbre sıfıra inince E'deki kökün dikenleri ve keseleri iniyor.
3. **Son sürgü (E → A).**
   - Basınç düşünce kök 2 sn'de kesiliyor. Antredeki kilit teli ve kapının dibindeki kök serbest kalıyor.
   - E'deki saksılarda 1, 2 ve 3 çentik var; elde çevrilince diplerinde göz, yaprak ve damla görünüyor.
   - Kapının yanındaki levhaya göz → yaprak → damla girilince üç pim kalkıyor.
   - Birinci bulmacanın sırasını deneyen oyuncu, levhada beliren bir saksı kabartması görüyor.
   - Dış kapı açılınca görüntü kararıyor; "KAYIT SONU" ve kayıt süresi çıkıyor.

Ek olarak:
- **Perde (E–B1):** Makasla iki boğumda kesiliyor, her boğum 1,2 sn. Tamamlanan boğum korunuyor. Perde çökünce kestirme açılıyor. G kısayolu kaldırıldı.
- **Kamera günlüğü (J):** Görülen işaretler, kapak yazısı ve levhalar not olarak birikiyor.
- **İpucu:** 100 sn ilerleme olmazsa günlük eksik ilişkiyi tarif ediyor (belgedeki ipucu sistemi).

**Gösterim (yaklaşık 20 dk)**
1. Önce/sonra görseli: `output/Bulmacalar-once-sonra.jpg`. Antrede değişen tek şey kapının solundaki kilit levhası ve sürgüdeki kök.
2. PDF'in 07. sayfasını aç. Sınıfa yalnız ilk paragrafı oku, çözümü söyleme.
3. Bir öğrenciye oynat. Hoca yalnızca şunu söylesin: "Kapı kilitli. Neden?" Öğrenci B4 panellerini ve kutu kapağını kendisi bağlasın.
4. Tahliyeyi bilerek erken aç: geri püskürmeyi göster, "Oyun neden cezalandırmıyor da yeniden denetiyor?" diye sor.
5. Kökü kesmeden kilide bas ("tel gergin"); kestikten sonra tekrar bas. Bilginin nereden geldiğini tahtaya ok olarak çiz: B4 → C → F → E → A.
6. `puzzles.js`'i aç. `state` nesnesini ve bir bulmacanın `act.add` kaydını göster. `hold` ile basılı tutma süresinin nasıl tanımlandığını göster.

**Anlatılacaklar**
- Bulmaca zinciri: her çözüm bir sonrakinin aletini ya da bilgisini verir; oyuncu bildiği odalara yeni bir sebeple döner.
- Adil bulmaca: ipucu çözümden önce görülür, yanlış deneme bilgi verir (geri püskürme, beliren kabartma), ezber gerekmez (kamera günlüğü).
- Durum makinesi: `state` içindeki birkaç bayrak (makas, basınç, kök, pimler) bütün oyunu yönetir.

**Öğrencilere görev:** Her grup kendi küçük bulmacasını tasarlasın: bir ipucu, bir kilit, bir ödül. Ödül var olan bir kapıyı açsın ya da bir not bıraksın.

---

## Derste söylenecek komutlar

Yan ekrandan okunmak için. Kalın başlıklar adımı gösterir; tırnak içindeki metin hocanın Claude'a söyleyeceği komuttur.

### Adım 1 · Kaba yerleşim

> Tasarım belgesindeki oda şemasına göre evin genel yerleşim şablonunu oluştur. Antrenin arkasına sarı salonu, yanına revir kapısını, ardından atölye, pompa odası ve serayı kur. Şimdilik malzeme önemli değil, düz renkli kutular yeterli; ama ölçüler belgedekiyle aynı olsun ve odalar arasında yürüyebilelim. Çarpışmayı da oda ölçülerinden otomatik çıkar ki yeni oda eklemek kolay olsun. Cam kapının arkasından gelen ışığın da bir kaynağı olsun, salonun tavanındaki lamba gibi.

### Adım 2 · Labirent ve dönemler

> Oyunun özü dönüş yolunu bulmak, bu yüzden sarı salon tek oda olarak çok basit kaldı. Onu birbirine bağlı ara odalardan oluşan küçük bir labirente çevir. Odaların iskeleti aynı kalsın ki oyuncu tekinsiz bir tekrar hissetsin, ama her oda farklı bir zaman diliminden gelmiş gibi döşensin; sanki paralel evrenlerden kopup gelmiş gibi. Eve doğru ilerledikçe zaman geriye aksın: 2010'lar, 90'lar, 70'ler, 50'ler. Oyuncu yönünü buna bakarak bulabilsin. Birbirinin aynısı gibi duran ikiz odalar olsun, onları küçük bir ayrıntı ayırsın. Serayı cam duvarlarla göster ama her yerden girilmesin. Tasarım belgesini de buna göre güncelle.

### Adım 3 · Etkileşim sistemi

> Şimdi etkileşim sistemini kuralım. Oyuncu bir şeye baktığında ekranda "E ile aç" gibi küçük bir ipucu çıksın, E'ye basınca o şey olsun. Cam kapı menteşesinden gerçekten açılsın, açıkken içinden geçebilelim. Konsoldaki kitabı E ile elimize alalım; incelerken fareyle istediğimiz yöne döndürebilelim, ön yüzünü, arkasını, kenarını görebilelim. Arka kapağında bir ipucu olsun. Çekmeceler açılsın, birinin içinde incelenecek bir şey bulalım. Revirdeki dolabın kapağı açılsın. Kilitli kapılar da E'ye basınca neden açılmadığını söylesin, böylece oyuncu ne araması gerektiğini anlasın. Her etkileşimin kendi sesi olsun.

### Adım 4 · Bulmacalar

> Tasarım belgesindeki üç bulmacayı birbirine bağlayalım, sonunda dış kapıdan çıkabilelim. Birincisi: 50'ler odasında birbirine benzeyen üç duvar paneli olsun, birinde dal süpürgeliğin üzerinden geçsin ve üstünde damla, göz, yaprak işaretleri olsun. Atölyedeki alet kutusu da üç düğmeyle o sırayla açılsın, içinden budama makası çıksın. İkincisi: makasla atölyedeki çarkı tutan ince dalı keselim, beslemeyi kapatalım, pompa odasında tahliyeyi açalım. Sırayı karıştırırsak su geri püskürsün. Basınç düşünce seradaki zehirli kökün dikenleri insin. Üçüncüsü: kökü kesince antredeki kilit serbest kalsın. Seradaki saksıların çentikleri ve diplerindeki işaretler kapının şifresini versin. Kesme işleri E'yi basılı tutarak olsun, perdeyi de makasla kesebilelim. Oyuncu gördüğü ipuçlarını bir kamera günlüğünden tekrar okuyabilsin. Takılırsa bir süre sonra küçük bir ipucu gelsin. Sonunda kapı açılsın, görüntü kararsın.

### Adım 5 · Katil (henüz hazır değil)

> Bahçıvanı ekleyelim. Labirentin odalarında devriye gezsin, yolunu dönemler arasında bulsun. Oyuncuyu sesinden ve görüş açısından fark etsin: koşarsak duysun, ışıkta durursak görsün. Revirdeki dolaba saklanabilelim, o zaman bizi kaybetsin. Yaklaştığında kamera görüntüsü bozulsun, ayak sesi duyalım. Bizi yakalarsa antrede yeniden başlayalım. Korkutucu ama adil olsun: her zaman bir kaçış yolu olsun.

---

## Claude için: birleştirme adımları

1. `git status` temiz mi, `main`'de mi olduğumuza bak. Değilse durumu hocaya söyle.
2. `git fetch origin --tags`, ardından `git merge --no-edit <etiket>`.
3. Çakışma olursa dur ve hocaya göster. Hazır parçayı derste yeniden yazma.
4. `npm run dev` ile oyunu aç (127.0.0.1:5386) ve yukarıdaki gösterim adımlarını izle.
5. `npm test` görsel farkları raporlar. Referansları (`npm test -- --update`) yalnızca hoca onaylarsa yenile.
6. Hoca onaylayınca `git push origin main` ve tablodaki durumu `derste gösterildi` yap.

**Bilinen not:** Görsel test referansları, ilk odadaki lens düzenlemelerinden beri güncellenmedi. `main`'de de 9 görünüm "değişti" çıkıyor. Bu bir hata değil; referans yenileme hocanın onayını bekliyor.
