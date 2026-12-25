import {reel,steady} from './tape-sound.js'
// Vite embeds the recordings in the portable HTML as data URLs.
const urls=import.meta.glob('./fx/*.mp3',{eager:true,query:'?inline',import:'default'})
const bank=new Map()
// Kazançlar, kaydın en gür 100 ms'sinin ölçülen gürlüğünü rolünün hedefine getirir.
const levels={
 // Yakalanış, uyanma, camdaki kadın ve baca (ElevenLabs, voices/eleven.py)
 'bahce-soluk-5':4,
 // Yakalanış, uyanma, camdaki kadın ve baca (ElevenLabs, voices/eleven.py)
 'civi-1':.44,'civi-2':.44,'kadin-adim':.421,'kadin-avuc':.518,'kadin-kay':.429,'kadin-nefes':1.458,'kosu-nefes-1':2.566,'kosu-nefes-2':.891,'sandalye-don':.298,'surun-1':4,'surun-2':1.681,'tahta-kaldir':2.392,'takoz-sok':1.307,'tavan-citir':2.478,'tavan-kir':1.022,'y-bilek':1.417,'y-birak':4,'y-bogaz':2.376,'y-bogul':1.27,'y-cek-1':1.546,'y-cek-2':1.546,'y-cekil':1.209,'y-cinlama':.932,'y-cizme':2.209,'y-dusus':1.026,'y-duvar':1.305,'y-inle':1.557,'y-ip':3.471,'y-irkil':.955,'y-kan':.49,'y-kavra':1.854,'y-merdiven':1.389,'y-omuz':1.417,'y-sap':2.935,'y-savur':1.121,'y-sindir':1.841,'y-tirnak':1.166,'y-uyan':2.355,
 'kaset-tak':.4,'kaset-sar':.32,behind:.14,arkasi:.46,kol:1.641,portre:.29,tirnak:.32,
 whisper:.16,
 valve:.32,drain:.3,page:.54,locked:.5,latch:.5,shut:.34,needle:.32,phone:.31,tape:.36,line:.28,button:.33,step:.39,pick:1.477,tear:.4,hiss:.33,rustle:0.652,fall:.4,
 // Darbeler ve gerilim efektleri
 carpma:.68,'servis-vurus':1.14,'vurus-1':1,'vurus-2':1.15,'tablo-dusus':.69,'cam-el':.88,'dolap-icinden':.68,tepsi:.85,salter:.65,'kok-cigligi':.85,
 // Kapılar, adımlar, eşya
 'dolap-ac':0.623,'dolap-kapat':.38,'dolap-sac-ac':.48,'dolap-sac-kapat':.36,
 'silah-ates':1.12,'silah-bos':.57,'silah-cek':.65,'silah-koy':.49,
 'tambur-tik':.32,'tambur-ac':.68,deklansor:.84,'kart-itis':.66,
 'kapi-ahsap':1.483,'kapi-ahsap-kapan':.6,'kapi-metal':.75,'kapi-metal-kapan':.52,top:.48,'kosu-bos':.85,'adim-ust':1.41,'adim-su':.62,'adim-su2':.7,
 karyola:.52,'sarmasik-cekil':.68,'servis-kol':.85,otomat:.58,role:.55,cokus:.93,'cocuk-gulus':.5,'dolap-kapi':.65,'cekmece-kendi':.45,'tablo-gerilme':.5,
 'boru-inleme':.75,boyun:.6,'cam-tik':.65,'cam-kayma':.4,monitor:.7,'radyo-ara':.56,'pano-kapak':.45,'saat-tik':.4,'sarmasik-kipir':.9,kalp:.4,'fener-ac':.8,'fener-kapa':.75,
 // Ruhlar, açılış sahnesi ve kaçış müziği
 'ruh-surunme':1.512,'ruh-tahta-1':.45,'ruh-tahta-2':.62,'ruh-tahta-3':.62,'ruh-nefes-1':.5,'ruh-nefes-2':.65,'ruh-nefes-3':.58,'ruh-toplan':.65,
 'sin-nefes':.55,'muzik-yanki-giris':.5,'muzik-yanki-kovalama':.42,
 // Bahçıvan ve saklanma
 'bahce-adim-1':.55,'bahce-adim-2':.45,'bahce-adim-3':.55,'bahce-adim-4':.57,'bahce-hali-1':.24,'bahce-hali-2':.28,'bahce-hali-3':.28,'bahce-anahtar-1':.4,'bahce-anahtar-2':.4,
 'bahce-zil':.45,'bahce-kilit':1.05,'bahce-nefes':.4,'bahce-kanca':.75,'bahce-vurus':1.1,'bahce-kes':1.2,'bahce-duvar':.95,'bahce-tahta-1':.56,'bahce-tahta-2':.62,'bahce-tahta-3':1.005,'bahce-tahta-4':.62,'bahce-tahta-5':1.033,'bahce-makas-1':.4,'bahce-makas-2':.42,'bahce-makas-3':.28,'sakla-gir':.45,'sakla-cik':.5,'igne-vur':1,'yara-nefes-1':3.873,'yara-nefes-2':1.891,'yara-nefes-3':1.161,'muzik-bahce':.34,
 // Yakından arayan adam (voices/korku.py)
 'bahce-soluk-1':.588,'bahce-soluk-2':1.012,'bahce-soluk-3':.659,'bahce-soluk-4':1.263,'bahce-kokla-1':2.245,'bahce-kokla-2':.182,'bahce-yutkun-1':.458,'bahce-tut-1':.583,'nefes-ikinci-1':.855,'nefes-ikinci-2':.603,
 // Kulağın dibindekiler ve alttan gelenler
 'nefes-ense':.96,'fisilti-aile':.9,'cocuk-mirilti':.5,sessizlik:.5,uhultu:.22,'su-bosalma':.31,'su-sizinti':.34,
 // 24 Aralık 2026: ChatGPT ile üretilen yeni sesler. Adımların dördü aynı gürlüktedir.
 'adim-ahsap-1':.451,'adim-ahsap-2':.532,'adim-ahsap-3':.403,'adim-ahsap-4':.524,'adim-hali-1':.185,'adim-hali-2':.261,'adim-hali-3':.177,'adim-hali-4':.264,'adim-merdiven-1':.544,'adim-merdiven-2':.605,'adim-merdiven-3':.527,'adim-merdiven-4':.541,'creak':.472,'open':1.464,'sise-kir':1.261,'sise-savur':.429,'fincan':.999,'flas':1.479,'tik-ahsap':1.384,'tik-radyator':2.184,'tik-sac':2.095,'tik-damla':.918}
