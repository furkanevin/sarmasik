import * as T from 'three'
import * as sound from './sound.js'
import {proxy} from './interact.js'
import {brassKey} from './lock-plate.js'
import {heightAt} from './gardener-nav.js'
import {loft as buildLoft,FLOOR,LAMP,CHAIR,BENCH,BED,ROOM} from './loft.js'
import {keyCabinet,MARKS} from './key-cabinet.js'
import {X,Z,KEY as LAP} from './loft-routes.js'
import {sleeper} from './loft-sleep.js'
import {servis} from './baca.js'
import {printPhoto} from './loft-photo.js'

// Tutsaklık: yakalanan oyuncu Bahçıvan'ın üst kattaki odasında bağlı uyanır. İlk seferinde kolu sarılıdır,
// yaralı sayılmaz (wound.js, bind); sonrakilerde yaralıdır. count: kaç kez yakalandığı; Bahçıvan'ın ilk
// avı (gardener.js, HUNT) buna bakar.
//  bağlı: o tezgâhta çalışırken ipi kırık kolçağa sürt, omzunun üstünden bakarken dur.
//  oda: dışarıdan kilitlemiştir. Yedek anahtar dört tamburlu dolapta; rakamlar levhalardaki
//       kesiklerin sayısı. Bir kez denetlemeye çıkar: otur, saklan ya da yeniden bağlan.
//  baca: sandığın altından B1'in asma tavanına (baca.js). Gürültü yapanın yanına denetlemeye çıkar.
//  çıkış: kapı açılınca Bahçıvan antreden B1'e yürür. Merdivenin yarısında kapı kapanır, kilitlenir.
// Dışarıya: up (oyuncu bu katta; altındaki B1 ile aynı x,z), bound (yürüyemez), clear(a,b), height.
export const TIMES={rope:12,again:8,work:[3.4,6.2],watch:[1.1,1.9],warn:.75,limit:58,visit:80,hint:45}
const {sin,cos,atan2,hypot,min,max,abs,PI}=Math,ease=t=>{t=min(1,max(0,t));return t*t*(3-2*t)},lerp=T.MathUtils.lerp
const wrap=a=>atan2(sin(a),cos(a)),any=([a,b])=>a+(b-a)*Math.random()
const DOOR=-2.84,WORK=[-2.74,-7.2],SEAT=CHAIR.eye-1.46,LYING=.17-1.46,SEAT_X=CHAIR.x+CHAIR.back
const POSES={sandalye:{yaw:PI/2,wide:1.2,low:-.95,high:.55},yatak:{yaw:2.73,wide:.62,low:-.12,high:.4}}
// [x0,x1,z0,z1]: eşyanın ayak bastırmadığı yerler
const SOLID=[[-3.8,BENCH[1],BENCH[2],BENCH[3]],[BED[0],BED[1],-9.2,BED[3]],[-1.06,-.5,-7.25,-6.75],[-.45,.2,-5.98,-5.4],[-.76,-.48,-5.66,-5.3]]

