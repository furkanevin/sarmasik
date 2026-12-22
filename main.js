import * as T from 'three'
import {stackBooks} from './books.js'
import {chestMount} from './bodycam.js'
import {audio,foot} from './sound.js'
import {room} from './room.js'
import {lens} from './lens.js'
import {house,walkable} from './layout.js'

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
window.addEventListener('mousedown',event=>{if(active&&event.button===2)inspecting=true})
window.addEventListener('mouseup',event=>{if(event.button===2)inspecting=false})
window.addEventListener('contextmenu',event=>{if(active)event.preventDefault()})
document.onpointerlockchange=()=>{
 active=!!document.pointerLockElement
 inspecting=false;audio(active)
 panel.hidden=active;keys.clear();vx=vz=bob=0
 if(!active)btn.textContent='Devam et'
}
btn.onclick=async()=>{
 try {await renderer.domElement.requestPointerLock()}
 catch {btn.textContent='Fare kilidi için tekrar tıkla'}
}
window.onblur=()=>{keys.clear();if(active)document.exitPointerLock()}
onmousemove=e=>{if(active){
 const sensitivity=inspecting ? .00095:.00185
 yaw-=e.movementX*sensitivity;pitch=T.MathUtils.clamp(pitch-e.movementY*sensitivity,-1.42,1.41)
}}
let hide
onkeydown=e=>{
 if(e.repeat)return
 keys.add(e.code)
 if(e.code==='KeyC'){comfort=!comfort;hint.textContent='Konfor modu '+(comfort?'açık':'kapalı');clearTimeout(hide);hide=setTimeout(()=>hint.textContent='',1600)}
 if(e.code==='KeyH')osd.hidden=!osd.hidden
 // Kaba yerleşim: G cam kapıyı ve B–E sarmaşık perdesini geçilebilir yapar (kapı ve
 // kesme mekaniği kendi dallarında gelecek), L oda etiketlerini gizler.
 if(e.code==='KeyG'){
  const on=!walk.open.has('glass');for(const g of ['glass','curtain'])on?walk.open.add(g):walk.open.delete(g)
  layout.curtain.visible=!on;renderer.shadowMap.needsUpdate=true
  hint.textContent=on?'Geçici: cam kapı ve sarmaşık perdesi geçilebilir':'Geçitler kapalı';clearTimeout(hide);hide=setTimeout(()=>hint.textContent='',2200)
 }
 if(e.code==='KeyL')layout.labels.visible=!layout.labels.visible
}
onkeyup=e=>keys.delete(e.code)
// Antre keeps its hand-measured rules (stairs, cases, console, lamp table); every other
// room, and the doorways between them, come from the layout in layout.js.
let walk
function clear(a,b){
 return antre(a,b)||walk.inside(a,b)||walk.passage(a,b)
}
function antre(a,b){
 return !(a< -2.65&&b>2.48&&b<4.45)&&Math.abs(a)<3.43&&b>-4.42&&b<4.33&&!(a< -1.51&&b< -1.23)&&
 !(a>2.68&&b>-2.37&&b<.3)&&Math.hypot(a-3.16,b-2.78)>.76&&
 !(a< -1.52&&a> -2.16&&b<1.76)
}
function loop(){
 const t=performance.now()/1000,dt=Math.min(.05,t-elapsed);elapsed=t
 let impact=false
 if(active){
 time+=dt
 const a=+keys.has('KeyD')-keys.has('KeyA'),b=+keys.has('KeyS')-keys.has('KeyW')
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
 const targetFov=inspecting?44:79
 if(Math.abs(cam.fov-targetFov)>.01){
  cam.fov=T.MathUtils.damp(cam.fov,targetFov,14,dt)
  cam.updateProjectionMatrix()
 }
 const height=x< -2.15&&z>-4.6?T.MathUtils.clamp((1.65-z)*.5833,0,1.72):0
 const shutter=pose({x,z,height,yaw,pitch,phase,bob,vx,vz,dt,t,comfort,impact,active})
 // The camera burns its stamp into the picture; #osd only records whether it is shown.
 fx.stamp(time,getComputedStyle(osd).display!=='none')
 fx.render(scene,t,comfort,exposure,shutter)
 requestAnimationFrame(loop)
}
const loaded=new Promise(resolve=>{T.DefaultLoadingManager.onLoad=resolve})
room(scene)
const layout=house(scene)
walk=walkable(layout)
Promise.all([loaded,stackBooks(scene)]).then(()=>{
 loop();btn.textContent='Keşfe başla';btn.disabled=false
}).catch(err=>{btn.textContent='Yükleme hatası';console.error(err)})
