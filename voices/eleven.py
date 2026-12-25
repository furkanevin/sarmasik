# 25 Aralık 2026 akşam kayıtları (ElevenLabs, ChatGPT bağlayıcısıyla). Ham dosyalar tmp/yeni altındadır.
# Yalnız kesit alır ve gürlük payı hesaplar: filtre, perde, yankı, katman YOK. python -X utf8 voices/eleven.py
import subprocess,json,os,re,glob,numpy as np
HAM='tmp/yeni/';SR=44100
# Çok nefesli uzun kayıtlardan alınan kesit [sn, sn]; yazmayan kayıt baş ve son sessizliği atılıp bütün alınır.
KES={'fx/bahce-soluk-3':(0,4.72),'fx/bahce-soluk-4':(0,4.62),'fx/yara-nefes-1':(0,2.72),'fx/yara-nefes-2':(3.30,5.02),'fx/yara-nefes-3':(0,2.74),'fx/kosu-nefes-1':(0,4.18),'fx/kosu-nefes-2':(0,3.40),
 'fx/y-irkil':(1.70,2.40),'fx/y-bogul':(0,3.52),'fx/y-inle':(2.86,3.62),'fx/y-cekil':(1.10,4.30),'fx/y-sindir':(0,4.05),'fx/y-uyan':(0,3.12)}
AD={'voices/olay-neden-1':None,'voices/olay-neden-3':None,'voices/olay-neden-2':'voices/olay-neden'}
# Oyundaki en gür 100 ms (dBFS, gürlük payından sonra). Darbe, kavrama, nefes, uzak ayrıntı.
HEDEF=[(r'y-(sap|duvar|dusus)$',-8.5),(r'y-(omuz|savur|tirnak|birak|bilek)$',-11.5),(r'tavan-kir$',-9),(r'y-(kavra|cek-\d|bogaz|ip|merdiven)$',-14),(r'y-(irkil|inle|bogul|cekil|uyan)$',-14.5),(r'nefes-ikinci',-24),(r'(yara|kosu)-nefes',-21),(r'y-sindir',-25),(r'bahce-(soluk|kokla|tut)',-19.5),(r'bahce-yutkun',-22),(r'y-cinlama',-27),(r'y-cizme',-17),(r'y-kan',-26),(r'kadin-(avuc)',-15),(r'kadin-',-20),(r'(civi|tahta|takoz|tavan-citir)',-17),(r'surun',-20),(r'sandalye',-27)]
def oku(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
def l100(a):
 n=SR//10
 if len(a)<n:a=np.pad(a,(0,n-len(a)))
 c=np.cumsum(np.concatenate([[0],a.astype(np.float64)**2]));return 10*np.log10(max(1e-12,(c[n:]-c[:-n]).max()/n))
def yaz(f,a):
 p=subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-codec:a','libmp3lame','-b:a','160k',f],input=a.astype(np.float32).tobytes());assert p.returncode==0
pay={'fx':{},'voices':{}};liste=[]
# Yaralı oyuncunun soluğunun ardından gelen, onun olmayan soluk: Bahçıvan'ın kendi nefesinden iki kesit.
EK=[('fx/bahce-soluk-2',(1.32,2.80),'fx/nefes-ikinci-1'),('fx/bahce-soluk-2',(2.95,4.60),'fx/nefes-ikinci-2')]
for f,ek in [(f,None) for f in sorted(glob.glob(HAM+'**/*.mp3',recursive=True))]+[(HAM+a+'.mp3',(k,h)) for a,k,h in EK]:
 ad=os.path.relpath(f,HAM).replace(os.sep,'/')[:-4];hedef=AD.get(ad,ad)
 if ek:hedef=ek[1]
 if not hedef:continue
 a=oku(f)
 if ek or ad in KES:b,s=ek[0] if ek else KES[ad];a=a[int(b*SR):int(s*SR)]
 e=np.sqrt(np.convolve(a**2,np.ones(441)/441,'same'));i=np.where(e>max(.0010,np.abs(a).max()*.010))[0]
 if not len(i):print('SESSİZ',ad);continue
 # Darbe hemen başlasın, soluk kendi yumuşaklığıyla.
 on=300 if re.search(r'y-|tavan|civi',ad) else 1400;a=a[max(0,i[0]-on):min(len(a),i[-1]+4800)];n=len(a);r=min(220,n//8);q=min(2600,n//4);a[:r]*=np.linspace(0,1,r);a[-q:]*=np.linspace(1,0,q)**1.5
 # Tepe -1,5 dB'yi aşan kayıt bütün olarak kısılır.
 pk=np.abs(a).max();a*=min(1,.84/pk);d,k=hedef.split('/');L=l100(a);yaz(hedef+'.mp3',a);liste.append((hedef,n/SR,L))
 t=next((h for p,h in HEDEF if re.search(p,k)),None) if d=='fx' else None
 if d=='fx':pay['fx'][k]=round(min(4,10**((t-L)/20)),3) if t is not None else None
 else:pay['voices'][k]=round(min(3,10**(((-19 if 'mirilti' in k else -15.5 if k=='olay-neden' else -12.5)-L)/20)),2)
json.dump(pay,open('tmp/pay.json','w'),indent=1);print(len(liste),'kayıt',[k for k,v in pay['fx'].items() if v is None],[ (k,v) for k,v in pay['fx'].items() if v and v>=4])
