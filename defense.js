import * as T from 'three'
import {heightAt} from './gardener-nav.js'
import {motion} from './interact.js'
import * as sound from './sound.js'

// Elde taşınan savunma. Hiçbiri öldürmez: şişe sendeletir, seradaki tek ok bayıltır.
// Aynı anda bir eşya taşınır; yakalanınca elden düşer ve düştüğü yerden yine alınabilir.
export const ARMS={speed:9.2,lift:1.5,stun:2.5,slow:6,noise:11,reach:5,wide:.42,sleep:12}
const {sin,cos,hypot,max,min,PI}=Math,smooth=T.MathUtils.smoothstep
export function armoury(g){
 const {scene,act,P,layout,puzzle,say,torch,moving,notes,dirty}=g
 const {bottles,shards,slide,front,gun,held,dart}=layout.arms
 const root=new T.Group();root.name='Eldeki eşya';root.visible=false;scene.add(root)
 for(const o of Object.values(held)){o.visible=false;root.add(o)}
 // Sol el, sağ eldeki fenerin eli ve kolunun aynadaki eşi: aynı örgü, aynı malzeme.
 const mirror=new T.Group();mirror.scale.x=-1;root.add(mirror)
 for(const slot of ['deri','kumas']){const o=scene.getObjectByName('El feneri / '+slot);if(!o)continue;const h=new T.Mesh(o.geometry,o.material);h.name='Sol el / '+slot;h.frustumCulled=false;h.receiveShadow=true;mirror.add(h)}
 scene.add(dart);dart.visible=false;dart.name='Ok'
 const tip=document.createElement('div');tip.id='el'
 tip.style.cssText='position:absolute;left:4%;bottom:15%;pointer-events:none;font:600 14px Arial;letter-spacing:.05em;color:#f2f0e6;text-shadow:0 1px 4px #000;opacity:0;transition:opacity .35s'
 tip.innerHTML='<b style="display:inline-block;padding:1px 6px;margin-right:8px;border:1px solid #f2f0e6a0;border-radius:3px">Sol tık</b><span></span>';document.body.append(tip)

 // item: {kind:'sise',b} ya da {kind:'ok'}
 let item=null,raise=0,last=null,shown=0,cool=0,flying=null,shot=null,told=false,next=0,kick=0,said=''
 const chips=[],spin=[]
 const gunAt={place:'cekmece'}
 function take(it){item=it;last=it;shown=6;cool=.35;raise=0;sound.at('pick',null,{volume:.8});dirty()}
 // Yere bırak: oyuncunun ayağının dibine, yan yatmış.
 function drop(x=P.x,z=P.z){
  if(!item)return
  const y=P.up?null:heightAt(x,z),a=P.yaw+.9;item.kind==='sise'?lay(item.b.group,x,y??0,z,a,.037):layGun(x,y??0,z,a)
  if(item.kind==='sise')item.b.state='yerde'
  item=null;shown=0;dirty()
 }
 function lay(o,x,y,z,a,r){o.position.set(x-.22*sin(a),y+r,z-.22*cos(a));o.rotation.set(0,a,PI/2);o.visible=true}
 function layGun(x,y,z,a){const m=gun.model;scene.attach(m);m.position.set(x-.2*sin(a),y+.025,z-.2*cos(a));m.rotation.set(0,a,0);m.visible=true;gunAt.place='yerde';gun.floor.position.copy(m.position);gun.floor.updateMatrixWorld()}
 for(const b of bottles){
  b.state='yerde'
  act.add({targets:[b.hit],range:2.3,enabled:()=>b.state==='yerde',label:()=>'Şişeyi al',use(){
   if(item?.kind==='ok'){say('Elimde ok cihazı var.',1800);return}
   if(item)drop(b.group.position.x,b.group.position.z)
   b.state='elde';b.group.visible=false;take({kind:'sise',b})
   if(!told){told=true;say('Boş bir şişe. İsabet ederse sendeler, ıskalarsam sese gider.',4200)}
  }})
 }
 // Bakım çekmecesi: hat doluyken su sürgüyü tutar, basınç sıfırlanınca yayı iter.
 const drawer=motion({speed:1.5,move:e=>{const k=.205*e;slide.position.x=layout.arms.home-k}})
 layout.arms.home=slide.position.x;moving.push(drawer)
 act.add({targets:[front],range:2.3,enabled:()=>!drawer.open,label:()=>'Çekmeceyi çek',use(){sound.at('kol',slide.position.toArray(),{volume:.8});say('Bakım çekmecesi. Sürgüsünü borudaki su tutuyor; basınç varken açılmaz.',3800);notes.know('cekmece')}})
 const pickGun=()=>{
  if(item)drop()
  puzzle.state.dart=true;notes.refresh();gun.model.visible=false;gunAt.place='elde';take({kind:'ok'})
  say('Bayıltıcı ok cihazı. İçinde tek ok var; dört beş metreden vurur.',4600)
 }
 act.add({targets:[gun.hit],range:2.3,enabled:()=>drawer.t>.8&&gunAt.place==='cekmece',label:()=>'Ok cihazını al',use:pickGun})
 gun.floor=new T.Mesh(new T.BoxGeometry(.34,.2,.34),new T.MeshBasicMaterial());gun.floor.visible=false;scene.add(gun.floor)
 act.add({targets:[gun.floor],range:2.3,enabled:()=>gunAt.place==='yerde',label:()=>'Ok cihazını al',use:pickGun})

 const dir=new T.Vector3(),from=new T.Vector3(),ray=new T.Ray(),v=new T.Vector3(),m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),one=new T.Vector3()
 const him=()=>g.gardener
 // Sol tık. Atıldıysa true.
 function use(cam){
  if(!item||cool>0||raise<.6)return false
  cam.getWorldDirection(dir);from.copy(cam.position)
  if(item.kind==='sise'){
   const b=item.b,o=b.group;o.visible=true;b.state='havada';o.rotation.set(0,P.yaw,0)
   v.set(-.16,-.12,-.35).applyQuaternion(cam.quaternion);from.add(v)
   // Atan el duvarın içindeyse şişe elin önünde kırılır.
   ray.origin.copy(cam.position);ray.direction.copy(v).normalize();if(act.blocked(ray,v.length()))from.copy(cam.position).addScaledVector(dir,.05)
   // Elden, bakışın ortasına doğru çıkar.
   v.copy(cam.position).addScaledVector(dir,7).sub(from).normalize().multiplyScalar(ARMS.speed);v.y+=ARMS.lift
   flying={b,at:from.clone(),v:v.clone(),t:0};o.position.copy(from);sound.at('sakla-cik',null,{volume:.5,rate:1.5})
   item=null
  }else{
   sound.at('pin',null,{volume:1,rate:1.3});sound.at('hiss',null,{volume:.55,rate:1.8});kick=1
   // İlk engele kadar gider; Bahçıvan yolundaysa ona saplanır.
   let l=0;ray.origin.copy(from);ray.direction.copy(dir);while(l<14&&!act.blocked(ray,l+.25)&&open(from.x,from.z,from.x+dir.x*(l+.25),from.z+dir.z*(l+.25)))l+=.25
   const h=him(),d=h.home?hypot(h.x-from.x,h.z-from.z):99,flat=hypot(dir.x,dir.z)||1,along=((h.x-from.x)*dir.x+(h.z-from.z)*dir.z)/flat,side=Math.abs((h.x-from.x)*dir.z-(h.z-from.z)*dir.x)/flat,y=from.y+dir.y/flat*along
   const good=d<ARMS.reach&&along>0&&side<ARMS.wide&&y>.15+h.level&&y<2+h.level&&h.clearTo(from.x,from.z)&&h.stun(ARMS.sleep,{kneel:true})
   dart.visible=true;shot={t:0,l:good?d:l,good,from:from.clone(),dir:dir.clone()};dart.quaternion.copy(cam.quaternion)
   if(good)sound.at('bahce-vurus',[h.x,1.2,h.z],{volume:.45,rate:1.25})
   gunAt.place='bitti';say(good?'Diz çöktü. Uzun sürmez.':'Iskaladım. Başka ok yok.',2600)
   // Boş cihaz elden bırakılır.
   item.empty=true;setGone=.7
  }
  shown=0;return true
 }
 let setGone=0
 // Kapalı kanat ve cam da keser (yol ızgarası bilir)
 const open=(a,b,c,d)=>him().line(a,b,c,d)===1
 function shatter(at,hit){
  const b=flying.b;b.state='kirik';b.group.visible=false;flying=null
  // Kırılma sesi: cam tıkırtısı üst üste, altında ince bir metalik dağılma.
  const p=at.toArray(),o={near:2.6,roll:.8};sound.at('cam-tik',p,{...o,volume:1.25,rate:1.18});sound.at('cam-tik',p,{...o,volume:1,rate:1.75,delay:.035});sound.at('cam-tik',p,{...o,volume:.7,rate:2.3,delay:.11});sound.at('tepsi',p,{...o,volume:.3,rate:2.2,delay:.01})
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
  const o=f.b.group;o.position.copy(f.at);o.rotation.x-=dt*11;o.rotation.z+=dt*3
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
 return {use,drop,drawer,
  get held(){return item?.kind??null},get raised(){return raise},get flying(){return !!flying},get tip(){return shown>0},
  // Sınama: eşyayı doğrudan ele verir.
  give(kind,room){if(item)drop();if(kind==='ok'){drawer.open=true;drawer.t=1;pickGun()}else{const b=bottles.find(b=>room?b.room===room:b.state==='yerde')??bottles[0];b.state='elde';b.group.visible=false;take({kind:'sise',b})}raise=1;cool=0},
  hide(draw){const w=root.visible;root.visible=false;draw();root.visible=w},
  // busy: eller başka işte; eşya kadrajın altına iner. caught: yakalandı, düşer.
  update(dt,cam,{phase=0,bob=0,comfort=false,busy=false,caught=false,gap=4}={}){
   if(!dt)return
   if(caught&&item&&!item.empty)drop()
   if(puzzle.state.pressure===0&&puzzle.state.drain&&!drawer.open){drawer.toggle();sound.at('cekmece-kendi',slide.position.toArray(),{volume:.9,near:2,muffle:P.room==='E'?0:900})}
   cool-=dt;kick=max(0,kick-dt*3.2)
   if(setGone&&(setGone-=dt)<=0){setGone=0;item=null}
   if(flying)fly(dt)
   if(chips.length)crumbs(dt)
   if(shot){shot.t+=dt;const l=min(shot.l,shot.t*38);dart.position.copy(shot.from).addScaledVector(shot.dir,max(0,l-.02));if(l===shot.l){if(shot.good)dart.visible=false;shot=null}}
   // İpucu: alınca birkaç saniye, sonra yalnız o yakındayken.
   if(shown>0)shown-=dt
   const show=item&&!item.empty&&!busy&&(shown>0||him().near<7&&him().state==='kovalama')?'1':'0'
   if(tip.style.opacity!==show)tip.style.opacity=show
   if(show==='1'&&said!==item.kind){said=item.kind;tip.lastChild.textContent=said==='ok'?'Ateş et':'Fırlat'}
   raise=T.MathUtils.clamp(raise+(item&&!busy?dt*2.6:-dt*3.6),0,1)
   root.visible=raise>0;if(!raise)return
   if(item)last=item
   held.sise.visible=last.kind==='sise'&&!!item;held.ok.visible=last.kind==='ok'&&!!item
   // Fener elinin duruşu, solda: adımla salınır, duvara yaklaşınca geri çekilir.
   const h=raise*raise*(3-2*raise),low=1-h,k=comfort?.15:1,step=sin(phase+.43),nod=cos(phase*2-.83),near=smooth(.95-gap,0,.5),ok=last.kind==='ok'
   one.set(-(ok?.135:.2)+k*bob*.0058*step-.05*low,(ok?-.165:-.215)+k*bob*.0052*nod-.03*near-.27*low,(ok?-.4:-.43)+.14*near+.06*kick+.1*low)
   root.position.copy(one).applyQuaternion(cam.quaternion).add(cam.position)
   // Şişe boynundan tutulur, gövdesi yukarı ve ileri bakar.
   e.set((ok?.03:.86)+.22*kick+k*bob*.0085*nod-.6*low,(ok?-.05:.12)+k*bob*.0098*step,(ok?0:.1)+k*bob*.014*step);root.quaternion.copy(cam.quaternion).multiply(q.setFromEuler(e));root.updateMatrixWorld(true)
  }}
}
