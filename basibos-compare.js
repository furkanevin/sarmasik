import {distanceToStrike} from './basibos-gait.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {createBasibos as codex} from './basibos.js'
import {createBasibos as neon} from 'neon-model'

const main=document.querySelector('main'),slider=document.querySelector('input')
const pause=document.querySelector('#pause'),slow=document.querySelector('#slow')
const renderer=new T.WebGLRenderer({antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
main.append(renderer.domElement)
const camera=new T.PerspectiveCamera(36,1,.03,40)
const controls=new OrbitControls(camera,renderer.domElement)
controls.minDistance=.32;controls.maxDistance=12;controls.maxPolarAngle=Math.PI/2
const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer)
const environment=pmrem.fromScene(room,.04).texture
room.dispose();pmrem.dispose()
const actors=await Promise.all([codex(),neon()])
const scenes=actors.map(actor=>{
 const scene=new T.Scene()
 scene.background=new T.Color(0x141c1e)
 scene.environment=environment;scene.environmentIntensity=.34
 scene.fog=new T.FogExp2(0x141c1e,.086)
 scene.add(actor.root,new T.HemisphereLight(0xfff7ea,0xd4c7ba,1.15))
 for(const [color,power,x,y,z] of [[0xffdfbf,2.25,3,4,3],[0xb6fff1,2.1,-2,3,-3],[0xdceeff,.79,-3,1,2]]){
  const light=new T.DirectionalLight(color,power)
  light.position.set(x,y,z)
  if(x===3){
   light.castShadow=true;light.shadow.mapSize.set(1024,1024)
   Object.assign(light.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:.1,far:12})
   light.shadow.normalBias=.002;light.shadow.radius=3
  }
  scene.add(light)
 }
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
 scene.userData.pads=pads
 const floor=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshStandardMaterial({color:0x191f20}))
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
 return scene
})
let mode=1,view=0,time=0,running=true,previous=performance.now(),width,height
const duration=()=>[5,3,2,3.1][mode]
function frame(){
 const close=view===3
 const distance=close?1.15:Math.max(3.72,(mode===3?3.5:2.12)/camera.aspect)
 controls.target.set(0,close?1.6:.92,close?.18:0)
 camera.position.set(view===1?distance:0,close?1.63:1.22,view===1?0:view===2?-distance:distance)
 controls.update()
}
new ResizeObserver(()=>{
 width=main.clientWidth/2;height=main.clientHeight
 renderer.setSize(width*2,height)
 camera.aspect=width/height;camera.updateProjectionMatrix();frame()
}).observe(main)
function play(value){running=value;pause.textContent=running?'Duraklat':'Oynat'}
function select(id,fn){
 const buttons=[...document.querySelectorAll('#'+id+' button')]
 buttons.forEach((b,i)=>b.onclick=()=>{
  buttons.forEach(el=>el.classList.toggle('on',el===b));fn(i);frame()
 })
}
select('views',i=>view=i)
select('modes',i=>{mode=i;time=0;play(true)})
pause.onclick=()=>play(!running)
slow.onclick=()=>slow.classList.toggle('on')
slider.oninput=()=>{play(false);time=slider.valueAsNumber/1000*duration()}
renderer.setScissorTest(true)
renderer.setAnimationLoop(now=>{
 if(!width)return
 if(running)time=(time+Math.min(.08,Math.max(0,(now-previous)/1000))*(slow.classList.contains('on')?.35:1))%duration()
 previous=now
 slider.value=1000*time/duration()
 document.querySelector('output').textContent=time.toFixed(2).replace('.',',')+' sn'
 for(const actor of actors){
  actor.root.position.z=mode===3&&view===0?-distanceToStrike(time-1.1):0
  if(mode===3)actor.attack(time-1.1)
  else if(mode===0){
   actor.reset()
   for(let k=0;k<time;k+=.1)actor.update(Math.min(.1,time-k),0)
  }else actor.reset([0,1.35,3.45][mode],time/duration()*3)
 }
 controls.update()
 scenes.forEach((scene,i)=>{
  const actor=actors[i]
  const z=actor.root.position.z
  for(const light of scene.children)if(light.isDirectionalLight&&light.castShadow){
   light.position.z=z+3;light.target.position.z=z
  }
  scene.userData.pads.forEach((pad,j)=>{
   const foot=actor.feet[j]
   pad.position.set(foot.position.x*.00185,.001,z+(foot.shadowZ??foot.contactZ)*.00185)
   pad.material.uniforms.strength.value=.72*Math.exp(-(foot.air??foot.clearance)*.025)
  })
  renderer.setViewport(i*width,0,width,height)
  renderer.setScissor(i*width,0,width,height)
  renderer.render(scene,camera)
 })
})
