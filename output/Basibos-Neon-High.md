### 1. İnceleme Kapsamı ve Sınırlar

Bu turda komut satırı ve WebGL tarayıcısı çalıştırılmadığı için [output/Basibos.html](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos.html) canlı oynatılamadı. İnceleme şu dosyalara dayanır:

- **Doğrudan görsel inceleme:** [Referans.png](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/Referans.png), [output/Basibos-hamle.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-hamle.jpg) (önden 6 karelik hamle dizisi), [output/Basibos-yuruyus-sonra.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-yuruyus-sonra.jpg) (üst sıra sol profilden 3, alt sıra önden 3 yürüyüş karesi).
- **Kaynak kod incelemesi:** [basibos.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos.js), [basibos-gait.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos-gait.js), [basibos-preview.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos-preview.js) ve [tests/basibos.mjs](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/tests/basibos.mjs).
- **Doğrudan görülemeyenler (aşağıda yalnızca kod çıkarımı olarak işaretlendi):** Bekleme (`idle`), koşma (`run`), hızlar arası geçiş akıcılığı, yakın plan yüz çekimi, arkadan görünüm ve normal/yavaş çekim zamanlaması.

---

### 2. Yönlendirmeden Bağımsız Görsel İlk İzlenim

- **Genel etki (Doğrudan gözlem):** Karakter önden ve orta mesafeden bakıldığında [Referans.png](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/Referans.png) içindeki Bahçıvan kimliğini açıkça taşıyor: yüz ifadesi, bıyık-sakal, kirli ceket, göğüs cebindeki aile fotoğrafı, çapraz dikişli önlük, pirinç anahtarlar, sağ eldeki deri eldiven + kavisli budama bıçağı ve çıplak sol el hemen tanınıyor.
- **İlk bakışta göze çarpan görsel kırılmalar (Doğrudan gözlem):**
  1. [output/Basibos-yuruyus-sonra.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-yuruyus-sonra.jpg) üst sıradaki **her üç profil karesinde** kafatasının arka-üstünde keskin bir sınırla ayrılan açık gri-bej, parlak bir yama göze çarpıyor; karakterin kafasının arkası soyulmuş veya yanlış eşlenmiş gibi görünüyor.
  2. Tüm yüzeyler (çizmeler, pantolon, deri önlük, önkol cildi, eldiven) neredeyse aynı mat dokuya sahip; [Referans.png](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/Referans.png) atmosferini taşıyan ıslak-çamurlu çizme parlaklığı ve tehditkâr bıçak parıltısı yok.
  3. [output/Basibos-hamle.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-hamle.jpg) dizisinde 6 karenin tamamında **belden aşağısı neredeyse hiç kıpırdamadan yere çivili** duruyor; hazırlıkta öne uzanan sol el dikkati çekerken koyu bıçak koyu fonda zor seçiliyor.
  4. Önlük eteği profilden sert bir karton levha gibi öne dikiliyor; hamlenin vuruş anında (alt-orta kare) pirinç anahtarlık önlük kumaşının içine gömülüyor.

---

### 3. Boyut Bazlı Değerlendirme ve Önceki Değişikliklerin Etkinliği

#### Önceki Geri Bildirime Karşı Güncel Değişiklikler İşe Yaradı mı?
1. **Topuktan parmak ucuna basış:** **Kısmen işe yaradı.**
   - *Doğrudan gözlem:* [output/Basibos-yuruyus-sonra.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-yuruyus-sonra.jpg) üst-orta karede öndeki ayakta topuk teması, üst-sağ karede arkadaki ayakta parmak ucu itişi net biçimde görünüyor; yürüyüş artık tamamen düz taban basan bir kütük gibi değil.
   - *Eksik kalan yanlar:* Ayakta parmak boğumu olmadığı için parmak ucu itişinde çizme tek parça sert takunya gibi kalkıyor, gövde profilde fazla dik kalıyor ve **çıkarım olarak** [basibos-gait.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos-gait.js) kodunda `foot.pitch = walk*roll + ...` formülü koşuda (`walk = 0`) destek fazı eğimini sıfırladığı için **koşarken kütük taban basışı geri dönüyor**.
