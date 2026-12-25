import {bloodTrail} from './kan-izi.js'
import * as T from 'three'
import {echoHall} from './echo.js'
import {houseExtras} from './extras.js'
import {prepareView} from './visibility.js'
import {stackBooks} from './books.js'
import {otoBakis} from './bakis.js'
import {chestMount} from './bodycam.js'
import {audio,foot,sfx} from './sound.js'
import {pauseTheme} from './pause-theme.js'
import {mainMenu} from './menu.js'
import {menuTape} from './menu-tape.js'
import {room} from './room.js'
import {lockedDoor} from './landing.js'
import {lens} from './lens.js'
import {house,walkable,ROOMS} from './layout.js'
import {interactions,proxy,motion,inspector} from './interact.js'
import {puzzles} from './puzzles.js'
import * as sound from './sound.js'
import {mains} from './power.js'
import {torch as handTorch} from './torch.js'
import {blackout} from './blackout.js'
import {houseDoors} from './doors.js'
import {notebook} from './notebook.js'
import {cutouts,monitor} from './cctv.js'
import {glassShadows,props as houseProps} from './props.js'
import {director} from './events.js'
import {endings} from './ending.js'
import {choice} from './secim.js'
import {clues} from './izler.js'
import {greeting} from './mesaj.js'
import {rewindable} from './kayit.js'
import {rewinder} from './geri-sar.js'
import {gardener} from './gardener.js'
import {carpet} from './gardener-nav.js'
import {hiding} from './hiding.js'
import {armoury} from './defense.js'
import {drumLock} from './tambur.js'
import {wounds} from './wound.js'
import {captivity} from './captive.js'
import {toyHorse} from './toy-horse.js'
import {seventh} from './yedinci.js'
import {ambience} from './ortam.js'
import {soz} from './soz.js'
import {donenler} from './donen.js'

