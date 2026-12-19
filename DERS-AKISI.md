# Ders akışı

Derste sırası gelen parçalar önceden hazırlanır ve kendi etiketlerinde bekler. Hoca derste o adımı isteyince asistan parçayı sıfırdan yazmaz: hazır etiketi `main`'e birleştirir, oyunu açar ve aşağıdaki gösterim planına göre anlatır.

- **Durum:** `hazır` = birleştirilmeye hazır, `derste gösterildi` = `main`'de, `planlandı` = henüz yazılmadı.
- **Derste okunacak komutlar** tablonun "Hoca ne der" sütununda. Hoca onları yan ekrandan olduğu gibi okur ya da kendi sözleriyle söyler. Komutlar bilerek uzun: neyin, neden ve hangi sınırla istendiğini anlatıyorlar ki öğrenciler iyi bir isteğin nasıl kurulduğunu görsün.
- **Asistan anlama bakar, kelimelere değil:** Komut kısaltılsa, sırası değişse, bir kısmı atlansa da doğru etiketi getirir. Hangi adımın kastedildiğinden emin olamazsa birleştirmeden önce sorar. Komutta hazır parçada olmayan bir istek varsa ("bir de şunu ekle"), önce etiketi birleştirir, sonra o eki ayrıca yapar ve bunu söyler.
- **Sıra önemlidir:** Her adım bir öncekinin üstüne kurulur. Önceki adım `main`'de değilse önce o getirilir; asistan bunu söyler.

## Adımlar

