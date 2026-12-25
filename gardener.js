import * as T from 'three'
import {ROOMS} from './layout.js'
import {navigation,roomAt,carpet,heightAt} from './gardener-nav.js'
import {soz} from './soz.js'
import {gardenerBody,cutting,distanceToStrike,knocked,REACH} from './gardener-body.js'
import * as sound from './sound.js'
import {best} from './gorus.js'

// Evin sahibi. Elektrik gelince saat işler; dolunca servis kapısından ya da merdivenden girer.
// Oyuncunun yerini bilmez: yalnız gördüğünü, duyduğunu ve hatırladığını kullanır.
//  yok → uyari → giris → devriye → suphe → kovalama → arama → cekilme, araya vurus, toparlanma ve sersem girer.
// tutsak: oyuncu üst katta bağlı; gövdeyi captive.js yürütür (custody), sonra eve bırakır (free).
export const RULES={
 first:240,second:300,last:6,warn:30,key:6,visit:100,again:[150,210],after:32,
 // Koşan oyuncu 3,95, yürüyen 1,86 m/sn: kovalama ikisinin arasındadır.
 walk:1.2,curious:1.7,hurry:2,chase:2.7,most:2.9,slow:.6,
 // Görüş (m): çıplak göz, fener açıkken, karanlıkta kıpırdamayan
 cone:.96,see:9,torch:13,dark:3.5,
 // Kulak (m, yürünen yol): tahta ve halı
 run:9,walk_:4,softRun:4.5,phone:12,lure:14,dolap:4.5,
 // Kovalarken kapalı kapıda geçen süre (sn): kolu zorlar, omuz atar, açar. Cam kapının kanadı ağırdır.
 force:1.62,glass:1.05,calm:.2,
 // Devriyede omzunun üstünden bakışın arası (sn)
 back:[7,12],
 search:12,rest:2.5,tired:.65
}
// İlk av: oyuncu hiç yakalanmadıysa (captive.js, count) RULES'un üstüne bunlar geçer, ilk yakalanışla
// birlikte bütünüyle kalkar. Güçlüdür ama hile yapmaz: yerini bilmediği oyuncuyu ancak bıraktığı izden
// bulur; önce durur, havayı koklar, sonra o izi adım adım yürür. Her üstünlüğün duyulan bir belirtisi var.
export const HUNT={
 first:170,second:45,hold:9,visit:Infinity,
 walk:1.45,curious:2.05,hurry:2.6,chase:3.4,most:3.4,tired:0,
 cone:1.12,see:11,torch:16,dark:4.5,
 run:13,walk_:6,softRun:7,phone:16,dolap:8,
 force:1.35,glass:.95,search:9,
 // İz: süresi (sn), burnunun yettiği uzaklık (m), izde yürüyüşü, durup kokladığı süre, iki koklama arası (m).
 // Çiftlerin ilki ziyaretin başı, ikincisi ağırlaştığı zaman; harden: bu geçişin saniyeleri.
 trail:[34,85],nose:[1,2.6],track:[2.15,2.6],sniff:[1.35,.95],every:[6,10],harden:[25,150],
 // Saklanma yeri: ilkinde uzakta durur, koklar, ağır yürür; oyuncuya çıkıp koşacak zaman kalır.
 // gap: durduğu uzaklık, wait: kokladığı süre, creep: son adımların hızı, reach: eğilip çekene dek, find: kokuyu bulma payı.
 den:[{gap:2.6,wait:2.1,creep:1,reach:1.2,find:.7},{gap:1.5,wait:1.1,creep:1.6,reach:.8,find:.95}]
}
const FIERCE={...RULES,...HUNT}
const {sin,cos,atan2,hypot,min,max,abs,PI}=Math,lerp=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
const wrap=a=>atan2(sin(a),cos(a)),pick=l=>l[Math.floor(Math.random()*l.length)],any=(a,b)=>a+(b-a)*Math.random()
const SERVICE={id:'F',at:[10.5,-17.1],yaw:-PI/2,out:[10.98,-17.1],say:'Pompa tarafında anahtar sesi',near:['F','C','E','B6']}
const STAIRS={id:'A',at:[-2.8,-4.2],yaw:0,out:[-2.8,-5.12],say:'Merdiven tarafında anahtar sesi',near:['A','B1','D']}
const PHONES=[[2.888,-11.47],[-8.69,-16.17],[-.09,-24.95]],TVS={B2:[-10.4,-8.62],B6:[10.4,-23.9]},RADIO=[-7.07,-26.4]
const LINES={
 'bahce-ara-1':'Buralarda bir yerdesin.','bahce-ara-2':'Halıya basmışsın. Akıllıca.','bahce-ara-3':'Işığın duvara vuruyor.','bahce-ara-4':'Çıkarsan canını yakmam. Çok yakmam.',
 'bahce-gordu-1':'Hah. Oradasın.','bahce-gordu-2':'Kıpırdama. Düzgün keseyim.','bahce-gordu-3':'Koşma, ter kokuyorsun.',
 'bahce-kayip-1':'Neyse. Kökler bulur seni.','bahce-kayip-2':'Acelem yok benim.','bahce-yem-1':'Kim açtı bunu?','bahce-sakli-1':'Orası küçük gelmiyor mu sana?',
 'bahce-gordu-4':'Buldum seni.','bahce-gordu-5':'Uzatma. Budarım.','bahce-gordu-6':'Gözüm sende.','bahce-gordu-7':'Yine sen.','bahce-gordu-8':'Bu sefer kaçırmam.',
 'bahce-gordu-9':'Koş. Anahtarlar bende.','bahce-gordu-10':'Kaçan dal eğri büyür.','bahce-gordu-11':'Yorulursun. Kökler yorulmaz.',
 'bahce-gordu-12':'Titreme. Elim kayar.','bahce-gordu-13':'Aferin. Öyle dur.','bahce-gordu-14':'Yerlere damlatmışsın.','bahce-gordu-15':'Işığı kapat. Uyuyorlar.',
 'bahce-ara-5':'Nefesini duyuyorum.','bahce-ara-6':'Saklan. Gece uzun.','bahce-ara-7':'Bu evin her köşesini bilirim.','bahce-iz-1':'Buradan geçmişsin.','bahce-iz-2':'Korkunca başka kokuyorsun.',
 'bahce-kayip-3':'Nereye gideceksin ki?','bahce-kayip-4':'Dışarısı da benim bahçem.','bahce-sakli-2':'Çık. Karanlıkta çürürsün.','bahce-sakli-3':'Ayakkabın görünüyor.','bahce-yem-2':'Açık bırakma demiştim.',
 'bahce-vurdu-1':'Bu ilk budama.','bahce-kok-1':'Köküme mi dokundun?','bahce-cam-1':'O kapı bana kapanmaz.',
 'bahce-sardim-1':'Kesilen dal sarılır. Kıpırdama.','bahce-vuruldu-1':'Yaşlı ağaç bir kurşunla devrilmez.'}

// Hangi durumda ne der. Bir söz, o durumun bütün sözleri söylenmeden yinelenmez. ILK: o durumda ağzından ilk çıkan.
const WORDS={
 gordu:['bahce-gordu-1','bahce-gordu-4','bahce-gordu-5','bahce-gordu-6'],yine:['bahce-gordu-7','bahce-gordu-8'],
 kos:['bahce-gordu-3','bahce-gordu-9','bahce-gordu-10','bahce-gordu-11'],dur:['bahce-gordu-2','bahce-gordu-12','bahce-gordu-13'],
 kan:['bahce-gordu-14'],isik:['bahce-gordu-15'],
 ara:['bahce-ara-1','bahce-ara-4','bahce-ara-5','bahce-ara-6','bahce-ara-7'],iz:['bahce-iz-1','bahce-iz-2','bahce-ara-1'],
 kayip:['bahce-kayip-1','bahce-kayip-2','bahce-kayip-3','bahce-kayip-4'],sakli:['bahce-sakli-1','bahce-sakli-2','bahce-sakli-3'],yem:['bahce-yem-1','bahce-yem-2']}
const ILK={sakli:'bahce-sakli-1',yem:'bahce-yem-1'}

// İlk izleyiş: açık televizyon onun için yemdir ve kaseti ilk kez izleyeni hep yarıda bırakıyordu. Kaset bir kez
// sonuna varana dek, oyuncu ekranın odasındayken Bahçıvan gelmez; evdeyse ve oyuncu onu görmüyorsa sessizce çıkar.
// Kovalayan, arayan ya da oyuncuyu gören bırakmaz. budget: bütün oyunda en çok bu kadar saniye; after: kaset bitince
// ailenin göründüğü sahne için pay; back: sonra gelişine en az bu kadar kalır. Kökten sonra hiç geçmez.
export const FIRST={budget:170,after:40,back:20}