2. **0,65 sn hazırlık sonrası çapraz savuruş:** **Yön doğru ama oynanış okunabilirliği ve vücut mekaniği hâlâ yetersiz.**
   - *Doğrudan gözlem:* Hamle artık yalnızca el uzatmıyor; [output/Basibos-hamle.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-hamle.jpg) alt-sol ve alt-orta karelerde sağdan sola (ekranda soldan sağa) aşağı eğimli çapraz bir savuruş oluşuyor.
   - *Eksik kalan yanlar:* Hazırlık karelerinde (üst-sol, üst-orta) eski davranışın kalıntısı gibi sol el hâlâ kameraya uzanıyor ve dikkati sağdaki koyu bıçaktan çalıyor; sağ kol geriye kurulmak yerine yana T-pozu gibi açılıyor; savuruşun tepe anında (alt-orta) bıçağın keskin iç kavisi kesme yönüne değil aşağı bakıyor; bacaklar ve kalça ileri ağırlık aktarmadan 6 kare boyunca sabit duruyor.

#### Diğer Temel Boyutların Özeti
- **Referansa sadakat:** İkonografi güçlü; ana sapmalar kafa arkası doku hatası, mat çizmeler, göğüs cebindeki fotoğrafın kabartısız düz baskı kalması ve yakanın boynu dar boru gibi sarması.
- **Anatomi ve oranlar:** Profilde çizmeler alt bacağa göre fazla uzun ve burundan şişkin (`d=85`, yani ~31,5 cm uzunluk ve ~14,8 cm genişlik). Sol el parmakları kemiksiz statik olduğu için yürüyüşte hep aynı gergin pençe pozunda kalıyor.
- **Eklem bükülmeleri:** Pantolon-çizme birleşimi temiz; ancak köprücük kemiği bulunmadığı için hamlede sağ kol yana 90° açıldığında ve göğüs önünden çapraz geçtiğinde omuzda büzüşme/köşelenme oluyor. Dirsek bükülme bandı (`y=337..396`) kıvrık ceket manşetiyle (`y=328..362`) çakışıyor.
- **Kıyafet ve aksesuar çakışması:** Anahtarlık `hips` kemiğine, önlük eteği `flaps` kemiklerine bağlı olduğundan hamlede anahtarlık önlüğe gömülüyor; hamle sonunda bıçak ucu önlüğe/sağ bacağa yaslanıyor.

---

### 4. Bulgular (Oyuncuya Etkisine Göre Sıralı)

#### Bulgu 1 — Hamlede bıçak okunabilirliğinin zayıf olması, bıçak ağzının savuruş yönüne hizalanmaması ve belden aşağının kilitli kalması
- **Gözlem:**
  - *Doğrudan gördüğüm:* [output/Basibos-hamle.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-hamle.jpg) üst-sol ve üst-orta karelerde sol çıplak el kameraya doğru uzanırken sağ kol yana düz açılıyor; koyu çelik bıçak koyu arka planda zar zor seçiliyor. Alt-sol karede bıçağın ucu geriye/yukarı dönük, alt-orta karede ise kol sola uzanmışken kanca ağzı kesme yönüne (yatay-çapraz) değil yere dönük. Altı karenin tamamında iki ayak ve bacak neredeyse yerinden oynamıyor.
  - *Koddan çıkarım:* `plant` `0,64 sn` sonrasında `1` değerinde kilitli kalıyor, `hips.position.z` hiç ileri taşınmıyor; sahnede `scene.environment` olmadığı için `metalness: .42` bıçak çelik parlaması üretemiyor.
- **Açı veya zaman:** Önden görünüm, hamle hazırlığı (`t ≈ 0,0–0,65 sn`, üst sıra) ve çapraz savuruş (`t ≈ 0,65–1,1 sn`, alt-sol ve alt-orta).
- **Olası neden:**
  1. Hazırlıkta sol kol öne (`left.arm.x = -1.56`) açılıp sağ kol yana (`right.arm.z = -1.52`) açılıyor; bu siluet "bıçak kaldırıp kurma" yerine "el uzatma" okutuyor.
  2. `right.arm`, `right.elbow` ve `right.hand` Euler hedefleri savuruş sırasında bıçağın yerel kesme düzlemini (`weapon.rotation.z = -.78`, `hook.rotation.y = -PI/2`) hız vektörüne hizalamıyor.
  3. `plant` vuruş boyunca bacakları `z = ±132` noktasına sabitliyor ve pelvisi öne/dönüşe taşımıyor.
