"""python araclar/fragman/goruntu.py : kurguyu 1920x1080, 30 kare olarak tmp/fragman/goruntu.mp4 yapar.
Zaman çizgisi parçalara bölünür, altı süreç aynı anda çizer. --an 12.5 90 : yalnız o anların karesi."""
import sys,subprocess,os,io
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from kurgu import *
W,H=1920,1080;TMP=os.path.join(KOK,'tmp','fragman')
def kaynak(ad,t0,n):
    p=subprocess.Popen(['ffmpeg','-loglevel','error','-threads','2','-ss',f'{max(0,t0):.4f}','-i',f'{KARE}/{ad}.mp4','-frames:v',str(n),'-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE,bufsize=W*H*3)
    return p
def yazi(metin,boy,font,ara=0,renk=(243,238,222),golge=11):
    f=ImageFont.truetype('C:/Windows/Fonts/'+font,boy);rows=metin.split('\n')
    def w(s):return sum(f.getlength(c)+ara for c in s)-ara if ara else f.getlength(s)
    im=Image.new('L',(W,int(boy*1.42*len(rows))+60),0);d=ImageDraw.Draw(im)
    for i,s in enumerate(rows):
        x=(W-w(s))/2;y=30+i*boy*1.42
        if ara:
            for c in s:d.text((x,y),c,font=f,fill=255);x+=f.getlength(c)+ara
        else:d.text((x,y),s,font=f,fill=255)
    a=np.asarray(im,np.float32)/255;g=np.asarray(im.filter(ImageFilter.GaussianBlur(golge)),np.float32)/255
    return a,np.clip(g*2.6,0,.82),np.array(renk,np.float32)
def bas(k,y,Y,al):
    a,g,c=Y;h=a.shape[0];p=k[y:y+h].astype(np.float32);p*=(1-g*al)[...,None];p+=(c-p)*(a*al)[...,None];k[y:y+h]=np.clip(p,0,255).astype(np.uint8)
def egri(g):
    v=np.arange(256)/255;return np.clip(255*(1-(1-v)**g if g>1 else v*g),0,255).astype(np.uint8)
def smooth(x):x=min(1,max(0,x));return x*x*(3-2*x)
def parca(a,b):
    """a..b kare aralığını üretir."""
    acik={};bit=set();Y={}
    for n in range(a,b):
        t=n/FPS;k=np.zeros((H,W,3),np.uint8)
        for i,(t0,t1,ad,ic,hiz,o) in enumerate(KES):
            if not t0-1e-6<=t<t1-1e-6:continue
            j=int((t-t0)*FPS*hiz+1e-4)
            if i not in acik:acik[i]=[kaynak(ad,ic+j/FPS,int((t1-t0)*FPS*hiz)+4),j-1,None,egri(o.get('isik',1))]
            s=acik[i]
            while s[1]<j:
                r=s[0].stdout.read(W*H*3)
                if len(r)<W*H*3:break
                s[1]+=1;s[2]=r
            k=np.frombuffer(s[2],np.uint8).reshape(H,W,3)
            if o.get('isik',1)!=1:k=s[3][k]
            q,z=(t-t0)/(t1-t0),1.;dx=dy=0
            if 'kalk' in o:z=o['kalk'][0]+(o['kalk'][1]-o['kalk'][0])*q
            for v in o.get('vur',[]):
                u=t-v
                if 0<=u<.5:e=np.exp(-u*9);z+=.075*e;dx+=26*e*np.sin(u*71);dy+=20*e*np.cos(u*57)
            if z>1.001 or dx or dy:
                z=max(z,1+2*max(abs(dx)/W,abs(dy)/H));w,h=W/z,H/z;l=(W-w)/2+dx;u=(H-h)/2+dy
                k=np.asarray(Image.fromarray(k).transform((W,H),Image.EXTENT,(l,u,l+w,u+h),Image.BILINEAR))
            if o.get('bozuk') and t-t0<.12:
                rg=np.random.default_rng(n);k=k.copy()
                for _ in range(9):
                    y=int(rg.integers(0,H-60));h=int(rg.integers(8,60));k[y:y+h]=np.roll(k[y:y+h],int(rg.integers(-150,150)),1)
                k[...,0]=np.roll(k[...,0],9,1);k[...,2]=np.roll(k[...,2],-9,1)
            if 'bulan' in o and t-t0<o['bulan']:
                # Uyanış: göz ağır ağır netleşir.
                k=np.asarray(Image.fromarray(k).filter(ImageFilter.GaussianBlur(26*(1-smooth((t-t0)/o['bulan']))+.01)))
            m=1.
            if 'ac' in o:m*=smooth((t-t0)/o['ac'])
            if 'kap' in o:m*=smooth((t1-t)/o['kap'])
            if m<.999:k=(k*m).astype(np.uint8)
            if 'beyaz' in o:
                u=t-o['beyaz'];f=min(1,1.0*np.exp(-u*11)) if u>=0 else 0
                if f>.02:k=(k+(np.array([255,250,238])-k)*f).astype(np.uint8)
            if t1-t<1/FPS+1e-6 or n==b-1:s[0].kill()
        k=np.array(k)
        for y,L,boy,font,ara in ((926,ALT,40,'georgia.ttf',0),(470,KART,74,'times.ttf',3)):
            for (t0,t1,s) in L:
                if t0<=t<t1:
                    if s not in Y:Y[s]=yazi(s,boy,font,ara)
                    al=min(1,(t-t0)/.18,(t1-t)/.22) if L is ALT else min(smooth((t-t0)/.35),smooth((t1-t)/.3))
                    bas(k,y-(52 if '\n' in s else 0),Y[s],max(0,al))
        yield k
def ciz(p):
    i,a,b=p;f=f'{TMP}/_g{i}.mp4'
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','fast','-crf','16','-threads','2','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',f],stdin=subprocess.PIPE)
    for k in parca(a,b):ff.stdin.write(k.tobytes())
    ff.stdin.close();ff.wait();return f
if __name__=='__main__':
    if '--an' in sys.argv:
        L=[float(v) for v in sys.argv[sys.argv.index('--an')+1:]]
        F=[next(parca(int(t*FPS),int(t*FPS)+1)) for t in L]
        c=4;w,h=480,270;S=Image.new('RGB',(w*c,h*((len(F)+c-1)//c)))
        for i,f in enumerate(F):S.paste(Image.fromarray(f).resize((w,h)),(i%c*w,i//c*h))
        S.save(f'{KARE}/_an.jpg',quality=90);sys.exit()
    if os.name=='nt':
        import ctypes;ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(),0x4000)  # bilgisayar kullanılabilir kalsın
    N=round(SON*FPS)
    # Sınırlar kesme anlarına oturur, her sürece eşit iş düşer.
    C=sorted({round(k[0]*FPS) for k in KES});P=12;B=[0]+[min(C,key=lambda c:abs(c-N*i/P)) for i in range(1,P)]+[N]
    J=[(i,B[i],B[i+1]) for i in range(P) if B[i]<B[i+1]]
    sec={int(v) for v in sys.argv[1:]} if len(sys.argv)>1 else {j[0] for j in J}   # yalnız değişen parçalar: goruntu.py 6 7
    print('parçalar',{i:(round(a/FPS,1),round(b/FPS,1)) for i,a,b in J})
    with ProcessPoolExecutor(6) as p:list(p.map(ciz,[j for j in J if j[0] in sec]))
    F=[f'{TMP}/_g{i}.mp4' for i,_,_ in J]
    open(f'{TMP}/_g.txt','w').write(''.join(f"file '{os.path.basename(f)}'\n" for f in F))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',f'{TMP}/_g.txt','-c','copy',f'{TMP}/goruntu.mp4'],check=True);print('görüntü tamam',N,'kare')
