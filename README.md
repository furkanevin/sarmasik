# Sarmaşık

Göğüs kamerası (bodycam) bakış açısıyla oynanan, Three.js ile tarayıcıda çalışan bir korku oyunu. Ders kapsamında öğrencilerle birlikte geliştiriliyor.

## Çalıştırma

```
npm install
npm run dev
```

Tarayıcıda `http://127.0.0.1:5386` adresini aç.

## Kontroller

WASD yürü · Fare bak · Sağ tık incele · Shift koş · C kamera konforu · H gösterge · Esc duraklat

## Görsel testler

`npm test` sabit kamera açılarından görüntü üretip `tests/antre` altındaki referanslarla karşılaştırır. Bilinçli bir görsel değişiklikten sonra `npm test -- --update` ile referanslar yenilenir.

## Dallar

`main` onaylanmış sürümdür. Derste kullanılacak hazır parçalar ayrı dallarda bekler ve sırası gelince `main`'e birleştirilir.

Antredeki tabloların kaynakları için [SANAT.md](SANAT.md).
