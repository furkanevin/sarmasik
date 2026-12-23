import * as T from 'three'
import {mergeGeometries} from './batches.js'
import {atmosphere,surface} from './echo-light.js'
import {flashlight} from './echo-torch.js'
import {exitDoor,DOOR} from './echo-door.js'
import {ghostFamily} from './ghosts.js'
import {intro} from './echo-intro.js'
import * as sound from './sound.js'

// Pikabın B yüzü. Cam arkasındaki salonun 3,6 m aralığı, kendi
// koordinatlarında. Ana evde dolaşırken bu sahne hiç çizilmez.
const pitch=3.6,origin=-48,exit=-pitch*1,rows=[2,5,8],gaps=[-2,2,-1]
const zAt=j=>origin-j*pitch
// Kovalamanın bütün ayarı. Uzaktayken arayı kapatır, ensedeyken yürüyüşten (1,86 m/sn)
// biraz yavaş kalır; duraklayan ya da çıkmaza giren yakalanır. Her denemede pay artar.
export const CHASE={wait:5,after:1.5,retry:1.5,close:1.48,far:2.02,near:4,reach:16,start:.76,ramp:.004}
function pace(away,elapsed,tries,shown){
 const c=CHASE,wait=(shown?c.after:c.wait)+Math.min(4,c.retry*(tries-1))
 const speed=T.MathUtils.lerp(c.close,c.far,T.MathUtils.smoothstep(away,c.near,c.reach))*Math.min(1,c.start+(elapsed-wait)*c.ramp)
 return {wait,speed}
}
export function echoHall(surfaces,{say,sfx,move}){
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
  const near=(a,b,c)=>T.MathUtils.clamp(Math.round(a/pitch),b,c)
  const nearest=(u,v)=>grid[(near(u,-5,5)+5)*13+near(origin-v,-2,10)+2]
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
 // Peşe düşen, 1957 fotoğrafındaki aile. Oyuncuyla aynı kutulara çarparlar.
 // Fener içlerinden geçer: gölge vermezler.
 const family=ghostFamily({air,line,clear,aim,origin})
 scene.add(family.group);air.hidden.push(family.group)
 let active=false,elapsed=0,saved,escaped=false,tries=0,told=0,ring=0,on=0,gap=9,scene1=null,shown=false,music=null
 // cine: plaktan gelince açılış sahnesi oynar. İlkinde tamamı, sonrakilerde yalnız son saniyeleri.
 function enter(home,{cine=false,comfort=false}={}){
  if(active)return
  saved=home;active=true;elapsed=told=on=0;ring=3;tries++
  shown=cine
  if(cine){
   scene1=intro({family,origin,sfx,eye:comfort?0:1,from:tries>1?1:0})
   scene1.update(0,0,origin,comfort);threat.value.copy(family.chaser.position)
   move({x:0,z:origin,yaw:scene1.yaw,pitch:scene1.pitch});torch.reset();return
  }
  family.enter(zAt(-2));threat.value.copy(family.chaser.position)
  move({x:0,z:origin,yaw:0,pitch:0});torch.reset()
  sfx('needle');say('İğne takıldı. Bir yerde camlı bir kapı olmalı.',3200)
 }
 function tension(){music?.stop();music=sound.loop('muzik-yanki-kovalama',null,{volume:0});music.volume(.6,.08)}
 // Sahne biter: bir sütun aralığı gerinizdedirler ve yürümeye başlarlar.
 function begin(){
  scene1=null;elapsed=told=0;on=1;ring=3
  family.enter(zAt(-1));threat.value.copy(family.chaser.position)
  say(tries>1?'Zemindeki sürtünme izleri kapıya gidiyor.':'Koş. Bir yerde camlı bir kapı olmalı.',3200)
 }
 function leave(ok){
  if(!active)return
  active=false;family.hide();move(saved);saved=null
  scene1=null;music?.stop();music=null
  if(ok){
   escaped=true;sfx('pin')
   say('Telefonun öbür ucundaki ses benimmiş.',3600)
  }else{
   say('Fotoğrafta bana yer ayırmışlar. Plak başa sardı. Zeminde sürtünme izleri vardı.',4800)
  }
 }
 function update(dt,x,z,yaw,comfort){
  if(!active||!dt)return
  if(scene1){
   scene1.update(dt,x,z,comfort);gap=9;threat.value.copy(family.chaser.position)
   if(scene1.chased&&!music)tension()
   if(scene1.done)begin()
   return
  }
  elapsed+=dt
  const {wait,speed}=pace(family.away(x,z),elapsed,tries,shown)
  const taken=family.update(dt,x,z,{speed,awake:elapsed>wait,yaw,comfort})
  threat.value.copy(family.chaser.position);gap=family.near
  // Yaklaştıkça müzik öne çıkar; yakalanınca bir anda kesilir.
  music?.volume(family.holding?0:T.MathUtils.lerp(.95,.45,T.MathUtils.smoothstep(gap,2,9)),family.holding?.05:.8)
  // Kapıya yaklaşınca arkasından boğuk bir telefon duyuluyor.
  ring-=dt
  if(ring<0&&Math.hypot(x-exit,z-end)<13){sfx('behind');ring=6.5}
  if(!told&&elapsed>24){told=1;say('Duman bir yere doğru çekiliyor.',3400)}
  if(taken)leave(false)
  else if(!family.holding&&z<end+1.1&&Math.abs(x-exit)<1.24)leave(true)
 }
 // Kameranın bu karedeki pozundan sonra çağrılır: el, hüzme, duman ve lambalar.
 function look(dt,cam,state){
  const t=elapsed,soft=state.comfort
  if(on===0&&t>.3)sound.at('fener-ac',null,{volume:.9})
  if(t>.3||dt>1)on=Math.min(1,on+dt*2.2)
  if(scene1)on=scene1.lamp
  torch.update(dt,cam,{...state,t:t+(scene1?.time??0)})
  air.drift(Math.min(dt,.1)*(soft?.35:1))
  // Ruhlar yaklaştıkça pil çekiliyor; ışık ağır ağır alçalıp yükseliyor.
  // Yakaladıklarında bütünüyle sönüp yeniden geliyor.
  const near=1-T.MathUtils.smoothstep(gap,1.6,6.5),wave=soft?0:.12*Math.sin(t*2.3)+.07*Math.sin(t*5.1+1)
  air.power=140*on*(1-near*(.34+wave))*(1-family.hush.value)
  air.blink=soft?.6:.62+.3*Math.sin(t*1.13)*Math.sin(t*.47+1.7)
 }
 return {scene,family,enter,update,look,torch,chaser:family.chaser,clear:(x,z)=>!family.holding&&clear(x,z),skip:()=>scene1?.skip(),get cine(){return scene1},get tries(){return tries},get active(){return active},get escaped(){return escaped}}
}