| # | Hoca ne der (derste okunacak komut) | Asistan ne getirir | Durum |
|---|---|---|---|
| 1 | Şimdi tasarım belgesini aç, 05. sayfadaki oda şemasına bak. Bugün o şemayı yürünebilir hale getireceğiz. Yani şöyle: antre zaten var. Onun arkasına sarı salon, doğu duvarına revire açılan bir kapı, sonra da atölye, pompa odası ve sera gelsin.<br><br>Şimdilik malzemeyle, dokuyla hiç uğraşma; düz renkli kutular yeter. Ama ölçüler belgedekiyle birebir aynı olsun, çünkü ileride katili koyduğumuzda koşu mesafeleri falan buna göre hesaplanacak. Odaların arasında gerçekten yürüyebilelim, kapı boşluklarından geçebilelim.<br><br>Çarpışma için de her duvara elle koordinat yazma, oda ölçülerinden otomatik çıkar. Atıyorum yarın yeni bir oda eklemek istediğimde tabloya bir satır yazayım, gerisini oyun halletsin. Odaları ayırt edebilmem için bir tuşla oda adlarını açıp kapatabileyim, mesela L.<br><br>Bir şey daha: cam kapının arkasından gelen ışık şu an havadan geliyor gibi. Onun bir kaynağı olsun, mesela salonun tavanındaki floresan paneli. Antrede görünen tek fark revir kapısı olsun, gerisine dokunma. Bitince antrenin önce/sonra görüntüsünü yan yana ver. | Etiket `ders/01-alti-oda` (commit `b64bc9c`, dal `hazir/oda-yerlesimi`) | hazır |
| 2 | Şimdi oyunun yapısına bir bakalım. Bu oyunun özü dönüş yolunu bulmak, değil mi? Ama sarı salon tek oda olunca hiç kaybolma hissi yok; girip çıkıyorsun. Onu küçük bir labirente çevirmeni istiyorum. Mesela antrenin arkasında 3×3'lük bir ızgara düşün: ortada sera, çevresinde sarı ara odalar, kenarlarda atölye ve pompa.<br><br>Ama dikkat, odalar ne tamamen aynı olsun ne tamamen farklı. Hepsi aynı olursa oyuncu yönünü hiç bulamaz, bezer. Hepsi farklı olursa her oda bir tabelaya döner, labirent kendiliğinden çözülür. Benim kafamdaki şu: iskelet aynı kalsın, aynı kolonlar, aynı kapı yerleri. Ama her oda farklı bir zamandan gelmiş gibi döşensin, sanki paralel evrenlerden kopup gelmiş gibi. Atıyorum biri 2010'lar ofisi, biri 90'lar, biri 70'ler turuncusu, biri 50'ler.<br><br>Eve doğru ilerledikçe zaman geriye aksın, çıkışa doğru yeni dönemlere dönülsün. Bu kuralı oyuncu kendisi fark etsin, biz söylemeyelim. Birbirinin döndürülmüş kopyası olan ikiz odalar da olsun; onları küçük bir ayrıntı ayırsın, mesela aile fotoğrafında kesilen kişi ya da tavanda kayık bir karo.<br><br>Sera camın arkasından görünsün ama her yerden girilmesin: hedefi baştan görelim, yolu saklı kalsın. Bütün dönemler sarı tonlarında kalsın ki antrenin yeşili pusula gibi dursun. Tasarım belgesindeki haritayı ve dönemleri de buna göre güncelle, önce/sonra görsellerini ver. | Etiket `ders/02-labirent` (commit `8e51710`, dal `hazir/oda-yerlesimi`) | hazır |
| 3 | Tamam, şimdi etkileşim sistemini kuralım. Şöyle düşün: oyuncu bir şeye baktığında ekranın ortasında küçücük bir ipucu çıksın, 'E · Aç', 'E · İncele' gibi. Her yere bakınca değil, yalnızca gerçekten bir şey yapabileceğimiz nesneye bakınca. E'ye basınca da o şey olsun.<br><br>Mesela cam kapı menteşesinden dönerek, antreye doğru açılsın. Açıkken kanatlar engel olsun, boşluktan geçelim. Kapı açılınca ışık da değişsin; camdan düşen o pencere deseni kaybolsun. Eşikte dururken de kapı kapanmasın, kafamıza kapanmasın yani.<br><br>Konsoldaki günlüğü E ile elimize alalım. İncelerken fareyle istediğimiz yöne çevirebilelim: ön kapağı, arkası, sırtı, hiçbir açıda takılmasın. Arka kapakta labirentin kuralını ima eden bir ipucu olsun, mesela 'Duvarlar gençleşiyorsa doğru yoldasın.' Elimizde bir şey varken yürüyemeyelim.<br><br>Çekmeceler ray üzerinde açılsın. Birinin içinde atıyorum eksiksiz aile fotoğrafı olsun, onu da çevirip arkasını okuyabilelim. Revirdeki dolabın kapağı açılsın; ileride katilden orada saklanacağız. Kilitli kapılar E'ye basınca yalnızca 'kilitli' demesin, neyin eksik olduğunu söylesin ki oyuncu ne araması gerektiğini anlasın. Her etkileşimin kendi küçük sesi olsun: mandal, gıcırtı, çekmece, sayfa. Bitince önce/sonra görüntüsünü ver. | Etiket `ders/03-etkilesim` (commit `7d25e4e`, dal `hazir/etkilesim`) | hazır |
| 4 | Şimdi bulmacaları bağlayalım, ama bir şeye çok dikkat et: oyun hiçbir yerde soruyu yazıyla sormasın. 'Şu sırayla bas', 'önce şunu yap' diyen levhalar olmasın. Kilit biçimiyle sorsun, ev cevaplasın; oyuncu kendisi fark etsin.<br><br>Benim kafamdaki şöyle: dış kapıda üç boş pim olsun. Kilidin altından gergin bir çelik tel çıkıp döşemedeki pirinç bir halkadan aşağı insin. Her bulmaca bir pimi kaldırsın ve pim kalkınca evin her yerinden duyulan metalik bir tık gelsin ki oyuncu ilerlediğini hissetsin.<br><br>Birincisi saatler. Labirentteki her dönem odasında o on yılın duvar saati olsun ve hepsi başka bir saatte durmuş olsun. Atıyorum 50'lerin bakalit saati yedide, 70'lerin turuncusu ikide, 90'ların grisi dokuzda, 2010'ların beyazı üçte; ikiz odalarda aynı saat. Atölyedeki alet kutusunda hiç yazı olmasın, önünde dört kadran olsun ve her kadran o saat çerçeveleriyle aynı malzemeden. Oyuncu rengi eşleştirip şifreyi kendisi çıkarsın. Kutu tek kadran için ipucu vermesin ki tahminle açılmasın. İçinden budama makası çıksın.<br><br>İkincisi su. Cevabı en başta elimize aldığımız günlüğün son satırına koy: 'Bir sonraki denemede önce beslemeyi kes.' Pompa odasındaki levhada yalnızca boru şeması olsun, talimat olmasın. Atölyedeki çarkı ince bir dal tutsun; makasla keselim, beslemeyi kapatalım, sonra tahliyeyi açalım. Sırayı karıştırırsak su geri püskürsün ama ceza olmasın, vanayı kapatıp tekrar deneyelim.<br><br>Üçüncüsü kök. Antredeki o tel serada ana köke sarılı olsun, aynı pirinç halkayla; oyuncu bağı kimse söylemeden kursun. Basınç düşmeden kök kesilmesin. Düşünce keselim, tel boşalsın, kapının dibindeki kök de çekilsin.<br><br>Kesme işleri E'yi basılı tutarak olsun, erken bırakınca yarım kalsın; perdeyi de makasla kesebilelim. Gördüğümüz ipuçları bir kamera günlüğünde biriksin, J ile açalım. Takılırsak bir süre sonra günlük yön göstersin ama cevabı söylemesin. Bir de şunu kontrol et: E duvarın arkasındaki şeye uzanmasın. Üç pim kalkınca kapı açılsın, görüntü kararsın, kayıt süresi çıksın. Tasarım belgesini de buna göre güncelle, önce/sonra ver. | Etiket `ders/04-bulmacalar` (commit `c0f204f`, dal `hazir/bulmacalar`) | hazır |
| 5 | Şimdi bir şeyi dürüstçe söyleyelim: elimizde aslında tek gerçek bulmaca var, o da saatler. Su adımında günlükte yazanı yapıyoruz, kökte de E'ye basılı tutup çıkıyoruz; bu bulmaca bile sayılmaz. Katili eklemeden önce üçüncü, gerçekten düşündüren bir bulmaca istiyorum. Ama iki kuralım var. Birincisi, hiçbir nesne soru sormasın; kasanın üstüne 'bunlar kim' yazmak da, yüzleri kazımak da soru sormaktır. Her şey oyunun hikâyesine yedirilmiş olsun. İkincisi, yeni bir sayı şifresi olmasın; olursa oyuncu saatlerden çıkan şifreyi orada da dener, ikisi birbirine karışır.<br><br>Benim kafamdaki şöyle: antredeki çekmecede zaten 1957'den kalma bir aile fotoğrafı var, arkasında 'Sera kurulurken' yazıyor. O fotoğrafa yeni dikilmiş bir fidan koy: pirinç halkalı bir saksıda duruyor, dibinde küçük bir teneke kutu var, yanında da demir kollu bir bank. Sonra labirentteki her dönem odasına aynı köşenin o on yılda yapılmış bir tablosunu as. Atıyorum 50'lerde fidan, 70'lerde ağaç büyümüş ve saksı çatlamış, 90'larda saksı kırılmış ve gövde banka dayanmış, 2010'larda gövde bankı yutmuş, sadece demir kolu dışarıda kalmış. Oyuncu labirentte gezerken ağacın büyüdüğünü kendi görsün, kimse 'bak' demesin.<br><br>Serada da birbirine benzeyen üç kalın kök olsun, her birinin gövdesine bir şey gömülü olsun ki 'farklı olanı seç' diye çözülmesin. Mesela birinde eski bir kova sapı, birinde sulama kabı ağzı, doğrusunda da bankın demir kolu ve dibinde saksının pirinç halkası. Basınç düşmeden kökler dikenli kalsın ki sıra bozulmasın. Yanlış kökü kesersek 'yanlış' diye bir yazı çıkmasın; kök inlesin, reçine taşsın, yeniden kapansın ve sesi bütün evde duyulsun. Katili eklediğimizde o ses onu çağıracak. Doğru kökü kesince gövde yarılsın, fotoğraftaki teneke kutu yuvarlansın, içinden kapının anahtarı çıksın.<br><br>Bu durumda antredeki tele gerek kalmıyor, çünkü hangi kökün doğru olduğunu o söylerdi; onu kaldır. Kilit de iki pim ve bir anahtar deliği olsun: saatler, su, anahtar. Takılırsak günlük 'Ağaçlar yer değiştirmez, yalnızca büyür' gibi yön göstersin ama cevabı söylemesin. Bir de anahtar evin en derin yerinde, serada çıksın ki oyuncu antreye kadar geri koşmak zorunda kalsın; katil gelince o dönüş yolu asıl gerilim olacak. Tablolar loş odalarda da seçilsin. Tasarım belgesini de buna göre güncelle, önce/sonra görsellerini ver. | Etiket `ders/05-fidan` (commit `dfe4b98`, dal `hazir/fidan`) | hazır |
| 6 | Üçüncü bulmacanın gelişmiş halini getir. Aşı kartları evin farklı yerlerinde saklı olsun. Oyuncu kartlardaki izleri karşılaştırıp kutunun pirinç pimlerini toplasın. Cevap kilidin yanında yazmasın. Birçok yol dış bileziğe ulaşsın ama yalnızca doğru aşı kutuyu açsın. | Etiket `ders/06-asi-kilidi-v2` (commit `1cf52e4`, dal `hazir/asi-kilidi`) | hazır |
| 7 | 1950’ler salonunu getir. Antreyi referans alarak B4’ü baştan döşeyelim. Kapılar ve dört kolon aynı yerde kalsın. Pencereden gelen soğuk ışıkla lambaların sıcak ışığı birbirinden ayrılsın. Yaklaşınca radyonun kadranı, fincanlar ve aile fotoğrafındaki eksik kişi seçilsin. Oyuncu saati, sera tablosunu ve daldaki aşı kartını eskisi gibi kullanabilsin. Lambayı yürüyerek kontrol edelim. Kartlar evde yıllardır duran yıpranmış kâğıtlar gibi görünsün. | Etiket `ders/07-salon-1950-v2` (commit `68143d0`, dal `hazir/salon-1950`) | hazır |
| 8 | Şimdi kalan dönem odalarına geçelim. Görsel kaliteden ödün verme, her odanın kendi dönemine özgü eşyaları olsun. Bu sefer yakın planları ve hareket ederken ışıkları da kendin kontrol et. | Etiket `ders/08-donem-salonlari-v2` (commit `f23050a`, dal `hazir/donem-salonlari`) | hazır |
| 9 | Şimdi atölye, revir ve pompa odasına geçelim. Mesela atölyede o makası aldığımız kutu gerçekten birinin çalıştığı tezgâhın üstünde olsun. Revirde dolabı açıp içinden kartı alabilelim. Pompa odasına girdiğimde boruların nereden gelip nereye gittiğini takip edebileyim. Vanayı çevirince basıncın düştüğünü manometreden okuyabileyim. Her eşya yakından da salonlardaki kadar iyi görünsün. | Etiket `ders/09-servis-odalari` (commit `20b95e5`, dal `hazir/servis-odalari`) | hazır |
| 10 | Şimdi bir de serayı baştan tasarlayalım. Orayı pikabın arkasındaki camdan görüyorum ya, daha içeri girmeden dikkatimi çeksin. İçeride de saksılar, fide kasaları, birinin çalıştığı bir tezgâh olsun. Hangi kökü keseceğimi eski tablolara bakarak anlayabileyim. Mesela 1957’de bankın yanına dikilen fidan büyümüş, bankın demir kolu ve pirinç halka kökün içinde kalmış olabilir. Tezgâhın etrafından dolaşabileyim. | Etiket `ders/10-sera` (commit `e358d6c`, dal `hazir/sera`) | hazır |
| 11 | Şimdi optimizasyona gidelim bahçivandan önce. Three.js projesi nasıl optimize edilir araştır ve oyunu en optimize hale getir kalitede ödün vermeden. Çünkü şuan çok akıcı değil benim bilgisayarımda | Etiket `ders/11-optimizasyon` (commit `7145b2c`, dal `hazir/optimizasyon`) | hazır |
| 12 | Şimdi ana kapı iki taraftan ayrı ayrı çizildiği için çok kalın duruyor. Bunu tek kapı olacak şekilde ön tarafın kalitesiyle yeniden yazalım. Kapıyı açınca ve diğer kapıların yanından geçerken dokular karıncalanıyor, onu da düzeltelim. Her odada dört kolon olması şart mı? Odaların ortasını da kullanalım. Bilgisayar masasındaki telefonu, koltuğu ve vanadan püsküren suyu yeniden yapalım. Su yere çarpıp biriksin. Daha fazla eşyayla etkileşime geçebilelim. Mesela telefonda oyunun temasına uygun bir konuşma olsun, seslendirmeyi sonra ekleriz. Bir de pikaplı odanın arkasındaki sonsuz kolonların arasına gidebilir miyiz? Plağı çalınca oraya ışınlanalım. Bir şey bizi kovalarken yolu bulup eve dönelim ve kaldığımız yerden devam edelim. | Etiket `ders/12-yanki` (commit `2db719e`, dal `hazir/yanki`) | hazır |
| 13 | Artık Bahçıvan'ı ekleyelim, ama önce belgenin 09 ve 10. sayfalarını oku, sayılar orada. Şöyle istiyorum: katil baştan evde olmasın, saat dolunca gelsin. Üç sayaç olsun. İlki antrede ilk adımla başlasın, dört dakika, makası alınca dursun. İkincisi makasla başlasın, beş dakika, basınç sıfıra inince bitsin. Üçüncüsü iki dakika; ya süre dolunca ya kök kesilince, hangisi önceyse, gelsin.<br><br>Gelişini önceden duyalım: son 30 saniyede saat zili ve servis lambası, sonra dışarıdan anahtar sesi, 6 saniye sonra kapı açılsın. Ve oyuncunun göremediği, en az iki oda uzaktaki girişten girsin, burnumuzun dibinden değil.<br><br>İçerideyken yalnızca açık geçitleri dolaşsın. Gürültü duyarsa kaynağına gitsin, bizi görürse 3,45 m/sn ile kovalasın. Atıyorum iki köşe döndük, izimizi kaybetsin, son gördüğü yerde 12 saniye arasın. Dolaba girdiğimizi gördüyse açsın; görmediyse yerimizi bilmesin, yani hile yapmasın.<br><br>Vurmadan önce omzunu 0,65 saniye geri çeksin ki kaçma şansımız olsun. İlk darbe yaralasın, ikincisi öldürsün; revirdeki iğneyle yaralıyken bir kez iyileşelim. Koşu bir enerji bütçesine bağlı olsun: 4,8 m/sn, tam depo 5 saniye. Halı sessiz, ahşap eşik gürültülü olsun. Yaklaştığında kamera görüntüsü bozulsun, ayak sesini duyalım. Yakalanırsak antreden yeniden başlayalım. Korkutucu ama adil olsun: hep bir kaçış yolu olsun. | Bahçıvan: sayaçlar, devriye, ses ve görüş, darbe ve iğne | planlandı |
| 14 | Oyun boyunca sesleri, ışık geçişlerini ve performansı kontrol edelim. Baştan sona oynayıp kalan sorunları düzeltelim. | Son kontroller | planlandı |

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

