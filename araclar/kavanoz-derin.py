# Kavanoz fotoğraflarından kabartma: her fotoğraf için içeriğin öne çıkıklığı (0 = eksendeki düzlem, 255 = en önde).
# Cismin kendisi maske ile sıvıdan ayrılır, şişirilir; kıvrım ve gözenek ışıktan okunur. kavanoz.js bunu ışın yürüterek kullanır.
# python -X utf8 araclar/kavanoz-derin.py [önizleme.png]
import sys,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
W,H=300,400
AD=['1','2','3','4','5','6','7a','7b']
def oku(ad):return np.asarray(Image.open(f'public/kavanoz-{ad}.jpg').convert('RGB').resize((W*2,H*2),Image.LANCZOS),float)/255
def poli(*ps):
    m=Image.new('L',(W*2,H*2));d=ImageDraw.Draw(m)
    for p in ps:d.polygon([tuple(q) for q in p],fill=255)
    return np.asarray(m)>0
def zemin(a,dis):
    # Cismin dışındaki pikseller yayılarak içini doldurur: sıvının o noktadaki kendi rengi.
    w=(~dis).astype(float);o=np.zeros_like(a)
    for c in range(3):o[...,c]=nd.gaussian_filter(a[...,c]*w,38)/np.maximum(1e-4,nd.gaussian_filter(w,38))
    return o
def fark(a,b):
    d=a-b;l=d@[.3,.59,.11];k=d-l[...,None];return np.sqrt(l**2*.8+(k**2).sum(-1)*2.4)
