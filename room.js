import {furnishings} from './furnishings.js'
import {journal} from './journal.js'
import {growIvy} from './ivy.js'
import * as T from 'three'
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {familyPhoto,photoBack} from './photo.js'
export function room(scene){
let seed=453
const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
const pi=Math.PI, V=T.Vector3
const load=new T.TextureLoader()
function surface(name,color,roughness){
 function map(s){
 const t=load.load(window.embedded?.[name+s+'.jpg'] || '/'+name+s+'.jpg')
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 if(s==='Diffuse')t.colorSpace=T.SRGBColorSpace
 return t}
 return new T.MeshStandardMaterial({map:map('Diffuse'),normalMap:map('nor_gl'),normalScale:new T.Vector2(.87,.87),roughnessMap:map('Rough'),roughness,color})
}
const wall=surface('decrepit_wallpaper',0xc7ccb9,1),ceil=surface('worn_cracked_plaster',0xbdbbae,1),floor=surface('old_wooden_floor_02',0x989e9f,.94),oak=surface('wood_cabinet_worn_long',0xada395,1),trim=surface('wood_table_worn',0x9b9080,.9)
const solid=(color,metalness=0,roughness=.76)=>new T.MeshStandardMaterial({color,metalness,roughness})
const brass=solid(0xb58a4b,.48,.36),black=solid(0x181715,.25),paper=solid(0xaf9d71),root=solid(0x34251a)
const groups=new Map()
let basis=new T.Matrix4()
function place(x,z,rot,fn){
 const prev=basis;basis=new T.Matrix4().makeRotationY(rot).setPosition(x,0,z);fn();basis=prev
}
// Parts that move (door leaves, drawers, the journal) are collected into their own map
// while sink is set; everything else is merged into the room per material.
let sink=null
function add(g,m,x,y,z,rx=0,ry=0,rz=0){
 g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);g.applyMatrix4(basis)
 const to=sink??groups
 if(!to.has(m))to.set(m,[])
 to.get(m).push(g.index?g.toNonIndexed():g)
}
function into(map,fn){const prev=sink;sink=map;fn();sink=prev;return map}
function box(m,x,y,z,w,h,d,rz=0,ry=0,rx=0){
 const g=new T.BoxGeometry(w,h,d),a=g.attributes.uv
 let scale=m===floor?4:m===wall?2.9:m===ceil?4:m===oak?1.9:1.6
 const offset=rand()
 for(let i=0;i<24;i++){
 let u=a.getX(i)*(i<8?d:w)/scale,v=a.getY(i)*(i>=8&&i<16?d:h)/scale
 if(m===oak&&w>h)[u,v]=[v,u]
 a.setXY(i,u+offset,v+(m===wall?0:offset))
 }
 add(g,m,x,y,z,rx,ry,rz)
}
function ball(m,x,y,z,w,h=w,d=w){add(new T.SphereGeometry(1,14,10).scale(w,h,d),m,x,y,z)}
function tube(m,pts,r,n=12){add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V(...p))),n,r,6),m,0,0,0)}
function lathe(m,x,y,z,profile){add(new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),18),m,x,y,z)}
function panel(m,x,y,z,w,h,s=.045){
 box(m,x,y,z,w,h,.048)
 for(let k of [-1,1]){
 box(trim,x+k*(w-s)/2,y,z+.038,s,h,.043)
 box(trim,x,y+k*(h-s)/2,z+.038,w,s,.043)
 }}
