# Ders akışı

Derste sırası gelen parçalar önceden hazırlanır ve kendi etiketlerinde bekler. Hoca derste o adımı isteyince Claude parçayı sıfırdan yazmaz: hazır etiketi `main`'e birleştirir, oyunu açar ve aşağıdaki gösterim planına göre anlatır.

- **Durum:** `hazır` = birleştirilmeye hazır, `derste gösterildi` = `main`'de, `planlandı` = henüz yazılmadı.
- **Derste okunacak komutlar** tablonun "Hoca ne der" sütununda. Hoca onları yan ekrandan olduğu gibi okur ya da kendi sözleriyle söyler. Komutlar bilerek uzun: neyin, neden ve hangi sınırla istendiğini anlatıyorlar ki öğrenciler iyi bir isteğin nasıl kurulduğunu görsün.
- **Claude anlama bakar, kelimelere değil:** Komut kısaltılsa, sırası değişse, bir kısmı atlansa da doğru etiketi getirir. Hangi adımın kastedildiğinden emin olamazsa birleştirmeden önce sorar. Komutta hazır parçada olmayan bir istek varsa ("bir de şunu ekle"), önce etiketi birleştirir, sonra o eki ayrıca yapar ve bunu söyler.
- **Sıra önemlidir:** Her adım bir öncekinin üstüne kurulur. Önceki adım `main`'de değilse önce o getirilir; Claude bunu söyler.

## Adımlar