const renderer=new T.WebGLRenderer({powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
document.body.append(renderer.domElement)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(79,1,.04,30),fx=lens(renderer,cam)
const pose=chestMount(cam)
if(import.meta.env.DEV)window.fx=fx
function resize(){
 // Simge durumunda pencere sıfır boydur: son görüntü kalsın.
 if(!innerWidth||!innerHeight)return
 const scale=Math.min(devicePixelRatio,1920/innerWidth,1200/innerHeight)
 const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
 renderer.setSize(w,h,false);fx.resize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()
}
resize();window.onresize=resize
const panel=document.querySelector('#panel'),btn=panel.querySelector('button'),hint=document.querySelector('#hint'),osd=document.querySelector('#osd')
let active=false,comfort=false,time=0,yaw=.024,pitch=-.035,phase=0,bob=0,exposure=null,vx=0,vz=0,x=.38,z=3.82,energy=7,elapsed=0,exhausted=false,tukendi=false,solugu=0
const keys=new Set()
// Yalnız ders önizlemesinde sayılarla doğrudan odaya geçilir.
const rooms=['#donemler','#odalar'].includes(location.hash)
const dene=import.meta.env.DEV&&location.hash==='#dene'
const lit=['#dene','#isikli','#salon-1950','#donemler','#odalar'].includes(location.hash)
const aim=document.querySelector('#aim')
const menu=mainMenu(panel,{preview:lit,camera(c,h){comfort=c;osd.hidden=!h}})
let inspecting=false,started=false
window.addEventListener('mousedown',event=>{if(active&&!intro?.playing&&!puzzle.lock.active&&!bahce.caught&&event.button===2)inspecting=true})
window.addEventListener('mouseup',event=>{if(event.button===2)inspecting=false})
window.addEventListener('contextmenu',event=>{if(active)event.preventDefault()})
document.onpointerlockchange=()=>{
 active=document.pointerLockElement===renderer.domElement
 inspecting=false;audio(active);if(!active)puzzle&&extras.update(0,x,z,comfort)
 pauseTheme(!active&&!dene&&!(ended&&closing.done))
 panel.hidden=active;keys.clear();vx=vz=bob=0
 if(active&&!started){
  started=true
  if(intro&&!comfort)intro.start()
  else if(intro)intro.stop()
 }else if(!active){
  if(puzzle.lock.active)puzzle.lock.close()
  menu.show(ended&&(dead||closing.done),dead)
 }
}
btn.onclick=async()=>{
 menu.error('')
 try {await renderer.domElement.requestPointerLock()}
 catch {menu.error('Fare kilidi için tekrar tıkla.')}
}
window.onblur=()=>{keys.clear();if(active)document.exitPointerLock()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active){audio(false);document.exitPointerLock()}})
onmousemove=e=>{if(active){
 if(intro?.playing||puzzle.lock.active||echo.cine||bahce.caught)return
 if(held.holding){held.rotate(e.movementX,e.movementY);return}
 const sensitivity=inspecting?.00095:.00185*bakis.fare
 yaw-=e.movementX*sensitivity;pitch=T.MathUtils.clamp(pitch-e.movementY*sensitivity,-1.42,1.41)
}}
let left=0
// Düğmenin basılışı ile bırakılışı ayrı kayıtlardır; her basış bir öncekinden biraz farklı duyulur.
function click(){sound.at(torch.on?'fener-ac':'fener-kapa',null,{volume:.8,rate:.97+Math.random()*.06})}
// Yazı oyunun saatiyle kalkar: duraklatılan oyunda beklenen cümle kaybolmaz.
function say(text,ms=3200){hint.textContent=text;left=ms/1000}
onkeydown=e=>{
 if(e.repeat||!active)return
 if(intro?.playing){
  if(['KeyE','Space','Enter'].includes(e.code))intro.stop()
  return
 }
 if(dead||bahce.caught)return
 if(ended){if(['KeyE','Space'].includes(e.code))closing.skip();return}
 if(wound.down||wound.asleep){if(e.code!=='KeyE')return}
 else if(e.code==='KeyJ'){notes.toggle();sfx('page');return}
 if(!puzzle.lock.active&&notes.input(e.code)){sfx('page');return}
 // Açık günlük E'yi ve Boşluk'u yutar: saklanandan çıkarmaz, eldekini bırakmaz.
 if(notes.open&&!puzzle.lock.active&&['KeyE','Space'].includes(e.code)){if(e.code==='KeyE'){notes.toggle(false);sfx('page')}return}
 if(active&&puzzle.lock.active){
  if(e.code==='KeyE'&&notes.open){notes.toggle(false);return}
  puzzle.lock.input(e.code)
  return
 }
 // Envanter: 1 tabanca, 2 şişe. Oda önizlemesinde sayılar odalara aittir.
 if(!rooms&&armed()&&arms.key(e.code))return
 keys.add(e.code)
 if(e.code==='KeyE'&&active&&echo.cine){echo.skip();return}
 if(e.code==='Space'&&held.back){held.flip();sfx('page');return}
 if(e.code==='KeyE'&&active&&!ended){if(held.holding){if(held.settled)held.release()}else if(hide.active)hide.leave();else act.use()}
 if(puzzle.lock.active){keys.clear();vx=vz=0;inspecting=false;notes.toggle(false)}
 if(e.code==='KeyF'&&active&&!ended&&!echo.active&&!captive.bound&&!hide.active){torch.toggle();click()}
 if(e.code==='KeyC'){menu.toggleComfort();say('Konfor modu '+(comfort?'açık':'kapalı'),1600)}
 if(e.code==='KeyH')menu.toggleStamp()
 // Ders görünümlerinde L oda etiketlerini açar.
 if(e.code==='KeyL'&&lit)layout.labels.visible=!layout.labels.visible
}
onkeyup=e=>{keys.delete(e.code);if(e.code==='KeyE')act.release()}
// Antre keeps its hand-measured rules (stairs, cases, console, lamp table); every other
// room, and the doorways between them, come from the layout in layout.js.
let walk
// Moving parts (an open door leaf) add temporary blockers. A blocker the player already
// stands in is ignored, so a door swinging into them never traps them.
const blockers=new Map()
const inBlocker=(a,b,r=.3)=>[...blockers.values()].some(([x0,x1,z0,z1])=>a>x0-r&&a<x1+r&&b>z0-r&&b<z1+r)
function clear(a,b){
 if(echo.active)return echo.clear(a,b)
 if(captive.up)return captive.clear(a,b)
 if(!(antre(a,b)||walk.inside(a,b)||walk.passage(a,b)))return false
 // Kapanan kapıya ya da eşyaya fazla yakın kalan kıpırdayabilir, ama içinden geçemez.
 if(inBlocker(x,z))return inBlocker(x,z,.05)||!inBlocker(a,b,.05)
 return !inBlocker(a,b)
}
function antre(a,b){
 // Merdiven kolu sahanlığa dek açık; korkuluk şeridi iki yandan da geçit vermez.
 return !(a< -2.65&&b>2.48&&b<4.45)&&Math.abs(a)<3.43&&b>-4.42&&b<4.33&&!(a< -3.27&&b<1.2)&&
 !(a>2.68&&b>-2.37&&b<.3)&&Math.hypot(a-3.16,b-2.78)>.76&&
 !(a< -1.52&&a> -2.16&&b<1.76)
}
function loop(){
 const prev=elapsed
 const t=performance.now()/1000,dt=Math.min(.05,t-elapsed);elapsed=t
 if(intro?.playing){
  if(active){
   if(comfort)intro.stop()
   else intro.update(Math.min(.15,t-prev),t)
  }
  if(intro.playing)fx.render(scene,t,comfort,exposure,still)
 }
 if(!document.hidden&&!intro?.playing&&!menu.asleep)gameFrame(t,dt)
 requestAnimationFrame(loop)
}
const still=new T.Vector2()
let kosuUyarisi=0
// Seken ışığın rengi: hüzmenin çoğunlukla vurduğu duvarın boyası (dört yöne bakılarak ölçüldü, revirin beyazına göre).
const SPILL=Object.fromEntries(Object.entries({A:[.69,.48],B1:[.74,.43],B2:[.8,.52],B3:[.7,.55],B4:[.83,.71],B5:[.71,.55],B6:[.86,.62],C:[.94,.93],D:[1,1],E:[.82,.67],F:[.88,.83],U:[.72,.5]}).map(([k,[g,b]])=>[k,new T.Color(1,g,b)]))
function gameFrame(t,dt){
 let impact=false,run=false
 if(active){
 time+=dt
 if(left>0&&(left-=dt)<=0)hint.textContent=''
 // Yakalanışın üstünde yarım kalmış bir düşünce yazısı durmaz.
 if(bahce.caught){vx=vz=0;if(left>0){left=0;hint.textContent=''}}
 const free=!bahce.caught&&!held.holding&&!ended&&!puzzle.lock.active&&!hide.active&&!wound.down&&!captive.bound&&!echo.cine
 if(!welcomed&&time>.7)welcome()
 if(bakis.etkin||bakis.fare<1){
  const b={x,z,yaw,pitch}
  bakis.update(dt,b);yaw=b.yaw;pitch=b.pitch
 }
 const a=free?+keys.has('KeyD')-keys.has('KeyA'):0,b=free?+keys.has('KeyS')-keys.has('KeyW'):0
 if(energy<=0)exhausted=true
 if(energy>=1.5)exhausted=false
 run=(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&!exhausted&&!!(a||b)
 if(run){
  energy=Math.max(0,energy-dt)
  if(!echo.active&&!kosuUyarisi)kosuUyarisi=1
  if(!energy)tukendi=true
 }
 else energy=Math.min(7,energy+dt*((a||b) ? .6 : 1.2))
 // Tükenen oyuncunun soluğu toparlanana dek duyulur. Halı da saklanma yeri de örtmez.
 if(energy>2.45)tukendi=false
 if(tukendi&&!echo.active&&!captive.up&&(solugu-=dt)<=0){solugu=1.1;bahce.noise(x,z,5.5,'adim')}
 if(kosuUyarisi===1&&free&&!echo.active&&welcomed&&left<=0&&!notes.open&&!events.ending){
  say('Uzun koşarsan nefesim kesilir.',2800);kosuUyarisi=2
 }
 const speed=(run?3.95:1.86)*bakis.yuru/Math.max(1,Math.hypot(a,b)),s=Math.sin(yaw),c=Math.cos(yaw),damp=T.MathUtils.damp
 vx=damp(vx,(a*c+b*s)*speed,15,dt);vz=damp(vz,(b*c-a*s)*speed,15,dt)
 if(echo.cine){vx=-s*echo.cine.walk;vz=-c*echo.cine.walk}
 if(clear(x+vx*dt,z))x+=vx*dt;else vx=0
 if(clear(x,z+vz*dt))z+=vz*dt;else vz=0
 const vel=Math.hypot(vx,vz)
 const lastStep=Math.floor(phase/Math.PI)
 phase+=vel*dt*(4.03-.34*Math.max(vel-2,0))
 impact=Math.floor(phase/Math.PI)!==lastStep
 if(impact)foot(vel,x< -2.15&&z<1.65&&z>-4.6,lastStep%2?1:-1,!echo.active&&!captive.up&&carpet(x,z))
 bob=damp(bob,vel/2,12,dt)
 }
 extras.update(active&&!ended?dt:0,x,z,comfort)
 if(active)locate(dt)
 if(active)echo.update(dt,x,z,yaw,comfort)
 // Açılış sahnesinde bakışı sahne yönetir.
 if(echo.cine)({yaw,pitch}=echo.cine)
 document.body.classList.toggle('sinema',!!echo.cine)
 const targetFov=dials.fov??(inspecting?44:bakis.fov??79)
 if(Math.abs(cam.fov-targetFov)>.01){
  cam.fov=T.MathUtils.damp(cam.fov,targetFov,bakis.fov&&!inspecting?3.4:14,dt)
  cam.updateProjectionMatrix()
 }
 const height=!echo.active&&captive.up?captive.height:!echo.active&&x< -2.15&&z>-4.6?T.MathUtils.clamp((1.65-z)*.5833,0,2.827):0
 const body={x,z,yaw,pitch},low=active?hide.update(dt,body):0;if(hide.active)({x,z,yaw,pitch}=body)
 // Duraklatılınca görüntü olduğu yerde donar: saklanan, yerde yatan ya da tavanda sürünen oyuncunun kamerası menünün
 // ardında ayağa kalkmaz. Kilidin yakın planı kapanıyorsa bir kare daha işler.
 const donuk=!active&&time>0&&!rooms&&!dials.work.k
 const shutter=donuk?still.set(0,0):pose({x,z,height:height+low,yaw,pitch,phase,bob,vx,vz,dt,t,comfort,impact,active})
 // Yaralı bacak: iki adımda bir gövde o yana düşer.
 if(wound.hurt&&active&&!echo.active&&!captive.up){const l=Math.max(0,Math.sin(phase))**2*Math.min(1,bob*1.4)*(comfort?.35:1);cam.position.y-=.030*l;cam.rotation.z-=.024*l;cam.rotation.x-=.014*l}
 kanIzi.update(active?dt:0,{x,z,h:P.h,hurt:wound.hurt,on:!echo.active&&!captive.up&&!hide.active&&!wound.down&&!ended})
 const title=!lit&&!active&&!started
 if(title)intro.idle(comfort?0:t)
 if(active&&!echo.active)wound.update(dt,cam,comfort,{run,energy,quiet:ended||events.soru,serbest:left<=0&&!notes.open&&!held.holding&&!soz.active})
 dials.view(active?dt:1)
 if(echo.active)echo.look(active?dt:0,cam,{phase,bob,comfort})
  for(const m of moving)if(m.tick(active?dt:0)&&active)shadowsDirty=true
 if(active){
  breakerBox.update(dt);power.update(dt,comfort)
  events.update(dt,{soft:comfort,quiet:echo.active||ended&&!events.ending,busy:held.holding||puzzle.lock.active||notes.open||act.holding||extras.calls.active||mesaj.active||extras.kaset.playing||upper.busy||!!hint.textContent||soz.active||hide.active||bahce.busy})
  if(!ended)captive.update(dt)
  mesaj.update(dt);if(ended)closing.update(dt,comfort)
  soz.update(dt);deneme?.update(active?dt:0)
  bahce.update(dt,{comfort,quiet:echo.active,over:ended,reading:held.holding||puzzle.lock.active||notes.open})
  ;(stage.ortam??=ambience({sound,P,power,puzzle,layout,gardener:bahce})).update(dt,{quiet:echo.active||ended||events.soru})
  if(!echo.active&&!ended)donen.update(dt)
  layout.apparitions.update(dt);layout.halls.update(comfort?dt*.6:dt,time)
 }
 const titreme=active&&!echo.active&&!ended&&!inspecting&&!puzzle.lock.active&&!held.holding?wound.titreme:0
 cam.rotation.x+=titreme
 torch.update(dt,cam,{phase,bob,comfort,busy:bahce.caught||held.holding||inspecting||puzzle.lock.active||ended,near:held.holding,room:power.at(P.room),hall:P.room==='A',work:dials.work,tint:SPILL[P.room],ceiling:P.h+2.75})
 cam.rotation.x-=titreme;sound.listen(cam)
 arms.update(active?dt:0,cam,{phase,bob,comfort,busy:!armed()||inspecting&&arms.held!=='tabanca',caught:wound.down||captive.bound,gap:torch.gap,sight:inspecting})
 if(active)upper.update(dt)
 if(active)parts.portrait.update(dt,cam,{seen:x< 3.8&&z>-5.1&&!echo.active&&!held.holding&&!puzzle.lock.active,comfort,power:power.at('A')>.5,sfx:name=>sound.at(name,[3.6,2.1,-1.05],{volume:.75,near:2})||sfx(name)})
 held.update(active?dt:0)
 // Nişan ışını bu karedeki bakıştan çıkmalı, bir önceki çizimden değil.
 cam.updateMatrixWorld()
 const busy=bahce.caught||held.holding||!active||ended||puzzle.lock.active||hide.active||wound.down||wound.asleep||captive.sahne||notes.open||!!echo.cine
 act.update(echo.active||busy,dt,held.holding||hide.active)
 aim.hidden=busy||!menu.dot||bakis.etkin&&!act.current
 aim.classList.toggle('ready',!!act.current&&!act.faded)
 aim.classList.toggle('holding',act.holding)
 layout.salon.update(time,comfort)
 power.apply();fx.mains(power.at('B1'),power.at('B4'),echo.active?0:torch.level);puzzle.water.power(power.at('F'))
 if(!echo.active)puzzle.update(active?dt:0,t,{x,z,room:P.room,exit:x>-3&&z>-1&&z<4.6&&Math.cos(yaw)<-.55&&Math.abs(pitch)<.7})
 prompt.classList.toggle('held',held.holding)
 if(held.holding&&prompt.dataset.text!=='held '+held.verb){prompt.dataset.text='held '+held.verb;prompt.innerHTML='<b>Fare</b>Çevir　'+(held.back?'<b>Boşluk</b>Arkası　':'')+'<b>E</b>'+held.verb}
 if(!echo.active){
  torch.hide(()=>arms.hide(()=>cctv.draw(renderer,dt,P.room==='B1',P,time)))
  torch.shadows(renderer,shadowsDirty);shadowsDirty=false
 }
 // The camera burns its stamp into the picture; #osd only records whether it is shown.
 fx.stamp(time,(active||lit)&&!osd.hidden&&!echo.cine)
 if(echo.active)fx.render(echo.scene,t,comfort,exposure,shutter)
 else {fx.render(scene,t,comfort,exposure,shutter)}
 if(active&&!ended&&!echo.active)kayit.keep(dt)
 if(active)geri.update(dt,comfort)
 torch.release()
}
const loaded=new Promise(resolve=>{T.DefaultLoadingManager.onLoad=resolve})
const parts=room(scene)
const before=new Set(scene.children)
const layout=house(scene,parts.surfaces)
fx.salon(layout.salon)
// Hüzmenin önündeki ilk engel: duvar ve eşya yürüyüş kurallarından, döşeme eğimden.
function probe(dir){
 const h=cam.position.y-P.h,flat=Math.hypot(dir.x,dir.z)
 let far=dir.y<-.01?Math.min(5,(h-.19)/-dir.y):5
 for(let d=.15;d<far;d+=.2)if(!clear(x+dir.x*d,z+dir.z*d)){far=d;break}
 return far+.25*flat
}
const torch=handTorch(scene,{surfaces:parts.surfaces,env:layout.salon.kit.patina.envMap,probe})
if(location.hash==='#salon-1950'){
 [x,z]=layout.salon.entry
 yaw=0;layout.labels.visible=false
}
if(rooms){
 const all=location.hash==='#odalar'
 const entries={7:[4.38,-8.85,-1.505],8:[4.5,1.58,-.78],9:[7.4,-13.09,0],0:[.02,-13.18,0]}
 layout.labels.visible=false
 panel.querySelector('p').append(document.createElement('br'),'1 · 2010    2 · 1990    3 · 1970    4 · 1950    5 · 1970    6 · 1990')
 if(all)panel.querySelector('p').append(document.createElement('br'),'7 · Atölye    8 · Revir    9 · Pompa    0 · Sera')
 const visit=n=>{
  vx=vz=bob=0;pitch=-.052
  if(entries[n]){[x,z,yaw]=entries[n];return}
  const room=ROOMS['B'+n]
  yaw=room.rot+(room.era===1990?Math.PI/2:0)
  x=(room.x[0]+room.x[1])/2+3.1*Math.sin(yaw)
  z=(room.z[0]+room.z[1])/2+3.1*Math.cos(yaw)
 }
 visit(all?7:1)
 window.addEventListener('keydown',ev=>{
  if(!ev.repeat&&(all?/^Digit[0-9]$/:/^Digit[1-6]$/).test(ev.code)&&!puzzle.lock.active&&!held.holding&&!ended&&!echo.active)visit(ev.code.at(-1))
 })
}
// Sabit duvar, cam ve eşya gövdelerini başlangıç konumlarıyla kaydet.
const walls=scene.children.filter(o=>o.isMesh&&!before.has(o))
for(const wall of walls)wall.updateMatrixWorld()
walk=walkable(layout)

// Etkileşimler
const prompt=document.querySelector('#act')
const act=interactions(cam,prompt,walls),held=inspector(cam),moving=[]
let shadowsDirty=true
const dirty=()=>{shadowsDirty=true}
// Oyuncunun yeri ve hâli: olaylar buna bakar.
// up: üst kattaki odada. Altındaki B1 ile aynı x,z'yi paylaşır; o sırada room 'U' olur.
const P={x,z,yaw,pitch,h:0,dt:0,room:'A',time:0,still:0,entered:true,up:false}
function locate(dt){
 const near=Math.abs(P.x-x)+Math.abs(P.z-z)<.004&&Math.abs(P.yaw-yaw)+Math.abs(P.pitch-pitch)<.004
 P.still=near?P.still+dt:0;P.time+=dt;P.dt=dt
 P.x=x;P.z=z;P.yaw=yaw;P.pitch=pitch;P.h=cam.position.y-1.46>.25?cam.position.y-1.46:0
 P.up=captive.up;if(P.up){if(P.room!=='U'){P.room='U';P.time=0}return}
 for(const [id,r] of Object.entries(ROOMS))if(x>r.x[0]&&x<r.x[1]&&z>r.z[0]&&z<r.z[1]&&id!==P.room){P.room=id;P.time=0;P.entered=true}
}
const tried={service:false,drawer:false}
const glass=glassShadows(parts.door)
const reading=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2)
// Cam kapı: iki kanat antreye doğru açılır. Açıkken kanatlar engel olur, geçit açılır.
const glassDoor=motion({speed:.75,
 move:e=>{parts.door[0].rotation.y=-1.568*e;parts.door[1].rotation.y=1.568*e;fx.door(e)},
 onChange:(m,phase)=>{
  if(phase==='start'){
   sfx('latch');if(m.open||m.quiet)sfx('creak')
   if(m.open){blockers.set('leafL',[-1.48,-.68,-5.13,-3.46]);blockers.set('leafR',[.68,1.48,-5.13,-3.46])}
   else walk.open.delete('glass')
  }
  if(phase==='end'){
   if(m.open)walk.open.add('glass')
   else{blockers.delete('leafL');blockers.delete('leafR');sfx('shut')}
  }
 }})
