"""Proje kökünden python -X utf8 voices/korku.py [ad ...]. Kaynaklar sabit, çıktı tekrar işlenmez."""
from functools import lru_cache
import re, shutil, subprocess, sys
import numpy as np
from scipy import signal, ndimage, linalg
from master import root, ff, pcm, rate as R, sample as s, decode, fit, rms, onset
from bahce import cut, fade, high, low, mix, play, tilt, top

tmp=root/'tmp'
tmp.mkdir(exist_ok=True)
for exe in (tmp/'pip/imageio_ffmpeg/binaries').glob('ffmpeg*.exe'):
 # master.ff PATH'te tam olarak ffmpeg arar.
 if not shutil.which('ffmpeg'):
  folder=tmp/'raw'
  folder.mkdir(exist_ok=True)
  if not (folder/'ffmpeg.exe').exists(): shutil.copyfile(exe,folder/'ffmpeg.exe')

HUM='bahce-mirilti'
REF='olay-kim'
def db(v): return 20*np.log10(np.maximum(v,1e-9))
def gain(v): return 10**(v/20)
def unit(x): return x/rms(x)
def peak(x): return np.max(abs(x))
def curve(x,*values): return np.interp(np.linspace(0,1,len(x)),np.linspace(0,1,len(values)),values)

@lru_cache(None)
def raw(name):
 folder='voices' if (root/'voices'/f'{name}.mp3').exists() else 'fx'
 data=subprocess.check_output(['git','show',f'5b580dc:{folder}/{name}.mp3'],cwd=root)
 # Dosyadan açınca MP3 sonundaki kodlayıcı dolgusu da atılır.
 path=tmp/'korku-girdi.mp3'
 path.write_bytes(data)
 return decode(path).astype(float)