| # | Hoca ne der (derste okunacak komut) | Claude ne getirir | Durum |
|---|---|---|---|
| 1 | Şimdi tasarım belgesini aç, 05. sayfadaki oda şemasına bak. Bugün o şemayı yürünebilir hale getireceğiz. Yani şöyle: antre zaten var. Onun arkasına sarı salon, doğu duvarına revire açılan bir kapı, sonra da atölye, pompa odası ve sera gelsin.<br><br>Şimdilik malzemeyle, dokuyla hiç uğraşma; düz renkli kutular yeter. Ama ölçüler belgedekiyle birebir aynı olsun, çünkü ileride katili koyduğumuzda koşu mesafeleri falan buna göre hesaplanacak. Odaların arasında gerçekten yürüyebilelim, kapı boşluklarından geçebilelim.<br><br>Çarpışma için de her duvara elle koordinat yazma, oda ölçülerinden otomatik çıkar. Atıyorum yarın yeni bir oda eklemek istediğimde tabloya bir satır yazayım, gerisini oyun halletsin. Odaları ayırt edebilmem için bir tuşla oda adlarını açıp kapatabileyim, mesela L.<br><br>Bir şey daha: cam kapının arkasından gelen ışık şu an havadan geliyor gibi. Onun bir kaynağı olsun, mesela salonun tavanındaki floresan paneli. Antrede görünen tek fark revir kapısı olsun, gerisine dokunma. Bitince antrenin önce/sonra görüntüsünü yan yana ver. | Etiket `ders/01-alti-oda` (commit `b64bc9c`, dal `hazir/oda-yerlesimi`) | hazır |
| 2 | Şimdi oyunun yapısına bir bakalım. Bu oyunun özü dönüş yolunu bulmak, değil mi? Ama sarı salon tek oda olunca hiç kaybolma hissi yok; girip çıkıyorsun. Onu küçük bir labirente çevirmeni istiyorum. Mesela antrenin arkasında 3×3'lük bir ızgara düşün: ortada sera, çevresinde sarı ara odalar, kenarlarda atölye ve pompa.<br><br>Ama dikkat, odalar ne tamamen aynı olsun ne tamamen farklı. Hepsi aynı olursa oyuncu yönünü hiç bulamaz, bezer. Hepsi farklı olursa her oda bir tabelaya döner, labirent kendiliğinden çözülür. Benim kafamdaki şu: iskelet aynı kalsın, aynı kolonlar, aynı kapı yerleri. Ama her oda farklı bir zamandan gelmiş gibi döşensin, sanki paralel evrenlerden kopup gelmiş gibi. Atıyorum biri 2010'lar ofisi, biri 90'lar, biri 70'ler turuncusu, biri 50'ler.<br><br>Eve doğru ilerledikçe zaman geriye aksın, çıkışa doğru yeni dönemlere dönülsün. Bu kuralı oyuncu kendisi fark etsin, biz söylemeyelim. Birbirinin döndürülmüş kopyası olan ikiz odalar da olsun; onları küçük bir ayrıntı ayırsın, mesela aile fotoğrafında kesilen kişi ya da tavanda kayık bir karo.<br><br>Sera camın arkasından görünsün ama her yerden girilmesin: hedefi baştan görelim, yolu saklı kalsın. Bütün dönemler sarı tonlarında kalsın ki antrenin yeşili pusula gibi dursun. Tasarım belgesindeki haritayı ve dönemleri de buna göre güncelle, önce/sonra görsellerini ver. | Etiket `ders/02-labirent` (commit `8e51710`, dal `hazir/oda-yerlesimi`) | hazır |
| 3 | Tamam, şimdi etkileşim sistemini kuralım. Şöyle düşün: oyuncu bir şeye baktığında ekranın ortasında küçücük bir ipucu çıksın, 'E · Aç', 'E · İncele' gibi. Her yere bakınca değil, yalnızca gerçekten bir şey yapabileceğimiz nesneye bakınca. E'ye basınca da o şey olsun.<br><br>Mesela cam kapı menteşesinden dönerek, antreye doğru açılsın. Açıkken kanatlar engel olsun, boşluktan geçelim. Kapı açılınca ışık da değişsin; camdan düşen o pencere deseni kaybolsun. Eşikte dururken de kapı kapanmasın, kafamıza kapanmasın yani.<br><br>Konsoldaki günlüğü E ile elimize alalım. İncelerken fareyle istediğimiz yöne çevirebilelim: ön kapağı, arkası, sırtı, hiçbir açıda takılmasın. Arka kapakta labirentin kuralını ima eden bir ipucu olsun, mesela 'Duvarlar gençleşiyorsa doğru yoldasın.' Elimizde bir şey varken yürüyemeyelim.<br><br>Çekmeceler ray üzerinde açılsın. Birinin içinde atıyorum eksiksiz aile fotoğrafı olsun, onu da çevirip arkasını okuyabilelim. Revirdeki dolabın kapağı açılsın; ileride katilden orada saklanacağız. Kilitli kapılar E'ye basınca yalnızca 'kilitli' demesin, neyin eksik olduğunu söylesin ki oyuncu ne araması gerektiğini anlasın. Her etkileşimin kendi küçük sesi olsun: mandal, gıcırtı, çekmece, sayfa. Bitince önce/sonra görüntüsünü ver. | Etiket `ders/03-etkilesim` (commit `7d25e4e`, dal `hazir/etkilesim`) | hazır |
| 4 | Şimdi bulmacaları bağlayalım, ama bir şeye çok dikkat et: oyun hiçbir yerde soruyu yazıyla sormasın. 'Şu sırayla bas', 'önce şunu yap' diyen levhalar olmasın. Kilit biçimiyle sorsun, ev cevaplasın; oyuncu kendisi fark etsin.<br><br>Benim kafamdaki şöyle: dış kapıda üç boş pim olsun. Kilidin altından gergin bir çelik tel çıkıp döşemedeki pirinç bir halkadan aşağı insin. Her bulmaca bir pimi kaldırsın ve pim kalkınca evin her yerinden duyulan metalik bir tık gelsin ki oyuncu ilerlediğini hissetsin.<br><br>Birincisi saatler. Labirentteki her dönem odasında o on yılın duvar saati olsun ve hepsi başka bir saatte durmuş olsun. Atıyorum 50'lerin bakalit saati yedide, 70'lerin turuncusu ikide, 90'ların grisi dokuzda, 2010'ların beyazı üçte; ikiz odalarda aynı saat. Atölyedeki alet kutusunda hiç yazı olmasın, önünde dört kadran olsun ve her kadran o saat çerçeveleriyle aynı malzemeden. Oyuncu rengi eşleştirip şifreyi kendisi çıkarsın. Kutu tek kadran için ipucu vermesin ki tahminle açılmasın. İçinden budama makası çıksın.<br><br>İkincisi su. Cevabı en başta elimize aldığımız günlüğün son satırına koy: 'Bir sonraki denemede önce beslemeyi kes.' Pompa odasındaki levhada yalnızca boru şeması olsun, talimat olmasın. Atölyedeki çarkı ince bir dal tutsun; makasla keselim, beslemeyi kapatalım, sonra tahliyeyi açalım. Sırayı karıştırırsak su geri püskürsün ama ceza olmasın, vanayı kapatıp tekrar deneyelim.<br><br>Üçüncüsü kök. Antredeki o tel serada ana köke sarılı olsun, aynı pirinç halkayla; oyuncu bağı kimse söylemeden kursun. Basınç düşmeden kök kesilmesin. Düşünce keselim, tel boşalsın, kapının dibindeki kök de çekilsin.<br><br>Kesme işleri E'yi basılı tutarak olsun, erken bırakınca yarım kalsın; perdeyi de makasla kesebilelim. Gördüğümüz ipuçları bir kamera günlüğünde biriksin, J ile açalım. Takılırsak bir süre sonra günlük yön göstersin ama cevabı söylemesin. Bir de şunu kontrol et: E duvarın arkasındaki şeye uzanmasın. Üç pim kalkınca kapı açılsın, görüntü kararsın, kayıt süresi çıksın. Tasarım belgesini de buna göre güncelle, önce/sonra ver. | Etiket `ders/04-bulmacalar` (commit `c0f204f`, dal `hazir/bulmacalar`) | hazır |
| 5 | Artık Bahçıvan'ı ekleyelim, ama önce belgenin 09 ve 10. sayfalarını oku, sayılar orada. Şöyle istiyorum: katil baştan evde olmasın, saat dolunca gelsin. Üç sayaç olsun. İlki antrede ilk adımla başlasın, dört dakika, makası alınca dursun. İkincisi makasla başlasın, beş dakika, basınç sıfıra inince bitsin. Üçüncüsü iki dakika; ya süre dolunca ya kök kesilince, hangisi önceyse, gelsin.<br><br>Gelişini önceden duyalım: son 30 saniyede saat zili ve servis lambası, sonra dışarıdan anahtar sesi, 6 saniye sonra kapı açılsın. Ve oyuncunun göremediği, en az iki oda uzaktaki girişten girsin, burnumuzun dibinden değil.<br><br>İçerideyken yalnızca açık geçitleri dolaşsın. Gürültü duyarsa kaynağına gitsin, bizi görürse 3,45 m/sn ile kovalasın. Atıyorum iki köşe döndük, izimizi kaybetsin, son gördüğü yerde 12 saniye arasın. Dolaba girdiğimizi gördüyse açsın; görmediyse yerimizi bilmesin, yani hile yapmasın.<br><br>Vurmadan önce omzunu 0,65 saniye geri çeksin ki kaçma şansımız olsun. İlk darbe yaralasın, ikincisi öldürsün; revirdeki iğneyle yaralıyken bir kez iyileşelim. Koşu bir enerji bütçesine bağlı olsun: 4,8 m/sn, tam depo 5 saniye. Halı sessiz, ahşap eşik gürültülü olsun. Yaklaştığında kamera görüntüsü bozulsun, ayak sesini duyalım. Yakalanırsak antreden yeniden başlayalım. Korkutucu ama adil olsun: hep bir kaçış yolu olsun. | Bahçıvan: sayaçlar, devriye, ses ve görüş, darbe ve iğne | planlandı |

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