## 5 · Fidan

**Ne değişir.** Üçüncü bulmaca gerçek bir gözlem bulmacasına dönüşür. Ne sayı var ne de soru soran bir nesne; anahtarın yerini evin kendisi anlatır.

- **Fotoğraf (antre çekmecesi):** 1957'de, sera kurulurken çekilmiş. Önde pirinç halkalı saksıda yeni dikilmiş bir fidan, dibinde teneke bir kutu, sağda demir kollu bir bank.
- **Tablolar (her dönem odasında, saatin solunda):** Aynı köşe, o on yılın üslubunda.
  - 1950'ler: fidan, teneke, bank.
  - 1970'ler: ağaç büyümüş, saksı çatlamış.
  - 1990'lar: saksı kırık, gövde bankın ayağına dayanmış.
  - 2010'lar: gövde bankı yutmuş, yalnızca demir kolu dışarıda.
- **Sera:** Birbirine benzeyen üç kök. Gövdelerinde sırasıyla bir kova sapı, bankın demir kolu (dibinde pirinç halka) ve bir sulama kabı ağzı var. Basınç düşmeden dikenler açık.
- **Yanlış kök:** E 2 sn basılı tutulup kesilirse kök inler, reçine taşar, kabuk yeniden kapanır ve ses bütün evde duyulur. Katil adımında bu ses katili çağıracak.
- **Doğru kök:** Gövde yarılır, teneke kutu yuvarlanır, içinden anahtar çıkar. Kapının dibindeki kök de çekilir.
- **Dış kapı:** İki pim (saatler, su) ve bir anahtar deliği. Antredeki tel kaldırıldı.
- **İpucu:** "Fotoğraftaki fidan hâlâ bu evde olmalı.", yanlış kesimden sonra "Ağaçlar yer değiştirmez, yalnızca büyür."

**Gösterim (yaklaşık 15 dk)**
1. Önce/sonra görseli: `output/Fidan-once-sonra.jpg`.
2. Sınıfa önce durumu sor: "Elimizde kaç gerçek bulmaca var?" Su ve kökün neden bulmaca sayılmadığını konuşun.
3. Bir öğrenciye çekmecedeki fotoğrafı elde çevirt. Hiçbir şey söyleme.
4. Labirentte B4'ten B1'e doğru tabloları sırayla göster. "Bu tablolarda değişen ne?" diye sor.
5. Serada üç kökü göster. Sınıf hangisini keseceğine oylasın. Önce bilerek yanlışını kes: sesi dinlet, "Bu ses neden bir ceza?" diye sor.
6. Doğru kökü kes, tenekeyi al, antreye koş ve anahtarı tak.
7. `photo.js`'te aynı çizim fonksiyonlarının hem fotoğrafı hem dört tabloyu nasıl ürettiğini göster (`tree` ve `bench`'teki `stage`).

**Anlatılacaklar**
- Hikâyeye yedirilmiş ipucu: kilit soru sormaz, ev anlatır. Kasanın üstüne soru yazmakla bir fotoğrafın içine fidan koymak arasındaki fark.
- Her kilidin kendi dili: kutu rakam ister, su sıra ister, fidan bir yer ister. Aynı türden iki şifre oyuncunun kafasını karıştırır.
- "Farklı olanı seç" tuzağı: üç kökün de gövdesinde bir şey var; doğrusunu yalnızca tablolar söyler.
- Ceza dünyanın içinde: yanlış hamle yazıyla değil, sesle ve kaybedilen zamanla ödenir.

**Öğrencilere görev:** Her grup kendi odası için zamanla değişen bir nesne tasarlasın (bir halı, bir kapı, bir pencere). Dört dönemde nasıl göründüğünü çizsinler ve bugünkü halinde neyin aynı kaldığını işaretlesinler.

---

## 6 · Aşı kilidi

**Derste çağırma cümlesi**

