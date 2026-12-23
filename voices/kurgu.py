"""Var olan kayıtlardan yeniden kurgulanan iki efekt; kredi harcamaz. Proje kökünden: python voices/kurgu.py
Girdiler fx/ içindedir, sonuç tmp/kurgu/ altına yazılır. fx/ içine elle kopyalanır."""
import subprocess,numpy as np
R=44100
def load(p):
    return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','f32le','-ar','44100','-ac','1','-'],capture_output=True,check=True).stdout,'<f4').copy()
def low(x,f):
    X=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/R);return np.fft.irfft(X/np.sqrt(1+(q/f)**4),len(x))
def fit(x,s):
    n=int(R*s);return x[:n] if len(x)>=n else np.pad(x,(0,n-len(x)))
def save(n,x,rms=.15,a=.003,b=.06):
    i,j=int(a*R),int(b*R);x=x.copy();x[:i]*=np.linspace(0,1,i);x[-j:]*=np.linspace(1,0,j)
    x*=min(rms/np.sqrt(np.mean(x*x)),.78/abs(x).max())
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar','44100','-ac','1','-i','-','-b:a','160k',f'tmp/kurgu/{n}.mp3'],input=x.astype('<f4').tobytes(),check=True)
    print(n,round(len(x)/R,2),round(float(np.sqrt(np.mean(x*x))),3),round(float(abs(x).max()),2))
save('kapi-ahsap',fit(load('fx/creak.mp3'),1.6),b=.25)
c=load('fx/sarmasik-cekil.mp3');save('sarmasik-kipir',low(c[int(.4*R):int(1.9*R)],6000),.09,.12,.5)
