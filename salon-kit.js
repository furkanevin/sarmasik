import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './batches.js'
import {furnishings} from './furnishings.js'
import {growIvy} from './ivy.js'

const pi=Math.PI,V=T.Vector3

function texture(w,h,draw){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 draw?.(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}

// Her bölge kendi mip zincirini kullanır. Uzakta komşu renkler karışmaz.
export function atlas(file,w,h,finish,cols=2){
 const maps=Array.from({length:cols*cols},()=>texture(w,h))
 new T.ImageLoader().load(window.embedded?.[file]||'/'+file,image=>{
  const a=image.width/cols,b=image.height/cols
  maps.forEach((map,i)=>{
   const c=map.image.getContext('2d')
   c.drawImage(image,(i%cols)*a+2,Math.floor(i/cols)*b+2,a-4,b-4,0,0,w,h)
   finish?.(c,i,w,h)
   map.needsUpdate=true
  })
 })
 return maps
}

export function salonKit(scene,surfaces,origin,obstacles){
 const groups=new Map(),noShadow=new Set(),tiles=new Map(),shelves=[]
 let seed=1957
 const rnd=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 // Bir odaya eklenen kutu, sonraki odaların sarmaşık ve doku dizisini kaydırmasın.
 const reseed=n=>{seed=n}
 let ready,original
 const portrait=new Promise(resolve=>{original=resolve})
 const stationery=new Promise(resolve=>{ready=resolve})
 const [,plateMap,flowerMap,laceMap]=atlas('salon-1950-detay.jpg',624,624,(c,i,w,h)=>{
  if(i===0)ready(c.canvas)
  if(i===3){
   const img=c.getImageData(0,0,w,h),a=img.data
   for(let j=0;j<a.length;j+=4)a[j+3]=Math.min(255,Math.max(0,(a[j]-19)*2.2))
   c.putImageData(img,0,0)
  }
 })
 const [rugMap,paperMap,clothMap,velvetMap]=atlas('salon-1950-dokular.jpg',624,624)
 const [tree,family,city,night]=atlas('salon-1950-resimler.jpg',720,540,(c,i,w,h)=>{
  if(i===1){
   const copy=texture(w,h,ctx=>ctx.drawImage(c.canvas,0,0))
   original(copy.image)
   // B4'te eksik olan dördüncü kişi. Kesik camın altındaki mukavvayı açığa çıkarır.
   c.fillStyle='#d4bf97'
   c.fill(new Path2D('M393 540 L389 443 395 331 384 219 414 178 409 135 428 99 474 93 499 126 496 180 518 220 510 335 516 475 510 540Z'))
   for(let j=0;j<420;j++){
    c.fillStyle='#573d2615';c.fillRect(404+(j*17)%95,204+(j*29)%335,2,3)
   }
   c.strokeStyle='#d5c29e';c.lineWidth=22;c.strokeRect(0,0,w,h)
  }
 })
 const mat=(color,roughness=.8,extra={})=>new T.MeshStandardMaterial({color,roughness,...extra})
 const toned=(material,color,tile)=>{
  const m=material.clone();m.color.set(color);tiles.set(m,tile);return m
 }
 const {wall,ceil,leather}=surfaces
 const oak=toned(surfaces.oak,0xb68863,1.34),trim=toned(surfaces.trim,0x997552,1.6)
 const plaster=toned(ceil,0xc4b998,3.5),floor=toned(surfaces.floor,0xb09778,3.65)
 const cream=toned(surfaces.oak,0xf4efd8,1.4)
 // Eski yağlı boyanın altında kapı ve panellerin damarları hâlâ belli.
 cream.map=ceil.map;cream.normalScale.setScalar(.22)
 cream.emissive.set(0x221d16);cream.emissiveIntensity=.67
 const paper=mat(0xebdfb3,1,{map:paperMap,normalMap:wall.normalMap,normalScale:new T.Vector2(.34,.34)})
 const textile=map=>mat(0xfffbed,.95,{map,bumpMap:map,bumpScale:.006,side:T.DoubleSide})
 const cloth=textile(clothMap),velvet=textile(velvetMap),rug=textile(rugMap)
 tiles.set(paper,1.44);tiles.set(cloth,.85)
 const brass=mat(0xd69e52,.37,{metalness:.44}),iron=mat(0x261c12,.58,{metalness:.38})
 const china=mat(0xeadbc4,.26),blue=mat(0x23414c,.28),ebony=mat(0x24190f,.55)
 const aged=mat(0x996237,.58,{metalness:.33})
 // Dünya konumuna bağlı rutubet. Duvar ve sütunlarda birleşim çizgisini kesmez.
 for(const m of [paper,cream,plaster,oak,trim,floor]){
  m.onBeforeCompile=sh=>{
   sh.uniforms.damp={value:ceil.map}
   sh.uniforms.origin={value:origin}
   sh.vertexShader='varying vec3 localP;uniform vec3 origin;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localP=position-origin;')
   sh.fragmentShader='varying vec3 localP;uniform sampler2D damp;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 st=vec2(localP.x+localP.z,localP.y+.38*localP.x);
    float mold=texture2D(damp,st*.33).g;
    float edges=max(abs(localP.x),abs(localP.z));
    float corner=smoothstep(2.8,3.61,min(abs(localP.x),abs(localP.z)));
    float stain=1.-smoothstep(.05,.44,localP.y+mold*.38);
    float dark=smoothstep(2.2,2.78,localP.y+mold*.3);
    diffuseColor.rgb*=mix(.62,1.,smoothstep(.01,.32,mold))*(1.-.53*corner);
    diffuseColor.rgb*=1.-.57*dark-.38*stain;
    diffuseColor.rgb*=1.-.44*smoothstep(3.27,3.63,edges)*stain;
   `)
  }
 }
 let basis=new T.Matrix4().makeTranslation(...origin.toArray())
 function books(x,y,z,width){
  shelves.push({matrix:basis.clone().multiply(new T.Matrix4().makeTranslation(x,y,z)),width})
  contact(x+width/2,z-.071,width*1.41,.39,y+.001)
 }
 function place(x,z,angle,build,y=0,scale=1){
  const prev=basis
  basis=basis.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x,y,z).scale(new V(scale,scale,scale)))
  build();basis=prev
 }
 function add(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);g.applyMatrix4(basis)
  if(!groups.has(m))groups.set(m,[])
  groups.get(m).push(g)
 }
 function box(m,x,y,z,w,h,d,rz=0,ry=0,rx=0){
  const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv,s=tiles.get(m)
  if(s){
   const offset=m===paper?0:rnd()
   for(let i=0;i<24;i++){
    let u=uv.getX(i)*(i<8?d:w)/s,v=uv.getY(i)*(i>=8&&i<16?d:h)/s
    if(m===oak&&w>h)[u,v]=[v,u]
    uv.setXY(i,u+offset,v+offset)
   }
  }
  add(g,m,x,y,z,rx,ry,rz)
 }
 function round(m,x,y,z,w,h,d,r,rx=0,ry=0,rz=0){
  add(new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z,rx,ry,rz)
 }
 const ball=(m,x,y,z,w,h=w,d=w)=>add(new T.SphereGeometry(1,16,10).scale(w,h,d),m,x,y,z)
 const tube=(m,pts,r,n=12)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V(...p))),n,r,7),m)
 const lathe=(m,x,y,z,pts,rx=0,n=28)=>add(new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n),m,x,y,z,rx)
 const torus=(m,x,y,z,r,s,rx=pi/2)=>add(new T.TorusGeometry(r,s,6,40),m,x,y,z,rx)
 function point(col,power,x,y,z,d){
  const l=new T.PointLight(col,power,d,2)
  l.position.copy(new V(x,y,z).applyMatrix4(basis));scene.add(l)
  return l
 }
 function block(x,z,w,d){
  const a=new V(x-w/2,0,z-d/2).applyMatrix4(basis),b=new V(x+w/2,0,z+d/2).applyMatrix4(basis)
  obstacles.push([Math.min(a.x,b.x),Math.max(a.x,b.x),Math.min(a.z,b.z),Math.max(a.z,b.z)])
 }
 // Bavullar lambanın ve pencerenin uzağında. Deri, dokusundan gelen sıcak bir payla okunur.
 const hide=leather.clone()
 hide.emissive.setHex(0x9a5d38);hide.emissiveMap=hide.map;hide.emissiveIntensity=.31
 const accessories=furnishings({add,box,tube,ball,oak,trim,leather:hide,wall,ceil,point,load:new T.TextureLoader()})
 const {vine}=growIvy({rand:rnd,add,surface:()=>surfaces.bark})
 const patina={envMap:accessories.envMap,normalMap:ceil.normalMap,roughnessMap:wall.roughnessMap}
 for(const m of [brass,aged,iron,ebony,china,blue]){
  Object.assign(m,patina)
  m.normalScale.setScalar((m===china||m===blue)?.055:.13)
  m.envMapIntensity=m===brass?.7:.32
 }
 const soft=new T.MeshBasicMaterial({map:texture(128,128,c=>{
  const a=c.createRadialGradient(64,64,0,64,64,64)
  a.addColorStop(0,'#080403dc');a.addColorStop(.53,'#080403a0');a.addColorStop(1,'#08040300')
  c.fillStyle=a;c.fillRect(0,0,128,128)
 }),transparent:true,depthWrite:false})
 const contact=(x,z,w,d,y=.004)=>add(new T.PlaneGeometry(w,d),soft,x,y,z,-pi/2)
 function finish(){
  const batch=[]
  for(const [m,gs] of groups){
   const obj=new T.Mesh(mergeGeometries(gs),m)
   obj.name='B4 / '+(m.name||m.type)
   obj.castShadow=!m.transparent&&!m.isMeshBasicMaterial&&!noShadow.has(m)&&!accessories.noShadow.has(m)
   obj.receiveShadow=true
   scene.add(obj);batch.push(obj)
  }
  groups.clear()
  return batch
 }
 return {add,box,round,ball,tube,lathe,torus,point,block,place,mat,texture,rnd,reseed,contact,vine,accessories,noShadow,finish,
  portrait,origin,tiles,
  stationery,plateMap,flowerMap,laceMap,patina,books,shelves,
  oak,trim,plaster,floor,cream,paper,cloth,velvet,rug,brass,iron,china,blue,ebony,aged,tree,family,city,night}
}