> Üçüncü bulmacanın gelişmiş halini getir. Hani serada anahtarı almak için kutunun halkalarını çevirdiğimiz aşı kilidi.

“Yeni anahtar bulmacasını getir” veya “Anahtar bulma cihazını getir” de bu adıma karşılık gelir. Sadece fotoğrafı, tabloları ve üç kökü isteyen komut 5. adıma aittir.

**Hazırlık kaydı · 19 Aralık 2026**

- Başlangıç `hazir/fidan` · `ders/05-fidan` · `dfe4b98`
- Güncel çıktı `hazir/asi-kilidi` · `ders/06-asi-kilidi-v2` · `1cf52e4`. Derste 5. adımdan sonra doğrudan bu etiketi getir.
- Durum **hazır**. Oyun kodu derste birleştirilecek. Sıradaki hazır adım 1950’ler salonu.

**Hocanın verdiği ilk komut**

> Şimdi bu oyunu ders dışında yaparken belli bir plana sadık kalarak yapıyoruz. Bu planı mevcut ritimlerden okuyabilirsin. Yani güncellemeyi son dalın üzerinden ilerletip ayrı bir dal olarak açıyoruz. Hangi prompt girip hangi çıktıyı aldığımızı da bir rapora yazıyorsun main branch'indeki. Derste çünkü ben diyeceğim ki atıyorum, şu an ders dışında bu geliştirmeyi yapacağız. Derste ben bu geliştirmeyi getir dediğimde hemen getiriyor biliyor olman lazım. Şimdi geliştirmemiz şu, son yaptığımız üçüncü bulmacayı beğenmedim yani. Anahtarı bulmamızı sağlayan bulmaca bence çok basit. Hani böyle biraz daha kompleks, daha gerçek bir oyun bulmacası olmalı. O yüzden oyundaki bu bulmacaları gözden geçir. Üçüncü bulmacayı çok daha gerçek bir oyunda olacak seviyeye getirmeni istiyorum

**Ek yönlendirme**

> Bu arada hepsi yani ağaç fikri olmak zorunda değil, daha iyi bir fikrin varsa onu da uygulayabiliriz. Anahtar bulma cihazı için

**Aynı adım için gelen geri bildirim**

> Şimdi bulmacanın yanında neyin hangi sırayla birleştiği net bir şekilde yazıyor. Bunu deneyerek çok kolay bulamaz mı sence? O yazmasa bile, yine tek bir gidiş yolu olduğu için, tek bir bağlantı yolu olduğu için deneyerek bulması kolay değil mi? Hani oyuncun odalarda gezip bir cevap aramasına gerek yok sanki gibi düşünüyorum. Ne diyorsun? Bu arada buna bir güncelleme yaparsak aynı branch'i güncelle. Yeni açma

> Evim farklı yerlerinde olsun kartlar. Atıyorum biri çekmecede, biri bilmem ne odasında bir masada, biri farklı bir yerde, biri belki dolabın içinde. Böyle farklı farklı yerlerde olsun. Biri atıyorum dalda olabilir dediğin gibi ama hepsi farklı yerlerde olsun genel olarak

**İlk çıktıda ne eksikti?**

`f05b6f1` sürümünde dönem tablolarındaki tekil örnekler kilidin yanında gösteriliyordu. Tabloları incelemeden çözüm de mümkündü. 4.096 konumdan 28’i mandala ulaşıyor, bunlardan sadece ikisi dört ayrı işaret kullanıyordu. Dört bitkiyi birer kez kullanmayı düşünen oyuncu iki denemeyle çıkabiliyordu. Bu sürümün `ders/06-asi-kilidi` etiketi karşılaştırma için saklandı.

**Güncel çıktı · Kayıp kartlar**

1. Saatler, su düzeni, 1957 fotoğrafı ve dönem tablolarındaki büyüme öyküsü korunur. Kökün yerini fotoğraf ve tablolar anlatır. Kartlar dört ayrı fiziksel nesnedir. E ile herhangi bir sırada toplanır. Çekmece ve dolap kapalıyken içlerine uzanılamaz.
2. Her kartın üzerinde iki iz ile bir pirinç pim var. Pimler kilidin köşelerindeki yuvalara oturur. Tek pim bile eksikse doğru dizilimle de kapak açılmaz. Bunlar dış kapının saat ve su pimlerinden ayrıdır.
3. Fotoğrafın arkasında “İlk yıl özde. Tutan aşı bir sonraki kayıtta da iz bırakır.” yazılı. İlk kartı ikinciyle, ikinciyi üçüncüyle, üçüncüyü dördüncüyle karşılaştır. Son kartın karşılığı, doğru kök kesildiğinde kütükte beliren iki iz. J günlüğü yalnızca bulunmuş kayıtları gösterir. Kilidin yanında cevap kartları yoktur.
4. Her halkada altı kanal ve on iki konum var. Reçineyi merkezden dış bileziğe taşıyan farklı yollar kurulabilir. Reçine yalnızca mandalı denerken görünür. Kopuk yol, eksik pim ve yanlış aşı farklı tepki verir. Oyun tek bir bitkinin doğru olup olmadığını söylemez. Oyuncu geri döndüğünde halka ayarları korunur.

**Gösterim (yaklaşık 15 dk)**

1. `output/Asi-kilidi-once-sonra.jpg` görselini aç. İlk kilitte neden bütün olasılıkları saymanın yanıltıcı olduğunu tartışın.
2. Antrede sağ çekmecedeki fotoğrafı çevir. Sol çekmeceden ilk kartı al. Başka bir öğrenciye revir dolabını açtır. Kartları karşılaştırıp iki kayıtta da kalan izi bulmalarını iste.
3. B4’te bakalit saatin yanındaki dala ve C’de makas kutusunun yanındaki tezgâha bak. Bir kartı bilerek bırak. Saatler ve suyu çöz. Serada bank kolu ile pirinç halkayı bulup kökü kes. Kütükteki izlerle son kartın ilişkisini sor.
4. Kutuyu E ile incele. W/S halka seçer, A/D çevirir, Boşluk mandalı dener. Eksik pimi göster. E ile bırak, kartı al ve geri dön. Ayarlar korundu mu? J ile bulduğun kayıtları incele.
5. Önce dış bileziğe ulaşan yanlış yolu, ardından doğru aşıyı göster. Kutudaki anahtarı ayrıca al, antrede kilide tak ve çık. `graft-cards.js` kartları yerleştirir. `graft.js` içindeki `trace` bağlantıyı, pimleri ve ortak izleri ayrı ayrı kontrol eder.

**Öğretmen için çözüm**

| Kayıt | Bulunduğu yer | İki iz | Sonraki kayıtta kalan iz |
|---|---|---|---|
| 1957 | Antre konsolunun sol çekmecesi | Çiçek, eğrelti | Çiçek |
| 1974 | Revir dolabının iç arka yüzü | Dikenli dal, çiçek | Dikenli dal |
| 1992 | B4’te bakalit saatin sağındaki kuru dal | Dikenli dal, çift yaprak | Çift yaprak |
| 2011 | Atölye tezgâhı, makas kutusunun yanı | Çift yaprak, üç meyve | Üç meyve |
| Bugün | Seradaki kütük | Palamut, üç meyve | Son karşılaştırma |

Dört pimle, halkalara ilk kez dokunurken, içten dışa hızlı gösterim için `DDD S DDDD S AAA S AAA` ardından Boşluk. Son grupta yalnızca bir A ile durup Boşluk tuşuna basarsan yanlış bir aşı dış bileziğe bağlanır. İki A daha ve Boşluk ile düzelir.

