"""Fragmanın kurgusu: tek zaman çizgisi. goruntu.py ve ses.py buradan okur.
KES: (başlangıç, bitiş, çekim, çekimin içindeki saniye, hız, ayarlar)
ayarlar: ac/kap = saniye olarak açılma/kararma, isik = parlaklık çarpanı, vur = bu anlarda kadraj sıçrar,
bozuk = girişte kayıt bozulması, kalk = [ilk ölçek, son ölçek], beyaz = bu anda beyaz flaş, bulan = saniye olarak netleşme.
Bulmacaların cevabı görünmez: yalnız çözülmemiş halleri, birer saniye."""
import os
KOK=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
KARE=os.path.join(KOK,'tmp','fragman','kare2')
FPS=30
KES=[
 # Santral
 (.5,8.7,'01-telefon',.3,1,dict(ac=.9,isik=1.35,vur=[8.4])),
 # 1957
 (9.4,12.1,'03-radyo',.4,1,dict(ac=.7,isik=1.15)),
 (12.1,14.9,'06-foto',.9,1,dict(isik=1.05,beyaz=12.1)),
 (14.9,17.0,'04-cay',1.0,1,dict(isik=1.2)),
 (17.0,20.9,'07-bahcivan',2.9,1,dict(isik=1.4)),
 (20.9,25.3,'08-at',.4,1,dict(isik=1.12,kap=.35)),
 # Halanın mesajı
 (26.0,31.0,'05-kapi',.4,1,dict(ac=.7,isik=1.3,vur=[29.75])),
 # Şalter
 (31.6,36.2,'02-salter',2.5,1,dict(ac=.3,isik=1.2,vur=[35.5])),
 (36.45,38.9,'02-salter',8.7,1,dict(isik=1.05,bozuk=1,kalk=[1,1.04])),
 # Ev: dört kısa bakış, 120 vuruş
 (39.5,40.5,'40-kilit',.1,1,dict(isik=1.1)),(40.5,41.5,'42-kaset',.95,1,dict(isik=2.1,bozuk=1)),
 (41.5,42.5,'41-makara',.6,1,dict(isik=1.15)),(42.5,43.5,'40-kilit',1.0,1,dict(isik=1.1,kalk=[1.34,1.42])),
 # Ev sahibi
 (44.0,49.4,'20-esik',.45,1,dict(ac=.4,isik=1.35,vur=[47.75])),
 (49.4,52.4,'21-kovala',.3,1,dict(isik=1.15,bozuk=1)),
 (52.4,55.4,'23-yatak',2.75,1,dict(isik=1.12)),
 (55.4,56.4,'33-silah',.43,1,dict(isik=1.15,bozuk=1,vur=[55.9])),
 (56.4,57.4,'34-sise',.03,1,dict(isik=1.15,vur=[56.9])),
 (57.4,59.4,'22-vurus',.55,.9,dict(isik=1.15,bozuk=1,vur=[58.9])),
 # Tutsak
 (60.4,65.0,'35-uyanis',.3,1,dict(ac=1.4,isik=1.25,bulan=2.4)),
 (65.0,68.2,'35-uyanis',10.3,1,dict(isik=1.25)),
 (68.2,70.5,'36-kilit',7.25,1,dict(isik=1.45)),
 # Hepsi
 (70.7,71.4,'24-karartma',2.15,1,dict(isik=2.0,bozuk=1)),
 (71.4,72.1,'26-yanki',4.3,1,dict(isik=1.5,kalk=[1.3,1.4])),
 (72.1,72.8,'25-cam',5.2,1.25,dict(isik=1.05,kalk=[1.0,1.04])),
 (72.8,74.4,'43-arkanda',.12,.7,dict(isik=1.6)),
]
SAY=74.75                              # “Bir.” sözünün başı
SOZ=[0,1.18,2.46,3.62,4.84,6.08]       # sayıların kayıttaki yeri
for i,s in enumerate(SOZ):
    a=round((SAY+s+.36)*30)/30;b=round((SAY+(SOZ[i+1] if i<5 else 7.3)+.02)*30)/30
    KES.append((a,b,f'30-say{i+1}',.1,1,dict(isik=[1.6,1.5,1.2,1.12,1.12,1.12][i],beyaz=a,kalk=[1.0,1.05])))
YEDI=82.9                              # fener son kez yanar
ISIM=84.0
KES+=[(YEDI,YEDI+.8,'26-yanki',8.02,.6,dict(isik=1.9,kalk=[1.55,1.8],bozuk=1)),
 (ISIM,ISIM+6.9,'isim',0,1,dict(kap=.5)),
 # Sıradaki
 (91.5,96.1,'31-son',.55,1,dict(isik=1.35,ac=.25))]
SON=96.7
# (başlangıç, bitiş, yazı)
ALT=[(.85,3.35,'Santral, buyurun. Hangi numarayı istemiştiniz?'),(3.65,5.45,'Polisi bağlayın. Çabuk.'),(5.75,6.65,'Hat dolu efendim.'),(6.75,8.6,'Bu evden altı kişi daha arıyor.'),
 (9.9,15.0,'Şehir dışındaki bir evde birlikte yaşayan altı kişiden\non iki gündür haber alınamıyor.'),(15.1,16.95,'Kapılar içeriden kilitliydi.'),
 (17.25,20.75,'Evin bahçıvanı, o gece hiçbir ses duymadığını söyledi.'),(21.5,25.2,'Bir çocuk o gece evde değildi.'),
 (26.4,27.75,'Toprak, benim.'),(27.9,29.75,'Kapıyı senin için açık bıraktım.'),
 (31.75,32.95,'Işığı açma.'),(33.4,35.75,'Ama açarsan o da seni görür.'),
 (44.2,45.75,'Uzayanı keserim ben.'),(46.0,47.65,'Sen de bu evde fazla uzadın.'),(49.6,51.75,'Koş. Anahtarlar bende.'),(52.75,55.1,'Orası küçük gelmiyor mu sana?'),
 (63.0,64.85,'Kesilen dal sarılır.'),(66.5,67.6,'Kıpırdama.'),(92.35,93.6,'Sizi sıraya alıyorum.'),(94.35,95.5,'Yedincisiniz.')]
KART=[]