**Ne değişir.** Tasarım belgesinin 07. sayfası oynanır hale gelir. Oyun hiçbir yerde talimat vermez: kilit biçimiyle sorar, ev cevaplar.

- **Dış kapı:** Kilidin yerinde üç boş pimli bir bakım levhası var. Altından gergin bir çelik tel çıkıp döşemedeki pirinç halkadan iniyor. Her çözüm bir pimi kaldırır; tık sesi evin her yerinden duyulur.

1. **Pim 1 · Durmuş saatler (labirent → C).**
   - Her dönem hücresinde o on yılın saati durmuş: 1950'ler yedide (koyu bakalit), 1970'ler ikide (turuncu), 1990'lar dokuzda (gri), 2010'lar üçte (beyaz). İkiz hücrelerin saati aynı.
   - C'deki alet kutusunda yazı yok; önünde aynı dört malzemeden dört kadran var. Kod 7-2-9-3.
   - Kutu tek kadran için geri bildirim vermez; 10.000 olasılık tahmine izin vermez. İçinden budama makası çıkar.
2. **Pim 2 · Su (C → F → E).**
   - Cevap ilk dakikada ele alınan günlüğün son satırında: "Bir sonraki denemede önce beslemeyi kes." Günlük alınınca kamera günlüğüne de not düşülür.
   - C'deki besleme çarkını ince bir dal tutuyor. Makasla kesmek için E 0,8 sn basılı tutulur; erken bırakılırsa dal geri sarar.
   - F'deki levha yalnızca boru şeması: besleme, sera, tahliye. Talimat yok.
   - Besleme açıkken tahliye açılırsa su geri püskürür; vanayı kapatıp yeniden denemek yeter. İbre sıfıra inince serada keseler söner.