export function captivity(g){
 const {P,act,keys,held,torch,upper,parts,face,say,sfx,dirty}=g
 const loft=buildLoft(g),cab=keyCabinet(loft.k,loft.root,{at:[-1.72,FLOOR+1.42,ROOM.z[1]-.001],yaw:PI})
 const keyIn=new T.Group();keyIn.position.set(DOOR+.378,FLOOR+.924,-5.096);keyIn.rotation.y=-PI/2;keyIn.visible=false;loft.door.add(keyIn);brassKey(loft.k,keyIn,{scale:.5});loft.adopt()
 // phase: yok, bagli, oda, cikis. pose: bagli, ayak, otur (bağlıymış gibi), yatak.
 let phase='yok',pose='ayak',up=false,bound=false,low=0,clock=0,dt=0,script=null,body=null
 let rope=0,need=TIMES.rope,rub=0,watched=false,tight=false,gone=false,coming=false,inside=false,visited=false,warned=false
 let key=false,moved=false,opening=0,shutting=false,idle=0,hinted=0,noticed=false,lit=false,tug=0,glow=1,hum=null,pressed=false,times=0
 let code=[],seen=new Set(),tw=null
 const leaf={t:0,to:0,rate:1.1}
 const paths=loft.paths,modes=['dolap','uyuyan','baca']
 let mode='',forced='',bag=[],sleep=null,lastTune=0
 function choose(){
  if(forced){bag=[];return forced}
  if(times===1){bag=modes.slice(1);return 'dolap'}
  if(!bag.length)bag=mode?modes.slice():modes.slice(1)
  const picks=bag.filter(m=>m!==mode),next=picks[Math.floor(Math.random()*picks.length)]
  bag.splice(bag.indexOf(next),1)
  return next
 }

 // ── Ekran ───────────────────────────────────────────────────────────────────────
 const ui=document.createElement('div');ui.id='tutsak'
 ui.style.cssText='position:absolute;top:80%;width:100%;text-align:center;pointer-events:none;font:600 14px Arial;letter-spacing:.05em;color:#f2f0e6;text-shadow:0 1px 4px #000;z-index:1'
 document.body.append(ui)
 let shown=null
 const KEY='<b style="display:inline-block;min-width:20px;padding:1px 5px;margin:0 7px 0 14px;border:1px solid #f2f0e6a0;border-radius:3px">E</b>'
 function prompt(text,bar){
  const k=text+(bar===undefined?'':'|');if(k!==shown){shown=k;ui.innerHTML=text?KEY+text+(bar===undefined?'':'<i style="display:inline-block;width:120px;height:4px;margin-left:12px;vertical-align:middle;background:#f2f0e638"><s style="display:block;height:100%;width:0;background:#f2f0e6"></s></i>'):''}
  if(bar!==undefined)ui.querySelector('s').style.width=(bar*100).toFixed(1)+'%'
 }

 // ── Oyuncunun duruşu ────────────────────────────────────────────────────────────
 function move(to,len,done){tw={from:{x:P.x,z:P.z,yaw:P.yaw,pitch:P.pitch,low},to:{x:P.x,z:P.z,yaw:P.yaw,pitch:0,low:0,...to},t:0,len,done};bound=true}
 function posture(){
  if(tw){
   const {from:a,to:b}=tw;tw.t=min(1,tw.t+dt/tw.len);const e=ease(tw.t)
   low=lerp(a.low,b.low,e);g.pose(lerp(a.x,b.x,e),lerp(a.z,b.z,e),a.yaw+wrap(b.yaw-a.yaw)*e,lerp(a.pitch,b.pitch,e))
   if(tw.t===1){const f=tw.done;tw=null;f?.()}
   return
  }
  const l=pose==='yatak'?POSES.yatak:pose==='ayak'?null:POSES.sandalye;if(!l)return
  const d=wrap(P.yaw-l.yaw),yaw=abs(d)>l.wide?l.yaw+Math.sign(d)*l.wide:P.yaw,pitch=min(l.high,max(l.low,P.pitch))
  if(yaw!==P.yaw||pitch!==P.pitch)g.look(yaw,pitch)
 }
 const hands=on=>{for(const a of loft.arms)a.group.visible=on}
 function stand(){
  const from=pose;pose='ayak';if(from!=='yatak')sound.at('sarmasik-kipir',[CHAIR.x,FLOOR+.7,CHAIR.z],{volume:.4});else sound.at('sakla-cik',[P.x,FLOOR+.4,P.z],{volume:.6})
  hands(false);move(from==='yatak'?{x:-1.5,z:-7.85,low:0}:{x:-1.36,z:-7,low:0},.85,()=>{bound=false;if(lit)torch.toggle(true)})
 }
 function sit(){pose='otur';lit=torch.on;torch.toggle(false);move({x:SEAT_X,z:CHAIR.z,yaw:CHAIR.yaw,pitch:-.2,low:SEAT},.9,()=>hands(true));sound.at('sakla-gir',[CHAIR.x,FLOOR+.5,CHAIR.z],{volume:.4})}
 function crawl(){pose='yatak';lit=torch.on;torch.toggle(false);move({x:-1.42,z:-8.66,yaw:POSES.yatak.yaw,pitch:.03,low:LYING},.95);sound.at('sakla-gir',[P.x,FLOOR+.4,P.z],{volume:.7})}

 // ── Bahçıvan ────────────────────────────────────────────────────────────────────
 // Üreteç: sayı saniye bekler, işlev koşul doğru olana dek (events.js ile aynı düzen).
 const until=(f,limit=1e9)=>{let t=0;return ()=>{t+=dt;return f()||t>limit}}
 function*anim(len,f){let t=0;while(t<len){t+=dt;f(ease(t/len));yield 0}}
 function run(make){
  const gen=make();let wait=null,left=0
  const tick=()=>{for(let n=0;n<30;n++){
   if(wait){if(!wait())return true;wait=null}else if(left>0&&(left-=dt)>0)return true
   const {value,done}=gen.next();if(done)return false
   if(typeof value==='function')wait=value;else{left=value;if(value<=0)return true}
  }return true}
  tick.stop=()=>gen.return()
  return tick
 }
 // Kapaklar kapalıyken makas uzaktan, boğuk ve odanın yankısıyla gelir; kısılan tizinin yerini gürlük tutar.
 const at=(y=1)=>[body.x,FLOOR+y,body.z],click=()=>{const p=[body.x-.4,FLOOR+1.1,body.z],far=g.wound.asleep,rate=.93+.14*Math.random();sound.at('snip',p,{volume:far?4.8:.85,muffle:far?2600:0,near:1.6,rate});if(far)sound.at('snip',p,{volume:2.4,muffle:1300,near:1.6,rate:rate*.96,delay:.12})}
 const hush=()=>{hum?.stop();hum=null},toMe=()=>atan2(P.x-body.x,P.z-body.z)
 function melody(pos,muffle=0){
  // custody.hum gündelik devriye sözünü de tetikliyor. Burada yalnız kayıt çalar.
  lastTune=(lastTune+Math.floor(Math.random()*6))%7+1
  hum=sound.voice(lastTune===1?'bahce-mirilti':'bahce-mirilti-'+lastTune,{pos,muffle,volume:.93,near:2.1})
 }
 function*walk(points,speed,limit=9){body.walk(points,speed);yield until(()=>body.arrived,limit)}
 function swing(to,rate=1.1){if(leaf.to===to)return;leaf.to=to;leaf.rate=rate;if(to)sound.at('kapi-ahsap',[DOOR,FLOOR+1,-5],{volume:.75,near:2})}
 function*kept(short){
  body.place(...WORK,-PI/2,FLOOR);body.visible=true;body.lamp=.3;body.pose({prune:1,look:0,bend:0})
  const start=clock;let cut=short?1:.45,n=0,oku=0
  const busy=()=>{if((cut-=dt)<0){cut=any([.9,1.7]);click()}}
  // Gözleri kapalı olana konuşmaz.
  yield until(()=>{busy();return !g.wound.asleep&&clock-start>(short?2.6:3.6)})
  if(short)body.speak('bahce-ara-4')
  else{
   // İlk uyanış sarılı kolla; uyarı ancak yaralı uyandığı seferde, bir kez.
   const hurt=g.wound.hurt>0,told=clock;body.speak(hurt?'bahce-vurdu-1':'bahce-sardim-1');yield until(()=>{busy();return clock-told>3.6})
   // Koluna ilişkin düşüncesinin üstüne yazılmaz; ilk ezginin yazısı da bunun üstüne yazmaz.
   if(hurt&&!warned){yield until(()=>{busy();return g.yazisiz()},5);warned=true;say('Bir daha yakalanırsam bağlamaz.',3400);oku=clock+3.4}
  }
  while(rope<1&&clock-start<TIMES.limit){
   // İlk aralık, uyanış cümlesi okunacak kadar uzundur.
   let w=max(n?0:3.4,any(TIMES.work)*(n?1:.6));if(clock>=oku&&Math.random()<.6)hum=body.hum({pos:at(1.6),volume:.8,near:2.1})
   yield* anim(.4,e=>body.pose({prune:e}))
   yield until(()=>{busy();return (w-=dt)<=0||rope>=1})
   if(rope>=1)break
   // Önce ses kesilir, makası tezgâha bırakır, ağırlığını değiştirince döşeme esner, sonra döner. Haberi yalnız kulak verir.
   hush();n++;sound.at('bahce-makas-'+(1+Math.floor(3*Math.random())),[-3.27,FLOOR+.88,-7.12],{volume:1,near:2.4,rate:.95+.1*Math.random()});sound.creak(at(.05),{volume:1,near:2.4,delay:.14})
   yield* anim(TIMES.warn,e=>body.pose({prune:1-e}))
   let hold=any(TIMES.watch),k=0,caught=0;body.turn(-PI/2+.95)
   yield until(()=>{k=min(1,k+dt*3.1);body.pose({look:1.25*ease(k)});watched=k>.62;if(watched&&rub>0)caught+=dt;hold-=dt;return caught>.22||hold<=0&&k===1})
   watched=false
   if(caught>.22)yield* tighten()
   body.turn(-PI/2);yield* anim(.45,e=>body.pose({look:1.25*(1-e)}))
  }
  hush();watched=false
  if(rope>=1){const w=clock;yield until(()=>{busy();return clock-w>1.6})}
  // Aşağıdan bir ses. Çıkar, dışarıdan kilitler, iner.
  sound.at('servis-vurus',[4,1,-13],{volume:.95,near:4.5,muffle:800});yield .8
  yield* anim(.5,e=>body.pose({prune:1-e}));body.turn(0);yield 1;body.speak('bahce-yem-1');yield 1.1
  yield* leave(1.25)
 }
 function*tighten(){
  tight=true;body.pose({look:0});body.speak('bahce-gordu-2');yield* walk([[-1.63,-7.03]],1.7,4)
  body.turn(PI/2);yield* anim(.35,e=>body.pose({bend:.3*e}));sound.at('sarmasik-kipir',[P.x-.2,FLOOR+.75,P.z],{volume:.9});const was=rope;yield* anim(.8,e=>{rope=was*(1-e)+max(0,was-.34)*e})
  yield .5;yield* anim(.35,e=>body.pose({bend:.3*(1-e)}));tight=false
  yield* walk([WORK],1.3,4);body.turn(-PI/2);yield .6
 }
 // Köşeye itilen sandığın yanından geçer.
 const esik=()=>yol.kay>1?-2.6:DOOR
 function*leave(speed){
  body.pose({look:0});yield* walk([[-2.5,-6.1],[esik(),-5.8]],speed);swing(1,1.4*speed);sound.at('bahce-anahtar-1',at(),{volume:.6});yield until(()=>leaf.t>.8,3)
  yield* walk([[DOOR,-4.9],[-2.42,-3.75]],speed);swing(0,1.3*speed);yield until(()=>leaf.t===0,4)
  body.visible=false;inside=false;sound.at('bahce-kilit',[DOOR+.3,FLOOR+1,-5],{volume:.75,muffle:900});yield 1.1
  body.walk([[-2.7,-3.2],[-2.7,1.6]],speed*1.05);yield until(()=>{body.y=heightAt(body.x,body.z);return body.arrived},9)
  body.stop();gone=true
 }
 // Denetleme: ayak sesi ve anahtar yaklaşık sekiz saniye önceden duyulur.
 function*visit(){
  g.lock?.close();visited=coming=true;body.visible=false;body.place(-2.7,1.6,PI,0);body.walk([[-2.7,-3.2],[-2.6,-3.9]],.98);let stair=0
  // Basamaklar onu ele verir: adımlarının arasında üç gıcırtı, her biri daha yakından.
  yield until(()=>{const y=body.y=heightAt(body.x,body.z);if(stair<3&&body.z<1.3-1.7*stair)sound.creak([body.x,y,body.z],{volume:.75,near:4+stair++,rate:.86+.05*stair,muffle:1500});return body.arrived},9)
  sound.at('bahce-anahtar-2',[DOOR,FLOOR+1,-4.6],{volume:.8,muffle:900});yield .8;sound.at('bahce-kilit',[DOOR+.3,FLOOR+1,-5],{volume:.9,muffle:700});yield 1.2
  body.place(-2.42,-3.75,PI,FLOOR);body.visible=true;body.pose({look:0,prune:0,bend:0});g.lock?.close();swing(1,1.5);yield until(()=>leaf.t>.85,3);inside=true
  const out=()=>pose==='ayak'
  body.walk([[DOOR,-4.9],[esik(),-5.4],[esik(),-5.95]],1.25);yield until(()=>body.arrived||body.z<-5.2&&out(),6)
  // Yeri değişmiş sandığı görür. Bağlı duranın yüzüne döner, bir şey sormaz.
  if(!out()&&yol.kay){body.turn(atan2(X-body.x,Z-body.z));let k=0;yield until(()=>{k+=dt;body.pose({look:.18*sin(k*1.1),bend:.16*ease(k/.8)*(1-ease((k-1.7)/.5))});return k>2.3||out()})}
  if(!out()&&pose==='otur'){
   body.turn(toMe());let k=0;yield until(()=>{k+=dt;body.pose({look:.25*sin(k*1.4)});return k>2.1||out()})
   if(!out()){body.speak('bahce-kayip-2');yield until(out,2.3)}
   if(!out()){yield* leave(1.2);coming=false;return}
  }else if(!out()){
   // Yatağın altına bakmak aklına gelmez: boş sandalyeyi görünce aşağı koşar.
   body.turn(atan2(CHAIR.x-body.x,CHAIR.z-body.z));let k=0;yield until(()=>{k+=dt;body.pose({look:.7*sin(max(0,k-.8)*2.4)});return k>1.2||out()})
   if(!out()){body.speak('bahce-ara-1');yield until(()=>{k+=dt;body.pose({look:.7*sin(max(0,k-.8)*2.4)});return out()},1.7)}
   if(!out()){body.pose({look:0});yield* leave(2.5);coming=false;return}
  }
  // Ayakta yakalandı: öldürmez, yeniden bağlar. Dolap ve levhalar olduğu gibi kalır.
  if(held.holding)held.drop();g.lock?.close();yol.birak();body.stop();body.pose({look:0});body.turn(toMe());bound=true;torch.toggle(false);body.speak('bahce-gordu-1');yield .55
  let t=0;yield until(()=>{const d=hypot(P.x-body.x,P.z-body.z),a=toMe();if(d>1)body.walk([[P.x-sin(a)*.95,P.z-cos(a)*.95]],2.7);else body.stop();t+=dt;return d<1.05||t>2.6})
  body.turn(toMe());sound.at('bahce-kanca',at(1.2),{volume:.8});g.wound.wake('bag');yield .75
  swing(0,9);leaf.t=0;tie(TIMES.again);yield .7;sound.at('sarmasik-kipir',[P.x,FLOOR+.7,P.z],{volume:.9});body.place(...WORK,-PI/2,FLOOR);yield .7;coming=false;inside=true
  yield* kept(true)
 }
 function*story(){
  yield* kept(false)
  // Saat oyuncu ayağa kalkınca işler. Anahtarı bulduysa artık gelmez.
  yield until(()=>pose!=='bagli');let t=0
  yield until(()=>{if(!held.holding)t+=dt;return t>TIMES.visit||key})
  if(!key)yield* visit()
 }

 function*sleeping(){
  sleep=sleeper(g,body)
  let voice=null
  try{
   while(!key){
    yield until(()=>key||sleep.phase==='bak')
    if(key)break
    bound=true;tight=true;torch.toggle(false)
    yield .77
    g.wound.wake('bag');yield .76
    tie(1.1);sleep.change('al')
    sound.at('sarmasik-kipir',[CHAIR.x,FLOOR+.72,CHAIR.z],{volume:.52})
   }
   // Elini çekmesine izin verir. Oyuncu uzaklaşınca ezgi, eşikte arkasından tek cümle.
   sleep.change('sus')
   yield until(()=>sleep.distance>.55||opening,1.35)
   melody(at(1.2));sleep.change('bildi')
   yield until(()=>opening||phase==='cikis')
   yield .55;hush()
   voice=sound.voice('bahce-kayip-2',{pos:at(1.22),near:2.3,volume:1,ad:'Bahçıvan',satir:'Acelem yok benim.'})
   yield until(()=>P.z>-4.67)
   voice=null
  }finally{
   voice?.stop();hush();sleep.stop();sleep=null
  }
  body=null;inside=false;gone=true
  g.gardener.free({at:[0,-8],yaw:PI,route:[[-7.4,-9]]})
 }

 // Servis bacası kendi dosyasında yürür; tutsaklığın hâlini buradan okur ve değiştirir.
 const yol=servis(g,{paths,loft,until,run,free:()=>free(),body:()=>body,
  get mode(){return mode},get dt(){return dt},get low(){return low},set low(v){low=v},set bound(v){bound=v},
  get coming(){return coming},get inside(){return inside},get otur(){return phase==='oda'&&(pose==='otur'||pose==='yatak')&&!tw},
  // Gürültüyü duydu: yukarı çıkar. Basamaktayken deliğe girilirse o yarıda kalır.
  cagir(){script?.stop();script=run(visit)},
  uyut(){coming=inside=false;body.stop();body.visible=false},
  basla(make){script?.stop();phase='baca';pressed=true;script=run(make)}})
 // Tavandan inen oyuncu artık B1'dedir. Bahçıvan yan odanın dibinde, sırtı dönüktür; düşeni birkaç saniye sonra yoklar.
 let yanki=null
 function indi(){
  const b=yol.bitti,B=g.gardener,far=B.nav.near(-9.2,-11.2,1.5)??[-7.4,-9];finish()
  if(b.at){B.free({at:b.at,yaw:b.yaw});B.mind.grace=b.pay;return}
  B.free(b.ustte?{at:[-2.7,1.6],yaw:0,route:[[-.3,-.9]]}:{at:far,yaw:-PI/2,route:[[-9.4,-10.4]]})
  // Antre kapandıysa free onu bu odaya koyardı.
  if(B.sealed)B.koy(-1,-26,PI)
  yanki={t:b.ses,at:b.nerede}
 }

 // ── İp ──────────────────────────────────────────────────────────────────────────
 function tie(time){
  phase='bagli';pose='bagli';tw=null;bound=true;rope=0;need=time;gone=false;low=SEAT;watched=tight=false;inside=true
  g.pose(SEAT_X,CHAIR.z,CHAIR.yaw,-.3);hands(true);torch.toggle(false)
 }
 function ropes(e,edge){
  const arm=loft.arms[0];rub=max(0,rub-dt)
  if(pose!=='bagli')return
  if(rope<1&&e&&!tight&&!g.wound.asleep&&!tw){
   if(rub<=0||(ropes.t=(ropes.t??0)-dt)<=0){ropes.t=.42;sound.at('rustle',[P.x-.3,FLOOR+.75,P.z-.2],{volume:.5,rate:.72+.1*Math.random(),near:.8})}
   rub=.12;rope=min(1,rope+dt/need);if(rope===1){sound.at('tear',[P.x-.3,FLOOR+.75,P.z-.2],{volume:.9,near:1});sound.at('rustle',[P.x-.3,FLOOR+.3,P.z-.2],{volume:.8,rate:.62,delay:.22,near:1})}
  }
  arm.wraps.forEach((w,i)=>{w.visible=rope<(i+1)/5-.001})
  if(g.wound.asleep||tw)prompt('')
  else if(rope<1)prompt(mode==='dolap'?'İpi kırık kolçağa sürt':'İpi çöz',rope)
  else if(gone||mode==='uyuyan'){prompt('Kalk');if(edge){phase='oda';sound.at('sarmasik-cekil',[P.x,FLOOR+.7,P.z],{volume:.35});prompt('');stand();idle=0}}
  else prompt('')
 }

 // ── Odadaki işler ───────────────────────────────────────────────────────────────
 const free=()=>up&&phase==='oda'&&pose==='ayak'&&!bound&&!opening
 const original=()=>mode==='dolap'&&free(),resting=()=>original()&&!key||mode==='baca'&&free()&&!yol.mesgul
 const progress=()=>{idle=0}
 // Duvara burnunu dayayıp levha alan oyuncu: kâğıt duvarın arkasına geçmesin diye hem yakına gelir hem aynı
 // oranda küçülür, ekrandaki boyu değişmez. Çevrilirken köşesi de duvarın önünde kalır.
 const ray=new T.Raycaster(),turned=new T.Quaternion(),shut=new T.Vector3();let grip=null
 const shows=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true}
 function near(mesh,w,h,far){
  turned.setFromEuler(new T.Euler(P.pitch,P.yaw,0,'YXZ'));const size=hypot(w,h)/2,reach=far+.8*size;let free=reach
  for(const [a,b] of [[0,0],[-w/2,-h/2],[w/2,-h/2],[-w/2,h/2],[w/2,h/2]]){
   shut.set(a,b-.02,-far);const long=shut.length()/far;ray.set(g.cam.position,shut.normalize().applyQuaternion(turned));ray.far=reach*long
   const hit=ray.intersectObject(loft.root,true).find(q=>q.object!==mesh&&shows(q.object)&&!q.object.material.transparent);if(hit)free=min(free,hit.distance/long)
  }
  const s=max(.4,min(1,(free-.03)/reach));grip={mesh,s,held:false};return far*s
 }
 function hold(){
  if(!grip)return
  if(held.settled)grip.held=true
  const to=held.object!==grip.mesh||grip.held&&!held.settled?1:grip.s,now=grip.mesh.scale.x,next=held.object===grip.mesh?T.MathUtils.damp(now,to,9,dt):1
  if(next!==now)grip.mesh.scale.setScalar(next);if(held.object!==grip.mesh)grip=null
 }
 loft.sheets.forEach((s,i)=>act.add({targets:[s.mesh],range:2.4,enabled:()=>original()&&(s.mark!=='thorn'||moved),label:()=>'Levhayı incele',
  use(){held.pick(s.mesh,{distance:near(s.mesh,.3,.42,.4),onStart(){sfx('page');if(!seen.has(i)){seen.add(i);progress()}if(seen.size===1)say('Her kesiğin yanına kırmızı bir çizgi çekmiş.',3400)},onEnd:()=>sfx('page')})}}))
 // Sayfa bir kez okununca yerine değil, presin üstüne konur: altındaki levha açılır.
 const rest={pos:loft.cover.position.clone(),quat:loft.cover.quaternion.clone()},aside={pos:new T.Vector3(-3.47,FLOOR+1.046,-8.02),quat:new T.Quaternion().setFromEuler(new T.Euler(-PI/2,0,1.5))}
 act.add({targets:[loft.cover],range:2.3,enabled:original,label:()=>moved?'İncele':'Kâğıdı kaldır',use(){if(!moved)progress();held.pick(loft.cover,{distance:near(loft.cover,.34,.44,.42),home(){if(held.settled)moved=true;return moved?aside:rest},onStart(){sfx('page')},onEnd(){sfx('page')}})}})
 const box=(...b)=>proxy(g.scene,b)
 const reach=()=>free()&&!key&&sleep?.reach&&g.cam.position.distanceTo(paths.lap.position)<=.4
 act.add({targets:[box(LAP[0]-.076,LAP[0]+.076,FLOOR+.634,FLOOR+.77,LAP[2]-.13,LAP[2]+.11)],enabled:reach,range:.47,label:()=>'Anahtarı al',use(){
  if(!reach())return
  key=true;paths.lap.visible=false;sound.at('bahce-anahtar-1',paths.lap.position.toArray(),{volume:.45,near:.5});dirty()
 }})
 act.add({targets:[box(-1.02,-.55,FLOOR+.42,FLOOR+1,-7.23,-6.77)],enabled:resting,label:()=>'Bağlıymış gibi otur',use:sit})
 act.add({targets:[box(BED[0]+.15,BED[1]-.1,FLOOR+.25,FLOOR+.52,BED[3]-.16,BED[3]+.015)],range:2.3,enabled:resting,label:()=>'Yatağın altına saklan',use:crawl})
 // Dört tamburun yakın planı (tambur.js). Süre bu sırada da işler; o gelince ekran kapanır.
 act.add({targets:[cab.hits.lid,cab.hits.dials],range:1.8,enabled:()=>original()&&!cab.open,label:()=>'Kilidi incele',use(){
  if(!noticed){noticed=true;say('Kilitli. Dört tambur, üstlerinde dört damga: çiçek, diken, yaprak, meyve.',3800)}
  g.lock.open({...cab.view,values:cab.code,spin(i,d){cab.spin(i,d);if(cab.code[i]===code[i])progress()},solved:()=>cab.code.join()===code.join(),
   done(){progress();cab.release();sound.at('dolap-sac-ac',[-1.72,FLOOR+1.45,-5.36],{volume:.55,near:1.3})}})}})
 act.add({targets:[cab.hits.key],range:1.8,enabled:()=>original()&&cab.wide&&!key,label:()=>'Anahtarı al',use(){key=true;cab.key.visible=false;sfx('pick');progress();say('Odanın yedek anahtarı.',2400)}})
 act.add({targets:[box(DOOR-.42,DOOR+.42,FLOOR+.05,FLOOR+2.04,-5.12,-5.07)],enabled:free,label:()=>'Aç',use(){
  if(!key){sfx('locked');if(mode==='dolap')say('Dışarıdan kilitlemiş.',2400);return}
  if(coming){say('Hemen dışarıda. Şimdi olmaz.',2200);return}
  opening=.95;keyIn.visible=true;sfx('latch');sound.at('bahce-kilit',[DOOR+.3,FLOOR+1,-5.05],{volume:.4,near:1})
 }})
 // Kapı açıldığı an ev yeniden işler: antrededir, sırtı merdivene dönük, B1'den geçip gider.
 function escape(){
  phase='cikis';shutting=false;swing(1,1.05)
  if(sleep)return
  script=null;body=null;loft.man(0,0,0)
  g.gardener.free({at:[-.3,-.9],yaw:PI,route:[[-7.4,-9]]})
 }
 // Uzun süre ilerleme yoksa tek cümle; talimat değil, bakılacak yer. Dolap açılınca bulmaca biter, ses de susar.
 function hint(){
  if(cab.open||phase!=='oda'||pose!=='ayak'||coming||held.holding||g.lock?.active||(idle+=dt)<TIMES.hint)return
  idle=0;hinted++
  say(!noticed?'Kapının yanında dört tamburlu küçük bir dolap var.':seen.size<4?
   !moved&&hinted%2?'Tezgâhtaki defter sayfasının altından bir köşe çıkıyor.':!seen.has(3)&&moved?'Yatağın altında bir kâğıt var.':'Dolaptaki damgalar duvardaki levhalarda da var.'
   :'Levhalarda kesiklerin hepsi tek tek sayılmış.',4200)
 }

 // ── Kurulum ve toplanma ─────────────────────────────────────────────────────────
 function show(on){loft.root.visible=loft.door.visible=on;parts.upper.back.visible=!on;upper.held=on;dirty()}
 function finish(){
  try{script?.stop()}finally{
   yol.kapat();opening=rub=0;paths.set(null)
   keyIn.visible=false;loft.man(0,0,0)
  }
  g.lock?.close();phase='yok';script=null;body=null;up=bound=shutting=false;tw=null;low=0;leaf.t=leaf.to=0;parts.upper.door.rotation.y=0;parts.upper.handle.rotation.z=0;loft.spill=0
  show(false);hands(false);prompt('');tug=0;g.wound.rise();parts.upper.glow.lit.value=glow;face.intensity=0;face.color.setHex(0xa9c8e6);hush()
 }
 function hinge(){
  if(leaf.t!==leaf.to){leaf.t=leaf.to>leaf.t?min(leaf.to,leaf.t+dt*leaf.rate):max(leaf.to,leaf.t-dt*leaf.rate);dirty();if(!leaf.t)sound.at('kapi-ahsap-kapan',[DOOR,FLOOR+1,-5],{volume:.9,near:2.2})}
  // Kol önce basılır, kanat sonra yürür.
  parts.upper.door.rotation.y=-1.46*ease(leaf.t);parts.upper.handle.rotation.z=leaf.to?.6*max(0,1-leaf.t*3.2)*min(1,leaf.t*24):0;loft.spill=ease(leaf.t)
 }
 function lantern(){
  const f=g.comfort()?1:1-.05*sin(clock*7.3)*sin(clock*3.1)-.035*sin(clock*17.7)
  loft.lamp=f;face.color.setHex(0xffa560);face.position.set(LAMP[0],FLOOR+LAMP[1],LAMP[2]);face.intensity=up&&!yol.asagi?6.4*f:0
  if(body?.visible)loft.man(body.x,body.z-(sleep ? .14 : 0),1,sleep?1.43:1.94);else loft.man(0,0,0)
 }
 // Yerde yürünecek yer: oda, eşik ve sahanlık. İçinde durulan eşya oyuncuyu hapsetmez.
 function clear(a,b){
  const open=phase==='cikis'&&leaf.t>.8,gap=a>DOOR-.2&&a<DOOR+.2&&b>-5.8&&b<-4.3
  if(open&&gap)return true
  if(b>-5)return open&&b>-4.42&&a>-2.98&&g.antre(a,b)
  if(a<-3.5||a>-.1||b>-5.62||b<-8.12)return false
  // İtilen sandık kapı ile tezgâh arasındaki dar köşeyi kapatır: içinde kalan çıkamazdı.
  if(mode==='baca'&&a<-3.31&&b>=-5.99)return false
  const blocked=(x,z)=>paths.chest.visible&&abs(x-paths.chest.position.x)<.58&&z>Z-.48||
   !!sleep&&((x-X)/.47)**2+((z-Z)/.575)**2<1
  if(blocked(a,b)&&!blocked(P.x,P.z)||yol.delik(a,b)&&!yol.delik(P.x,P.z))return false
  const hits=(x,z)=>SOLID.some(([x0,x1,z0,z1])=>x>x0-.26&&x<x1+.26&&z>z0-.26&&z<z1+.26)
  return !hits(a,b)||hits(P.x,P.z)
 }
 loft.root.visible=loft.door.visible=false;hands(false)

 return {
  // Sınama ilk avı atlamak için sayıyı elle verir.
  get count(){return times},set count(v){times=v;bag=[];mode=''},
  get kacis(){return forced||mode},set kacis(v){forced=modes.includes(v)?v:''},
  get up(){return up},get bound(){return bound||pose!=='ayak'&&phase!=='yok'},clear,get height(){return FLOOR+low},
  begin(){
   if(phase!=='yok')finish()
   printPhoto(g,loft.print)
   times++;if(times===1)g.wound.bind();glow=parts.upper.glow.lit.value;parts.upper.glow.lit.value=parts.upper.glow.feet.value=0
   if(g.extras?.calls.active)g.extras.calls.stop()
   body=g.gardener.custody();visited=coming=key=moved=noticed=false;opening=idle=hinted=0;seen=new Set();keyIn.visible=false
   // Her yakalanışta yeni sayılar: levhalar onlara göre çizilir.
   do code=MARKS.map(()=>1+Math.floor(Math.random()*9));while(new Set(code).size<3)
   loft.sheets.forEach((s,i)=>loft.draw(i,code[i],times*4+i));cab.set([0,0,0,0]);loft.cover.position.copy(rest.pos);loft.cover.quaternion.copy(rest.quat)
   loft.sargi=true;loft.grow(times);loft.jars.set(times);mode=choose()
   paths.set(mode==='dolap'?null:mode);cab.box.visible=mode==='dolap'
   lit=torch.on;pressed=false;up=true;show(true);tie(mode==='dolap'?TIMES.rope:1.55);gone=mode==='baca'
   if(mode==='baca'){body.place(-2.7,1.6,PI,0);body.visible=false;inside=false}
   // Baş kucağına düşmüştür; kapaklarla birlikte ağır ağır kalkar (uyanis.js, head).
   const [wait,len]=g.wound.wake(times===1?'ilk':'sonra');tug=times===1?5.7:0
   const yaw=mode==='dolap'?CHAIR.yaw:CHAIR.yaw+.47
   move({x:SEAT_X,z:CHAIR.z,yaw,pitch:times===1?-.18:-.39,low:SEAT},len)
   tw.t=-wait/len;tw.from.pitch=-.72;tw.from.low=SEAT;tw.from.x=SEAT_X;tw.from.z=CHAIR.z;tw.from.yaw=yaw
   script=mode==='dolap'?run(story):mode==='uyuyan'?run(sleeping):null
  },
  update(d){
   if(d)g.layout.tavan.update(d)
   if(yanki&&d&&(yanki.t-=d)<=0){if(phase==='yok')g.gardener.noise(...yanki.at,22,'dusus');yanki=null}
   if(phase==='yok'||!d)return
  if(mode!=='dolap'&&!warned&&g.wound.hurt&&!g.wound.asleep&&!tw){warned=true;say('Bir daha yakalanırsam bağlamaz.',3400)}
   dt=d;clock+=d
   // Geliştirme komutu (oyun.bahce.git/koy) Bahçıvan'ı sahneden aldıysa oda da toplanır.
   if((phase!=='cikis'||sleep)&&g.gardener.state!=='tutsak'){finish();return}
   const e=keys.has('KeyE'),edge=e&&!pressed&&!tw;pressed=e
   // Gözünü ilk açtığında ellerini çeker, ip bırakmaz.
   if(tug>0&&(tug-=dt)<=0){rub=.55;sound.at('sarmasik-kipir',[P.x-.3,FLOOR+.75,P.z],{volume:.8})}
   if(pose!=='ayak'||yol.karanlik)torch.toggle(false)
   if(phase==='cikis'){
    // Basamağa inince evin kuralları geri gelir; sahanlıkta bekleyeni kimse görmez.
    up=!shutting&&(P.z<-5||P.z<-3.2&&P.x<-2.1)
    if(!shutting&&!up&&(P.z>-.8||['kovalama','vurus'].includes(g.gardener.state))){shutting=true;swing(0,1.9)}
   }
   posture();ropes(e,edge)
   if(phase==='oda'&&(pose==='otur'||pose==='yatak')&&!tw){prompt(pose==='otur'?'Kalk':'Çık');if(edge){prompt('');stand()}}
   if(opening>0&&(opening-=dt)<=0){opening=0;escape()}
   if(mode==='baca')yol.tick(dt)
   if(sleep){
    sleep.tick(dt,free()&&!key)
    if(pose==='ayak'&&!tw)low=T.MathUtils.damp(low,-.49*ease((.79-sleep.distance)/.5),7,dt)
   }
   if(script&&!script())script=null
   yol.kamera(dt)
   if(yol.bitti){indi();return}
   loft.tick(dt,{rub,watched})
   if(cab.tick(dt))dirty()
   if(mode==='dolap'){hint();hold()}
   hinge();lantern()
   if(shutting&&leaf.t===0){sfx('latch');finish()}
  },
  // Sınama ve geliştirme (oyun.captive)
  birak(){if(phase!=='yok')finish()},
  stop(){
   if(phase==='yok')return
   const here=up
   finish()
   if(here)g.pose(-2.8,-4.1,PI)
   if(g.gardener.state==='tutsak')g.gardener.free({at:[0,-8],yaw:PI,route:[[-7.4,-9]]})
  },
  // Denge sınamasındaki bot için: odayı oynamadan geçer, oyuncu sahanlıkta, Bahçıvan evde.
  atla(){if(phase==='yok')return;finish();g.pose(-2.8,-4.1,PI);g.gardener.free({at:[0,-8],yaw:PI,route:[[-7.4,-9]]})},
  // Sürüklenişin son bölümü (yakala.js): oda, bağlanmadan önce görünür. Fenerini de yakar; gerisini begin kurar.
  oda(on){if(phase!=='yok')return;show(on);hands(on);loft.sargi=true;loft.lamp=1;for(const w of loft.arms[0].wraps)w.visible=!on;if(!on)loft.man(0,0,0)},
  // Tavandaki yol: nesne seçilmez.
  get sahne(){return phase==='baca'},
  loft,cab,times:TIMES,koltuk:{x:SEAT_X,y:FLOOR,z:CHAIR.z,lamba:[LAMP[0],FLOOR+LAMP[1],LAMP[2]]},yol,tavan:g.layout.tavan,
  // Deneme: odada ayağa kaldırır; hazir ise delik açıktır, başında durur.
  ayakta(hazir=false){
   if(phase==='yok'||mode!=='baca')return false
   g.wound.rise();tw=null;hands(false);pose='ayak';phase='oda';bound=tight=false;low=0;rope=1;gone=true;if(hazir)yol.hazir();g.pose(X+.06,-6.42,PI,-1.15);torch.toggle(true);return true
  },
  get durum(){return {kacis:mode,soluk:sleep?.phase,baca:mode==='baca'?yol.durum:null,phase,pose,up,bound,rope,gone,coming,inside,watched,tight,visited,key,moved,code:code.slice(),dials:cab.code.slice(),seen:seen.size,door:leaf.t,low,hinted,times,body:body?{x:body.x,z:body.z,y:body.y,visible:body.visible}:null}}
 }
}
