# Mercekteki kan (public/kan.jpg): R kalınlık, G ve B yüzeyin eğimi. python -X utf8 araclar/kan/kan.py
# Sıçrama sağ üstten gelir: iri ıslak lekeler, yönünde uzayan damlalar, ince serpinti; iri olanlar ağırlığıyla süzülür.
import numpy as np
from PIL import Image
W,H=1280,720;rng=np.random.default_rng(1957);Y,X=np.mgrid[0:H,0:W].astype(np.float32);h=np.zeros((H,W),np.float32)
def noise(s,seed):
 r=np.random.default_rng(seed);g=r.random((H//s+3,W//s+3)).astype(np.float32);im=Image.fromarray(g).resize(((W//s+3)*s,(H//s+3)*s),Image.BICUBIC);return np.asarray(im)[:H,:W]
wob=(noise(46,1)-.5)*1.0+(noise(17,2)-.5)*.5+(noise(7,3)-.5)*.22
def damla(cx,cy,r,uz=1.,ac=0.,kab=.32,yuk=1.):
 global h
 R=int(r*uz*1.7+6);x0,x1=max(0,int(cx-R)),min(W,int(cx+R));y0,y1=max(0,int(cy-R)),min(H,int(cy+R))
 if x1<=x0 or y1<=y0:return
 x=X[y0:y1,x0:x1]-cx;y=Y[y0:y1,x0:x1]-cy;c,s=np.cos(ac),np.sin(ac);u=(x*c+y*s)/uz;v=-x*s+y*c
 # Kuyruk: gidiş yönünün tersine incelir
 v=v*(1+.55*np.clip(-u/r,0,1)*(uz>1.25));d=np.sqrt(u*u+v*v)/r+wob[y0:y1,x0:x1]*kab
 k=np.clip(1-d*d,0,1)**.55*yuk*min(1,.30+r/44);p=h[y0:y1,x0:x1];h[y0:y1,x0:x1]=np.maximum(p,k)+.16*np.minimum(p,k)
def aki(x,y,r,boy):
 w=0
 for t in np.linspace(0,1,int(boy/2.2)):
  w+=rng.normal(0,.22);w*=.93;x+=w;damla(x,y+boy*t,r*(.62-.30*t+.10*np.sin(t*17)),kab=.10,yuk=.55-.18*t)
 damla(x,y+boy,r*.80,1.25,np.pi/2,.10,1.05)
yon=np.radians(152)
# Ana leke: sağ üst köşe; ikinci küme sol alt kenar
for mx,my,n,yay,bb in ((1175,70,26,150,46),(1010,18,12,95,30),(1262,330,12,80,30),(70,655,16,115,34),(18,430,8,60,24)):
 for _ in range(n):
  a=rng.random()*2*np.pi;q=yay*rng.random()**.8;r=bb*(.25+.75*rng.random()**1.8);damla(mx+np.cos(a)*q*1.3,my+np.sin(a)*q,r,1+.5*rng.random(),yon+rng.normal(0,.5))
# Yönlü damlalar
for _ in range(150):
 t=rng.random()**.75;a=yon+rng.normal(0,.34);x=1210+np.cos(a)*t*1250;y=40+np.sin(a)*t*980+rng.normal(0,30);m=abs(x/W-.5)*2;m=max(m,abs(y/H-.5)*2)
 # Orta alan seyrek kalır: oyun görünür olmalı
 if rng.random()>.18+.82*m**2.2:continue
 damla(x,y,2.5+15*rng.random()**3.2,1.3+1.5*rng.random(),a,.22)
for _ in range(900):
 t=rng.random();a=yon+rng.normal(0,.5);x=1220+np.cos(a)*t*1300;y=30+np.sin(a)*t*980+rng.normal(0,60);m=max(abs(x/W-.5),abs(y/H-.5))*2
 if rng.random()>.10+.9*m**2:continue
 damla(x,y,.8+2.2*rng.random()**2,1+.8*rng.random(),a,.15,.8)
for x,y,r,b in ((1150,120,17,250),(1206,150,13,330),(1092,96,10,150),(1248,380,11,190),(1020,50,9,120),(58,470,9,130),(980,30,6,80)):aki(x,y,r,b)
# Eldivenle silinmiş iz: ince, taramalı
sm=np.clip(1-np.abs((Y-(610+.10*(X-900)))/46)**2.4,0,1)*np.clip((X-840)/120,0,1)*np.clip((1230-X)/90,0,1);st=np.asarray(Image.fromarray(rng.random((H,24)).astype(np.float32)).resize((W,H),Image.BICUBIC))
h=np.maximum(h,sm*np.clip(st*1.7-.62,0,1)*.17)
def yum(a,s):
 k=np.exp(-.5*(np.arange(-3*s,3*s+1)/s)**2);k/=k.sum();a=np.apply_along_axis(lambda m:np.convolve(m,k,'same'),0,a);return np.apply_along_axis(lambda m:np.convolve(m,k,'same'),1,a)
h=yum(np.clip(h,0,1.3),1);gy,gx=np.gradient(yum(h,2)*26)
im=np.stack([np.clip(h/1.3,0,1),np.clip(.5+gx*.18,0,1),np.clip(.5+gy*.18,0,1)],-1);Image.fromarray((im*255).astype(np.uint8)).save('public/kan.jpg',quality=93,subsampling=0);print('orta örtülme %.1f'%(100*(h[180:540,320:960]>.08).mean()),'toplam %.1f'%(100*(h>.08).mean()))
