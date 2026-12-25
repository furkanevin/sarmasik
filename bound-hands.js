import * as T from 'three'
import {bone,smin,wave,crease,JOINT,polygonise,clothRadius,weave,sleeve} from './hand-torch.js'
import {LEATHER,GRAIN,twill} from './held-torch.js'
import {mergeGeometries} from './batches.js'

const {sin,cos,abs,min,max,exp,PI}=Math,V=T.Vector3
const step=(a,b,t)=>T.MathUtils.smoothstep(t,a,b),bell=x=>exp(-x*x)
const color=(g,f)=>{
 const a=g.attributes.ao,c=[]
 for(let i=0;i<a.count;i++){const v=a.getX(i);c.push(...(f?f(i,v):[v,v,v]))}
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g
}

// Bilek başlangıç, +z dirseğe, +x başparmağa, y=0 kolçağın üstü.
// Sağ el kırık ucun biraz ilerisine uzanır. Solda serçe daha gevşek.
// Bir kez yontulur; yakalanış sahnesi (yakala.js) aynı kalıbı kullanır.
const kalip={}
export const glove=right=>kalip['el'+right]??=yont(right)
export const jacket=right=>kalip['kol'+right]??=bic(right)
function yont(right){
 const joints=right?[
  [[34,20,-90],[44,15,-129],[44,-9,-147],[41,-29,-145],11],
  [[12,23,-96],[18,19,-139],[17,-11,-157],[15,-33,-153],11.3],
  [[-10,21,-93],[-7,16,-135],[-7,-13,-150],[-7,-33,-143],10.6],
  [[-31,17,-85],[-31,11,-120],[-30,-13,-134],[-29,-29,-128],9.4],
  [[16,19,-15],[44,15,-45],[64,8,-78],[59,-11,-104],13]
 ]:[
  [[28,22,-93],[31,18,-133],[26,-13,-145],[23,-30,-136],11],
  [[6,23,-95],[5,17,-137],[2,-15,-148],[1,-34,-136],11.3],
  [[-16,20,-90],[-20,15,-130],[-21,-15,-140],[-21,-33,-129],10.6],
  [[-35,16,-78],[-41,12,-111],[-43,-10,-125],[-42,-26,-124],9.4],
  [[17,19,-14],[42,12,-43],[56,2,-74],[45,-15,-100],13]
 ]
 const palm=[],digits=joints.map(([a,b,c,d,r],i)=>{
  const pts=[a,b,c,d].map(p=>p.map(n=>n*.001)),[u,v,w,t]=pts
  r*=.001
  if(i<4)palm.push([u[0]*.55,.023,-.016,...u,.015,.013-i*.00045])
  const bones=[[...u,...v,i===4?.019:r*1.1,i===4?.015:r],[...v,...w,i===4?.014:r,r*.91],[...w,...t,r*.91,r*.82]]
  return {pts,bones}
 })
 // Yastıklar ve işaret parmağına uzanan deri
 palm.push([-.016,.016,-.025,-.024,.014,-.072,.016,.014],
  [.015,.016,-.031,.017,.014,-.081,.016,.014],
  [.041,.014,-.046,.027,.015,-.085,.011,.012])
 const wrist=[-1,1].map(i=>[i*.011,.024,-.012,i*.011,.032,.06,.021,.027])
 const chair=(x,y,z)=>max(y,abs(x)-.031,-z-(right?.065:.1))
 function field(x,y,z){
  let p=9,d=9
  if(z>-.125)for(const b of palm)p=smin(p,bone(x,y,z,b),.019)
  if(z<.014)for(let i=0;i<5;i++){
   const {pts:[a,j,k,t],bones:b}=digits[i]
   if(abs(x-j[0])>(i===4?.055:.035)||i!==4&&z>-.049)continue
   let f=smin(smin(bone(x,y,z,b[0]),bone(x,y,z,b[1]),.007),bone(x,y,z,b[2]),.005)
   if(abs(f)<.006){
    const q=[x,y,z],s=z-j[2]+.001*sin(310*x)
    f+=crease(q,a,j,k,JOINT)+.8*crease(q,j,k,t,JOINT)
    f+=step(j[1],j[1]+.008,y)*(.00065*bell((s-.004)/.0011)+.0008*bell((s+.002)/.0014))
   }
   d=smin(d,f,i===4?.013:.002)
  }
  d=smin(d,p,.012)
  if(z>-.065){
   const w=smin(bone(x,y,z,wrist[0]),bone(x,y,z,wrist[1]),.026)
   d=smin(d,w,.019)
  }
  if(abs(d)<.007){
   const n=.002*sin(x*160+y*90)
   d+=.00024*wave(x,y,z)+.0015*bell((z+.011+n)/.0018)+.0014*bell((z+.004-n)/.0015)+.001*bell((z+.02-n)/.002)
   d-=.002*step(.0004,.0018,z)*(1-step(.0205,.0218,z))
   if(z>.022)d+=.0009*sin((z-.022)*980)
  }
  return max(d,z-.054,-chair(x,y,z))
 }
 // Hafif bir kavisle el sırtına dönen yan dikişler
 function seam(x,y,z){
  let cut=.017-y+.002*sin(z*83)+.0015*sin(x*80),best=9
  for(const {bones} of digits)for(const b of bones){
   const d=bone(x,y,z,b)
   if(d>=best)continue
   best=d
   const dx=b[3]-b[0],dy=b[4]-b[1],dz=b[5]-b[2]
   const t=T.MathUtils.clamp(((x-b[0])*dx+(y-b[1])*dy+(z-b[2])*dz)/(dx*dx+dy*dy+dz*dz),0,1)
   const edge=abs(x-b[0]-dx*t)-.76*(b[6]+(b[7]-b[6])*t)
   cut=T.MathUtils.lerp(.017-y,edge,step(.069,.096,-z))
  }
  return cut
 }
 const g=polygonise(field,[-.06,-.052,-.171],[.082,.069,.061],.00185,seam,chair)
 // Sıkarken boğumlar kalkar, uçlar kolçağın altına doğru kapanır.
 const a=g.attributes.position,b=a.clone(),finger=a.clone()
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i),thumb=step(.04,.055,x)*(1-step(.097,.119,-z)),bend=step(.093,.141,-z)
  const lift=step(.022,.085,-z)*(1-bend)*(.004+.007*step(.003,.032,y))
  b.setXYZ(i,x*(1-.09*bend)-thumb*(right?.013:.004),y+lift-thumb*.009-.006*bend,z+bend*(.005+.024*step(0,.035,-y))+thumb*.004)
  const twitch=step(.081,.132,-z)*(right?step(.028,.037,x):1-step(-.038,-.026,x))
  finger.setXYZ(i,x+twitch*(right?.002:-.002),y+.004*twitch,z-.002*twitch)
 }
 const target=new T.BufferGeometry().setIndex(g.index).setAttribute('position',b)
 target.computeVertexNormals()
 g.morphAttributes.position=[b,finger];g.morphAttributes.normal=[target.attributes.normal,g.attributes.normal]
 return color(g)
}

