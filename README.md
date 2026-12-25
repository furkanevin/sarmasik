# Sarmaşık

Göğüs kamerası (bodycam) bakış açısıyla oynanan, Three.js ile tarayıcıda çalışan bir korku oyunu. Ders kapsamında öğrencilerle birlikte geliştiriliyor.

## Tarayıcıda oyna

**[Sarmaşık'ı hemen oyna](https://sarmasik.k7v4m9.workers.dev)** — kurulum gerekmez; bilgisayarda klavye, fare ve kulaklıkla oynanır.

## Çalıştırma

```
npm install
npm run dev
```

Tarayıcıda `http://127.0.0.1:5386` adresini aç. Canlı web yayınını güncellemek için `npm run deploy:web` çalıştır.

## Kontroller

WASD yürü · Fare bak · E etkileşim (kesmek ve şalteri kaldırmak için basılı tut) · F fener · J kamera günlüğü · Sağ tık yakınlaş · 1 tabanca · 2 şişe (yeniden basınca kılıfa) · Sol tık ateş et ya da fırlat · Shift koş (7 saniyelik nefes) · C kamera konforu · H gösterge · Esc duraklat

Kayıt elektriksiz başlar. Işıklar açık denemek için adresin sonuna `#isikli` ekle. Geliştirme sürümünde tarayıcı konsolundan `oyun.events.fire('saklambac')` gibi bir çağrı istenen korku olayını hemen başlatır; adların listesi `oyun.events.names`.

## Kamera

Kamera göğüstedir ve fareyi doğrudan izler (`bodycam.js`); fener eli hafif geriden süzülür (`torch.js`), şişe de aynı yayla döner (`defense.js`). Elin önden, kameranın arkadan döndüğü hâl ve ceket hışırtısı denendi, beğenilmedi, geri alındı.

**Seken ışık.** Fenerin vurduğu yüzey odaya solgun bir ışık geri verir (`torch.js`, `BOUNCE`): hüzmenin ucuna konan, gölgesiz ikinci bir ışıktır, rengini odanın duvarından alır (`main.js`, `SPILL`), parlak zeminde lamba gibi yansımaz.

**Kamera yazısı.** Solda kayıt süresi ve pil, sağda tarih ve cihaz numarası görüntüye yanar (`lens.js`). Pil oyunun saatiyle ağır ağır iner, %20’nin altında yanıp söner, oyunu bitirmez. Dönerken arkadaki oda bulanır, eldekiler net kalır.

Sınaması `npm run test:kamera`; pencere boyu değişince görüntünün bozulmadığını `npm run test:ekran` sınar.

## Bahçıvan

Evin sahibi. Elektrik gelmeden gelmez. Aşağıdaki sayılar ilk yakalanıştan sonrası içindir; ondan önceki av aşağıda. Makası 4 dakikada bulamazsan ya da makastan sonra suyu 5 dakikada boşaltamazsan girer. Kök kesilince altı saniyede gelir ve gitmez. Gelmeden önce uzak bir zil çalar, pompa odasının lambası kısılır, son altı saniyede hangi kapıda olduğu duyulur.

- **Gözü:** Duvar, kapalı kapı ve kolon görüşünü keser. Yanan fener seni uzaktan ele verir.
- **Kulağı:** Tahtada ve fayansta koşu 9 m, yürüyüş 4 m; halıda koşu 4,5 m, yürüyüş sessiz. Telefon görüşmesi 12 m.
- **Hızı:** Kovalarken 2,7 m/sn, en çok 2,9; sen koşarken 3,95, yürürken 1,86. Koşan arayı açar, duran ya da çıkmaza giren yakalanır.
- **Kapılar:** Arkandan kapattığın kapıda durur, kolu zorlar, omuz atar; geçmesi üç saniyeye yakın sürer.
- **Saklanmak:** `E` ile gir ve çık. Yalnız girerken gerçekten gördüyse çeker. Görmediyse yanından geçer, boş yerlere eğilip bakar. Yerler hiçbir yerde yazmaz, yaklaşınca `E` ile görünür: antrede konsolun altı, revirde yatağın altı, pompada deponun arkası, serada pencere yanındaki kök, 2010'larda masanın altı, 1990'larda kanepenin arkası, 1970'lerde hasır paravanın arkası, 1950'lerde kadife perdenin arkası.
- **Atölyedeki beş dolap:** Seni orada kaybederse rastgele ikisini açar, hangisinde olduğunu bilmez. Başkasına bakarken çıkıp kaçabilirsin; kapağın sesini yakından duyar.
- **Envanter:** Tabanca ile bir şişe birlikte taşınır, elde biri olur (`envanter.js`). Yakalanınca yalnız elindeki düşer.
- **Şişe:** Evin altı yerinde durur, bir tane taşınır. Değerse savrulup yer varsa bir iki adım geri basar, elini değen yere (göğsüne ya da yüzüne) götürür (`gardener-body.js`, `stagger`); 2,5 saniye sendeler, sonra 6 saniye ağır yürür. Iskalarsa kırıldığı yere bakmaya gider. Elde fener gibi durur (`HOLD`). Kırılınca boyun, taban ve iri gövde camlarına ayrılır (`defense-models.js` `broken`); parçalar yüzeye düşüp durur, yerde en çok üç kırık şişe kalır.
- **Toplu tabanca:** Seradaki bakım çekmecesinde. Çekmece su basıncı sıfırlanınca açılır. İçinde üç fişek var, evde başka yok. Öldürmez: değen ilk kurşun 12, sonrakiler 8 saniye diz çöktürür, kalkınca 14 saniye topallar. Duvar, kapalı kapı ve cam kurşunu keser. Iskalarsan patlama bütün evde duyulur ve oraya gelir.
- **Arkasına bakması:** Devriyede 7-12 saniyede bir omzunun üstünden bakar. Yarım saniye önce mırıltısı kesilir, adımı ağırlaşır ve altındaki tahta esner: dur ve kıpırdama.
- **Yem:** Televizyonu veya radyoyu açık bırakıp onu oraya çekebilirsin. İstisna ilk izleyiştir: kaset bir kez sonuna varana dek, oyuncu ekranın odasındayken Bahçıvan gelmez; evdeyse ve görülmüyorsa çıkar, kaset bitince döner. Kovalarken, oyuncuyu görürken, oyuncu odadan çıkınca ve kök kesildikten sonra geçmez (`gardener.js`, `FIRST`).
- **Darbe:** Kancayı kaldırdığını görünce koşarak açıl. İlk yakalanış bedelsizdir: üst kattaki odasında bağlı ama kolun sarılı uyanırsın, yaralı sayılmazsın. Sonrakinde yaralı uyanırsın; ilk yarım dakika ağır nefesin duyulur, sonra yalnız sol alttaki kırık halka kalır; yaralıyken yakalanmak ölümdür: bant ilk kareye kadar geri sarar (`geri-sar.js`) ve oyun sıfırdan başlar. Bulmacalardaki ilerleme korunur. Revirdeki iğne bir kez iyileştirir; iyileşmişken yakalanan yine üst kata çıkar.

**İlk av.** Oyuncu hiç yakalanmadıysa Bahçıvan daha güçlüdür; amaç üst katı bir kez görmesidir. Elektrikten sonra 170, makastan sonra en geç 45 saniyede yola çıkar, 3,4 m/sn koşar ve yorulmaz, gözü ve kulağı daha keskindir, yakalayana kadar gitmez. Yerini bilmediği oyuncuyu bıraktığı izden bulur: durur, havayı koklar, sonra oyuncunun gerçekten yürüdüğü yolu adım adım izler; soğuyan izi kaybeder. Saklandığın yerin önünde durur, “Orası küçük gelmiyor mu sana?” der, sonra ağır ağır gelir; ilk seferinde çıkıp koşacak zaman vardır. Tabanca ve şişe geciktirir. Değerler `gardener.js` başındaki `HUNT` tablosundadır; ilk yakalanışla ya da antre kapanınca bütünüyle kalkar, geriye `RULES` kalır.

**Bayılma ve uyanma** (`uyanis.js`). Darbede kapaklar düşer, evin sesi boğulur, kalp öne çıkıp ağırlaşır; karanlıkta yalnız kalp ve uzaktan makas kalır. Göz ilk yakalanışta üç açılışta (yarık, yarım, tam), sonrakilerde iki açılışta, yeniden bağlanırken tek kırpmayla açılır; ışığı görünce kalp hızlanır, odak en son oturur. Ölümde aynı kalp yavaşlayıp durur, göz açılmaz. Zamanların hepsi dosyanın başındaki `SCRIPTS` tablosundadır (saniye, değer); `calm` konfor kipinin kapaklarıdır. İlk söz, ip ve istem kapaklar açılana dek (`awake`) bekler.

**Üst kat.** Bahçıvan tezgâhta çalışırken `E`’yi basılı tutup ipi kırık kolçağa sürt. Makası bırakıp ayağının altındaki tahta esneyince dur: omzunun üstünden bakacak; sürterken görürse ipi sıkar. Bunu ekranda hiçbir yazı söylemez. İp çözülünce aşağı iner ve kapıyı dışarıdan kilitler. Yedek anahtar kapının yanındaki dört tamburlu dolapta; `E` yakın planını açar, süre bu sırada da işler. Tamburların üstündeki bitkinin levhasını bul, daldaki kesikleri say; sayılar her yakalanışta değişir. Yaklaşık seksen saniye sonra bir kez yukarı çıkar: merdivenin gıcırtısını ve ayak sesini duyunca sandalyeye geri otur ya da yatağın altına gir. Ayakta yakalarsa yeniden bağlar, bulduğun rakamlar kalır; odada ölüm yoktur. Kapı açıldığında o antrede, sırtı dönüktür. Merdivenin yarısında kapı arkandan kapanıp kilitlenir. Akış `captive.js`, oda `loft.js`, dolap `key-cabinet.js` içindedir; süreler `captive.js` başındaki `TIMES`’tadır.

Geliştirme sürümünde konsoldan `oyun.bahce.cagir()` altı saniye içinde çağırır, `oyun.bahce.git()` gönderir, `oyun.bahce.durum` ne düşündüğünü yazar. Süreler ve uzaklıklar `gardener.js` başındaki `RULES` ve `HUNT`, şişeyle tabancanın sayıları `defense.js` başındaki `ARMS` içindedir. `oyun.captive.count=1` ilk avı atlar.

`npm run test:bahcivan` kuralları, yolu, kapıları, saklanmayı, dolap sırasını, şişeyi, tabancayı ve envanteri, ilk avı, sonu ve dengeyi sınar. `node tests/bahcivan.mjs ilkav 30` ilk avda kaç oyuncunun, ne kadar sürede yakalandığını ölçer. Tek bölüm için: `node tests/bahcivan.mjs yol`, birkaçı için `'hiz|saklan'` (bölümler dosyanın başında).

**Yakalanış** (`yakala.js`; hangisinin oynayacağını `gardener.js`, `seize` seçer). Yüzün dönükse yakandan tutup duvara çarpar ve kancanın sapıyla vurur; sırtın dönükse eli omzuna iner, çevirip iki eliyle boğar (üst üste gelirse öbür omza iner). Yerde saklananı bileğinden çeker, ayakta saklananın yanına kolunu daldırır. Yaralı değilsen ardından sürükleniş gelir: göz bir kapı eşiğinde, merdivende ve üst kattaki sandalyede aralanır; sonraki yakalanışlarda iki parçası oynar ve `E` basılı tutunca geçer. Gövde sahne boyunca `gardener-body.js` içindeki `poz`, `bak`, `uzat` ile yürür; iki eli de aynı eklemli eldivendir (`uzuvlar.js`). `node tests/yakala.mjs` her karede kol boylarını, dirsekleri, basan tabanları ve tutan kolların kadrajda olduğunu ölçer.

**Yakından arama.** 5 m'den yakında soluğu, koklaması duyulur; saklanana yaklaşınca bazen soluğunu tutup dinler. Son saklanılan yeri hatırlar (atölyedeki dolaplar hariç), bulamadan geçtiği yere kesik bir dal bırakır. Geçtiği anın fotoğrafı sonraki uyanışta üst kattaki boş iğnede asılıdır (`loft-photo.js`).

**Kaçışlar** (`captive.js`, `loft-routes.js`, `loft-sleep.js`). İlk yakalanışta dört tamburlu dolap; sonrakilerde uyuyan Bahçıvan'ın kucağındaki anahtar (yalnız soluk verirken yürünür) ya da sandığın altındaki servis bacası (`baca.js`, `tavan.js`): hava akımı, çakılı takoz, kerpeten, iki hamlede itilen sandık, yeni çivili tahta. Gürültü birikirse Bahçıvan yukarı bakmaya çıkar. Yol B1'in asma tavanının içinden geçer; menfezin altından o geçerken kıpırdamamak gerekir. Sonda panel kırılır, oyuncu B1'e düşer, delik ve kırıklar oyunun sonuna dek kalır. Art arda aynısı gelmez. Sınamak için `oyun.captive.kacis='uyuyan'` (`dolap`, `baca`).

**Oto kamera** (`bakis.js`). `bakis.don(hedef,{sure,tut,boy})` bakışı çevirir, `boy` verilirse yakınlaşır. Yalnız kaçırılınca yazık olan olaylarda kullanılır; koşan çocuk gibi küçük olaylarda kullanılmaz.

**Sessiz ayrıntılar.** `kavanoz.js`: yedinci kavanoz her yakalanışta dolar. `donen.js`: oyuncu odada yokken bir oturak gireceği kapıya döner, oyun boyunca en çok dört kez.

## Sayı kilitleri

Alet kutusu ve üst kattaki anahtar dolabı aynı yakın planla açılır (`tambur.js`): kamera kilide yaklaşır, arkası bulanıp kararır. Seçili tambur ışığından belli olur: hüzme daralıp ona döner, yuvasından öne çıkar, halkası ısınır, ötekiler kararır (`SHADE`, `WARM`, `NEAR`; kilide özel değer `view` içindeki `out`, `shade`, `warm`). `A` `D` tambur seçer, `W` `S` ya da fare tekerleği çevirir, `J` günlüğü yanında açar, `E` bırakır. Doğru dizide tambur durunca kilit kendiliğinden düşer. Bahçıvan yaklaşınca ekran kapanır. Sınaması `npm run test:kilit`.

## Modelleri değerlendirme

`http://127.0.0.1:5386/modeller.html` oyundaki bütün modelleri aynı ışıkta yan yana gösterir. Model büyütülüp döndürülür, `İyi` ya da `Yenile` diye işaretlenir, not düşülür; `Listeyi kopyala` yenilenecekleri metin olarak verir. Kararlar tarayıcıda saklanır. Yeni bir model eklenince yeri `modeller-liste.js` içine yazılır.

## Deneme menüsü

Geliştirme sunucusunda `#dene` ile açılır (ör. `http://localhost:5390/#dene`). Her satır oyunu doğrudan bir ana götürür; `Esc` menüye döndürür. Beğenilenler ve notlar tarayıcıda saklanır, “Geri bildirimi kopyala” hepsini tek metin yapar. Sahneler `deneme.js` içindeki listededir, `node tests/deneme.mjs` her birinin gerçekten kurulduğunu sınar. Yayın paketine girmez.

## Görsel testler

`npm test` sabit kamera açılarından görüntü üretip `tests/antre` altındaki referanslarla karşılaştırır. Bilinçli bir görsel değişiklikten sonra `npm test -- --update` ile referanslar yenilenir.

## Sözler ve altyazı

**Kasetin son sahnesi canlıdır.** Işık her çekildiğinde ekranda oyuncunun arkasında biri daha belirir; odadaki lamba da aynı anda çekilir ve ekranda kaç kişi varsa arkasında gerçekten o kadar kişi durur (`events.js`, `kaset-son`; saniyeler `tape-scenes.js`, `bu gece` ile aynıdır). Erken dönen onları bir an görür, sonraki kararmada yine arkasındadırlar. `npm run test:dizilis`.

Evde aynı anda tek kişi konuşur. Radyo, kaset, telefon, mektup, Bahçıvan ve ötekiler `soz.js` içindeki sıradan geçer: Bahçıvan’ın tehlike sözleri keser, geç kalan söz söylenmez, kesilen cümle bir daha dönmez. Radyo ve kaset başkası konuşurken duyulmaz olur ama yayın yürür; ortalık boşalınca sıradaki cümlesinin başında yeniden duyulur. Tehlike sözü telefon görüşmesini bitirir. Yakalanınca herkes susar, televizyon kapanır. Duyulan sözün yazısı konuşanın adıyla üstte (`#call`), oyuncunun düşüncesi eğik yazıyla altta (`#hint`) durur. `npm run test:konusma` çakışmaları arar; tek bölüm için: `node tests/konusma.mjs kaset`.

## Telefonlar

Ahize her kaldırıldığında başka bir görüşme çıkar. İlk açılışta hikâyenin kendi konuşması gelir; sonra evin o anki hâline uyanlar (karanlık, yankıda yakalanmak, makas, bahçıvan, anahtar), sonra henüz duyulmamış olanlar. Duyulanlar tarayıcıda saklanır; oyun yeniden açılınca telefon başa dönmez. Metinler `conversations.js` içindedir.

Açılıştaki sesli mesajın sahibi, fotoğraf alındıktan ve elektrik geldikten sonra B1'i bir kez kendiliğinden arar (`tel-bakar`). Bu görüşme sıraya girmez; telefon açılmazsa ahize sonradan kaldırıldığında yine o çıkar.

## Hikâye ve sonlar

> **Dikkat, sürprizi bozar.** Oyunu bitirmeden okuma.

Oyuncu iki ayrı soruyu çözer: bizi kim gönderdi ve Bahçıvan'a işi kim verdi. Cevap aynı kişi: hala. Aile o yaz çocuğu geri isteyince, onu vermemek için altı kişiyi öldürttü. Sonra çocuğu büyüttü; çocuk o geceyi sormaya başlayınca onu da eve gönderdi. Oyunun içinde bunu kimse söylemez, oyuncunun sesi de sonuç çıkarmaz.

- **Kanıt el yazısıdır.** Herkes aynı fontla ama kendi eliyle yazar (`el-yazisi.js`). Halanın yazısı mor kopya kalemi, sola yatık, i noktaları halka, yedinin beli çizgilidir; bu renk evde başka hiçbir yazıda yoktur.
- **Kâğıtlar** `izler.js` içindedir, ortak gövdeleri `kagit.js`'te. Zorunlu yolda dördü görülür: sesli mesajdaki sesleniş (oyuncunun adı Toprak), “Halamın evi” zarfları, fotoğraf ve arkası, makasın altındaki kâğıt. Bu dördü cevaba yeter; ötekiler doğrular ya da yanlış ize götürür.
- **Bakım fişleri.** Bahçıvan 1957’de sofrayı olduğu gibi bırakır. Çocuk büyüyünce eski odayı tanımaz diye salonu yeniden döşer. B4’ten B1’e uzanan dört fiş, 1994’teki yedi gecenin ve kasetin de izini sürer.
- **Yaş.** 2013 fişinde Bahçıvan, küçüğün, kendisinin ve dalı alanın neden yaşlanmadığını yazar.
- **Beş nota.** Makaradaki, radyodaki ve Bahçıvan’ın mırıldandığı ezgi, mektuptaki “bizim şarkımız”dır. Yankıdan kurtulunca B3 ya da B5’te plak kabından ablanın ninni notu çıkar.
- **Yedinci fincan.** B4’te mektubu okuduktan sonra sehpaya sırtını dönünce bir tabak tıkırtısı duyulur. Çayın buharı dağılır, fincan kalır (`fincan.js`).
- **Fotoğraf.** Ön planda makineyi kullananın gölgesi vardır: etek, kenarlı şapka, üç ayak.
- **Körüklü makine.** Seradaki makineyi gören oyuncu ona sırtını dönünce deklanşör kendiliğinden düşer, tepsideki magnezyum bir an parlar. Baktığı duvarda, fotoğraftaki gölgenin aynısı makinenin başında durur; ışık sönünce kimse yoktur (`makine-olay.js`, `oyun.events.fire('makine')`).
- **Günlük.** `J` açıkken `←` `→` kâğıtları büyütür, `↓` birini sabitler ve öteki yanına gelir, `↑` bulmacalara döner. Elde tutulan kâğıdın arkası `Boşluk` ile çevrilir. Günlükte yalnız bulmacaya ve hikâyeye gereken durur: aşı kartları (ilki bulununca, aşı kilidi açılana dek), durmuş saatler, suyun sırası ve yerleri, 1957 fidanı, halka kuralı, dış kapının pimleri ve kâğıtlar.
- **İpe dizili dört not** üst kattaki duvarda okunur, ele alınmaz. Yazısı seçilecek kadar yakından ya da sağ tıkla bir saniye bakınca günlüğe sessizce geçer (`izler.js`, `gaze`).
- **Seçim** (`secim.js`). Dış kapının kilidi dönünce kız sorar: “Bizi ona kim verdi?” Cam kapının altından dört resim itilir. Resimler gelince kapının yanındaki çerçevenin lambası yanar. Fotoğraf ve seçilen resim oraya konur; dış kapıyı açmak seçimi kesinleştirir.
- **Sonlar** (`ending.js`). Halam: hikâyeyi hala kendi ağzından anlatır (`E` atlar), kız sekizinciyi sayar. Teyzem, amcam, Bahçıvan: kayıt başa sarar. Gerçek sonu görenin ana menüsündeki kasette artık o ay yazar (`sarmasik-son`). Yanlış seçim tarayıcıda saklanır (`sarmasik-yanlis`) ve sonraki oyunda B6'daki 1994 notunun altına eklenir.

`npm run test:hikaye` her kâğıdın yerinden alınabildiğini, günlüğü, yedinci fincanı, seçimi ve dört sonu sınar. Tek bölüm için `node tests/hikaye.mjs fincan` çalıştırılabilir. Geliştirme sürümünde `oyun.secim.sec('amca')` fotoğrafı ve o resmi çerçeveye doğrudan koyar.

## Oyun sınaması

`npm run test:gerilim` oyunu karanlık açılıştan çıkışa kadar oynar, suyu, kapıları, günlüğü ve bütün olayları sınar. Tek bölüm için: `node tests/gerilim.mjs oyun` (bölümler: karanlik, oyun, su, kapilar, gunluk, olaylar-1, olaylar-2, makine, yonetmen).

## Dallar

`main` onaylanmış sürümdür. Derste kullanılacak hazır parçalar ayrı dallarda bekler ve sırası gelince `main`'e birleştirilir.

Antredeki tabloların kaynakları için [SANAT.md](SANAT.md).