moving.push(glassDoor)
// Açılınca etkileşim alanı da kanatla döner. Boş eşik hedef olmaz.
const leafHits=parts.door.map((leaf,i)=>{
 const target=proxy(scene,[-.549,.549,.036,2.64,-.055,.055])
 target.position.x=i?-.543:.543
 leaf.add(target);leaf.updateMatrixWorld()
 return target
})
act.add({targets:leafHits,enabled:()=>!upstairs()&&!secim.open&&!puzzle.state.turned,label:()=>glassDoor.open?'Kapat':'Aç',
 use(){
  if(power.at('A')<.5){sfx('locked');say('Kilit elektrikli. Otomatın ışığı sönük.',2600);return}
  if(glassDoor.open&&Math.abs(x)<1.3&&z<-4.1&&z>-6.3){say('Eşikteyken kapatamazsın.',1800);return}
  glassDoor.toggle()
 }})
// Sahanlıktaki kapı. Aralarında döşeme varken alt ve üst kattaki kapılar birbirini hedeflemez.
function upstairs(){return !echo.active&&(captive.up||x< -2.15&&z< -1.6)}
const upper=lockedDoor(parts.upper,{say,sfx})
act.add({targets:[proxy(scene,parts.upper.box)],enabled:()=>upstairs()&&!upper.busy&&!upper.ajar,label:()=>'Aç',use:upper.use})
// Günlük: elde incelenir, fareyle çevrilir; arka kapağında bir not var.
act.add({targets:[parts.journal],label:()=>'İncele',
 use(){held.pick(parts.journal,{base:reading,distance:.5,
  onStart(){sfx('page');parts.journal.traverse(o=>o.castShadow=false);shadowsDirty=true;notes.know('su')},
  onEnd(){sfx('page');parts.journal.traverse(o=>o.castShadow=true);shadowsDirty=true}})}})
