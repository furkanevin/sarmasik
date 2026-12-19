# Sarmaşık · Bahçıvan öncesi performans ölçümü

20 Aralık 2026 · `ders/10-sera` → `ders/11-optimizasyon`

Aynı bilgisayarda, 1920 × 1080 çözünürlükte her sürüm için 2.160 kare ölçüldü. **20 ms'yi geçen kare aralığı sayısı 669'dan 10'a düştü.** Yeni sürümde bu on kare cam kapı hareketine denk geldi. Kapı dahil tüm rotalarda 95. yüzdelik kare aralığı 31,4 ms'den 16,8 ms'ye indi. Ortalama GPU süresi 18,75 ms'den 11,24 ms'ye düştü.

## Ölçümler

Okun solu eski sürüm, sağı yeni sürüm. Süreler milisaniye cinsinden. P95, her 100 karenin yaklaşık 95'inin altında kaldığı süreyi gösterir. GPU süresi, ekran kartının çizim işini ne kadar sürede tamamladığını gösterir. Kare aralığı tarayıcının ardışık animasyon çağrıları arasında ölçüldü. Çizimler ve üçgenler gölge ve kamera geçişlerini de içeren kare başına medyan değerlerdir.

| Rota | GPU medyan | GPU P95 | Kare aralığı P95 | Çizimler | Üçgenler |
|---|---:|---:|---:|---:|---:|
| A | 18,61 → 12,70 | 20,30 → 15,29 | 23,10 → 16,70 | 922 → 335 | 3.203.660 → 1.351.680 |
| B1 | 19,74 → 11,26 | 20,59 → 13,42 | 21,10 → 16,80 | 659 → 303 | 2.376.692 → 838.238 |
| B2 | 16,42 → 9,16 | 17,04 → 10,28 | 16,80 → 16,80 | 116 → 103 | 937.592 → 290.384 |
| B3 | 19,84 → 12,09 | 20,95 → 12,94 | 21,60 → 16,80 | 686 → 507 | 1.981.578 → 1.266.472 |
| B4 | 18,05 → 10,94 | 18,84 → 11,47 | 19,40 → 16,80 | 125 → 122 | 1.166.414 → 736.172 |
| B5 | 22,26 → 13,85 | 23,85 → 14,60 | 24,50 → 16,80 | 699 → 553 | 2.970.310 → 1.625.644 |
| B6 | 15,31 → 8,40 | 16,64 → 8,73 | 16,70 → 16,80 | 122 → 105 | 912.872 → 250.230 |
| C | 11,10 → 6,11 | 11,38 → 6,31 | 16,80 → 16,80 | 226 → 203 | 876.166 → 213.368 |
| D | 14,62 → 8,75 | 15,73 → 10,07 | 16,80 → 16,80 | 527 → 238 | 2.292.836 → 422.680 |
| F | 17,25 → 9,60 | 18,06 → 10,32 | 18,70 → 16,80 | 364 → 236 | 1.631.424 → 955.520 |
| E | 19,90 → 12,68 | 21,21 → 13,37 | 22,00 → 16,70 | 483 → 474 | 1.862.222 → 1.503.396 |
| Cam kapı | 31,42 → 17,34 | 33,58 → 19,63 | 33,90 → 20,50 | 2354 → 1785 | 32.240.002 → 8.441.470 |
| Tüm rotalar | 18,30 → 11,18 | 31,22 → 17,15 | 31,40 → 16,80 | 495 → 253 | 1.870.446 → 925.060 |
| Yalnız odalar | 17,96 → 10,94 | 22,24 → 14,11 | 22,70 → 16,80 | 473 → 243 | 1.862.222 → 838.238 |

## Değişiklikler