- **Dosya ve fonksiyon:** [basibos-gait.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos-gait.js) (`locomotion / update`), [basibos.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos.js#L270) ve [basibos.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos.js#L315-L330) (`createBasibos`), [basibos-preview.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos-preview.js) (sahne ışık/çevre kurulumu).
- **Önerilen düzeltme:**
  - Hazırlıkta (`0–0,65 sn`) sol kolu kameraya uzatmak yerine denge için aşağı/hafif yana al; sağ kolu ve omzu omuz hizasının üstüne ve hafif geriye kur ki bıçak silueti gövde dışına net taşsın.
  - Bilek/önkol roll açısını (`right.hand.z` / `y` ve gerekirse `weapon` montaj açısı) savuruşun tepe noktasında kancanın keskin iç ağzı hareket yönüne bakacak biçimde ayarla.
  - Vuruşta (`0,65–0,98 sn`) kalçayı öne (`+Z`) ve sola kaydırıp arka ayak topuğunu hafifçe kaldırarak ağırlık aktarımı ver; sahneye hafif bir PMREM çevre haritası (veya bıçak kenarında daha parlak keskin ağız tonu/düşük roughness) ekleyerek karanlık antrede bıçağı okunur kıl.
- **Doğrulama yöntemi:** [output/Basibos.html](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos.html) içinde **Yavaş** + **Hamle** ile önden ve 45° yandan `t = 0.25, 0.55, 0.78, 0.90 sn` karelerini incele; ayrıca [tests/basibos.mjs](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/tests/basibos.mjs) içine bıçak ağzı normali ile uç hız vektörü arasındaki açı kontrolünü ekle.

---

#### Bulgu 2 — Koşudan hamleye frenlemede ayak kayması ve hamle bitiminde normal harekete dönüşte ani sıçrama
- **Gözlem:**
  - *Doğrudan gördüğüm:* Bu geçiş aralığı (`t = -1,1..0,64` ve `t > 2,0`) statik JPG karelerinde yer almadığı için doğrudan görülmedi.
  - *Koddan çıkarım:* `t = 0,31..0,64 sn` arasında karakter kökü `distanceToStrike(t)` ile ~0,57 m ileri giderken, `attack()` içindeki `phase` `t = 0,48`'de aniden donuyor ve her iki ayağın yerel `z` konumu `lerp(z, -s*132, plant)` ile zorla sabit hedefe çekiliyor; yani ayaklar yerde kayıyor. Ayrıca `recover` (`1,17..1,98 sn`) bittiğinde `plant` hâlâ `1` kaldığı için gerçek oyunda `attackTime = -1` ile yürümeye/beklemeye dönüldüğü tek karede `plant` `1`'den `0`'a atlayıp bacakları ve pelvis yüksekliğini ışınlar.
- **Açı veya zaman:** Yan profil ve 3/4 açı; yaklaşma freni (`t = 0,31–0,64 sn`) ve hamle sonrası ilk kare (`t > 1,98 sn` -> `attackTime = -1`).
- **Olası neden:** `plant = smooth(attackTime, .31, .64)` geri bırakılmıyor (sadece açılıyor, kapanmıyor) ve frenleme sırasında ayak yerel konumları kökün ilerleme hızıyla (`distanceToStrike` türeviyle) entegre edilmiyor.
- **Dosya ve fonksiyon:** [basibos-gait.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos-gait.js) (`locomotion / update`, `locomotion / attack`), [basibos-preview.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos-preview.js) (`distanceToStrike`).
- **Önerilen düzeltme:**
  - `plant` eğrisini toparlanma fazında yumuşakça sıfıra indir (`plant = smooth(attackTime, .31, .64) * (1 - smooth(attackTime, 1.45, 1.98))`) veya toparlanmada bacakları nötr duruşa geri adım attır.
  - Frenleme aralığında (`0,31–0,64 sn`) öndeki ayağı dünya uzayında kilitleyip (`anchor` sabit) arka ayağı frenleme adımına yerleştir; `phase` değerini sabit `1,53` yerine hız integraliyle ilerlet.
- **Doğrulama yöntemi:** Yan profilden yavaş çekimde hamleyi baştan sona ve ardından **Yürü** / **Bekle** geçişini izle; [tests/basibos.mjs](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/tests/basibos.mjs) içine `attack(-1.1..2.0)` boyunca `distanceToStrike(t)` ile birlikte dünya uzayında `slide` ve hamle çıkışında `step` sürekliliği testi ekle.

---

#### Bulgu 3 — Kafatasının arka-üstünde keskin sınırla ayrılan açık renkli yama ve yetersiz arka saç örtüsü
- **Gözlem:**
  - *Doğrudan gördüğüm:* [output/Basibos-yuruyus-sonra.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-yuruyus-sonra.jpg) üst sıradaki 3 sol profil karesinin tamamında başın üst-arka kavisinde, şakak/yan saçla jilet gibi keskin bir çizgiyle ayrılan açık gri-bej, kel/parlak bir yama bulunuyor.
  - *Koddan çıkarım:* Kafa arka yarımında (`dir < 0`, `c < -0.67`, `y < 103`) `sideFade(c)` ve `smooth((y-103)/21)` ikisi birden `0` oluyor; dolayısıyla `scalp` karartması uygulanan atlas katmanı tamamen kapanıp alttaki `govde` dokusunun `(1119 - x*.97, min(125, y+1))` bölgesini çıplak bırakıyor. Ek olarak `strands` saç çizgileri `az` açısı nedeniyle kafanın arka merkezini (`|angle| ≈ PI`) örtmüyor.
- **Açı veya zaman:** Sol/sağ profil ve muhtemelen arkadan görünüm; tüm animasyon karelerinde sürekli.
- **Olası neden:** `skull` kabuğunun boyama fonksiyonundaki `c < 0 ? max(sideFade(c), smooth((y-103)/21)) : sideFade(c)` koşulu yalnızca `y > 103` (ense altı) ve yan şeritler için detay katmanını etkinleştiriyor; tepe-arka kafa derisini (`c < -0.67`, `y < 103`) açıkta bırakıyor.
- **Dosya ve fonksiyon:** [basibos.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos.js#L136-L144) ve [basibos.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos.js#L344-L363) (`createBasibos`).
- **Önerilen düzeltme:**
  - `skull` boyama callback'inde `c < 0` ve saçlı bölge (`y < 103`) için de `scalp` maskesini koru (ya arka yarımda `amount` değerini tepeye kadar yumuşak yüksek tut ya da `govde` dokusundaki kafa arkası UV alanını yan tonla eşle).
  - Saç tutamlarının (`strands`) azimut dağılımını arka kafatasını (`|angle|` `PI`'ye kadar) seyrek ama sürekli kapatacak biçimde genişlet; WebGL'de `1px` sabit genişlikte kalan `LineSegments` yerine ince şerit/kart grupları kullanmayı değerlendir.
- **Doğrulama yöntemi:** Karakteri sol profil, sağ profil, üst-arka 3/4 ve tam arkadan **Yüz** ve **Tam boy** görünümlerinde kontrol et; şakaktan enseye ton geçişinde keskin bant kalmadığını doğrula.

---

#### Bulgu 4 — Önlük eteğinin anahtarlıkla çakışması, toparlanmada bıçağın bacağa/önlüğe yaklaşması ve karton gibi sert etek formu
- **Gözlem:**
  - *Doğrudan gördüğüm:* [output/Basibos-hamle.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-hamle.jpg) alt-orta karede pirinç anahtarlar ve deri kayış önlük kumaşının içine gömülmüş durumda. Alt-sağ karede bıçağın kavisli ucu sağ bacak/önlük üzerine yaslanıp neredeyse içe giriyor. [output/Basibos-yuruyus-sonra.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-yuruyus-sonra.jpg) üst sırada (özellikle orta ve sağ kareler) önlük eteği bacak hareketine doğal sarılmak yerine düz, tek katlı sert bir levha gibi öne açılıyor; alt sırada ise bel çizgisinde göğüs önlüğü ile etek arasında yapay bir yatay ayrım göze çarpıyor.
  - *Koddan çıkarım:* `keys` ve `strap` doğrudan `hips` kemiğine sabitlenirken önlük eteği uylukla dönen `flaps[0]/flaps[1]` kemiklerine bağlı; bu yüzden sol uyluk öne çıktığında veya gövde büküldüğünde kumaş anahtarları yutuyor. Önlük eteği `DoubleSide` tek yüzey olduğu için et kalınlığı yok.
- **Açı veya zaman:** Sol profil ve önden görünüm; yürüyüşün tüm fazları ve özellikle hamle savuruşu (`t ≈ 0,85–1,05 sn`, alt-orta) ile toparlanma sonu (`t ≈ 1,8–2,0 sn`, alt-sağ).
- **Olası neden:** Önlük eteği ve anahtarlık farklı kemik zincirlerinde (`flaps` vs `hips`); ayrıca `flaps[i].rotation.x` yalnızca `forward` açısını lineer çarparak tüm eteği sert bir kapak gibi kaldırıyor.
- **Dosya ve fonksiyon:** [basibos.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos.js#L200-L228), [basibos.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos.js#L331-L342) (`createBasibos`) ve [basibos-gait.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos-gait.js) (`locomotion / update`).
- **Önerilen düzeltme:**
  - Anahtarlığı (`keys`) ve kayışını ya belde önlüğün dışına daha belirgin ofsetle yerleştirip üst etek hareketini takip eden bir yardımcı kemiğe bağla ya da sol kalça önlük yüzeyini anahtarlık hizasında daha dar/geride şekillendir.
  - Eteğe alt yarıda ikinci bir dikey bükülme segmenti (veya uyluk temasını sınırlayan daha yumuşak `flaps` eğrisi) ve ince bir kenar kalınlığı/kıvrımı ver; göğüs-bel birleşiminde `apron()` başlangıç `z`'sini gövdeye sıfırla.
  - Toparlanma sonunda sağ elin `hand.rotation` / `arm.rotation` hedefini birkaç derece dışa açarak bıçağın uyluktan güvenli açıklıkta durmasını sağla.
- **Doğrulama yöntemi:** Yürüyüş (profil + ön) ve hamle (ön + sol 3/4) sırasında anahtar halkası-önlük ve bıçak ucu-önlük/uyluk arasında boşluk kaldığını görsel ve [tests/basibos.mjs](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/tests/basibos.mjs) içinde mesafe denetimiyle kontrol et.

---

#### Bulgu 5 — Tüm gövde, çizmeler, önlük ve önkol cildinin tek mat malzeme paylaşması
- **Gözlem:**
  - *Doğrudan gördüğüm:* [output/Basibos-yuruyus-sonra.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-yuruyus-sonra.jpg) ve [output/Basibos-hamle.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-hamle.jpg) karelerinde kauçuk/deri çizmeler, kot/iş ceketi, deri önlük, sağ eldiven ve çıplak önkollar aynı mat ışık tepkisini veriyor. [Referans.png](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/Referans.png) içindeki ıslak-parlak çizme yüzeyi ve deri/kumaş ayrımı kaybolmuş.
  - *Koddan çıkarım:* `govde` materyali sabit `roughness: 0.82` ve normal/roughness haritasız; önkol cildi yüz (`0.62`) yerine gövde (`0.82`) materyalinde kaldığı için kuru/tebeşirimsi tepki veriyor.
- **Açı veya zaman:** Tüm açılar ve tüm zamanlar; özellikle oyuncunun göğüs kamerasıyla yakından göreceği yakın çekimlerde çok belirgin.
- **Olası neden:** Tek çizim çağrısı optimizasyonu adına gövde materyali için tek sabit `roughness` bırakılmış ve `onBeforeCompile` shader'ı yalnızca `diffuseColor.rgb` değiştiriyor, `roughnessFactor` değerini malzeme karosuna göre modüle etmiyor.
- **Dosya ve fonksiyon:** [basibos.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos.js#L13-L34) (`createBasibos`).
- **Önerilen düzeltme:** Çizim çağrısı sayısını artırmadan mevcut `onBeforeCompile` shader'ına karo tipine (çizme ~`0.35–0.45`, deri önlük/eldiven ~`0.58`, önkol cildi ~`0.62`, kumaş ceket/pantolon ~`0.88`) göre `roughnessFactor` ve hafif mikro-kabartma (bump/normal türevi) ekle; `basibos-preview.js` ve oyun sahnesinde gerçekçi yansıma için PMREM ortam haritası kullan.
- **Doğrulama yöntemi:** **Tam boy** ve **Yüz** yakın görünümünde ana ışık etrafında kamerayı döndürerek çizme, önlük, kumaş ve ciltte belirgin speküler tepki farkı oluştuğunu doğrula.

---

#### Bulgu 6 — Koşuda topuk-parmak ucu basışının kaybolması, yürüyüşte dik gövde/zayıf ağırlık aktarımı ve kaskatı ayak tabanı
- **Gözlem:**
  - *Doğrudan gördüğüm:* [output/Basibos-yuruyus-sonra.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-yuruyus-sonra.jpg) üst sırada (profil) yürüyüş boyunca üst gövde neredeyse dimdik duruyor, öne ivme hissi zayıf; üst-sağ karede parmak ucu itişinde çizme tabanı bükülmeden tek sert blok olarak havaya kalkıyor. Alt sırada (önden) omuz karşı-dönüşü ve ağırlık yalpalaması çok kısıtlı; sol el parmakları her karede aynı açık heykel pozunda sabit.
  - *Koddan çıkarım:* `foot.pitch = walk*roll + move*run*swing*(.9+.35*cos(PI*u))` ifadesinde koşu hızında (`speed = 3.45`, `run = 1`, `walk = 0`) destek fazında (`swing = 0`) `foot.pitch` **tam sıfır** oluyor; yani koşuda ayak yere tamamen düz inip düz ayrılıyor, parmak ucu itişi hiç gerçekleşmiyor. Ayrıca `speed` `0..0,32` aralığındayken `length` içine çarpılan `smooth(speed, 0, .32)` ayak yer hızını kök hızının altına düşürerek düşük hızlı geçişlerde ayak kaymasına yol açıyor.
- **Açı veya zaman:** Profil ve ön görünüm; yürüyüş (üst/alt sıra) ve koşu/hız geçişleri (kod çıkarımı).
- **Olası neden:**
  1. `roll` terimi yalnızca `walk` ile çarpılmış, `run` için ayrı bir destek-itiş eğimi tanımlanmamış.
  2. Ayakta parmak boğumu (`Toe`) kemiği yok; yürüyüşte gövde öne eğimi (`spine.x = .084`, `chest.x = .084`) ve dikey salınım (`±9` piksel ≈ `1,6 cm`) korku karakterine göre fazla temkinli/mekanik.
  3. Sol el parmakları kemiksiz statik `Mesh` olarak üretilmiş.
- **Dosya ve fonksiyon:** [basibos-gait.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos-gait.js) (`locomotion / update`), [basibos.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos.js#L155-L175) ve [basibos.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos.js#L278-L314) (`createBasibos`).
- **Önerilen düzeltme:**
  - Koşuda destek fazının sonu için parmak ucu itiş eğimi (`run` destek sonu pozitif `pitch`) ve yere inişte hafif ön/orta-taban eğimi ekle.
  - Yürüyüşte hafif öne eğilim, belirgin kalça ağırlık düşüşü ve bıçak ağırlığını hissettiren hafif asimetrik omuz/kol salınımı ver; çizme ön tabanına tek bir `Toe` kemiği ekleyerek parmak ucu itişinde tabanın bükülmesini sağla.
  - `length` hesabındaki `smooth(speed, 0, .32)` çarpanını destek hızını bozmayacak biçimde kadansla eşleştir (veya `cadence` ile aynı ölçeği kullan) ki düşük hız geçişlerinde ayak kaymasın.
- **Doğrulama yöntemi:** Profil ve önden **Yürü**, **Koş** ve **Bekle -> Yürü -> Koş** geçişlerini yavaş çekimde incele; [tests/basibos.mjs](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/tests/basibos.mjs) içinde `speed = 0.15` ve sürekli hız rampası testleri ekle.

---

#### Bulgu 7 — Hamlede omuz/koltuk altı deformasyonu ve dirsek–manşet bükülme çakışması
- **Gözlem:**
  - *Doğrudan gördüğüm:* [output/Basibos-hamle.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-hamle.jpg) üst-sol/üst-orta karelerde sağ kol yana açıldığında sağ omuz başında köşeli bir kırılma, alt-orta karede kol göğüs önünden çapraz geçerken omuz-yaka hattında ezilme/içe çökme görünüyor.
  - *Koddan çıkarım:* Köprücük (`Clavicle`) kemiği bulunmuyor; kol tüpü gövde tüpünden ayrı kapalı bir `shell` ve `y < 250` bölgesinde yalnızca `chest -> arm` iki kemikli lineer skinning kullanıyor. Kıvrık kol manşeti (`y = 328..362`) dirsek bükülme ağırlık bandının (`y = 337..396`) tam içinde kaldığından yüksek dirsek bükülmelerinde (`right.elbow.x = -1.65`) kumaş manşeti eziliyor.
- **Açı veya zaman:** Önden ve üst-3/4 açı; hamle hazırlığı (`t ≈ 0,4–0,65 sn`) ve savuruş ortası (`t ≈ 0,85–1,0 sn`).
- **Olası neden:** Ayrı kapalı gövde/kol silindirleri + köprücük kemiği eksikliği + manşet/dirsek ağırlık aralığı örtüşmesi.
- **Dosya ve fonksiyon:** [basibos.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos.js#L157-L158) ve [basibos.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos.js#L177-L191) (`createBasibos`).
- **Önerilen düzeltme:** Sağ ve sol için hafif hareketli birer `Clavicle` kemiği ekleyip kol 60°'den fazla kalktığında veya öne çapraz geçtiğinde omuzu %25–30 oranında eşlik ettir; kıvrık manşeti dirsek ekleminin biraz üstünde (`arm` ağırlığı ağırlıklı) konumlandırarak bükülmede hacmini koru.
- **Doğrulama yöntemi:** Hamlenin `t = 0.55` ve `t = 0.90` karelerini önden, üst-yandan ve arkadan yakın planda incele.

---

#### Bulgu 8 — Yakın temas gölgesinin parmak ucu itişinde sönümlenmesi
- **Gözlem:**
  - *Doğrudan gördüğüm:* [output/Basibos-yuruyus-sonra.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-yuruyus-sonra.jpg) üst-sağ karede arkadaki ayak parmak ucuyla yere basarken altındaki temas gölgesi ön ayağa kıyasla belirgin biçimde zayıflıyor ve geride kalıyor.
  - *Koddan çıkarım:* `pads` güç hesabı `exp(-(p.y - 74) * .025)` ile bilek yüksekliğini (`p.y`) kullanıyor; oysa parmak ucu itişinde (`pitch = 0.41`) ayak yerdeyken bilek `~42` piksel yükseldiği için temas gölgesi %65 oranında sönüyor. Ayrıca gölge merkezi hep `p.z + 38` ofsetiyle kaydırılıyor.
- **Açı veya zaman:** Sol profil; yürüyüşün parmak ucu itişi fazı (üst-sağ kare).
- **Olası neden:** Gölge şiddeti ve konumu gerçek taban/temas noktası yüksekliği yerine ayak bileği (`foot.position`) konumundan hesaplanıyor.
- **Dosya ve fonksiyon:** [basibos-preview.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos-preview.js) (animasyon döngüsü içindeki `pads` güncellemesi).
- **Önerilen düzeltme:** `pads` şiddetini `p.y - 74` yerine `lift - rise` (yani ayak yerden gerçekten ne kadar havalandı) değeriyle hesapla; temas varken `pad.position.z` değerini `pitch > 0` iken ön tabana doğru kaydır.
- **Doğrulama yöntemi:** Yürüyüşte profil kamerasıyla parmak ucu itişi anında ön taban altında kesintisiz, koyu temas gölgesi kaldığını doğrula.

---

#### Bulgu 9 — Yakın plan sadakat eksikleri: düz fotoğraf baskısı, dar boru yaka ve iri çizme orantısı
- **Gözlem:**
  - *Doğrudan gördüğüm:* [output/Basibos-yuruyus-sonra.jpg](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/output/Basibos-yuruyus-sonra.jpg) üst sırada (profil) göğüs cebindeki aile fotoğrafı tamamen düz kumaş dokusu olarak duruyor (referanstaki kıvrık/açılı kağıt derinliği yok), ceket yakası boynu sıkı bir silindir gibi sarıyor ve çizmeler alt bacağa göre fazla uzun/kalın görünüyor.
  - *Koddan çıkarım:* Fotoğraf için ayrı bir geometrik kart yok, doğrudan gövde dokusundan geliyor; çizme ayak derinliği `d=85` (toplam 170 birim ≈ 31,5 cm) ve genişliği `r=40` (≈ 14,8 cm) ile gövde oranına göre şişkin.
- **Açı veya zaman:** Profil ve yakın plan ön açı; tüm animasyonlar boyunca.
- **Olası neden:** Göğüs cebi ve fotoğraf geometri yerine 2B doku olarak bırakılmış; çizme profil kesiti (`y = 958..1007`) aşırı derin ve geniş verilmiş.
- **Dosya ve fonksiyon:** [basibos.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos.js#L119-L123) ve [basibos.js](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/basibos.js#L168-L175) (`createBasibos`).
- **Önerilen düzeltme:** Çizme ayak uzunluğunu (`d`) ~%12–15 ve burun genişliğini (`r`) ~%10 incelt; göğüs cebinden hafif açılı çıkan ince bir fotoğraf kartı (`chest` kemiğine bağlı) ekle ve ceket yakasını öne-yana biraz daha gevşek aç.
- **Doğrulama yöntemi:** **Yüz** ve göğüs hizası yakın plan + sol profil karşılaştırmasını [Referans.png](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/Referans.png) ile yan yana yap.

---

### 5. [tests/basibos.mjs](file:///C:/Users/furka/Desktop/korku/tmp/neon-review-99ed3c6acd3d464bba234284890913c0/tests/basibos.mjs) Otomatik Testlerinin Kaçırabileceği Kusurlar

Mevcut testler sabit hızlarda taban yüksekliğini, yer temasındaki kaymayı, temel ağırlık toplamını, bıçak ucunun iki zaman noktasındaki kaba `x/y` konumunu ve hamlenin deterministik tekrarını kontrol ediyor. Ancak şu gerçek kusurları yakalayamıyor:

1. **Hamle ve yaklaşma sırasında ayak teması/kayması hiç ölçülmüyor:** `attack()` döngüsü `t = 0..2 sn` arası çalışıyor, `-1,1..0` koşu yaklaşmasını kapsamıyor ve `attack()` sırasında `floor`, `slide` veya hamle sonrası normal yürüyüşe dönüşteki (`plant` 1->0) sıçrama hiç denetlenmiyor.
2. **Hız geçişleri ve düşük hızlar (`0 < speed < 0,32`) test dışı:** Yalnızca `actor.reset(speed)` sonrası sabit hızlar ölçülüyor; `0 -> 1,35 -> 3,45 -> 0` geçişlerindeki kayma ve faz süreksizlikleri kaçıyor.
3. **Bıçağın yalnızca uç koordinatı (`x, y`) kontrol ediliyor:** Bıçak ağzının kesme yönüne ters dönmesi, savuruşun ileri menzilinin (`+Z`) yetersiz kalması veya bıçağın gövde/bacak/önlük içinden geçmesi testi bozmuyor.
4. **Kendi kendine kesişim (clipping) denetimi yok:** Anahtarlığın önlüğe gömülmesi, sağ kolun göğse girmesi veya toparlanmada bıçağın uyluğa değmesi tamamen kaçıyor.
5. **Koşuda ayak eğimi (`foot.pitch`) kontrol edilmiyor:** `slide` formülü `basibos-gait.js` ile aynı `anchor` denklemini tersine çevirdiği için koşuda ayak tamamen kütük gibi düz bassa bile (`pitch === 0`) test yeşil geçiyor.
6. **Görsel regresyon ve kullanıcı arayüzü kapsamı eksik:** Ekran görüntüsü yalnızca aynı hamle sonunun iki kez özdeş çıkmasını (determinizm) denetliyor; kafa arkası doku yaması, bıçak kontrastı, malzeme matlığı, yakın/profil/arka açılar ve **Yavaş** düğmesi (`buttons[7]`) hiç doğrulanmıyor.
7. **Taban temas ölçümü tek en düşük vertex'e bakıyor:** Ayak yana yatıp tek kenarıyla yere değse dahi `floor ≈ 0` çıkabilir; ayrıca `skinWeight` dördüncü bileşeni (`w`) toplam denetimine dahil değil.

---

### 6. Öncelikli Üç Düzeltme

1. **Hamle okunabilirliği, bıçak yönelimi ve alt gövde/geçiş kinematiği (Bulgu 1 + 2):** Hazırlıkta sol eli kameradan çekip sağ bıçağı omuz üstüne-geriye kurmak, savuruşta bıçak keskin ağzını hareket yönüne hizalamak, bıçağa ortam/kenar parlaması vermek ve frenleme–vuruş–toparlanma boyunca ayak kayması/çıkış sıçraması olmadan kalçayla ileri ağırlık aktarımı eklemek. *(Oyuncunun saldırıyı okuyup kaçınabilmesini doğrudan belirler.)*
2. **Kafatası arka-üstündeki açık yama ve arka saç örtüsü hatası (Bulgu 3):** `skull` detay/scalp maskesinin arka yarımda erken sıfırlanmasını düzeltmek ve saç tutamlarını arka kafatasını örtecek biçimde genişletmek. *(Profilden ve karakter dönerken korku gerçekçiliğini anında kıran en bariz görsel hata.)*
3. **Malzeme ayrımı, önlük–anahtarlık çakışması ve koşuda topuk-parmak ucu basışı (Bulgu 4 + 5 + 6):** Mevcut shader üzerinden çizme/deri/cilt/kumaş `roughness` ayrımı eklemek, anahtarlığı önlük eteğiyle çakışmayacak biçimde bağlamak ve koşu destek fazına parmak ucu itişi + yürüyüşe daha belirgin gövde ağırlık aktarımı kazandırmak. *(Hem yakın antre karşılaşmalarındaki görsel inandırıcılığı hem hareketin canlılığını tamamlar.)*