// Konsol çekmeceleri: solda zarflar ve aşı kartı, sağda aile fotoğrafı (izler.js).
for(const d of parts.drawer){
 const m=motion({speed:2.2,move:e=>{d.position.x=-.32*e},onChange:(m,phase)=>{if(phase==='start'&&!m.quiet)sfx('drawer')}})
 d.userData.motion=m;moving.push(m)
 act.add({targets:[d],label:()=>m.open?'Kapat':'Aç',use:()=>{tried.drawer=true;m.toggle()}})
}
// Revirdeki dolap, kapak açıldıktan sonra aşı kartına erişim verir.
const cabinet=motion({speed:1.6,move:e=>{layout.cabinet.rotation.y=1.66*e},onChange:(m,p)=>{if(p==='start'&&!m.quiet)sound.at(m.open?'dolap-ac':'dolap-kapat',[9.6,1.3,-.5],{volume:.8,near:1.7,delay:m.open?0:.26})}})
moving.push(cabinet)
act.add({targets:[layout.cabinet],label:()=>cabinet.open?'Kapat':'Aç',use:()=>cabinet.toggle()})
// Katilin servis kapısı: katil adımında kullanılacak.
act.add({targets:[proxy(scene,layout.spots.service)],label:()=>'Aç',
 use(){
  if(service.t<1)return
  service.t=0;tried.service=true;sfx('locked');say('Dışarıdan sürgülü. Kol dönüyor, kanat oynamıyor.')
 }})