// Damp tide marks and edge wear in world units. One shared map keeps stains continuous across panels.
for(const m of [wall,floor,oak,trim]){
 m.onBeforeCompile=shader=>{
  shader.uniforms.grime={value:ceil.map}
  shader.vertexShader='varying vec3 vRoom;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRoom=position;')
  shader.fragmentShader='varying vec3 vRoom;uniform sampler2D grime;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec2 stainUV=(vRoom.xz+vRoom.y*vec2(.63,-.88))*.377;
   float dirt=texture2D(grime,stainUV).r;
   float damp=texture2D(grime,stainUV*.41).g;
   float edge=min(3.8-abs(vRoom.x),5.-abs(vRoom.z));
   float sea=1.-smoothstep(.0,.56,max(0.,vRoom.y-.92)+damp*.63);
   float base=1.-smoothstep(.01,.6,max(0.,edge)+damp*.44);
   float mottled=1.-smoothstep(.03,.29,dirt*damp*3.);
   diffuseColor.rgb*=1.-.31*mottled;
   diffuseColor.rgb*=mix(vec3(1.),vec3(.39,.42,.34),base*sea);
   diffuseColor.rgb*=1.-.37*smoothstep(3.68,4.28,vRoom.y+damp*.3);
  `)
 }
}
const leather=surface("brown_leather",0xa48d78,.92)
const {knob,sconce,chandelier,plate,vase,tableLamp,luggage,noShadow}=furnishings({add,box,tube,ball,oak,trim,leather,wall,ceil,point,load})
const H=4.4
box(floor,0,-.065,0,7.8,.13,10.2)
box(ceil,0,H+.08,0,7.8,.16,10.2)
function side(len,center=0){
 box(wall,center,2.2,-.08,len,H,.16)
 for(let [y,h,d] of [[.09,.18,.12],[.2,.04,.09],[1.04,.1,.11],[1.13,.05,.14],[4.18,.13,.11],[4.27,.055,.19],[4.36,.13,.27]])box(trim,center,y,d/2,len,h,d)
 let count=Math.round(len/.78),dx=len/count
 for(let i=0;i<count;i++)panel(oak,center-len/2+(i+.5)*dx,.6,.028,dx-.012,.79)
}
place(-3.8,0,pi/2,()=>side(10))
// East wall with the doorway to D (Revir); along this wall local x is world z.
// The single side(10) it replaces drew 73 random offsets: replay them so the texture
// offsets of every later wall stay exactly as they were.
const wallSeed=seed
place(3.8,0,-pi/2,()=>{
 side(5.9,-2.05);side(2.9,3.55)
 box(wall,1.5,3.3,-.08,1.2,2.2,.16)
 for(let [y,h,d] of [[1.04,.1,.11],[1.13,.05,.14]])box(trim,1.5,y,d/2,0,h,d)
 for(let [y,h,d] of [[4.18,.13,.11],[4.27,.055,.19],[4.36,.13,.27]])box(trim,1.5,y,d/2,1.2,h,d)
 for(const k of [-1,1]){box(trim,1.5+k*.64,1.12,.03,.1,2.24,.07);box(oak,1.5+k*.6,1.1,-.08,.005,2.2,.17)}
 box(trim,1.5,2.27,.03,1.38,.1,.07);box(oak,1.5,2.2,-.08,1.2,.005,.17)
})
seed=wallSeed;for(let i=0;i<73;i++)rand()
place(0,5,pi,()=>side(7.6))
place(0,-5,0,()=>{
 box(trim,0,3.475,0,2.28,.099,.29);for(let k of [-1,1]) side(2.7,k*2.45)
 box(wall,0,3.94,-.08,2.2,.92,.16)
 for(let [y,h,d] of [[4.18,.13,.11],[4.27,.055,.19],[4.36,.13,.27]])box(trim,0,y,d/2,2.2,h,d)
})
const glass=new T.ShaderMaterial({uniforms:{tex:{value:wall.map},rest:{value:new T.Matrix4()}},vertexShader:`
uniform mat4 rest;varying vec2 v; void main(){v=(rest*vec4(position,1.)).xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`varying vec2 v;uniform sampler2D tex;
void main(){float dirt=texture2D(tex,v*.54).r;
 dirt*=.78+1.85*texture2D(tex,v*vec2(2.7,.52)).r;
float b=length((v-vec2(-.24,1.75))*vec2(1.,.81));
gl_FragColor=vec4(vec3(.26,1.,.69)*(.09+8.*exp(-b*3.7))*(.12+4.*dirt),1.);}`})
function casing(w,h){
 for(let k of [-1,1]){
 box(oak,k*(w/2+.09),h/2,.08,.18,h,.26)
 for(let j of [.02,.15])box(trim,k*(w/2+j),h/2,.233,.033,h,.046)
 box(trim,k*(w/2+.09),.18,.125,.25,.36,.32)
 box(trim,k*(w/2+.09),h-.09,.13,.25,.23,.33)
 }
 for(let [dy,b,d] of [[.07,.15,.24],[.17,.05,.34],[.225,.07,.4]])box(trim,0,h+dy,d/2,w+.55+dy,b,d)
}
// Each leaf of the glass door is collected separately so it can swing on its hinge.
// Pieces that used to span both leaves are split; the second half replays the same
// random offset so every later texture offset stays as it was.
const leaves=[new Map(),new Map()]
place(0,-5,0,()=>{
 casing(2.2,3.45)
 // Recessed stops prevent the bright backlight leaking around the joinery.
 for(const k of [-1,1])box(black,k*1.17,1.76,-.138,.408,3.72,.09)
 box(black,0,3.57,-.138,2.37,.466,.09)
 let s0=seed
 into(leaves[0],()=>box(black,-.5925,.45,-.138,1.185,1.08,.09));seed=s0
 into(leaves[1],()=>box(black,.5925,.45,-.138,1.185,1.08,.09))
 s0=seed
 into(leaves[0],()=>box(glass,-.50875,1.74,-.022,1.0175,3.42,.02));seed=s0
 into(leaves[1],()=>box(glass,.50875,1.74,-.022,1.0175,3.42,.02))
 box(oak,0,3.432,.052,2.28,.119,.19)
 for(const x of [-1.051,0,1.051])into(leaves[x>0?1:0],()=>box(oak,x,1.73,.022,.128,3.46,.143))
 for(let k of [-1,1])into(leaves[k>0?1:0],()=>{
 panel(oak,.55*k,.455,.065,1.08,.91,.112)
 for(let a of [.05,1.045,.55])box(oak,k*a,1.75,.064,a===.55?.045:.095,3.5,.14)
 for(let y of [.92,1.55,2.15,2.79,3.42])box(oak,.55*k,y,.06,1.1,y===2.79?.13:.06,.15)
 // A continuous timber stile overlaps both glass and rail, with a 2 mm centre seam.
 box(oak,k*.091,1.744,.109,.18,3.46,.102)
 box(trim,k*.178,1.749,.152,.018,3.46,.029)
 knob(k*.092,1.17,.16)
 })
 // B1'den bakıldığında iki kanadın da arkası görünüyor. Ön cephenin
 // gölge siluetini ve sonraki yüzeylerin rastgele UV dizisini koru.
 const prev=seed,back=oak.clone(),knobMetal=brass.clone()
 noShadow.add(back);noShadow.add(knobMetal)
 for(const k of [-1,1])into(leaves[k>0?1:0],()=>{
  box(back,k*.55,.49,-.195,1.094,.98,.043)
  for(const a of [.062,.55,1.024]){
   box(back,k*a,1.741,-.095,a===.55?.056:.117,3.48,.146)
   box(back,k*a,.498,-.225,.055,.975,.029)
  }
  for(const y of [.059,.901,.98,1.55,2.15,2.79]){
   box(back,k*.55,y,-.191,1.09,.066,.112)
  }
  ball(knobMetal,k*.104,1.17,-.212,.042,.042,.05)
 })
 seed=prev
 box(trim,0,.023,.07,2.2,.046,.34)
})
const drawers=[new Map(),new Map()],drawerWood=solid(0x4a3524,0,.8)
// Front door on the opposite wall
const frontLeaf=new Map()
place(0,4.84,pi,()=>{
 casing(1.65,3)
 into(frontLeaf,()=>{
 box(oak,0,1.5,0,1.66,3,.16)
 for(let k of [-1,1])for(let [y,h] of [[.54,.75],[1.86,1.62],[2.83,.19]])panel(oak,k*.375,y,.1,.64,h,.065)
 box(oak,.724,1.504,.119,.17,2.974,.097)
 knob(.72,1.16,.1675)
 box(brass,0,1.6,.18,.35,.076,.05);box(black,0,1.6,.21,.316,.038,.02)
 })
})
// Stairs and landing in a sealed recess
for(let i=0;i<16;i++){
 let z=1.35-i*.3,h=(i+1)*.175
 box(oak,-2.79,h/2,z,1.9,h,.301)
 box(trim,-2.77,h,z,1.98,.054,.342)
 box(trim,-2.77,h-.052,z+.157,1.98,.038,.041)
 for(let k of [-.08,.07]){
 lathe(oak,-1.87,h,z+k,[[.033,0],[.033,.12],[.022,.14],[.021,.29],[.037,.34],[.035,.39],[.014,.53],[.025,.63],[.032,.66],[.018,.69],[.018,.8],[.03,.82],[.03,.93]])
 }}
