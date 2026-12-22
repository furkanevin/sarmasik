# public/459106.jpg -> public/portre-zemin.jpg (sol: kadınsız zemin, sağ: figür maskesi)
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
im=Image.open('public/459106.jpg').convert('RGB');A=np.asarray(im).astype(float);H,W=A.shape[:2]
P=[(212,190),(209,203),(200,209),(190,215),(180,222),(172,230),(168,238),(163,240),(156,244),(151,249),(153,257),(156,262),(147,267),(143.5,272),(144.5,278),(138,289),(135.5,300),(135.5,312),(137.5,322),(140,333),(146,342),(150,343),(140,343),(125,343.5),(110,346.5),(97,351.5),(85,359.5),(72,370),(62,379),(50,389),(38,400),(30,408),(26,419),(20,437),(11,454),(8,454),(8,614),(322,614),(318,590),(312,560),(306,530),(300,500),(294,471),(290,465),(284,458),(279,446),(276,434),(275,424),(278,417),(283,410),(288,403),(291,398.5),(300,394.5),(310,390),(318,385),(326,379.5),(329,375),(331,370.5),(342,365.5),(345,362),(344.5,372),(348.5,380.5),(353,386.5),(360,393.5),(362,389.5),(368,388),(376,391.5),(382,385),(371,382.5),(366,377),(360.5,362),(356.5,350),(355.5,343),(353.5,333),(348.5,326.5),(342,321.5),(337,319),(344,313.5),(351.5,307),(347.5,299.5),(340.5,289.5),(332.5,280.5),(322.5,270.5),(317.5,268),(318,261.5),(312,259.5),(308,253.5),(305,249.5),(300,239.5),(292,232.5),(280,228.5),(268,225.5),(263,221),(262,210),(262,190)]
Q=[(236,94),(224,97),(213,102.5),(204,109),(198,115),(190,115),(182,117),(177,122),(173.5,128),(174,137),(175,146),(180,155),(185,163.5),(191,173),(199,181),(206,185.5),(209,190),(215,190),(217,187),(214,196),(211,204),(263,204),(262,196),(267,188.5),(272,183),(275,184),(277.5,183),(277.5,172),(283,166),(288,157),(291.5,148),(293.5,136),(292,126),(289.5,118),(285,110.5),(278,106),(271,103),(264,98.5),(256,95.5),(246,93.5)]
def poly(pts,sig,k=6):
    m=Image.new('L',(W*k,H*k));ImageDraw.Draw(m).polygon([(x*k+k/2,y*k+k/2) for x,y in pts],fill=255)
    a=np.asarray(m.resize((W,H),Image.BOX)).astype(float)/255
    return nd.gaussian_filter(a,sig) if sig else a