// Kol iki kez dibe vurur, kanat sürgüye dayanınca milimetrik oynar.
const service={t:1,tick(dt){
 if(this.t>=1)return false
 this.t=Math.min(1,this.t+dt/1.05)
 const bump=(a,b)=>T.MathUtils.smootherstep(this.t,a,a+.13)-T.MathUtils.smootherstep(this.t,b,b+.14),k=bump(0,.27)+.85*bump(.46,.72)
 layout.serviceDoor.press(this.t<1?k:0);layout.serviceDoor.push(this.t<1?.16*k:0);return true
}}
moving.push(service)
// Kamera günlüğü (J): toplanan kartlar ve çözülmemiş bulmacaya gereken bilgi.
const notesPanel=document.querySelector('#notes')
const notes=notebook(notesPanel,{stationery:layout.salon.stationery,state:()=>puzzle.state,toast:osdNote})
window.addEventListener('wheel',e=>{if(notes.open)notesPanel.scrollTop+=e.deltaY;else if(active)dials.wheel(e.deltaY)})
let noteTimer
function osdNote(){const n=document.querySelector('#logged');n.hidden=false;clearTimeout(noteTimer);noteTimer=setTimeout(()=>n.hidden=true,2200)}
// Çıkış: çerçevedeki seçime göre son (ending.js). Sahne bitince düğme oyunu baştan başlatır.
let ended=false,dead=false
function finish(open){ended=true;wound.reset();events.stop();extras.calls.stop();soz.hush();keys.clear();notes.toggle(false);closing.start(secim.chosen,open,time)}
function curtain(){btn.onclick=()=>location.reload();document.exitPointerLock()}
// Alet kutusu ile üst kattaki anahtar dolabının ortak yakın planı. puzzle.lock ikisini de sayar.
const dials=drumLock({cam,fx,notes:()=>notes,comfort:()=>comfort})
const puzzle=puzzles({scene,lock:dials,act,held,moving,motion,proxy,say,sfx,notes,walk,layout,parts,cabinet,finish,dirty,cam,comfort:()=>comfort,lights:()=>({power,torch}),guest:()=>stage.guest,settled:()=>secim.settled(),hunted:()=>bahce.inHall,
 // İpucu bekler: oyuncunun gözü ya da kulağı başka yerde.
 taken:()=>extras.kaset.playing||soz.active||!!events.active||mesaj.active||extras.calls.active||['kovalama','vurus','arama','suphe'].includes(bahce.state)})
