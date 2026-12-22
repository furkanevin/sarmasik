# Sarmaşık sesleri

Oyun yerel MP3 kayıtlarını kullanır. Vite hem konuşmaları hem efektleri tek dosyalık sürüme gömer. Oyun ElevenLabs'a bağlanmaz ve API anahtarı kullanmaz.

## Kaynak ve kurgu

[ElevenLabs projesinde](https://elevenlabs.io/app/flows/toKKcWXBUKm8nD7exvD8) her replik ve efekt ayrı bir düğümdür. `voices/flow.json` düğüm kimliklerini, üretim oturumlarını ve seçilen kayıtların sıfırdan başlayan sıra numaralarını içerir. Yeni üretim kredi harcar. Var olan oturumların dosyalarını almak için tekrar üretim başlatmayın.

* Üç görüşmenin metni `calls.js` içinde. Her iki rolde Göktuğ (eleven_v4) kullanıldı. Dönüşteki ikinci replik doğrudan ev-1 kaydını çalar. Ahizeye özel filtre ve 8 kHz G.711 µ-law işlemi yalnızca dış sesin kayıtlarına uygulanır.
* Efektler eleven_text_to_sound_v2 ile üretildi. Oda ambiyansı 15 saniyelik döngüdür. Ayak seslerinde iki farklı kayıt, küçük hız değişimleri ve sağ-sol konumlandırma kullanılır. Bant ipucunun beş notası aynı müzik kutusu kaydından çalınır.

## Yeniden hazırlama

1. Seçilen ham dosyaları proje kökünde `tmp/raw/<ad>-<sıra>.mp3` biçiminde saklayın. Örneğin ilk repliğin ilk denemesi `tmp/raw/ev-1-0.mp3`. Kapı gıcırtısının ikinci katmanı için valve-2.mp3 de gerekir. Bu klasör Git dışında kalır.
2. Python, NumPy ve FFmpeg kurulu ortamda proje kökünden `python voices/master.py` çalıştırın. Farklı kayıt seçerseniz master.py içindeki kırpma aralıklarını ve ahize işaretini kontrol edin.
3. Chrome kurulu ortamda `node tests/audio.mjs` ile kayıtların çözüldüğünü, efektlerin tetiklendiğini ve üç görüşmenin tamamlandığını doğrulayın.
4. `npm run portable` ile `output/Sarmasik-Antre.html` oluşturun.