box(oak,-2.79,1.4,-4.06,1.9,2.8,1.94)
for(let [y,w,h] of [[1.44,.11,.23],[2.39,.124,.11],[2.45,.145,.04]])
 box(trim,-1.87,y,-.9,w,h,5.56,0,0,Math.atan(.175/.3))
for(let i of [0,8,15]){
 let z=1.35-i*.3,h=(i+1)*.175
 box(oak,-1.87,h+.47,z,.17,1.16,.17)
 for(let y of [.08,.25,.91,1.04])box(trim,-1.87,h+y,z,.21,.055,.21)
 ball(oak,-1.87,h+1.16,z,.103,.13,.103)
}
place(-1.84,-4.07,pi/2,()=>{for(let j=0;j<3;j++)panel(oak,(j-1)*.59,1.38,0,.58,2.58)})

for(let [h,r] of [[2.21,.22],[2.65,-.33],[2.99,.09]])box(trim,-2.82,h,-1.88,1.99,.19,.075,r)
function point(col,power,x,y,z,d=8){
 let l=new T.PointLight(col,power,d,2);l.position.copy(new V(x,y,z).applyMatrix4(basis));scene.add(l)
 if(x===.45||x===-2.54||x===.1||x===-.16){
  l.castShadow=true;l.shadow.bias=-.00045;l.shadow.normalBias=.014;l.shadow.mapSize.set(512,512);l.shadow.camera.near=.25;l.shadow.radius=4
 }
}
place(-3.8,0,pi/2,()=>{sconce(.1,2.66);sconce(-3.6,2.22)})
place(3.8,0,-pi/2,()=>{sconce(-2.54,2.04);sconce(.45,2.04)})
place(0,5,pi,()=>sconce(1.55,2.2))
chandelier()
place(-3.8,0,pi/2,()=>{
 plate(-2.46,1.9,.77,.98,436703,0)
 plate(-1.48,2.06,.82,1.06,435975,1)
 plate(1.11,3.28,1.09,.89,441933,2)
})
place(3.8,0,-pi/2,()=>{
 plate(-1.05,2.12,1.18,1.53,459106,3)
 plate(2.94,2.12,.72,.95,437148,4)
 for(let k of [-1,1]){
 let x=-1+k*.85
 for(let z of [.18,.64])lathe(oak,x,0,z,[[.065,0],[.055,.07],[.031,.18],[.041,.38],[.074,.49],[.043,.54],[.072,.6],[.072,.82]])
 into(drawers[k>0?1:0],()=>{
 panel(oak,-1+k*.49,.735,.718,.95,.254,.028)
 ball(brass,-1+k*.49,.74,.811,.038)
 // The tray behind the front: plain boxes, no random offsets.
 const cx=-1+k*.49
 for(const [w,h,d,y,z,xo] of [[.86,.012,.3,.63,.55,0],[.012,.09,.3,.68,.55,-.43],[.012,.09,.3,.68,.55,.43],[.86,.09,.012,.68,.405,0]])
  add(new T.BoxGeometry(w,h,d),drawerWood,cx+xo,y,z)
 })}
 box(oak,-1,.746,.412,2,.28,.636);box(trim,-1,.911,.407,2.1,.082,.76)
 vase(-1.72,.42)
 tableLamp(2.78,.64)
})
// Keep the approved vegetation layout independent of furniture variations.
seed=1002293325
// Creeping tendrils
const {vine,ivyMap,bark}=growIvy({rand,add,surface})
// The journal is built in its own frame so it can be lifted and turned in the hand.
const book=into(new Map(),()=>{
 journal({add,rand,leather,box,ivyMap})
 // Underside of the board: a maintenance stamp and a pencilled line, seen only when turned over.
 const back=document.createElement('canvas');back.width=512;back.height=352
 const b=back.getContext('2d');b.fillStyle='#3b2a1d';b.fillRect(0,0,512,352)
 for(let i=0;i<3000;i++){b.fillStyle=i%2?'#2a1c1230':'#5a432f30';b.fillRect(Math.random()*512,Math.random()*352,2,2)}
 b.strokeStyle='#9c8255';b.lineWidth=3;b.strokeRect(150,40,212,84);b.fillStyle='#9c8255';b.textAlign='center'
 b.font='bold 22px Georgia';b.fillText('BAHÇE BAKIM',256,76);b.font='16px Georgia';b.fillText('SERVİS DEFTERİ · 4',256,104)
 b.fillStyle='#d8c9a6';b.font='italic 26px Georgia'
 b.fillText('Duvarlar gençleşiyorsa',256,232);b.fillText('doğru yoldasın.',256,268)
 const bt=new T.CanvasTexture(back);bt.colorSpace=T.SRGBColorSpace;bt.anisotropy=8
 add(new T.PlaneGeometry(.532,.363).rotateX(Math.PI/2).rotateY(Math.PI),new T.MeshStandardMaterial({map:bt,roughness:.7}),0,.9515,0)
})
point(0xffdaab,.75,2.94,1.768,-.62,1.75)
place(0,-5,0,()=>{
 for(let i=0;i<24;i++)vine(1.33+rand()*2.35,4.4,.22,-rand()*.88,-rand()*3.61,0,.006+rand()*.023)
 for(let i=0;i<11;i++)vine(3.53,.05,.18,-2*rand(),3*rand(),.15,rand()*.028+.014)
})
place(3.8,0,-pi/2,()=>{
 for(let i=0;i<28;i++){
  const x=-4.7+rand()*5, dx=-rand(), dy=-rand()*2.4
  const overPortrait=x> -1.5 && x+dx<-.64
  vine(x-(overPortrait ? .55:0),4.38,.2,dx,dy,0,.012)
 }
 for(let i=0;i<12;i++)vine(-4.7+rand()*1.6,.02,.16,1.3*rand(),rand()*3,.07,.023)
})
place(0,4.8,pi,()=>{
 for(let i=0;i<13;i++)vine(-1.53+rand(),.08,.29,rand()*2,rand()*1.06,.09,.012+rand()*.026)
 for(let i=0;i<13;i++)vine(1.8+rand()*2,4.4,.2,-rand()*1.3,-rand()*3.75,.05,.017)
})
for(let j=0;j<13;j++)vine(3.4,.014,-4.78,-rand()*3.22,.01,rand()*3.44,.013+rand()*.028,0,true)
for(let j=0;j<680;j++){
 let x=rand()*7-3.5,z=rand()*9.8-4.9,s=rand()**3*.062+.007
 if(Math.abs(x)<1.7&&rand()>.28)continue
 add(new T.OctahedronGeometry(1).scale(s,.003+s*.15,s*.57),[trim,root,ceil,black][j%4],x,.009,z,0,rand()*pi)
}
for(let j=0;j<9;j++)box(paper,2+rand()*.79,.006+j*.001,-1.6+rand()*1.53,.18,.003,.27,0,rand()*2)
// Stacked travel cases by the entrance
place(-3.29,3.48,pi/2+.12,luggage)
seed=1276714273
// Loose strands across upper corners
const silk=new T.MeshBasicMaterial({color:0xaba796,transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide})
function web(x,y,z,k){
 const strands=[]
 for(let j=0;j<=12;j++){
 const a=j*pi/24,r=.78+rand()*.57
 let points=[]
 for(let i=0;i<=9;i++){
 let f=i/9
 points.push([x+k*f*r*Math.cos(a),y-f*r*Math.sin(a)-Math.sin(f*pi)*.067,z+.21*Math.sin(a)*f+.05*f])
 }
 tube(silk,points,.0023)
 strands.push(points)
 }
 for(let j=0;j<12;j++)for(let i=2;i<9;i++){
 if(rand()<.29)continue
 let a=strands[j][i],b=strands[j+1][i]
 tube(silk,[a,[(a[0]+b[0])/2,(a[1]+b[1])/2-.028,(a[2]+b[2])/2],b],.0019,5)
 }
}
web(-3.59,4.13,.43,1);web(3.61,4.14,-2.51,-1);web(-1.27,3.63,-4.67,1)
const motes=new T.BufferGeometry(),positions=[]
for(let i=0;i<325;i++)positions.push(rand()*5-2.5,rand()*4.2,rand()*7-4.6)
motes.setAttribute('position',new T.Float32BufferAttribute(positions,3))
const dust=new T.Points(motes,new T.PointsMaterial({size:.006,color:0xabc9a8,transparent:true,opacity:.081,depthWrite:false,blending:T.AdditiveBlending}))
scene.add(dust)
dust.onBeforeRender=()=>{const a=performance.now()*.00013;dust.position.set(.19*Math.sin(a),.1*Math.cos(a*2),.12*Math.cos(a))}

