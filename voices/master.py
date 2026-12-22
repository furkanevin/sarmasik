"""Render selected ElevenLabs takes from tmp/raw. Requires numpy and ffmpeg."""
from pathlib import Path
import subprocess
import json
import numpy as np

root = Path(__file__).resolve().parents[1]
assets = json.loads((root/'voices/flow.json').read_text(encoding='utf8'))['assets']
rate = 44100
pcm = ['-f','f32le','-ar',str(rate),'-ac','1']
def ff(args, data=None):
    return subprocess.run(['ffmpeg','-loglevel','error','-y',*args],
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

if __name__=='__main__':
    for key,asset in assets.items():
        for i,take in enumerate(asset['takes']):
            render(key,take,key if not i else key+str(i+1))
