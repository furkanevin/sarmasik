"""Var olan kayıtlardan yeniden kurgulanan altı efekt; kredi harcamaz. Proje kökünden: python voices/kurgu.py
Girdiler fx/ ve tmp/aday/ içindedir, sonuç tmp/kurgu/ altına yazılır. fx/ içine elle kopyalanır."""
import subprocess,numpy as np
R=44100
def load(p):
    return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','f32le','-ar','44100','-ac','1','-'],capture_output=True,check=True).stdout,'<f4').copy()
def rate(x,k): return np.interp(np.arange(0,len(x)-1,k),np.arange(len(x)),x)
def low(x,f):
    X=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/R);return np.fft.irfft(X/np.sqrt(1+(q/f)**4),len(x))
def fit(x,s):
    n=int(R*s);return x[:n] if len(x)>=n else np.pad(x,(0,n-len(x)))
def save(n,x,rms=.15,a=.003,b=.06):
    i,j=int(a*R),int(b*R);x=x.copy();x[:i]*=np.linspace(0,1,i);x[-j:]*=np.linspace(1,0,j)
    x*=min(rms/np.sqrt(np.mean(x*x)),.78/abs(x).max())
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar','44100','-ac','1','-i','-','-b:a','160k',f'tmp/kurgu/{n}.mp3'],input=x.astype('<f4').tobytes(),check=True)
    print(n,round(len(x)/R,2),round(float(np.sqrt(np.mean(x*x))),3),round(float(abs(x).max()),2))
t=lambda s:np.arange(int(R*s))/R
hum=lambda s:sum(np.sin(2*np.pi*100*k*t(s)+k)/k**1.2 for k in (1,2,3,5,7))
save('kapi-ahsap',fit(load('fx/creak.mp3'),1.6),b=.25)
c=load('fx/sarmasik-cekil.mp3');save('sarmasik-kipir',low(c[int(.4*R):int(1.9*R)],6000),.09,.12,.5)
save('vurus-2',np.append(load('tmp/aday/nefes-ense-a.mp3')[::-1],0),.12,.05,.004)
s=fit(low(load('fx/salter.mp3'),1400),1);save('role',s/abs(s).max()+.05*hum(1)*np.minimum(1,t(1)*3),.13,.002,.4)
# Otomat: röle bobininin 100 Hz çarpması, sonra dilin düşmesi
z=np.sign(np.sin(2*np.pi*50*t(1.05)))*np.abs(np.sin(2*np.pi*50*t(1.05)))**.4;z=np.tanh(low(z+.35*np.random.default_rng(3).normal(size=len(z))*np.abs(z),2600)*2.2)
l=load('fx/latch.mp3');o=np.zeros(int(1.4*R));o[:len(z)]=z*.42*np.minimum(1,t(1.05)*40)*np.minimum(1,(1.05-t(1.05))*40);k=int(1.03*R);m=min(len(l),len(o)-k);o[k:k+m]+=l[:m]/abs(l).max()
save('otomat',o)
g=load('fx/tablo-gerilme.mp3');save('karyola',fit(rate(g,1.75),1.4)+.35*np.roll(fit(rate(g,2.4),1.4),int(.22*R)),.14,.004,.3)