const echo=echoHall(parts.surfaces,{say,sfx,move:pose=>{
 x=pose.x;z=pose.z;yaw=pose.yaw;pitch=pose.pitch;vx=vz=bob=0
 keys.clear();notes.toggle(false);inspecting=false
 document.querySelector('#cut').animate([{opacity:1},{opacity:0}],{duration:comfort?300:890,easing:'ease-out'})
}})
const cut=cutouts(),cctv=monitor(scene,layout.salon.devices.B1,cut)
const doors=houseDoors({scene,layout,act,moving,blockers,where:()=>[x,z],say,
 // Karanlıkta revirin kolunu içeriden biri tutar: Bahçıvan'ı çağıracak elektrik gelmeden evin ardına geçilmez.
 // Anahtar döndükten sonra da antreden çıkılmaz.
 shut:id=>id!=='A-D'?null:!power.on?(notes.know('pano'),'Kolu öbür yandan biri tutuyor. Işık olmadan girmem.'):puzzle.state.turned?'Kol dönmüyor.':null})
const props=houseProps({scene,layout,parts,cut})
// Kâğıtlar ve kapının yanındaki boş çerçeve. Elektrikten önce kurulur ki odalarının gücüne bağlansınlar.
const izler=clues({scene,act,held,moving,say,sfx,notes,layout,parts,puzzle,cabinet,dirty})
const secim=choice({scene,act,held,moving,say,cam,layout,izler,dirty,surfaces:parts.surfaces})
layout.exitVines.release(0)
for(const who of ['dede','abla','amca','anne','oğlan','kız'])layout.apparitions.get(who).hide()
const power=mains(scene,{night:layout.salon.kit.night,
 // Telefon hattı ve üst kapının altından sızan ışık evin elektriğine bağlı değil.
 keep:[layout.salon.devices.B1.phone,torch.light],
 screens:[layout.salon.devices.B1.screen,layout.salon.devices.B2.tv,layout.salon.devices.B6.tv],
 beam:scene.children.filter(o=>o.isRectAreaLight||o.isSpotLight&&o.color.getHex()===0xa6ffdf||o.isPointLight&&o.color.getHex()===0x90ffde),
 skip:o=>!!o.material.uniforms?.feet})
