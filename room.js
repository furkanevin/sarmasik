import {furnishings} from './furnishings.js'
import {journal} from './journal.js'
import {growIvy} from './ivy.js'
import {stairway,wellLit,WELL} from './landing.js'
import {portrait} from './portrait.js'
import {nightVista} from './salon-window.js'
import * as T from 'three'
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js'
import {mergeGeometries,batches} from './batches.js'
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
function place(x,z,rot,fn,y=0){
 const prev=basis;basis=new T.Matrix4().makeRotationY(rot).setPosition(x,y,z);fn();basis=prev
}
// Parts that move (door leaves, drawers, the journal) are collected into their own map
// while sink is set; everything else is merged into the room per material.
let sink=null
// Yere dağılmış fişler için üç ayrı sayfa
let slipSheet
function slips(){
 if(slipSheet)return slipSheet
 const cv=document.createElement('canvas');cv.width=768;cv.height=384
 const c=cv.getContext('2d');c.fillStyle='#b9a87c';c.fillRect(0,0,768,384)
 for(let i=0;i<900;i++){c.fillStyle=i%3?'#8c774c14':'#e4d9b41c';c.beginPath();c.arc(i*137.5%768,i*61.8%384,3+i%19,0,7);c.fill()}
 const lines=[['SULAMA KAYDI','12 Ağustos 1957','Sera · besleme açık','Basınç olağan.','Kökler kapıya vardı.','','İmza  B.'],['BAKIM FİŞİ','Antre · alt sürgü','Kök temizlendi.','Üç gün sonra yine','aynı yerde.','',''],['TESLİM','1 bavul','1 bavul','1 aile fotoğrafı','','Sahibi dönmedi.','']]
 lines.forEach((t,i)=>{
  const x=i*256
  c.strokeStyle='#6d5a3a66';c.lineWidth=1
  for(let y=96;y<360;y+=36){c.beginPath();c.moveTo(x+22,y+8);c.lineTo(x+234,y+8);c.stroke()}
  c.fillStyle='#3b2f22';c.font='bold 21px Georgia';c.fillText(t[0],x+24,52);c.fillRect(x+24,64,208,2)
  c.fillStyle='#2c3344';c.font='italic 21px Georgia';t.slice(1).forEach((s,k)=>c.fillText(s,x+26,99+k*36))
 })
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return slipSheet=new T.MeshStandardMaterial({map,roughness:.86,side:T.DoubleSide})
}
function add(g,m,x,y,z,rx=0,ry=0,rz=0){
 g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);g.applyMatrix4(basis)
 const to=sink??groups
 if(!to.has(m))to.set(m,[])
 to.get(m).push(g)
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
   // Merdiven boşluğunda is lekesi yukarıdaki tavana taşınır.
   float well=vRoom.x<-1.5?smoothstep(-1.2,-2.2,vRoom.z)*step(-5.3,vRoom.z):0.;
   diffuseColor.rgb*=1.-.37*smoothstep(3.68,4.28,vRoom.y-1.12*well+damp*.3);
  `)
 }
 wellLit(m)
}
const leather=surface("brown_leather",0xa48d78,.92)
const fittings=furnishings({add,box,tube,ball,oak,trim,leather,wall,ceil,point,load})
const {knob,sconce,chandelier,plate,vase,tableLamp,luggage,noShadow,steady,letterbox}=fittings
for(const m of [fittings.brassWorn,fittings.bronze,fittings.gilt,...fittings.lampMetal])wellLit(m)
const H=4.4
box(floor,0,-.065,0,7.8,.13,10.2)
// Parçalara bölünen duvar ve tavan, tek parça hâllerindeki doku yerini korur.
function slab(m,x0,x1,y0,y1,z0,z1,uv){
 const g=new T.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),a=g.attributes.position
 for(let i=0;i<24;i++)g.attributes.uv.setXY(i,...uv(a.getX(i),a.getY(i),a.getZ(i)))
 add(g,m,0,0,0)
}
{
 const o=rand(),uv=(x,y,z)=>[(x+3.9)/4+o,(z+5.1)/4+o]
 slab(ceil,WELL.x+.1,3.9,H,H+.16,-5.1,5.1,uv)
 slab(ceil,-3.9,WELL.x+.1,H,H+.16,WELL.z+.1,5.1,uv)
 slab(wellLit(ceil.clone()),-3.9,WELL.x+.1,WELL.top,WELL.top+.1,-5.1,WELL.z+.1,uv)
}
// low/crown: lambrinin ve kornişin bu duvarda kapladığı aralık. Çizilmeyen parça da
// rastgele kaydırmasını harcar, böylece sonraki yüzeylerin dokusu yerinde kalır.
// gap: lambrinin de kesildiği kapı boşluğu. Bölünen parçanın ikinci yarısı rastgele dizi harcamaz.
function side(len,center=0,{low,crown,open,gap}={}){
 const a=center-len/2,b=center+len/2,[l0,l1]=low??[a,b],[c0,c1]=crown??[a,b]
 if(open)open(rand());else box(wall,center,2.2,-.08,len,H,.16)
 for(let [y,h,d] of [[.09,.18,.12],[.2,.04,.09],[1.04,.1,.11],[1.13,.05,.14]]){
  if(!gap){box(trim,(l0+l1)/2,y,d/2,l1-l0,h,d);continue}
  const keep=seed;box(trim,(l0+gap[0])/2,y,d/2,gap[0]-l0,h,d)
  const next=seed;seed=keep;box(trim,(gap[1]+l1)/2,y,d/2,l1-gap[1],h,d);seed=next
 }
 for(let [y,h,d] of [[4.18,.13,.11],[4.27,.055,.19],[4.36,.13,.27]])box(trim,(c0+c1)/2,y,d/2,c1-c0,h,d)
 let count=Math.round(len/.78),dx=len/count
 for(let i=0;i<count;i++){
  let p0=Math.max(l0,a+i*dx),p1=Math.min(l1,a+(i+1)*dx)
  if(gap){if(p0<gap[0])p1=Math.min(p1,gap[0]);else p0=Math.max(p0,gap[1])}
  if(p1-p0<.2){for(let j=0;j<5;j++)rand();continue}
  panel(oak,(p0+p1)/2,.6,.028,p1-p0-.012,.79)
 }
}
place(-3.8,0,pi/2,()=>side(10,0,{low:[-5,-1.55],crown:[-5,-WELL.z-.12],
 open:o=>{
  const uv=(x,y)=>[(x+5)/2.9+o,y/2.9]
  slab(wall,-5,5,0,H,-.16,0,uv);slab(wall,-WELL.z-.2,5.16,H,WELL.top,-.16,0,uv)
 }}))
// East wall with the doorway to D (Revir); along this wall local x is world z.
// The single side(10) it replaces drew 73 random offsets: replay them so the texture
// offsets of every later wall stay exactly as they were.
const wallSeed=seed
place(3.8,0,-pi/2,()=>{
 side(5.9,-2.05);side(2.9,3.55)
 box(wall,1.5,3.3,-.08,1.2,2.2,.16)
 for(let j=0;j<2;j++)rand()
 for(let [y,h,d] of [[4.18,.13,.11],[4.27,.055,.19],[4.36,.13,.27]])box(trim,1.5,y,d/2,1.2,h,d)
 for(const k of [-1,1]){box(trim,1.5+k*.659,1.1,.034,.102,2.2,.068)}
 box(trim,1.5,2.27,.03,1.38,.1,.07)
})
seed=wallSeed;for(let i=0;i<73;i++)rand()
// Dış kapının boşluğu: kanat açılınca arkasında duvar değil, gece görünür.
place(0,5,pi,()=>side(7.6,0,{gap:[-.85,.85],open:o=>{
 const uv=(x,y)=>[(x+3.8)/2.9+o,y/2.9]
 slab(wall,-3.8,-.85,0,H,-.16,0,uv);slab(wall,.85,3.8,0,H,-.16,0,uv);slab(wall,-.85,.85,3.03,H,-.16,0,uv)
}}))
place(0,-5,0,()=>{
 box(trim,0,3.475,0,2.28,.099,.29);
 side(2.7,-2.45,{crown:[WELL.x+.2,-1.1],open:o=>{
  // Üst kapının boşluğu bu duvarda açılır.
  const uv=(x,y)=>[(x+3.8)/2.9+o,y/2.9],[a,b,c]=[-3.3,-2.38,4.905]
  slab(wall,-3.8,a,0,WELL.top,-.16,0,uv);slab(wall,b,WELL.x+.2,0,WELL.top,-.16,0,uv)
  slab(wall,WELL.x+.2,-1.1,0,H,-.16,0,uv);slab(wall,a,b,0,2.83,-.16,0,uv);slab(wall,a,b,c,WELL.top,-.16,0,uv)
 }})
 side(2.7,2.45)
 box(wall,0,3.94,-.08,2.2,.92,.16)
 for(let [y,h,d] of [[4.18,.13,.11],[4.27,.055,.19],[4.36,.13,.27]])box(trim,0,y,d/2,2.2,h,d)
})
const glass=new T.ShaderMaterial({uniforms:{tex:{value:wall.map},rest:{value:new T.Matrix4()}},vertexShader:`
uniform mat4 rest;varying vec2 v;varying float face; void main(){face=normal.z;v=(rest*vec4(position,1.)).xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`varying vec2 v;varying float face;uniform sampler2D tex;
void main(){float dirt=texture2D(tex,v*.54).r;
 dirt*=.78+1.85*texture2D(tex,v*vec2(2.7,.52)).r;
float b=length((v-vec2(-.24,1.75))*vec2(1.,.81));
gl_FragColor=vec4(vec3(.26,1.,.69)*(.085+(face>0.?6.:1.05)*exp(-b*3.7))*(.12+4.*dirt),1.);}`})
function casing(w,h){
 for(let k of [-1,1]){
 box(oak,k*(w/2+.09),h/2,.08,.18,h,.26)
 for(let j of [.02,.15])box(trim,k*(w/2+j),h/2,.233,.033,h,.046)
 box(trim,k*(w/2+.09),.18,.125,.25,.36,.32)
 box(trim,k*(w/2+.09),h-.09,.13,.25,.23,.33)
 }
 for(let [dy,b,d] of [[.07,.15,.24],[.17,.05,.34],[.225,.07,.4]])box(trim,0,h+dy,d/2,w+.55+dy,b,d)
}
// İki menteşe, tek doğrama. Cam ve ahşap kayıtlar ortak, yalnız çıta ve
// pirinç aksam iki yüze işleniyor. Ölçüler kanadın orta düzlemine göre.
// Kanatlar 2010 salonunun 2,65 m'lik tavanında biter; üstünde aynı doğramadan sabit bir
// vasistas var. Kapı açıkken asma tavanın üstü hiçbir açıdan görünmez.
const leaves=[new Map(),new Map()],hingeZ=-4.88,hingeX=1.085
place(0,-5,0,()=>{
 casing(2.2,3.45)
 // Duvar kesitini tek parça meşe ile dön.
 for(const s of [-1,1]){
  box(oak,s*1.127,1.714,-.108,.076,3.428,.347)
  box(trim,s*1.133,1.704,-.284,.125,3.408,.043)
  box(trim,s*1.092,1.698,.053,.082,3.396,.042)
 }
 box(oak,0,3.433,-.087,2.18,.087,.32)
 box(trim,0,.016,.002,2.173,.032,.54)
 box(oak,0,.036,.058,2.17,.035,.031)
})
const leafSeed=seed
for(const s of [-1,1])into(leaves[s>0?1:0],()=>{
 place(s*.543,hingeZ,0,()=>{
  const w=1.079,h=2.606,low=.036,stile=.144,inner=w-2*stile
  for(const side of [-1,1])box(oak,side*(w-stile)/2,low+h/2,0,stile,h,.078)
  const rails=[[low,.174],[.84,.981],[1.532,1.588],[2.126,2.182],[2.571,low+h]]
  for(const [a,b] of rails)box(oak,0,(a+b)/2,0,inner+.012,b-a,.069)
  box(oak,0,.507,0,inner+.014,.683,.037)
  // Yatay kayıtların arasına ayrı dikmeler ve cam bölmeler oturur.
  const pane=(inner-.046)/2
  for(let j=1;j<rails.length-1;j++){
   const a=rails[j][1],b=rails[j+1][0],y=(a+b)/2
   box(oak,0,y,0,.046,b-a+.012,.059)
   for(const side of [-1,1]){
    const x=side*(pane+.046)/2
    box(glass,x,y,0,pane+.012,b-a+.012,.009)
    for(const face of [-1,1]){
     for(const k of [-1,1]){
      box(trim,x+k*(pane-.015)/2,y,face*.016,.015,b-a+.008,.022)
      box(trim,x,y+k*(b-a-.015)/2,face*.016,pane-.022,.015,.017)
     }
    }
   }
  }
  for(const face of [-1,1])place(s*.543,hingeZ,face<0?pi:0,()=>{
   // Basamaklı göbek, derz payı ve profilli çıtalar.
   for(const [width,height,edge,z,depth,m] of [[inner,.666,.047,.033,.026,trim],[inner-.094,.572,.013,.029,.019,oak],[inner-.157,.509,.018,.025,.012,trim]]){
    for(const k of [-1,1]){
     box(m,k*(width-edge)/2,.507,z,edge,height,depth)
     box(m,0,.507+k*(height-edge)/2,z,width-2*edge,edge,depth)
    }
   }
   box(oak,0,.507,.021,inner-.18,.486,.008)
   for(const k of [-1,1])box(trim,k*.405,low+h/2,.041,.013,h-.04,.008)
   knob(-s*face*.466,1.219,.039)
  })
  if(s===1)box(trim,-.539,low+h/2,.044,.036,h-.012,.012)
  for(const y of [.29,1.34,2.4]){
   lathe(brass,s*.54,y,0,[[0,-.091],[.013,-.091],[.019,-.082],[.015,-.063],[.015,.063],[.019,.082],[.013,.091],[0,.091]])
   for(const dy of [-.038,.038])lathe(black,s*.54,y+dy,0,[[.016,-.002],[.016,.002]])
  }
 })
})
place(0,hingeZ,0,()=>{
 // Vasistas: orta kayıt, dört göz, iki yüzde çıta; arkası dolu.
 const a=2.655,b=3.392,bar=.098
 box(oak,0,a+bar/2,-.012,2.172,bar,.12);box(trim,0,a+.012,.055,2.172,.02,.02);box(trim,0,a+bar-.012,.052,2.172,.02,.018)
 for(const x of [-1.03,1.03])box(oak,x,(a+bar+b)/2,0,.112,b-a-bar,.078)
 box(oak,0,b-.05,0,1.95,.104,.069)
 const y0=a+bar,y1=b-.1
 for(const [x,w] of [[-.5105,.046],[0,.29],[.5105,.046]])box(oak,x,(y0+y1)/2,0,w,y1-y0+.01,.066)
 for(const [l,r] of [[-.974,-.5335],[-.4875,-.145],[.145,.4875],[.5335,.974]]){
  const x=(l+r)/2,w=r-l,y=(y0+y1)/2
  box(glass,x,y,0,w+.012,y1-y0+.012,.009)
  for(const f of [-1,1])for(const k of [-1,1]){box(trim,x+k*(w-.015)/2,y,f*.016,.015,y1-y0+.004,.022);box(trim,x,y+k*(y1-y0-.015)/2,f*.016,w-.022,.015,.017)}
 }
 box(black,0,(a+b)/2,-.12,2.2,b-a+.06,.02)
})
place(0,-5,0,()=>{
 // Kayıtla salonun tavanı arasını kapatan alınlık
 box(oak,0,2.688,-.12,2.29,.066,.32);box(trim,0,2.662,-.27,2.29,.024,.03)
})
seed=leafSeed;for(let i=0;i<231;i++)rand()
function scars(k,j,h){
 const cv=document.createElement('canvas'),H=Math.round(300*h/.55);cv.width=300;cv.height=H
 const c=cv.getContext('2d');let n=(k+2)*71+j*13
 const r=()=>(n=Math.imul(n,48271)>>>0)/4294967296
 c.lineCap='round'
 for(let i=0;i<4+3*j;i++){
  let x=r()<.5?-8:308,y=r()*H,a=(x<0?0:pi)+(r()-.5)*1.4
  const w=5+r()*13,pts=[[x,y]]
  for(let q=0;q<16;q++){a+=(r()-.5)*.35;x+=Math.cos(a)*24;y+=Math.sin(a)*24;pts.push([x,y])}
  const line=(dx,dy,wide,col)=>{c.strokeStyle=col;c.lineWidth=wide;c.beginPath();pts.forEach(([u,v],q)=>q?c.lineTo(u+dx,v+dy):c.moveTo(u+dx,v+dy));c.stroke()}
  line(0,0,w*1.7,'#0b060314');line(0,0,w,'#0c070438');line(w*.42,w*.42,1.3,'#b08a5a30');line(-w*.4,-w*.4,1.6,'#05020155')
  for(const [u,v] of pts)for(let q=0;q<5;q++){const b=r()*6.3,l=4+r()*12;c.strokeStyle='#0a050366';c.lineWidth=.8+r();c.beginPath();c.moveTo(u,v);c.lineTo(u+Math.cos(b)*l,v+Math.sin(b)*l);c.stroke()}
 }
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const m=new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.95});noShadow.add(m);return m
}
const outside={far:{value:null}}
{
 // Eşiğin ötesi: taş basamak, karanlık yan duvarlar, arkada revirin penceresinden görünen bahçe.
 const m=nightVista({far:outside.far,twigs:null,base:[0,5.2],south:true});m.userData.mains=false;m.userData.cell='A';outside.night=m;noShadow.add(m)
 add(new T.PlaneGeometry(4.6,4.2),m,0,1.5,6.35,0,pi)
 const dark=new T.MeshBasicMaterial({color:0x020303});dark.userData.mains=false;dark.userData.cell='A';noShadow.add(dark)
 for(const s of [-1,1])add(new T.PlaneGeometry(1.4,4.2),dark,s*1.02,1.5,5.75,0,-s*pi/2)
 add(new T.PlaneGeometry(2.3,1.4),dark,0,3.06,5.75,pi/2)
 slab(ceil,-1.1,1.1,-.14,-.02,5.0,6.4,(x,y,z)=>[x*.6,z*.6]);slab(ceil,-1.1,1.1,-.3,-.16,5.9,6.9,(x,y,z)=>[x*.6+.4,z*.6])
}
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
 add(new T.BoxGeometry(.13,.13,.09),oak,0,1.6,.121);steady(()=>letterbox(0,1.6,.166));rand();rand()
 // Sarmaşığın göbeklerde bıraktığı izler: ezik kabuk yolları ve kökçük tırnakları.
 for(const k of [-1,1])for(const [y,h,j] of [[.54,.6,0],[1.86,1.46,1]])add(new T.PlaneGeometry(.55,h),scars(k,j,h),k*.375,y,.1262)
 })
})
// Merdiven ve üst sahanlık landing.js içinde kurulur. Eski modelin 85 kaydırması
// burada harcanır ki geri kalan ahşabın dokusu yerinden oynamasın.
const stairSeed=seed;for(let i=0;i<85;i++)rand()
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
let princess,leblanc
place(-3.8,0,pi/2,()=>{
 leblanc=plate(-2.46,1.9,.77,.98,436703,0)
 plate(-1.48,2.06,.82,1.06,435975,1)
 plate(1.11,3.28,1.09,.89,441933,2)
})
place(3.8,0,-pi/2,()=>{
 princess=plate(-1.05,2.12,1.18,1.53,459106,3)
 plate(2.94,2.12,.72,.95,437148,4)
 for(let k of [-1,1]){
 let x=-1+k*.85
 for(let z of [.18,.64])lathe(oak,x,0,z,[[.065,0],[.055,.07],[.031,.18],[.041,.38],[.074,.49],[.043,.54],[.072,.6],[.072,.82]])
 into(drawers[k>0?1:0],()=>{
 panel(oak,-1+k*.49,.735,.718,.95,.254,.028)
 fittings.bail(-1+k*.49,.722,.742)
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
const {vine,ivyMap,bark,leaf:ivy}=growIvy({rand,add,surface})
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
 // Kapının önündeki dallar artık exit-vines.js'te kımıldıyor; buradakiler yalnız rastgele diziyi harcar.
 into(new Map(),()=>{for(let i=0;i<13;i++)vine(-1.53+rand(),.08,.29,rand()*2,rand()*1.06,.09,.012+rand()*.026)})
 for(let i=0;i<13;i++)vine(1.8+rand()*2,4.4,.2,-rand()*1.3,-rand()*3.75,.05,.017)
})
for(let j=0;j<13;j++)vine(3.4,.014,-4.78,-rand()*3.22,.01,rand()*3.44,.013+rand()*.028,0,true)
for(let j=0;j<680;j++){
 let x=rand()*7-3.5,z=rand()*9.8-4.9,s=rand()**3*.062+.007
 if(Math.abs(x)<1.7&&rand()>.28)continue
 // Kırık sıva ve ahşap kıymığı: kenarı düzensiz, alt yüzü yere oturan yassı parça.
 const n=5+j%3,wood=j%4<2,g=new T.CylinderGeometry(.82,1,1,n,1),a=g.attributes.position,t=.004+s*.13
 for(let i=0;i<a.count;i++){
  const u=a.getX(i),v=a.getZ(i),r=.78+.34*Math.sin(Math.round(Math.atan2(v,u)/(2*pi)*n)*2.3+j)
  a.setXYZ(i,u*s*r,(a.getY(i)+.5)*t*(1+.3*u),v*s*r*(wood?.27:.72))
 }
 g.computeVertexNormals();if(x>-3.74||z>1.6)add(g,[trim,root,ceil,black][j%4],x,.001,z,0,rand()*pi)
}
for(let j=0;j<9;j++){
 const x=2+rand()*.79,z=-1.6+rand()*1.53,g=new T.PlaneGeometry(.19,.27,6,8),a=g.attributes.position,uv=g.attributes.uv
 // Nemden bir köşesi kalkmış bakım fişleri
 for(let i=0;i<a.count;i++){
  const u=a.getX(i)/.19,v=a.getY(i)/.27,k=Math.max(0,(j%2?u:-u)+(j%3?v:-v)-.42)
  a.setZ(i,.0015+.055*k*k+.0012*Math.sin(u*5+j)*Math.sin(v*7))
  uv.setXY(i,(uv.getX(i)+j%3)/3,uv.getY(i))
 }
 g.computeVertexNormals();rand();add(g.rotateX(-pi/2),slips(),x,.002+j*.0016,z,0,rand()*2)
}
// Stacked travel cases by the entrance
place(-3.29,3.48,pi/2+.12,luggage)
let upper
{
 const keep=seed;seed=stairSeed
 steady(()=>{upper=stairway({scene,add,box,ball,into,part,place,surfaces:{oak,trim,floor},brass:fittings.brassWorn,black,fittings})})
 // Boşluğun tavandaki kasası ve çevresini dönen kirişi
 const {x:wx,z:wz,top}=WELL,cx=(wx-3.8)/2,uv=(x,y,z)=>[(x+z)/2.9,y/2.9]
 slab(wall,-3.8,wx+.2,4.37,top,wz,wz+.16,uv);slab(wall,wx,wx+.16,4.37,top,-5,wz,uv)
 for(const [y,h,w] of [[4.255,.23,.2],[4.155,.03,.23],[4.36,.04,.25]]){
  box(trim,cx+.1,y,wz+.1,wx+3.8+.2+(w-.2)/2,h,w);box(trim,wx+.1,y,(wz-5)/2,w,h,wz+5)
 }
 for(const [h,d] of [[.09,.035],[.035,.075]]){
  const y=top-(d>.05?.018:.07)
  box(trim,-3.8+d/2,y,(wz-5)/2,d,h,5+wz);box(trim,wx-d/2,y,(wz-5)/2,d,h,5+wz)
  box(trim,cx,y,-5+d/2,wx+3.8,h,d);box(trim,cx,y,wz-d/2,wx+3.8,h,d)
 }
 seed=keep
}
seed=1276714273
// Loose strands across upper corners
const silk=new T.MeshBasicMaterial({color:0xaba796,transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide})
// Ağ köşeden yayılır; uç ipi a ile b arasında gerilir, hiçbir tel boşlukta bitmez.
function web(p,a,b){
 const strands=[],P=new V(...p),A=new V(...a),B=new V(...b),end=new V(),q=new V()
 for(let j=0;j<=12;j++){
 const t=j/12
 end.lerpVectors(A,B,t).lerp(P,.24*Math.sin(t*pi)+(j%12?.05*rand():0))
 let points=[]
 for(let i=0;i<=9;i++){
 let f=i/9
 q.lerpVectors(P,end,f);q.y-=Math.sin(f*pi)*.035*(j%12?1:0)
 points.push(q.toArray())
 }
 tube(silk,points,.0021)
 strands.push(points)
 }
 tube(silk,strands.map(s=>s[9]),.0023,40)
 for(let j=0;j<12;j++)for(let i=2;i<9;i++){
 if(rand()<.29)continue
 let a=strands[j][i],b=strands[j+1][i]
 tube(silk,[a,[(a[0]+b[0])/2,(a[1]+b[1])/2-.028,(a[2]+b[2])/2],b],.0019,5)
 }
}
web([-3.545,4.165,.43],[-2.6,4.396,.62],[-3.797,3.2,.52]);web([3.545,4.165,-2.51],[2.62,4.396,-2.68],[3.797,3.25,-2.42])
web([-1.5,4.15,-4.71],[-1.5,4.15,-3.9],[-.72,3.75,-4.63]);web([-3.71,5.48,-4.91],[-3.02,5.44,-4.93],[-3.77,5.1,-4.2])
const motes=new T.BufferGeometry(),positions=[]
for(let i=0;i<325;i++)positions.push(rand()*5-2.5,rand()*4.2,rand()*7-4.6)
motes.setAttribute('position',new T.Float32BufferAttribute(positions,3))
const dust=new T.Points(motes,new T.PointsMaterial({size:.006,color:0xabc9a8,transparent:true,opacity:.081,depthWrite:false,blending:T.AdditiveBlending}))
scene.add(dust)
dust.onBeforeRender=()=>{const a=performance.now()*.00013;dust.position.set(.19*Math.sin(a),.1*Math.cos(a*2),.12*Math.cos(a))}

for(const [m,gs] of batches(groups)){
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
  const material=pin(m,g.matrixWorld.clone())
  if(leaves.includes(map)&&(m===oak||m===trim)){
   material.color.multiplyScalar(.48)
   material.roughnessMap=null
   material.roughness=.96
   material.normalScale.set(.37,.37)
   const apply=material.onBeforeCompile
   material.onBeforeCompile=shader=>{
    apply(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight/=1.+2.4*max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
     #include <opaque_fragment>`)
   }
   material.customProgramCacheKey=()=>'door-oak'
  }
  const mesh=new T.Mesh(geo,material)
  mesh.castShadow=m!==glass&&!noShadow.has(m);mesh.receiveShadow=true;g.add(mesh)
 }
 scene.add(g);return g
}
const door=[part(leaves[0],new V(-hingeX,0,hingeZ)),part(leaves[1],new V(hingeX,0,hingeZ))]
door[0].userData.portal=door[1].userData.portal={id:'A-B1',closed:()=>Math.abs(door[0].rotation.y)+Math.abs(door[1].rotation.y)<.004}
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
return {door,drawer,journal:journalPart,photo,front:frontDoor,outside,upper,portrait:portrait(princess,leblanc),surfaces:{wall,ceil,floor,oak,trim,leather,bark,ivy,outside}}
}