3. **Pim 3 · Kök (E → A).**
   - Antredeki tel serada ana köke sarılı ve aynı pirinç halkadan döşemeye giriyor. Bağı oyuncu kendisi kurar.
   - Basınç varken kök kesilmez. Basınç düşünce E 2 sn basılı tutulur: tel boşalır, kapının dibindeki kök çekilir.
   - Üç pim kalkınca dış kapı açılır; görüntü kararır, "KAYIT SONU" ve kayıt süresi çıkar.

Ek olarak:
- **Perde (E–B1):** Makasla iki boğumda kesilir, her boğum 1,2 sn. Tamamlanan boğum korunur. Perde çökünce kestirme açılır. G kısayolu kaldırıldı.
- **Kamera günlüğü (J):** Saatler, kutu, levha ve tel not olarak birikir.
- **İpucu:** 100 sn ilerleme yoksa günlük yön gösterir, cevabı söylemez ("Bütün saatler aynı gece durmuş olamaz.", "Kapıdaki tel nereye iniyordu?").
- **Etkileşim duvardan geçmez:** E ışını artık duvarın arkasındaki nesneye uzanmıyor.

**Gösterim (yaklaşık 20 dk)**
1. Önce/sonra görseli: `output/Bulmacalar-once-sonra.jpg`. Antrede değişen şey kilit levhası ve ondan döşemeye inen tel.
2. Bir öğrenciye oynat. Hoca yalnızca şunu söylesin: "Kapı kilitli. Neden?" Sınıf kilidin üç pimini ve telini kendisi yorumlasın.
3. Labirentte iki saati gösterip dur. "Bu saatler neden farklı saatte durmuş olabilir?" diye sor. Kutuyu görünce bağı kim kurarsa o çözsün.
4. Tahliyeyi bilerek erken aç: geri püskürmeyi göster. "Oyun neden cezalandırmıyor da yeniden denetiyor?" diye sor. Sonra günlüğün son satırını okut.
5. Basınç varken köke bak ("tel köke sarılı"), sonra kes. Antreden gelen tıkları dinlet. Bilginin nereden geldiğini tahtaya çiz: saatler → C, günlük → F, tel → E → A.
6. PDF'in 07. sayfasını ancak çözümden sonra aç. Sonra `puzzles.js`'i göster: `state` nesnesi, `raisePin`, bir `act.add` kaydı ve `hold` ile basılı tutma süresi.

**Anlatılacaklar**
- Kilit biçimiyle sorar: üç pim "üç şey yap" der, tel "beni izle" der. Yazılı talimat yerine nesnenin biçimi.
- Bulmaca zinciri: her çözüm bir sonrakinin aletini ya da bilgisini verir; oyuncu bildiği odalara yeni bir sebeple döner.
- Adil bulmaca: ipucu çözümden önce görülür (günlük ilk dakikada ele alınır), yanlış deneme bilgi verir (geri püskürme), ezber gerekmez (kamera günlüğü), tahmin işe yaramaz (dört kadran, geri bildirim yok).
- Durum makinesi: `state` içindeki birkaç alan (kod, makas, besleme, basınç, kök, pimler) bütün oyunu yönetir.

**Öğrencilere görev:** Her grup bir "biçimiyle soran" kilit tasarlasın: üzerinde hiç yazı olmayan bir kilit, cevabı evde görülen bir şey, ödülü var olan bir kapı ya da not.

---

## Claude için: birleştirme adımları

1. `git status` temiz mi, `main`'de mi olduğumuza bak. Değilse durumu hocaya söyle.
2. `git fetch origin --tags`, ardından `git merge --no-edit <etiket>`.
3. Çakışma olursa dur ve hocaya göster. Hazır parçayı derste yeniden yazma.
4. `npm run dev` ile oyunu aç (127.0.0.1:5386) ve yukarıdaki gösterim adımlarını izle.
5. `npm test` görsel farkları raporlar. Referansları (`npm test -- --update`) yalnızca hoca onaylarsa yenile.
6. Hoca onaylayınca `git push origin main` ve tablodaki durumu `derste gösterildi` yap.

**Bilinen not:** Görsel test referansları, ilk odadaki lens düzenlemelerinden beri güncellenmedi. `main`'de de 9 görünüm "değişti" çıkıyor. Bu bir hata değil; referans yenileme hocanın onayını bekliyor.