- **Görüş alanı.** Kameranın bulunduğu odadan başlayıp kapıların ve sera camlarının ekranda kapladığı alanı hesaplıyoruz. Ardışık açıklıklardan görülebilecek eşyaları tutuyoruz. Eşikte ve iki oda arasındaki nesnelerde her iki tarafı da değerlendiriyoruz. [Three.js Frustum](https://threejs.org/docs/pages/Frustum.html) ve [Layers](https://threejs.org/docs/pages/Layers.html) sayesinde kamera dışında kalan bir eşya gölge vermeye ve etkileşim kontrolüne katılabiliyor.
- **Geometri ve gölgeler.** [BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html) indekslerini koruyarak sahnedeki 3.267.030 üçgen için model başına sayılan toplam köşe sayısını 8.398.361'den 3.804.343'e indirdik. Bunlar paylaşılan geometriler dahil sayımlardır. Kitapları raflarına, büyük antre gruplarını konumlarına göre ayırdık. Uzun parçaları her gölge kamerasında dünya eksenlerine hizalı kutularıyla sınadık. Nokta ışıklarının menzilinin ötesinde kalan grupları gölge çiziminden çıkardık. Gruplama kararında [MDN WebGL performans rehberindeki](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) çizim çağrısı ve köşe maliyetlerini birlikte değerlendirdik.
- **Aydınlatma.** Üç boyutlu sahnedeki 35 ışığı koruduk. Three.js'in kendi hesabına göre katkısı sıfır olan doğrudan ışıkların malzeme yansımasını atlıyoruz. Sis ışını antrenin ışık düzlemine erişemiyor ve salon penceresinden uzaktaysa gereksiz örneklemeyi atlıyoruz. Etkin bölgelerde 16 sis ve 14 ortam gölgesi örneği korunuyor. Dinamik ışık döngüsünü ve karolara ayrılmış ışık listesini de denedik. Bu GPU'da daha uzun sürdükleri için bunları kullanmadık.
- **İlk ziyaret.** [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html) üzerinden malzemeleri `compileAsync` ile önceden derliyoruz ve dokuları `initTexture` ile hazırlıyoruz. Bu işlem ilk açılışa iş ekleyebilir. Amacı koridordan yeni bir odaya girerken yaşanan duraksamaları azaltmak.
- **Etkileşim.** Sabit yüzeylerde 48 üçgenlik gruplar için önce kutu testi, ardından iki yönlü gerçek üçgen testi uygulanıyor. Hedefin önündeki ilk engelde duruyoruz. Saat önünde aynı bakışı 20 kez yineleyen ayrı işlemci kontrolünde etkileşim güncellemesi ortalama 10,96 ms'den 0,09 ms'ye indi.

## Görüntü ve oynanış

- Doku boyutları, ekran çözünürlüğü sınırı, görüş mesafesi, model ayrıntıları, gölge haritası çözünürlükleri, renk işlemesi ve kamera efektleri korundu.
- Aynı pozlama ve animasyon anında, yakın planlar dahil 20 adet 1080p görüntü çifti karşılaştırıldı. Bir renk kanalında 12/255'i geçen fark 18 açıda hiç görülmedi. Antrede bir pikselde, cam kapıda 90 pikselde görüldü. Toz konumu gerçek zamana bağlı. En yüksek ortalama mutlak kanal farkı 0,001/255'in altında kaldı.
- 13 geçit ve dört cam düzlemine iki yönden, iki uzaklıktan bakıldı. 800 × 450'de toz sabitken katman elemesi açık ve kapalı görüntüler arasında 68 bakışın hiçbirinde 12/255'i geçen kanal farkı yoktu.
- Yeni bir iç açıklık eklenirse `layout.js` içindeki bağlantıları da tanımlayın. Three.js sürümünü değiştirirken `lights_fragment_begin` içindeki `RE_Direct` çağrısını ve gölge kameralarının katman davranışını tekrar kontrol edin. Bu sürüm r187 ile ölçüldü.

## Tekrarlama

Windows, NVIDIA GeForce GTX 1650, Chrome 159 başsız mod, ANGLE D3D11. Her rota için altı ısınma karesi sonrası 90 hareketli kare, iki tur. İlk turda kapı açılıyor, ikinci turda kapanıyor. Sabit görüntülerde pozlama kilitli, hareket testinde otomatik. Her karede `renderer.info` tüm geçişler için bir kez sıfırlanır. GPU zamanlayıcısı desteklenirse sorgu sonuçları ölçüm dizisinden sonra okunur. Başlangıç yüklemesi, gerçek fare girdisi, ses ve masaüstü pencere yöneticisinin etkileri bu ölçümün dışında. Sonuçlar her koşulda sabit 60 FPS garantisi vermez.

Proje kökünde bağımlılıklar kurulu ve Chrome hazırken aşağıdaki komutları sırayla çalıştırın. Eski sürümün geçici çalışma ağacını proje altında tutmak iki sürümün aynı bağımlılıkları kullanmasını sağlar.

```powershell
git worktree add --detach tmp/perf-base ders/10-sera
npm run test:performans -- once tmp/perf-base 90 2
npm run test:performans -- sonra . 90 2 --gecit
git worktree remove tmp/perf-base
```

`tmp/perf-once` ve `tmp/perf-sonra` içinde PNG kareleri ve ham `data.json` kayıtları bulunur. Geçit karşılaştırması `gecit.json` dosyasına yazılır. Her rotanın iki turunu birlikte sıralayıp yüzde 50 ve yüzde 95 sıralarındaki örnekleri alın. Aynı anda başka bir GPU testi çalıştırmayın.
