import {distanceToStrike} from './basibos-gait.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createBasibos} from './basibos.js'

const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.02,45)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
scene.background=new T.Color(0x141c1e)
scene.fog=new T.FogExp2(0x141c1e,.086)
const environment=new RoomEnvironment()
const pmrem=new T.PMREMGenerator(renderer)
scene.environment=pmrem.fromScene(environment,.04).texture
scene.environmentIntensity=.34
environment.dispose()
pmrem.dispose()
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
// Yakın temas gölgesi, ayak havadayken sönümlenir.
const pads=actor.feet.map(()=>{
 const pad=new T.Mesh(new T.PlaneGeometry(.43,.55),new T.ShaderMaterial({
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
  const {position:p,air,shadowZ}=actor.feet[i]
  pad.position.set(p.x*.00185,.001,z+shadowZ*.00185)
  pad.material.uniforms.strength.value=.72*Math.exp(-air*.025)
 }
 last=now
 controls.update()
 renderer.render(scene,camera)
})
