import * as T from 'three'
import {mergeGeometries} from './batches.js'
import {atmosphere,surface} from './echo-light.js'
import {flashlight} from './echo-torch.js'
import {exitDoor,DOOR} from './echo-door.js'

// Pikabın B yüzü. Cam arkasındaki salonun 3,6 m aralığı, kendi
// koordinatlarında. Ana evde dolaşırken bu sahne hiç çizilmez.
const pitch=3.6,origin=-48,exit=-pitch*1,rows=[2,5,8],gaps=[-2,2,-1]
const zAt=j=>origin-j*pitch
// Kovalamanın bütün ayarı. Uzaktayken arayı kapatır, ensedeyken yürüyüşten (1,86 m/sn)
// biraz yavaş kalır; duraklayan ya da çıkmaza giren yakalanır. Her denemede pay artar.
export const CHASE={wait:5,retry:1.5,close:1.48,far:2.02,near:4,reach:16,start:.76,ramp:.004}
function pace(away,elapsed,tries){
 const c=CHASE,wait=c.wait+Math.min(4,c.retry*(tries-1))
 const speed=T.MathUtils.lerp(c.close,c.far,T.MathUtils.smoothstep(away,c.near,c.reach))*Math.min(1,c.start+(elapsed-wait)*c.ramp)
 return {wait,speed}
}
export function echoHall(surfaces,{say,note,sfx,move}){
 const scene=new T.Scene(),parts=new Map(),obstacles=[]
 scene.background=new T.Color(.002,.0025,.002)
 const threat={value:new T.Vector3()}
 // Kapıya sürüklenmiş demir bankın izlediği yol. Koridorlar boş, sütunlar iki yanda.
 const trail=[[-.1,-49.6],[-1,-51.1],[-3.7,-51.8],[-6.5,-53],[-7.25,-56.4],[-6.6,-60.6],[-3.4,-62.5],[1.6,-62.2],[5.8,-63],[7.2,-66.6],[6.7,-71.2],[3.4,-73.3],[-1.2,-73],[-3.5,-75.2],[-3.7,-80],[-3.55,-85.6]]
 // Yanan son lambalar. Geçitlerin yanına değil, çoğu ters yöne düşüyor.
 const warm=[1,.74,.4],cold=[.6,.86,.72]
 const live=[[3,1,1.3,warm],[-4,-1,.8,cold],[-3,4,1.1,cold],[4,3,.6,warm],[4,7,1.2,warm],[-5,7,.7,cold],[3,10,1,cold],[0,-2,.5,warm],[1,4,1,cold,true],[-4,10,.6,cold,true]]
 const solids=[]
 // Çarpışma .39 m pay bırakır; ışık ve gölge gerçek yüzeyi kullanır.
 const layout=[]
 function panel(x,z,w,d,trim=[x-w/2,x+w/2]){
  layout.push([x,z,w,d,trim])
  solids.push([x-w/2,x+w/2,z-d/2,z+d/2])
  obstacles.push([x-w/2-.39,x+w/2+.39,z-d/2-.39,z+d/2+.39])
 }
 for(const s of [-1,1])panel(19.9*s,zAt(4),.2,46.8)
 panel(0,zAt(-2.53),39.6,.22)
 // Kapının boşluğu: arka duvar iki parça.
 const back=zAt(10.53),face=back+.11,hole=DOOR.w/2+.04
 for(const [a,b] of [[-19.8,exit-hole],[exit+hole,19.8]]){
  // Süpürgelik ve orta çıta pervazın dış kenarında bitiyor.
  const edge=DOOR.w/2+.155
  panel((a+b)/2,back,b-a,.22,a<exit?[a,exit-edge]:[exit+edge,b])
 }
 solids.push([exit-hole,exit+hole,back-.11,back+.02]);obstacles.push([exit-hole,exit+hole,back-.5,face+.39])
 for(let i=-5;i<5;i++)for(let j=-2;j<10;j++)panel(i*pitch+1.8,zAt(j)-1.8,.63,.63)
 for(const [n,row] of rows.entries()){
  const x=gaps[n]*pitch,z=zAt(row+.5)
  for(const s of [-1,1]){
   const a=x+1.47*s,b=s*19.8
   panel((a+b)/2,z,Math.abs(a-b),.235)
  }
 }
 const air=atmosphere(scene,{solids,trail,threat,list:live.map(([i,j,power,tone,blink])=>({x:i*pitch,z:zAt(j),power,tone,blink}))})
 const mat=(m,tint,size,o)=>surface(air,{map:m.map,normal:m.normalMap,grime:surfaces.ceil.map,tint,size,...o})
 // Sütun diplerinde ve başlıklarda ışık sıkışıyor.
 const contact='vec2 near=abs(fract((wp.xz-vec2(1.8,-49.8))/3.6+.5)-.5)*3.6;base*=mix(.3,1.,smoothstep(0.,.62,length(max(near-.315,0.))));'
 const paper=mat(surfaces.wall,0xd0be96,2.58,{gain:1.35,gloss:12,spec:.02,relief:.8,kind:{WALL:1}})
 const floor=mat(surfaces.floor,0xa0907c,3.1,{sat:.62,gain:2.1,gloss:30,spec:.05,relief:.9,kind:{FLOOR:1},main:contact})
 const ceiling=mat(surfaces.ceil,0xb5b3a4,2.63,{gain:1.1,gloss:8,spec:.008,kind:{CEILING:1},main:contact})
 const rail=mat(surfaces.trim,0x7a6656,1.4,{sat:.35,gain:1.1,gloss:24,spec:.05,kind:{WALL:1}}),skirt=mat(surfaces.oak,0x5b6650,1.7,{sat:.45,gain:1.3,gloss:20,spec:.04,kind:{WALL:1}})
 const iron=mat(surfaces.trim,0x6a6c6c,1.4,{sat:.1,gain:1.2,gloss:18,spec:.05,relief:.3})
 const milk=mat(surfaces.ceil,0xb9b8a8,.6,{gloss:60,spec:.18,relief:.05,main:'base=vec3(.3,.3,.265)*(.6+.5*base);'})
 function glow([r,g,b],blink){
  return new T.ShaderMaterial({uniforms:{tone:{value:new T.Vector3(r,g,b)},blink:blink?air.uniforms.blink:{value:1}},
   vertexShader:`varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 q;uniform vec3 tone;uniform float blink;void main(){
    float along=abs(fract((q.z+48.)/3.6+.5)-.5)*3.6;
    gl_FragColor=vec4(tone*blink*.62*mix(1.,.12,smoothstep(.42,.58,along)),1.);}`})
 }
 const tubes=new Map([[warm,glow(warm)],[cold,glow(cold)],[true,glow(cold,true)]])
 const put=(g,m)=>{if(!parts.has(m))parts.set(m,[]);parts.get(m).push(g)}
 function box(m,x,y,z,w,h,d,turn){
  const g=new T.BoxGeometry(w,h,d).translate(x,y,z)
  put(turn?g.applyMatrix4(turn):g,m)
 }
 box(floor,0,-.06,zAt(4),39.6,.12,46.8)
 box(ceiling,0,2.96,zAt(4),39.6,.12,46.8)
 for(const [x,z,w,d,[from,to]] of layout){
  box(paper,x,1.935,z,w,1.93,d)
  box(skirt,x,.48,z,w+.012,.96,d+.012)
  for(const [y,h,e,m] of [[.067,.132,.079,rail],[.94,.084,.068,rail],[1.003,.036,.093,skirt],[2.79,.074,.095,rail],[2.856,.064,.152,skirt]]){
   const cut=to-from<w-.01&&y<2
   box(m,cut?(from+to)/2:x,y,z,cut?to-from:w+e,h,d+e)
  }
 }
 box(paper,exit,2.642,back,2*hole,.516,.22)
 box(rail,exit,2.79,back,2*hole,.074,.315);box(skirt,exit,2.856,back,2*hole,.064,.372)
 const mod=T.MathUtils.euclideanModulo
 for(let i=-5;i<=5;i++)for(let j=-2;j<=10;j++){
  const x=i*pitch,z=zAt(j),on=live.find(l=>l[0]===i&&l[1]===j),h=mod(i*.6181+j*.3237+.11,1)
  if(!on&&mod(.3423*i-.6713*j+.6,1)<.21)continue
  // Ölü armatürlerin bazıları tek askıda kalmış.
  const turn=!on&&h<.17?new T.Matrix4().makeTranslation(x,2.89,z+.69).multiply(new T.Matrix4().makeRotationX(.24+h)).multiply(new T.Matrix4().makeTranslation(-x,-2.89,-z-.69)):null
  if(turn)for(const s of [-1,1])put(new T.CylinderGeometry(.004,.004,.37,5).rotateZ(s*.12).translate(x+s*.12,2.72,z-.58),iron)
  box(iron,x,2.872,z,.524,.036,1.387,turn)
  for(const s of [-1,1]){
   box(iron,x+s*.254,2.826,z,.016,.128,1.387,turn);box(iron,x,2.826,z+s*.685,.492,.128,.016,turn)
   for(const e of [-1,1])box(iron,x+s*.108,2.822,z+e*.622,.042,.05,.03,turn)
   if(!on&&h>.52&&(s<0||h>.8))continue
   const g=new T.CylinderGeometry(.0165,.0165,1.215,12).rotateX(Math.PI/2).translate(x+s*.108,2.818,z)
   if(on&&s<0&&!on[4])put(g,milk)
   else put(turn?g.applyMatrix4(turn):g,on?tubes.get(on[4]||on[3]):milk)
  }
  if(on||h<.7)for(let k=-3;k<=3;k++)box(iron,x,2.775,z+k*.19,.492,.03,.006,turn)
 }
 for(let i=-16;i<=16;i++)box(skirt,i*1.2,2.893,zAt(4),.025,.018,46.8)
 for(let j=-7;j<=31;j++)box(skirt,0,2.892,zAt(j/3),39.6,.014,.024)
 for(const [n,row] of rows.entries())box(skirt,gaps[n]*pitch,2.713,zAt(row+.5),2.94,.368,.317)
 const end=zAt(10.43),door=exitDoor(air,surfaces,exit,face)
 scene.add(door.group)
 for(const [mat,gs] of parts)scene.add(new T.Mesh(mergeGeometries(gs),mat))
 const torch=flashlight(air,surfaces)
 scene.add(torch.group);air.hidden.push(torch.group)
 // Sütunların arasından gelen hareket, dışarıdaki katilden ayrı bir kök dalgası.
 const root=new T.Group(),arms=[]
 scene.add(root)
 const bark=mat(surfaces.bark,0x8a7160,1,{gloss:16,spec:.045,relief:.5,kind:{OWNUV:1}})
 const bud=new T.MeshBasicMaterial({color:new T.Color(.16,.02,.007)})
 const spore=new T.SphereGeometry(1,10,8)
 function vine(path,width){
  const curve=new T.CatmullRomCurve3(path),steps=path.length*4
  const g=new T.TubeGeometry(curve,steps,width,6)
  const p=g.attributes.position,center=new T.Vector3(),v=new T.Vector3()
  for(let j=0;j<=steps;j++){
   const t=j/steps
   curve.getPointAt(t,center)
   for(let i=0;i<=6;i++){
    const a=j*7+i
    v.fromBufferAttribute(p,a).sub(center).multiplyScalar((1-t*t)*(.9+.12*Math.sin(j))).add(center)
    p.setXYZ(a,v.x,v.y,v.z)
   }
  }
  return g
 }
 for(let i=0;i<18;i++){
  const pieces=[]
  for(let j=0;j<3;j++){
   const pts=[]
   for(let h=0;h<=9;h++){
    const a=i*2.4+h*.56+j*.75,r=.18+.046*h+.09*Math.sin(h*1.78+i)
    const y=j===2?.045+Math.abs(Math.sin(h*.85+i))*.13:h*(.29-.014*(i%5))+.12*Math.cos(i+h*1.81)
    const reach=j===2?.21*h:r
    pts.push(new T.Vector3(Math.cos(a)*reach,y,Math.sin(a)*reach))
   }
   pieces.push(vine(pts,j===2?.047:.099))
   const p=pts[5]
   pieces.push(vine([p,pts[6],p.clone().multiplyScalar(1.54),pts[7].clone().multiplyScalar(1.38)],.028))
  }
  const arm=new T.Mesh(mergeGeometries(pieces),bark)
  if(i%3===0){
   const seed=new T.Mesh(spore,bud)
   seed.position.set(.35,1.19+i*.034,.12);seed.scale.set(.024,.065,.033)
   arm.add(seed)
  }
  root.add(arm);arms.push(arm)
 }
 function clear(x,z){
  return !obstacles.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)
 }
 // Oyuncu ve takipçi aynı çarpışma kutularını kullanır. Sütunların
 // arasında görüş kesilince en yakın geçilebilir hücreden rota bul.
 const grid=[]
 for(let i=-5;i<=5;i++)for(let j=-2;j<=10;j++){
  const x=i*pitch,z=zAt(j)
  grid.push({x,z,links:[]})
 }
 function line(x,z,u,v){
  const n=Math.ceil(Math.hypot(u-x,v-z)/.18)
  for(let i=1;i<=n;i++)if(!clear(x+(u-x)*i/n,z+(v-z)*i/n))return false
  return true
 }
 for(const cell of grid)for(const b of grid){
  if(cell!==b&&Math.hypot(cell.x-b.x,cell.z-b.z)<pitch+.01&&line(cell.x,cell.z,b.x,b.z))cell.links.push(b)
 }
 function aim(r,x,z){
  if(line(r.x,r.z,x,z))return {x,z}
  const nearest=(u,v)=>grid.find(a=>Math.round(u/pitch)===Math.round(a.x/pitch)&&Math.round((v-origin)/pitch)===Math.round((a.z-origin)/pitch))
  const from=nearest(r.x,r.z),to=nearest(x,z),path=new Map([[to,null]]),pending=[to]
  for(const a of pending){
   if(a===from)break
   for(const b of a.links)if(!path.has(b)){path.set(b,a);pending.push(b)}
  }
  let target=from
  while(path.get(target)){
   const next=path.get(target)
   if(!line(r.x,r.z,next.x,next.z))break
   target=next
  }
  return target
 }
 let active=false,elapsed=0,pulse=0,saved,escaped=false,tries=0,told=0,ring=0,on=0,gap=9
 function enter(home){
  if(active)return
  saved=home;active=true;elapsed=pulse=told=on=0;ring=3;tries++
  root.position.set(0,0,zAt(-2));threat.value.copy(root.position)
  move({x:0,z:origin,yaw:0,pitch:0});torch.reset()
  sfx('needle');say('İğne takıldı. Bir yerde camlı bir kapı olmalı.',3200)
 }
 function leave(ok){
  if(!active)return
  active=false;move(saved);saved=null
  if(ok){
   escaped=true;sfx('pin')
   say('Telefonun öbür ucundaki ses benimmiş.',3600)
   note('Plak · Camın ardındaki koridordan döndüm. Telefondaki ses bana aitti.')
  }else{
   sfx('tear');say('Plak başa sardı. Zeminde sürtünme izleri vardı.',3600)
  }
 }
 function update(dt,x,z){
  if(!active||!dt)return
  elapsed+=dt
  const r=root.position
  const target=aim(r,x,z)
  const dx=target.x-r.x,dz=target.z-r.z,length=Math.hypot(dx,dz)
  const {wait,speed}=pace(Math.hypot(x-r.x,z-r.z),elapsed,tries)
  const step=Math.min(dt*speed,length)/Math.max(.001,length)
  if(elapsed>wait){
   r.x+=dx*step;r.z+=dz*step
  }
  threat.value.copy(r)
  arms.forEach((a,i)=>{a.rotation.y=elapsed*(i%2?1:-1)*.77+i;a.scale.y=.925+.095*Math.sin(elapsed*4.3+i)})
  const distance=gap=Math.hypot(x-r.x,z-r.z)
  pulse-=dt
  if(pulse<0){sfx(distance<5?'tear':'rustle');pulse=T.MathUtils.clamp(distance*.09,.32,1.61)}
  // Kapıya yaklaşınca arkasından boğuk bir telefon duyuluyor.
  ring-=dt
  if(ring<0&&Math.hypot(x-exit,z-end)<13){sfx('behind');ring=6.5}
  if(!told&&elapsed>24){told=1;say('Duman bir yere doğru çekiliyor.',3400)}
  if(z<end+1.1&&Math.abs(x-exit)<1.24)leave(true)
  else if(distance<.78&&line(r.x,r.z,x,z))leave(false)
 }
 // Kameranın bu karedeki pozundan sonra çağrılır: el, hüzme, duman ve lambalar.
 function look(dt,cam,state){
  const t=elapsed,soft=state.comfort
  if(on===0&&t>.3)sfx('button')
  if(t>.3||dt>1)on=Math.min(1,on+dt*2.2)
  torch.update(dt,cam,{...state,t})
  air.drift(Math.min(dt,.1)*(soft?.35:1))
  // Yaratık yaklaştıkça pil çekiliyor; ışık ağır ağır alçalıp yükseliyor.
  const near=1-T.MathUtils.smoothstep(gap,1.6,6.5),wave=soft?0:.12*Math.sin(t*2.3)+.07*Math.sin(t*5.1+1)
  air.power=140*on*(1-near*(.34+wave))
  air.blink=soft?.6:.62+.3*Math.sin(t*1.13)*Math.sin(t*.47+1.7)
 }
 return {scene,enter,clear,update,look,torch,chaser:root,get active(){return active},get escaped(){return escaped}}
}