// İpin altındaki kumaş eliptik kesite sıkışır. Aynı kesit ipin yolunu da verir.
const cuff=.036,rx=.036,ry=.032
function coat(s,a,off=0,turn=0){
 const [r,c]=clothRadius(s,a+turn*step(.06,.13,s),off),u=cos(a),v=sin(a)
 const loose=step(.066,.094,s),tight=step(.002,.009,s)*(1-loose)
 const w=T.MathUtils.lerp(.96*r,rx+off*.3,tight)
 const h=T.MathUtils.lerp(.93*r,ry+off*.3,tight)
 const p=new V(w*u-.049*step(.15,.31,s),h*v+.032+loose*(.008+.071*step(.065,.36,s)),s+cuff+.17*step(.16,.38,s))
 p.y=max(.0002,p.y)
 return [p,c]
}
function bic(right){
 const g=sleeve((s,a,off)=>coat(s,a,off,right?1.8:0),new V(0,0,1))
 return color(g,(i,v)=>{
  const z=g.attributes.position.getZ(i)
  const c=v*(.52+.48*step(.1,.12,z))*(.66+.34*step(.101,.115,z))
  return [c,c,c]
 })
}
function twist(points,loop=false,r=.0059){
 const curve=new T.CatmullRomCurve3(points,loop),l=curve.getLength(),N=Math.ceil(l*600),M=15
 const g=new T.TubeGeometry(curve,N,r,M,loop),{position:p,normal:n,uv}=g.attributes
 for(let i=0;i<p.count;i++){
  const u=uv.getX(i),v=uv.getY(i),h=cos(2*PI*(v*3-u*Math.round(l*92)))
  const d=.00055*h-.00015*(2*h*h-1)
  p.setXYZ(i,p.getX(i)+d*n.getX(i),p.getY(i)+d*n.getY(i),p.getZ(i)+d*n.getZ(i))
  uv.setXY(i,u*Math.round(l*28)-v*.5,v*2)
 }
 g.computeVertexNormals();return g
}
function binding(i,right){
 const z=.099-i*.0131,lean=right?1:-1
 const p=(x,y)=>new V(x,y,z+lean*(x*.085+.002*sin(60*x+i*.29)))
 const arc=Array.from({length:17},(_,j)=>p((rx+.0055)*cos(j*PI/16),ry+(ry+.0055)*sin(j*PI/16)))
 const path=[...arc,p(-.04,.007),p(-.037,-.024),p(-.035,-.032),p(-.028,-.034),p(0,-.034),p(.028,-.034),p(.035,-.032),p(.037,-.024),p(.04,.007)]
 const parts=[twist(path,true)]
 if(i===2){
  const cord=pts=>twist(pts.map(([x,y,d])=>new V(right?x:-x,y,z+d)),false,.005)
  parts.push(cord([[-.03,.06,.021],[-.014,.078,.012],[.004,.081,-.004],[.01,.076,-.011],[-.004,.072,-.01],[-.017,.08,.002],[-.009,.087,.009],[.007,.084,.013],[.024,.072,.02],[.043,.046,.026]]),
   cord([[-.041,.043,-.017],[-.027,.07,-.016],[-.009,.08,-.012],[.002,.088,0],[.016,.078,.004],[.029,.062,.005]]))
 }
 return mergeGeometries(parts)
}