let ctx,master,ring,ambience,output,back,skull,ev,volume=1
// Finalde ev susar. Yakın sözler ve oyuncunun ses ayarı bu kazançtan bağımsızdır.
export function evSesi(v){ev?.gain.setTargetAtTime(v,ctx.currentTime,v===0?.008:.09)}
export function volumeLevel(value){
 volume=value
 if(output)output.gain.setTargetAtTime(volume,ctx.currentTime,.02)
}

function play(key,volume,rate=1,pan=0,delay=0,out=master){
 const source=ctx.createBufferSource(),gain=ctx.createGain(),position=ctx.createStereoPanner()
 source.buffer=bank.get(key)
 source.loop=key==='room'
 source.playbackRate.value=rate
 gain.gain.value=volume
 position.pan.value=pan
 source.connect(gain).connect(position).connect(out)
 source.start(ctx.currentTime+delay)
 return source
}

function preload(){
 for(const [path,url] of Object.entries(urls)){
  const key=path.slice(5,-4)
  const ready=fetch(url).then(response=>response.arrayBuffer()).then(data=>ctx.decodeAudioData(data))
  pending.set(key,ready)
  ready.then(buffer=>{
   bank.set(key,buffer)
   // Ortam kaydı kendi içinde 5 dB kabarıp iniyordu; kaset izlerken nefes gibi duyuluyordu. Odaların sesi ortam.js'tedir.
   if(key==='room'){steady(buffer);play(key,.05,1,0,0,ambience)}
  }).catch(error=>console.warn(path,error))
 }
}

