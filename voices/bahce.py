"""Bahçıvan'ın kurgulanan sesleri; kredi harcamaz. Proje kökünden: python voices/bahce.py [ad ...]
bahce-tahta-*: ağırlığını değiştirince esneyen döşeme. bahce-makas-*: makasın tezgâha bırakılması.
servis-vurus, adim-ust: üretilirken tavana vurup düzleşmiş tepeler yeniden örülür.
Girdiler fx/ içindedir, sonuç tmp/kurgu/ altına yazılır ve fx/ içine elle kopyalanır.
Onarılanların ham hâli git'tedir (HAM); betik kendi çıktısını yeniden işlemez."""
import os,subprocess,sys
import numpy as np
R=44100;HAM='4fca0a4'
def decode(data):
    return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i','-','-f','f32le','-ar',str(R),'-ac','1','-'],input=data,capture_output=True,check=True).stdout,'<f4').astype(float)
def load(n):return decode(open(f'fx/{n}.mp3','rb').read())
def raw(n):return decode(subprocess.run(['git','show',f'{HAM}:fx/{n}.mp3'],capture_output=True,check=True).stdout)
def save(n,x,peak=.73,rate='256k'):
    os.makedirs('tmp/kurgu',exist_ok=True);x=x*peak/np.abs(x).max()
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','1','-i','-','-b:a',rate,f'tmp/kurgu/{n}.mp3'],input=x.astype('<f4').tobytes(),check=True);print(n,round(len(x)/R,2),'sn')
def tilt(x,f):
    """Evresiz süzgeç: f(sıklık) kazancı verir."""
    n=len(x)+R//4;q=np.fft.rfftfreq(n,1/R);return np.fft.irfft(np.fft.rfft(x,n)*f(np.maximum(q,1)),n)[:len(x)]
low=lambda x,c,o=2:tilt(x,lambda q:1/np.sqrt(1+(q/c)**(2*o)))
high=lambda x,c,o=2:tilt(x,lambda q:1/np.sqrt(1+(c/q)**(2*o)))
def fade(x,a=.003,b=.03):
    x=x.copy();i,j=int(a*R),int(b*R);x[:i]*=np.sin(np.linspace(0,np.pi/2,i))**2;x[-j:]*=np.cos(np.linspace(0,np.pi/2,j))**2;return x
def play(x,speed):
    """Bandı elle yavaşlatmak: speed, parçanın başından sonuna hız düğümleri."""
    n=len(x);up=np.fft.irfft(np.fft.rfft(x),4*n)*4;v=np.interp(np.linspace(0,1,2000),np.linspace(0,1,len(speed)),speed);m=int(n/v.mean()*1.6);at=0;pos=np.empty(m)
    s=np.interp(np.arange(n),np.linspace(0,n,2000),v);t=np.cumsum(1/s);k=int(t[-1]);return np.interp(np.interp(np.arange(k),t,np.arange(n))*4,np.arange(4*n),up)
def mix(length,*layers):
    out=np.zeros(int(length*R))
    for at,db,x in layers:
        i=int(at*R);x=x[:max(0,len(out)-i)];out[i:i+len(x)]+=x/top(x)*10**(db/20)
    return out
def top(x,ms=30):
    """En gür 30 ms: katmanlar buna göre dengelenir."""
    n=int(R*ms/1000);c=np.cumsum(np.r_[0,x*x]);return np.sqrt((c[n:]-c[:-n]).max()/n) if len(x)>n else np.sqrt((x*x).sum()/n)
cut=lambda x,a,b:x[int(a*R):int(b*R)]
def room(x,seed,db=-17,t60=.22):
    """Çatı odasının kısa ahşap yankısı: katmanları aynı yere oturtur."""
    r=np.random.default_rng(seed);n=int(.3*R);t=np.arange(n)/R;h=low(high(r.normal(size=n)*10**(-3*t/t60)*(t>.006),180),1800);h/=np.sqrt((h*h).sum());m=len(x)+n
    return x+10**(db/20)*np.fft.irfft(np.fft.rfft(x,m)*np.fft.rfft(h,m),m)[:len(x)]