def track(x,child=False):
 # Kısa pencerede normalize otokorelasyon. Yakın güçteki tepelerden ilkini seç.
 y=signal.resample_poly(x,1,5)
 sr=R//5
 lo,hi=(135,520) if child else (54,225)
 y=signal.sosfilt(signal.butter(3,[lo*.8,hi*5],fs=sr,btype='bandpass',output='sos'),y)
 n=round(sr*(.036 if child else .06))
 a=np.lib.stride_tricks.sliding_window_view(y,n)[::88]
 c=np.fft.irfft(abs(np.fft.rfft(a,n*2))**2)[:,:n//2]
 e=np.cumsum(np.pad(a*a,((0,0),(1,0))),axis=1)
 i=np.arange(c.shape[1])
 c/=np.sqrt(np.maximum(1e-18,e[:,n-i]*(e[:,n,None]-e[:,i])))
 mask=(c>np.roll(c,1,1))&(c>=np.roll(c,-1,1))&(i>sr/hi)&(i<sr/lo)
 good=mask&(c>=np.max(c*mask,axis=1,keepdims=True)*.9)&(c>.48)
 j=np.maximum(1,good.argmax(1))
 k=np.arange(len(j))
 delta=.5*(c[k,j-1]-c[k,j+1])/np.minimum(-1e-8,c[k,j-1]+c[k,j+1]-2*c[k,j])
 ok=good.any(1)&(e[:,-1]>e[:,-1].max()*.005)
 return (k*88+n/2)/sr,np.where(ok,sr/(j+delta),np.nan)

def f0(x,child=False):
 h=track(x,child)[1]
 return np.nanmedian(h) if np.isfinite(h).any() else np.nan

def formants(x):
 # Çocuk ünlülerinin yaklaşık F1–F3 değerleri, 14 kHz LPC kutupları.
 y=signal.resample_poly(x,20,63)
 y=signal.lfilter([1,-.96],[1],y)
 frames=np.lib.stride_tricks.sliding_window_view(y,420)[::140]
 out=[]
 for a in frames:
  if rms(a)<.52*rms(y): continue
  c=np.correlate(a*np.hamming(len(a)),a*np.hamming(len(a)),'full')[419:436]
  p=np.roots(np.r_[1,linalg.solve_toeplitz(c[:-1],-c[1:])])
  freq=np.angle(p)*14000/(2*np.pi)
  v=np.sort(freq[(freq>280)&(freq<5500)&(abs(p)>.84)])
  if len(v)>=3 and v[0]<1250 and v[1]>1000: out.append(v[:3])
 return np.median(out,axis=0).round().astype(int)

def tempo(x,ratio):
 # Son hecenin analiz penceresi dışında kalmaması için pay bırak.
 data=np.pad(x,(0,s(.12))).astype('<f4').tobytes()
 y=np.frombuffer(ff([*pcm,'-i','-','-af',f'atempo={ratio}',*pcm,'-'],data),'<f4')
 return y.astype(float)

def shape(x,ratio=1,child=False,seed=None):
 # Yerel tayf zarfını taşırken harmoniğin fazı korunur. Fısıltıda aynı zarf havayı biçimlendirir.
 w=2048
 f,t,z=signal.stft(x,R,nperseg=w,noverlap=w-256)
 width=(165 if child else 78)*w/R
 env=ndimage.gaussian_filter(abs(z),(width,1.15))+1e-8
 if ratio!=1:
  target=np.array([np.interp(f/ratio,f,a) for a in env.T]).T
  z*=np.clip(target/env,.32,3.1)
 if seed is not None:
  noise=np.random.default_rng(seed).standard_normal(len(x))
  n=signal.stft(noise,R,nperseg=w,noverlap=w-256)[2]
  z=n*env*np.interp(f,[0,140,380,1200,2600,5200,9000,15000],[0,.05,.4,1.25,1.8,1.62,.66,0])[:,None]
 return signal.istft(z,R,nperseg=w,noverlap=w-256)[1][:len(x)]

def child_voice():
 ref=raw(REF)
 path=tmp/'neden-yavas.mp3'
 if not path.exists() or not path.stat().st_size:
  import asyncio
  sys.path.insert(0,str(tmp/'pip'))
  import edge_tts
  request=edge_tts.Communicate('Bizim ölmemizin asıl sebebi ne?','tr-TR-EmelNeural',rate='-46%',pitch='+17Hz')
  asyncio.run(request.save(str(path)))
 x=decode(path).astype(float)
 x=x[max(0,onset(x,.008)-s(.05)):len(x)-onset(x[::-1],.003)+s(.08)]
 ratio=.955*f0(ref,True)/f0(x,True)
 # İlk sözcük daha vurgulu. Son hece soruyla birlikte yukarı dönsün.
 y=play(fade(x),ratio*np.array([.84,.89,.9,.91,1.03,1.08,1.04,.96,.91,1,1.16,1.13,1.09,.89,.99,1.11,1.2,1.15,1.05,.96,1.07,1.27,1.32,1.16]))
 y=tempo(y,len(y)/s(2.9))
 y=shape(y,.95/ratio,True)
 def spectrum(a):
  f,p=signal.welch(unit(a),R,nperseg=2048)
  return f,np.sqrt(ndimage.gaussian_filter1d(p,10)+1e-12)
 f,p=spectrum(ref)
 eq=np.clip(p/spectrum(y)[1],.18,3)
 y=tilt(y,lambda q:np.interp(q,f,eq))
 breath=shape(y,child=True,seed=27)
 breath=tilt(breath,lambda q:np.interp(q,[0,300,700,1600,3200,4800,9000],[0,.13,.35,.53,1,.58,.12]))
 return fade(unit(y)+.205*unit(breath),.012,.12)

def air(name,a,b,speed):
 return play(fade(cut(raw(name),a,b),.006,.022),speed)

def speech(name,i):
 x=raw(name)
 ratio=2**(-2.45/12)
 speed=1.055+(i%5)*.003
 y=tempo(play(x,[ratio,ratio]),1/(ratio*speed))
 y=shape(y,2**(-.8/12)/ratio)
 y=high(y,55)
 # Yalnız son sesli hecede düzensiz gırtlak titreşimi.
 t,h=track(y)
 voiced=np.isfinite(h)
 if voiced.any():
  pos=np.arange(len(y))/R
  hz=np.interp(pos,t[voiced],h[voiced])
  mask=np.interp(pos,t,ndimage.gaussian_filter1d(voiced.astype(float),1.6))
  strength=np.clip((pos-t[voiced][-1]+.39)/.33,0,1)
  y*=1+.155*strength*mask*np.sin(np.cumsum(hz*np.pi/R))
 lead=s(.043+.0035*(i%6))
 noise=unit(shape(y,seed=590+i))
 n=int(len(x)*1.115)
 start=min(int(.053*len(x)),s(.094+.014*(i%5)))
 main=np.pad(unit(y),(start,0))
 under=np.pad(noise,(start-lead,0))
 out=fit(main,n)+fit(under,n)*gain(-13.4+.45*(i%5))
 # 100 ms civarındaki boşluğu kayıtların kendi nefesleriyle birleştir.
 inhale=[('ruh-nefes-2',.11,.36),('yara-nefes-1',.015,.29),('bahce-nefes',4.32,4.59),(HUM,1.37,1.69),('bahce-gordu-5',.59,.82),('bahce-vurdu-1',.06,.21),('bahce-nefes',2.39,2.64)]
 exhale=[('bahce-nefes',2.79,3.39),('bahce-ara-1',1.62,1.86),('yara-nefes-2',.68,1.12),('ruh-nefes-3',.46,.98)]
 a=air(*inhale[i%len(inhale)],[.88+.03*(i%7),.94])
 b=air(*exhale[(i+i//3)%4],[.97,.75+.025*(i%6)])
 pre=fade(a[:start+s(.009)],.014,.035)
 stop=n-min(s(.27),onset(x[::-1],.035)+s(.055))
 post=fade(fit(b,n-stop),.054,.045)
 out[:len(pre)]+=unit(pre)*gain(-15-i%6)
 out[stop:]+=unit(post)*gain(-18-i%5)
 return fade(out,.004,.015)

NOSE='bahce-nefes'
NECK='nefes-ense'
R1,R2,R3=['ruh-nefes-'+str(i) for i in (1,2,3)]
W1,W2,W3=['yara-nefes-'+str(i) for i in (1,2,3)]

def nasal(a,hz,level=-19):
 # Islık ve gırtlak pürüzü yalnız havayla gelir.
 pipe=signal.lfilter(*signal.iirpeak(hz,28,fs=R),a)
 throat=low(a,570)
 flutter=low(high(throat,21),72)
 return a/top(a)+gain(level)*pipe/top(pipe)+.38*throat/top(throat)*(1+.19*flutter/top(flutter))

def mouth(k):
 # İki küçük temas, arada açılan dudak.
 lip=air('boyun',.038+.005*k,.067+.005*k,[1.08,.91])
 tongue=air(W3,.681,.71,[1.07,.85])
 a=high(lip,740)
 b=high(tongue,530)
 return fade(mix(.145,(0,0,a),(.023+.006*k,-3,b),(.072,-8,low(lip,900))),.004,.033)

def breathe(i):
 # Alış, veriş, aradaki tereddüt ve sesi tutan ıslak dudak.
 takes=[
  (3.48,(NOSE,2.24,3.62,[.86,.78,.83]),(R3,.01,1.51,[.89,.78,.72]),1.60,1490),
  (2.52,(W1,0,.35,[.72,.55]),(NOSE,5,6.31,[.8,.71,.78]),.71,1870),
  (3.83,(R2,.01,1.11,[.7,.85,.65]),(W2,.02,1.48,[.84,.88,.76]),1.66,1130),
  (2.98,(NOSE,4.23,4.98,[.83,.67]),(NOSE,2.29,3.67,[.76,.71,.68]),1.06,1680)]
 length,first,last,at,hz=takes[i-1]
 a=nasal(air(*first),hz,-16-i)
 b=nasal(air(*last),hz*.77,-22)
 c=air(NECK,.06,1.36,[.94,.73,.88])
 layers=[(.016,-1 if i%2 else -4,a),(at,0,b),(at+.055,-16,low(c,1800))]
 if i in (1,3): layers.append((at-.105,-20-i,mouth(i)))
 if i==2: layers.append((.385,-7,air(W3,.666,.87,[1.15,1.21])))
 if i==3: layers.append((at+.1,1,air(R1,.01,1.15,[.8,.72])))
 if i==4: layers.append((.43,-9,air(NOSE,7.27,7.51,[.88,.67])))
 return fade(mix(length,*layers),.016,.23)

def loop():
 x=raw(NOSE)
 # Asıl birleşim içeride. Yeni sınır iki nefes arasındaki sessizliğe düşer.
 y=np.roll(x,-s(1.28))
 z=nasal(y,1640)
 layer=mix(len(x)/R,(1.04,-11,air(W2,.04,.98,[.77,.98])),(3.59,-18,mouth(2)),
  (3.86,-13,air(NECK,0,1.29,[1.11,.92])),(6.04,-11,air(W1,.04,.34,[.74,.66])))
 return fade(z+layer,.03,.03)

def effects():
 yield NOSE,loop()
 for i in range(1,5): yield f'bahce-soluk-{i}',breathe(i)
 sniff=air(R2,.27,1.07,[1.26,1.38,1.12])
 nose=air(NOSE,4.28,4.94,[1.29,1.45])
 yield 'bahce-kokla-1',mix(1.23,(.01,0,nasal(nose,1720)),(.55,-2,nasal(sniff,2180)),(.43,-23,mouth(1)))
 yield 'bahce-kokla-2',fade(mix(.91,(0,-17,mouth(3)),(.08,0,nasal(air(W1,0,.34,[.78,.93]),1390)),(.25,-4,air(R2,.49,1.08,[.86,1.32]))),.006,.1)
 gulp=low(air('boyun',.14,.375,[.76,.55,.84]),880)
 throat=low(air('bahce-vuruldu-2',.067,.184,[.84,.75]),435)
 yield 'bahce-yutkun-1',mix(1.04,(.005,-11,mouth(1)),(.146,0,gulp),(.19,-8,throat),(.46,-6,air(W3,.69,.76,[.7,.59])),(.595,-12,mouth(4)),(.685,-16,air(NOSE,4.71,4.95,[.8,.73])))
 held=nasal(air(R2,.025,.945,[1.05,.93,.86]),1650)
 yield 'bahce-tut-1',fit(fade(held[:s(.85)],.024,.006),s(1.7))
 for i,(name,a,b,speed) in enumerate([(W3,.05,1.02,[.78,.75,.92]),(R3,.05,1.61,[1.08,.93,1.02])],1):
  x=air(name,a,b,speed)
  tail=air(NECK,.25,1.25,[1.16,.84])
  yield f'nefes-ikinci-{i}',fade(mix(len(x)/R+.09,(.015,0,nasal(x,1260+i*235,-24)),(.16,-10,tail)),.025,.21)
 # Karyolanın ayağı iki tahtaya takılır.
 wood=air('ruh-tahta-2',.095,.88,[.62,.43,.49])
 foot=air('bahce-adim-4',.01,.32,[.74,.52])
 drag=air('karyola',.018,1.37,[.43,.36,.54,.37])
 drag=low(high(drag,58),395,4)
 envelope=ndimage.uniform_filter1d(drag*drag,s(.105))
 drag/=np.maximum(1e-6,envelope)**.36
 scrape=low(air('ruh-tahta-3',.04,.64,[.67,.39,.45]),1800)
 grain=low(air('drawer',.035,.49,[.53,.36,.5]),1450)
 rub=low(air('drawer',.02,.52,[.43,.53,.31]),1160)
 yield 'bahce-suruk-1',fade(mix(3,(0,-2,foot),(.07,-5,drag),(.18,0,grain),(.21,-2,low(wood,1600)),(1.38,-2,rub),(1.48,0,scrape),(2.58,-2,low(foot,700))),.005,.23)
 # Çok altta birbirine sürten iki ahşap ve soluğun pes kuyruğu.
 bass=low(air(HUM,7.12,9.36,[.52,.48,.42,.5]),110)
 bed=low(high(air(NOSE,2.33,6.24,[.65,.54,.62]),39),160)
 yield 'sinir-1',fade(mix(6,(0,0,bed),(.38,-7,bass),(.81,-5,low(wood,165)),(3.27,-3,low(drag,116))),.61,.92)

# Kayıttaki beş ayrı hece. Eşik yerine nefeslerin arasından kes.
SYLLABLES=[(0,1.44,110),(1.84,3.02,164.81),(3.54,4.76,155.56),(5.15,6.7,98),(7,9.48,82.41)]

def dark(x):
 return tilt(x,lambda q:np.interp(q,[0,135,360,1300,4000,10000],[1.1,1.1,.95,.76,.58,.38]))

def note(index,hz,duration):
 a,b,base=SYLLABLES[index]
 x=fade(cut(raw(HUM),a,b),.014,.05)
 y=play(x,[hz/base]*2)
 speed=len(y)/s(duration)
 # Uzun heceyi iki aşamada daraltınca atempo örnek atlamaz.
 if speed>1.94:
  y=tempo(y,np.sqrt(speed))
  y=y[:len(y)-max(0,onset(y[::-1],.015)-s(.035))]
  speed=len(y)/s(duration)
 z=tempo(y,speed)
 z=fade(fit(z,s(duration)),.018,.062)
 return dark(z)

def phrase(parts,gaps):
 layers=[]
 at=0
 for (index,hz,duration,dbs),gap in zip(parts,gaps,strict=True):
  layers.append((at,dbs,note(index,hz,duration)))
  at+=duration+gap
 return mix(at,*layers)

def hums():
 yield HUM,dark(raw(HUM))
 # Dandini. Uzun vuruş iki kısa heceye açılır.
 slow=phrase([(3,98,1.07,0),(0,110,.54,-1),(3,110,.51,-3),(0,110,1.19,0),(3,110,.52,-2),(0,110,.57,-2),
  (2,138.59,.62,0),(1,146.83,.55,-1),(2,164.81,.61,0),(1,138.59,.67,-1),(2,146.83,1.27,-3)],
  [.125,.07,.21,.12,.07,.27,.065,.05,.08,.045,.08])
 yield HUM+'-2',slow
 reverse=phrase([(4,82.41,1.91,-1),(3,98,1.32,-2),(2,155.56,1.12,0),(1,164.81,1.06,-2),(0,110,1.37,-2)],
  [.17,.34,.22,.37,.09])
 yield HUM+'-3',reverse
 missing=dark(cut(raw(HUM),0,6.94))
 yield HUM+'-4',mix(8.64,(0,0,missing),(7.08,-14,low(nasal(air(NOSE,4.31,5.74,[1,.96,1.12]),1520),3400)))
 # Valsin üçüncü ölçüsündeki mi çeyrek ses çöker.
 waltz=phrase([(0,110,.61,0),(2,130.81,.46,-3),(1,164.81,.45,-4),
  (2,146.83,.64,0),(1,174.61,.49,-3),(2,146.83,.45,-4),
  (0,130.81,.65,-1),(1,164.81*2**(-.5/12),.49,-3),(2,130.81,.5,-4),
  (3,98,.54,0),(0,110,1.24,-3)],[.06,.075,.165,.04,.055,.155,.045,.055,.17,.09,.12])
 yield HUM+'-5',waltz
 light=phrase([(1,164.81,.58,0),(2,146.83,.53,-2),(1,164.81,.27,0),(2,164.81,.29,-1),(1,146.83,.54,-2),
  (0,130.81,.29,-2),(2,146.83,.26,-3),(0,130.81,.31,-1),(1,146.83,.27,-2),(2,164.81,.26,0),(1,164.81,.28,-1),(2,146.83,.66,-3)],
  [.075,.085,.03,.025,.155,.025,.05,.025,.04,.025,.05,.02])
 smile=air('bahce-gordu-5',.6,1.03,[.77,.93,.87])
 end=air(W3,.69,1.14,[.77,.73])
 yield HUM+'-6',mix(6.32,(0,0,light),(5.15,-15,low(smile,2300)),(5.57,-18,low(end,1900)))
 # Tek sesin titreşimi yavaşça havasız kalır.
 sustain=tempo(fade(cut(raw(HUM),7,9.48),.02,.12),.535)
 falling=play(sustain,[1.22,1.18,1.15,1.06,1,.96,.86,.79])
 falling*=curve(falling,1,1,.94,.92,.8,.56,.24,0)
 yield HUM+'-7',mix(5.71,(0,0,dark(falling)),(2.53,-16,fade(low(air(R3,0,1.72,[.58,.53,.56]),2500),1.18,.61)))

def loud(x):
 # EBU R128 tümleşik gürlük, oyun kazancından önce.
 run=subprocess.run([shutil.which('ffmpeg') or tmp/'raw/ffmpeg.exe','-hide_banner','-nostats',
  *pcm,'-i','-','-af','ebur128','-f','null','-'],input=x.astype('<f4').tobytes(),capture_output=True,check=True)
 return float(re.findall(rb'I:\s+(-?[\d.]+) LUFS',run.stderr)[-1])

def limit(x,cap):
 if peak(x)<=cap: return x
 # Örnek kesmeden, tepenin iki yanında kazancı yavaş değiştir.
 g=np.minimum(1,cap/np.maximum(ndimage.maximum_filter1d(abs(x),s(.014)),1e-9))
 return x*ndimage.uniform_filter1d(g,s(.012))

def write(name,y,folder,ref=None):
 path=root/folder/(name+'.mp3')
 target=tmp/f'korku-{name}.mp3'
 if ref is not None:
  x=raw(ref)
  y=unit(y)*rms(x)
  if ref!=HUM:
   y*=gain(np.clip((loud(x)-loud(y))*.73,-.75,.75))
 else:
  y=fade(y,.003,.012)*(.18/top(y,100))
 cap=.842
 for _ in range(5):
  a=limit(y,cap)
  ff([*pcm,'-i','-','-b:a','192k',target],a.astype('<f4').tobytes())
  z=decode(target).astype(float)
  p=peak(signal.resample_poly(z,4,1))
  if p<=gain(-1.05): break
  cap*=gain(-1.2)/p
 assert abs(len(z)-len(y))<=s(.002) and p<=gain(-1),(name,len(z)-len(y),p)
 target.replace(path)
 print(name,round(len(z)/R,3),round(db(p),2),flush=True)

def clicks(x):
 # Tekil sivri sıçrama: ikinci fark komşu 10 ms'nin RMS'inin çok üzerinde.
 d=abs(np.diff(x,n=2))
 near=np.sqrt(np.maximum(0,ndimage.uniform_filter1d(d*d,s(.01))))
 return len(signal.find_peaks(d,height=np.maximum(near*11,peak(x)*.045),distance=s(.005))[0])

def report(lines,fx):
 ref=raw(REF)
 result=['# Sarmaşık ses ölçümleri','',
  f'Kızın referansı `olay-kim` — medyan F0 {f0(ref,True):.1f} Hz, LPC F1–F3 {formants(ref)} Hz, RMS {db(rms(ref)):.2f} dBFS, {loud(ref):.1f} LUFS.',
  'MP3 çözümünden sonra mono 44,1 kHz. Tepe 4× ara örneklemeli. L100 en gür kayan 100 ms RMS. F0 sesli karelerin medyanı. Tık, 10 ms çevresinin RMS değerinin 11 katını ve tepenin %4,5’ini aşan ikinci fark adaylarıdır. İşitsel kesinlik vermez.',
  'Önceki değerler 5b580dc sürümünden. Yeni soru için karşılaştırma olay-kim ile.','',
  '| Kayıt | sn | dBTP | Tık | F0 eski → yeni (Hz) | Yarım ses | RMS dBFS | Δ RMS | LUFS | Δ LU | L100 dBFS | Kazanç |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
 for name in lines+[HUM]+[HUM+'-'+str(i) for i in range(2,8)]+['olay-neden']+fx:
  path=root/('fx' if name in fx else 'voices')/(name+'.mp3')
  z=decode(path).astype(float)
  p=db(peak(signal.resample_poly(z,4,1)))
  l=loud(z)
  count=clicks(z)
  f=st=dr=dl=level='—'
  child=name=='olay-neden'
  if name in lines or child or name in (HUM,NOSE):
   x=raw(REF if child else name)
   dr=f'{db(rms(z)/rms(x)):+.2f}'
   dl=f'{l-loud(x):+.1f}'
   if name in lines or child:
    old,new=f0(x,child),f0(z,child)
    f=f'{old:.1f} → {new:.1f}'
    st=f'{12*np.log2(new/old):+.2f}'
    if not child and (abs(float(dl))>1 or abs(float(dr))>1 or not -3<=float(st)<=-2): print(name,st,dr,dl)
  if name in fx:
   # Bahçıvan'ın eski nefesi ve yaralı oyuncu yaklaşık −21 dBFS. Sürükleme karyola düzeyinde.
   target=-34 if name=='sinir-1' else -13 if name=='bahce-suruk-1' else -23 if 'yutkun' in name else -21.5
   level=f'{gain(target)/top(z,100):.3f}'
  if count: print('Tık?',name,count)
  result.append(f'| {name} | {len(z)/R:.3f} | {p:.2f} | {count} | {f} | {st} | {db(rms(z)):.2f} | {dr} | {l:.1f} | {dl} | {db(top(z,100)):.2f} | {level} |')
  if child: child_info=formants(z)
  if name==NOSE: seam=db(abs(z[-1]-z[0]))
 result+=['',f'Yeni soruda LPC F1–F3 {child_info} Hz. Farklı ünlüler nedeniyle yaklaşık değerler. Bahçe döngüsünde son ve ilk örnek farkı {seam:.1f} dBFS.']
 (tmp/'ses.md').write_text('\n'.join(result)+'\n',encoding='utf8')

def main():
 args=sys.argv[1:]
 lines=sorted(p.stem for p in (root/'voices').glob('bahce-*.mp3') if not p.stem.startswith(HUM))
 fx=[NOSE]+['bahce-soluk-'+str(i) for i in range(1,5)]+['bahce-kokla-1','bahce-kokla-2','bahce-yutkun-1','bahce-tut-1','nefes-ikinci-1','nefes-ikinci-2','bahce-suruk-1','sinir-1']
 for i,name in enumerate(lines):
  if not args or name in args: write(name,speech(name,i),'voices',name)
 if not args or any(n.startswith(HUM) for n in args):
  for name,x in hums():
   if not args or name in args: write(name,x,'voices',HUM)
 if not args or any(n in fx for n in args):
  for name,x in effects():
   if not args or name in args: write(name,x,'fx')
 if not args or 'olay-neden' in args: write('olay-neden',child_voice(),'voices',REF)
 if not args or '--olc' in args: report(lines,fx)

if __name__=='__main__': main()