for(const [m,gs] of groups){
 const mesh=new T.Mesh(mergeGeometries(gs),m)
 mesh.castShadow=m!==glass&&m!==silk&&!noShadow.has(m);mesh.receiveShadow=true;scene.add(mesh)
}
// Moving parts. Geometry is shifted to the pivot; rest is the part's resting transform, so
// the world-space stains on wood (and the glass dirt) stay glued to the part as it moves.
function pin(m,rest){
 if(m===glass){const g=glass.clone();g.uniforms.rest.value=rest.clone();return g}
 if(!m.onBeforeCompile||![wall,floor,oak,trim].includes(m))return m
 const n=m.clone(),base=m.onBeforeCompile
 n.onBeforeCompile=sh=>{base(sh);sh.uniforms.rest={value:rest};sh.vertexShader='uniform mat4 rest;\n'+sh.vertexShader.replace('vRoom=position;','vRoom=(rest*vec4(position,1.)).xyz;')}
 n.customProgramCacheKey=()=>'pinned'
 return n
}
function part(map,pivot,rot=0){
 const g=new T.Group();g.position.copy(pivot);g.rotation.y=rot;g.updateMatrixWorld()
 const inv=new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z)
 for(const [m,gs] of map){
  const geo=mergeGeometries(gs)
  if(!rot)geo.applyMatrix4(inv);else geo.translate(0,-pivot.y,0)
  const mesh=new T.Mesh(geo,pin(m,g.matrixWorld.clone()))
  mesh.castShadow=m!==glass&&!noShadow.has(m);mesh.receiveShadow=true;g.add(mesh)
 }
 scene.add(g);return g
}
const door=[part(leaves[0],new V(-1.11,0,-4.83)),part(leaves[1],new V(1.11,0,-4.83))]
const drawer=drawers.map(d=>part(d,new V(0,0,0)))
// The front door swings on its hinge, on the side away from the knob.
const frontDoor=part(frontLeaf,new V(.83,0,4.84))
const journalPart=part(book,new V(3.25,.97,-1.055),-pi/2+.13)
// The complete family photo, face up in the right-hand drawer.
const photo=new T.Group(),front=new T.Mesh(new T.PlaneGeometry(.13,.092).rotateX(-pi/2),new T.MeshStandardMaterial({map:familyPhoto(-1),roughness:.55}))
const rear=new T.Mesh(new T.PlaneGeometry(.13,.092).rotateX(pi/2).rotateY(pi),new T.MeshStandardMaterial({map:photoBack(),roughness:.8}))
rear.position.y=-.0006;photo.add(front,rear)
// A slightly larger invisible target: a 13 cm photo is hard to centre in the frame.
const grab=new T.Mesh(new T.BoxGeometry(.22,.05,.17),new T.MeshBasicMaterial());grab.visible=false;photo.add(grab);photo.position.copy(new V(-.51,.643,.6).applyMatrix4(new T.Matrix4().makeRotationY(-pi/2).setPosition(3.8,0,0)));photo.rotation.y=-pi/2+.2
scene.add(photo)
scene.add(new T.HemisphereLight(0xbfddeb,0x907862,.7))
// Bounce from the moonlit floor patch: an upward-facing area light, so the stair soffit,
// rails and ceiling pick up the window light without a hot spot on the boards.
RectAreaLightUniformsLib.init()
const bounce=new T.RectAreaLight(0xa9c9a0,1.6,1.7,3.2)
bounce.position.set(.1,.03,-1.7);bounce.lookAt(.1,1,-1.7)
scene.add(bounce)
point(0x90ffde,19,-.16,1.84,-3.87,7)
point(0x87b7ed,17,-.76,3.28,2.74,7)
const light=new T.SpotLight(0xa6ffdf,181,16,.89,.29,1.55)
// The beam is the nearest fluorescent panel of the yellow salon, just under its 2.65 m ceiling.
light.position.set(-.48,2.55,-8.8);light.target.position.set(.36,.05,-.23)
// A negative bias let the beam leak onto the undersides of the door-head mouldings.
light.castShadow=true;light.shadow.mapSize.set(2048,2048);light.shadow.bias=.0002;light.shadow.normalBias=.012;light.shadow.radius=3
scene.add(light,light.target)
return {door,drawer,journal:journalPart,photo,front:frontDoor,surfaces:{wall,ceil,floor,oak,trim,leather,bark}}
}
