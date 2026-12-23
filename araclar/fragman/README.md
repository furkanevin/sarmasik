# Fragman

`output/Sarmasik-Fragman.mp4` buradan üretilir. Görüntülerin tamamı oyunun kendi tuvalinden, sabit 1/30 saniyelik adımla kaydedilir; oyun dosyaları değişmez.

1. **Çekim:** `node araclar/fragman/kayit.mjs` açık kalır, `curl 127.0.0.1:5391/araclar/fragman/cekimler/a1.mjs` bir çekim dosyasını çalıştırır, `curl 127.0.0.1:5391/kapat` kapatır. Sıra: a1, b1, c2, c3, d1, d2, d3, e1, e2, f1, ac, h1, h2, i1, i2, isim1. Sonraki dosya aynı adlı çekimin üstüne yazar; geçerli olan sonuncusudur.
2. **Kurgu:** Kesmeler, altyazılar ve kartlar `kurgu.py` içindedir. `python araclar/fragman/goruntu.py` görüntüyü derler (`goruntu.py 6 7` yalnız o parçaları), `python araclar/fragman/ses.py` miksi yapar, `sh araclar/fragman/bitir.sh` ikisini birleştirir.

`ses/` altındaki 11 kayıt ElevenLabs ile bu fragman için üretildi. Sözler, adımlar, kapılar ve öteki sesler oyunun kendi kayıtlarıdır.