const pending=new Map()
export function audio(active){
 if(!ctx){
  ctx=new AudioContext()
  master=ctx.createDynamicsCompressor()
  master.threshold.value=-6
  output=ctx.createGain();output.gain.value=volume
  // Bayılan kulağın süzgeci (uyanis.js). Örnekleme hızının yarısında sesi hiç değiştirmez.
  skull=ctx.createBiquadFilter();skull.type='lowpass';skull.Q.value=0;skull.frequency.value=ctx.sampleRate/2
  ev=ctx.createGain();master.connect(skull).connect(ev).connect(output).connect(ctx.destination)
  ambience=ctx.createGain();ambience.connect(master)
  back=ctx.createGain();back.connect(master)
  preload()
 }
 if(active)ctx.resume()
 else ctx.suspend()
 // Oyun durunca yarım kalan söz de durur; sırasını bekleyen duraklamış söz geri dönüşte kıpırdamaz.
 for(const el of live)if(!active){el.cut??=!el.paused;el.pause()}else if(el.cut!==undefined){if(el.cut)el.play().catch(()=>{});delete el.cut}
}

// Oyuncunun kendi adımı: göğüs kamerası yakındadır ama ayak uzakta, adım kısık gelir. Her zeminin dört kaydı var,
// aynısı üst üste çalmaz. soft: halı; Bahçıvan da orada yürüyeni duymaz.
let trod=0
export function foot(speed,stairs,side,soft){
 const kind=soft?'hali':stairs?'merdiven':'ahsap';let i=1+Math.floor(Math.random()*4);if(i===trod)i=i%4+1
 const name='adim-'+kind+'-'+(trod=i);if(!bank.has(name))return
 play(name,(levels[name]??.3)*(.55+.17*Math.min(speed,4))*(.88+.24*Math.random()),.96+Math.random()*.08,side*.13)
}

let ringId=0
export function sfx(name){
 if(!ctx)return
 if(name==='kaset')return reel(ctx,master,pending)
 if(!has(name))return
 if(name==='pick'||name==='phone'){ringId++;ring?.stop();ring=null}
 const id=ringId
 function start(){
  if(name==='phone'&&id!==ringId)return
  if(name==='tape'){
   // Preserve the five-note clue with the sampled music box.
   for(const [i,n] of [220,329.63,311.13,196,164.8].entries())play(name,levels.tape,n/330,0,i*.43)
   return
  }
  const source=play(name,levels[name]??.42)
  if(name==='phone')ring=source
 }
 if(bank.has(name))start()
 else pending.get(name)?.then(start,()=>{})
}