# Döşeme: önce botun ağırlığı iner, sonra tahta kısa ve pes esner. Esneme gerçek gıcırtı kayıtlarındandır;
# yavaşlatılır, 2 kHz'in üstü çekilir. Her çeşit başka kaydın başka yeridir, vuruş aralıkları da farklıdır.
BOARD={
 1:('ruh-tahta-2',(.115,.40),(.80,.72,.64),'bahce-adim-4',(.075,0)),
 2:('ruh-tahta-3',(.055,.40),(.90,.80,.70),'bahce-adim-1',(.060,0)),
 3:('ruh-tahta-1',(.235,.52),(.84,.76,.62),'bahce-adim-3',(.085,0)),
 4:('ruh-tahta-2',(.520,.86),(1.02,.90,.74),'bahce-adim-2',(.070,0)),
 5:('tablo-gerilme',(.045,.335),(.86,.74,.62),'bahce-adim-4',(.080,0)),
}
def board(i):
    name,span,speed,boot,(at,db)=BOARD[i];c=high(cut(load(name),*span),170);c=low(play(fade(c,.002,.05),speed),1900,2)
    n=len(c);c=c*np.interp(np.linspace(0,1,n),[0,.12,.45,.8,1],[.55,1,.85,.5,.25]);c=fade(c,.002,.07)
    b=load(boot)[:int(.30*R)];b=low(high(play(b,(.92,.92)),75),1500);b=fade(b,.010,.10)
    return fade(room(mix(.68,(0,-3.5,b),(at,db,c)),i),.001,.10)

# Makas: metal ucu ve sapı ahşaba ayrı ayrı değer. Kesme sesinin tizi yoktur, onunla karışmaz.
def shears(i):
    wood={1:cut(load('drawer'),.527,.64),2:cut(load('kol'),.112,.24),3:cut(load('tik-ahsap'),0,.12)}[i];wood=low(high(play(fade(wood,.001,.03),({1:.92,2:.80,3:.52}[i],)*2),160),3200)
    steel=low(high(play(fade(cut(load('snip'),*{1:(.108,.17),2:(.066,.11),3:(.108,.17)}[i]),.001,.02),({1:.46,2:.42,3:.40}[i],)*2),900),3800)
    tail=low(play(fade(cut(load('tik-ahsap'),0,.10),.001,.03),({1:.58,2:.50,3:.66}[i],)*2),2600);gap={1:.058,2:.074,3:.046}[i]
    return fade(room(mix(.30,(0,0,wood),(.002,-13,steel),(gap,-8,tail),(gap+.003,-19,steel)),20+i),.001,.08)

# Tavana vurmuş kayıt: sağlam örnekler olduğu gibi kalır, düzleşen tepeler komşu tayftan yeniden örülür.
# Aynı oranda kırpılan dört sağlam kayıtta hatayı 6-10 dB azalttığı ölçüldü.
def unclip(x,limit=.93,rounds=200,win=2048,step=.3,smooth=1200):
    m=np.abs(x).max();up,down=x>limit*m,x<-limit*m;ok=~(up|down);hop=win//4;w=np.hanning(win+1)[:-1];wide=(win,win*2);size=len(x)+win*3
    n=(size-win)//hop+1;ix=np.arange(win)+hop*np.arange(n)[:,None];add=lambda f:np.bincount(ix.ravel(),f.ravel(),size);norm=np.maximum(add(np.tile(w*w,(n,1))),1e-6);y=x.copy()
    for k in range(rounds):
        Z=np.fft.rfft(np.pad(y,wide)[ix]*w);A=np.abs(Z);keep=int(3+k*step);Z[A<np.sort(A,axis=1)[:,-keep-1:-keep]]=0
        z=(add(np.fft.irfft(Z,win)*w)/norm)[win:win+len(x)];y=np.where(ok,x,np.where(up,np.maximum(z,x),np.minimum(z,x)))
    return x+low(y-x,smooth,3)
def tame(x,t=.4,r=.25):
    """Tek başına sıçrayan tepeyi yumuşak dizle indirir; altındaki dalgaya dokunmaz."""
    a=np.abs(x)/np.abs(x).max();return np.sign(x)*np.where(a<t,a,t+r*(1-np.exp(-np.maximum(a-t,0)/r)))
JOBS={**{f'bahce-tahta-{i}':(lambda i=i:board(i)) for i in BOARD},**{f'bahce-makas-{i}':(lambda i=i:shears(i)) for i in (1,2,3)},
 'servis-vurus':lambda:tame(unclip(raw('servis-vurus'))),'adim-ust':lambda:unclip(raw('adim-ust'))}
if __name__=='__main__':
    for n in sys.argv[1:] or JOBS:save(n,JOBS[n](),rate='160k' if n in('servis-vurus','adim-ust') else '256k')
