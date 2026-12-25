# Sarmaşık sesleri

Oyun yerel MP3 kayıtlarını kullanır. Vite konuşmaları, efektleri ve menü müziğini tek dosyalık sürüme gömer. Oyun ElevenLabs'a bağlanmaz ve API anahtarı kullanmaz.

## Kaynak ve kurgu

[ElevenLabs projesinde](https://elevenlabs.io/app/flows/toKKcWXBUKm8nD7exvD8) her replik ve efekt ayrı bir düğümdür. `voices/flow.json` düğüm kimliklerini, üretim oturumlarını ve seçilen kayıtların sıfırdan başlayan sıra numaralarını içerir. Yeni üretim kredi harcar. Var olan oturumların dosyalarını almak için tekrar üretim başlatmayın.

* Bütün görüşmelerin metni ve hangi durumda çıkacağı `conversations.js` içinde. Yeni görüşme eklemek için listeye bir satır yazıp kaydını `voices/tel-<görüşme>-<sıra>.mp3` adıyla koyun. Ahize ve oyuncu aynı kişidir: her ikisinde Göktuğ (eleven_v4) kullanıldı; santral, saat servisi, arıza servisi, aile ve bahçıvanın ses kimlikleri `flow.json` içindedir. Bahçıvanın evin içindeki sözleri `bahce-*` adını taşır. Dönüşteki ikinci replik doğrudan ev-1 kaydını çalar. Ahizeye özel filtre ve 8 kHz G.711 µ-law işlemi yalnızca dış sesin kayıtlarına uygulanır.
* Açılış ve son mesajını, ayrıca `tel-bakar` görüşmesindeki halayı Perihan, teyzeyi Elif seslendirir. Açılışta ahize sesine az miktarda temiz kayıt karıştırıldı, son sorudan sonra yarım saniye hat sessizliği bırakıldı.

* Efektler eleven_text_to_sound_v2 ile üretildi. Oda ambiyansı 15 saniyelik döngüdür. Ayak seslerinde iki farklı kayıt, küçük hız değişimleri ve sağ-sol konumlandırma kullanılır. Kaset motoru, parazit ve derin uğultu ayrı döngülerdir. Kasette soluk sesi yoktur; parazit yalnız görüntü yırtılırken duyulur, derin uğultunun gürlüğü çalınmadan önce eşitlenir ve kaset boyunca yalnız yükselir (`tape-sound.js`). Kaset, hayaletler, portre ve kapı olayları dahil tüm efektler kayıt çalar. Bant ipucunun beş notası aynı müzik kutusu kaydından çalınır.

* Bütün insan sesleri tek kapıdan geçer (`soz.js`) ve aynı anda yalnız biri duyulur. Kimin kimi kestiği, kimin beklediği dosyanın başındaki tablodadır; yeni kaydın rolü adından tanınır ya da `rol` ile verilir. Altyazı satırları kaydın saniyesiyle yazılır: `[saniye, yazı]`. `bahce-mirilti` ile ruhların, çocuğun sesleri söz sayılmaz, biri konuşurken geri çekilir. `npm run test:konusma` kayıtları oyunun saatine bağlayıp çakışma arar.

* Ruhların sesi konumludur: `ruh-surunme` dört ruhun ardında sürekli döner ve yalnız yürürken duyulur, tahta gıcırtıları ile nefesler rastgele aralıklarla en yakındakinden gelir. `muzik-yanki-giris` Backrooms açılış sahnesinin zaman çizelgesine göre (`echo-intro.js`) bestelendi; `muzik-yanki-kovalama` kaçışta döner.

* Duraklatma teması Eleven Music v2 ile üretildi. 64 saniyelik kaydın 11,8 ile 63,8. saniyeleri arasındaki bölüm kullanıldı. Başlangıçta 0,6 saniyelik açılma ve sonda 3 saniyelik kapanma uygulanarak 192 kb/sn stereo MP3 olarak kaydedildi. Menü tekrar açıldığında tema kaldığı yerden çalar. Sekme gizlenince susar.

* Bahçıvan'ın sözleri duruma göre seçilir (`gardener.js`, `WORDS`): gördü, yine gördü, koşuyorsun, donup kaldın, yaralısın, ışığın açık, arıyor, iz sürüyor, kaybetti, saklandığın yeri buldu. Bir durumun bütün sözleri bitmeden hiçbiri yinelenmez. Yeni söz eklemek için kaydı `voices/bahce-<durum>-<sıra>.mp3` adıyla koyup `LINES` ve `WORDS` tablolarına yazın; kısık kayıtların payı `sound.js` içindeki `speechLevels` tablosundadır.

## Yeniden hazırlama

Tek bir dosyayı mevcut ham kayıtlardan hazırlamak için örneğin `python voices/master.py kaset-9` çalıştırın. Birden çok ad boşlukla ayrılabilir. Adsız çalıştırma kurgu.py ile hazırlanan iki efekt dışındaki kayıtları yeniden yazar. Süreli kayıtlarda `seconds` hedef süreyi, kasetlerde süre üst sınırını belirtir. `review` alanı dinleme durumunu gösterir. `source: voices/kurgu.py` yazan iki efekt yeni üretim değildir, eldeki kayıtlardan kurgulanır.

`source: voices/bahce.py` yazanlar Bahçıvan'ın uyarısı (`bahce-tahta-*`, `bahce-makas-*`) ile tepeleri onarılan iki kayıttır; `python voices/bahce.py` ile eldeki kayıtlardan yeniden kurulur. Uyarının ölçüleri: bütün enerjisi 0,75 saniyenin içinde kalır, oturan oyuncuda çatı yatağının 18-20 dB üstündedir ve 2-6 kHz payı %3'ü geçmez.

`source: elle` yazan kayıtlar (telefon görüşmeleri, bahçıvan, ruhlar, fener ve kovalama müziği) master.py ile yeniden yazılmaz: ham kayıtları dinlenerek tek tek kesilip katmanlandı. Yalnız sabit kazanç ve kısa geçiş kullanıldı, çünkü sert sıkıştırma eski fener sesini yapay yapıyordu. Yenilemek için `flow.json` içindeki oturumlardan ham kaydı indirin.

Kaset 9 için `kaset-9-0.mp3` yanında `layers` dizisindeki üç adın da `-0.mp3` ham kaydı gerekir. Olay radyosunda parazit kaynağı `fx/radyo-ara.mp3` dosyasıdır; `lead` haberden önceki parazit süresidir. Haber yenilenirse `events.js` içindeki `NEWS`, mektup yenilenirse `yedinci.js` içindeki `LETTER` saniyeleri de yeni kayda göre yazılır. Kesim aralıkları ve perde ayarları seçili kayıtlara özeldir.

1. Seçilen ham dosyaları proje kökünde `tmp/raw/<ad>-<sıra>.mp3` biçiminde saklayın. `raw` alanı varsa ad olarak bu değeri kullanın. Örneğin ilk repliğin ilk denemesi `tmp/raw/ev-1-0.mp3`. Kapı gıcırtısı ve olay radyosu eski vana ve radyo kayıtlarını kullanır. Kök çığlığının alt katmanı için `fx/boru-inleme.mp3` gerekir. Bu klasör Git dışında kalır.
2. Python, NumPy ve FFmpeg kurulu ortamda proje kökünden `python voices/master.py` çalıştırın. Farklı kayıt seçerseniz master.py içindeki kırpma aralıklarını ve ahize işaretini kontrol edin.
3. Chrome kurulu ortamda `node tests/audio.mjs` ile kayıtların çözüldüğünü, efektlerin tetiklendiğini ve bütün görüşmelerin tamamlandığını doğrulayın. `npm run test:telefon` görüşmelerin sırasını, eksik kayıtları ve Backrooms açılış sahnesini sınar.
4. `node tests/pause-theme.mjs` ile duraklatma ve devam etme geçişlerini iki kez sınayın.
5. `npm run portable` ile `output/Sarmasik-Antre.html` oluşturun.

## ChatGPT ile üretilenler

24 Aralık 2026'da 36 kayıt ChatGPT'nin ses aracıyla (`sound_generate_audio`) üretildi: üç zeminin dörder adımı, ahşap kapı, gıcırtı, kapı kolu, `pick`, `open`, `rustle`, `dolap-ac`, şişenin savrulması ve kırılması, fincan, `flas`, `ruh-surunme`, televizyonun uğultusu (`tv-ugultu`), oda yatakları (`yatak-*`) ve tekil tıkırtılar (`tik-*`). `flow.json` içinde `tool` alanıyla ayrılırlar.

* Eskisi ve yenisi, hangisi olduğu söylenmeden iki ayrı sırayla dinletildi. Ahşap kapının kapanışı, metal kapı ve `room` eskisi daha iyi bulunduğu için kaldı.
* Döngüler düzdür: 0,1 saniyelik pencerelerde gürlük oynaması 1 dB'nin altında. Yeni bir yatak eklerken bunu ölçün; yavaş dalga nefes gibi duyuluyor.
* Araç var olan bir sesi örnek alamaz ve ses klonlamaz. Konuşmalar bu yolla yenilenemez.

## Bahçıvan'ın koyu sesi (`voices/korku.py`)

25 Aralık 2026'da Bahçıvan'ın bütün sözleri `python -X utf8 voices/korku.py` ile yeniden işlendi: perde yaklaşık 2,4 yarım ses aşağıda, tempo biraz ağır, altında aynı cümlenin 40-70 ms önden gelen fısıltısı. Betik kaynağını her zaman `5b580dc` sürümünden alır, iki kez işlenmez.

* `bahce-mirilti` beş notalık ipucudur, ezgisi değişmez. `bahce-mirilti-2` … `-7` onun notalarından kurulan altı ayrı ezgidir.
* `bahce-soluk-*`, `bahce-kokla-*`, `bahce-yutkun-1`, `bahce-tut-1` yakından arayan Bahçıvan'dır; `nefes-ikinci-*` yaralı oyuncunun soluğunun ardından gelen, onun olmayan nefestir.
* `olay-neden` kızın yeni sorusudur, `olay-kim` ile perdesi ve gürlüğü eşlenmiştir.