**Kontrol** · `npm run test:asi` 20.736 konum taradı. 1.296 bağlantıdan 360’ı dört farklı işaret içeriyor. Dört pim takılıyken tek çözüm var. Test her pimi tek tek eksilterek o çözümün engellendiğini, kapalı saklama yerlerini, kartların tek sefer alınmasını, hatalı yolları, ayarların korunmasını ve saatlerden çıkışa kadar oyun zincirini doğruladı. `npm run portable` ile çevrimdışı oyun açıldı. `npm test` yine aynı dokuz eski antre referansında fark bildirdi. Referanslar değiştirilmedi.

**Yerel materyaller** · Tasarım PDF’inin 05 ve 07. sayfaları güncel. Bu bilgisayarda `output/hazir/Asi-kilidi.html` sabit oyun görüntüleriyle kısa prova sunar. A/D yer değiştirir, E açar veya alır, J günlüğü gösterir, R başa döner. Tam oyun `output/Sarmasik-Antre.html` dosyasında. PDF ve çevrimdışı sürümler Git dışında tutulur.

**Öğrencilere görev** · Bir karttaki iki izden birini değiştirin. Değişikliğin iki komşu karşılaştırmayı nasıl etkilediğini ve tek çözümün korunup korunmadığını test edin.

---

## 7 · 1950’ler salonu

**Derste çağırma cümlesi**

> 1950’ler salonunu getir.

“B4’ün yeni hâlini getir” ve “Radyolu salonu getir” de bu adıma karşılık gelir. Önce 6. adımın güncel etiketi `ders/06-asi-kilidi-v2` birleştirilmiş olmalı.

**Hazırlık kaydı · 19 Aralık 2026**

- Dal `hazir/salon-1950`, başlangıç `hazir/asi-kilidi` (`1cf52e4`).
- Güncel etiket `ders/07-salon-1950-v2`, commit `68143d0`. Durum **hazır**. Oyun kodu derste birleştirilecek. İlk sürüm `ders/07-salon-1950` (`47aa91f`) yalnızca karşılaştırma için saklandı.
- B4, dönem salonları, atölye, revir, pompa, sera, optimizasyon ve plağın B yüzü hazır. 13. adım ve sonrası önerilen çalışma sırası.

**Girilen istemler**

> Sıradaki adım ne olsun template olan odaları referans olana salonu baz alarak baştan tasarlamak mı?

> Başla Görsel kaliteden ödün verme

**Aynı dalda ikinci çalışma · Beş oyun içi görüntüyle gelen geri bildirim**

> bunlar oyunun geri kalanıyla aynı seviyede değil bana düzelttirme bu tarz şeyleri kendin düşün lambanın aynı seviyede değil dememin sebebi modeli değil ışık hüzmesi hareket ederken çok yapay hareket ediyor lamba etrafındaki diğer eşyalarında görselleri bıraktım. yıl ve sembol olan kartta çok sırıtıyor evde yıpranmış bir kağıt parçası gibi olmalı

> devam et

**Çıktı**

B4’ün 7,2 × 7,2 metrelik planı, 2,65 metrelik tavanı, dört kolonu ve iki geçidi korundu. Antredeki ahşap ve sıva dokuları salonun desenli duvar kâğıdı ve krem rengi lambrileriyle birlikte kullanıldı. Kadife perdelerin arasından düşen soğuk pencere ışığı halıda gölge oluşturuyor. Aplik radyolu konsolu aydınlatıyor. Tavandaki ampul hafifçe titreşiyor. C ile konfor moduna geçildiğinde ışığı sabitleniyor.

Konsolun sağındaki aile fotoğrafında dördüncü kişi kesik. Sehpadaki iki fincan ve eve dönüşü bekleyen birinin yazdığı mektup, eksik kişinin hikâyesini sürdürüyor. Bakalit saat yedide durmuş. Sera tablosunda saksının pirinç halkası, teneke kutu ve bankın kolu görünüyor. 1992 kartı hâlâ saatin sağındaki dalda. Bulmacaların çözümü değişmedi.

**İkinci çalışmanın çıktısı**

- Lambanın camı doğrudan ışıkla beyaza doyuyordu. Parlama, kamera hareketinde yer değiştiren düşük çözünürlüklü görüntü hücrelerinden hesaplanıyordu. Yeni sürüm, ışığın havadaki dağılımını ampulün konumundan ve görünen yüzeyin derinliğinden hesaplıyor. Cam ile ampul ayrı seçiliyor.
- Dört kaydın kâğıdı lekeli, kıvrık ve farklı yerlerden yırtık. Kâğıt kendi ışığını yaymıyor. Yıllar, işaretler, yerler ve pimlerin işlevi aynı. Saatin yanındaki dal incelerek çatallanıyor ve kart burgu ipten sarkıyor.
- Radyonun yeni skalası, göz göstergesi, kumaş örgüsü ve tırtıklı düğmeleri var. Vitrinde antredeki cilt modelleri ve desenli porselenler kullanıldı. Sehpadaki dantel, demlik, çay, kaşık ve mektup ile saatin kadranı yakın planda kontrol edildi.
- `npm run test:salon` beş yakın plan alır. Sabit pozlamada 17 karede parlak alanın büyüklüğünü ve kareler arasındaki değişimi denetler. Bu kontrol ve `npm run test:asi` geçti. İki çevrimdışı dosya da yeniden açıldı.

**Gösterim (yaklaşık 7 dk)**

Önce `output/Salon-1950-isik.mp4` videosunu oynat. Solda ilk sürüm, sağda son sürüm var. Aynı kamera hareketinde ışığın cam kenarından nasıl taştığını karşılaştır. Ardından `output/Salon-1950-yakin-plan.jpg` üzerinden kâğıt, radyo, vitrin ve sehpayı göster.