body=poly(P,.6);hair=poly(Q,.9)
Y,X=np.mgrid[:H,:W].astype(float)
def s(t): return t*t*(3-2*t)
def blob(cx,cy,rx,ry,a,b): return 1-np.clip((np.hypot((X-cx)/rx,(Y-cy)/ry)-a)/(b-a),0,1)
head=s(blob(239,146,60,60,1,1.28));veil=s(blob(196,184,26,24,.75,1.3))*(Y<215);veil2=s(blob(284,180,16,26,.7,1.4))
wide=np.maximum.reduce([head,veil,veil2*.9])
hole=nd.binary_dilation(np.maximum(body,wide)>.015,iterations=3)
ch=poly([(284,412),(288,403.5),(292,397),(305,391.5),(320,384),(335,378.5),(350,379),(362,382),(376,388),(384,396),(390,400),(480,460),(480,640),(330,640),(322,612),(292,466),(284,458),(277,440),(276,424)],0)
rng=np.random.default_rng(3)
# Duvar: iki yandaki bilinen şerit arasında; pervaz çizgileri 1,6 px eğimle birleşir.
L=np.zeros((H,3));R=np.zeros((H,3));xl=np.zeros(H);xr=np.zeros(H)
for y in range(H):
    c=np.where(hole[y])[0]
    if not len(c): xl[y]=xr[y]=W/2;L[y]=R[y]=A[y,W//2];continue
    a,b=c[0],c[-1];xl[y],xr[y]=a,b
    L[y]=A[y,max(12,a-9):max(13,a)].mean(0);R[y]=A[y,b+1:min(455,b+10)].mean(0)
def at(V,y):
    y=np.clip(y,0,H-1);i=np.floor(y).astype(int);f=(y-i)[...,None];return V[i]*(1-f)+V[np.minimum(i+1,H-1)]*f
xa=nd.gaussian_filter1d(xl,5);xb=nd.gaussian_filter1d(xr,5)
t=np.clip((X-xa[:,None])/np.maximum(1,(xb-xa)[:,None]),0,1)
wall=at(L,Y-1.6*t)*(1-t)[...,None]+at(R,Y+1.6*(1-t))*t[...,None]
# Kanepe 328'in altında; aşağı indikçe kararır.
top=327.5+np.clip((X-60)/300,0,1)*.8
corner=(X<70)&(np.hypot(X-69,Y-341)>13.5)&(Y<341)
nl=A[333:341,75:130].reshape(-1,3).mean(0);nr=A[345:375,372:440].reshape(-1,3).mean(0)
u=np.clip((X-60)/330,0,1)[...,None];sofa=nl*(1-u)+nr*u
folds=nd.gaussian_filter(rng.normal(size=(H,W)),(26,7));folds/=folds.std()
tuft=np.zeros((H,W))
for cx,cy in [(110,360),(170,360),(232,360),(295,360),(358,360),(140,398),(201,398),(262,398)]:
    r=np.hypot(X-cx,(Y-cy)*1.15);an=np.arctan2(Y-cy,X-cx)
    tuft+=-.35*np.exp(-(r/3)**2)+.16*np.cos(an*7+cx)*np.exp(-((r-11)/9)**2)
sofa=sofa*(1+.09*folds+tuft)[...,None]*(1-.72*s(np.clip((Y-385)/70,0,1)))[...,None]
sofa=sofa*(1+.35*np.exp(-((Y-top-1.2)/1.3)**2))[...,None]
seat=np.exp(-((Y-432-(X-60)*.012)/3.2)**2)*np.clip((Y-425)/5,0,1);sofa+=np.array([9,13,20])*seat[...,None]
fl=np.clip((Y-520)/40,0,1)[...,None];sofa=sofa*(1-fl)+np.array([13.,11.,10.])*(1+.12*folds)[...,None]*fl
isofa=(np.clip(Y-top+.5,0,1)*np.clip(X-55.5,0,1)*(~corner))[...,None]
left=np.repeat(A[372:392].mean(0)[None],H,0)*(1-.45*np.clip((Y-400)/180,0,1))[...,None]
base=np.where((Y<329)[...,None],wall,np.where((X<56)[...,None],left,wall))
g=np.repeat(nd.gaussian_filter(rng.normal(size=(H,W)),.7)[...,None],3,2)
fill=base*(1-isofa)+sofa*isofa+g*2.2
B=np.where(hole[...,None],fill,A)
# Koltuk kolu ve şal: kadının dokunduğu küçük kısımlar komşu boyayla kapanır.
need=hole&(ch>.5);src=(~hole)&(ch>.5)
ii=nd.distance_transform_edt(~src,return_distances=False,return_indices=True)
D=B.copy();D[need]=A[ii[0][need],ii[1][need]];z=D.copy()
for _ in range(500): z=np.where(need[...,None],(np.roll(z,1,0)+np.roll(z,-1,0)+np.roll(z,1,1)+np.roll(z,-1,1))/4,D)
B=np.where(need[...,None],D*.45+z*.55+g*3,B)
f=np.minimum(1,nd.gaussian_filter(hole.astype(float),1.2)*1.6)[...,None]
B=np.where(hole[...,None],B*f+A*(1-f),A)
rim=(X<11)|(X>457)|(Y<11)|(Y>610);B=np.clip(np.where(rim[...,None],A,B),0,255)
# Saç, kurdele ve boyun sıkı kenarla; tül yalnız duvardan farkı kadar taşınır. Geniş
# yumuşak hale, büyüyünce arkadaki pervazı silen bir bulut gibi duruyordu.
diff=np.clip((nd.gaussian_filter(np.abs(A-B).max(2),.5)-7)/26,0,1)
tul=diff*(wide>.05)*(Y<214)*s(blob(239,150,62,60,1,1.2))
alpha=np.maximum.reduce([body,hair,tul*.85]);alpha[rim]=0
M=np.repeat((np.clip(alpha,0,1)*255)[...,None],3,2)
Image.fromarray(np.concatenate([B,M],1).astype(np.uint8)).save('public/portre-zemin.jpg',quality=94,subsampling=0)
