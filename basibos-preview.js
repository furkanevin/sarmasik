import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createBasibos} from './basibos.js'
import {distanceToStrike} from './basibos-gait.js'

const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.02,45)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
scene.background=new T.Color(0x141c1e)
scene.fog=new T.FogExp2(0x141c1e,.086)

// Antre atmosferi için hafif PMREM çevre haritası (çelik bıçak, pirinç ve ıslak çizme yansımaları).
{
 const pmrem=new T.PMREMGenerator(renderer)
 const envScene=new T.Scene()
 envScene.background=new T.Color(0x0b1214)
 const panel=(color,w,h,x,y,z,rx=0,ry=0)=>{
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color,side:T.DoubleSide}))
  m.position.set(x,y,z);m.rotation.set(rx,ry,0);envScene.add(m)
 }
 // Arka kapıdan gelen soğuk cam parıltısı ve yan duvarların sıcak aplik ışıkları.
 panel(0x9beae0,5,6,0,2.2,-7,0,0)
 panel(0xffd7a0,3.2,2.6,6.5,2.4,3.5,0,-Math.PI/2.4)
 panel(0xffe1b8,2.4,2.0,-6.5,2.0,2.5,0,Math.PI/2.4)
 panel(0xdaf4f0,5,5,0,6.8,1.5,Math.PI/2,0)
 panel(0x202a2c,10,10,0,-4,0,-Math.PI/2,0)
 const rt=pmrem.fromScene(envScene,.04)
 scene.environment=rt.texture
 scene.environmentIntensity=.72
 envScene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()})
 pmrem.dispose()
}

const controls=new OrbitControls(camera,renderer.domElement)
controls.minDistance=.22
controls.maxDistance=7
controls.maxPolarAngle=Math.PI/2
let closeUp=false
const target=new T.Vector3(),offset=new T.Vector3()
function view(close){
 closeUp=close
 controls.target.set(0,close?1.57:.91,close?.31:0)
 camera.position.set(0,close?1.61:1.28,close?1.06:Math.max(3.96,2.24/camera.aspect))
 controls.update()
}
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.setSize(innerWidth,innerHeight)
}
resize();view(false);window.addEventListener('resize',resize)
scene.add(new T.HemisphereLight(0xfff7ea,0xd4c7ba,1.15))
function light(color,intensity,x,y,z,shadow=false){
 const l=new T.DirectionalLight(color,intensity)
 l.position.set(x,y,z);scene.add(l)
 l.castShadow=shadow
 l.shadow.mapSize.set(2048,2048)
 Object.assign(l.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:.1,far:12})
 l.shadow.normalBias=.002
 l.shadow.radius=4
 scene.add(l.target)
 return l
}
const keyLight=light(0xffdfbf,2.25,3,4,3,true)
light(0xb6fff1,2.1,-2,3,-3)
light(0xdceeff,.79,-3,1,2)
const floor=new T.Mesh(new T.PlaneGeometry(70,70),new T.MeshStandardMaterial({color:0x191f20,roughness:.88}))
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
const actor=await createBasibos()
scene.add(actor.root)
const head=actor.root.getObjectByName('Head')
const approach=1.1,duration=approach+2
let slow=false
let chase=null
// Yakın temas gölgesi, gerçek taban yerden yüksekliğine (clearance) göre sönümlenir.
const pads=actor.feet.map(()=>{
 const pad=new T.Mesh(new T.PlaneGeometry(.40,.50),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{strength:{value:0}},
  vertexShader:'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;uniform float strength;void main(){gl_FragColor=vec4(0.,0.,0.,strength*exp(-dot(p,p)*22.));}'
 }))
 pad.rotation.x=-Math.PI/2
 scene.add(pad)
 return pad
})
function launch(){
 view(false)
 camera.position.set(0,1.31,Math.max(3.03,4.15/camera.aspect))
 controls.target.set(0,1.09,0)
 actor.attack(-approach)
 chase=0
 actor.root.position.z=-distanceToStrike(-approach)
 paused=false
 buttons[3].textContent='Duraklat'
 buttons.slice(0,7).forEach((b,k)=>b.classList.toggle('on',k===6))
}
let speed=1.35,paused=false,last=performance.now()
const buttons=[...document.querySelectorAll('button')]
buttons.forEach((button,i)=>button.onclick=()=>{
 if(i===7){
  slow=!slow
  button.classList.toggle('on',slow)
  button.setAttribute('aria-pressed',String(slow))
  return
 }
 if(i===6)return launch()
 if(i<3){
  if(chase!==null){chase=null;actor.root.position.z=0;view(false);buttons[6].classList.remove('on')}
  speed=[0,1.35,3.45][i]
  buttons.slice(0,3).forEach((b,k)=>b.classList.toggle('on',i===k))
  if(paused)buttons[3].click()
 }else if(i===3){
  if(paused&&chase===duration)return launch()
  paused=!paused;button.textContent=paused?'Devam et':'Duraklat'
 }else view(i===4)
})
renderer.setAnimationLoop(now=>{
 const dt=T.MathUtils.clamp((now-last)/1000,0,.08)*(slow?.4:1)
 if(!paused){
  if(chase===null)actor.update(dt,speed)
  else{
   chase=Math.min(duration,chase+dt)
   const t=chase-approach
   actor.root.position.z=-distanceToStrike(t)
   actor.attack(t)
   if(chase===duration){paused=true;buttons[3].textContent='Devam et'}
  }
 }
 if(closeUp){
  head.getWorldPosition(target)
  target.y+=.055
  offset.subVectors(target,controls.target)
  camera.position.add(offset)
  controls.target.copy(target)
 }
 const z=actor.root.position.z
 keyLight.position.z=z+3
 keyLight.target.position.z=z
 for(const [i,pad] of pads.entries()){
  const f=actor.feet[i],p=f.position
  const clear=f.clearance??Math.max(0,p.y-74)
  const cz=f.contactZ??(p.z+32)
  pad.position.set(p.x*.00185,.001,z+cz*.00185)
  pad.material.uniforms.strength.value=.72*Math.exp(-clear*.028)
  const pitch=f.pitch||0
  pad.scale.set(1,1-.22*Math.min(1,Math.abs(pitch)*2),1)
 }
 last=now
 controls.update()
 renderer.render(scene,camera)
})
