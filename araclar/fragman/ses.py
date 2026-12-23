"""python araclar/fragman/ses.py : fragmanın miksi (tmp/fragman/ses.wav).
Üç katman: çekimlerde oyunun kendi çaldığı sesler (kare/<ad>.json, yeri ve anıyla), kayıtlı sözler, müzik ve vuruşlar."""
import json,subprocess,os
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from kurgu import *
SR=48000;N=int(SON*SR);TMP=os.path.join(KOK,'tmp','fragman');DB=lambda d:10**(d/20)
bank={}
def oku(p):
    if p not in bank:
        r=subprocess.run(['ffmpeg','-loglevel','error','-i',os.path.join(KOK,p),'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout;bank[p]=np.frombuffer(r,np.float32).reshape(-1,2).copy()
    return bank[p]
yol=lambda a:{'v':'voices/','e':'araclar/fragman/ses/','m':'music/'}.get(a[0],'fx/')+a[2:]+'.mp3' if a[1]==':' else 'fx/'+a+'.mp3'
def suz(x,tip,hz,d=2):return sosfilt(butter(d,hz,tip,fs=SR,output='sos'),x,axis=0).astype(np.float32)
def hiz(x,r):
    if abs(r-1)<1e-3:return x
    i=np.arange(0,len(x)-1,r);j=i.astype(int);f=(i-j)[:,None];return (x[j]*(1-f)+x[np.minimum(j+1,len(x)-1)]*f).astype(np.float32)
kuru=np.zeros((N+SR*8,2),np.float32);oda=np.zeros_like(kuru);muz=np.zeros_like(kuru);soz=np.zeros_like(kuru)
def koy(ad,t,db=0,pan=0,r=1,bas=0,son=None,ac=.004,kap=.03,alcak=0,yuksek=0,yanki=0,hedef=None,ters=False):
    """ad: fx adı, v:söz, e:fragman efekti, m:menü müziği. bas/son: kaydın kullanılan saniyeleri."""
    x=oku(yol(ad))[int(bas*SR):None if son is None else int(son*SR)]
    if ters:x=x[::-1]
    x=hiz(x,r).copy()
    if alcak:x=suz(x,'low',alcak)
    if yuksek:x=suz(x,'high',yuksek)
    a,b=min(len(x),int(ac*SR)),min(len(x),int(kap*SR))
    if a:x[:a]*=np.linspace(0,1,a,dtype=np.float32)[:,None]**1.5
    if b:x[-b:]*=np.linspace(1,0,b,dtype=np.float32)[:,None]**1.5
    g=DB(db);x*=np.array([g*min(1,1-pan),g*min(1,1+pan)],np.float32)
    i=int(t*SR);
    if i<0:x=x[-i:];i=0
    x=x[:max(0,len(kuru)-i)];(kuru if hedef is None else hedef)[i:i+len(x)]+=x
    if yanki:oda[i:i+len(x)]+=x*yanki
# ── Yükleme ────────────────────────────────────────────────────────────────
need=set()
for *_,ad,_i,_h,_o in KES:
    f=f'{KARE}/{ad}.json'
    if os.path.exists(f):
        for e in json.load(open(f,encoding='utf8')):
            for p in ('fx/','voices/'):
                if os.path.exists(f"{KOK}/{p}{e['ad']}.mp3"):need.add(p+e['ad']+'.mp3')
with ThreadPoolExecutor(6) as T:list(T.map(oku,need))
# ── Oyunun kendi sesleri ───────────────────────────────────────────────────
ATLA={'olay-yedi','sessizlik','monitor','vurus-1','vurus-2','boru-inleme','role','kok-cigligi'}
KISIK={'10-':-99,'26-':-6}
for t0,t1,ad,ic,h,o in KES:
    f=f'{KARE}/{ad}.json'
    if not os.path.exists(f):continue
    for e in json.load(open(f,encoding='utf8')):
        t=t0+(e['t']-ic)/h
        if not t0-.06<=t<t1-.05 or e['ad'] in ATLA or f"fx/{e['ad']}.mp3" not in need:continue
        v,pan,al=e['v'],e.get('pan',0),0
        if e.get('pos'):
            d=np.array(e['pos'])-e['kam'];l=max(.05,np.linalg.norm(d));n=e['near'];v*=n/(n+e['roll']*max(0,l-n));pan=.75*float(np.dot(d/l,e['sag']));al=e.get('muffle') or 0
        x={'adim':1.9,'sfx':1.5}.get(e['tur'],1.75)
        if e['ad'].startswith('bahce-'):x*=1.7
        db=20*np.log10(max(1e-4,v*x))+KISIK.get(ad[:3],0)
        koy(e['ad'],t+max(0,e.get('delay',0)),db,pan,r=e.get('rate',1),alcak=al if al and al<9000 else 0,yanki=.28)
# ── Sözler ─────────────────────────────────────────────────────────────────
S=lambda ad,t,db=0,**k:koy('v:'+ad,t,db,hedef=soz,**k)
S('tel-santral-1',1.9,-3);S('tel-santral-2',4.95,-3);S('tel-santral-3',7.9,-2)
R=dict(ac=.02,kap=.12)
for t,a,b in ((13.4,0,5.35),(18.9,7.1,12.4),(24.3,12.55,19.2),(31.15,19.28,23.8),(35.75,23.92,25.82),(38.4,25.98,29.45)):S('olay-radyo',t,1.5,bas=a,son=b,**R)
S('olay-radyo',45.05,2.5,bas=34.72,son=36.98,**R);S('olay-radyo',47.35,2.5,bas=37.02,son=38.6,**R)
S('tel-karanlik-1',50.15,1);S('tel-karanlik-2',51.95,-2);S('tel-karanlik-3',54.0,0,son=.95);S('tel-karanlik-3',55.05,0,bas=1.02)
S('tel-saatler-1',63.2,4);S('tel-makas-1',71.55,1);S('tel-makas-3',87.8,1,yanki=.12);koy('v:bahce-sakli-1',97.0,2.5,pan=.12,yanki=.25,hedef=soz)
S('tel-foto-1',109.35,-1,yanki=.3)
for i,s in enumerate(SOZ):S('olay-say',SAY+s,1.5,bas=max(0,s-.02),son=s+.78,yanki=.35)
S('olay-yedi',YEDI+.02,9,r=.97,yanki=.3)
S('tel-santral-4',133.95,-1,son=1.16);S('tel-santral-4',136.05,3.5,bas=1.24)
# ── Ortam ──────────────────────────────────────────────────────────────────
def yatak(ad,a,b,db,**k):
    L=len(oku(yol(ad)))/SR;t=a
    while t<b:u=min(L,b-t+.6);koy(ad,t,db,son=u,ac=.6,kap=.6,**k);t+=L-.6
yatak('line',1.2,11.9,-23,alcak=3000);yatak('uhultu',1.2,11.8,-17);yatak('uhultu',49.9,62,-16);yatak('uhultu',83.7,91.4,-13);yatak('uhultu',108.6,121.5,-15)
yatak('room',58.8,62,-20);yatak('radyo-ara',12.0,15.6,-13,yuksek=300);yatak('room',13,49.5,-29);yatak('uhultu',132.8,137.8,-15);yatak('line',132.8,137.7,-22,alcak=3000)
koy('pick',.75,2);koy('button',137.95,-2);koy('radyo-ara',48.75,-9,son=.75,kap=.3);koy('button',49.55,-4)
# ── Müzik ──────────────────────────────────────────────────────────────────
M=lambda ad,t,db,**k:koy(ad,t,db,hedef=muz,**k)
M('m:sarmasik',18.6,-11.5,bas=.2,son=31.3,ac=2.5,kap=1.2)                 # haberin altında oyunun kendi teması
M('e:m-acilis-1',30.6,-13,bas=0,son=12,ac=4,kap=2,alcak=260)
M('e:m-saat-1',63.0,-11,son=4.0,kap=.02);M('e:m-saat-1',67.0,-2.5,bas=4.0,son=20.6,kap=.5);M('e:m-saat-2',67.0,-4,bas=4.0,son=18.2,kap=.4)
yatak('uhultu',63,83.4,-17)
for i in range(12):V0=koy('kalp',71+i,-9+.5*i)
M('e:m-kovalama-1',91.5,-2.5,son=8.0,kap=.02);M('e:m-kovalama-1',99.5,-.5,bas=16.0,son=24,kap=.02)
M('m:sarmasik',124.6,-7.5,bas=22.0,son=31.6,ac=.8,kap=2.6)
# ── Vuruşlar ───────────────────────────────────────────────────────────────
V=lambda ad,t,db=0,**k:koy(ad,t,db,**k)
for t,d in ((5.6,-9),(8.5,-7),(9.8,-5),(11.0,-3)):V('monitor',t,d)
V('e:e-dusus-1',11.0,-7);V('vurus-1',11.0,-4,yanki=.3);V('cokus',11.88,-3,yanki=.3)
def cekis(t,db,uz=1.55):V('e:e-cekilis-1',t-1.53,db)                    # tam t anında susar
def yuksel(t,uz,db):V('e:e-braam-1',t-uz,db,r=2.9/uz if uz>2.9 else 1,ters=True,son=min(2.95,uz),kap=.01,ac=.4)
V('e:e-flas-2',30.6,5,yanki=.4);V('e:e-ciglik-1',30.62,-22,yanki=.4)
V('servis-vurus',37.13,-8,yanki=.4)
V('sessizlik',40.6,-3);V('kalp',42.0,-3);V('kalp',42.9,-1);V('kalp',43.7,1);V('e:e-dusus-1',46.9,-11)
V('salter',58.25,3,yanki=.5);V('e:e-sebeke-2',58.12,0,yanki=.4);V('e:e-dusus-1',58.27,-8);V('role',58.8,0,yanki=.4);V('role',59.35,-4,pan=.3,yanki=.5)
V('e:e-ciglik-1',59.9,-14,yanki=.5);V('e:e-braam-1',59.9,-9,yanki=.3);V('cam-tik',60.9,0,yanki=.4);cekis(62.1,-3)
for i in range(4):V('saat-tik',63+i,-3,yanki=.4)
for t in (67.05,67.55,68.05,68.55):V('servis-kol',t,-9,son=.3);V('e:e-flas-2',t,-14,son=.25)
V('servis-vurus',71.0,-4,yanki=.4);V('e:e-dusus-1',71.0,-11);V('snip',72.5,4,yanki=.3);V('page',78.0,2);V('e:e-ciglik-1',78.0,-21,yanki=.3);V('e:e-dusus-1',79.5,-9)
V('su-bosalma',75.5,-10,son=2.3,kap=.4);V('step',80.5,-4);V('latch',82.5,3,yanki=.4);cekis(83.6,-4)
# Kart: dışarıda anahtar, sonra kapı
V('bahce-kilit',84.05,0,alcak=1800,yanki=.6);V('kapi-ahsap',85.9,1,alcak=2600,yanki=.7);V('bahce-adim-1',86.9,-3,alcak=1500,yanki=.7);V('bahce-adim-3',87.5,-1,alcak=1900,yanki=.7)
yuksel(91.5,2.9,-13);V('e:e-braam-1',91.5,-2,yanki=.25);V('e:e-ciglik-1',91.5,-13,yanki=.3);V('bahce-nefes',91.7,2,son=1.5)
V('yara-nefes-1',93.4,-5);V('yara-nefes-3',94.9,-5);V('kalp',96.6,0);V('kalp',97.5,0);V('kalp',98.4,1);V('bahce-kanca',98.45,-2,pan=-.35,yanki=.3)
for t,d in ((99.5,-5),(100.5,-5),(101.5,-5),(102.5,-5),(103.5,-4),(104.5,-3)):V('e:e-dusus-1',t,d-4,son=.9,kap=.4)
V('cokus',99.5,-4);V('role',100.5,2);V('e:e-ciglik-1',100.85,-15);V('ruh-nefes-2',101.5,1);V('ruh-toplan',102.5,-2)
yuksel(105.8,1.3,-10);V('e:e-braam-1',105.86,-3);V('e:e-ciglik-1',105.86,-12);V('cokus',107.45,0,yanki=.7)
# Sayım: söz, sonra flaş
for i,s in enumerate(SOZ):
    t=round((SAY+s+.36)*30)/30;V('e:e-flas-2',t-.03,8+.5*i,yanki=.4);V('servis-vurus',t,-9+i,son=.5,kap=.3,yanki=.3);V('e:e-dusus-1',t,-11+1.4*i,son=1.1,kap=.7);V('kaset-parazit',t+.05,-22,son=.5,kap=.4)
    if i>2:V('kalp',t+.3,-4+i)
V('fener-ac',YEDI-.02,6);V('ruh-nefes-3',YEDI+.05,3);cekis(122.4,-2)
V('e:m-isim-2',122.7,1,son=6,kap=2);V('e:e-braam-1',122.7,-1.5,yanki=.35);V('e:e-dusus-1',122.7,-4);V('sarmasik-cekil',123.6,-9,kap=2);V('sarmasik-kipir',125.3,-13);V('sarmasik-kipir',127.0,-15,r=.9)
V('monitor',133.25,-2);V('monitor',135.35,0,son=.62,kap=.25);V('vurus-2',135.3,-10,son=.75,kap=.3);V('kaset-parazit',137.35,-7,son=.6,kap=.02)
# ── Miks ───────────────────────────────────────────────────────────────────
rg=np.random.default_rng(57);L=int(2.6*SR);tt=np.arange(L)/SR
ir=rg.standard_normal((L,2)).astype(np.float32)*np.exp(-tt*2.7)[:,None].astype(np.float32);ir=suz(suz(ir,'low',3600),'high',130);ir/=np.sqrt((ir**2).sum(0)).mean()
wet=np.stack([fftconvolve(oda[:,c],ir[:,c])[:len(oda)] for c in (0,1)],1).astype(np.float32)*.55
# Söz gelince müzik geri çekilir.
q=480;e=np.abs(soz[:len(soz)//q*q]).max(1).reshape(-1,q);e=np.sqrt((e**2).mean(1));e=np.clip(np.convolve(e,np.ones(5)/5,'same')/.05,0,1)
e=np.convolve(e,np.hanning(24)/np.hanning(24).sum(),'same');e=np.interp(np.arange(len(soz)),np.arange(len(e))*q+q/2,e)
muz*=(1-.52*e)[:,None].astype(np.float32);kuru*=(1-.22*e)[:,None].astype(np.float32)
if os.environ.get('OLC'):
    # Her sözün konuşma bandında (300-3400 Hz) altındaki her şeye oranı; 6 dB altı zor anlaşılır.
    f=lambda z:suz(suz(z[:N].mean(1,keepdims=True),'high',300),'low',3400)[:,0]
    A,B=f(soz*1.15),f(kuru+wet+muz)
    for a,b,m in ALT:
        i,j=int(a*SR),int(b*SR);u=A[i:j];on=np.convolve(u**2,np.ones(2400)/2400,'same')>.08*np.max(np.convolve(u**2,np.ones(2400)/2400,'same'));print(f'{a:6.1f} {10*np.log10((u[on]**2).mean()/((B[i:j][on]**2).mean()+1e-9)):5.1f} dB  {m[:46]!r}')
x=(kuru+wet+muz+soz*1.15)[:N]
def sus(a,b,k=0,r=.012):   # kurgu boşluğu: a..b arası ölü sessizlik
    i,j,q=int(a*SR),int(b*SR),int(r*SR);g=np.ones(N,np.float32);g[i:j]=k;g[i-q:i]=np.linspace(1,k,q);g[j:j+q]=np.linspace(k,1,q);x[:]=x*g[:,None]
sus(62.12,62.95);sus(120.75,YEDI-.06,.12,.3);sus(122.42,122.68)
x=suz(x,'high',28);x=np.tanh(x*1.25)/1.25
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','acompressor=threshold=-17dB:ratio=1.7:attack=14:release=220:makeup=3.2dB,alimiter=limit=0.84:level=false:attack=3:release=80','-c:a','pcm_s24le',f'{TMP}/ses.wav'],input=x.astype(np.float32).tobytes(),check=True)
y=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'{TMP}/ses.wav','-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2)
print('tepe',round(float(abs(y).max()),3));print('dB/sn',' '.join(f'{i}:{20*np.log10(np.sqrt((y[i*SR:(i+1)*SR]**2).mean())+1e-6):.0f}' for i in range(int(SON))))
