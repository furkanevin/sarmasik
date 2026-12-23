"""Fragmanın kurgusu: tek zaman çizgisi. goruntu.py ve ses.py buradan okur.
KES: (başlangıç, bitiş, çekim, çekimin içindeki saniye, hız, ayarlar)
ayarlar: ac/kap = saniye olarak açılma/kararma, isik = parlaklık çarpanı, vur = bu anlarda kadraj sıçrar,
bozuk = girişte kayıt bozulması, kalk = [ilk ölçek, son ölçek], beyaz = bu anda beyaz flaş."""
import os
KOK=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
KARE=os.path.join(KOK,'tmp','fragman','kare')
FPS=30;SON=138.6
KES=[
 # Santral
 (1.3,11.9,'01-telefon',0,1,dict(ac=1.1,isik=1.35,vur=[11.0])),
 # 1957
 (13.0,18.9,'03-radyo',.7,1,dict(ac=1.2,isik=1.15)),
 (18.9,24.3,'15-sera',.5,1,dict(isik=1.25,ac=.25)),
 (24.3,30.8,'06-foto',.45,1,dict(isik=1.05,beyaz=30.62)),
 (30.8,35.7,'04-cay',1.6,1,dict(isik=1.2,beyaz=30.62)),
 (35.7,38.1,'05-kapi',2.3,1,dict(isik=1.3,vur=[37.13])),
 (38.1,44.2,'07-bahcivan',2.35,1,dict(isik=1.4)),
 (44.2,49.7,'08-at',.05,1,dict(isik=1.12)),
 # Şalter
 (50.85,58.55,'02-salter',0,1,dict(ac=.8,isik=1.25,vur=[58.25])),
 (58.8,62.1,'02-salter',9.0,1,dict(isik=1.05,bozuk=1,kalk=[1,1.1])),
 # Bulmacalar, 120 vuruş: her kesme yarım saniyelik ızgarada
 (63.0,64.0,'10-saat0',.4,1,dict(isik=1.1)),(64.0,65.0,'10-saat1',.4,1,dict(isik=1.1)),
 (65.0,66.0,'10-saat2',.4,1,dict(isik=1.05)),(66.0,67.0,'10-saat3',.4,1,dict(isik=1)),
 (67.0,67.5,'11-kadran0',.37,1,dict(isik=1.1)),(67.5,68.0,'11-kadran1',.37,1,dict(isik=1.1)),
 (68.0,68.5,'11-kadran2',.37,1,dict(isik=1.1)),(68.5,71.0,'11-kadran3',.37,1,dict(isik=1.1)),
 (71.0,72.0,'11-kadran3',3.8,1,dict(isik=1.1,kalk=[1.12,1.2])),
 (72.0,73.5,'12-bag',.63,1,dict(isik=1.1)),(73.5,75.0,'12-bag',2.0,1,dict(isik=1.1,kalk=[1.06,1.14])),
 (75.0,77.0,'13-tahliye',1.0,1,dict(isik=1.15)),(77.0,78.0,'14-ibre',.35,2.1,dict(isik=1)),
 (78.0,79.0,'09-not',1.5,1,dict(isik=1.05,bozuk=1)),
 (79.0,80.5,'16-kok',1.8,1,dict(isik=1.15,vur=[79.5])),
 (80.5,82.5,'17-kilit',.2,1.6,dict(isik=1.12)),(82.5,83.6,'18-anahtar',1.3,1,dict(isik=1.12)),
 # Ev sahibi
 (88.2,93.0,'20-esik',.9,1,dict(ac=.5,isik=1.35,vur=[91.5])),
 (93.0,96.0,'21-kovala',.3,1,dict(isik=1.15,bozuk=1)),
 (96.0,99.5,'23-yatak',2.75,1,dict(isik=1.12)),
 (99.5,100.5,'24-karartma',2.55,1,dict(isik=1.7,bozuk=1)),
 (100.5,101.5,'29-camel',4.55,1,dict(isik=1.7,kalk=[1.25,1.38])),
 (101.5,102.5,'26-yanki',4.3,1,dict(isik=1.5,kalk=[1.1,1.2])),
 (102.5,103.5,'26-yanki',6.9,1,dict(isik=1.5)),
 (103.5,104.5,'25-cam',5.2,1.25,dict(isik=1.05,kalk=[1.15,1.25],vur=[103.6,104.02,104.43])),
 (104.5,107.5,'22-vurus',.55,.9,dict(isik=1.15,bozuk=1,vur=[105.86])),
 # Sayım
 (108.7,112.2,'28-saklambac',.9,1,dict(ac=.9,isik=1)),
]
SAY=112.7                              # “Bir.” sözünün başı
SOZ=[0,1.18,2.46,3.62,4.84,6.08]       # sayıların kayıttaki yeri
for i,s in enumerate(SOZ):
    a=round((SAY+s+.36)*30)/30;b=round((SAY+(SOZ[i+1] if i<5 else 7.35)+.02)*30)/30
    KES.append((a,b,f'30-say{i+1}',.1,1,dict(isik=1.12,beyaz=a,kalk=[1.0,1.05])))