1. `output/Salon-1950-once-sonra.jpg` görselinde aynı üç kamera açısından eski ve yeni odayı karşılaştır. Kolonlar yerinde kalırken ışığın bakışı nasıl yönlendirdiğini sor.
2. `npm run dev` ile [salonun güney girişini](http://127.0.0.1:5386/#salon-1950) aç. “Keşfe başla”ya tıkla. H ile kamera yazısını gizle.
3. Pencereye dön. Sağ tıkla çay takımına ve mektuba yaklaş. Radyonun kadranını ve aile fotoğrafını göster. Öğrencilerden kimin eksik olduğunu bulmalarını iste.
4. Saat ile sera tablosunu E ile incele. Daldaki kartı al, J ile kaydı göster. Halının üzerinden doğu geçidine yürü.
5. `salon1950.js` içinde oda ve ışığı, `salon-furniture.js` içinde mobilyaları, `salon-kit.js` içinde ortak malzemeleri göster. Bir cismin ekranda görünmesiyle oyuncunun o cisme yürüyerek ulaşabilmesi arasındaki farkı tartışın.

**Kontrol** · `npm run test:asi` güney kapısından doğu geçidine ve üç ipucuna yürünebilir alanı taradı. Saati, tabloları, dört kartı, kilidin tek çözümünü ve çıkışı doğruladı. `npm run portable` ile üretilen iki çevrimdışı sürüm Chrome’da açıldı. `npm test` önceki sürümde de görülen dokuz antre referansında fark bildirdi. Referanslar korunuyor.

**Yerel materyaller** · `output/hazir/Salon-1950.html` doğrudan salondan, `output/Sarmasik-Antre.html` antreden başlar. İki dosya da çevrimdışı çalışır. Karşılaştırma görseli hazır dalda, çevrimdışı oyun dosyaları Git dışında tutulur.

**Öğrencilere görev** · Bir mobilyanın yerini değiştirin. İki kapı arasındaki yolun, kartın ve tablonun erişilebilir kaldığını hem oynayarak hem testle kontrol edin.

---

## 8 · Kalan dönem salonları

**Hazır** · 19 Aralık 2026 · `hazir/donem-salonlari` · `ders/08-donem-salonlari-v2` · `f23050a`
**Önkoşul** · `ders/07-salon-1950-v2` · `68143d0`

**Hocanın isteği**

> Şimdi kalan dönem odalarına geçelim. Görsel kaliteden ödün verme, her odanın kendi dönemine özgü eşyaları olsun. Bu sefer yakın planları ve hareket ederken ışıkları da kendin kontrol et.

**Derste söylenecek istek** · “Şimdi kalan dönem odalarına geçelim. Görsel kaliteden ödün verme, her odanın kendi dönemine özgü eşyaları olsun. Bu sefer yakın planları ve hareket ederken ışıkları da kendin kontrol et.”

**Çıktı**

- B1, 2010’ların arşiv odası oldu. Floresanların altında su birikintileri, etiketli çekmeceler, iki ekran, Türkçe klavye ve telefon var. Ekranlardan birinde seranın görüntüsü görünüyor.
- B2 ve B6’da 1990’ların tüplü televizyonu, video oynatıcısı, kasetleri, kumandası, çiçekli kanepesi ve dantelli sehpası var. B6’da tavan dizisi 30 cm kayıyor.
- B3 ve B5’te 1970’lerin desenli duvarları, kadife kanepesi, çevirmeli telefonu, pikabı, plakları ve hoparlörleri var. Küre lambanın ışığı sıcak, camın arkasında sera görünüyor.
- İkizlerin yerleşimi ve çarpışma alanları birlikte döner. Aile portresinde her seferinde başka biri eksiktir. Tablolarda saksı çatlar, kök banka dayanır ve sonunda gövdenin içinden yalnız demir kol görünür. Dönem saatleri aynı bulmaca değerlerini korur.
- Yakın planlarda çekmece etiketleri ve tuşlar ayrıntılandırıldı. B1’de lambayla çakışan dolaplar taşındı. Antreden gelen yeşil ışığın tavanda oluşturduğu sert parlama azaltıldı.

**Gösterim (yaklaşık 6 dk)**

1. `output/Donem-salonlari-once-sonra.jpg` üzerinde beş eski ve yeni görünümü karşılaştır. Öğrencilerden oda adlarına bakmadan dönemi anlatan üç eşya bulmalarını iste.
2. `npm run dev` ile [salon önizlemesini](http://127.0.0.1:5386/#donemler) aç. “Keşfe başla”ya tıkla. Üst sıradaki 1–6 tuşları yalnız bu önizlemede B1–B6’ya götürür. 4 ile 1950’ler salonuna da geçilebilir.
3. 1, 2, 3 ve 4 sırasıyla zamanda geriye git. Sağ tıkla etiketlere, kasetlere ve plaklara yaklaş. Saatleri ve sera tablolarını E ile incele. 5 ve 6 ile dönüş yolunda fotoğraflardaki eksik kişileri karşılaştır.
4. `output/Donem-salonlari-yakin-plan.jpg` ve `output/Donem-salonlari-isik.mp4` dosyalarını göster. Floresanların ve küre lambanın önünden geçerken çevredeki yüzeylerin nasıl aydınlandığına bak.
5. `period-rooms.js` içinde odanın nasıl döndüğünü, `period-furniture.js` ve `period-devices.js` içinde eşya geometrilerini göster. Bir koltuğu taşırsak yürünebilir alanda nelerin değişeceğini tartışın.

**Kontrol** · `npm run test:donem -- --video` 26 yakın plan ve beş kamera rotasında 320 kare üretti. Sabit pozlamada ardışık karelerin ortalama parlaklık farkı en fazla 2,10/255 oldu. Beyaza yaklaşan alan en fazla %0,08 ölçüldü. `npm run test:salon` ve `npm run test:asi` geçti. Altı salonun geçitlerine, saatlerine ve tablolarına erişim, dört kart, kilidin tek çözümü ve çıkış doğrulandı. `npm test` antrede önceden de fark veren dokuz açıyı bildirdi. Referanslar korunuyor.

**Yerel materyaller** · `npm run portable` ile üretilen `output/hazir/Donem-Salonlari.html`, `output/hazir/Salon-1950.html` ve `output/Sarmasik-Antre.html` Chrome’da çevrimdışı açıldı. İlk dosyada altı oda kısayolu ve yürüyüş kontrol edildi. Çevrimdışı HTML dosyaları Git dışında tutulur.

---

### 8. adımın ikinci sürümü

**Hocanın isteği**

> Kapılar texture karıncalanıyor ayrıca her modele özen göstermemişsin sadece bazıları iyi bana bunları düzelttirme bir daha düzelt ve diğer odalara geç soru sorma sona kadar

**Çıktı** · Kapıların içinde birbiriyle çakışan duvar ve kaplama yüzeyleri vardı. Her geçide tek kasa yerleştirildi. Gösterge ve tuşları olan bir VHS oynatıcı, ayrı sıvı ve cam yüzeyli ince belli bardak, desenli tabak, telefon kablosu, kumanda, fare ve arşiv kulpları aynı dalda yenilendi. İlk sürümün etiketi `ders/08-donem-salonlari` korunur. Derste doğrudan v2 çağrılır.

**Gösterim** · `output/Odalar-duzeltme-once-sonra.jpg` içinde iki eşikteki desenleri karşılaştır. B1’den B2’ye yürürken kasanın iç yüzüne yandan bak. Sağ tıkla VHS panelini ve çayı göster.

---

## 9 · Atölye, revir ve pompa odası

**Hazır** · `hazir/servis-odalari` · `ders/09-servis-odalari` · `20b95e5`

**Önkoşul** · `ders/08-donem-salonlari-v2`

**İstek** · Yukarıdaki düzeltme isteğinin “diğer odalara geç” bölümünün ilk üç odası.

**Derste söylenecek istek** · “Şimdi atölye, revir ve pompa odasına geçelim. Mesela atölyede o makası aldığımız kutu gerçekten birinin çalıştığı tezgâhın üstünde olsun. Revirde dolabı açıp içinden kartı alabilelim. Pompa odasına girdiğimde boruların nereden gelip nereye gittiğini takip edebileyim. Vanayı çevirince basıncın düştüğünü manometreden okuyabileyim. Her eşya yakından da salonlardaki kadar iyi görünsün.”

**Çıktı**

- Atölyede askılı aletler, testere, mengene, ahşap tezgâh ve kadranlı kutu var. Besleme çarkının etrafındaki ince bağ kesilince çark serbest kalır.
- Revirde eski fayans, yatak, serum askısı, radyatör, pansuman malzemeleri ve menteşeli dolap var. İğnenin yaralanma mekaniği 13. adımda ele alınacak.
- Pompa odasında motor, depo, cam boru, 0–6 bar kadranı ve tahliye vanası var. Sulama şeması kapının solundaki duvara taşındı.

**Gösterim (yaklaşık 6 dk)**

1. `output/Odalar-servis-once-sonra.jpg` görselinde eski planı yeni odalarla karşılaştır.
2. [Oda turunu](http://127.0.0.1:5386/#odalar) aç. 7 ile tezgâha, 8 ile revire, 9 ile pompa odasına geç. Aynı tuşlar `npm run portable` ile üretilen `output/hazir/Odalar.html` dosyasında da çalışır.
3. Revire dön, E ile dolabı aç ve kartı al. Atölyede ikinci kartı bul. Kadranların malzemesini duvar saatleriyle eşleştir. Kutuyu aç, makası al ve çarkı tutan bağı kes.
4. Önce beslemeyi kapatıp ardından tahliye vanasını aç. İbreyi ve cam boruyu izle. Şemanın işlem sırasını söylemeden bağlantıları nasıl gösterdiğini tartış.

**Kontrol** · `npm run test:asi` yürünebilir alanı, iki oda halkasını, kadranları, su sırasını, dört kartı, tek çözümü ve çıkışı denetler. `npm run test:odalar` yakın planları ve kamera konumlarını kontrol eder.

---

## 10 · Sera

**Hazır** · 19 Aralık 2026 · `hazir/sera` · `ders/10-sera` · `e358d6c`

**Önkoşul** · `ders/09-servis-odalari`

**İstek** · 8. adımın ikinci sürümünde tam metni kayıtlı olan “diğer odalara geç soru sorma sona kadar” isteğinin son odası. Ardından “Devam et” istendi.

**Derste söylenecek istek** · “Şimdi bir de serayı baştan tasarlayalım. Orayı pikabın arkasındaki camdan görüyorum ya, daha içeri girmeden dikkatimi çeksin. İçeride de saksılar, fide kasaları, birinin çalıştığı bir tezgâh olsun. Hangi kökü keseceğimi eski tablolara bakarak anlayabileyim. Mesela 1957’de bankın yanına dikilen fidan büyümüş, bankın demir kolu ve pirinç halka kökün içinde kalmış olabilir. Tezgâhın etrafından dolaşabileyim.”

**Çıktı** · Çatıya demir kemerler, gökyüzü ve sarmaşıklar eklendi. Ekim tezgâhında fide kasası, saksılar ve el küreği var. Üç gövdenin diplerinde kökler uzanıyor. Gömülü kova sapı, sulama kabı ağzı ve bank kolu farklı uzaklıklardan görünüyor. Pirinç halka ve tahta kalıntıları tablolardaki bankla eşleşiyor. Doğru kesimden sonra gövdeyle birlikte ipuçları çekiliyor, kütük ve kilitli kutu kalıyor.

**Gösterim (yaklaşık 5 dk)**

1. `output/Odalar-sera-once-sonra.jpg` üzerinden camın iki tarafından serayı göster. `output/Odalar-yuruyus.mp4` kaydında önce kapı kasasına, sonra dört odada ışıkların hareketine bak.
2. `npm run dev` ile [oda turunu](http://127.0.0.1:5386/#odalar) aç. Üst sıradaki 1–6 salonlar, 7 atölye, 8 revir, 9 pompa, 0 seradır. L oda adlarını açıp kapatır. Normal oyunu açmak için [antreden başla](http://127.0.0.1:5386/).
3. 3 ile pikabın arkasındaki camdan bak. 0 ile seraya geç. Tezgâhın çevresinde dolaş, üç gövdeyi E ile incele. Öğrencilere sera tablolarında hangi ayrıntıların kaldığını sor. Oda kısayolları bulmacaları çözmez.
4. Basınç düştüğünde doğru kökü kes. Dört kartla aşı kilidini çöz, anahtarı al ve antreye dön.

**Kontrol** · `npm run test:odalar -- --video` 29 açı ve beş yürüyüşte 240 kare üretir. Son kayıtta ortalama parlaklığın en büyük kare farkı 2,50/255 oldu. Beyaza yaklaşan alan en fazla %0,36 ölçüldü. `npm run test:asi` tezgâhın çevresini, geçitleri, kartları, su hattını, kilidi ve çıkışı doğruladı. 1950’ler salonunun hareket testi geçti. `npm test` daha önce de farklı çıkan dokuz antre açısını bildirdi. Referanslar yenilenmedi.

**Materyaller** · `output/Odalar-genel.jpg` ile `output/Odalar-yakin.jpg` hazır dalda saklanır. `npm run portable` sonrası `output/hazir/Odalar.html` ile çevrimdışı oda turu, `output/Sarmasik-Antre.html` ile normal oyun açılır. Chrome’da on oda kısayolu ve yürüyüş denendi.

---

## 11 · Bahçıvan öncesi optimizasyon

**Hazır** · 20 Aralık 2026 · `hazir/optimizasyon` · `ders/11-optimizasyon` · `7145b2c`

**Önkoşul** · `ders/10-sera`

**İstek** · “Şimdi optimizasyona gidelim bahçivandan önce. Three.js projesi nasıl optimize edilir araştır ve oyunu en optimize hale getir kalitede ödün vermeden. Çünkü şuan çok akıcı değil benim bilgisayarımda”

**Derste söylenecek istek** · “Şimdi optimizasyona gidelim bahçivandan önce. Three.js projesi nasıl optimize edilir araştır ve oyunu en optimize hale getir kalitede ödün vermeden. Çünkü şuan çok akıcı değil benim bilgisayarımda”

**Çıktı** · Kapılar ve sera camlarından görülebilen alanlar hesaplanıyor. Raflar, antredeki büyük nesne grupları ve gölge çizimleri buna göre ayrıldı. Model köşeleri paylaşılıyor. Işık katkısı sıfır olan piksellerde gereksiz malzeme hesabı atlanıyor. Malzemeler ve dokular girişte hazırlanıyor. Etkileşimlerde, görüşü kesebilecek üçgenler önce küçük kutularla sınanıyor. Çözünürlük, 35 ışık, gölge ayrıntısı, model ve kamera efektleri korundu.

**Gösterim (yaklaşık 5 dk)**

1. `PERFORMANS.md` içindeki tabloyu aç. 60 Hz ekranda bir kare için yaklaşık 16,7 ms bulunduğunu anlat. Cam kapının hareketinde gölgelerle çizilen üçgen sayısının 32,24 milyondan 8,44 milyona inişini göster.
2. `npm run dev` ile [antreden başla](http://127.0.0.1:5386/). Cam kapıya yaklaş, E ile açıp geri çekil. [Oda turunda](http://127.0.0.1:5386/#odalar) 3 ile pikabın arkasından seraya, 0 ile seradan salona bak. Sağ tıkla yakınlaş.
3. `npm run test:performans -- ders . 60 1 --gecit` ile ölçümü tekrarla. Tam karşılaştırma komutları, kaynaklar ve ölçüm sınırları hazır daldaki `PERFORMANS.md` dosyasında.

**Kontrol** · GTX 1650 ve Chrome 159 ile 1920 × 1080 çözünürlükte her sürüm için 12 rota, iki tur, 2.160 kare ölçüldü. 20 ms'yi aşan kare sayısı 669'dan 10'a indi. Kalanlar hareketli cam kapıdaydı. 20 sabit görüntü çifti ve 68 geçit bakışı karşılaştırıldı. Bulmacalar, çıkış, salonlar, ışık hareketleri ve çevrimdışı oda turu doğrulandı. `npm test` eski antre referanslarında dokuz fark bildirdi. Referanslar değiştirilmedi.

---

## 12 · Evdeki izler ve plağın B yüzü

**Hazır** · 20 Aralık 2026 · `hazir/yanki` · `ders/12-yanki` · `2db719e`

**Önkoşul** · `ders/11-optimizasyon`

**Hocanın özgün isteği**

> Şimdi ana kapı iki taraftan ayrı ayrı çizildiği için çok kalın duruyor. Yani iki kapı birleşmiş gibi ve arka tarafı da çok dandik duruyor bir kere. Bunu tek kapı olacak şekilde ön tarafın kalitesiyle yeniden yazalım. Ayrıca kapıyı açınca hala o tekstür flicker olayı gelmeye devam ediyor. Bazı kapılarda da yine aynı şekilde bazı tekstürler böyle karıncalanıyor. Onlar şimdi dört kolon her odada olmalı mı bilemedim. Odaları daraltıyor. Etkileşime geçilecek çok fazla şey yok. Burada bir sürü etkileşime daha fazla geçebileceğimiz öğe olsun. Bazı modeller hala kötü, yani bir bilgisayar masasındaki telefon mesela. Veya yine bilgisayarın olduğu odadaki koltuk belki daha iyi olabilir Suyun vanadan püskürmesi çok kötü. Dandik bir efekt. Gerçekten su püskürmüyor, gerçekten yerler su olmuyor. Basit bir PNG koyulmuş. Evet, daha fazla etkileşime geçilecek öğe kısmına katılıyorum Ayrıca şu DJ odasının arkasında görebildiğimiz sonsuz kolonların olduğu bölümü acaba gidebilmeli miyiz? Yani bir oda mı oraya bağlanmalı? Nasıl olmalı bilemedim. Orayı böyle havalı bir geçiş olabilir. Belki oyun bir noktada bizi oraya ışınlar. Bir olay gerçekleşince. Sonra biz oradan çıkışı arayabiliriz. Ama orası daha büyük olmalı. Mesela bir öğeyle etkileşime geçince bizi oraya ışınlar. Biz orada da yine bir şey öğreniriz. Ya da bir şey öğrenmesek de olabilir. Bizi bir şey kovalar belki. O kovalamacadan çıkabilirsek doğru o. Birbirini tekrarlayan kolonlar arasında doğru yolu bulabilirsek tekrardan eve geliriz ve bu maceraya devam ederiz gibi. Odaların hep dört köşesine bir şey yerleştirilmiş. Ortaları boş. Revize edilebilir. Bir odadaki telefonla konuşunca gerçekten bir oyunun temasına uygun bir konuşma yapılabilir oraya. Daha sonra Eleven Labs'ı bağlayıp konuşmayı oynatabiliriz. Şimdi altyapıyı hazırlanabilir belki. Onun haricinde sen bu fikirlere genel olarak ne diyorsun? Ayrıca main branch'indeki ders akışını güncellerken bahçıvan optimizasyonu getir görüntü kalitesini koruyarak onu nasıl hızlandırdığımızı aynı notlarda ölçelim değil, ben sana nasıl prompt girdiysem onun gibi cümlelerle güncelle. Diğerleri de aynı şekilde mesela yediye kadar, yedinci adıma kadar benim yazdığım gibi yazıyor. Bak   yedinci adımını mesela referans al, diğer adımları da sekizden itibaren yaptığımız diğer adımları da ona göre güncelle. Yani bana getir demeyeceğim. Onu gerçekten sana yaptıracakmış gibi söyleyeceğim

**Derste söylenecek istek** · “Şimdi ana kapı iki taraftan ayrı ayrı çizildiği için çok kalın duruyor. Bunu tek kapı olacak şekilde ön tarafın kalitesiyle yeniden yazalım. Kapıyı açınca ve diğer kapıların yanından geçerken dokular karıncalanıyor, onu da düzeltelim. Her odada dört kolon olması şart mı? Odaların ortasını da kullanalım. Bilgisayar masasındaki telefonu, koltuğu ve vanadan püsküren suyu yeniden yapalım. Su yere çarpıp biriksin. Daha fazla eşyayla etkileşime geçebilelim. Mesela telefonda oyunun temasına uygun bir konuşma olsun, seslendirmeyi sonra ekleriz. Bir de pikaplı odanın arkasındaki sonsuz kolonların arasına gidebilir miyiz? Plağı çalınca oraya ışınlanalım. Bir şey bizi kovalarken yolu bulup eve dönelim ve kaldığımız yerden devam edelim.”

**Çıktı**

- Antredeki çift kanatlı kapının her kanadı iki taraftan görülen tek bir gövdeye sahip. Camları, ahşap çerçeveyi ve pirinç donanımı iki yönden de görebiliyoruz. Kasalarda aynı yüzeye denk gelen parçalar ayrıldı.
- Bilgisayar odasındaki dört kolon kalktı. Diğer dönem odalarında ikişer kolon kaldı. Referans salon B4 olduğu gibi korundu. Oda içlerine plak kasaları, makaralı teyp ve revir arabası yerleştirildi. Telefon, çalışma sandalyesi ve deri koltuk yenilendi.
- Vanadan basınca göre su fışkırıyor. Damlalar yere çarpıp sıçrıyor, ıslanan alan dalgalanıyor ve vana kapandığında zamanla kuruyor.
- Evde 23 ek etkileşim noktası var. Telefon görüşmeleri altyazıyla ilerliyor ve günlüğe kaydoluyor. Seslendirme dosyaları için `voices/README.md` hazır. Henüz ses kaydı veya ElevenLabs bağlantısı yok.
- B3 veya B5'te plağın B yüzü oyuncuyu yaklaşık 40 × 47 metrelik, 120 kolonlu bir alana taşıyor. Oyuncuyu kökler takip ediyor. Yakalanınca tekrar denemek mümkün. Çıkışı bulunca telefon konuşması değişiyor. İki durumda da oyuncu ilerlemesini koruyarak pikaba dönüyor. Bu bölüm isteğe bağlı. Bahçıvan 13. adımda.
- 8. adımdan başlayarak derste söylenecek istekler hocanın geliştirmeyi ilk kez tarif edeceği şekilde düzenlendi. 9 ve 10 için ortak isteğin ilgili kısımları ayrı örneklere dönüştürüldü.

**Gösterim (yaklaşık 7 dk)**

1. `output/Yanki-once-sonra.jpg` görselini aç. `npm run dev` ile [antreden başla](http://127.0.0.1:5386/). Cam kapıyı E ile aç. Kasaya yandan yaklaş, eşiği geçip kapının arkasına dön.
2. [Oda turunda](http://127.0.0.1:5386/#odalar) 1 ile bilgisayar odasına git. Masadaki telefonu cevapla. Konuşmadaki yeşil ışık ipucunu J ile günlükte göster.
3. 9 ile pompaya geç. Beslemeyi kesmeden tahliye vanasını aç ve suyun çarptığı zemini izle. Vanayı kapatıp ıslaklığın nasıl değiştiğine bak.
4. 3 ile 1970'lerin salonuna geç. Önce düz yürüyerek odanın ortasına gel, sağa dön ve pikaba yaklaş. Plağa bakıp E'yi basılı tut.
5. Yeşil ışıklı geçitleri sırasıyla solda, sağda ve tekrar solda ara. Cam kapıya ulaş. Yakalanırsan pikaptan tekrar deneyebilirsin. Çıkışı bulduktan sonra 1 ile telefona dön ve bu kez kimin cevap verdiğine bak.

**Kontrol** · `npm run test:yanki` ile 17 etkileşim hedefi, telefon ve takibin iki sonucu kontrol edildi. 56 açıdaki derinlik karşılaştırmasında farklı çıkan piksel toplamı 15.440'tan 269'a indi. Bu değer üst üste binen yüzeyleri saptamaya yardımcı oluyor. Hareket sırasındaki karıncalanmayı doğrudan ölçmüyor.

Bulmacalar ve çıkış, oda turları, ışık hareketleri ve 68 geçit açısı kontrolleri geçti. Çevrimdışı oda turunda Türkçe metin, pikapla geçiş ve yakalanınca dönüş denendi. `npm test` eski antre referanslarında dokuz fark bildirdi. Referanslar korunuyor.

---

## Birleştirme adımları

1. `git status` temiz mi, `main`'de mi olduğumuza bak. Değilse durumu hocaya söyle.
2. `git fetch origin --tags`, ardından `git merge --no-edit <etiket>`.
3. Çakışma olursa dur ve hocaya göster. Hazır parçayı derste yeniden yazma.
4. `npm run dev` ile oyunu aç (127.0.0.1:5386) ve yukarıdaki gösterim adımlarını izle.
5. `npm test` görsel farkları raporlar. Referansları (`npm test -- --update`) yalnızca hoca onaylarsa yenile.
6. Hoca onaylayınca `git push origin main` ve tablodaki durumu `derste gösterildi` yap.

**Bilinen not:** Görsel test referansları, ilk odadaki lens düzenlemelerinden beri güncellenmedi. `main`'de de 9 görünüm "değişti" çıkıyor. Bu bir hata değil; referans yenileme hocanın onayını bekliyor.