const breakerBox=blackout({scene,layout,power,state:puzzle.state,act,moving,notes,say,onRestore(){events.fire('siluet');say('Cam kapının otomatı vızıldıyor.',3000)}})
// Yüzlere yandan vuran tek ışık. Hep sahnede durur, olay dışında sönüktür.
const face=new T.PointLight(0xa9c8e6,0,4.2,2);face.userData.mains=false;scene.add(face)
const tehlike=()=>hide.active||wound.down||wound.asleep||captive.bound||bahce.state==='kovalama'||bahce.state==='vurus'||bahce.home&&bahce.mind.sees
const bakis=otoBakis(cam,()=>!active||ended||echo.active||inspecting||held.holding||notes.open||puzzle.lock.active||tehlike(),()=>comfort,tehlike)
const stage={bakis,cam,izler,secim,P,face,power,torch,layout,props,glass,cctv,doors,glassDoor,parts,puzzle,cabinet,upper,walk,say,dirty,tried,box:breakerBox,lock:dials,guest:null}
const kanIzi=bloodTrail(scene)
const wound=wounds({torch,say,fx,ekran:renderer.domElement})
const extras=houseExtras({scene,act,proxy,layout,notes,say,sfx,sound,power,cctv,echo,wound,game:stage,enter(){fx.adapt(2.4);echo.enter({x,z,yaw,pitch},{cine:true,comfort})}})
const mesaj=stage.mesaj=greeting({sound,calls:extras.calls})
const events=director(Object.assign(stage,{extras,echo,scene,act,moving,clock:()=>time,readingLetter:()=>yedinci.reading}))
// Haberdeki çocuğun oyuncağı, B4'teki bavulların üstünde.
const toy=stage.toy=toyHorse({scene,act,held,moving,proxy,say,sfx,dirty,cam,P,env:layout.salon.kit.patina.envMap,yaw:1.02,
 at:[(ROOMS.B4.x[0]+ROOMS.B4.x[1])/2+2.05,.676,(ROOMS.B4.z[0]+ROOMS.B4.z[1])/2+3.1]})