// Kirli gazlı bez. Bindirmeli şeritler, dönmüş kenarlar ve kıvrımın altına sıkışmış uç.
function gauze(){
 const layers=[]
 for(let k=0;k<4;k++){
  const g=weave(26,128,(i,j)=>{
   const a=j*PI/64,t=i/26-.5,edge=abs(2*t)
   const s=.092+.014*k+.038*t+.007*sin(a+k*1.5)+.001*sin(5*a+3*k)+edge**6*.00065*sin(26*a)
   const seam=.0008*edge**8+.0007*sin(8*a+i*.39+k)+.0005*sin(3*a+i*.76)
   const [p]=coat(s,a,.0015+.0015*k+seam-(i===26?.0015*k:0))
   const dirt=bell((a-1.51+.32*sin(145*s))/.69)*bell((s-.134)/.018)
   return [p,a*.18,s*4,(.86+.13*sin(7*a+i*.42+k)-.28*edge**10)*(1-.83*dirt)]
  })
  layers.push(g)
 }
 layers.push(weave(16,32,(i,j)=>{
  const a=.46+j*.044,t=i/16-.5,s=.111+t*.024+.021*sin(a*2.4)
  const [p]=coat(s,a,.002+.009*sin(j*PI/32)+.0006*cos(i*.9)-.003*(t*2)**8)
  return [p,a*.18,s*4,.58+.18*cos(i*.9)]
 }))
 return color(mergeGeometries(layers))
}
export function materials({leather,ceil}){
 const map=twill(),fabric=new T.MeshStandardMaterial({color:0x676c5f,map,bumpMap:map,bumpScale:.35,side:T.DoubleSide,vertexColors:true,roughness:.94})
 const hide=new T.MeshStandardMaterial({color:0x755439,roughness:.7,vertexColors:true})
 const band=new T.MeshStandardMaterial({color:0xc9bda1,roughness:1,side:T.DoubleSide,vertexColors:true})
 band.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec2 thread;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nthread=uv;')
  sh.fragmentShader='varying vec2 thread;uniform sampler2D soil;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 q=thread*vec2(137.,184.);
   q+=.18*sin(q.yx*2.37)+.11*sin(q*3.8);
   vec2 yarn=sin(q*6.283)*max(vec2(0.),1.-fwidth(q));
   float dirt=texture2D(soil,thread*1.8).r;
   diffuseColor.rgb*=.54+.21*(yarn.x+yarn.y)+.85*dirt;
   diffuseColor.rgb*=mix(vec3(.54,.22,.11),vec3(1.),smoothstep(.18,.55,vColor.r+dirt*.23));`)
  sh.uniforms.soil={value:ceil.map}
 }
 hide.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{skin:{value:leather.map},soil:{value:ceil.map}})
  const vary='varying vec3 vAt,vN0;varying float vCut;\n'
  sh.vertexShader=vary+'attribute float cut;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;vN0=normal;vCut=cut;')
  // Üç dar pens eldeki deri gerildikçe açılır. İplik uzakta pikselin içinde erir.
  const darts=`{
   vec2 q=vAt.xz*1000.;
   float x=q.x+.5+q.y*.025,spacing=11.-q.y*.095;
   float edge=abs(x-clamp(floor(x/spacing+.5),-1.,1.)*spacing);
   float d=q.y+54.,tip=1.-smoothstep(14.,23.,abs(d)),pixel=max(.45,fwidth(x));
   float ridge=(1.-smoothstep(.35,.65+pixel,edge))*tip;
   float thread=(1.-smoothstep(.25,.55+pixel*.65,abs(edge-1.65)))*tip;
   thread*=mix(.54,smoothstep(-.35,.15,sin(q.y*1.39)),1.-smoothstep(1.,3.,fwidth(q.y)));
   float top=smoothstep(.025,.032,vAt.y)*smoothstep(.22,.6,vN0.y);
   diffuseColor.rgb=mix(diffuseColor.rgb*(1.-ridge*top*.76),vec3(.39,.28,.16),thread*top*.78);
   diffuseColor.rgb*=1.+.35*smoothstep(.15,.9,vN0.y);
  }`
  sh.fragmentShader=vary+'uniform sampler2D skin,soil;\nfloat gone(float w){return 1.-smoothstep(.35,.9,w);}\n'+sh.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\n'+LEATHER.replace('ARMAT','0.').replace('ARMDIR','0.,0.,1.')+darts)
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+GRAIN)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.78,.52,worn),.86,strap);')
 }
 return {hide,fabric,band}
}

function shoot(band){
 const sprout=new T.Group(),base=coat(.103,1.07,.003)[0]
 sprout.position.copy(base);sprout.name='Filiz';band.add(sprout);sprout.visible=false
 const stem=new T.MeshStandardMaterial({color:0x95a452,roughness:.6})
 const line=(points,r)=>sprout.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),14,r,7),stem))
 line([new V(),new V(.005,.008,.001),new V(.004,.021,-.003),new V(.006,.032,-.006)],.0014)
 for(const s of [-1,1]){
  const leaf=new T.PlaneGeometry(1,1,4,12),p=leaf.attributes.position,vein=[]
  for(let i=0;i<p.count;i++){
   const t=p.getY(i)+.5,u=p.getX(i)*2,width=sin(PI*t)**.86
   const x=.005+s*t*.021,y=(s<0?.03:.02)+.012*t-.009*t*t+.004*abs(u)*width,z=-.004-t*.013+width*u*.007
   p.setXYZ(i,x,y,z)
   if(!u)vein.unshift(new V(x,y+.00022,z))
  }
  leaf.computeVertexNormals()
  sprout.add(new T.Mesh(leaf,new T.MeshStandardMaterial({color:s<0?0x99bf51:0x719b43,roughness:.43,side:T.DoubleSide})))
  line(vein,.00038)
 }
 return n=>{sprout.visible=n>1;sprout.scale.setScalar(.8+.55*(1-Math.exp(-.58*(n-2))))}
}

export function boundHands(root,chair,floor,surfaces,rope){
 const {hide,fabric,band}=materials(surfaces)
 let dressing,time=0,grip=0
 const arms=[-1,1].map(s=>{
  const right=s<0,group=new T.Group(),model=new T.Group()
  group.position.set(chair.x,floor,chair.z+s*.205);group.visible=false;root.add(group)
  model.position.set(right?-.19:-.18,.749,0);model.rotation.y=PI/2;model.scale.x=s;group.add(model)
  const add=(g,m,name)=>{const o=new T.Mesh(g,m);o.name=name;model.add(o);return o}
  const hand=add(glove(right),hide,'Eldiven'),arm=add(jacket(right),fabric,'Mont kolu')
  if(!right){dressing=add(gauze(),band,'Sargı');dressing.visible=false}
  const wraps=Array.from({length:5},(_,i)=>add(binding(i,right),rope,'İp'))
  return {group,wraps,x:group.position.x,hand,arm}
 })
 return {arms,dressing,grow:shoot(dressing),tick(dt,{rub,watched}){
  if(!arms[0].group.visible||watched)return
  time+=dt
  grip=T.MathUtils.damp(grip,rub>0?1:0,12,dt)
  const stroke=sin(time*15)
  arms[0].group.position.x=arms[0].x+.017*stroke*grip
  for(const [i,{hand,arm}] of arms.entries()){
   const breath=sin(time*1.8+i*.32)
   arm.rotation.x=.008*breath
   hand.morphTargetInfluences[0]=.045+.03*breath+grip*(i?.27:.62+.27*stroke)
   hand.morphTargetInfluences[1]=(1-grip)*max(0,sin(time*2.4+i*3))**12
  }
  dressing.rotation.x=arms[1].arm.rotation.x
 }}
}