// ── Yeri olan sesler ───────────────────────────────────────────────────────────
// Kulaklar kameradadır. Dosyası olmayan ses sessizce geçer: çağıran ayrıca bakmaz.
const speech=import.meta.glob('./voices/*.mp3',{eager:true,query:'?inline',import:'default'})
const V=['X','Y','Z']
export function listen(cam){
 if(!ctx)return
 const l=ctx.listener,m=cam.matrixWorld.elements,t=ctx.currentTime
 if(!l.positionX){l.setPosition(m[12],m[13],m[14]);l.setOrientation(-m[8],-m[9],-m[10],m[4],m[5],m[6]);return}
 V.forEach((k,i)=>{
  l['position'+k].setTargetAtTime(m[12+i],t,.02)
  l['forward'+k].setTargetAtTime(-m[8+i],t,.02);l['up'+k].setTargetAtTime(m[4+i],t,.02)
 })
}
// at: [x,y,z] ya da boş (kulağın içinde). muffle: duvarın arkası, Hz. out: bağlanacağı yer.
function route(at,{volume=.8,muffle=0,near=1.4,roll=1.15,out=master}={}){
 const gain=ctx.createGain();gain.gain.value=volume
 let tail=gain
 if(muffle){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=muffle;f.Q.value=.4;tail.connect(f);tail=f}
 if(at){
  const p=ctx.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=near;p.rolloffFactor=roll
  V.forEach((k,i)=>{p['position'+k].value=at[i]});tail.connect(p);tail=p
  gain.move=to=>V.forEach((k,i)=>p['position'+k].setTargetAtTime(to[i],ctx.currentTime,.05))
 }
 tail.connect(out);return gain
}
// Sözsüz insan sesleri: mırıltı, ruhlar, çocuk gülüşü. Biri konuşurken geri çekilirler (soz.js).
const wordless=/^(ruh-|cocuk-|fisilti-|bahce-(mirilti|nefes|soluk|kokla|yutkun|tut)|nefes-ikinci|y-sindir)/
const lane=name=>wordless.test(name)?back:master
export function recede(on){back?.gain.setTargetAtTime(on?.3:1,ctx.currentTime,on?.08:.5)}
const has=name=>!!ctx&&!!urls['./fx/'+name+'.mp3']
// Kayıttaki vuruşların saniyeleri, dalganın kendisinden ölçülür: hareket sese uyar, kayıt
// aynı adla yenilenirse kendiliğinden yeni vuruşlara geçer. Kayıt hazır değilse plan kullanılır.
const pulse=new Map()
export function beats(name,plan){
 const b=bank.get(name);if(!b)return plan
 if(!pulse.has(b)){
  const d=b.getChannelData(0),n=Math.round(b.sampleRate/100),raw=[]
  for(let i=0;i+n<=d.length;i+=n){let e=0;for(let j=i;j<i+n;j++)e+=d[j]*d[j];raw.push(Math.sqrt(e/n))}
  const env=raw.map((v,i)=>(v+(raw[i-1]??0)+(raw[i+1]??0))/3),top=Math.max(...env),out=[]
  let low=0
  env.forEach((v,i)=>{
   low=Math.min(low,v);const t=i/100
   if(v>.24*top&&v>low+.16*top&&(!out.length||t-out.at(-1)>.16)){out.push(t);low=v}
   else if(out.length&&t-out.at(-1)<.16)low=v
  })
  pulse.set(b,out)
 }
 const t=pulse.get(b);return t.length>=(plan?.length??1)?t:plan
}
export const heard=[]
let sonBahce=0
export const bahceDuyuluyor=()=>!!ctx&&ctx.currentTime<sonBahce
export function at(name,pos,{rate=1,delay=0,...o}={}){
 if(import.meta.env.DEV){heard.push(name);if(heard.length>400)heard.shift()}
 if(!has(name))return false
 const out=route(pos,{...o,out:lane(name),volume:(o.volume??.8)*(levels[name]??.42)})
 let s=null,dead=false
 const go=()=>{
  if(dead)return
  s=ctx.createBufferSource();s.buffer=bank.get(name);s.playbackRate.value=rate
  s.connect(out);s.start(ctx.currentTime+delay)
  if(/^(bahce-|cam-el|nefes-ense|snip|servis-vurus|kol$)/.test(name))sonBahce=Math.max(sonBahce,ctx.currentTime+delay+s.buffer.duration/rate)
 }
 if(bank.has(name))go();else pending.get(name)?.then(go,()=>{})
 // Kaynak yürüyorsa ses de onunla yürür.
 return {move:to=>out.move?.(to),stop(){dead=true;out.gain.setTargetAtTime(0,ctx.currentTime,.06);s?.stop(ctx.currentTime+.4)}}
}
// Bahçıvan'ın ağırlığıyla esneyen döşeme: arkasına bakmadan önceki tek uyarı ve merdiveni (captive.js, gardener.js).
// Beş kaydı var, aynısı üst üste çalmaz.
let plank=0
export function creak(pos,{rate=1,...o}={}){
 plank=(plank+Math.floor(4*Math.random()))%5+1
 return at('bahce-tahta-'+plank,pos,{...o,rate:rate*(.95+.1*Math.random())})
}
// Sürekli ses. volume(0) sesi susturur ama döngüyü kaybetmez.
export function loop(name,pos,o={}){
 let gain,source,want=o.volume??0,dead=false;const level=levels[name]??.42
 function begin(){
  if(dead||gain||!bank.has(name))return
  gain=route(pos,{...o,out:lane(name),volume:0});source=ctx.createBufferSource()
  source.buffer=bank.get(name);source.loop=true;source.playbackRate.value=o.rate??1
  source.connect(gain);source.start(0,(o.offset??0)%source.buffer.duration);set(want,.2)
 }
 function set(v,time=.25){
  want=v
  if(!gain){if(v>0&&has(name)){bank.has(name)?begin():pending.get(name)?.then(begin,()=>{})}return}
  gain.gain.setTargetAtTime(v*level,ctx.currentTime,time)
 }
 return {volume:set,get level(){return want},move:to=>gain?.move?.(to),
  stop(){dead=true;if(gain){gain.gain.setTargetAtTime(0,ctx.currentTime,.15);source.stop(ctx.currentTime+1)}}}
}
// Darbeden önceki sessizlik: ortam sesi çekilir, sonra ağır ağır döner.
let quiet=0
export function duck(seconds=2,depth=.08){
 if(!ctx)return
 const g=ambience.gain,t=ctx.currentTime
 quiet=Math.max(quiet,t+seconds)
 g.cancelScheduledValues(t);g.setTargetAtTime(depth,t,.18);g.setTargetAtTime(1,quiet,.9)
}
// Bütün ev hz'in üstünü kaybeder; 0 geri verir. inner: gövdenin içinden gelen ses (kalp) süzgeçten geçmez.
export function veil(hz=0){if(skull)skull.frequency.setTargetAtTime(hz||ctx.sampleRate/2,ctx.currentTime,.05)}
export const inner=()=>ctx?{ctx,out:output}:null
// Tek bir insan sesi kaydı. Oyun bunu doğrudan çağırmaz: sözler sıraya soz.js'te girer. Kayıt yoksa null.
const live=new Set()
const speechLevels={
 // Bahçıvan'ın yeni sesi (ElevenLabs, voices/eleven.py)
 'bahce-ara-1':2.04,'bahce-ara-2':2.11,'bahce-ara-3':1.56,'bahce-ara-4':1.64,'bahce-cam-1':1.56,'bahce-gordu-1':1.34,'bahce-gordu-2':2.73,'bahce-gordu-3':1.6,'bahce-kayip-1':1.03,'bahce-kayip-2':1.82,'bahce-kok-1':.99,'bahce-kulak-1':3,'bahce-kulak-2':1.21,'bahce-mirilti-2':.39,'bahce-mirilti-3':1.31,'bahce-mirilti-4':2.24,'bahce-mirilti-5':.73,'bahce-mirilti-6':.3,'bahce-mirilti-7':.85,'bahce-sakli-1':2.09,'bahce-vurdu-1':.85,'bahce-yedi-1':2.06,'bahce-yedi-2':1.37,'bahce-yem-1':1.95,
 'olay-son-1':.95,'olay-son-2':.96,'olay-son-3':1,'olay-son-4':.9,'olay-son-5':.98,'olay-son-6':1,
 'olay-son-7':.98,'olay-son-8':1.02,'olay-son-9':1,'olay-son-10':1.01,'olay-son-11':.84,
 'olay-mesaj':.92,'olay-mesaj-son':.96,'olay-mektup-2':1.05,'olay-kim':1.34,'olay-neden':1.2,'olay-sekiz':1.45,
 'olay-amca':.93,'olay-teyze':1,
 // Bahçıvan'ın 24 Aralık'ta eklenen sözleri kısık kayıtlardır; burada eskilerin gürlüğüne gelir.
 'bahce-gordu-4':1.59,'bahce-gordu-5':1.48,'bahce-gordu-6':1.9,'bahce-gordu-7':2.53,'bahce-gordu-8':2.04,'bahce-gordu-9':2.16,'bahce-gordu-10':1.77,'bahce-gordu-11':1.68,'bahce-gordu-12':1.48,'bahce-gordu-13':1.64,'bahce-gordu-14':1.44,'bahce-gordu-15':1.7,'bahce-ara-5':1.84,'bahce-ara-6':1.53,'bahce-ara-7':1.3,'bahce-iz-1':1.78,'bahce-iz-2':1.91,'bahce-kayip-3':1.39,'bahce-kayip-4':1.5,'bahce-sakli-2':1.79,'bahce-sakli-3':1.51,'bahce-yem-2':2.2,
 'bahce-son-1':1.15,'bahce-sardim-1':1.85,'bahce-vuruldu-1':1.64,'bahce-vuruldu-2':.78,
 'kaset-1':.82,'kaset-3':.75,'kaset-5':1.7,'kaset-7':.9,
 'olay-arkani':1.45,'olay-yedi':1.5,'olay-say':.75,'olay-radyo':.86
}
// 1994'ün el kamerası: küçük mikrofon tizi ve bası keser, bant biraz sertleştirir. Kayıtlar temizdir.
function camcorder(to){
 const low=ctx.createBiquadFilter(),mid=ctx.createBiquadFilter(),top=ctx.createBiquadFilter(),tape=ctx.createWaveShaper()
 low.type='highpass';low.frequency.value=210;mid.type='peaking';mid.frequency.value=1500;mid.Q.value=.8;mid.gain.value=4;top.type='lowpass';top.frequency.value=3700
 tape.curve=Float32Array.from({length:257},(_,i)=>{const v=i/128-1;return Math.tanh(1.9*v)/Math.tanh(1.9)})
 low.connect(mid).connect(tape).connect(top).connect(to);return low
}
// line: ahize. Ev seslerinin sıkıştırıcısından geçmez.
export function take(name,{pos,volume=.8,line=false,...o}={}){
 if(import.meta.env.DEV)heard.push(name)
 const url=speech['./voices/'+name+'.mp3']
 if(!url||!ctx)return null
 const el=new Audio(url),level=speechLevels[name]??1,gain=route(pos,{...o,volume:0,out:line?output:lane(name)});let want=volume
 const set=(v,time)=>gain.gain.setTargetAtTime(v*level,ctx.currentTime,time)
 const src=ctx.createMediaElementSource(el);name.startsWith('kaset-')?src.connect(camcorder(gain)):src.connect(gain)
 el.onended=el.onerror=()=>live.delete(el)
 return {el,name,move:to=>gain.move?.(to),
  volume(v){want=v;set(v,.06)},
  // from: kaydın saniyesi. Verilmezse olduğu yerden.
  play(from){if(from!==undefined&&Math.abs(el.currentTime-from)>.02)el.currentTime=from;live.add(el);set(want,.008);el.play().catch(()=>{})},
  // Önce kısılır; kaydı, kulak artık duymazken soz.js durdurur.
  fade(){set(0,.03)},pause(){live.delete(el);el.pause()},drop(){live.delete(el);el.pause();gain.disconnect()}}
}
export const context=()=>ctx?{ctx,out:ambience}:null
export const clip=name=>bank.get(name)??null
// Bütün sözler aynı kapıdan geçer (soz.js).
export {voice} from './soz.js'
