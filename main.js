import * as T from 'three'
import {echoHall} from './echo.js'
import {houseExtras} from './extras.js'
import {prepareView} from './visibility.js'
import {stackBooks} from './books.js'
import {chestMount} from './bodycam.js'
import {audio,foot,sfx} from './sound.js'
import {room} from './room.js'
import {lockedDoor} from './landing.js'
import {lens} from './lens.js'
import {house,walkable,ROOMS} from './layout.js'
import {interactions,proxy,motion,inspector} from './interact.js'
import {puzzles} from './puzzles.js'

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
 const scale=Math.min(devicePixelRatio,1920/innerWidth,1200/innerHeight)
 const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
 renderer.setSize(w,h,false);fx.resize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()
}
resize();window.onresize=resize
const panel=document.querySelector('#panel'),btn=panel.querySelector('button'),hint=document.querySelector('#hint'),osd=document.querySelector('#osd')
let active=false,comfort=false,time=0,yaw=.024,pitch=-.035,phase=0,bob=0,exposure=null,vx=0,vz=0,x=.38,z=3.82,energy=5,elapsed=0,exhausted=false
const keys=new Set()
let inspecting=false
window.addEventListener('mousedown',event=>{if(active&&!puzzle.lock.active&&event.button===2)inspecting=true})
window.addEventListener('mouseup',event=>{if(event.button===2)inspecting=false})
window.addEventListener('contextmenu',event=>{if(active)event.preventDefault()})
document.onpointerlockchange=()=>{
 active=!!document.pointerLockElement
 inspecting=false;audio(active)
 panel.hidden=active;keys.clear();vx=vz=bob=0
 if(!active){
  if(puzzle.lock.active)puzzle.lock.close()
  btn.textContent=ended?'Yeniden oyna':'Devam et'
 }
}
btn.onclick=async()=>{
 try {await renderer.domElement.requestPointerLock()}
 catch {btn.textContent='Fare kilidi için tekrar tıkla'}
}
window.onblur=()=>{keys.clear();if(active)document.exitPointerLock()}
onmousemove=e=>{if(active){
 if(puzzle.lock.active)return
 if(held.holding){held.rotate(e.movementX,e.movementY);return}
 const sensitivity=inspecting ? .00095:.00185
 yaw-=e.movementX*sensitivity;pitch=T.MathUtils.clamp(pitch-e.movementY*sensitivity,-1.42,1.41)
}}
let hide
function say(text,ms=3200){hint.textContent=text;clearTimeout(hide);hide=setTimeout(()=>hint.textContent='',ms)}
onkeydown=e=>{
 if(e.repeat)return
 if(e.code==='KeyJ'){notes.hidden=!notes.hidden;return}
 if(active&&puzzle.lock.active){
  notes.hidden=true
  puzzle.lock.input(e.code)
  return
 }
 keys.add(e.code)
 if(e.code==='KeyE'&&active&&!ended){if(held.holding){if(held.settled)held.drop()}else act.use()}
 if(puzzle.lock.active){keys.clear();vx=vz=0;inspecting=false;notes.hidden=true}
 if(e.code==='KeyC'){comfort=!comfort;hint.textContent='Konfor modu '+(comfort?'açık':'kapalı');clearTimeout(hide);hide=setTimeout(()=>hint.textContent='',1600)}
 if(e.code==='KeyH')osd.hidden=!osd.hidden
 // Kaba yerleşim: L oda etiketlerini gizler.
 if(e.code==='KeyL')layout.labels.visible=!layout.labels.visible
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
 if(!(antre(a,b)||walk.inside(a,b)||walk.passage(a,b)))return false
 return inBlocker(x,z)||!inBlocker(a,b)
}
function antre(a,b){
 // Merdiven kolu sahanlığa dek açık; korkuluk şeridi iki yandan da geçit vermez.
 return !(a< -2.65&&b>2.48&&b<4.45)&&Math.abs(a)<3.43&&b>-4.42&&b<4.33&&!(a< -3.27&&b<1.2)&&
 !(a>2.68&&b>-2.37&&b<.3)&&Math.hypot(a-3.16,b-2.78)>.76&&
 !(a< -1.52&&a> -2.16&&b<1.76)
}
function loop(){
 const t=performance.now()/1000,dt=Math.min(.05,t-elapsed);elapsed=t
 let impact=false
 if(active){
 time+=dt
 const free=!held.holding&&!ended&&!puzzle.lock.active
 const a=free?+keys.has('KeyD')-keys.has('KeyA'):0,b=free?+keys.has('KeyS')-keys.has('KeyW'):0
 if(energy<=0)exhausted=true
 if(energy>=1)exhausted=false
 const run=keys.has('ShiftLeft')&&!exhausted&&(a||b)
 if(run)energy=Math.max(0,energy-dt)
 else energy=Math.min(5,energy+dt*((a||b) ? .45 : 1))
 const speed=(run?3.95:1.86)/Math.max(1,Math.hypot(a,b)),s=Math.sin(yaw),c=Math.cos(yaw),damp=T.MathUtils.damp
 vx=damp(vx,(a*c+b*s)*speed,15,dt);vz=damp(vz,(b*c-a*s)*speed,15,dt)
 if(clear(x+vx*dt,z))x+=vx*dt;else vx=0
 if(clear(x,z+vz*dt))z+=vz*dt;else vz=0
 const vel=Math.hypot(vx,vz)
 const lastStep=Math.floor(phase/Math.PI)
 phase+=vel*dt*(4.03-.34*Math.max(vel-2,0))
 impact=Math.floor(phase/Math.PI)!==lastStep
 if(impact)foot(vel,x< -2.15&&z<1.65&&z>-4.6,lastStep%2?1:-1)
 bob=damp(bob,vel/2,12,dt)
 }
 extras.update(active&&!ended?dt:0,x,z,comfort)
 if(active)echo.update(dt,x,z,yaw,comfort)
 const targetFov=inspecting?44:79
 if(Math.abs(cam.fov-targetFov)>.01){
  cam.fov=T.MathUtils.damp(cam.fov,targetFov,14,dt)
  cam.updateProjectionMatrix()
 }
 const height=!echo.active&&x< -2.15&&z>-4.6?T.MathUtils.clamp((1.65-z)*.5833,0,2.827):0
 const shutter=pose({x,z,height,yaw,pitch,phase,bob,vx,vz,dt,t,comfort,impact,active})
 if(echo.active)echo.look(active?dt:0,cam,{phase,bob,comfort})
  for(const m of moving)if(m.tick(dt))shadowsDirty=true
 if(active)upper.update(dt)
 if(active)parts.portrait.update(dt,cam,{seen:x< 3.8&&z>-5.1&&!echo.active&&!held.holding&&!puzzle.lock.active,comfort,sfx})
 held.update(dt)
 act.update(echo.active||held.holding||!active||ended||puzzle.lock.active,dt,held.holding)
 layout.salon.update(time,comfort)
 if(!echo.active)puzzle.update(dt,t,{x,z})
 prompt.classList.toggle('held',held.holding)
 if(held.holding&&prompt.dataset.text!=='held'){prompt.dataset.text='held';prompt.innerHTML='<b>Fare</b>Çevir　<b>E</b>Bırak'}
 if(shadowsDirty){renderer.shadowMap.needsUpdate=true;shadowsDirty=false}
 // The camera burns its stamp into the picture; #osd only records whether it is shown.
 fx.stamp(time,!osd.hidden)
 if(echo.active)fx.render(echo.scene,t,comfort,exposure,shutter)
 else {fx.render(scene,t,comfort,exposure,shutter)}
 requestAnimationFrame(loop)
}
const loaded=new Promise(resolve=>{T.DefaultLoadingManager.onLoad=resolve})
const parts=room(scene)
const before=new Set(scene.children)
const layout=house(scene,parts.surfaces)
fx.salon(layout.salon)
if(location.hash==='#salon-1950'){
 [x,z]=layout.salon.entry
 yaw=0;layout.labels.visible=false
}
// Yalnız ders önizlemesinde sayılarla doğrudan odaya geçilir.
if(['#donemler','#odalar'].includes(location.hash)){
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
let shadowsDirty=false
const reading=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2)
// Cam kapı: iki kanat antreye doğru açılır. Açıkken kanatlar engel olur, geçit açılır.
const glassDoor=motion({speed:.75,
 move:e=>{parts.door[0].rotation.y=-1.568*e;parts.door[1].rotation.y=1.568*e;fx.door(e)},
 onChange:(m,phase)=>{
  if(phase==='start'){
   sfx('latch');if(m.open)sfx('creak')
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
 const target=proxy(scene,[-.549,.549,.036,3.39,-.055,.055])
 target.position.x=i?-.543:.543
 leaf.add(target);leaf.updateMatrixWorld()
 return target
})
act.add({targets:leafHits,enabled:()=>!upstairs(),label:()=>glassDoor.open?'Kapat':'Aç',
 use(){
  if(glassDoor.open&&Math.abs(x)<1.3&&z<-4.1&&z>-6.3){say('Eşikteyken kapatamazsın.',1800);return}
  glassDoor.toggle()
 }})
// Sahanlıktaki kapı. Aralarında döşeme varken alt ve üst kattaki kapılar birbirini hedeflemez.
function upstairs(){return !echo.active&&x< -2.15&&z< -1.6}
const upper=lockedDoor(parts.upper,{say,sfx})
act.add({targets:[proxy(scene,parts.upper.box)],enabled:()=>upstairs()&&!upper.busy,label:()=>'Aç',use:upper.use})
// Günlük: elde incelenir, fareyle çevrilir; arka kapağında bir not var.
act.add({targets:[parts.journal],label:()=>'İncele',
 use(){held.pick(parts.journal,{base:reading,distance:.5,
  onStart(){sfx('page');parts.journal.traverse(o=>o.castShadow=false);shadowsDirty=true;note('Günlük: “Bir sonraki denemede önce beslemeyi kes.”')},
  onEnd(){sfx('page');parts.journal.traverse(o=>o.castShadow=true);shadowsDirty=true}})}})
// Konsol çekmeceleri; sağdakinde eksiksiz aile fotoğrafı.
const photoHome=parts.photo.position.clone(),photoQ=parts.photo.quaternion.clone()
parts.drawer.forEach((d,k)=>{
 const m=motion({speed:2.2,move:e=>{
  d.position.x=-.32*e
  if(k===1&&!held.holding)parts.photo.position.set(photoHome.x-.32*e,photoHome.y,photoHome.z)
 },onChange:(m,phase)=>{if(phase==='start')sfx('drawer')}})
 d.userData.motion=m;moving.push(m)
 act.add({targets:[d],label:()=>m.open?'Kapat':'Aç',use:()=>m.toggle()})
})
act.add({targets:[parts.photo],enabled:()=>parts.drawer[1].userData.motion.t>.9,label:()=>'İncele',
 use(){held.pick(parts.photo,{base:reading,distance:.3,
  home:()=>({pos:new T.Vector3(photoHome.x+parts.drawer[1].position.x,photoHome.y,photoHome.z),quat:photoQ}),
  onStart(){sfx('page');note('Ağustos 1957. Saksının dibinde teneke kutu, sağda demir kollu bank. Fotoğrafın arkasında “İlk yıl özde. Tutan aşı bir sonraki kayıtta da iz bırakır.”')},onEnd:()=>sfx('page')})}})
// Revirdeki dolap, kapak açıldıktan sonra aşı kartına erişim verir.
const cabinet=motion({speed:1.3,move:e=>{layout.cabinet.rotation.y=1.66*e},onChange:(m,p)=>{if(p==='start')sfx(m.open?'creak':'shut')}})
moving.push(cabinet)
act.add({targets:[layout.cabinet],label:()=>cabinet.open?'Kapat':'Aç',use:()=>cabinet.toggle()})
// Katilin servis kapısı: katil adımında kullanılacak.
act.add({targets:[proxy(scene,layout.spots.service)],label:()=>'Aç',
 use(){sfx('locked');say('Dışarıdan sürgülü.')}})
// Kamera günlüğü (J): oyuncunun gördüğü işaretler, ezberlemek zorunda kalmasın diye.
const notes=document.querySelector('#notes'),seen=new Set()
window.addEventListener('wheel',e=>{if(!notes.hidden)notes.scrollTop+=e.deltaY})
function note(text){
 if(seen.has(text))return
 seen.add(text);const li=document.createElement('li');li.textContent=text;notes.querySelector('ol').append(li)
 if(!notes.hidden)notes.scrollTop=notes.scrollHeight
 osdNote()
}
let noteTimer
function osdNote(){const n=document.querySelector('#logged');n.hidden=false;clearTimeout(noteTimer);noteTimer=setTimeout(()=>n.hidden=true,2200)}
// Çıkış: kapı açılır, görüntü kararır, kayıt süresi yazılır.
let ended=false
function finish(){
 ended=true;keys.clear()
 const m=Math.floor(time/60),sec=String(Math.floor(time%60)).padStart(2,'0')
 const fade=document.querySelector('#fade');fade.querySelector('p').textContent=`Kayıt süresi ${m}:${sec}`
 setTimeout(()=>fade.classList.add('on'),1600)
 setTimeout(()=>{btn.onclick=()=>location.reload();document.exitPointerLock()},5200)
}
const puzzle=puzzles({scene,act,held,moving,motion,proxy,say,sfx,note,walk,layout,parts,cabinet,finish,dirty:()=>{shadowsDirty=true}})
const echo=echoHall(parts.surfaces,{say,note,sfx,move:pose=>{
 x=pose.x;z=pose.z;yaw=pose.yaw;pitch=pose.pitch;vx=vz=bob=0
 keys.clear();notes.hidden=true;inspecting=false
 document.querySelector('#cut').animate([{opacity:1},{opacity:0}],{duration:comfort?300:890,easing:'ease-out'})
}})
const extras=houseExtras({scene,act,proxy,layout,note,say,sfx,echo,enter:()=>echo.enter({x,z,yaw,pitch})})
if(import.meta.env.DEV)window.puzzle=puzzle

Promise.all([loaded,stackBooks(scene,layout.salon.shelves)]).then(async()=>{
 prepareView(scene)
 await fx.prepare(scene)
 await fx.prepare(echo.scene)
 loop();btn.textContent='Keşfe başla';btn.disabled=false
}).catch(err=>{btn.textContent='Yükleme hatası';console.error(err)})
