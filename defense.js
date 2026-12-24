import {trail} from './bodycam.js'
import * as T from 'three'
import {heightAt} from './gardener-nav.js'
import {motion} from './interact.js'
import {MUZZLE} from './revolver.js'
import {inventory} from './envanter.js'
import {blast} from './namlu.js'
import * as sound from './sound.js'

// Oyuncunun savunması. Hiçbiri öldürmez: şişe sendeletir; seradaki toplu tabancada üç fişek var,
// değen kurşun Bahçıvan'ı diz çöktürür, kalkınca topallatır. Ne taşındığı envanter.js'te durur.
// Yakalanınca yalnız elindeki düşer, düştüğü yerden yine alınır.
export const ARMS={speed:9.2,lift:1.5,stun:2.5,slow:6,noise:11,
 // Tabanca: menzil (m), gövdenin yarı genişliği, diz çöktüğü süre (ilk ve sonraki kurşunlar), sonraki
 // topallama, iki atım arası, patlamanın duyulduğu uzaklık. Evde değilse patlamaya bu kadar saniyede gelir.
 rounds:3,reach:16,wide:.27,first:12,later:8,limp:14,again:.62,bang:70,call:14}
const {sin,cos,hypot,max,min,abs,PI}=Math,smooth=T.MathUtils.smoothstep,damp=T.MathUtils.damp
// Şişe duruşu ve savurma. Kareler: [an (sn), sağa, yukarı, geriye (m), öne eğilme, yana, bilek (radyan)], duruşa eklenir.
// Kol 0,1 sn geriye toplanır, öne savrulur; şişe elin en ileride olduğu anda (OFF) bırakılır, boş el iner.
export const HOLD={at:[-.225,-.224,-.44],turn:[1.26,.02,.2]}
const OFF=.165,DONE=.3,THROW=[[0,0,0,0,0,0,0],[.095,-.018,.034,.075,.38,-.05,.10],[OFF,.055,.045,-.085,-.36,.10,-.10],[.205,.075,-.02,-.095,-.52,.16,-.16],[DONE,.06,-.34,-.01,-.30,.2,-.1]]
const pose=new Float32Array(6)
function toss(t){
 let i=1;while(i<THROW.length-1&&t>THROW[i][0])i++
 const a=THROW[i-1],b=THROW[i],u=Math.min(1,(t-a[0])/(b[0]-a[0])),k=i===2?u*u:i===3?u*(2-u):u*u*(3-2*u)
 for(let j=0;j<6;j++)pose[j]=a[j+1]+(b[j+1]-a[j+1])*k
 return pose
}
export function armoury(g){
 const {scene,act,P,layout,puzzle,say,moving,notes,dirty}=g
 const {bottles,shards,slide,front,gun,held,drawn,dress,release}=layout.arms
 const root=new T.Group();root.name='Eldeki eşya';root.visible=false;scene.add(root)
 for(const o of Object.values(held)){o.visible=false;root.add(o)}
 // Sol eller kendi duruşlarıyla örülür (sise-el.js, revolver.js); deri ve mont fener elininkidir.
 dress(slot=>scene.getObjectByName('El feneri / '+slot)?.material)
 const fire=blast(scene,g)

 // Tabanca: yer (cekmece, bende, yerde), kalan fişek, topun dönüşü. pull: tetik çekilirken 0-1.
 const pistol={place:'cekmece',rounds:ARMS.rounds,turn:0,pull:0,hits:0,dry:false},bag={b:null}
 const kit=inventory({
  tabanca:{key:'Digit1',up:1.75,down:2.1,has:()=>pistol.place==='bende',size:ARMS.rounds,count:()=>pistol.rounds,verb:()=>pistol.rounds?'Ateş et':''},
  sise:{key:'Digit2',has:()=>!!bag.b,verb:()=>'Fırlat'}
 },{draw:id=>id==='tabanca'?sound.at('silah-cek',null,{volume:.7}):sound.at('sakla-cik',null,{volume:.3,rate:1.3}),
  put:id=>id==='tabanca'?sound.at('silah-koy',null,{volume:.65}):sound.at('sakla-gir',null,{volume:.3,rate:1.3})})
 // swing: savurmanın saati (sn), -1 iken el durur. gone: şişe elden çıktı.
 let swing=-1,gone=false
 const still=()=>{if(swing<0)return;swing=-1;if(gone){gone=false;release(false)}}
 let cool=0,flying=null,told=false,next=0,aim=0
 // Geri tepme: elin yayı (açı, geri) ve kameranın yukarı sıçrayışı
 const kick={a:0,v:0},climb={a:0,v:0,was:0},chips=[]

 // ── Yere bırakmak, almak ────────────────────────────────────────────────────────
 function lay(o,x,y,z,a,r){o.position.set(x-.22*sin(a),y+r,z-.22*cos(a));o.rotation.set(0,a,PI/2);o.visible=true}
 // Tabanca yan yatar, namlusu ileride.
 function layGun(x,y,z,a){
  const m=gun.model;scene.attach(m);m.position.set(x-.1*sin(a),y+.019,z-.1*cos(a));m.quaternion.setFromEuler(new T.Euler(0,a,0)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),PI/2));m.visible=true
  pistol.place='yerde';gun.parts.set(pistol.rounds,pistol.turn);gun.floor.position.copy(m.position);gun.floor.updateMatrixWorld()
 }
 // Yalnız eldeki düşer: kılıftaki tabanca ve çantadaki şişe durur.
 function drop(x=P.x,z=P.z){
  const id=kit.want;if(!id)return
  const y=P.up?0:heightAt(x,z),a=P.yaw+.9
  if(id==='sise'){lay(bag.b.group,x,y,z,a,.037);bag.b.state='yerde';bag.b=null}else layGun(x,y,z,a)
  kit.lose();dirty()
 }
 function grab(b){
  // Çantada bir şişe varsa yerine o bırakılır.
  if(bag.b){lay(bag.b.group,b.group.position.x,heightAt(b.group.position.x,b.group.position.z),b.group.position.z,P.yaw+.9,.037);bag.b.state='yerde'}
  bag.b=b;b.state='elde';b.group.visible=false;kit.select('sise');kit.show(6);cool=.35;sound.at('pick',null,{volume:.8});dirty()
 }
 for(const b of bottles){
  b.state='yerde'
  act.add({targets:[b.hit],range:2.3,enabled:()=>b.state==='yerde',label:()=>'Şişeyi al',use(){
   grab(b);if(!told){told=true;say('Boş bir şişe. İsabet ederse sendeler, ıskalarsam sese gider.',4200)}
  }})
 }
 // Bakım çekmecesi: hat doluyken su sürgüyü tutar, basınç sıfırlanınca yayı iter.
 const drawer=motion({speed:1.5,move:e=>{const k=.205*e;slide.position.x=layout.arms.home-k}})
 layout.arms.home=slide.position.x;moving.push(drawer)
 act.add({targets:[front],range:2.3,enabled:()=>!drawer.open,label:()=>'Çekmeceyi çek',use(){sound.at('kol',slide.position.toArray(),{volume:.8});say('Bakım çekmecesi. Sürgüsünü borudaki su tutuyor; basınç varken açılmaz.',3800);notes.know('cekmece')}})
 const pickGun=()=>{
  const first=!puzzle.state.dart
  puzzle.state.dart=true;notes.refresh();gun.model.visible=false;pistol.place='bende';kit.select('tabanca');kit.show(7);cool=.35;dirty()
  if(first)say('Eski bir toplu tabanca. Altı yuvalı, üç fişek kalmış.',4600)
 }
 act.add({targets:[gun.hit],range:2.3,enabled:()=>drawer.t>.8&&pistol.place==='cekmece',label:()=>'Tabancayı al',use:pickGun})
 gun.floor=new T.Mesh(new T.BoxGeometry(.34,.2,.34),new T.MeshBasicMaterial());gun.floor.visible=false;scene.add(gun.floor)
 act.add({targets:[gun.floor],range:2.3,enabled:()=>pistol.place==='yerde',label:()=>'Tabancayı al',use:pickGun})

 const line=new T.Vector3(0,0,-1),base=new T.Quaternion(),mid=new T.Quaternion(),turn=trail(),tip=trail()
 const dir=new T.Vector3(),from=new T.Vector3(),ray=new T.Ray(),v=new T.Vector3(),m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),one=new T.Vector3()
 // Yerdeki şişenin tabanı → eldekinin ekseni (defense-models.js: örgü .235 kaldırılıp yatırılır)
 const UPRIGHT=new T.Matrix4().makeTranslation(0,0,-.235).multiply(new T.Matrix4().makeRotationX(PI/2))
 const him=()=>g.gardener
 // Kapalı kanat ve cam da keser (yol ızgarası bilir)
 const open=(a,b,c,d)=>him().line(a,b,c,d)===1
 // Sol tık. Kullanıldıysa true.
 function use(cam){
  const id=kit.now;if(!id||id!==kit.want||cool>0||kit.raise<.6||swing>=0)return false
  if(id==='sise')swing=0;else{if(pistol.pull)return false;pistol.pull=1e-6;cool=ARMS.again}
  return true
 }
 function hurl(cam){
  dir.copy(line);from.copy(cam.position)
  const b=bag.b,o=b.group;o.visible=true;b.state='havada'
  v.set(-.16,-.12,-.35).applyQuaternion(cam.quaternion);from.add(v)
  // Atan el duvarın içindeyse şişe elin önünde kırılır.
  ray.origin.copy(cam.position);ray.direction.copy(v).normalize();if(act.blocked(ray,v.length()))from.copy(cam.position).addScaledVector(dir,.05)
  // Elden, bakışın ortasına doğru çıkar.
  v.copy(cam.position).addScaledVector(dir,7).sub(from).normalize().multiplyScalar(ARMS.speed);v.y+=ARMS.lift
  // Görünen şişe elin bıraktığı yerden, elin tuttuğu açıyla çıkar; aradaki pay ilk anda erir.
  m4.copy(held.sise.matrixWorld).multiply(UPRIGHT).decompose(o.position,o.quaternion,one)
  flying={b,at:from.clone(),v:v.clone(),t:0,off:o.position.clone().sub(from),axis:new T.Vector3(-v.z,0,v.x).normalize()};sound.at('sise-savur',null,{volume:1});bag.b=null;kit.lose()
 }
 // Horoz düştü. Boş yuvada yalnız tık; doluysa ilk engele ya da gövdeye kadar gider.
 function bang(cam,comfort){
  pistol.turn++;kit.show(4)
  if(!pistol.rounds){sound.at('silah-bos',null,{volume:.8});if(!pistol.dry){pistol.dry=true;say('Boş.',1400)}return}
  pistol.rounds--;drawn.set(pistol.rounds,pistol.turn);dir.copy(line);from.copy(cam.position)
  kick.v+=comfort?6:15;climb.v+=comfort?.18:.95
  v.set(0,.002,-MUZZLE-.01).applyMatrix4(held.tabanca.matrixWorld);fire.start(v,dir,{comfort});sound.at('silah-ates',null,{volume:1});sound.duck(2.2,.25)
  let l=0;ray.origin.copy(from);ray.direction.copy(dir);while(l<ARMS.reach&&!act.blocked(ray,l+.25)&&open(from.x,from.z,from.x+dir.x*(l+.25),from.z+dir.z*(l+.25)))l+=.25
  const h=him(),flat=hypot(dir.x,dir.z)||1,ax=h.x-from.x,az=h.z-from.z,along=(ax*dir.x+az*dir.z)/flat,side=(ax*dir.z-az*dir.x)/flat,y=from.y+dir.y/flat*along-h.level
  const tall=h.kneeling?1.35:1.95,good=h.home&&!P.up&&along>0&&along/flat<l+.45&&abs(side)<ARMS.wide+.008*along&&y>.05&&y<tall&&h.clearTo(from.x,from.z)
  if(good&&h.shot({sec:pistol.hits?ARMS.later:ARMS.first,limp:ARMS.limp,high:y>(h.kneeling?.75:1.08)})){pistol.hits++;return}
  // Iskalayan kurşunun sesi bütün evde duyulur; kurşun duvarda toz kaldırır.
  if(l<ARMS.reach)fire.dust(one.copy(from).addScaledVector(dir,l-.02),dir)
  h.noise(P.x,P.z,ARMS.bang,'silah');h.summon(ARMS.call)
 }
 function shatter(at,hit){
  const b=flying.b;b.state='kirik';b.group.visible=false;flying=null
  sound.at('sise-kir',at.toArray(),{near:2.6,roll:.8,volume:1,rate:.96+.08*Math.random()})
  shards.visible=true
  for(let i=0;i<10;i++){const a=Math.random()*6.3,s=.5+Math.random()*1.7;chips.push({i:next,at:at.clone(),v:new T.Vector3(cos(a)*s,.6+Math.random()*1.5,sin(a)*s),r:Math.random()*6,w:(Math.random()-.5)*22,k:.016+.03*Math.random(),t:0});next=(next+1)%60}
  if(hit)say('Sendeledi.',1400);else him().noise(at.x,at.z,ARMS.noise,'cam')
 }
 function fly(dt){
  const f=flying,n=4,h=dt/n;f.t+=dt
  for(let i=0;i<n&&flying;i++){
   f.v.y-=9.81*h;v.copy(f.v).multiplyScalar(h);const l=v.length(),b=him()
   ray.origin.copy(f.at);ray.direction.copy(v).normalize()
   const x=f.at.x+v.x,y=f.at.y+v.y,z=f.at.z+v.z
   if(b.home&&hypot(b.x-x,b.z-z)<.36&&y>b.level&&y<b.level+1.98&&b.stun(ARMS.stun,{slow:ARMS.slow})){sound.at('bahce-duvar',[x,y,z],{volume:.5,rate:1.3});shatter(f.at,true);return}
   if(y<heightAt(x,z)+.03||f.t>4||act.blocked(ray,l+.05)||!open(f.at.x,f.at.z,x,z)){shatter(f.at,false);return}
   f.at.add(v)
  }
  const o=f.b.group;o.position.copy(f.at).addScaledVector(f.off,max(0,1-f.t/.14));o.rotateOnWorldAxis(f.axis,-dt*11)
 }
 function crumbs(dt){
  for(let j=chips.length-1;j>=0;j--){
   const c=chips[j],y=heightAt(c.at.x,c.at.z)+.006;c.t+=dt;c.v.y-=9.8*dt
   one.copy(c.at).addScaledVector(c.v,dt)
   if(one.y<y){one.y=y;c.v.y*=-.28;c.v.x*=.5;c.v.z*=.5;c.w*=.4;if(c.t>.9)c.w=0}
   if(!open(c.at.x,c.at.z,one.x,one.z)){one.x=c.at.x;one.z=c.at.z;c.v.x*=-.3;c.v.z*=-.3}
   c.at.copy(one);c.r+=c.w*dt;const done=c.t>1.6
   e.set(done?0:c.r,c.r*1.7,done?0:c.r*.6);shards.setMatrixAt(c.i,m4.compose(c.at,q.setFromEuler(e),one.setScalar(c.k)));if(done)chips.splice(j,1)
  }
  shards.instanceMatrix.needsUpdate=true
 }
 // Tepme yayı: çabuk kalkar, ağır iner.
 const spring=(s,dt,w,z)=>{const n=max(1,Math.ceil(dt*240)),h=dt/n;for(let i=0;i<n;i++){s.v+=(-s.a*w*w-2*z*w*s.v)*h;s.a+=s.v*h}}
 function recoil(dt){
  if(!kick.a&&!kick.v&&!climb.a&&!climb.v)return
  spring(kick,dt,15,.62);spring(climb,dt,11,.8);if(abs(kick.a)+abs(kick.v)<1e-3)kick.a=kick.v=0;if(abs(climb.a)+abs(climb.v)<1e-4)climb.a=climb.v=0
  const d=climb.a-climb.was;climb.was=climb.a;if(d)g.look(P.yaw+d*.22,T.MathUtils.clamp(P.pitch+d,-1.42,1.41))
 }
 // Çift hareketli tetik: çekilirken horoz kalkar, top bir diş döner; sonunda horoz düşer.
 const PULL=.075
 function trigger(dt,cam,comfort){
  if(pistol.pull>0&&pistol.pull<1){pistol.pull=min(1,pistol.pull+dt/PULL);if(pistol.pull===1){pistol.back=1;bang(cam,comfort)}}
  if(pistol.pull===1&&(pistol.back-=dt*5)<=0)pistol.pull=0
  const p=pistol.pull,cocking=p>0&&p<1
  drawn.set(pistol.rounds,pistol.turn+(cocking?smooth(p,.1,1):0),cocking?p:0,cocking?p:p===1?max(0,pistol.back):0)
 }
 return {use,drop,drawer,kit,pistol,
  key:code=>kit.press(code),
  get held(){return kit.want},get sight(){return aim},get raised(){return kit.raise},get flying(){return !!flying},get tip(){return kit.shown},get rounds(){return pistol.rounds},
  // Sınama: eşyayı doğrudan ele verir.
  give(kind,room){
   if(kind==='tabanca'){drawer.open=true;drawer.t=1;pistol.rounds=ARMS.rounds;pistol.turn=0;pickGun()}
   else grab(bottles.find(b=>room?b.room===room:b.state==='yerde')??bottles[0])
   still();kit.update(0,{});kit.update(1,{});kit.update(1,{});cool=0},
  hide(draw){const w=root.visible;root.visible=false;draw();root.visible=w},
  // busy: eller başka işte; eşya kadrajın altına iner. caught: yakalandı, eldeki düşer. sight: sağ tıkla nişan.
  // point: {yaw,pitch,k,dir}, nişan. k 1 iken eldeki kameradan önce döner; nişangâhtan bakarken ikisi birleşir.
  update(dt,cam,{phase=0,bob=0,comfort=false,busy=false,caught=false,gap=4,sight=false,point=null}={}){
   if(!dt)return
   if(point)line.copy(point.dir);else cam.getWorldDirection(line)
   {const r=cam.rotation,k=point?.k??0,mix=T.MathUtils.lerp,w=comfort?40:24,far=mix(.35,.09,k);e.set(tip.to(mix(r.x,point?.pitch??0,k),dt,w,.8,far),turn.to(mix(r.y,point?.yaw??0,k),dt,w,.8,far),r.z);base.copy(cam.quaternion).slerp(q.setFromEuler(e),k*(1-aim))}
   if(caught)drop()
   if(puzzle.state.pressure===0&&puzzle.state.drain&&!drawer.open){drawer.toggle();sound.at('cekmece-kendi',slide.position.toArray(),{volume:.9,near:2,muffle:P.room==='E'?0:900})}
   cool-=dt;kit.update(dt,{busy,hidden:busy||caught,near:him().near<7&&him().state==='kovalama'})
   if(flying)fly(dt)
   if(chips.length)crumbs(dt)
   recoil(dt);fire.update(dt,cam,held.tabanca)
   // Savurma: eller meşgulse ya da şişe değiştiyse yarıda kalır; atıldıktan sonra boş el iner.
   if(swing>=0){swing+=dt;if(gone?kit.now||caught||swing>=DONE:busy||caught||kit.want!=='sise'||kit.now!=='sise')still()}
   const raise=gone?1:kit.raise;root.visible=raise>0;aim=damp(aim,sight&&kit.now==='tabanca'&&raise===1?1:0,13,dt)
   if(!raise){if(pistol.pull)pistol.pull=0;return}
   const pistolUp=kit.now==='tabanca'&&!gone;held.sise.visible=!pistolUp;held.tabanca.visible=pistolUp
   // Fener elinin duruşu, solda: adımla salınır, duvara yaklaşınca geri çekilir.
   const h=raise*raise*(3-2*raise),low=1-h,k=(comfort?.15:1)*(1-.75*aim),step=sin(phase+.43),nod=cos(phase*2-.83),near=smooth(.95-gap,0,.5)*(1-.6*aim),kk=kick.a
   if(pistolUp){
    // Kalçada kabza ve parmaklar karede kalır; duvara yaklaşınca aşağı değil, göğse çekilir.
    one.set(T.MathUtils.lerp(-.152,0,aim)+k*bob*.0058*step-.06*low,T.MathUtils.lerp(-.084,-.0245,aim)+k*bob*.0052*nod+.012*near-.26*low+.018*kk,T.MathUtils.lerp(-.385,-.31,aim)+.08*near+.075*kk+.12*low)
    e.set(T.MathUtils.lerp(.045,.0045,aim)+.42*kk+k*bob*.0085*nod-.95*low,T.MathUtils.lerp(-.075,0,aim)+k*bob*.0098*step+.35*low,T.MathUtils.lerp(.10,0,aim)+k*bob*.014*step+.06*kk)
   }else{
    // Şişe boynundan tutulur, gövdesi yukarıda. Konfor kipinde savurma küçülür; boş elin inişi küçülmez.
    const [px,py,pz]=HOLD.at,[rx,ry,rz]=HOLD.turn,s=swing<0?pose.fill(0):toss(swing),c=comfort?.35:1,sink=gone?T.MathUtils.lerp(c,1,min(1,(swing-OFF)/.08)):c
    one.set(px+k*bob*.0058*step-.05*low+c*s[0],py+k*bob*.0052*nod-.03*near-.30*low+sink*s[1],pz+.14*near+.1*low+c*s[2])
    e.set(rx+k*bob*.0085*nod-.6*low+c*s[3],ry+k*bob*.0098*step+c*s[4],rz+k*bob*.014*step+c*s[5])
   }
   // Omuz gövdeyle, bilek nişanla döner: kol ikisinin ortasında durur.
   root.position.copy(one).applyQuaternion(mid.copy(cam.quaternion).slerp(base,.5)).add(cam.position)
   root.quaternion.copy(base).multiply(q.setFromEuler(e));root.updateMatrixWorld(true)
   if(pistolUp)trigger(dt,cam,comfort)
   if(swing>=OFF&&!gone){hurl(cam);gone=true;release(true)}
  }}
}
