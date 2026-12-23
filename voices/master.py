"""Render selected ElevenLabs takes from tmp/raw. Requires numpy and ffmpeg."""
from pathlib import Path
import subprocess
import shutil
import json
import numpy as np

root = Path(__file__).resolve().parents[1]
assets = json.loads((root/'voices/flow.json').read_text(encoding='utf8'))['assets']
rate = 44100
pcm = ['-f','f32le','-ar',str(rate),'-ac','1']
def ff(args, data=None):
    return subprocess.run([shutil.which('ffmpeg') or root/'tmp/raw/ffmpeg.exe','-loglevel','error','-y',*args],
                          input=data, stdout=subprocess.PIPE, check=True).stdout

def render(key, take, name):
    src = root/f'tmp/raw/{key}-{take}.mp3'
    voice = '-' in key
    filters = 'highpass=f=75'
    if voice and assets[key]['prompt'].startswith('[low'):
        # Narrowband handset with real G.711 companding.
        phone = ff(['-i',src,'-af','highpass=f=265,lowpass=f=3350,equalizer=f=1650:t=q:w=1:g=3,acompressor=threshold=0.08:ratio=3:makeup=2','-ar','8000','-ac','1','-f','mulaw','-'])
        raw = ff(['-f','mulaw','-ar','8000','-i','-','-af','lowpass=f=3400',*pcm,'-'],phone)
    else:
        raw = ff(['-i',src,'-af',filters if voice else 'highpass=f=35',*pcm,'-'])
    x = np.frombuffer(raw,dtype='<f4').copy()
    if key!='room':
        active = np.where(abs(x)>abs(x).max()*(.003 if voice else .025))[0]
        x=x[max(0,active[0]-(2205 if voice else 400)):active[-1]+4410]
        # Keep one contact per animation event.
        windows = {'pick':(0,.25),'pin':(0,.8),'foot':(.052,.29),'button':(.27,.49),'step':(.035,.15),'snip':(.04,.31)}
        if name in windows:
            start,end=windows[name]
            x=x[int(rate*start):int(rate*end)]
        n=min(len(x)//2,128)
        x[:n]*=np.linspace(0,1,n)
        n=min(len(x)//2,1100)
        x[-n:]*=np.linspace(1,0,n)
    if key=='creak':
        # Layer a slowed, squealing metal pivot behind the door movement.
        pivot = root/'tmp/raw/valve-2.mp3'
        y = np.frombuffer(ff(['-i',pivot,'-af','asetrate=17640,aresample=44100',*pcm,'-']),dtype='<f4')
        y = y[np.where(abs(y)>abs(y).max()*.025)[0][0]:]
        y = y[:int(rate*1.4)] * (.45*abs(x).max()/abs(y).max())
        x = np.pad(x,(0,len(y)+4410-len(x)))
        x[4410:] += y
    rms=np.sqrt(np.mean(x*x))
    assert rms>1e-6, key
    x*=min(.77/abs(x).max(),(.115 if voice else .15)/rms)
    target=root/('voices' if voice else 'fx')/(name+'.mp3')
    ff([*pcm,'-i','-','-b:a','160k',target],x.tobytes())
    print(name,round(len(x)/rate,2),round(20*np.log10(np.sqrt(np.mean(x*x))),1))

def rms(x):
    return float(np.sqrt(np.mean(x*x)))

def decode(path, filters='anull'):
    return np.frombuffer(ff(['-i',path,'-af',filters,*pcm,'-']),'<f4').copy()

def sample(seconds):
    return round(rate*seconds)

def fade(x, attack=.002, release=.025):
    x=x.copy()
    a,b=min(len(x),sample(attack)),min(len(x),sample(release))
    x[:a]*=np.linspace(0,1,a)
    x[-b:]*=np.linspace(1,0,b)
    return x

def onset(x, fraction=.025):
    return int(np.flatnonzero(abs(x)>fraction*abs(x).max())[0])

def trim(x):
    return x[max(0,onset(x,.012)-300):]

def fit(x,n):
    return np.pad(x[:n],(0,max(0,n-len(x))))

def pitch(x,ratio):
    return np.interp(np.arange(0,len(x),ratio),np.arange(len(x)),x)

def repeat_contacts(x,key,n):
    # Windows measured on the original take, before silence removal.
    windows,times={
        'adim-ust': ([(.12,1.42),(1.71,3.19)], [0,1.07,2.14]),
        'cam-tik': ([(.48,.84)], [0,.36,.78]),
        'dolap-icinden': ([(0,.79)], [0,.56,1.12]),
        'servis-kol': ([(0,.54)], [0,.48]),
        'saat-tik': ([(.4,.76),(0,.23)], [0,.5]),
    }[key]
    y=np.zeros(n)
    for i,t in enumerate(times):
        a,b=windows[i%len(windows)]
        part=trim(x[sample(a):sample(b)])
        part=pitch(part,[1,1.035,.967][i])
        start=sample(t)
        part=fade(part[:n-start],.0005,.085)
        y[start:start+len(part)]+=part*[1,.88,.96][i]/rms(part)
    return y

def humming(x):
    # Retune five excerpts of the generated humming, preserving pitch drift.
    parts=[]
    for t,hz in zip([.1,.95,1.9,2.7,3.8],[220,329.628,311.127,195.998,164.814]):
        part=x[sample(t):sample(t+1)]
        ratio=hz/350
        for _ in range(5):
            note=fade(pitch(part,ratio)[:rate],.045,.11)
            spectrum=abs(np.fft.rfft(note*np.hanning(len(note)),rate))
            measured=np.argmax(spectrum)
            if abs(measured-hz)<1: break
            ratio*=hz/measured
        parts.append(note)
    return np.concatenate(parts)

def speech(key,meta):
    def take(name):
        filt='highpass=f=120,lowpass=f=6500' if name.startswith('kaset') else 'highpass=f=85'
        x=decode(root/f"tmp/raw/{name}-{meta['takes'][0] if name==key else 0}.mp3",filt)
        # Use the final aligned word and the six aligned counting groups.
        if name in ('olay-yedi','olay-say'):
            x=x[sample(1.2):]
        if name in ('olay-yedi','olay-say','kaset-9-kiz'):
            x=pitch(x,1.105 if name!='olay-say' else 1.025)
        x=trim(x)
        x=x[:len(x)-max(0,onset(x[::-1],.005)-2600)]
        return fade(x)/rms(x)
    x=take(key)
    if key=='kaset-9':
        layers=[x]+[np.pad(take(layer['key']),(sample(layer['offset']),0))*layer['gain']
                    for layer in meta['layers']]
        x=sum(fit(y,max(map(len,layers))) for y in layers)
    if key.startswith('kaset'):
        return np.tanh(.33*x/rms(x))
    if key=='olay-radyo':
        # Uzun haber: istasyon arama paraziti kısa parçalar hâlinde karışık sırayla döşenir,
        # böylece üç saniyelik kayıt altta tekrar ediyormuş gibi duyulmaz.
        n=sample(meta['seconds'])
        source=decode(root/'fx/radyo-ara.mp3','highpass=f=380,lowpass=f=3800')
        source/=rms(source)
        rng,grain=np.random.default_rng(1957),sample(1.2)
        noise=np.zeros(n+grain)
        for at in range(0,n,grain//2):
            a=rng.integers(0,len(source)-grain)
            part=source[a:a+grain]
            noise[at:at+grain]+=(part[::-1] if rng.random()<.5 else part)*np.hanning(grain)
        noise=noise[:n]/rms(noise[:n])
        noise[:grain//2]+=source[:grain//2]*np.linspace(1,0,grain//2)
        x=decode(root/f"tmp/raw/olay-radyo-{meta['takes'][0]}.mp3",'highpass=f=310,lowpass=f=3500,acompressor=threshold=0.07:ratio=4')
        x=trim(x)
        x=x[:len(x)-max(0,onset(x[::-1],.005)-2600)]
        start=sample(meta['lead'])
        assert start+len(x)<n,'seconds kısa'
        # Ses gelince parazit çekilir, haber bitince geri döner.
        t=np.arange(n)
        under=np.clip((t-start)/sample(.35),0,1)*np.clip((start+len(x)+sample(.35)-t)/sample(.35),0,1)
        noise*=1-.9*under
        noise[start:start+len(x)]+=fade(x)/rms(x)*1.9
        return noise
    return x

def render_second(key,meta,index=0):
    n=sample(meta['seconds'])
    voice='voice_id' in meta
    loop=meta.get('loop',False)
    name=key if not index else key+str(index+1)
    target=root/('voices' if voice else 'fx')/(name+'.mp3')
    take=meta['takes'][index]
    raw=meta.get('raw',key)
    x=speech(key,meta) if voice else decode(root/f'tmp/raw/{raw}-{take}.mp3','highpass=f=28')
    if key=='behind':
        x=decode(root/f'tmp/raw/{raw}-{take}.mp3','lowpass=f=1800')
    if key=='cam-kayma':
        x=pitch(decode(root/f'tmp/raw/{raw}-{take}.mp3','highpass=f=1150'),1.3)
    if key=='vurus-2':
        x=x[::-1]
    if key=='kok-cigligi':
        wood=decode(root/'fx/boru-inleme.mp3','lowpass=f=520')
        x=x/rms(x)+.8*fit(wood,len(x))/rms(wood)
    if key in ('foot','stairs'):
        x=trim(x)[:n]
    if loop:
        # Move the original join inside a short crossfade, then rotate to a quiet zero crossing.
        m=sample(.12)
        x=np.interp(np.linspace(0,len(x)-1,n+m),np.arange(len(x)),x)
        a=np.linspace(0,np.pi/2,m)
        x[:m]=x[n:]*np.cos(a)+x[:m]*np.sin(a)
        x=x[:n]
        i=rate+np.argmin(abs(x[rate:2*rate])+abs(x[rate-1:2*rate-1]))
        x=np.roll(x,-i)
    else:
        if key in ('adim-ust','cam-tik','dolap-icinden','servis-kol','saat-tik'):
            x=repeat_contacts(x,key,n)
        elif key=='cocuk-mirilti':
            x=humming(x)
        x=trim(x)
        if len(x)>n:
            x=np.interp(np.linspace(0,len(x)-1,n),np.arange(len(x)),x)
        # Expand sustained gestures into the unused tail of the take.
        if key in ('nefes-ense','dolap-kapi','kapi-metal','kok-cigligi',
                   'sessizlik','sarmasik-kipir','karyola'):
            end=min(len(x),len(x)-onset(x[::-1],.025)+sample(.07))
            x=x[:end]
            if key=='sessizlik':
                x=x[::-1]
            speed=max(.5,len(x)/n)
            x=np.frombuffer(ff([*pcm,'-i','-','-af',f'atempo={speed}',*pcm,'-'],
                               x.astype('<f4').tobytes()),'<f4')
            x=trim(x)
            x=pitch(x,max(.62,len(x)/n))[:n]
        x=fade(x,.001,.022)
        if not key.startswith('kaset'):
            x=fit(x,n)
    goal=.08 if key in ('kaset-5','nefes-ense','fisilti-aile','olay-yedi','olay-arkani','vurus-2') else .15
    x=x/rms(x)
    # Smooth gain around sharp contacts, then solve for a bounded soft limiter.
    energy=np.cumsum(np.pad(x.astype(float)**2,(441,441),mode='wrap' if loop else 'constant'))
    x/=((energy[882:]-energy[:-882])/882+.03)**.23
    lo,hi=0.,8.
    for _ in range(19):
        g=(lo+hi)/2
        y=.68*np.tanh(g*x)
        if rms(y)<goal/.95: lo=g
        else: hi=g
    temp=root/f'tmp/raw/{key}-master.mp3'
    for _ in range(5):
        ff([*pcm,'-i','-','-b:a','160k',temp],y.astype('<f4').tobytes())
        z=decode(temp)
        if abs(z).max()<=.8 and onset(z)<882: break
        if onset(z)>=882:
            y=fit(fade(y[onset(z)-250:]),len(y))
        y*=min(1,.765/abs(z).max())
    assert abs(z).max()<=.8 and onset(z)<882 and len(z)<=n,key
    temp.replace(target)
    print(name,len(z)/rate,rms(z),abs(z).max(),onset(z)/44.1,flush=True)

if __name__=='__main__':
    import sys
    for key in sys.argv[1:] or assets:
        asset=assets[key]
        if 'source' in asset:
            print(key, '->', asset['source'])
            continue
        if 'seconds' in asset:
            for index in range(len(asset['takes'])):
                render_second(key,asset,index)
        else:
            for i,take in enumerate(asset['takes']):
                render(key,take,key if not i else key+str(i+1))