YEDI=121.6                             # fener son kez yanar
KES+=[(YEDI,YEDI+.8,'26-yanki',8.02,.6,dict(isik=1.9,kalk=[1.55,1.8],bozuk=1)),
 (122.7,132.1,'isim',0,1,dict()),
 # Sıradaki
 (132.9,137.9,'31-son',.55,1,dict(isik=1.35,ac=.25))]
# (başlangıç, bitiş, yazı)
ALT=[(1.9,4.5,'Santral, buyurun. Hangi numarayı istemiştiniz?'),(4.9,6.9,'Polisi bağlayın. Çabuk.'),(7.85,8.85,'Hat dolu efendim.'),(8.95,11.0,'Bu evden altı kişi daha arıyor.'),
 (14.3,16.05,'Burası şehir radyosu.'),(16.2,18.8,'Yirmi üç Ağustos bin dokuz yüz elli yedi.'),
 (19.0,24.1,'Şehir dışındaki bir evde birlikte yaşayan altı kişiden\non iki gündür haber alınamıyor.'),
 (24.4,27.9,'Aile en son on bir Ağustos Pazar akşamı,'),(27.95,30.85,'bahçelerinde yeni kurulan serada\nfotoğraf çektirirken görüldü.'),
 (31.2,35.6,'Ertesi sabah eve girenler sofrayı kurulu,\nçayları dokunulmamış buldu.'),(35.8,37.6,'Kapılar içeriden kilitliydi.'),
 (38.4,41.9,'Evin bahçıvanı, o gece hiçbir ses duymadığını söyledi.'),(45.0,49.0,'Bir çocuk o gece evde değildi.'),
 (50.1,51.6,'Işığı açma.'),(51.9,53.5,'Şalter nerede?'),(53.95,54.9,'Antrede.'),(55.0,57.4,'Ama açarsan o da seni görür.'),
 (63.2,64.4,'Saatlere bak.'),(64.45,66.6,'Her oda başka bir gece durmuş.'),(71.55,73.4,'Makasımı almışsın.'),
 (87.8,89.4,'Uzayanı keserim ben.'),(89.6,91.4,'Sen de bu evde fazla uzadın.'),(97.0,99.4,'Orası küçük gelmiyor mu sana?'),
 (109.4,111.7,'Fotoğraf çekiliyoruz. Kıpırdama.'),(133.9,135.1,'Sizi sıraya alıyorum.'),(136.0,137.2,'Yedincisiniz.')]
# Siyah üstünde kart
KART=[(84.0,85.55,'Bir kapıyı açtığında,'),(85.75,87.75,'seni kovalayan adama da yol açarsın.')]
