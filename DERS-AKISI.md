# Ders akışı

Derste sırası gelen parçalar önceden hazırlanır ve kendi etiketlerinde bekler. Hoca derste o adımı isteyince Claude parçayı sıfırdan yazmaz: hazır etiketi `main`'e birleştirir, oyunu açar ve aşağıdaki gösterim planına göre anlatır.

- **Durum:** `hazır` = birleştirilmeye hazır, `derste gösterildi` = `main`'de, `planlandı` = henüz yazılmadı.
- **Tetik cümleleri** örnektir. Anlamı aynı olan her istek o adımı başlatır. Claude hangi adımın kastedildiğinden emin olamazsa birleştirmeden önce sorar.
- **Sıra önemlidir:** Her adım bir öncekinin üstüne kurulur. Önceki adım `main`'de değilse önce o getirilir; Claude bunu söyler.

## Adımlar

| # | Hoca ne der | Claude ne getirir | Durum |
|---|---|---|---|
| 1 | "Odaların genel yerleşim şablonunu oluştur", "altı odayı kur", "kaba yerleşimi yap" | Etiket `ders/01-alti-oda` (commit `b64bc9c`, dal `hazir/oda-yerlesimi`) | hazır |
| 2 | "Sarı salonu labirente çevir", "ara odaları farklı dönemlerden yap", "labirenti kur" | Etiket `ders/02-labirent` (commit `8e51710`, dal `hazir/oda-yerlesimi`) | hazır |
| 3 | "Kapıları açılır yap", "etkileşim sistemini kur" | Cam kapının açılması, kilit ve dolaplar, bakınca "E · Aç" ipucu | planlandı |
| 4 | "Bulmacaları bağla" | Makas, vana, pimler, sayaç; yer tutucu nesnelerle | planlandı |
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

---

## Claude için: birleştirme adımları

1. `git status` temiz mi, `main`'de mi olduğumuza bak. Değilse durumu hocaya söyle.
2. `git fetch origin --tags`, ardından `git merge --no-edit <etiket>`.
3. Çakışma olursa dur ve hocaya göster. Hazır parçayı derste yeniden yazma.
4. `npm run dev` ile oyunu aç (127.0.0.1:5386) ve yukarıdaki gösterim adımlarını izle.
5. `npm test` görsel farkları raporlar. Referansları (`npm test -- --update`) yalnızca hoca onaylarsa yenile.
6. Hoca onaylayınca `git push origin main` ve tablodaki durumu `derste gösterildi` yap.

**Bilinen not:** Görsel test referansları, ilk odadaki lens düzenlemelerinden beri güncellenmedi. `main`'de de 9 görünüm "değişti" çıkıyor. Bu bir hata değil; referans yenileme hocanın onayını bekliyor.
