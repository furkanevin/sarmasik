import * as T from 'three'
import {enamelShade} from './shades.js'
import {atlas} from './salon-kit.js'
import {toolList,ginkgo,eucalyptus,section} from './levha.js'

const pi=Math.PI
export function serviceKit(salon,surfaces){
 const k=salon.kit
 const {mat,box,place,round,add,ball,lathe,torus,tube,contact,texture}=k
 const maps=atlas('servis-dokular.jpg',416,416,null,3)
 // 0 sarmaşık, 1 kalp, 2 pompa, 3 limonluk; 4 alet çizelgesi, 5 mabet ağacı, 6 okaliptüs, 7 limonluk kesiti
 const prints=[...atlas('servis-baski.jpg',612,612),texture(1000,806,toolList),texture(768,1002,ginkgo),texture(768,906,eucalyptus),texture(1060,890,section)]
 function surface(i,color=0xffffff,rough=.85,size=1){
  const map=maps[i]
  const m=mat(color,rough,{map,bumpMap:map,bumpScale:.006})
  k.tiles.set(m,size)
  return m
 }
 const paint=surface(0,0xb8c4c1,.92,2.34),brick=surface(2,0xb48966,.93,1.59)
 const enamel=surface(5,0xb6baad,.48,1.36),copper=surface(8,0xc6ad8d,.49,.86)
 const steel=(c,r=.47,metalness=.43)=>mat(c,r,{...k.patina,metalness,envMapIntensity:.31,normalScale:new T.Vector2(.145,.145)})
 const iron=steel(0x363431),nickel=steel(0xb0b6ad),red=steel(0x923622,.45,.21)
 const gold=steel(0xd1a159,.4),ivory=steel(0xd4ceae,.44,.17),dark=steel(0x171b19)
 const wood=surfaces.oak.clone(),trim=surfaces.trim.clone()
 wood.color.setHex(0xd8a16b);trim.color.setHex(0x98664b)
 k.tiles.set(wood,1.28);k.tiles.set(trim,1.64)
 const grout=surface(1,0xc8dbd3,.4,1.32)
 const light=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)})
 const warm=light(1.9,1.17,.47),cold=light(.91,1.24,1.16)
 const bottle=mat(0xdcd1b9,.81,{map:texture(512,128,c=>{
  c.fillStyle='#ceb687';c.fillRect(0,0,512,128)
  c.fillStyle='#493126';c.font='bold 20px Georgia';c.textAlign='center'
  for(const x of [0,256,512]){
   c.fillText('ECZANE',x,45);c.fillRect(x-68,54,136,2)
   c.font='italic 17px Georgia';c.fillText('İstanbul',x,78)
   c.fillRect(x-48,87,96,2);c.fillRect(x-32,96,64,2)
  }
 })})
 const floors={C:surface(3,0x9e9a84,.88,2.94),D:surface(4,0xbfcec5,.51,1.62),F:surface(3,0x747775,.42,2.29),E:surface(6,0xb1ac93,.49,1.54)}
 const walls={C:paint,D:surface(0,0x96b3a6,.86,2.34),F:brick,E:surface(2,0x90795e,.84,1.59)}
 // Dünya koordinatlarında derzleri eşleştir, tavan ve duvar diplerinde ışığı yumuşat.
 const scales=new Map()
 for(const [id,m] of [...Object.entries(walls),...Object.entries(floors),['D',grout]]){
  const size=k.tiles.get(m)
  scales.set(m,size)
  const center={C:[7.4,-8.86],D:[7.03,-1.03],E:[0,-16.26],F:[7.4,-16.26]}[id]
  m.customProgramCacheKey=()=> 'servis'
  m.onBeforeCompile=sh=>{
   sh.uniforms.extent={value:new T.Vector4(...center,...(id==='D'?[2.97,4.03]:[3.6,3.6]))}
   sh.vertexShader='varying vec3 roomP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroomP=position;')
   sh.fragmentShader='varying vec3 roomP;uniform vec4 extent;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 dist=extent.zw-abs(roomP.xz-extent.xy);
    float nearWall=min(dist.x,dist.y);
    float seam=min(max(dist.x,dist.y),max(nearWall,roomP.y));
    outgoingLight*=.45+.55*smoothstep(-.1,.67,seam);
    #include <opaque_fragment>`)
  }
 }
 const start=fn=>place(-k.origin.x,-k.origin.z,0,fn)
 function flush(name,parent){
  for(const obj of k.finish()){
   obj.name=name+' / '+obj.material.type
   if(parent)parent.add(obj)
  }
 }
 const cyl=(m,x,y,z,r,h,rx=0,rz=0,r2=r)=>add(new T.CylinderGeometry(r,r2,h,36),m,x,y,z,rx,0,rz)
 const panel=(map,x,y,z,w,h,strength=.15)=>{
  const paper=mat(0xf8ecd5,.8,{map,emissive:0xffebbc,emissiveMap:map,emissiveIntensity:strength})
  add(new T.PlaneGeometry(w,h),paper,x,y,z)
 }
 function sign(text,x,y,z,w,h,ink='#efddb8',base='#27322c'){
  panel(texture(512,128,(c,a,b)=>{
   c.fillStyle=base;c.fillRect(0,0,a,b);c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(7,7,a-14,b-14)
   c.font='bold 66px Georgia';c.fillStyle=ink;c.textAlign='center';c.fillText(text,256,87,447)
   for(let i=0;i<640;i++){c.fillStyle=i%2?'#1b130e45':'#e3d2b645';c.fillRect(i*67%512,(i*91)%127,i%5,2)}
  }),x,y,z,w,h,.23)
 }
 function poster(i,x,y,w,h){
  box(trim,x,y,.038,w+.095,h+.091,.075)
  panel(prints[i],x,y,.078,w,h)
  for(const s of [-1,1]){
   box(wood,x+s*(w/2+.024),y,.081,.055,h+.109,.042)
   box(wood,x,y+s*(h/2+.024),.081,w+.054,.053,.046)
   box(gold,x+s*(w/2+.003),y,.106,.006,h,.012)
   box(gold,x,y+s*(h/2+.003),.106,w,.006,.012)
  }
 }
 function shade(x,y,z,r,finish=enamel,cable=3){
  enamelShade(k,{iron,gold,warm,cyl},x,y,z,r,finish,cable)
 }
 function flue(x,z,len,y=2.89){
  box(nickel,x,y,z,len,.071,.315)
  for(const s of [-1,1]){
   cyl(cold,x,y-.08,z+s*.071,.027,len-.09,0,pi/2)
   box(iron,x+s*(len/2-.038),y-.068,z,.063,.088,.302)
  }
  for(let n=-7;n<=7;n++)box(iron,x+n*len/16,y-.123,z,.009,.01,.28)
 }
 function jar(x,y,z,scale=1,m=trim,label=bottle){
  place(x,z,0,()=>{
   lathe(m,0,0,0,[[.041,0],[.052,.006],[.052,.13],[.049,.139],[.025,.156],[.023,.185]])
   cyl(dark,0,.182,0,.026,.026)
   contact(0,0,.189,.197,.002)
   add(new T.CylinderGeometry(.0525,.0525,.076,32,1,true),label,0,.075,0)
   for(const y of [.044,.106])torus(red,0,y,0,.052,.0017)
   for(let n=0;n<14;n++)place(0,0,n*pi/7,()=>box(iron,0,.184,.026,.004,.021,.002))
  },y,scale)
 }
 function pipe(m,x,y,z,len,r,axis='y'){
  const a=axis==='z'?pi/2:0,b=axis==='x'?pi/2:0
  cyl(m,x,y,z,r,len,a,b)
  for(const s of [-1,1]){
   const p=s*(len/2-.057)
   // Geçme manşon: aynı döküm, iki ucunda yuvarlak dudak
   cyl(iron,x+(b?p:0),y+(a||b?0:p),z+(a?p:0),r*1.2,.062,a,b)
   for(const t of [-1,1]){
    const q=p+t*.028
    add(new T.TorusGeometry(r*1.18,.0062,8,32),iron,x+(b?q:0),y+(a||b?0:q),z+(a?q:0),a||b?0:pi/2,b?pi/2:0)
   }
  }
 }
 function feet(x,z,w,d,h,m=wood){
  contact(x,z,w*1.45,d*1.7)
  for(const s of [-1,1])for(const v of [-1,1]){
   const a=x+s*(w/2-.08),b=z+v*(d/2-.08)
   box(m,a,h/2,b,.085,h,.085)
   box(iron,a,.044,b,.093,.076,.094)
  }
 }
 const trunk=surfaces.bark.clone();trunk.color.setHex(0xaf8862)
 return {...k,surfaces,trunk,mat,paint,brick,enamel,copper,iron,nickel,gold,red,ivory,dark,wood,trim,grout,
  warm,cold,floors,walls,scales,start,flush,cyl,panel,sign,poster,shade,flue,jar,pipe,feet,steel,surface,prints}
}
