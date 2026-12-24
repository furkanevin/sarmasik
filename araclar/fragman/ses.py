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
KISIK={'26-':-6,'35-':2,'36-':3}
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
S('tel-santral-1',.8,-3);S('tel-santral-2',3.6,-3);S('tel-santral-3',5.72,-2)
R=dict(ac=.02,kap=.12)
for t,a,b in ((9.75,7.1,12.4),(15.05,23.92,25.82),(17.2,25.98,29.45)):S('olay-radyo',t,1.5,bas=a,son=b,**R)
S('olay-radyo',21.4,2.5,bas=34.72,son=38.6,**R)
S('olay-mesaj',26.35,1,son=3.35,yanki=.12)
S('tel-karanlik-1',31.75,5);S('tel-karanlik-3',33.4,0,bas=1.02)
S('tel-makas-3',44.2,1,yanki=.12)
koy('v:bahce-gordu-9',49.55,6.5,yanki=.3,hedef=soz);koy('v:bahce-sakli-1',52.75,2.5,pan=.12,yanki=.25,hedef=soz)
koy('v:bahce-sardim-1',63.0,2,son=1.9,kap=.1,pan=-.1,yanki=.3,hedef=soz);koy('v:bahce-sardim-1',66.5,3,bas=2.2,pan=-.1,yanki=.3,hedef=soz)
for i,s in enumerate(SOZ):S('olay-say',SAY+s,1.5,bas=max(0,s-.02),son=s+.78,yanki=.35)
S('olay-yedi',YEDI+.02,14,r=.97,yanki=.3)
S('tel-santral-4',92.3,-1,son=1.16);S('tel-santral-4',94.3,3.5,bas=1.24)
# ── Ortam ──────────────────────────────────────────────────────────────────
def yatak(ad,a,b,db,**k):
    L=len(oku(yol(ad)))/SR;t=a
    while t<b:u=min(L,b-t+.6);koy(ad,t,db,son=u,ac=.6,kap=.6,**k);t+=L-.6
