import {trail} from './bodycam.js'
import * as T from 'three'
import {heightAt} from './gardener-nav.js'
import {motion} from './interact.js'
import {MUZZLE,SIGHTS} from './revolver.js'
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
// Ön kol gövdeden, alttan ve hafif soldan gelir: fener kolunun aynası. Tabanı gözden 60 cm'yi geçmez: mercek eldekini oradan tanır.
// roll: etiketin yazısı bakana döner. low: çantadayken, near: duvar dibindeyken duruşa eklenen [sağa, yukarı, geriye, öne eğilme].
// Savururken dirsek hep elin altında kalır: bilek duruştan öne eğilirse, hızla yukarı bakınca mont kolunun açık ucu kareye girer.
export const HOLD={at:[-.185,-.205,-.425],turn:[.93,-.16,-.35],roll:-.17,low:[-.02,-.34,.06,-.55],near:[0,-.015,.06,.2]}
const OFF=.165,DONE=.36,THROW=[[0,0,0,0,0,0,0],[.095,-.015,.055,.08,.45,.04,0],[OFF,.07,.045,-.07,.05,.04,0],[.21,.08,-.005,-.065,.08,.04,.02],[DONE,.025,-.36,.04,.05,0,0]]
const pose=new Float32Array(6)
function toss(t){
 let i=1;while(i<THROW.length-1&&t>THROW[i][0])i++
 const a=THROW[i-1],b=THROW[i],u=Math.min(1,(t-a[0])/(b[0]-a[0])),k=i===2?u*u:i===3?u*(2-u):u*u*(3-2*u)
 for(let j=0;j<6;j++)pose[j]=a[j+1]+(b[j+1]-a[j+1])*k
 return pose
}
export function armoury(g){
 const {scene,act,P,layout,puzzle,say,moving,notes,dirty}=g
 const {bottles,shards,wrecks,veil,slide,front,gun,held,drawn,dress,release}=layout.arms
 const root=new T.Group();root.name='Eldeki eşya';root.visible=false;scene.add(root)
 for(const o of Object.values(held)){o.visible=false;root.add(o)}
 // Sol eller kendi duruşlarıyla örülür (sise-el.js, revolver.js); deri ve mont fener elininkidir.
 dress(slot=>scene.getObjectByName('El feneri / '+slot)?.material)
 const fire=blast(scene,g)

 // Tabanca eldeyken sağ tık: okunacak bir şeye bakıyorsa eski yakınlaşmadır, tabanca kadrajın altına iner; değilse
 // nişandır. Bahçıvan görünürken, kovalarken ve ateşin ardından (tetik, sn) hep nişandır. Kip, hedef bir süre
 // değişmeden değişmez: nişangâh kenarda gezerken el inip kalkmaz. acele: tehlikede tabanca hızlı kalkar.
 const okuma={on:false,basili:false,t:0,tetik:0,acele:false},KOVAR=new Set(['kovalama','vurus','sersem'])
 const goz=new T.Raycaster(),orta=new T.Vector2();goz.layers.enable(1)
 function okunur(cam){
  if(act.current)return true
  goz.setFromCamera(orta,cam);goz.far=3.2
  const hit=goz.intersectObjects([g.secim.box,...Object.values(g.izler.items).filter(i=>i.id!=='ip'&&i.paper.group.visible).map(i=>i.hit)],true)[0]
  return !!hit&&!act.blocked(goz.ray,hit.distance-.02)
 }
 function bakis(dt,cam,sight){
  okuma.tetik=max(0,okuma.tetik-dt)
  if(kit.raise===1||kit.want!=='tabanca')okuma.acele=false
  if(!sight||kit.want!=='tabanca'){okuma.on=okuma.basili=false;okuma.t=0;return false}
  const h=him();if(KOVAR.has(h.state)||!h.absent&&h.line(P.x,P.z,h.x,h.z)>0)okuma.tetik=max(okuma.tetik,1.5)
  if(okuma.tetik>0){if(okuma.on)okuma.acele=true;okuma.on=false;okuma.t=0}
  else{
   const to=okunur(cam)
   if(!okuma.basili)okuma.on=to
   else if(to===okuma.on)okuma.t=0
   else if((okuma.t+=dt)>(okuma.on?.6:.35)){okuma.on=to;okuma.t=0}
  }
  okuma.basili=true;return okuma.on
 }

 // Tabanca: yer (cekmece, bende, yerde), kalan fişek, topun dönüşü. pull: tetik çekilirken 0-1.
 const pistol={place:'cekmece',rounds:ARMS.rounds,turn:0,pull:0,hits:0,dry:false},bag={b:null}
 const kit=inventory({
  tabanca:{key:'Digit1',get up(){return okuma.acele?4.5:1.75},down:2.1,has:()=>pistol.place==='bende',size:ARMS.rounds,count:()=>pistol.rounds,verb:()=>pistol.rounds?'Ateş et':''},
  sise:{key:'Digit2',has:()=>!!bag.b,verb:()=>'Fırlat'}
 },{draw:id=>id==='tabanca'?sound.at('silah-cek',null,{volume:.7}):sound.at('sakla-cik',null,{volume:.3,rate:1.3}),
  put:id=>id==='tabanca'?sound.at('silah-koy',null,{volume:.65}):sound.at('sakla-gir',null,{volume:.3,rate:1.3})})
 // swing: savurmanın saati (sn), -1 iken el durur. gone: şişe elden çıktı.
 let swing=-1,gone=false
 const still=()=>{if(swing<0)return;swing=-1;if(gone){gone=false;release(false)}}
 let cool=0,flying=null,told=false,aim=0
 // Geri tepme: bilekten yukarı dönüş (radyan), kola binen itiş (m) ve kameranın yukarı sıçrayışı
 const kick={a:0,v:0},shove={a:0,v:0},climb={a:0,v:0,was:0}

 // ── Yere bırakmak, almak ────────────────────────────────────────────────────────
 function lay(o,x,y,z,a,r){o.position.set(x-.22*sin(a),y+r,z-.22*cos(a));o.rotation.set(0,a,PI/2);o.visible=true}
 // Tabanca yan yatar, namlusu ileride.
 function layGun(x,y,z,a){
  const m=gun.model;scene.attach(m);m.position.set(x-.1*sin(a),y+.019,z-.1*cos(a));m.quaternion.setFromEuler(new T.Euler(0,a,0)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),PI/2));m.visible=true
  pistol.place='yerde';gun.parts.set(pistol.rounds,pistol.turn);gun.floor.position.copy(m.position);gun.floor.updateMatrixWorld()
 }
 // Yalnız eldeki düşer: kılıftaki tabanca ve çantadaki şişe durur. Saklandığı yerden çekilenin elindeki de önüne düşer.
 function drop([x,z]=g.hide.spot?.out??[P.x,P.z]){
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
   grab(b);if(!told){told=true;say('Boş bir şişe.',2200)}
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

 // Nişan: gezin kertiği, arpacık ve bakış aynı çizgide; ikisi nokta görünsün diye ortanın kıl payı altında.
 const EYE=.31,LOW=.0032,[gu,gv]=SIGHTS.gez,[au,av]=SIGHTS.arpacik,DIP=(-LOW*(au-gu)-(av-gv))/(au-gu),RISE=-LOW*(EYE+gu)-gv-gu*DIP
 const line=new T.Vector3(0,0,-1),base=new T.Quaternion(),mid=new T.Quaternion(),turn=trail(),tip=trail(),lag=trail(),dip=trail()
 // reach: duvara yaklaşınca geri çekilme. Kapı kenarında uzaklık atlar, kol atlamaz.
 let reach=0,spun=null,nodded=0,clock=0
 const palm=held.sise.children[0];palm.rotation.z=HOLD.roll
 const dir=new T.Vector3(),from=new T.Vector3(),ray=new T.Ray(),v=new T.Vector3(),m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),eye=e.clone(),one=new T.Vector3()
 // Yerdeki şişenin tabanı → eldekinin ekseni (defense-models.js: örgü .235 kaldırılıp yatırılır)
 const UPRIGHT=new T.Matrix4().makeTranslation(0,0,-.235).multiply(new T.Matrix4().makeRotationX(PI/2))
 const him=()=>g.gardener,MID=new T.Vector3(0,.115,0) // tabandan ağırlık merkezine: havada bunun çevresinde döner
 // Kapalı kanat ve cam da keser (yol ızgarası bilir)
 const open=(a,b,c,d)=>him().line(a,b,c,d)===1
 // Sol tık. Kullanıldıysa true.
 function use(cam){
  // Okurken basılan tetik ateş etmez, tabancayı kaldırır.
  if(okuma.on){okuma.tetik=2.5;return false}
  const id=kit.now;if(!id||id!==kit.want||cool>0||kit.raise<.6||swing>=0)return false
  if(id==='sise')swing=0;else{if(pistol.pull)return false;pistol.pull=1e-6;cool=ARMS.again}
  return true
 }
 function hurl(cam){
  dir.copy(line);from.copy(cam.position)
  const b=bag.b,o=b.group,glass=b.model.children[0];o.visible=true;b.state='havada';b.model.add(veil);veil.visible=glass.castShadow=true;glass.renderOrder=2
  v.set(-.1,-.07,-.35).applyQuaternion(cam.quaternion);from.add(v)
  // Atan el duvarın içindeyse şişe elin önünde kırılır.
  ray.origin.copy(cam.position);ray.direction.copy(v).normalize();if(act.blocked(ray,v.length()))from.copy(cam.position).addScaledVector(dir,.05)
  // Elden, bakışın ortasına doğru çıkar.
  v.copy(cam.position).addScaledVector(dir,7).sub(from).normalize().multiplyScalar(ARMS.speed);v.y+=ARMS.lift
  // Görünen şişe elin bıraktığı yerden, elin tuttuğu açıyla çıkar; aradaki pay ilk anda erir.
  m4.copy(palm.matrixWorld).multiply(UPRIGHT).decompose(o.position,o.quaternion,one)
  flying={b,at:from.clone(),v:v.clone(),t:0,off:one.copy(MID).applyQuaternion(o.quaternion).add(o.position).sub(from).clone(),axis:new T.Vector3(-v.z,0,v.x).normalize()};sound.at('sise-savur',null,{volume:1});bag.b=null;kit.lose()
 }
 // Horoz düştü. Boş yuvada yalnız tık; doluysa ilk engele ya da gövdeye kadar gider.
 function bang(cam,comfort){
  pistol.turn++;kit.show(4);okuma.tetik=2.5
  if(!pistol.rounds){sound.at('silah-bos',null,{volume:.8});kick.v-=comfort?.1:.28;if(!pistol.dry){pistol.dry=true;say('Boş.',1400)}return}
  pistol.rounds--;drawn.set(pistol.rounds,pistol.turn);dir.copy(line);from.copy(cam.position)
  kick.v+=comfort?2.6:7.6;shove.v+=comfort?.5:1.7;climb.v+=comfort?.18:.95
  v.set(0,.002,-MUZZLE-.01).applyMatrix4(held.tabanca.matrixWorld);fire.start(v,dir,{comfort});sound.at('silah-ates',null,{volume:1});sound.duck(2.2,.25)
  let l=0;ray.origin.copy(from);ray.direction.copy(dir);while(l<ARMS.reach&&!act.blocked(ray,l+.25)&&open(from.x,from.z,from.x+dir.x*(l+.25),from.z+dir.z*(l+.25)))l+=.25
  const h=him(),flat=hypot(dir.x,dir.z)||1,ax=h.x-from.x,az=h.z-from.z,along=(ax*dir.x+az*dir.z)/flat,side=(ax*dir.z-az*dir.x)/flat,y=from.y+dir.y/flat*along-h.level
  const tall=h.kneeling?1.35:1.95,good=h.home&&!P.up&&along>0&&along/flat<l+.45&&abs(side)<ARMS.wide+.008*along&&y>.05&&y<tall&&h.clearTo(from.x,from.z)
  if(good&&h.shot({sec:pistol.hits?ARMS.later:ARMS.first,limp:ARMS.limp,high:y>(h.kneeling?.75:1.08)})){pistol.hits++;return}
  // Iskalayan kurşunun sesi bütün evde duyulur; kurşun duvarda toz kaldırır.
  if(l<ARMS.reach)fire.dust(one.copy(from).addScaledVector(dir,l-.02),dir)
  h.noise(P.x,P.z,ARMS.bang,'silah');h.summon(ARMS.call)
 }
 function place(f,dt){
  const o=f.b.group;o.rotateOnWorldAxis(f.axis,-dt*11)
  o.position.copy(f.at).addScaledVector(f.off,max(0,1-f.t/.14)).sub(one.copy(MID).applyQuaternion(o.quaternion))
 }
 // ── Kırılma ─────────────────────────────────────────────────────────────────────
 // Işının bu yöndeki ilk engele uzaklığı (m); yoksa far.
 function gapTo(at,x,y,z,far){
  ray.origin.copy(at);ray.direction.set(x,y,z)
  const shut=l=>act.blocked(ray,l)||!open(at.x,at.z,at.x+x*l,at.z+z*l);if(!shut(far))return far
  let a=0,b=far;for(let i=0;i<7;i++){const m=(a+b)/2;if(shut(m))b=m;else a=m}return a
 }
 // Çarpılan yüz: ev eksenlere dik olduğu için en yakın yüzün yönü yeter. n: yüzün baktığı yön, d: düzlemin yeri.
 const n=new T.Vector3(),hub=new T.Vector3(),spin=new T.Vector3(),arm=new T.Vector3(),push=new T.Vector3()
 function facing(at,v){
  let best=.3;n.set(0,0,0)
  const y=at.y-heightAt(at.x,at.z);if(v.y<0&&y<.16){best=y;n.set(0,1,0)}
  for(const [x,y,z] of [[Math.sign(v.x),0,0],[0,0,Math.sign(v.z)],[0,-1,0]]){if(!x&&!y&&!z)continue;const d=gapTo(at,x,y,z,.3);if(d<best-.004){best=d;n.set(-x,-y,-z)}}
  if(!n.lengthSq()){n.copy(v).normalize().negate();best=.02}
  return n.dot(at)-best
 }
 // Yerdeki takımlar, eskiden yeniye. Üçten fazlası kalmaz: dördüncü şişe kırılınca ilki solar.
 const lying=[]
 function clear(w){w.group.visible=false;w.thaw();w.live=false;w.gone=0;const i=lying.indexOf(w);if(i>=0)lying.splice(i,1);for(const c of w.chips??[]){c.k=0;crumb(c)}shards.instanceMatrix.needsUpdate=true;dirty()}
 function burst(at,v,body){
  const speed=min(1.15,v.length()/ARMS.speed),o=flying.b.group,rnd=(a,b)=>a+(b-a)*Math.random();let d
  if(body){n.set(at.x-body.x,0,at.z-body.z).normalize();d=n.x*body.x+n.z*body.z+.19}else d=facing(at,v)
  const w=wrecks.find(w=>!w.live)??lying[0];if(w.live)clear(w)
  while(lying.length>2&&lying.filter(w=>!w.gone).length>2)lying.find(w=>!w.gone).gone=1e-6
  w.live=true;w.group.visible=true;w.gone=0;w.rest=0;w.thaw();w.fade(1);lying.push(w)
  // Parçalar şişenin o andaki yerinde ve açısında doğar; yüzün içinde kalan kadar geri itilir.
  o.updateMatrixWorld(true);m4.copy(o.children[0].matrixWorld).decompose(hub,q,one);let deep=9
  for(const p of w.pieces){
   p.pos??=new T.Vector3();p.q??=new T.Quaternion();p.v??=new T.Vector3();p.w??=new T.Vector3()
   p.pos.copy(p.at).applyMatrix4(m4);p.q.copy(q);p.still=0;p.age=0;p.ground=null;for(const h of p.hull)deep=min(deep,one.copy(h).applyQuaternion(q).add(p.pos).dot(n)-d)
  }
  if(deep<.004||body)for(const p of w.pieces)p.pos.addScaledVector(n,.004-deep)
  hub.copy(MID).applyQuaternion(o.quaternion).add(o.position);if(deep<.004||body)hub.addScaledVector(n,.004-deep)
  // Köşede ikinci bir yüzün içinde doğan parça şişenin ortasına çekilir.
  for(const p of w.pieces){ray.origin.copy(at).addScaledVector(n,.02);ray.direction.copy(p.pos).sub(ray.origin);const l=ray.direction.length();if(l<.01)continue;ray.direction.divideScalar(l);if(act.blocked(ray,l+.02)||!open(at.x,at.z,p.pos.x,p.pos.z))p.pos.copy(ray.origin).addScaledVector(n,.03)}
  // Hız: yüz boyunca giden pay sürer, dik gelen pay cılız geri döner, üstüne patlamanın açılışı biner.
  const into=v.dot(n);push.copy(v).addScaledVector(n,-into)
  const kickOff=(p,mass)=>{
   arm.copy(p.pos).sub(hub);const out=arm.length()||1;arm.divideScalar(out)
   p.v.copy(push).multiplyScalar(rnd(.26,.46)).addScaledVector(n,-into*rnd(.07,.2)).addScaledVector(arm,speed*rnd(.5,1.25)/mass)
   p.v.x+=rnd(-.3,.3);p.v.y+=rnd(0,.5)*speed;p.v.z+=rnd(-.3,.3)
   if(p.v.dot(n)<.1)p.v.addScaledVector(n,.1-p.v.dot(n))
  }
  for(const p of w.pieces){const mass=p.size>.032?1.5:1;kickOff(p,mass);p.w.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(11*speed/mass).addScaledVector(f3.crossVectors(push,n),-.9/mass)}
  // Az sayıda küçük kırık
  const first=wrecks.indexOf(w)*12;w.chips=[]
  for(let i=0;i<12;i++){const c={i:first+i,pos:new T.Vector3(rnd(-.03,.03),rnd(-.03,.03),rnd(-.03,.03)).add(hub),v:new T.Vector3(),q:new T.Quaternion().random(),w:rnd(9,26),k:rnd(.007,.02),t:0,on:true};c.k0=c.k;c.spin=new T.Vector3().randomDirection();kickOff(c,.62);w.chips.push(c)}
  shards.visible=true;settle(w,1/240)
 }
 const f3=new T.Vector3(),r1=new T.Vector3(),u1=new T.Vector3(),low=[]
 // Parçanın altındaki yüzey: zemin ya da eşyanın üstü.
 function under(p,dt){
  const y=heightAt(p.pos.x,p.pos.z);let l=max(.09,p.size*2)-min(0,p.v.y)*dt;if(p.pos.y-l<=y)return y
  // Işın biraz yukarıdan çıkar: hızla gömülen parça masanın içinde kalmaz.
  l+=.03;ray.origin.copy(p.pos).y+=.03;ray.direction.set(0,-1,0);if(!act.blocked(ray,l))return y
  let a=0,b=l;for(let i=0;i<8;i++){const m=(a+b)/2;if(act.blocked(ray,m))b=m;else a=m}return p.pos.y+.03-b
 }
 // Kırık cam katı cisimdir: uçları yere değer, seker, döner, yüzünün üstüne yatıp durur.
 function rigid(p,dt){
  if(p.still>.22)return true
  p.age+=dt;p.ground=under(p,dt)
  // Duvar ve kapalı kapı
  const sx=p.v.x*dt,sz=p.v.z*dt,sl=hypot(sx,sz);if(sl>1e-4){
   ray.origin.copy(p.pos);ray.direction.set(sx/sl,0,sz/sl);if(act.blocked(ray,sl+.02)||!open(p.pos.x,p.pos.z,p.pos.x+sx*(1+.02/sl),p.pos.z+sz*(1+.02/sl))){p.v.x*=-.22;p.v.z*=-.22}
  }
  const n=max(1,Math.ceil(dt*300)),h=dt/n;let touch=false
  for(let s=0;s<n;s++){
   p.v.y-=9.81*h;p.pos.addScaledVector(p.v,h);const a=p.w.length();if(a>1e-4)p.q.premultiply(mid.setFromAxisAngle(r1.copy(p.w).divideScalar(a),a*h))
   let deep=0;low.length=0
   for(const c of p.hull){r1.copy(c).applyQuaternion(p.q);const y=p.pos.y+r1.y-p.ground;if(y<.0006){low.push(c);deep=min(deep,y)}}
   for(const c of low){
    r1.copy(c).applyQuaternion(p.q);u1.crossVectors(p.w,r1).add(p.v);if(u1.y>=0)continue
    // Dik vuruş, sonra sürtünme
    const j=-(1+(u1.y<-.45?.27:0))*u1.y/(1+(r1.x*r1.x+r1.z*r1.z)/p.gyr)
    p.v.y+=j;p.w.x+=-r1.z*j/p.gyr;p.w.z+=r1.x*j/p.gyr
    u1.crossVectors(p.w,r1).add(p.v);u1.y=0;const t=u1.length();if(t>1e-4){u1.divideScalar(-t);f3.crossVectors(r1,u1);const k=min(.42*j,t/(1+f3.lengthSq()/p.gyr));p.v.addScaledVector(u1,k);p.w.addScaledVector(f3,k/p.gyr)}
   }
   if(low.length){touch=true;p.pos.y-=deep*.5;const e=Math.exp(-h*(3.2+max(0,p.age-1.2)*6));p.w.multiplyScalar(e);p.v.x*=e;p.v.z*=e}
  }
  p.still=touch&&p.v.lengthSq()<.012&&p.w.lengthSq()<1.1||p.age>2.8&&touch?p.still+dt:0
  return false
 }
 function crumb(c){shards.setMatrixAt(c.i,m4.compose(c.pos,c.q,one.setScalar(c.k)))}
 function settle(w,dt){
  let done=true
  for(const p of w.pieces){if(!rigid(p,dt))done=false;p.node.position.copy(p.pos);p.node.quaternion.copy(p.q)}
  for(const c of w.chips){
   if(!c.on)continue
   c.t+=dt;c.v.y-=9.81*dt;one.copy(c.pos).addScaledVector(c.v,dt);const y=heightAt(one.x,one.z)+.09*c.k+.0005
   if(!open(c.pos.x,c.pos.z,one.x,one.z)){one.x=c.pos.x;one.z=c.pos.z;c.v.x*=-.3;c.v.z*=-.3}
   if(one.y<y){one.y=y;const hard=c.v.y<-.5;c.v.y*=hard?-.3:0;c.v.x*=.55;c.v.z*=.55;c.w*=.45
    // Son sekişte yassı yüzüne yatar.
    if(!hard){c.on=false;c.q.setFromAxisAngle(f3.set(0,1,0),c.t*40)}}
   c.pos.copy(one);if(c.on)c.q.premultiply(mid.setFromAxisAngle(c.spin,c.w*dt));crumb(c)
  }
  shards.instanceMatrix.needsUpdate=true
  if(done&&w.chips.every(c=>!c.on)){w.rest=1;w.freeze();dirty()}
 }
 function wreckage(dt){
  for(let i=lying.length-1;i>=0;i--){
   const w=lying[i];if(!w.rest)settle(w,dt);if(!w.gone)continue
   w.gone+=dt/1.8;const k=max(0,1-w.gone);w.fade(k);for(const c of w.chips){c.k=c.k0*k;crumb(c)}shards.instanceMatrix.needsUpdate=true
   if(w.gone>=1)clear(w)
  }
 }
 function shatter(at,hit){
  const b=flying.b
  sound.at('sise-kir',at.toArray(),{near:2.6,roll:.8,volume:1,rate:.96+.08*Math.random()})
  burst(at,flying.v,hit&&him());b.state='kirik';b.group.visible=false;flying=null
  if(!hit)him().noise(at.x,at.z,ARMS.noise,'cam')
 }
 function fly(dt){
  const f=flying,n=4,h=dt/n;f.t+=dt
  for(let i=0;i<n&&flying;i++){
   f.v.y-=9.81*h;v.copy(f.v).multiplyScalar(h);const l=v.length(),b=him()
   ray.origin.copy(f.at);ray.direction.copy(v).normalize()
   const x=f.at.x+v.x,y=f.at.y+v.y,z=f.at.z+v.z
   if(b.home&&hypot(b.x-x,b.z-z)<.36&&y>b.level&&y<b.level+1.98&&b.stun(ARMS.stun,{slow:ARMS.slow,at:[x,y,z],way:[f.v.x,f.v.z]})){sound.at('bahce-duvar',[x,y,z],{volume:.5,rate:1.3});shatter(f.at,true);return}
   if(y<heightAt(x,z)+.03||f.t>4||act.blocked(ray,l+.05)||!open(f.at.x,f.at.z,x,z)){shatter(f.at,false);return}
   f.at.add(v)
  }
  place(f,dt)
 }
 // Tepme yayı: çabuk kalkar, ağır iner.
 const spring=(s,dt,w,z)=>{const n=max(1,Math.ceil(dt*240)),h=dt/n;for(let i=0;i<n;i++){s.v+=(-s.a*w*w-2*z*w*s.v)*h;s.a+=s.v*h}}
 function recoil(dt){
  if(!kick.a&&!kick.v&&!shove.a&&!shove.v&&!climb.a&&!climb.v)return
  spring(kick,dt,12.5,.60);spring(shove,dt,23,.72);spring(climb,dt,11,.8);for(const s of [kick,shove])if(abs(s.a)+abs(s.v)<1e-4)s.a=s.v=0
  if(abs(climb.a)+abs(climb.v)<1e-4)climb.a=climb.v=0
  const d=climb.a-climb.was;climb.was=climb.a;if(d)g.look(P.yaw+d*.22,T.MathUtils.clamp(P.pitch+d,-1.42,1.41))
 }
 // Çift hareketli tetik: çekilirken horoz kalkar, top bir diş döner; top kilitlenince horoz düşer.
 const PULL=.1
 function trigger(dt,cam,comfort){
  if(pistol.pull>0&&pistol.pull<1){pistol.pull=min(1,pistol.pull+dt/PULL);if(pistol.pull===1){pistol.back=1;bang(cam,comfort)}}
  if(pistol.pull===1&&(pistol.back-=dt*5)<=0)pistol.pull=0
  const p=pistol.pull,cocking=p>0&&p<1
  drawn.set(pistol.rounds,pistol.turn+(cocking?smooth(p,.06,.86):0),cocking?p<.9?p/.9:(1-p)/.1:0,cocking?p:p===1?max(0,pistol.back):0)
 }
 return {use,drop,drawer,kit,pistol,
  key:code=>kit.press(code),
  get held(){return kit.want},get reading(){return okuma.on},get sight(){return aim},get raised(){return kit.raise},get flying(){return !!flying},get tip(){return kit.shown},get rounds(){return pistol.rounds},
  // Sınama: eşyayı doğrudan ele verir.
  give(kind,room){
   if(kind==='tabanca'){drawer.open=true;drawer.t=1;pistol.rounds=ARMS.rounds;pistol.turn=0;pickGun()}
   else grab(bottles.find(b=>room?b.room===room:b.state==='yerde')??bottles[0])
   still();kit.update(0,{});kit.update(1,{});kit.update(1,{});cool=0},
  hide(draw){const w=root.visible;root.visible=false;draw();root.visible=w},
  // busy: eller başka işte; eşya kadrajın altına iner. caught: yakalandı, eldeki düşer. sight: sağ tıkla nişan.
  update(dt,cam,{phase=0,bob=0,comfort=false,busy=false,caught=false,gap=4,sight=false}={}){
   if(!dt)return
   if(bakis(dt,cam,sight)){busy=true;sight=false}
   cam.getWorldDirection(line)
   const grip=kit.now==='sise'||gone,r=cam.rotation
   // Şişe fener elinin yayıyla döner, ağırlığı kadar geç.
   // Şişe fener elinin yayıyla döner, ağırlığı kadar geç; tabanca kameraya bağlıdır.
   {const w=comfort?38:14.5,z=comfort?1:.8;e.set(tip.to(r.x,dt,w,z),turn.to(r.y,dt,w,z),r.z);base.copy(cam.quaternion);if(grip)base.setFromEuler(e)}
   if(caught)drop()
   if(puzzle.state.pressure===0&&puzzle.state.drain&&!drawer.open){drawer.toggle();sound.at('cekmece-kendi',slide.position.toArray(),{volume:.9,near:2,muffle:P.room==='E'?0:900})}
   cool-=dt;kit.update(dt,{busy,hidden:busy||caught,near:him().near<7&&him().state==='kovalama'})
   if(flying)fly(dt)
   if(lying.length)wreckage(dt)
   recoil(dt);fire.update(dt,cam,held.tabanca)
   // Savurma: eller meşgulse ya da şişe değiştiyse yarıda kalır; atıldıktan sonra boş el iner.
   if(swing>=0){swing+=dt;if(gone?kit.now||caught||swing>=DONE:busy||caught||kit.want!=='sise'||kit.now!=='sise')still()}
   const raise=gone?1:kit.raise;root.visible=raise>0;aim=damp(aim,sight&&kit.now==='tabanca'&&raise===1?1:0,13,dt)
   if(!raise){if(pistol.pull)pistol.pull=0;spun=null;return}
   const pistolUp=kit.now==='tabanca'&&!gone;held.sise.visible=!pistolUp;held.tabanca.visible=pistolUp
   // Fener elinin duruşu, solda: adımla salınır, duvara yaklaşınca geri çekilir.
   clock+=dt;reach=damp(reach,smooth(.95-gap,0,.5),9,dt)
   const h=raise*raise*(3-2*raise),low=1-h,k=(comfort?.15:1)*(1-.75*aim),step=sin(phase+.43),nod=cos(phase*2-.83),near=reach*(1-.6*aim),kk=kick.a
   if(pistolUp){
    // Kalçada kabza ve parmaklar karede kalır; duvara yaklaşınca aşağı değil, göğse çekilir.
    one.set(T.MathUtils.lerp(-.152,0,aim)+k*bob*.0058*step-.06*low,T.MathUtils.lerp(-.084,RISE,aim)+k*bob*.0052*nod+.012*near-.26*low+.07*kk,T.MathUtils.lerp(-.385,-EYE,aim)+.08*near+.05*kk+shove.a+.12*low)
    e.set(T.MathUtils.lerp(.045,DIP,aim)+kk+k*bob*.0085*nod-.95*low,T.MathUtils.lerp(-.075,0,aim)+k*bob*.0098*step+.35*low,T.MathUtils.lerp(.10,0,aim)+k*bob*.014*step+.16*kk)
   }else{
    // Şişe boynundan tutulur, gövdesi yukarıda. Konfor kipinde savurma küçülür; boş elin inişi küçülmez.
    const [px,py,pz]=HOLD.at,[rx,ry,rz]=HOLD.turn,{low:l,near:n}=HOLD,s=swing<0?pose.fill(0):toss(swing),c=comfort?.35:1,sink=gone?T.MathUtils.lerp(c,1,min(1,(swing-OFF)/.08)):c
    one.set(px+k*bob*.0058*step+low*l[0]+near*n[0]+c*s[0],py+k*bob*.0052*nod+k*.0018*sin(clock*1.53+1)+low*l[1]+near*n[1]+sink*s[1],pz+k*bob*.004*step+low*l[2]+near*n[2]+c*s[2])
    e.set(rx+k*bob*.0085*nod+low*l[3]+near*n[3]+c*s[3],ry+k*bob*.0098*step+c*s[4],rz+k*bob*.014*step+c*s[5])
   }
   // Omuz gövdeyle, bilek nişanla döner: kol ikisinin ortasında durur.
   root.quaternion.copy(base)
   if(pistolUp)mid.copy(cam.quaternion).slerp(base,.5)
   else{
    // Fener elindeki gibi: bilek nişana döner, kol yarısı kadar yer değiştirir. Ağır taban dönüşte geride kalır, sallanmadan yetişir.
    const rate=spun===null?0:T.MathUtils.clamp((turn.at-spun)/dt,-4,4),rise=spun===null?0:T.MathUtils.clamp((tip.at-nodded)/dt,-4,4),c=comfort?0:.5
    spun=turn.at;nodded=tip.at
    root.quaternion.multiply(q.setFromAxisAngle(f3.set(0,0,1),lag.to(-.026*rate*c,dt,13,.95))).multiply(q.setFromAxisAngle(f3.set(1,0,0),dip.to(-.02*rise*c,dt,13,.95)))
    mid.setFromEuler(eye.set(r.x+(tip.at-r.x)*.5,r.y+(turn.at-r.y)*.5,r.z))
   }
   root.position.copy(one).applyQuaternion(mid).add(cam.position)
   root.quaternion.multiply(q.setFromEuler(e));root.updateMatrixWorld(true)
   if(pistolUp)trigger(dt,cam,comfort)
   if(swing>=OFF&&!gone){hurl(cam);gone=true;release(true)}
  }}
}