def yumusak(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def maske(a,kaba,esik=.1):
    f=nd.gaussian_filter(fark(a,zemin(a,kaba)),1.2);m=(f>esik)&kaba
    m=nd.binary_closing(m,iterations=5);m=nd.binary_fill_holes(m);m=nd.binary_opening(m,iterations=3)
    e,n=nd.label(m)
    if n:s=nd.sum(m,e,range(1,n+1));m=np.isin(e,[i+1 for i in range(n) if s[i]>900])
    return m
def ince(a,kaba,esik=.05,geri=9):
    # Kök, tel: çevresinden parlak ince çizgi
    l=a@[.4,.5,.1];t=l-nd.gaussian_filter(l,geri);return yumusak(nd.gaussian_filter(t,.8),esik*.4,esik*1.6)*kaba
def sisir(m,r):d=nd.distance_transform_edt(m);t=np.clip(d/r,0,1);return np.sqrt(np.clip(1-(1-t)**2,0,1))
def kabart(a,m,s=14,k=1.):
    # Büyük ölçekli ışığı atıp kıvrımı bırak
    l=a@[.3,.6,.1];w=m.astype(float);o=nd.gaussian_filter(l*w,s)/np.maximum(1e-3,nd.gaussian_filter(w,s));return np.clip((nd.gaussian_filter(l,1.4)-o)*k,-.3,.3)*m
yy,xx=np.mgrid[0:H*2,0:W*2].astype(float)
# Tortunun başladığı satır; altını kavanoz.js kendi kurar.
DIP={'1':688,'2':722,'3':736,'4':668,'5':612,'6':736,'7a':742,'7b':700}
def yap(ad):
    a=oku(ad);z=np.zeros((H*2,W*2))
    if ad=='1':
        k=poli([(95,205),(150,200),(250,205),(340,250),(470,280),(555,320),(552,370),(515,430),(530,480),(505,560),(400,590),(300,585),(180,560),(110,505),(45,430),(55,360),(100,335),(95,290)])
        m=maske(a,k,.085)|poli([(135,235),(280,225),(420,265),(500,320),(490,400),(330,410),(180,360),(110,310)],[(70,360),(150,390),(300,440),(500,440),(515,500),(440,565),(320,570),(170,530),(80,430)])
        # Diş kavsi: orta dişler en önde, azılar geride
        kav=np.clip(1-((xx-300)/300)**2,0,1);ag=poli([(150,352),(185,364),(222,374),(270,398),(330,413),(380,420),(425,430),(480,432),(470,447),(435,456),(405,458),(372,455),(340,452),(300,441),(262,431),(225,420),(190,405),(160,388),(140,362)])
        m=nd.binary_closing(m,iterations=12)&~ag;z=m*(.16+.62*kav*sisir(m,34))+kabart(a,m,16,.9)*.8
    elif ad=='2':
        k=poli([(195,65),(400,65),(405,165),(340,185),(350,240),(405,300),(405,335),(345,320),(335,480),(325,720),(300,720),(275,480),(268,320),(215,340),(205,310),(260,230),(270,185),(200,175)])
        m=maske(a,k,.09)|poli([(275,200),(335,200),(330,420),(318,600),(312,705),(306,705),(296,600),(280,420)]);z=m*(.12+.5*sisir(m,30))+kabart(a,m,9,1.6)*.8
        m2=poli([(205,75),(395,72),(395,155),(205,165)])&m;z=np.where(m2,np.maximum(z,.55+kabart(a,m,12,1.)*.6),z)
    elif ad=='3':
        k=poli([(245,90),(345,90),(362,300),(368,400),(378,515),(300,540),(225,515),(238,420),(240,250)]);m=maske(a,k,.09)|poli([(262,110),(335,110),(345,400),(362,500),(240,500),(245,400)])
        z=m*(.1+.72*sisir(m,54))+kabart(a,m,10,1.)*.5;z=np.maximum(z,ince(a,poli([(140,520),(460,520),(460,790),(140,790)]))*.42)
    elif ad=='4':
        k=poli([(180,195),(330,190),(420,280),(430,400),(400,560),(330,600),(230,540),(160,400),(160,260)]);m=maske(a,k,.1)|poli([(200,215),(320,210),(400,300),(405,480),(330,570),(240,520),(175,390),(172,270)])
        l=nd.gaussian_filter(a@[.4,.5,.1],2.5);z=m*(.12+.42*sisir(m,60)+np.clip((l-.45)*.75,-.3,.34));z=np.maximum(z,ince(a,poli([(360,160),(600,160),(600,690),(200,690),(200,560),(330,590),(410,430)]))*.4)
    elif ad=='5':
        # Yalnız sıvıda asılı tırnaklar; dişler tortunun üstünde yatar.
        l=nd.gaussian_filter(a@[.4,.5,.1],1.5)
        k=poli([(60,300),(560,300),(560,570),(60,570)]);n=yumusak(l-nd.gaussian_filter(l,20),.09,.17)*k;z=np.maximum(z,nd.gaussian_filter(n,1.5)*.5)
    elif ad=='6':
        r=np.hypot(xx-298,yy-343);e=np.sqrt(np.clip(1-(r/124)**2,0,1));z=e*.86;z=np.where(r<56,z+.05*(1-(r/56)**2),z)
        z=np.maximum(z,poli([(262,455),(335,455),(345,530),(300,560),(268,530)])*.34);z=np.maximum(z,ince(a,poli([(100,420),(560,420),(560,790),(60,790),(60,600)]),.06)*.45)
        z+=kabart(a,z>.05,10,.8)*.3
    elif ad=='7a':
        m=poli([(211,428),(222,412),(250,398),(300,374),(340,356),(362,353),(377,363),(384,385),(380,402),(362,416),(320,440),(285,462),(262,469),(238,463),(220,450)])
        kan=yumusak(.34-nd.gaussian_filter(a[...,1],2),.0,.22)*yumusak(xx,20,120)*yumusak(-xx,-585,-500)*yumusak(-yy,-600,-545);z=np.maximum(nd.gaussian_filter(kan,3)*.42,m*(.46+.3*sisir(m,40)))
    else:
        k=poli([(290,120),(350,130),(375,200),(385,400),(405,455),(380,480),(210,475),(205,445),(225,400),(228,200),(250,145)]);m=maske(a,k,.07)|poli([(280,140),(330,140),(360,200),(375,440),(222,445),(235,200)])
        z=m*(.12+.74*sisir(m,74))+kabart(a,m,12,1.2)*.5;z=np.maximum(z,ince(a,~k&(yy>110)&(yy<760),.07)*.62)
    z=z*(1-yumusak(yy,DIP[ad]-14,DIP[ad]))
    z=nd.gaussian_filter(np.clip(z,0,1),1.1);return np.asarray(Image.fromarray((z*255).astype('uint8')).resize((W,H),Image.BOX))
out=np.zeros((H*2,W*4),'uint8')
for i,ad in enumerate(AD):y,x=(i//4)*H,(i%4)*W;out[y:y+H,x:x+W]=yap(ad)
Image.fromarray(out).save('public/kavanoz-derin.jpg',quality=88,optimize=True)
if len(sys.argv)>1:Image.fromarray(out).save(sys.argv[1])