// Evin sahibi ve ondan kaçmanın yolları.
const hide=hiding({scene,act,torch,lockers:layout.lockers,moving})
// Yaralıyken yakalanmak: ekran kararır, bant ilk kareye sarar (geri-sar.js) ve oyun sıfırdan başlar.
function lost(){
 ended=dead=true;events.stop();if(extras.kaset.playing)extras.kaset.toggle();keys.clear();extras.calls.stop();soz.hush()
 btn.onclick=()=>location.reload();geri.start(()=>location.reload())
}
// İlk yakalanışta oyuncunun uyandığı üst kat odası.
const captive=captivity(Object.assign(stage,{fx,clear,scene,act,moving,hide,wound,keys,blockers,sfx,notes,cam,held,antre,renderer,comfort:()=>comfort,look:(a,b)=>{yaw=a;pitch=b},
 yazisiz:()=>left<=0&&!soz.active,
 // Aynı karenin kalanı da (düşen eşya, sesin yeri) yeni yeri görür.
 pose:(a,b,c=yaw,d=0)=>{x=P.x=a;z=P.z=b;yaw=c;pitch=d;vx=vz=bob=0;energy=7;inspecting=false}}))
const bahce=stage.gardener=gardener(Object.assign(stage,{scene,events,antre,blockers,hide,wound,captive,lost,
 close(){inspecting=false;if(puzzle.lock.active)puzzle.lock.close();if(held.holding)held.drop();notes.toggle(false)}}))
// Taşınan tabanca ve şişe (defense.js, envanter.js). Sol tık eller boştayken ateş eder ya da fırlatır; sağ tık tabancayla nişan alır.
const arms=armoury(Object.assign(stage,{act,moving,notes}))
function armed(){return !bahce.caught&&!ended&&!held.holding&&!secim.carrying&&!puzzle.lock.active&&!notes.open&&!hide.active&&!echo.active&&!echo.cine&&!captive.up&&!captive.bound&&!wound.down}
window.addEventListener('mousedown',event=>{if(event.button===0&&active&&armed()&&(!inspecting||arms.held==='tabanca'))arms.use(cam)})
// Dersin oda önizlemeleri ve #isikli ışıkları açık başlatır; oyun karanlıkta başlar.
const intro=lit?null:menuTape(scene,cam,fx,parts.surfaces.ivy)
// Oda önizlemelerinde saat işlemez: gezerken kimse gelmez.
bahce.enabled=!lit||location.hash==='#isikli'
// Yedinci kişinin izleri: mektup, 1994'teki not, Bahçıvan'ın tanıması.
const yedinci=seventh({held,moving,say,hint,P,toy,gardener:bahce,izler})
izler.join({stage,fx,captive,extras});secim.bind()
// Kayıt başa sarılabilsin diye arada küçük kareler saklanır; sonlar bunları ve evi kullanır.
const kayit=rewindable(renderer.domElement),closing=endings({stage,renderer,kayit,sound,pose:stage.pose,look:stage.look,done:curtain,again:secim.wrong}),geri=rewinder({kayit,sound})
let welcomed=lit
function welcome(){
 welcomed=true
 torch.toggle(true);click()
 say('Elektrik kesik.  F · Fener',4200)
 mesaj.start()
}
const donen=donenler({scene,P,cam,power,layout,blockers,dirty,gorus:events.gorus,walk,torch,cctv,events,extras,mesaj,hide,bahce,antre,glassDoor,wound})
let deneme=null
if(dene)import('./deneme.js').then(m=>{deneme=m.default({arms,events,bahce,captive,hide,wound,torch,soz,held,notes,keys,puzzle,cabinet,glassDoor,donen,extras,sound,P,bakis,
 at:(a,b,c=0,d=0)=>{x=a;z=b;yaw=c;pitch=d;vx=vz=0;cam.position.set(a,1.46,b)},look(a,b,c){const h=cam.position.y;yaw=Math.atan2(x-a,z-c);pitch=Math.atan2(b-h,Math.hypot(a-x,c-z))},
 zoom(v){inspecting=v},dinlen(){energy=7;exhausted=tukendi=false},kilitle(){renderer.domElement.requestPointerLock()},get active(){return active}})})
if(import.meta.env.DEV){window.puzzle=puzzle;window.oyun={bakis,events,power,torch,notes,doors,breakerBox,cctv,props,glass,P,sound,layout,extras,glassDoor,closing,izler,secim,mesaj,kayit,bahce,hide,wound,captive,toy,yedinci,arms,soz,geri,donen}}

Promise.all([loaded,stackBooks(scene,layout.salon.shelves),bahce.ready]).then(async()=>{
 bahce.hazirla();prepareView(scene)
 await fx.prepare(scene)
 await fx.prepare(echo.scene)
 // İlk kare ışıklar açıkken çizilir: suyun oda yansıması ve gölge haritaları hazır olsun.
 cam.position.set(x,1.46,z);bahce.warm(true,x,z-3);fx.render(scene,0,false,1,new T.Vector2());bahce.warm(false)
 if(lit)breakerBox.skip();else breakerBox.start()
 loop();btn.textContent=lit?'Keşfe başla':'Yeni Oyun';btn.disabled=false
}).catch(err=>{btn.textContent='Yükleme hatası';console.error(err)})