yatak('line',.4,8.7,-23,alcak=3000);yatak('uhultu',.4,8.6,-17);yatak('room',9.2,31,-29);yatak('uhultu',25.6,38.6,-16);yatak('room',35.8,38.6,-20)
yatak('radyo-ara',9.0,10.9,-21,yuksek=300);yatak('uhultu',43.6,49.2,-13);yatak('room',60.2,70.2,-24);yatak('uhultu',59.8,70.2,-14,alcak=900);yatak('uhultu',SAY-.2,YEDI-.1,-15)
yatak('uhultu',91.4,96,-15);yatak('line',91.4,95.9,-22,alcak=3000)
koy('pick',.3,2);koy('button',96.15,-2);koy('radyo-ara',25.2,-17,son=.6,kap=.3);koy('button',25.75,-4)
# ── Müzik ──────────────────────────────────────────────────────────────────
M=lambda ad,t,db,**k:koy(ad,t,db,hedef=muz,**k)
M('m:sarmasik',11.2,-11.5,bas=.2,son=15.6,ac=2.2,kap=1.4)                 # haberin altında oyunun kendi teması
M('e:m-acilis-1',26.0,-13,bas=0,son=12,ac=3,kap=2,alcak=260)
M('e:m-saat-1',39.5,4,bas=16.0,son=20.02,kap=.05);M('e:m-saat-2',39.5,3,bas=14.0,son=18.02,kap=.05)
M('e:m-kovalama-1',49.4,-1.5,bas=14.0,son=24,kap=.02)
M('e:m-acilis-1',61.4,-14,bas=6,son=16,ac=3,kap=1.2,alcak=420)
M('m:sarmasik',85.9,-4.5,bas=22.0,son=29.4,ac=.8,kap=2.6)
# ── Vuruşlar ───────────────────────────────────────────────────────────────
V=lambda ad,t,db=0,**k:koy(ad,t,db,**k)
for t,d in ((3.4,-9),(6.1,-10),(7.15,-10),(8.4,-8)):V('monitor',t,d)
V('e:e-dusus-1',8.4,-9,son=.9,kap=.6);V('vurus-1',8.4,-4,yanki=.3);V('cokus',8.7,-6,yanki=.3)
def cekis(t,db,uz=1.55):V('e:e-cekilis-1',t-1.53,db)                    # tam t anında susar
def yuksel(t,uz,db):V('e:e-braam-1',t-uz,db,r=2.9/uz if uz>2.9 else 1,ters=True,son=min(2.95,uz),kap=.01,ac=.4)
V('e:e-flas-2',12.1,5,yanki=.4);V('e:e-ciglik-1',12.12,-22,yanki=.4)
V('sessizlik',18.2,-3);V('kalp',18.9,-3);V('kalp',19.8,-1);V('e:e-dusus-1',23.0,-11)
V('e:e-dusus-1',29.73,-13,son=1.2,kap=.8)
V('salter',35.5,3,yanki=.5);V('e:e-sebeke-2',35.38,-5,alcak=5000,yanki=.4);V('e:e-dusus-1',35.52,-9,son=1.6,kap=1);V('role',35.77,0,yanki=.4);V('role',36.3,-4,pan=.3,yanki=.5)
V('e:e-ciglik-1',36.5,-21,alcak=4500,yanki=.5);V('e:e-braam-1',36.5,-9,yanki=.3);V('cam-tik',37.3,0,yanki=.4);cekis(38.9,-7)
for i in range(4):V('servis-vurus',39.5+i,-10+i,son=.6,kap=.3,yanki=.35)
V('kaset-parazit',40.5,-12,son=.8,kap=.2);V('e:e-dusus-1',42.5,-9,son=1.0,kap=.3);cekis(43.5,-5)
V('fener-ac',47.78,3);V('e:e-braam-1',47.78,-9,yanki=.3);V('e:e-ciglik-1',47.78,-17,yanki=.3);yuksel(49.4,1.4,-11)
V('e:e-braam-1',49.4,-8,yanki=.25);V('yara-nefes-1',50.0,-5);V('yara-nefes-3',51.3,-5);V('kalp',53.3,0);V('kalp',54.2,1);V('kalp',55.0,2)
V('e:e-dusus-1',55.9,-6,son=.9,kap=.4);V('e:e-dusus-1',56.9,-6,son=.9,kap=.4);V('bahce-nefes',57.4,2,son=1.4)
V('e:e-braam-1',58.9,-3);V('e:e-ciglik-1',58.9,-13,son=.5,kap=.1);V('cokus',58.92,-1,yanki=.7)
# Tutsak: karanlıkta nabız, sonra makas
for i in range(6):V('kalp',59.95+.95*i,-1-1.4*i,alcak=700)
V('yara-nefes-3',61.0,-10,alcak=1800);V('yara-nefes-1',63.0,-9,alcak=2600)
yuksel(70.7,1.3,-10)
for t,d in ((70.7,-5),(71.4,-5),(72.1,-4),(72.8,-3)):V('e:e-dusus-1',t,d-4,son=.8,kap=.4)
V('role',70.7,2);V('cokus',70.72,-6);V('ruh-toplan',71.4,-2);V('kaset-parazit',72.75,-12,son=1.6,kap=.2);V('e:e-braam-1',72.8,-9,yanki=.3);V('kalp',73.1,1);V('kalp',73.75,2);cekis(74.4,-9)
# Sayım: söz, sonra flaş
for i,s in enumerate(SOZ):
    t=round((SAY+s+.36)*30)/30;V('e:e-flas-2',t-.03,4+.5*i,alcak=5500,yanki=.4);V('servis-vurus',t,-9+i,son=.5,kap=.3,yanki=.3);V('e:e-dusus-1',t,-11+1.4*i,son=1.1,kap=.7);V('kaset-parazit',t+.05,-22,son=.5,kap=.4)
    if i>2:V('kalp',t+.3,-4+i)
V('fener-ac',YEDI-.02,3);V('ruh-nefes-3',YEDI+.05,-5);cekis(ISIM-.3,-2)
V('e:m-isim-2',ISIM,1,son=6,kap=2);V('e:e-braam-1',ISIM,-5,yanki=.35);V('e:e-dusus-1',ISIM,-8);V('sarmasik-cekil',ISIM+.9,-9,kap=2);V('sarmasik-kipir',ISIM+2.6,-13);V('sarmasik-kipir',ISIM+4.3,-15,r=.9)
V('monitor',91.85,-2);V('monitor',93.95,0,son=.62,kap=.25);V('vurus-2',93.9,-10,son=.75,kap=.3);V('kaset-parazit',95.55,-13,son=.6,kap=.02)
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
sus(38.92,39.45);sus(43.52,43.8,.1);sus(59.75,59.9,.3,.2);sus(74.42,SAY-.02);sus(SAY+6.95,YEDI-.06,.12,.3);sus(ISIM-.28,ISIM-.02)
x=suz(x,'high',28);x=np.tanh(x*1.25)/1.25
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','highshelf=f=6500:g=-2.5,acompressor=threshold=-17dB:ratio=1.7:attack=14:release=220:makeup=3.2dB,alimiter=limit=0.74:level=false:attack=3:release=80','-c:a','pcm_s24le',f'{TMP}/ses.wav'],input=x.astype(np.float32).tobytes(),check=True)
y=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'{TMP}/ses.wav','-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2)
print('tepe',round(float(abs(y).max()),3));print('dB/sn',' '.join(f'{i}:{20*np.log10(np.sqrt((y[i*SR:(i+1)*SR]**2).mean())+1e-6):.0f}' for i in range(int(SON))))
