# Fragman

`output/Sarmasik-Fragman.mp4` buradan üretilir. Görüntülerin tamamı oyunun kendi tuvalinden, sabit 1/30 saniyelik adımla kaydedilir; oyun dosyaları değişmez.

1. **Çekim:** `node araclar/fragman/kayit.mjs` açık kalır, `curl 127.0.0.1:5391/araclar/fragman/cekimler/y1.mjs` bir çekim dosyasını çalıştırır, `curl 127.0.0.1:5391/kapat` kapatır. Bugünkü fragmanın çekimleri y1, y2, y3, y4 (tutsaklık), y5 ve y6'dır; sıraları önemsizdir, `y0.mjs` ortak kurulumdur. Kareler `tmp/fragman/kare2` içine gider. Öteki dosyalar 23 Aralık'taki ilk uzun fragmanındır.
2. **Kurgu:** Kesmeler, altyazılar ve kartlar `kurgu.py` içindedir. `python araclar/fragman/goruntu.py` görüntüyü derler (`goruntu.py 6 7` yalnız o parçaları), `python araclar/fragman/ses.py` miksi yapar, `sh araclar/fragman/bitir.sh` ikisini birleştirir.

`ses/` altındaki 11 kayıt ElevenLabs ile bu fragman için üretildi. Sözler, adımlar, kapılar ve öteki sesler oyunun kendi kayıtlarıdır.

İki kural: hiçbir bulmacanın cevabı görünmez (yalnız çözülmemiş hali, bir saniye; saatli kareden de kaçın) ve sondaki seçim ile sonlar gösterilmez.