// g: stage (main.js) ve antre, blockers, hide, wound, close (açık ekranları kapatır).
export function gardener(g){
 const {scene,P,power,torch,puzzle,extras,events,doors,glassDoor,glass,layout,parts,upper,walk,cabinet,say,dirty,antre,blockers,hide,wound,close,captive}=g
 const S=puzzle.state,nav=navigation({antre,walk,pillars:layout.pillars,blockers,doors,glassDoor})
 const music=sound.loop('muzik-bahce',null),breath=sound.loop('bahce-nefes',[0,1.6,0],{near:1.1,roll:1.4})
 let body=null,state='yok',clock=0,dt=0,left=Infinity,stage=0,visits=0,home=false,enabled=true,sealed=false
 // Geçerli değerler. İlk yakalanışa dek HUNT ile, sonra yalnız R.
 let R=RULES,fierce=false
 const hunting=()=>!!captive&&!captive.count&&!sealed
 const heat=()=>smooth(visit,...HUNT.harden),mid=([a,b])=>lerp(a,b,heat())
 let warned=false,entry=null,held=0,bell=0,lampAt=0,visit=0,t=0,since=0,met=false,looked=0,near=Infinity
 // Kendisi
 const me={x:0,z:0,yaw:0,v:0,want:0,path:null,i:0,goal:null,door:null,look:0,turn:0,bend:0,prune:0,tuck:0,stuck:0,plan:0,fast:false,slow:0,lunge:0,sway:0,daze:null,sniff:0,nose:0,hurt:null}
 // Bildikleri: son görülen yer, duyulanlar, gezilen odalar
 const mind={meter:0,sees:false,lost:9,last:null,way:[0,0],guess:false,heard:[],rooms:{},kind:'',far:0,spot:null,check:null,dwell:0,carpet:false,lure:null,calm:0,grace:0,plan:0,miss:0,row:null,open:null,peek:false,back:9,tell:false,glance:false}
 const far=(x,z)=>hypot(me.x-x,me.z-z)
 // Üst kattaki sahne. puppet: {y, visible, lamp}. Sahne yokken null; o zaman evin kuralları geçer.
 let puppet=null
 const level=()=>puppet?puppet.y:heightAt(me.x,me.z)
 // Oyuncu üst kattaki odadaysa arada döşeme var: aynı x,z yakın demek değildir.
 const apart=()=>P.up&&!puppet?hypot(far(P.x,P.z),2.9)+4:far(P.x,P.z)

 // ── Ses ve söz ──────────────────────────────────────────────────────────────────
 let voice=null,spoke=-99,song=12
 // said: bu turda söylenenler, ever: bir kez bile söylenenler, sights: oyuncuyu kaçıncı görüşü.
 const said=new Set(),ever=new Set();let last=null,sights=0
 function words(...kinds){
  const first=ILK[kinds[0]];if(first&&!ever.has(first))return first
  const all=kinds.flatMap(k=>WORDS[k]);let l=all.filter(n=>!said.has(n)&&n!==last)
  if(!l.length){for(const n of all)said.delete(n);l=all.filter(n=>n!==last)}
  return pick(l.length?l:all)
 }
 // Seni gördüğü anın sözü: koşuyor musun, donup kaldın mı, yaralı mısın, ışığın açık mı, daha önce kaçtın mı.
 function greet(){
  const v=was.v??0,k=v>2.6?['kos']:near<4.5&&v<.6?['dur']:['gordu']
  if(sights++&&k[0]!=='dur')k.push('yine')
  if(wound.hurt>0&&!ever.has('bahce-gordu-14'))k.push('kan')
  if(torch.on&&k[0]!=='kos'&&!ever.has('bahce-gordu-15'))k.push('isik')
  return words(...k)
 }
 const muffled=()=>puppet?puppet.visible?0:900:!P.up&&nav.sight(P.x,P.z,me.x,me.z)?0:near<6?1150:720
 const noise=(name,o={})=>sound.at(name,[me.x,(o.y??.1)+level(),me.z],{near:1.9,roll:1.05,muffle:muffled(),...o})
 // Söz yalnız duyulacak kadar yakındaysa söylenir; arası gap saniyeden kısa olmaz. Başka söz varsa kimin susacağına soz.js bakar.
 // Yüzü görülene kadar altyazıda adı yoktur.
 function speak(name,gap=11){
  if(pause||clock-spoke<gap||near>13)return false
  said.add(name);ever.add(name);last=name
  spoke=clock;voice=sound.voice(name,{pos:()=>[me.x,1.62+level(),me.z],volume:1,near:2.3,muffle:muffled(),ad:met||captive?.count?'Bahçıvan':'Ses',satir:LINES[name]??[]});return true
 }
 // Torba bitmeden aynı kayıt dönmez. İlk beş notayı bölmeyiz.
 const tune='bahce-mirilti'
 let bag=[],melody=0,cutAt=0,listenUntil=0
 function hum(options,search=false){
  if(!bag.length)bag=[1,2,3,4,5,6,7]
  const pool=bag.filter(i=>i!==melody),fav=pool.filter(i=>(i===4||i===7)===search)
  const n=!melody?1:pick(fav.length&&Math.random()<.78?fav:pool)
  const v=sound.voice(n===1?tune:tune+'-'+n,options)
  if(v){
   if(!melody)say('Biri beş nota mırıldanıyor.',2600)
   melody=n;bag.splice(bag.indexOf(n),1)
  }
  return v
 }
 function murmur(){
  if(near>14||clock-spoke<7||voice||pause||air||mind.tell||me.door)return
  const split=melody&&Math.random()<1/3
  voice=hum({pos:[me.x,1.6+level(),me.z],volume:.85,near:2.1,muffle:muffled()},state==='arama')
  if(voice){spoke=clock;cutAt=split?any(.38,.61):0}
 }
 const repeatFree=(base,n)=>{
  let prev=0
  return ()=>{prev=(prev+Math.floor(Math.random()*(prev?n-1:n)))%n+1;return base+prev}
 }
 const nextBreath=repeatFree('bahce-soluk-',4),nextSniff=repeatFree('bahce-kokla-',2)
 let pause=null,air=null,nextAir=0,tried=null,lastAir='',footfall=null,keysound=null
 const searching=()=>state==='arama'||state==='suphe'||!!mind.spot
 function exhale(name,closer=false){
  air?.fx?.stop()
  const rate=any(.94,1.04),len=(sound.clip(name)?.duration??(name.includes('soluk')?3:1.25))/rate
  const fx=noise(name,{y:1.55,near:closer?1.7:1.12,roll:1.2,volume:closer?1.15:.93,rate})
  air={fx:fx||null,end:clock+len,closer};lastAir=name;nextAir=air.end+any(.42,2.38)
 }
 function hush(){
  voice?.stop();voice=null;cutAt=listenUntil=0
  air?.fx?.stop();air=pause=null
  if(footfall)footfall.stop();if(keysound)keysound.stop();footfall=keysound=null
 }
 // Durduğu sırada gözleri açık kalır. Oyuncu çıkarsa sessizlik de bozulur.
 function listening(){
  const s=hide.settled?hide.spot:null
  if(!s||near>3.4)tried=null
  if(pause){
   if(pause.s!==s||state==='sersem'||mind.spot||!home){hush();return false}
   if(clock<pause.end)return true
   pause=null
   if(Math.random()<.65)exhale(nextBreath(),true)
   else nextAir=clock+any(2,4)
  }
  if(!['arama','devriye','suphe'].includes(state)||me.door||mind.tell||mind.sees||mind.spot||mind.trail?.den?.sure)return false
  if(s&&s!==tried&&near<2&&nav.sight(me.x,me.z,...s.out)){
   tried=s
   if(Math.random()<.48){
    hush();exhale('bahce-tut-1')
    pause={s,end:air.end+any(2,3.5)}
    return true
   }
  }
  if(cutAt&&voice?.name.startsWith(tune)&&voice.progress>=cutAt){
   hush();listenUntil=clock+any(1.12,2.35)
  }
  if(clock<listenUntil)return true
  if(state!=='suphe'&&(song-=dt)<=0){song=any(19,34);murmur()}
  return false
 }
 function breathing(){
  if(air&&clock>=air.end)air=null
  if(air){
   const mouth=body.eye(eye);mouth.y-=.07
   if(air.closer)mouth.lerp(cam.position,.61)
   air.fx?.move(mouth.toArray())
  }
  if(!searching()||near>=5||pause||air||voice||clock<nextAir||clock<listenUntil)return
  const n=Math.random()
  exhale(n<.13&&lastAir!=='bahce-yutkun-1'?'bahce-yutkun-1':n<.35?nextSniff():nextBreath())
 }

 // ── Yürümek ─────────────────────────────────────────────────────────────────────
 function go(x,z,speed,reach=1.6){
  me.want=speed;me.goal=[x,z];me.plan=0
  const p=nav.path(me.x,me.z,x,z,{reach})
  me.path=p?.pts??null;me.i=p&&far(...p.pts[0])>.3?0:1;return p
 }
 const stop=()=>{me.want=0;me.path=me.goal=null}
 const arrived=()=>!me.path||me.i>=me.path.length
 // Yolun önündeki kapalı kapı ve ona kalan mesafe
 function ahead(){
  let x=me.x,z=me.z,run=0
  for(let i=me.i;i<me.path.length&&run<2.2;i++){
   const [a,b]=me.path[i],l=hypot(a-x,b-z)
   for(const f of nav.leaves){
    if(nav.passed(f)&&(f.id!=='A-B1'||f.t===1))continue
    const u=f.x?x:z,w=f.x?a:b;if((u-f.at)*(w-f.at)>0||u===w)continue
    const q=(f.at-u)/(w-u),v=f.x?z+(b-z)*q:x+(a-x)*q
    if(abs(v-f.d.c)<f.d.w/2+.1)return {f,d:run+l*q,side:(u-f.at)*f.swing>0}
   }
   run+=l;x=a;z=b
  }
  return null
 }
 function operate(f){
  const d=me.door,was=d.t,glazed=f.id==='A-B1',at=[f.x?f.at:f.d.c,1.1,f.x?f.d.c:f.at];d.t+=dt
  const cross=s=>was<s&&d.t>=s,shake=v=>{if(glazed)parts.door.forEach((l,i)=>{l.rotation.y=(i?1:-1)*.007*abs(v)});else doors[f.id].force(v,min(1,abs(v)*1.3))}
  me.turn=atan2(at[0]-me.x,at[2]-me.z)
  if(!f.open&&f.t===0&&me.fast&&!d.go){
   // Önce kolu iki kez zorlar, sonra omuz atar; oyuncu bunu arkasından duyar.
   const T1=glazed?R.glass:R.force,hit=T1-.16,o={near:2.4,roll:.85,muffle:muffled()}
   if(cross(.12))sound.at('kol',at,{...o,volume:1})
   if(cross(.68)&&!glazed)sound.at('kol',at,{...o,volume:1,rate:.9})
   if(cross(hit-.12))noise('bahce-anahtar-2',{y:1,volume:.6})
   if(cross(hit)){me.lunge=1;sound.at('servis-vurus',at,{...o,volume:.62,rate:1.12});noise('bahce-duvar',{y:1.2,volume:.5})}
   shake(d.t<hit?sin(d.t*31)*max(0,sin(d.t*5.6))*.9:2.2*Math.exp(-(d.t-hit)*16))
   if(d.t>=T1){d.go=true;shake(0);glazed?glassDoor.toggle():doors[f.id].toggle({rate:1.25});noise('bahce-anahtar-1',{y:1,volume:.35})}
  }else if(!f.open&&me.fast){
   // Yüzüne kapanan kanadı yetişirse tutar; yetişemezse kapanmasını bekler, baştan zorlar.
   if(f.t>.8&&far(at[0],at[2])<.8)glazed?glassDoor.toggle():doors[f.id].toggle({rate:1});else{d.t=0;d.go=false}
  }else if(!f.open&&d.t>R.calm){d.t=0;glazed?glassDoor.toggle():doors[f.id].toggle({rate:1.1});noise('bahce-anahtar-1',{y:1,volume:.35})}
  // Kanat ona doğru açılıyorsa çekerken geriler.
  if(f.open&&d.side&&far(at[0],at[2])<1.36){
   const x=me.x-sin(me.yaw)*1.5*dt,z=me.z-cos(me.yaw)*1.5*dt;if(nav.fits(x,z)){me.x=x;me.z=z;d.step=.7}else d.step=0
  }else d.step=0
  if(nav.passed(f)&&(!glazed||f.t===1)){me.door=null;if(me.goal)go(...me.goal,me.want)}
 }
 // Eşikte dururken üstüne kapanan kanadı koluyla tutar.
 function guard(){
  for(const f of nav.leaves)if(!f.open&&f.t>0&&me.x>f.shut[0]-.24&&me.x<f.shut[1]+.24&&me.z>f.shut[2]-.24&&me.z<f.shut[3]+.24)f.id==='A-B1'?glassDoor.toggle():doors[f.id].toggle({rate:1})
 }
 function move(){
  guard()
  let want=me.want
  if(me.path&&!arrived()&&want){
   if(me.door){operate(me.door.f);want=me.door?.step??0}
   else{
    const a=ahead(),keep=me.fast&&a?.f.t===0?a.f.id==='A-B1'?.92:.68:a?.side?1.46:.62
    if(a&&a.d<keep){me.door={f:a.f,t:0,side:a.side};want=0}
    else if(a&&a.d<keep+.5)want=min(want,1.4)
   }
  }else want=me.push??0
  if(me.slow>0)want*=R.slow
  let aim=null
  if(want&&!me.push&&!me.door){
   const [a,b]=me.path[me.i];aim=atan2(a-me.x,b-me.z)
   want*=max(.3,cos(min(1.3,abs(wrap(aim-me.yaw)))))
  }
  // Yürüyüş aynı hızı aynı sönümle izler: adım fazı ile yer değiştirme ayrılmaz.
  me.gait=want;me.v=T.MathUtils.damp(me.v,want,11,dt);if(me.v<.001)me.v=0
  let run=me.push?0:me.v*dt,walked=0
  while(run>1e-5&&me.path&&!arrived()&&!me.door){
   const [a,b]=me.path[me.i],l=hypot(a-me.x,b-me.z)
   if(l<.06){me.i++;continue}
   const s=min(run,l);let x=me.x+(a-me.x)/l*s,z=me.z+(b-me.z)/l*s
   // Köşeye sürtünce duvar boyunca kayar.
   if(!nav.fits(x,z)&&nav.fits(me.x,me.z)){
    const side=[[me.x+Math.sign(a-me.x)*s,me.z],[me.x,me.z+Math.sign(b-me.z)*s]].sort((p,q)=>hypot(p[0]-a,p[1]-b)-hypot(q[0]-a,q[1]-b)).find(p=>nav.fits(...p))
    if(!side){me.stuck+=.2;break}
    ;[x,z]=side
   }
   me.x=x;me.z=z;run-=s;walked+=s
  }
  if(want>.3&&!me.push&&!me.door&&walked<me.v*dt*.25)me.stuck+=dt;else me.stuck=max(0,me.stuck-dt)
  if(me.stuck>.6&&me.goal){me.stuck=0;const p=go(...me.goal,me.want);if(!p)stop()}
  const face=aim??me.turn,d=wrap(face-me.yaw),rate=me.fast?7.5:aim===null?2.4:4.6
  me.yaw=wrap(me.yaw+T.MathUtils.clamp(d*9*dt,-rate*dt,rate*dt));if(aim!==null)me.turn=me.yaw
 }

 // Sahnede yürüyüş: verilen noktalardan düz geçer, evin ızgarasına ve kapılarına bakmaz.
 function drift(){
  let aim=null,want=0
  while(me.path&&!arrived()&&far(...me.path[me.i])<.07)me.i++
  if(me.path&&!arrived()){const [a,b]=me.path[me.i];aim=atan2(a-me.x,b-me.z);want=me.want*max(.2,cos(min(1.4,abs(wrap(aim-me.yaw)))))}
  me.gait=want;me.v=T.MathUtils.damp(me.v,want,11,dt);if(me.v<.001)me.v=0
  if(aim!==null){const [a,b]=me.path[me.i],l=far(a,b),s=min(l,me.v*dt);me.x+=(a-me.x)/l*s;me.z+=(b-me.z)/l*s}
  const d=wrap((aim??me.turn)-me.yaw),rate=aim===null?2.4:4.6;me.yaw=wrap(me.yaw+T.MathUtils.clamp(d*9*dt,-rate*dt,rate*dt));if(aim!==null)me.turn=me.yaw
 }

 // ── Duyular ─────────────────────────────────────────────────────────────────────
 // Kaynağı ve ölçeği belli bir ses. Uzaktan gelenin yeri tam seçilmez.
 function listen(x,z,r,kind){
  if(P.up)return
  if(!home||['giris','vurus','toparlanma','sersem','tutsak'].includes(state)||hypot(x-me.x,z-me.z)>r)return
  // Kırılan cam yalnız aklı başka yerdeyken oyalar.
  if(kind==='cam'&&(state==='kovalama'||mind.sees))return
  const d=nav.reach(me.x,me.z,x,z,r);if(d>r)return
  const e=min(1.4,d*.09),a=any(0,6.3),at=nav.near(x+e*cos(a),z+e*sin(a),2)??[x,z]
  mind.heard.push({room:roomAt(x,z),t:clock,w:kind==='adim'?1:1.6});if(mind.heard.length>12)mind.heard.shift()
  mind.carpet=carpet(x,z)
  if(state==='kovalama'){if(!mind.sees&&mind.lost>1&&!mind.spot){mind.last=at;mind.guess=false;go(...at,me.want)}return}
  if(state==='cekilme'&&kind==='adim'&&d>4)return
  // Koklarken ya da izdeyken hafif bir ses onu izden ayırmaz.
  if(mind.trail&&kind==='adim')return
  // Yemin başına giderken uzaktaki tek adıma dönmez.
  if(mind.kind==='yem'&&kind==='adim'&&d>3)return
  suspect(at[0],at[1],kind,d<5&&kind==='kosu'||kind==='cam'||kind==='silah')
 }
 // ── İz ──────────────────────────────────────────────────────────────────────────
 // Oyuncunun gerçekten yürüdüğü noktalar. Yalnız ilk avda ve yalnız koklayınca okunur.
 const crumbs=[];let dens=0
 function shed(){
  if(P.up||hide.active)return
  const l=crumbs.at(-1);if(l&&hypot(l.x-P.x,l.z-P.z)<.4){l.t=clock;return}
  crumbs.push({x:P.x,z:P.z,t:clock});if(crumbs.length>420){crumbs.shift();if(mind.past>=0)mind.past--;if(mind.trail)mind.trail.i=max(0,mind.trail.i-1)}
 }
 // Burnunun yettiği yerdeki en taze iz. after: bundan öncekiler çoktan bakıldı.
 function scent(x,z,r,after=-1){
  let best=-1;const old=clock-mid(R.trail)
  for(let i=crumbs.length-1;i>after&&crumbs[i].t>old;i--){const c=crumbs[i];if(hypot(c.x-x,c.z-z)<r&&nav.sight(x,z,c.x,c.z)){best=i;break}}
  return best
 }
 // Durur, havayı koklar; sonra izi baştan sona yürür. i: sıradaki iz.
 function follow(i){
  enter('arama');me.fast=false;mind.check=null;mind.points=[];mind.dwell=0;stop()
  mind.trail={i,wait:mid(R.sniff),run:0,next:any(...R.every),den:null};snuffle()
 }
 function snuffle(){
  me.nose=1;if(near<5)exhale(nextSniff());else noise('nefes-ense',{y:1.6,volume:1.25,rate:1.22})
  if(Math.random()<.4)speak(words('iz'),14)
 }
 function track(){
  const q=mind.trail,s=hide.active?hide.spot:null
  if(q.den){den(q);return}
  if(q.wait>0){q.wait-=dt;me.look=.55*sin(t*2.6);if(q.wait<=0){me.nose=0;me.look=0;q.run=0;q.next=any(...R.every)}return}
  // İz saklanma yerinin önünde bitiyorsa orada durur.
  const end=q.i>=crumbs.length-1,c=crumbs[min(q.i,crumbs.length-1)]
  if(s&&far(...s.out)<4.2&&(nav.sight(me.x,me.z,...s.out)||far(...s.out)<2)&&crumbs.length-1-q.i<16){
   const k=R.den[min(dens,1)];mind.trail.den={s,k,t:0,step:0,sure:Math.random()<k.find};stop();return
  }
  if(!c||clock-c.t>mid(R.trail)||end&&far(c.x,c.z)<.9){
   // İz soğudu ya da burada bitti: çevresine bakar, sonra devriyeye döner.
   mind.past=q.i;mind.trail=null;t=0;mind.points=(nav.posts[roomAt(me.x,me.z)]??[]).filter(p=>far(...p)>1).sort(()=>Math.random()-.5).slice(0,1);return
  }
  me.look=.34*sin(t*2.1);me.bow=.10
  if(!me.path||arrived()||(q.plan=(q.plan??0)-dt)<=0){
   // Yaklaşık bir adım ilerideki ize yürür: kestirme bilmez, oyuncunun geçtiği yerden geçer.
   while(q.i<crumbs.length-1&&far(crumbs[q.i].x,crumbs[q.i].z)<1.1)q.i++
   q.plan=.5;const n=crumbs[q.i];if(!go(n.x,n.z,mid(R.track),1)){q.i=min(crumbs.length-1,q.i+3);if(q.i===crumbs.length-1&&(q.fail=(q.fail??0)+1)>3){mind.trail=null;patrol()}}
  }
  q.run+=me.v*dt;if(q.run>q.next){stop();q.wait=mid(R.sniff);snuffle()}
 }
 // Saklanan oyuncunun önü: durur, koklar, söyler, ağır ağır gelir, eğilir ve çeker. Bu arada çıkıp kaçılabilir.
 function den(q){
  const o=q.den,{s,k}=o;o.t+=dt
  if(hide.spot!==s){
   // Çıktı: kapağı ya da hışırtıyı duyar, son bastığı yere bakar.
   me.nose=0;dens++;mind.trail=null;if(mind.open){hide.door(mind.open,false);mind.open=null}mind.last=[...s.out];enter('kovalama');me.fast=true;mind.lost=1;mind.guess=true;mind.plan=0;mind.grace=dens===1?.9:.35;since=clock;return
  }
  if(o.step===0){
   // Saklandığı yere gap kadar kala durur.
   if(far(...s.stand)>k.gap&&o.t<6){if(!me.path||arrived()){if(!go(...s.stand,mid(R.track),1))o.t=9}return}
   stop();me.turn=atan2(s.at[0]-me.x,s.at[2]-me.z);o.step=1;o.t=0;snuffle();return
  }
  if(o.step===1){
   me.turn=atan2(s.at[0]-me.x,s.at[2]-me.z);me.look=.4*sin(o.t*2.4)
   if(o.t>k.wait*.5&&!mind.said){mind.said=true;spoke=-99;speak(words(o.sure?'sakli':'kayip'),0)}
   if(o.t<k.wait)return
   me.nose=0;me.look=0;o.t=0
   // Kokuyu ayıramadı: döner gider.
   if(!o.sure){dens++;mind.said=false;mind.past=crumbs.length-1;mind.nose=clock+14;patrol();return}
   o.step=2;return
  }
  if(o.step===2){
   if(far(...s.stand)>.32&&o.t<6){if(!me.path||arrived()){if(!go(...s.stand,k.creep,.8))o.t=9}else me.want=k.creep;return}
   stop();o.step=3;o.t=0;return
  }
  me.turn=atan2(s.at[0]-me.x,s.at[2]-me.z);me.bow=s.door===undefined?1:o.t>k.reach*.6?.3:0
  if(o.t>k.reach*.35&&s.door!==undefined&&!mind.open){mind.open=s;hide.door(s,true)}
  if(o.t>.25&&!o.hook){o.hook=true;noise('bahce-kanca',{y:.6,volume:.8})}
  if(o.t>k.reach){dens++;mind.trail=null;drag(s)}
 }
 const was={x:0,z:0,step:0,call:0,phone:null,tv:null,play:false,clack:0}
 // Oyuncunun yaralı soluğunun hemen ardından, arada bir, onun olmayan bir soluk.
 const second=repeatFree('nefes-ikinci-',2),lateStep=repeatFree('bahce-adim-',4)
 const behindEar=()=>cam.localToWorld(target.set(-.11,.08,.24)).toArray()
 let echoAt=0,heardBreath=0
 const interrupted=()=>events.active||extras.kaset.playing||extras.calls.active
 function answer(){
  if(!wound.hurt||wound.down){echoAt=0;heardBreath=wound.breaths;return}
  if(wound.breaths!==heardBreath){heardBreath=wound.breaths;if(Math.random()<.38)echoAt=clock+.5}
  if(echoAt&&clock>=echoAt){
   echoAt=0
   if(!interrupted()&&!pause&&!grip&&!wound.asleep)sound.at(second(),behindEar(),{volume:.52})
  }
 }
 // Sesin yönü adımın kesildiği anda sabitlenir. Dönüp bakarsa kalan sesler de gelmez.
 let walking=0,afterStep=null,again=any(80,150),stepsHeard=0,surely=false
 function follower(reading){
  if(!S.power)return
  again-=dt
  const busy=reading||interrupted()||hide.active||P.up||wound.down||wound.asleep||sealed||me.stage||
   ['kovalama','vurus','toparlanma','tutsak'].includes(state)
  if(busy||home&&body.group.visible&&((P.x-me.x)*sin(P.yaw)+(P.z-me.z)*cos(P.yaw)>-.35)){
   walking=0;afterStep=null;return
  }
  if(was.speed>.3&&was.speed<6){walking+=dt;afterStep=null;return}
  if(walking>=6&&again<=0&&(surely||Math.random()<.32))afterStep={yaw:P.yaw+any(-.22,.22),at:clock+any(.3,.5),part:0}
  walking=0
  const a=afterStep
  if(!a)return
  if(cos(P.yaw-a.yaw)<.15){afterStep=null;return}
  if(clock<a.at)return
  const at=(d,h)=>[P.x+sin(a.yaw)*d,P.h+h,P.z+cos(a.yaw)*d]
  if(a.part===2){sound.at('nefes-ense',at(.32,1.51),{volume:.28});afterStep=null;return}
  sound.at(lateStep(),at(a.part?1.16:any(2.5,4),.08),{near:1.7,volume:a.part?.36:.42,rate:any(.87,.97)})
  if(a.part===0&&++stepsHeard<3){again=any(80,150);afterStep=null;return}
  if(!a.part){stepsHeard=0;again=any(240,330)}
  a.at=clock+(a.part?.48:.84);a.part++
 }
 const counts=()=>[S.vine,S.feed,S.drain,S.curtain,S.wrong,S.root,cabinet.open,parts.drawer.map(d=>d.userData.motion.open).join(),puzzle.lock.active,S.shears,S.turned].map(String)
 let old=null,leafs=null
 const SCALE=[7,10,10,14,99,99,5,4,2,3,6],KIND=['kes','vana','vana','kes','kok','kok','dolap','cekmece','','','kilit']
 function ears(){
  // Ayak sesi: tahtada ve fayansta duyulur, halıda yürüyüş sessizdir.
  const s=hypot(P.x-was.x,P.z-was.z);was.x=P.x;was.z=P.z
  const v=s/dt;was.speed=v;was.v=v<6?lerp(was.v??0,v,min(1,dt*8)):0
  was.step-=dt;if(was.v>2.5)was.step=min(was.step,.34)
  if(!hide.active&&!P.up&&was.v>.7&&was.step<=0){
   const soft=carpet(P.x,P.z),run=was.v>2.5,r=run?soft?R.softRun:R.run:soft?0:R.walk_
   was.step=run?.34:.52;if(r)listen(P.x,P.z,r,run?'kosu':'adim')
  }
  if(hide.clack!==was.clack){was.clack=hide.clack;const s=hide.spot;if(s)listen(...s.out,R.dolap,'dolap')}
  const now=counts();if(old)now.forEach((v,i)=>{if(v!==old[i])listen(P.x,P.z,SCALE[i],KIND[i])});old=now
  const open=nav.leaves.map(f=>f.open);if(leafs)open.forEach((v,i)=>{const f=nav.leaves[i];if(v!==leafs[i]&&me.door?.f!==f)listen(f.x?f.at:f.d.c,f.x?f.d.c:f.at,8,'kapi')});leafs=open
  // Telefon görüşmesi: ahizenin başında, açık kaldığı sürece.
  const c=extras.calls.active
  if(c){if(!was.phone)was.phone=PHONES.slice().sort((a,b)=>hypot(a[0]-P.x,a[1]-P.z)-hypot(b[0]-P.x,b[1]-P.z))[0];if((was.call-=dt)<=0){was.call=1.6;listen(...was.phone,R.phone,'telefon')}}
  else was.phone=null
  const tv=extras.kaset.playing;if(tv&&!was.play)was.tv=hypot(P.x-TVS.B2[0],P.z-TVS.B2[1])<hypot(P.x-TVS.B6[0],P.z-TVS.B6[1])?'B2':'B6';was.play=tv
 }
 // Açık unutulmuş alet: gidip kapatır.
 // İlk izleyiş sürüyor mu? Her karede bir kez sorulur.
 let spent=0,tail=0,first=false
 function watching(){
  const k=extras.kaset,here=P.room==='B2'||P.room==='B6',old=first
  if(stage===3||wound.down||captive?.up)first=false
  else if(k.playing&&!k.finished&&here&&spent<FIRST.budget){spent+=dt;first=true}
  else if(old&&k.finished===1&&tail<FIRST.after&&here&&(tail<4||events.active==='kaset-son')){tail+=dt;first=true}
  else first=false
  if(old&&!first&&!home&&stage!==3){left=max(left,FIRST.back);if(left>R.key){entry=null;if(state==='uyari')state='yok'}}
  if(first&&home&&(['devriye','suphe','cekilme'].includes(state)&&mind.lost>4||state==='arama'&&(mind.trail||mind.lost>10))&&!mind.sees&&mind.meter<.2&&!me.door&&near>3.4&&!nav.sight(P.x,P.z,me.x,me.z,true)){
   sound.at('kapi-metal-kapan',[10.9,1.1,-17.1],{volume:.8,near:3,roll:.7,muffle:P.room==='F'?0:700});mind.trail=null;me.nose=0;gone(FIRST.back)
  }
  return first
 }
 // Yolu uzun yem her karede aranmaz: saniyede dört kez yeter.
 let asked=0
 function lure(){
  const all=[];if(was.play&&!first)all.push({kind:'tv',at:TVS[was.tv]});if(extras.tuned)all.push({kind:'radyo',at:RADIO})
  if(!all.length||clock<asked)return null
  asked=clock+.25
  for(const l of all){if(hypot(l.at[0]-me.x,l.at[1]-me.z)<R.lure&&nav.reach(me.x,me.z,...l.at,R.lure)<R.lure)return l}
  return null
 }
 const running=l=>l.kind==='tv'?extras.kaset.playing:extras.tuned
 function eyes(){
  const d=far(P.x,P.z)
  if(state==='sersem'){mind.sees=false;mind.meter=0;mind.lost+=dt;mind.seenAt=null;return d}
  const dark=power.at(P.room)<.35&&!torch.on,still=P.still>.6
  const range=torch.on?R.torch:dark&&still?R.dark:R.see
  const off=abs(wrap(atan2(P.x-me.x,P.z-me.z)-me.yaw-me.look)),clearly=hide.active||P.up||d>range?0:nav.sight(me.x,me.z,P.x,P.z)
  const touch=d<1.15&&clearly&&!mind.peek
  mind.sees=!!clearly&&(off<R.cone||!!touch)&&abs(heightAt(P.x,P.z)-heightAt(me.x,me.z))<2.9
  if(mind.sees){
   // Fark etmek uzaklıkla uzar; kenardan ve camın ardından yavaş.
   const q=d/range,rate=lerp(6.5,.62,smooth(q,.12,.92))*(off>.6?.6:1)*(still?.7:1.1)*clearly*(1+.1*min(4,visits-1))*(mind.glance?P.still>.3?.09:.7:1)
   mind.meter=min(1,mind.meter+dt*rate)
   mind.way=[lerp(mind.way[0],(P.x-(mind.seenAt?.[0]??P.x))/dt,min(1,dt*5)),lerp(mind.way[1],(P.z-(mind.seenAt?.[1]??P.z))/dt,min(1,dt*5))]
   mind.seenAt=[P.x,P.z];mind.lost=0
  }else{mind.meter=max(0,mind.meter-dt*(state==='kovalama'?0:.3));mind.lost+=dt;mind.seenAt=null}
  return d
 }
 // Fener ışığının vurduğu yer: kendisini değil ışığını görür.
 function glow(){
  if(!torch.on||mind.sees||hide.active||P.up||clock<mind.calm)return null
  let l=0;const s=-sin(P.yaw),c=-cos(P.yaw)
  while(l<8&&nav.sight(P.x,P.z,P.x+s*(l+.4),P.z+c*(l+.4)))l+=.4
  const x=P.x+s*l,z=P.z+c*l,d=far(x,z)
  if(l<1||d>9||abs(wrap(atan2(x-me.x,z-me.z)-me.yaw-me.look))>R.cone||!nav.sight(me.x,me.z,x,z))return null
  return [x,z]
 }

 // ── Kararlar ────────────────────────────────────────────────────────────────────
 function enter(s){
  if(s==='kovalama'||s==='vurus')listenUntil=0
  // Çıkarken geri dönenin dışarı adımı biter, şişe ona yine işler; kanadı uzaklaşınca kapanır (think).
  if(state==='cekilme'&&s!==state&&entry){me.push=null;entry.gone=undefined;entry.shut=false}
  state=s;t=0;mind.peek=mind.tell=mind.glance=false;mind.revisit=mind.row=mind.trail=null;me.nose=0
  if(mind.open){hide.door(mind.open,false);mind.open=null}
 }
 function suspect(x,z,kind,hurry=false){
  const again=state==='suphe'&&t<1.2;enter('suphe');mind.kind=kind;mind.dwell=0;mind.check=null
  me.fast=false;mind.pause=again?0:any(.45,.85);mind.at=[x,z];mind.speed=hurry?R.hurry:R.curious
  stop();me.turn=atan2(x-me.x,z-me.z)
 }
 function chase(){
  const fresh=state!=='kovalama';enter('kovalama');me.fast=true;mind.last=[P.x,P.z];mind.guess=false;mind.spot=null;mind.plan=0;mind.meter=1
  if(fresh){if(clock-(mind.quit??-99)>6)since=clock;speak(greet(),5)}
 }
 // Uzayan kovalamada o da yorulur: altıncı saniyeden sonra adımı ağırlaşır.
 const pace=()=>min(R.most,R.chase+.05*(visits-1)+(stage===3?.05:0))-R.tired*smooth(clock-since,6,11)
 function search(){
  mind.quit=clock;enter('arama');me.fast=false;mind.guess=false;mind.points=[];mind.dwell=0
  const from=mind.last??[me.x,me.z]
  // İlk avda gözden kaybettiği yerde durur, koklar ve izi sürer.
  if(fierce){const i=max(scent(...from,2.6),scent(me.x,me.z,3.2));if(i>=0){follow(max(0,i));return}}
  if(!rows(...from)&&revisit())return
  // Atölyede kaybettiyse rastgele iki dolabı açıp bakar. Hangisinde olduğunu bilmez.
  if(rows(...from)){lookInside();return}
  // Yakındaki boş bir saklanma yerine eğilip bakabilir. Oyuncu oradaysa görmemiştir: yanında durur, geçer.
  const spots=hide.spots.filter(s=>s.door===undefined).map(s=>({s,d:nav.reach(...from,...s.stand,6)})).filter(q=>q.d<6).sort((a,b)=>a.d-b.d),empty=spots.filter(q=>q.s!==hide.spot)
  mind.check=empty.length&&Math.random()<min(.55,.2+.1*visits)?empty[0].s:null
  const room=nav.posts[roomAt(...from)]??[];mind.points=room.filter(p=>hypot(p[0]-from[0],p[1]-from[1])>1&&!(sealed&&p[1]>-5)).sort(()=>Math.random()-.5).slice(0,3)
  if(spots[0]&&spots[0].s===hide.spot&&Math.random()<.7)mind.points.unshift([...spots[0].s.stand])
  me.turn=me.yaw+any(-1,1)
  speak(mind.carpet&&carpet(...from)&&last!=='bahce-ara-2'?'bahce-ara-2':words('ara'),9)
 }
 // Son bilinen yer atölyenin içi ya da oraya açılan bir eşik mi
 function rows(x,z){
  const {x:[a,b],z:[c,d]}=ROOMS.C;if(x>a&&x<b&&z>c&&z<d)return true
  if(x<a-1.1||x>b||z<c-1.1||z>d+1.1)return false
  const [u,v]=mind.way;return u*((a+b)/2-x)+v*((c+d)/2-z)>.5
 }
 function lookInside(){enter('arama');me.fast=false;mind.check=null;mind.points=[];mind.dwell=0;mind.row=hide.spots.filter(s=>s.door!==undefined).sort(()=>Math.random()-.5).slice(0,2);stop();speak(words('ara'),7)}
 function patrol(){mind.spared=false;enter('devriye');me.fast=false;mind.back=max(mind.back,any(4,8));mind.kind='';mind.check=mind.spot=null;mind.dwell=0;stop()}
 // Oyuncunun ilerlediği bulmacanın odaları ve son gürültüler ağır basar.
 function choose(){
  const task=stage===3?S.key?{B1:1.8,C:1.4,F:1.2}:{E:1.7,F:1.5,B1:1.2,C:1.2}:!S.shears?{C:2.6,B1:1.5,B3:1.2,B4:1.2,D:1.3}:!S.vine||S.feed?{C:2.8,F:1.7}:!S.drain?{F:3,C:1.6}:{E:2.4,F:1.7,B3:1.2}
  let best=null,top=-1
  for(const id in ROOMS){
   if(!nav.posts[id].length||id==='A'&&(sealed||S.key)||id==='E'&&stage<2&&!S.shears)continue
   const [x,z]=nav.posts[id][0],d=far(x,z);let w=task[id]??1
   for(const n of mind.heard)if(n.room===id)w+=n.w*Math.exp(-(clock-n.t)/45)
   w*=any(.55,1.45)/(1+d*.07);if(clock-(mind.rooms[id]??-999)<45)w*=.18
   if(mind.far>clock&&mind.last)w*=min(1,hypot(x-mind.last[0],z-mind.last[1])/(stage===3?14:9))**(stage===3?4:2)
   if(w>top){top=w;best=id}
  }
  mind.rooms[best]=clock;mind.room=best;mind.queue=nav.posts[best].slice().sort(()=>Math.random()-.5).slice(0,Math.random()<.45?1:2)
 }
 const sweep=(k=1)=>{me.look=.85*k*sin(t*1.15+me.x)*min(1,t)}
 const inside=()=>home&&(me.z>-5.62&&me.x<3.98&&hypot(me.x,me.z)<9)
 const leaving=()=>visit>R.visit&&stage!==3

 function think(){
  t+=dt;mind.grace-=dt;me.bow=0
  if(entry&&!entry.shut&&state!=='giris'&&state!=='cekilme'&&far(...entry.at)>.9){entry.shut=true;swing(entry,0)}
  const d=eyes(),busy=['vurus','toparlanma','giris','sersem'].includes(state)
  if(me.slow>0&&state!=='sersem')me.slow-=dt
  // Kapı kapandı ve anahtar döndü: evde işi kalmadı, cama gider.
  const safe=sealed&&P.room==='A'
  if(safe&&(state==='kovalama'||state==='suphe'&&(S.turned||mind.kind==='goz')||state==='arama'))patrol()
  if(!busy&&!wound.down&&!safe){
   if(mind.meter>=1&&mind.sees&&state!=='kovalama'&&mind.grace<=0){chase()}
   else if(mind.sees&&mind.meter>.38&&(state==='devriye'||state==='arama'||state==='cekilme')){suspect(P.x,P.z,'goz')}
   else if(state==='devriye'||state==='suphe'&&mind.kind!=='yem'&&t>1.4){
    const l=mind.meter<.2&&lure()
    if(l){enter('suphe');mind.kind='yem';mind.lure=l;mind.pause=.7;mind.at=l.at;mind.speed=1.5;stop();me.turn=atan2(l.at[0]-me.x,l.at[1]-me.z)}
    else if(state==='devriye'&&(mind.beam=(mind.beam??0)-dt)<=0){mind.beam=.3;const b=glow();if(b){mind.calm=clock+14;suspect(...b,'isik');speak('bahce-ara-3')}}
   }
  }
  if(listening()){me.gait=me.v=0;return}
  STATES[state]?.(d);me.bend=T.MathUtils.damp(me.bend,me.bow,5,dt)
 }
 // Oyuncunun ondan uzaklaşma hızı. Yürüyerek kaçana hamle yetişir, koşana yetişmez.
 const fleeing=()=>{const a=atan2(P.x-me.x,P.z-me.z);return mind.way[0]*sin(a)+mind.way[1]*cos(a)}
 // Açık duran oyuncu: hamle bittiğinde kancanın yetişeceği yerdeyse vurur.
 function strikes(d){
  if(!mind.sees||mind.grace>0||wound.down||me.door||heightAt(me.x,me.z)>.3!==heightAt(P.x,P.z)>.3)return false
  const a=atan2(P.x-me.x,P.z-me.z);if(abs(wrap(a-me.yaw))>.55||nav.sight(me.x,me.z,P.x,P.z)<1)return false
  const v=fleeing(),go=min(REACH,max(0,d+max(0,v)*.55-.62));let free=0
  // Arada eşya varsa boşa savurmaz, dolaşır.
  while(free<go&&nav.fits(me.x+sin(a)*(free+.05),me.z+cos(a)*(free+.05)))free+=.05
  if(d-free>1.12)return false
  return d<2.35&&d+v*.8-go<1.02||d<.8
 }
 // Yürürken arada bir omzunun üstünden arkasına bakar. Yarım saniye önce susar ve ağırlaşır:
 // peşinden gelen oyuncunun durup sinmesi için. Bakarken gerçekten arkasını görür.
 function behind(){
  if(!me.path||arrived()||me.door){if(mind.tell){mind.tell=mind.glance=false;mind.back=any(...R.back)}return false}
  mind.back-=dt
  if(!mind.tell){
   if(mind.back>.5)return false
   if(nav.narrow(me.x,me.z)||nav.leaves.some(f=>far(f.x?f.at:f.d.c,f.x?f.d.c:f.at)<1.2)){mind.back=.5;return false}
   mind.tell=true;mind.side=Math.random()<.5?-1:1;mind.base=me.want;song=max(song,4)
   if(voice?.name.startsWith(tune)){voice.stop();voice=null;cutAt=0}
   // Ağırlaşan basış kısılmaz, döşeme esner: üst kattakiyle aynı uyarı. Halının altında boğuk kalır.
   const soft=carpet(me.x,me.z);sound.creak([me.x,.05+level(),me.z],{volume:soft?.45:.6,near:1.9,roll:1.05,muffle:muffled()||(soft?1100:0)})
  }
  me.want=mind.base*(mind.back>0?.45:.3);const u=-mind.back
  if(u<0){me.look=T.MathUtils.damp(me.look,0,5,dt);return true}
  mind.glance=u<1.35;me.look=T.MathUtils.damp(me.look,mind.glance?mind.side*2.35:0,mind.glance?9:7,dt)
  if(u>1.8){mind.tell=mind.glance=false;mind.back=any(...R.back);me.want=mind.base;me.look=0}
  return true
 }
 // Dolap sırası: önüne gelir, kapağı açar, içeri bakar. O sırada sırtı odaya dönüktür.
 function lockers(){
  const s=mind.row[0]
  if(!s){mind.row=null;t=R.search+1;return}
  if(!mind.dwell&&far(...s.stand)>.3&&arrived()&&!go(...s.stand,1.5,.6)){mind.row.shift();return}
  if(me.path&&!arrived()){me.look=.3*sin(t*1.7);return}
  if(me.path)stop()
  mind.dwell+=dt;me.turn=-PI/2;me.look=0
  if(mind.dwell>.6&&!mind.open){mind.open=s;hide.door(s,true)}
  mind.peek=mind.dwell>.5;me.bow=mind.dwell>.95&&mind.dwell<2.1?.3:0
  if(hide.spot===s&&mind.dwell>1.5){drag(s);return}
  if(mind.dwell>2.3){hide.door(s,false);mind.open=null;mind.peek=false;mind.dwell=0;mind.row.shift()}
 }
 const STATES={
  // Şişe ya da ok. Sendelerken göremez, duyamaz, vuramaz.
  sersem(){
   const z=me.daze;me.look=0
   {const [x,y,dx,dy,len]=z.path,l=knocked(t,len);me.x=x+dx*l;me.z=y+dy*l}
   if(z.line&&t>3.1){z.line=false;spoke=-99;speak('bahce-vuruldu-1',0)}
   if(t<z.sec)return
   me.slow=z.slow??0
   if(sealed)patrol()
   else if(z.hunt&&mind.last&&!z.kneel){enter('kovalama');me.fast=true;mind.guess=true;mind.lost=.7;mind.plan=0}
   else{mind.last=null;search()}
  },
  giris(){
   // Kapıdan birkaç adım içeri; ilk hedefi olduğu yerden seçer.
   if(t>1.5&&!entry.shut){entry.shut=true;swing(entry,0)}
   if(t>.55&&!me.path&&t<1.2){const p=entry.id==='F'?[8.6,-17.2]:[-2.8,1.9];go(...p,R.walk)}
   if(t>2.2&&(arrived()||t>9||mind.meter>=1)){
    if(stage===3&&!sealed){speak('bahce-kok-1',0);const r=nav.near(1.4,-17.3,1.5);suspect(...(r??[1.4,-17.3]),'kok')}
    else patrol()
   }
  },
  devriye(){
   if(sealed){watch();return}
   if(leaving()){retreat();return}
   // Oyuncunun geçtiği yerden geçerken izi alır.
   if(fierce&&clock>(mind.nose??0)&&(mind.whiff=(mind.whiff??0)-dt)<=0){mind.whiff=.4;const i=scent(me.x,me.z,mid(R.nose),mind.past??-1);if(i>=0){follow(i);return}}
   if(!me.path&&!mind.dwell){
    if(!mind.queue?.length)choose()
    const p=mind.queue.shift();if(!go(...p,R.walk*(1+.04*min(4,visits))*(fierce?1+.2*heat():1))){mind.queue=[];return}
    me.look=0
   }
   // Tam bakacakken vardıysa bakış da belirtisi de bozulur: yarım kalan belirti beklemenin ardından bakışa dönmesin.
   if(me.path&&arrived()){if(mind.tell){mind.tell=mind.glance=false;mind.back=any(...R.back)}stop();mind.dwell=any(2,3.6)*(1-.08*min(4,visits));t=0;me.turn=me.yaw+any(-1.4,1.4)}
   if(mind.dwell>0){sweep();if((mind.dwell-=dt)<=0){mind.dwell=0;me.look=0}}
   else if(behind())return
   else me.look=T.MathUtils.damp(me.look,.22*sin(clock*.9),4,dt)
  },
  suphe(){
   if(mind.pause>0){mind.pause-=dt;me.look=T.MathUtils.clamp(wrap(me.turn-me.yaw),-1,1);if(mind.pause<=0){me.look=0;if(!go(...mind.at,mind.speed))patrol()}return}
   if(mind.kind==='yem'&&!running(mind.lure)&&mind.dwell<2.5){patrol();return}
   if(!arrived()){me.look=.25*sin(clock*1.6);if(t>28)patrol();return}
   if(me.path)stop()
   mind.dwell+=dt
   if(mind.kind==='yem'){
    me.look=0;const l=mind.lure;me.turn=l.kind==='radyo'?PI:l.at[0]<0?-PI/2:PI/2
    if(mind.dwell>1&&!mind.said){mind.said=true;speak(words('yem'),4)}
    if(mind.dwell>1.7&&mind.dwell<3)me.bow=.35
    if(mind.dwell>2.5&&running(l)){l.kind==='tv'?extras.kaset.toggle():extras.untune();sound.at('button',[l.at[0],1,l.at[1]],{volume:.5,muffle:muffled()})}
    if(mind.dwell>5.2){mind.said=false;patrol()}
    return
   }
   me.look=.95*sin(mind.dwell*1.5);if(mind.dwell>2&&!mind.turned){mind.turned=true;me.turn=me.yaw+pick([-1.9,1.9])}
   if(mind.dwell>4.2&&mind.kind==='dolap'&&clock-(mind.quit??-99)<30&&rows(me.x,me.z)){mind.turned=false;lookInside();return}
   if(mind.dwell>4.2){mind.turned=false;if(leaving())retreat();else patrol()}
  },
  kovalama(d){
   me.look=0;me.want=pace()
   // Girerken gördüyse eğilip çeker.
   if(mind.spot){
    if(!hide.active){mind.last=[...mind.spot.out];mind.spot=null;mind.lost=1;return}
    const s=mind.spot;if(!mind.dwell&&far(...s.stand)>.8&&arrived()&&!go(...s.stand,pace(),.8)){mind.spot=null;return}
    if(!arrived()&&far(...s.stand)>.3)return
    stop();me.turn=atan2(s.at[0]-me.x,s.at[2]-me.z);mind.dwell+=dt
    me.bow=s.door===undefined?1:mind.dwell>.9?.3:0
    if(mind.dwell>.5&&s.door!==undefined&&!mind.open){mind.open=s;hide.door(s,true)}
    if(mind.dwell>.35&&!mind.said){mind.said=true;speak(words('sakli'),2);noise('bahce-kanca',{y:.6,volume:.8})}
    if(mind.dwell>1.5)drag(s)
    return
   }
   if(strikes(d)){strike(d);return}
   // Dibine kadar gelmişse üstüne yürümez, ona döner.
   if(mind.sees&&(d<.95||arrived()&&d<1.8)){me.path=null;me.turn=atan2(P.x-me.x,P.z-me.z);mind.last=[P.x,P.z];if((mind.plan-=dt)<=0&&d>.95){mind.plan=.4;go(...mind.last,pace(),2.4)}return}
   // Köşeyi dönenin ardından bir an daha bilir; sonra yalnız son gördüğü yere gider.
   if(mind.sees||mind.lost<.6&&!hide.active){mind.last=[P.x,P.z];mind.guess=false}
   if((mind.plan-=dt)<=0){mind.plan=mind.sees?.2:.45;if(!go(...mind.last,pace(),2.4)&&mind.lost>1.5){search();return}}
   if(far(...mind.last)<.55||arrived()&&!mind.sees){
    if(mind.sees)return
    const [a,b]=mind.way,v=hypot(a,b)
    if(!mind.guess&&v>.8){
     // Gittiği yöne bir adım daha: ilk açıklıktan öteye bakar.
     mind.guess=true;const p=nav.near(mind.last[0]+a/v*2.2,mind.last[1]+b/v*2.2,1.4)
     if(p&&nav.reach(me.x,me.z,...p,5)<5){mind.last=p;mind.plan=0;return}
    }
    search()
   }else if(mind.lost>8)search()
  },
  arama(){
   me.fast=false
   if(mind.trail){track();return}
   if(mind.revisit){inspect();return}
   if(mind.row){lockers();if(mind.row||state!=='arama')return}
   // Baktığı yere bu arada oyuncu girdiyse bilmez: vazgeçer.
   if(mind.check&&mind.check===hide.spot){mind.check=null;mind.dwell=0;if(me.path)stop()}
   const s=mind.check
   if(s){
    if(!me.path&&far(...s.stand)>.35&&!mind.dwell){if(!go(...s.stand,1.35)){mind.check=null;return}}
    if(me.path&&!arrived())return
    if(me.path)stop()
    mind.dwell+=dt;me.turn=atan2(s.at[0]-me.x,s.at[2]-me.z);me.bow=mind.dwell<2?1:0
    if(mind.dwell>2.9){mind.check=null;mind.dwell=0;mind.said=false;t=max(t,5)}
    return
   }
   if(t>R.search){
    // Kökten sonra her kaybedişte daha uzağa gider, daha geç döner: kilide zaman kalır.
    speak(words('kayip'),7);mind.far=clock+(stage===3?30+15*min(4,mind.miss++):18);mind.meter=0
    if(leaving())retreat();else patrol();return
   }
   if(me.path&&!arrived()){me.look=.5*sin(t*1.9);return}
   if(me.path){stop();mind.dwell=1.5}
   sweep(1.1);if((mind.dwell-=dt)<=0){const p=mind.points.shift();if(p)go(...p,1.5);else mind.dwell=1.6;me.turn=me.yaw+any(-1.6,1.6)}
  },
  cekilme(){
   if(stage===3){patrol();return}
   const [x,z]=entry.at
   if(entry.gone===undefined){
    if(!me.path&&far(x,z)>.4&&!go(x,z,R.walk*1.1)){patrol();return}
    if(!arrived()&&far(x,z)>.4)return
    stop();entry.gone=0;me.turn=entry.yaw+PI;swing(entry,1);noise('bahce-anahtar-2',{y:1,volume:.7});return
   }
   entry.gone+=dt
   if(entry.gone>1){const [a,b]=entry.out,l=far(a,b),s=min(l,me.v*dt);me.push=l>.02?.85:0;if(l>.02){me.x+=(a-me.x)/l*s;me.z+=(b-me.z)/l*s}}
   if(entry.gone>1.7)swing(entry,0)
   if(entry.gone>2.2)gone(any(...R.again))
  },
  vurus(d){
   const a=min(2,me.hit+dt),step=(distanceToStrike(me.hit)-distanceToStrike(a))*me.scale
   if(me.hit<.42)me.yaw=wrap(me.yaw+T.MathUtils.clamp(wrap(atan2(P.x-me.x,P.z-me.z)-me.yaw),-2.4*dt,2.4*dt))
   const x=me.x+sin(me.yaw)*step,z=me.z+cos(me.yaw)*step,to=[[x,z],[x,me.z],[me.x,z]].find(p=>nav.fits(...p));if(to)[me.x,me.z]=to
   const cross=s=>me.hit<s&&a>=s;me.turn=me.yaw
   if(cross(.8)){
    const off=abs(wrap(atan2(P.x-me.x,P.z-me.z)-me.yaw))
    if(d<1.28&&(off<1||d<.55)&&!hide.active&&nav.sight(me.x,me.z,P.x,P.z)===1)land()
    else{
     noise('bahce-kes',{y:1.3,volume:.9})
     if(!nav.fits(me.x+sin(me.yaw)*.8,me.z+cos(me.yaw)*.8))noise('bahce-duvar',{y:1.2,volume:.8})
    }
   }
   me.hit=a
   if(a===2){me.v=0;mind.plan=0;enter('kovalama')}
  },
  // İsabetten sonra yolu açar, kancayı siler; bu sırada kimseyi kovalamaz.
  toparlanma(){
   mind.meter=0;me.look=.3*sin(t*2)
   if(arrived()&&me.path)stop()
   // Bu arada gözden kaybolduysa yalnız son gördüğü yeri bilir.
   if(mind.sees)mind.last=[P.x,P.z]
   if(t>me.rest){me.fast=false;if(mind.sees)mind.meter=.6;search();mind.check=null}
  },
  sahne(){}
 }
 function strike(d){
  enter('vurus');me.hit=0;me.landed=false;me.scale=min(1,max(0,d+max(0,fleeing())*.55-.62)/REACH);me.path=null;me.want=0;me.v=0
  body.blend();noise('bahce-kanca',{y:1.3,volume:.85})
 }
 // Karar hâlâ hamlenin .8'inci saniyesinde verilir. O ana kadar ıskalayabilir, sersemletilebilir.
 let grip=null,previous='',calm=false,black=0
 const {cam}=g,cut=document.querySelector('#cut'),prompt=document.querySelector('#act')
 const eye=new T.Vector3(),target=new T.Vector3()
 function land(){seize(null)}
 function drag(s){seize(s)}
 function seize(spot){
  const facing=atan2(P.x-me.x,P.z-me.z),delta=wrap(facing-cam.rotation.y)
  let kind=spot&&captive.count?'sakli':abs(delta)>1.12?'arka':'on'
  if(kind===previous)kind=kind==='on'?'arka':'on'
  const back=kind==='arka',low=kind==='sakli',dur=low?2.76:back?2.52:2.38
  grip={kind,spot,back,low,dur,age:0,from:cam.position.clone(),yaw:cam.rotation.y,pitch:cam.rotation.x,
   x:me.x,z:me.z,angle:me.yaw,facing,delta,soft:calm,fx:[]}
  me.landed=true;mind.open=mind.spot=mind.check=null;mind.dwell=0;mind.said=false
  if(spot){enter('vurus');prompt.style.visibility='hidden';if(!low)hide.leave({to:spot.out})}
  stop();me.v=me.gait=me.look=me.bend=0;me.door=null;body.blend()
  walking=0;afterStep=null;close();g.keys.clear();g.act.release();hush();soz.hush();events.kes?.();torch.sag(.94);sound.duck(dur,.09)
 }
 function finishGrip(commit){
  const r=grip
  if(!r)return
  try{
   if(!commit){
    for(const fx of r.fx)fx?.stop()
    if(r.spot)hide.leave({silent:true})
    torch.sag(0);g.look(r.yaw,r.pitch)
    return
   }
   previous=r.kind
   if(r.spot&&hide.active)hide.leave({silent:true})
   me.turn=me.yaw;me.fast=false;me.rest=R.rest;enter('toparlanma');body.reset();if(!r.spot)aside()
   black=1.08
   wound.hit(wrap(r.yaw-r.facing),ends)
   wound.uyanis.carry(hum,r.low?r.fx[0]:null)
  }finally{
   grip=null;body.close.value=0;prompt.style.visibility=''
   if(!commit){black=0;cut.style.opacity='';patrol()}
  }
 }
 function capture(){
  const r=grip,{spot,back,low,soft,age:before,from,delta}=r,u=r.age=min(r.dur,r.age+dt)
  const cross=s=>before<s&&u>=s,play=(name,pos,v)=>{const f=sound.at(name,pos,{volume:v,near:.65});if(f)r.fx.push(f)}
  // Omuzdan dönerken boynu sonuna dek çevirmek yerine adam da yana gelir.
  const turn=smooth(u,back?.42:0,back?2.4:soft?1.55:.94)
  const side=back&&abs(delta)<1.12?(delta<0?1:-1)*sin(PI*turn)*(soft?.35:1.06):0
  const arc=soft?T.MathUtils.clamp(delta,-.94,.94)-delta:0
  const pull=low?smooth(u,1.62,2.72):0,lean=smooth(u,.24,back?1.84:1.19)
  let yaw=r.yaw+delta*turn+side+arc*turn,pitch=lerp(r.pitch,.08,turn)
  me.yaw=r.angle+wrap(r.facing-r.angle)*smooth(u,0,.48)+arc*turn
  const sn=sin(me.yaw),cs=cos(me.yaw)
  if(low){
   const [x,z]=spot.out,d=atan2(spot.stand[0]-x,spot.stand[1]-z)
   me.x=lerp(r.x,x+sin(d)*.95,pull);me.z=lerp(r.z,z+cos(d)*.95,pull)
   if(cross(1.62)){hide.leave({to:spot.out});play('bahce-suruk-1',[x,.12,z],.96)}
  }else if(arc){
   // Dönerken yanaşır: geniş yay kamerayı kapı eşiğinde duvara sokuyordu.
   const d0=hypot(r.x-P.x,r.z-P.z),d=lerp(d0,min(d0,.6),smooth(u,0,.58))
   me.x=P.x-d*sn;me.z=P.z-d*cs
  }
  body.group.position.set(me.x,level(),me.z);body.group.rotation.y=me.yaw
  body.group.visible=true;body.close.value=smooth(u,0,.55)
  // Omuzdan gelen el ışığa çıkmaz; yüz dönerken karanlıktan ağır ağır seçilir.
  if(back){body.lamp.value=.07+.6*smooth(u,1.15,1.9);body.close.value=smooth(u,0,.12)*(1+2.6*(1-smooth(u,1.1,1.8)))}
  const fold=low?(spot.at[1]<.8?1.39-spot.at[1]:1.32-.79*spot.at[1])*(1-.68*pull):0
  body.seize(dt,{low:fold,lean,back,tilt:smooth(u,1.13,1.87),sniff:back?0:sin(PI*smooth(u,.89,1.38))})
  body.eye(eye)
  if(low){
   // İlk .42 saniye eğilir. Gözünü kırpmadan 1.2 saniye bakar, sonra geriye asılır.
   const [x,z]=spot.out
   target.set(x,spot.at[1],z)
   cam.position.lerpVectors(from,target,smooth(u,0,.42)*.37+.63*pull)
   cam.position.y+=pull*(1.32-spot.at[1])
   const dx=eye.x-cam.position.x,dz=eye.z-cam.position.z
   yaw=r.yaw+wrap(atan2(-dx,-dz)-r.yaw)*smooth(u,0,.42)
   pitch=lerp(r.pitch,atan2(eye.y-cam.position.y,hypot(dx,dz))-.045,smooth(u,0,.42))
  }else{
   // Kamera burna değil göz çizgisine göre yerleşir; poz ve boy değişince de aradaki pay aynı kalır.
   const gap=back?.26+.08*turn:.28
   target.copy(eye);target.x+=gap*sn;target.z+=gap*cs;target.y-=.057
   cam.position.lerpVectors(from,target,smooth(u,spot?0:.08,back?.58:1.12))
  }
  cam.rotation.set(pitch,yaw,(soft?.012:.055)*(back?-1:1)*(lean+pull),'YXZ')
  cam.updateMatrixWorld();g.look(yaw,pitch)
  if(!low){
   const k=back?smooth(u,.08,.61)*(1-smooth(u,.78,1.45)):smooth(u,.09,.68)
   body.grip(cam,k,back)
   if(back&&cross(.01))play(nextBreath(),behindEar(),.94)
   if(!back&&cross(.92))play(nextSniff(),eye.toArray(),.89)
   if(!back&&cross(1.57))play(nextBreath(),eye.toArray(),.6)
   if(!back&&cross(2.19))play('bahce-kes',cam.localToWorld(target.set(-.16,0,.025)).toArray(),.65)
  }
  cut.style.opacity=String(smooth(u,r.dur-(soft?.32:.17),r.dur))
  if(u>=r.dur)finishGrip(true)
 }
 // Darbenin savuracağı yer: arkası duvar, eşya, basamak ya da kapı eşiğiyse orada kalır.
 function recede(dx,dz,most){
  const id=roomAt(me.x,me.z),h=heightAt(me.x,me.z),door=max(.5,nav.narrow(me.x,me.z));let l=0
  while(l<most-.01){const x=me.x+dx*(l+.05),z=me.z+dz*(l+.05);if(!nav.fits(x,z)||roomAt(x,z)!==id||heightAt(x,z)!==h||nav.narrow(x,z)>door)break;l+=.05}
  return l
 }
 // Savunma (defense.js). kneel: diz çöküp baygın kalır. at: değen şeyin yeri [x,y,z], way: yönü [x,z]; verilmezse oyuncudan gelir. Etki etmediyse false.
 function stun(sec,{slow=0,kneel=false,part,at,way}={}){
  // Diz çökmüşken değen şişe onu erken kaldırmaz.
  if(state==='sersem'&&me.daze.kneel&&!kneel)return true
  if(grip||!home||puppet||['tutsak','toparlanma','sahne'].includes(state)||entry?.gone>1)return false
  if(entry){entry.shut=true;entry.gone=undefined;swing(entry,0)}
  const hunt=state==='kovalama'||state==='vurus'||state==='sersem'&&me.daze.hunt
  hush();stop();me.door=me.push=null;me.hit=me.v=0;me.landed=false;me.fast=false
  enter('sersem');mind.meter=0;mind.sees=false;mind.spot=mind.check=null;mind.dwell=0;mind.said=false
  let [dx,dz]=way??[me.x-P.x,me.z-P.z];const n=hypot(dx,dz);if(n>.01){dx/=n;dz/=n}else{dx=-sin(me.yaw);dz=-cos(me.yaw)}
  // Yerdeyken yeniden vurulan yalnız sarsılır.
  const free=!me.hurt||me.hurt.kneel<.2,c=cos(me.yaw),s=sin(me.yaw),most=part==='diz'?.1:kneel?.3:.5,room=free?recede(dx,dz,most+.4):0,len=min(most,room),off=at?(at[0]-me.x)*c-(at[2]-me.z)*s:0
  me.turn=me.yaw;me.daze={sec,slow,kneel,hunt,path:[me.x,me.z,dx,dz,len]}
  body.stagger({x:dx*c-dz*s,z:dx*s+dz*c,len,part:part??(at&&at[1]-level()>1.5?'bas':'govde'),side:abs(off)<.05?0:Math.sign(off),down:kneel?sec:0,lean:min(1,max(.35,(room-len*.5+.2)/.65)),legs:free});return true
 }
 // Kurşun (defense.js). Diz çöker, sonra limp saniye topallar. high: omuzdan yukarı değdi.
 function shot({sec,limp,high}){
  const still=state==='sersem'&&me.daze.kneel?me.daze.sec-t:0,first=!me.hurt
  if(!stun(max(sec,still),{slow:limp,kneel:true,part:high?'omuz':'diz'}))return false
  me.hurt={part:still>0?me.hurt.part:high?'omuz':'diz',kneel:still>0?me.hurt.kneel:0,hold:me.hurt?.hold??0,limp:0};me.daze.line=first
  body.stain(me.hurt.part,.3);noise('bahce-vurus',{y:1.2,volume:.55,rate:1.25});voice=sound.voice('bahce-vuruldu-2',{pos:[me.x,1.4+level(),me.z],volume:1,near:2.6,muffle:muffled()});spoke=clock
  return true
 }
 // Duyduğu patlamaya dışarıdan gelir.
 const summon=sec=>{if(!home&&stage&&!sealed&&enabled)left=min(left,sec)}
 // Oyuncunun odadan çıkan yollarından uzak, yakın bir köşe
 function aside(){
  const id=roomAt(me.x,me.z);let best=null,top=-9
  for(let i=0;i<20;i++){
   const a=i*PI/10,r=i%2?1.1:1.7,x=me.x+sin(a)*r,z=me.z+cos(a)*r
   if(!nav.fits(x,z)||!nav.sight(me.x,me.z,x,z)||nav.narrow(x,z)||id&&roomAt(x,z)!==id)continue
   let s=min(2,hypot(x-P.x,z-P.z));for(const f of nav.leaves)s=min(s,hypot(x-(f.x?f.at:f.d.c),z-(f.x?f.d.c:f.at)))
   if(s>top){top=s;best=[x,z]}
  }
  if(best)go(...best,1.25,.5)
 }
 // Yakalanınca: sağlam oyuncu bayılır, üst katta uyanır (captive.js). Yaralı oyuncu için oyun biter (main.js).
 // Karanlıkta herkes susar, televizyon kapanır: uyanınca yarım kalmış bir söz geri dönmez.
 const ends={taken(){hide.leave({silent:true});close();soz.hush();if(extras.kaset.playing)extras.kaset.toggle();captive.begin()},dead(){hide.leave({silent:true});close();g.lost()}}
 // Gövdeyi sahneye verir. Dönen kukla: place, walk, turn ve pose alanları; karar, göz ve kulak durur.
 function custody(){
  hush();home=true;stop();enter('tutsak');mind.meter=0;mind.sees=false;mind.last=mind.spot=mind.check=null;mind.queue=null;mind.dwell=0;mind.heard.length=0;mind.said=false
  me.door=null;me.push=null;me.fast=false;me.v=me.look=me.bend=me.prune=me.tuck=0;for(const s of Object.values(swings))s.to=0
  me.slow=me.lunge=me.sway=0;body.reset();puppet={y:0,visible:false,lamp:1}
  return {
   place(x,z,yaw,y=puppet.y){stop();me.x=x;me.z=z;me.yaw=me.turn=yaw;me.v=0;puppet.y=y;body.reset()},
   // points: [[x,z],…]
   walk(points,speed=R.walk){me.path=points;me.i=0;me.want=speed},stop,
   get arrived(){return arrived()},get x(){return me.x},get z(){return me.z},get yaw(){return me.yaw},
   turn(yaw){me.turn=yaw},
   // look: başın dönüşü (rad), bend: eğilme, prune: elleriyle çalışma (0-1)
   pose(o){for(const k of ['look','bend','prune'])if(o[k]!==undefined)me[k]=o[k]},
   set seated(f){puppet.seated=f},
   set visible(v){puppet.visible=v},get visible(){return puppet.visible},set lamp(v){puppet.lamp=v},set y(v){puppet.y=v},
   speak:(name,gap=0)=>{spoke=min(spoke,clock-gap-1);return speak(name,gap)},hum,noise}
 }
 // Sahne bitti: evin içinde [x,z]'den, route'taki noktalarla başlayan bir devriyeye döner.
 function free({at,yaw=0,route=[]}){
  // Kapanan antre ona yasaktır: içeri konursa çıkamaz, o oradayken anahtar da dönmez. Camın ardına konur.
  if(sealed){at=[1,-9.4];route=[]}
  puppet=null;home=true;visit=0;entry={...SERVICE,shut:true};stop();me.x=at[0];me.z=at[1];me.yaw=me.turn=yaw;me.v=me.look=me.bend=me.prune=0
  body.reset();patrol();mind.queue=route.slice();mind.calm=clock+8
 }
 // Antre kapandı: camın ardına gelir, içeri giremez.
 function watch(){
  // Kanatlar daha kapanmadıysa eşikte durur, içeri bakar.
  const open=glassDoor.t>.02,x=open?0:.74,z=-5.8;if(open!==mind.gap){mind.gap=open;me.path=null}
  if(far(x,z)>.35){if(!me.path)go(x,z,me.want||R.curious,1);if(me.path)me.want=S.turned||open?R.most:R.curious
   // Kimse görmüyorken geç kalmaz.
   if(S.turned&&far(x,z)>5&&!nav.sight(P.x,P.z,me.x,me.z)&&!nav.sight(P.x,P.z,1,-9.4)){me.x=1;me.z=-9.4;me.path=null}
   return
  }
  if(me.path)stop();me.turn=0;me.look=0
  if(!S.turned||glass.fig[0].w<.9||mind.knock===undefined&&glassDoor.t>.02)return
  const k=mind.knock??0;mind.knock=k+dt
  for(const [i,s] of [1.6,2.15,2.95].entries())if(k<s&&mind.knock>=s)sound.at(i===2?'bahce-kanca':'cam-el',[.74,1.5,-4.9],{volume:.95,near:2.4})
  if(k<4&&mind.knock>=4){spoke=-99;speak('bahce-cam-1',0)}
 }

 // ── Saat ve giriş ───────────────────────────────────────────────────────────────
 // İki girişin arkası karanlık: kanat aralanınca dışarısı değil gece görünür.
 const night=new T.MeshBasicMaterial({color:0x010203});night.userData.mains=false
 const hole=(w,h,x,y,z,ry)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),night);o.position.set(x,y,z);o.rotation.y=ry;o.visible=false;scene.add(o);return o}
 const swings={F:{t:0,to:0,hole:hole(1.04,2.1,10.93,1.06,-17.1,-PI/2),set(e){layout.serviceDoor.leaf.rotation.y=1.7*e},at:[10.9,1.1,-17.1],open:'servis-kol',shut:'kapi-metal-kapan'},
  A:{t:0,to:0,hole:hole(.86,2.02,-2.84,3.86,-5.035,0),set(e){parts.upper.door.rotation.y=-1.3*e},at:[-2.84,3.9,-5],open:'kapi-ahsap',shut:'kapi-ahsap-kapan'}}
 function swing(e,to){const s=swings[e.id];if(s.to===to)return;s.to=to;s.hole.visible=true;sound.at(to?s.open:s.shut,s.at,{volume:.7,near:2,muffle:nav.sight(P.x,P.z,...e.at)?0:800})}
 function hinges(){
  for(const s of Object.values(swings))if(s.t!==s.to){
   s.t=s.to>s.t?min(s.to,s.t+dt*1.5):max(s.to,s.t-dt*1.4);s.set(s.t*s.t*(3-2*s.t));dirty();if(!s.t)s.hole.visible=false
  }
 }
 // Oyuncu girişi görüyorsa ya da bitişikteyse o kapı olmaz.
 function ready(e){return !e.near.includes(P.room)&&!nav.sight(P.x,P.z,...e.at,true)&&!(e.id==='A'&&(sealed||upper.busy||upper.ajar))}
 const door=()=>ready(SERVICE)?SERVICE:ready(STAIRS)?STAIRS:null
 function arrive(e){
  entry={...e,gone:undefined,shut:false};home=true;visits++;visit=0;me.x=e.at[0];me.z=e.at[1];me.yaw=me.turn=e.yaw;me.v=me.look=me.bend=me.prune=0;me.door=null;stop()
  Object.assign(mind,{meter:0,sees:false,lost:9,last:null,heard:[],rooms:{},queue:null,dwell:0,spot:null,check:null,far:0,grace:0,said:false,kind:'',knock:undefined})
  if(stage===3)mind.last=null
  body.reset();enter('giris');swing(entry,1)
 }
 function gone(next){
  finishGrip(false);hush()
  if(mind.open){hide.door(mind.open,false);mind.open=null}
  puppet=null;home=false;me.push=null;state='yok';left=next;held=0;entry=null;stop();me.bend=me.prune=0;mind.meter=0;mind.sees=false;mind.spot=null;body.group.visible=false;voice=null;lampAt=0
  for(const s of Object.values(swings))s.to=0
 }
 function retreat(){
  if(stage===3){patrol();return}
  enter('cekilme');me.fast=false;me.bend=0;stop();entry.gone=undefined
  // Oyuncu merdiven başında bekliyorsa servis kapısından çıkar.
  if(entry.id==='A'&&(P.room==='A'||upper.busy||upper.ajar))entry={...SERVICE}
 }
 const step=()=>!S.power?0:S.root?3:!S.shears?1:S.pressure>0?2:4
 function schedule(reading){
  const s=step()
  if(s!==stage){
   // İlerlemek saati baştan kurar; kök kesilince beklemez.
   if(s===1)left=R.first
   // İlk avda makastan sonra en geç bir dakika içinde evdedir; suyu boşaltmak onu geciktirmez.
   if(s===2)left=fierce?min(left,R.second):R.second
   if(s===4)left=fierce&&!visits?min(left,R.second):visits?max(left,120):Infinity
   if(s===3){left=min(left,R.last);if(state==='uyari'){held=0;entry=null}}
   stage=s
  }
  if(home||!stage||!enabled||events.active==='bahce-cam')return
  if(reading&&left>0&&!(stage===3&&left<=R.key))return
  if(left===Infinity)return
  const before=left;left-=dt
  if(left>R.warn&&state==='uyari'){state='yok';entry=null;if(lampAt){lampAt=0;power.fade('F',1,1)}}
  if(left<R.warn&&stage!==3&&left>0){
   if(state==='yok'){state='uyari';bell=0;if(!warned){warned=true;say('Biri geliyor.',2600)}}
   // Uzak zil ve pompa odasının ağır ağır kısılan lambası
   if((bell-=dt)<=0&&left>R.key){bell=10;sound.at('bahce-zil',[10.4,2.2,-17.1],{volume:.9,near:3.4,roll:.75,muffle:P.room==='F'?0:900})}
   const down=(R.warn-left)%4.6<2.2&&left>R.key?1:0;if(down!==lampAt){lampAt=down;power.fade('F',down?.24:1,1.9)}
  }
  if(left>R.key)return
  // Büyük bir olay sürerken kapıya dayanmaz; ama sonsuza dek de beklemez.
  if(!entry&&events.big&&(held+=dt)<(stage===3?10:fierce?HUNT.hold:40)){left=R.key;return}
  if(!entry||before>0&&left<=0&&!ready(entry)){
   const e=door();left=R.key;state='uyari'
   if(!e){entry=null;return}
   entry=e;const p=e===SERVICE?[10.9,1.1,-17.1]:[-2.8,3.8,-4.9]
   sound.at('bahce-kilit',p,{volume:1,near:3,roll:.7,muffle:P.room===e.id?0:850});say(e.say+'.',3600);warned=true;return
  }
  if(left<=0){if(lampAt){lampAt=0;power.fade('F',1,1)}arrive(entry)}
 }

 // ── Camın ardındaki budama (events.js: bahce-cam) ───────────────────────────────
 // Yeri oyuncunun gözünden seçilir: iki cam dikmesinin tam ortasına düşen, önünü kolon, hoparlör ya da kök kapatmayan nokta.
 const STAND={h:1.78,wide:.32},shown=s=>g.gorus.share(...s,STAND)
 // any: yeterince açık yer yoksa en açığı da olur.
 function perch(need,any=false){
  const spots=[]
  for(const bay of [-18.06,-16.86,-15.66,-14.46])for(const x of [-1.05,-1.35,-.75]){
   const z=P.z+(bay-P.z)*(x-P.x)/(-3.7-P.x);if(z>-17.8&&z<-14.9&&nav.fits(x,z))spots.push([x,z])
  }
  const aim=([x,z])=>((x-P.x)*-sin(P.yaw)+(z-P.z)*-cos(P.yaw))/hypot(x-P.x,z-P.z)
  const s=best(spots.sort((a,b)=>aim(b)-aim(a)),shown,need);return s&&(any||shown(s)>=need)?s:null
 }
 // Oyuncu onu gördüyse true döner; görmeden bittiyse olay sonra yeniden denenir.
 function*pruning({until,far:away,sees,soft}){
  const {props:{lamp},face}=g,cold=face.color.getHex()
  // Fenerin parladığı iki yüzey: sera camı ve önündeki pikabın akrilik kapağı. Cam ayrıca aralanır: üstündeki kir arkasını ağartmasın.
  const shiny=[layout.pane,layout.salon.devices.B3.acrylic].map(m=>({m,rough:m.roughness,clear:m.opacity})),dull=k=>{for(const {m,rough,clear} of shiny){m.roughness=lerp(rough,.95,k);m.opacity=lerp(clear,clear*.45,k)}}
  let cut=.8,lit=0,view=false,check=0,seen=0,lost=0
  const stand=([x,z])=>{
   me.x=x;me.z=z;const away=atan2(x-P.x,z-P.z);me.yaw=me.turn=away-.75 // sırtı dönük, ama sağ kolu ve makası görünür
   const a=away-1.85,q=[x+sin(a)*.56,2.08,z+cos(a)*.56];lamp.at(...q);face.position.set(q[0],q[1]-.05,q[2])
  }
  const glow=v=>{lit=v;lamp.on(v);face.intensity=20*v}
  const watch=()=>{if((check-=dt)<=0){check=.1;view=sees(me.x,me.z,.7)&&shown([me.x,me.z])>.55}if(view){seen+=dt;lost=0}else lost+=dt}
  state='sahne';me.v=me.look=me.bend=0;stop()
  try{
   // Seranın lambaları düşer; yerlerine tek bir iş lambası yanar, altında biri dal buduyor. Fener çekilir, camdaki parlaması dağılır.
   torch.sag(.86);sound.at('role',[0,2.4,-16.3],{volume:.45,muffle:1400});power.fade('E',soft?.2:0,soft?.9:.45)
   let k=0;yield until(()=>{dull(k=min(1,k+dt/(soft?1:.55)));return k===1})
   stand(perch(.85,true)??[-1.05,-16.86]);body.reset();me.prune=1;face.color.setHex(0xffb878);me.stage=true;yield .1
   power.fade('E',.25,1.1);yield until(()=>{glow(min(1,lit+dt*2.4));return lit===1})
   yield until(()=>{
    watch();if((cut-=dt)<0){cut=any(1.4,2.3);sound.at('snip',[me.x,1.7,me.z],{volume:.9,near:1.8,muffle:1500})}
    // Oyuncu yürüyüp sırtını döndüyse, görmediği sırada yeni açıklığa geçer.
    if(lost>1.2&&!sees(me.x,me.z,.2)){lost=0;const s=shown([me.x,me.z])<.6&&perch(.85);if(s)stand(s)}
    return view&&(seen>1&&away(-3.7,-16.3)<1.7||seen>9)||P.room!=='B3'
   },26)
   met||=seen>.6;if(P.room!=='B3'||seen<.6)return seen>=.6
   // Durur. Omzunun üstünden bakar.
   yield until(()=>{me.prune=max(0,me.prune-dt*1.6);return !me.prune});sound.duck(5);yield .9
   const to=T.MathUtils.clamp(wrap(atan2(P.x-me.x,P.z-me.z)-me.yaw),-1.45,1.45)
   yield until(()=>{me.look=T.MathUtils.damp(me.look,to,2.6,dt);return abs(me.look-to)<.05},3);yield 1.7
   yield until(()=>{me.look=T.MathUtils.damp(me.look,0,4,dt);return abs(me.look)<.08},2)
   go(-.96,-19.38,1.05);yield until(arrived,6);stop()
   power.dip(['E'],{low:.05,down:.5,hold:.5,up:1.1});yield until(()=>{glow(max(0,lit-dt*2));return !lit})
   return true
  }finally{
   torch.sag(0);glow(0);lamp.on(-1);face.color.setHex(cold);dull(0);power.fade('E',1,1.2)
   if(!home){state='yok';me.stage=false;me.prune=me.look=0;stop();body.group.visible=false}
  }
 }

 // ── Görünüş ─────────────────────────────────────────────────────────────────────
 // Kurşun yarası: diz çöküş, yarayı tutan el, sonra topallayan yürüyüş. İyice toparlanınca el iner, leke kalır.
 function ache(){
  me.sniff=T.MathUtils.damp(me.sniff,me.nose,6,dt);const h=me.hurt;if(!h)return null
  const down=state==='sersem'&&me.daze.kneel&&t<me.daze.sec-1,limp=me.slow>0&&!puppet?min(1,me.slow/3):0
  // Önce sendeler, sonra dizi yere iner.
  h.kneel=T.MathUtils.damp(h.kneel,down&&(t>.24||h.kneel>.2)?1:0,down?8:4.2,dt);if(h.kneel<.004)h.kneel=0
  h.limp=T.MathUtils.damp(h.limp,state==='sersem'?0:limp,3,dt);h.hold=T.MathUtils.damp(h.hold,down||limp>.25&&!me.fast?1:0,down?7:2.4,dt);if(h.hold<.01)h.hold=0
  h.age=(h.age??0)+dt;body.stain(h.part,.3+.7*min(1,h.age/7));return h
 }
 let seen=0,check=0,puffed=0
 function draw(){
  const w=me.stage||home;if(!w)return
  // Sağında duvar ya da eşya varsa kancayı da toplar.
  const narrow=puppet?0:nav.fits(me.x-cos(me.yaw)*.36,me.z+sin(me.yaw)*.36)?nav.narrow(me.x,me.z):1;me.tuck=T.MathUtils.damp(me.tuck,narrow,9,dt)
  me.lunge=max(0,me.lunge-dt*2.8);me.sway=T.MathUtils.damp(me.sway,state==='sersem'?1:0,7,dt)
  if(state==='vurus')body.strike(min(me.hit,.645)+max(0,me.hit-.8)+.155*smooth(me.hit,.8,1.06),dt)
  else body.step(dt,{speed:me.gait,look:me.look,bend:me.bend,prune:me.prune,tuck:me.tuck,lunge:me.lunge,daze:me.hurt?.kneel||me.daze?.kneel&&state==='sersem'?0:me.sway,sniff:me.sniff,hurt:ache(),reel:state==='sersem'?t:-1})
  puppet?.seated?.(body)
  const push=.13*me.lunge;body.group.position.set(me.x+sin(me.yaw)*push,level(),me.z+cos(me.yaw)*push);body.group.rotation.y=me.yaw
  body.lamp.value=T.MathUtils.damp(body.lamp.value,.04+.96*(puppet?puppet.lamp:power.at(roomAt(me.x,me.z)??'B1')),8,dt)
  // Duvarın arkasındayken çizilmez. Gövdenin iki yanı da yoklanır: köşeden birdenbire çıkmaz.
  if(puppet)seen=puppet.visible?.3:0
  // Üst kattan yalnız merdiven boşluğu görünür.
  else if(P.up)seen=roomAt(me.x,me.z)==='A'?.3:0
  else if((seen-=dt,check-=dt)<=0){
   check=.05;const a=atan2(me.x-P.x,me.z-P.z),c=cos(a),s=sin(a)
   if(near<1.6||[0,.6,-.6,1,-1].some(o=>nav.sight(P.x,P.z,me.x+c*o,me.z-s*o,true)))seen=.3
  }
  body.group.visible=seen>0
  if(body.group.visible&&!met&&near<11&&!hide.active){
   const f=((me.x-P.x)*-sin(P.yaw)+(me.z-P.z)*-cos(P.yaw))/(near||1)
   if(f>.75&&nav.sight(P.x,P.z,me.x,me.z)&&(looked+=dt)>.6)met=true
  }
  // Ayak sesi modelin temas anından gelir.
  for(const i of body.steps()){
   if(pause||clock<listenUntil||me.v<.25&&state!=='vurus'&&state!=='sersem')continue
   const soft=!puppet&&carpet(me.x,me.z),n=soft?1+Math.floor(Math.random()*3):1+Math.floor(Math.random()*4),v=.5+.13*min(me.v,3.4)
   footfall=noise(soft?'bahce-hali-'+n:'bahce-adim-'+n,{volume:v*(soft?.8:1),rate:.95+.1*Math.random()})
   if(++puffed%(me.fast?3:4)===0)keysound=noise('bahce-anahtar-'+(1+puffed%2),{y:.9,volume:me.fast?.6:.42})
  }
 }
 // Buzlu camın ardındaki gölgesi
 function shadow(){
  const f=glass.fig[6];if(!f)return
  const b=home&&!puppet&&glassDoor.t<.03&&me.z<-5.2&&me.z>-9&&abs(me.x)<1.6?-5.2-me.z:9
  const k=mind.knock;let near=0;if(k!==undefined)for(const s of [1.6,2.15,2.95])near=max(near,Math.exp(-abs(k-s)*9))
  f.set(me.x+.02*near,1.95,lerp(.055,.5,smooth(b,.5,3))-.03*near,.96*(1-smooth(b,1,3.4)))
 }
 let playing=0,puff=-1
 function score(on){
  const m=on&&home&&(state==='kovalama'||state==='vurus')&&!wound.down?.75:0
  if(m!==playing){playing=m;music.volume(m,m?1.1:2.6)}
  const b=on&&home&&!puppet?.seated&&!pause&&!air&&clock>=listenUntil&&!searching()&&!wound.down&&!(state==='sersem'&&me.daze.kneel)?+(.9*(1-smooth(near,1.5,5.5))*(puppet?puppet.visible?1:.35:!P.up&&nav.sight(P.x,P.z,me.x,me.z)?1:.35)).toFixed(1):0
  if(b!==puff){puff=b;breath.volume(b,b?.4:.035)}
  if(b)breath.move([me.x,1.6+level(),me.z]);if(voice){if(voice.done)voice=null;else voice.move([me.x,1.6+level(),me.z])}
 }

 const api={
  hum,ready:gardenerBody(scene).then(b=>{body=b}),
  // İlk karede bir kez çizilir: kaplama, iskelet ve fener gölgesi baştan hazır olsun.
  warm(on,x=0,z=0){body.group.position.set(x,0,z);body.group.visible=on},
  get passed(){return passed},get caught(){return !!grip},get state(){return state},get met(){return met},get near(){return home?near:Infinity},get hurt(){return wound.hurt},
  get home(){return home},get busy(){return home||state==='uyari'&&left<=R.key+.5},get absent(){return !home&&state==='yok'&&!me.stage},
  // Savunma ve saklanma için: yeri, sersemletme, ses ve iki nokta arası açık mı (1 açık, .5 camdan).
  get x(){return me.x},get z(){return me.z},get level(){return level()},get kneeling(){return !!me.hurt&&me.hurt.kneel>.5},stun,shot,summon,noise:listen,line:nav.sight,clearTo:(x,z)=>nav.sight(x,z,me.x,me.z)===1,
  get inHall(){return !puppet&&inside()},get sealed(){return sealed},pruning,perch,custody,free,
  // over: oyun bitti; olduğu yerde durur, açılan kapıdan bakar.
  update(d,{quiet=false,over=false,reading=false,comfort=false}={}){
   if(!d||!body)return
   calm=comfort
   if(black&&(!wound.down||(black-=d)<=0)){black=0;cut.style.opacity=''}
   if(grip&&(over||quiet))finishGrip(false)
   if(over||quiet){walking=0;afterStep=null;echoAt=0}
   if(over){dt=d;near=far(P.x,P.z);if(home){stop();me.look=0;move();draw()}shadow();score(false);return}
   if(quiet){score(false);return}
   dt=d;clock+=d;near=apart();fierce=hunting();R=fierce?FIERCE:RULES
   answer()
   if(grip){guard();hinges();capture();shadow();score(false);return}
   if(puppet){hinges();drift();draw();shadow();score(true);return}
   remember();traces();shed();ears();hinges();const seyir=watching();schedule(reading||seyir);radio()
   if(home){
    visit+=dt
    // Son yürüyüş: oyuncu anahtarla antredeyse ve o dışarıdaysa antre kapanır.
    if(!sealed&&S.key&&stage===3&&P.room==='A'&&!inside())shut()
    hiding();think()
    // Ekrana bakarken yaklaşırsa ekran kapanır, darbe için pay kalır.
    if(home&&reading&&state!=='sersem'&&(mind.meter>.25||near<8&&nav.sight(P.x,P.z,me.x,me.z)||state==='kovalama'&&near<7)){
     // Aynı karşılaşmada pay bir kez: günlüğü aç kapa yapmak onu durdurmaz.
     close();if(!mind.spared){mind.spared=true;mind.grace=1.4}
    }
   }else if(!sealed&&S.key&&stage===3&&P.room==='A')shut()
   if(grip){capture();shadow();score(false);return}
   if(home||me.stage){
    if(!pause&&clock>=listenUntil)move()
    draw();if(home&&!wound.down){pass();breathing()}
   }
   follower(reading);shadow();score(true)
  },
  // Sınama ve geliştirme (oyun.bahce)
  get durum(){return {fierce,caught:grip?.kind??null,age:grip?.age??0,trail:mind.trail?mind.trail.den?'in':'iz':null,state,home,left:+left.toFixed(1),stage,visits,visit:+visit.toFixed(1),x:me.x,z:me.z,yaw:me.yaw,v:me.v,near,meter:+mind.meter.toFixed(2),sees:mind.sees,kind:mind.kind,room:roomAt(me.x,me.z),entry:entry?.id??null,hit:me.hit,look:me.look,sealed,met,hurt:wound.hurt,door:me.door?.f.id??null,t,dwell:mind.dwell,check:mind.check?.id??null,visible:!!body?.group.visible}},
  cagir(){if(home)return false;if(!stage)stage=1;enabled=true;held=99;left=min(left,R.key);entry=null;return true},
  git(){if(home||me.stage)gone(any(...R.again));return true},
  set enabled(v){enabled=v},get enabled(){return enabled},set left(v){left=v},set visits(v){visits=v},
  // koy: evin içinde bir yere koyar, verilen durumdan başlatır.
  koy(x,z,yaw=0,s='devriye'){finishGrip(false);if(!home)arrive(SERVICE);swing(entry,0);me.x=x;me.z=z;me.yaw=me.turn=yaw;me.v=0;me.door=null;stop();mind.meter=0;mind.queue=null;mind.dwell=0;mind.kind='';mind.spot=mind.check=null;me.slow=me.lunge=me.sway=0;mind.back=9;enter(s);if(s==='dur')stop();return true},
  // Sınama: izi ve ilk avın belleğini siler.
  // Deneme menüsü: geç kalan adım bir sonraki duruşta gelsin.
  takip(){again=0;surely=true},
  unut(){passed=remembered=passing=current=null;pending.clear();closest=Infinity;crumbs.length=0;dens=0;mind.past=-1;mind.nose=0;me.hurt=null;body.clean()},
  go,stop,nav,me,mind,crumbs,body:()=>body,rules:RULES,get now(){return R},strike:()=>strike(near)
 }
 function shut(){
  sealed=nav.sealed=true;if(home){if(state==='kovalama')mind.meter=0;if(state!=='sersem')patrol()}else{left=min(left,8);entry=null}
  if(doors['A-D'].open)doors['A-D'].slam()
 }
 // Hatırlamak görmek değildir. Dönüp ağzına bakabilir, ama bu yol drag çağırmaz.
 let remembered=null,passed=null,passing=null,closest=Infinity
 const pending=new Set(),twigs=[]
 function revisit(){
  const s=remembered
  if(!s||sealed||Math.random()>.73||far(...s.stand)>13||!go(...s.stand,1.5,.8))return false
  mind.revisit=s;mind.check=null;mind.dwell=0;me.look=0
  return true
 }
 function inspect(){
  const s=mind.revisit
  if(!arrived()&&t<10)return
  stop()
  if(far(...s.stand)>.63){mind.revisit=null;return}
  mind.dwell+=dt;me.turn=atan2(s.at[0]-me.x,s.at[2]-me.z)
  me.look=.19*sin(mind.dwell*2.8)
  me.bow=hide.spot===s?.16:s.door===undefined?.91:.3
  if(mind.dwell>2.3){mind.revisit=null;mind.dwell=me.look=0}
 }
 function pass(){
  const s=hide.spot
  if(state==='sersem'||state==='toparlanma'||!hide.settled||mind.spot||grip||!s||wound.down||mind.trail?.den?.sure)return
  const d=far(...s.stand)
  if(d>2.25){closest=Infinity;return}
  if(d>=closest||!nav.sight(me.x,me.z,...s.out))return
  closest=d;passing=s
  passed={spot:s,eye:body.eye(eye).toArray(),at:[...s.at],time:clock}
 }
 // Kamera döndüğünde ne dalın belirmesi ne de dördüncü dal için eskisinin kalkması görünür.
 function unseen(s){
  const [x,z]=s.out,dx=x-P.x,dz=z-P.z
  return hypot(dx,dz)>2&&(!nav.sight(P.x,P.z,x,z,true)||dx*sin(P.yaw)+dz*cos(P.yaw)>.45)
 }
 function traces(){
  if(hide.active||!pending.size||grip||wound.down||P.up)return
  for(const s of pending){
   if(!unseen(s))continue
   if(twigs.length===3&&!unseen(twigs[0].spot))continue
   const o=twigs.length===3?twigs.shift().o:twigs.length?twigs[0].o.clone():cutting()
   const [x,z]=s.out,a=atan2(s.at[0]-x,s.at[2]-z)
   o.rotation.y=a+any(-.47,.47);o.position.set(x+sin(a)*.17,.002,z+cos(a)*.17)
   if(!o.parent)scene.add(o)
   twigs.push({spot:s,o});pending.delete(s);dirty()
  }
 }
 function remember(){
  const s=hide.spot
  if(s===current)return
  if(current){
   // Atölyedeki dolapların kendi araması var (lookInside).
   remembered=current.door===undefined?current:null
   if(passing===current&&!grip&&!wound.down&&!twigs.some(q=>q.spot===current))pending.add(current)
  }
  current=s;closest=Infinity;passing=null
 }
 let current=null
 // Saklanma anı: girerken gördüyse bilir, görmediyse yalnız son gördüğü yeri bilir.
 let hid=false
 function hiding(){
  const h=hide.active;if(h===hid)return;hid=h
  // Son karede görüş hattı açık ve fark etmesi dolu olmalı; az önce görmüş olmak yetmez.
  if(h&&mind.sees&&mind.meter>=1&&state!=='sersem'){
   if(state!=='vurus'){enter('kovalama');me.fast=true;go(...hide.spot.stand,pace(),.8)}
   mind.spot=hide.spot;mind.dwell=0;mind.said=false
  }
  else if(h){mind.meter=0;mind.lost=max(mind.lost,1.2)}
 }
 // Açık kalan radyo cızırdar; Bahçıvan'ı çeken de budur.
 let crackle=0
 function radio(){if(extras.tuned&&(crackle-=dt)<=0){crackle=8.5;sound.at('radyo-ara',[-7.07,1.15,-26.6],{volume:.5,near:1.8,muffle:P.room==='B4'?0:900})}}
 return api
}
