import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {at} from './sound.js'
import {label} from './izler.js'

// Antrede defterle vazo arasındaki kasetçalar. Üst yazılar tek baskı,
// makaralar, tuş ve gövde birbirinden bağımsız hareket eder.
function recorder(scene){
 const deck=new T.Group()
 deck.position.set(3.235,.953,-1.46);deck.rotation.y=-1.46;scene.add(deck)
 const shell=new T.MeshStandardMaterial({color:0x252723,roughness:.57})
 const metal=new T.MeshStandardMaterial({color:0x999480,metalness:.38,roughness:.41})
 const dark=new T.MeshStandardMaterial({color:0x090a09,roughness:.72})
 function mesh(g,m,x,y,z){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;deck.add(o);return o
 }
 function box(m,x,y,z,w,h,d,r=.002){
  return mesh(new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)
 }
 function print(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  return new T.MeshStandardMaterial({map,roughness:.55})
 }
 const face=print(768,1024,(c,w,h)=>{
  c.fillStyle='#30312d';c.fillRect(0,0,w,h)
  c.fillStyle='#10110f'
  for(let j=0;j<12;j++)for(let i=0;i<49;i++){
   c.beginPath();c.arc(48+i*14,44+j*14,5,0,Math.PI*2);c.fill()
  }
  c.fillStyle='#d5ceba';c.font='bold 26px Arial';c.fillText('STEREO',45,246)
  c.font='22px Consolas';c.fillText('AUTO STOP     /     CR–60',410,246)
  c.fillStyle='#0d0e0c';c.fillRect(36,278,696,499)
  c.fillStyle='#b9b39f';c.fillRect(58,300,652,455)
  c.fillStyle='#191a17';c.fillRect(65,307,638,441)
  c.fillStyle='#e2d5ae';c.fillRect(87,329,594,334)
  c.fillStyle='#a14628';c.fillRect(87,456,594,42)
  c.fillStyle='#22221e';c.fillRect(126,489,516,148)
  c.fillStyle='#292b28';c.font='bold 58px Georgia';c.fillText('A',115,414)
  c.save();c.translate(225,427);c.rotate(-.039);c.fillStyle='#192438'
  c.font='bold 70px "Segoe Print",Georgia';c.fillText(label(),0,0,440);c.restore()
  c.fillStyle='#9c8b68';c.fillRect(316,534,136,58)
  c.fillStyle='#422919';c.fillRect(324,541,120,44)
  c.fillStyle='#dad3b8';c.font='26px Consolas';c.fillText('NORMAL BIAS              60',182,720)
  c.fillStyle='#0d0f0d';c.fillRect(25,829,718,168)
  c.fillStyle='#ddd8c7';c.textAlign='center';c.font='bold 23px Arial'
  ;['REC','PLAY','REW','F.FWD','STOP','PAUSE'].forEach((s,i)=>c.fillText(s,94+116*i,815))
  for(let i=0;i<10000;i++){
   c.fillStyle=i%2?'#ffffff15':'#00000021';c.fillRect(i*73.12%w,i*i*7.38%h,1+i%4,2)
  }
 })
 box(dark,0,.009,0,.177,.017,.249,.006)
 box(metal,0,.019,0,.184,.006,.257)
 box(shell,0,.039,0,.186,.04,.26,.007)
 mesh(new T.PlaneGeometry(.178,.251).rotateX(-Math.PI/2),face,0,.0591,0)
 const hub=print(128,128,c=>{
  c.fillStyle='#b6af96';c.fillRect(0,0,128,128);c.translate(64,64)
  c.fillStyle='#191917';c.beginPath();c.arc(0,0,39,0,7);c.fill()
  for(let i=0;i<6;i++){c.rotate(Math.PI/3);c.fillRect(-5,36,10,20)}
 })
 const reels=[-1,1].map(s=>mesh(new T.CircleGeometry(.012,36).rotateX(-Math.PI/2),hub,.039*s,.0594,.0125))
 const led=new T.MeshBasicMaterial({color:0x401309})
 mesh(new T.SphereGeometry(.0023,12,8),led,-.035,.059,-.067)
 let play
 for(let i=0;i<6;i++){
  const x=(i-2.5)*.0269
  const key=box(i===0?new T.MeshStandardMaterial({color:0x8a2619}):i===1?metal:shell,x,.061,.098,.0245,.018,.036)
  if(i===1)play=key
  for(let j=0;j<3;j++){
   const line=mesh(new T.BoxGeometry(.019,.0007,.001),dark,x,.0701,.104+j*.003)
   key.attach(line)
  }
 }
 return {deck,spin(t){
  led.color.setHex(0xff3810);play.position.y=.061-.01*Math.min(1,t*11)
  reels.forEach(r=>r.rotation.y=-5*t)
 }}
}

export function menuTape(scene,cam,fx,ivy){
 const {deck,spin}=recorder(scene),skip=document.querySelector('#skip')
 // Yaprak sapı sabit kalır, hava akımı yalnız uçlarda hissedilir.
 const breeze={value:0},compile=ivy.onBeforeCompile,key=ivy.customProgramCacheKey()
 ivy.customProgramCacheKey=()=>key+'|esinti'
 ivy.onBeforeCompile=function(shader,renderer){
  compile.call(this,shader,renderer)
  shader.uniforms.breeze=breeze
  shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   if(breeze>0. && position.y>.2){
    float sway=sin(breeze*1.2+position.x*3.+position.z)*sin(breeze*.7+position.y);
    transformed+=vec3(.014,.005,.007)*sway*pow(max(.0,.82-uv.y),2.);
   }`)
 }
 const ease=T.MathUtils.smootherstep
 let elapsed=0,playing=false,motor,noise,pressed=false
 function frame(t){
  const u=ease(elapsed,0,2.8)
  const sway=.014*Math.sin(t*.27)*(1-u)
  cam.position.set(.38+u*2.53+sway,1.46+.22*u,3.82-u*5.21)
  // Kat edilen mesafenin son bölümünde bakış yumuşakça masaya döner.
  const yaw=Math.min(.36,cam.aspect*.175)
  const turn=ease(elapsed,0,2.35)
  breeze.value=t
  cam.lookAt(T.MathUtils.lerp(.38-8*Math.tan(yaw),3.235,turn),1.65-.65*turn,-4.18+2.72*turn)
  cam.fov=69-38*ease(elapsed,1.55,3.1)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function stop(){
  playing=false;deck.visible=false;skip.hidden=true;breeze.value=0
  motor?.stop();noise?.stop();fx.tracking(0)
  cam.fov=79;cam.updateProjectionMatrix()
 }
 return {
  get playing(){return playing},
  idle:frame,
  start(){playing=true;skip.hidden=false;at('ruh-tahta-1',null,{volume:.19})},
  stop,
  update(dt,t){
   elapsed+=dt
   if(elapsed>=4.35){stop();return}
   frame(t)
   if(elapsed>=2.85){
    if(!pressed){
     pressed=true;at('kaset-tak',null,{volume:.94});motor=at('kaset-motor',null,{volume:.23})
    }
    spin(elapsed-2.85)
   }
   if(elapsed>3.62){
    noise??=at('kaset-parazit',null,{volume:.35})
    fx.tracking(ease(elapsed,3.62,4.23))
   }
  }
 }
}
