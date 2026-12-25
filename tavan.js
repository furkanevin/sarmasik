import * as T from 'three'
import * as sound from './sound.js'
import {mergeGeometries} from './batches.js'

// B1 (2010 ofisi) asma tavanındaki kırılabilir 60×60 cm paneller.
// Kırılan panel oyunun sonuna dek eksik kalır: kırık alçıpan kenarı, sarkan çelik çıta,
// içeride karanlık tavan arası boşluğu, zeminde düşen parçalar ve alçı tozu.
const CELL=.60,THICK=.018,OX=0,OZ=-8.86,H=2.65
const {sin,cos,abs,min,max,PI}=Math
// ci: sütun (x=-1,50), ri: satır. Tünelin geçtiği tek sütundur. Çıkış uzaktan yakına kırılır: önceki delik yolda
// kalmaz. İkisinin altı da boş halıdır (makaralı araba z -8,05 ile -9,15 arasındadır).
// early: oyuncu onu Bahçıvan altındayken kırar. menfez: baştan beri oradaki havalandırma ızgarası.
const DEFS=[
 {id:'b1-a',ci:-3,ri:-3},
 {id:'b1-b',ci:-3,ri:-2},
 {id:'b1-e',ci:-3,ri:2,early:true},
 {id:'b1-m',ci:-3,ri:3,early:true,menfez:true}
]
export const SLOTS=DEFS.map(s=>({...s,u:(s.ci+.5)*CELL,v:(s.ri+.5)*CELL,cx:OX+(s.ci+.5)*CELL,cz:OZ+(s.ri+.5)*CELL}))

const dice=s=>()=>(s=Math.imul(s,48271)>>>0)/4294967296

// B1 yerel (u, v) koordinatlarında tavan dokusu 2,4 m'de bir tekrar eder: ek yeri görünmez.
function tileBox(u0,u1,y0,y1,v0,v1){
 const w=u1-u0,h=y1-y0,d=v1-v0,g=new T.BoxGeometry(w,h,d),p=g.attributes.position,uv=g.attributes.uv
 const cx=(u0+u1)/2,cy=(y0+y1)/2,cz=(v0+v1)/2
 for(let i=0;i<24;i++){
  const f=i>>2,x=p.getX(i)+cx,y=p.getY(i)+cy,z=p.getZ(i)+cz
  uv.setXY(i,(f<2?z:x)/2.4,(f===2||f===3?z:y)/2.4)
 }
 g.translate(cx,cy,cz)
 return g
}

// B1'in sabit tavanı: 4 kırılabilir kare hariç tüm 7,2 × 7,2 m alanı kesintisiz örer.
export function tavanShell(k,ceiling,h=H){
 const parts=[
  [-3.6,-1.8,-3.6,3.6],
  [-1.2,3.6,-3.6,3.6],
  [-1.8,-1.2,-3.6,-1.8],
  [-1.8,-1.2,-.6,1.2],
  [-1.8,-1.2,2.4,3.6]
 ]
 for(const [u0,u1,v0,v1] of parts)k.add(tileBox(u0,u1,h,h+THICK,v0,v1),ceiling)
 // Eski tek box(ceiling) çağrısının doku payını koru.
 k.rnd()
}

// B1 X-çıtaları: kırılabilir panellerin kuzey kenarındaki (j=-3,-2,2,3) kısa parçayı tavan.js çizer.
export function ceilingRails(k,steel,j,a){
 k.box(steel,a,2.64,0,.021,.026,7.2)
 if(j===-3||j===-2||j===2||j===3){
  k.box(steel,-2.7,2.642,a,1.8,.024,.021)
  k.box(steel,1.2,2.642,a,4.8,.024,.021)
 }else k.box(steel,0,2.642,a,7.2,.024,.021)
}

// Düzensiz kırık kenar: çıtaya tutunmuş alçıpan kalıntıları, düz kare kesik değil.
function brokenRim(u,v,seed){
 const r=dice(seed),half=CELL/2-.004
 const outer=new T.Shape()
 outer.moveTo(-half,-half);outer.lineTo(half,-half);outer.lineTo(half,half);outer.lineTo(-half,half);outer.closePath()
 // Gövde panelin ortasını bütünüyle götürür: kenarda parmak eni kırıntı, iki köşede el ayası kadar dil kalır.
 const pts=[],n=46,dil=[1+Math.floor(4*r()),0];dil[1]=(dil[0]+1+Math.floor(2*r()))%4
 let k=.93
 for(let i=0;i<n;i++){
  const a=i/n*2*PI,c=cos(a),s=sin(a),box=1/max(abs(c),abs(s)),kose=min(1.3,box)
  k=i%3?k+(r()-.5)*.035:.86+.11*r()
  let j=min(.975,k)
  for(const [m,q] of dil.entries()){let d=abs(a-(q*PI/2+PI/4));d=min(d,2*PI-d);j-=(m?.2:.32)*Math.exp(-((d/.3)**2))*(.8+.35*r())}
  const rad=half*box*j/(box/kose)*(box>1.3?1.04:1);pts.push([c*min(rad,half*box-.006),s*min(rad,half*box-.006)])
 }
 const hole=new T.Path()
 pts.forEach(([x,y],i)=>i?hole.lineTo(x,y):hole.moveTo(x,y))
 hole.closePath();outer.holes.push(hole)
 const g=new T.ExtrudeGeometry(outer,{depth:THICK,bevelEnabled:false})
 g.rotateX(PI/2)
 g.translate(u,H+THICK,v)
 const p=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/2.4,p.getZ(i)/2.4)
 g.computeVertexNormals()
 return g
}

// Panel kendi parçalarına ayrılır: gözün ortasındaki kare on iki hücreye bölünür, komşu iki parça aynı kırık kenarı
// paylaşır. Dönen her parça kendi ağırlık merkezinde: {geo, at:[x,z], r}.
function kirik(seed,u,v){
 const r=dice(seed),h=CELL/2-.02,tohum=[],list=[]
 for(let i=0;i<12;i++){const a=i*2.4+r()*.7,d=h*.98*Math.sqrt((i+.35)/12);tohum.push([cos(a)*d*1.12+(r()-.5)*.05,sin(a)*d*1.12+(r()-.5)*.05])}
 for(const [i,[x,z]] of tohum.entries()){
  let p=[[-h,-h],[h,-h],[h,h],[-h,h]]
  for(const [j,[a,b]] of tohum.entries())if(j!==i){
   // İki tohumun orta dikmesinin öbür yanı kesilir.
   const nx=a-x,nz=b-z,c=(a*a+b*b-x*x-z*z)/2,ust=q=>q[0]*nx+q[1]*nz-c,out=[]
   p.forEach((q,k)=>{const w=p[(k+1)%p.length],f=ust(q),g=ust(w);if(f<=0)out.push(q);if(f*g<0){const t=f/(f-g);out.push([q[0]+(w[0]-q[0])*t,q[1]+(w[1]-q[1])*t])}})
   p=out;if(p.length<3)break
  }
  if(p.length<3)continue
  const pts=[]
  p.forEach((q,k)=>{
   const w=p[(k+1)%p.length],l=Math.hypot(w[0]-q[0],w[1]-q[1]);if(l<.004)return
   const ters=q[0]*7+q[1]*13>w[0]*7+w[1]*13,[s,e]=ters?[w,q]:[q,w],n=max(1,Math.round(l/.021)),yol=[]
   const pay=dice(1+Math.round(abs((s[0]+e[0])*5e4+(s[1]+e[1])*9e4)));pay()
   for(let m=0;m<n;m++){const t=m/n,o=m?(pay()-.5)*.013:0;yol.push([s[0]+(e[0]-s[0])*t-(e[1]-s[1])/l*o,s[1]+(e[1]-s[1])*t+(e[0]-s[0])/l*o])}
   yol.push(e);if(ters)yol.reverse();yol.pop();pts.push(...yol)
  })
  const cx=pts.reduce((a,q)=>a+q[0],0)/pts.length,cz=pts.reduce((a,q)=>a+q[1],0)/pts.length,sh=new T.Shape()
  pts.forEach(([a,b],k)=>k?sh.lineTo(a-cx,b-cz):sh.moveTo(a-cx,b-cz));sh.closePath()
  const g=new T.ExtrudeGeometry(sh,{depth:.015,bevelEnabled:false});g.rotateX(PI/2);g.translate(0,.0075,0)
  const o=g.attributes.position,uv=g.attributes.uv;for(let k=0;k<o.count;k++)uv.setXY(k,(o.getX(k)+cx+u)/2.4,(o.getZ(k)+cz+v)/2.4)
  g.computeVertexNormals();list.push({geo:g,at:[cx,cz],r:Math.hypot(cx,cz)})
 }
 return list
}

// Havalandırma ızgarası: sac çerçeve, on yatay lama, ortada iki kayıt. Yerel başlangıç panelin ortası, y=0 alt yüz.
function menfezGeo(){
 const list=[],bar=(w,h,d,x,y,z)=>list.push(new T.BoxGeometry(w,h,d).translate(x,y,z)),r=CELL/2-.004
 for(const s of [-1,1]){bar(2*r,.02,.034,0,.008,s*(r-.017));bar(.034,.02,2*r-.068,s*(r-.017),.008,0);bar(2*r-.068,.004,.01,0,-.003,s*(r-.039))}
 for(let i=0;i<9;i++)bar(2*r-.06,.013,.0045,0,.0075,(i-4)*.0575)
 for(const x of [-.09,.09])bar(.004,.009,2*r-.06,x,.013,0)
 return mergeGeometries(list)
}

function dustTex(){
 const c=document.createElement('canvas');c.width=c.height=64
 const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,30)
 g.addColorStop(0,'rgba(222,216,198,.85)');g.addColorStop(.5,'rgba(196,190,174,.38)');g.addColorStop(1,'rgba(180,174,160,0)')
 x.fillStyle=g;x.fillRect(0,0,64,64)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}

function floorDustTex(seed){
 const S=512,c=document.createElement('canvas');c.width=c.height=S
 const x=c.getContext('2d'),r=dice(seed),bell=()=>(r()+r()+r()-1.5)/1.5
 // Üst üste binen dağınık bulutlar, dışa savrulan ince izler, sonra toz kadar kırıntı
 for(let i=0;i<34;i++){const a=r()*2*PI,d=S*.2*r(),px=S/2+cos(a)*d,py=S/2+sin(a)*d,q=S*(.07+.17*r()),g=x.createRadialGradient(px,py,0,px,py,q);g.addColorStop(0,'rgba(168,161,142,.05)');g.addColorStop(1,'rgba(176,169,150,0)');x.fillStyle=g;x.fillRect(px-q,py-q,2*q,2*q)}
 for(let i=0;i<70;i++){const a=r()*2*PI,d=S*(.08+.2*r()),l=S*(.03+.11*r());x.strokeStyle=`rgba(186,179,160,${.05+.08*r()})`;x.lineWidth=1+3*r();x.beginPath();x.moveTo(S/2+cos(a)*d,S/2+sin(a)*d);x.lineTo(S/2+cos(a+.05)*(d+l),S/2+sin(a+.05)*(d+l));x.stroke()}
 for(let i=0;i<4200;i++){const px=S/2+bell()*S*.45,py=S/2+bell()*S*.45,q=.35+.9*r()**3;x.fillStyle=`rgba(${i%4?'204,197,178':'120,114,100'},${.25+.45*r()})`;x.fillRect(px,py,q,q*(.6+r()))}
 for(let i=0;i<70;i++){const px=S/2+bell()*S*.42,py=S/2+bell()*S*.42,q=1.2+2.6*r()**2;x.fillStyle=i%3?'rgba(198,191,172,.85)':'rgba(150,143,127,.8)';x.beginPath();for(let k=0;k<5;k++){const a=k*1.257+r()*.8;x.lineTo(px+cos(a)*q*(.5+.7*r()),py+sin(a)*q*(.5+.7*r()))}x.fill()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}

export function createTavan({scene,k,ox=OX,oz=OZ,ceiling,steel}){
 const group=new T.Group();group.name='B1 kırılabilir tavan';group.position.set(ox,0,oz);scene.add(group)
 // Kırık iç kesit (ham alçıpan) ve düşen parçaların üst/alt yüzü (B1 tavan dokusuyla aynı).
 const gypsum=new T.MeshStandardMaterial({color:0xc2baa6,roughness:.96,map:ceiling.map,bumpMap:ceiling.map,bumpScale:.012})
 const dropFace=new T.MeshStandardMaterial({color:0xd6cdb7,roughness:.9,map:ceiling.map,normalMap:ceiling.normalMap,normalScale:new T.Vector2(.26,.26)})
 const bentSteel=new T.MeshStandardMaterial({color:0x99948a,roughness:.46,metalness:.65,envMap:k.patina.envMap,envMapIntensity:.38})
 const wireMat=new T.MeshStandardMaterial({color:0x66645e,roughness:.55,metalness:.7})
 const darkBox=new T.MeshStandardMaterial({color:0x11100e,roughness:.97})
 const joistMat=new T.MeshStandardMaterial({color:0x2b2218,roughness:.94})
 const pipeMat=new T.MeshStandardMaterial({color:0x36312a,roughness:.65,metalness:.45})
 const moteMap=dustTex()

 const mark=(o,shadow=false)=>{o.userData.cell='B1';o.castShadow=shadow;o.receiveShadow=true;return o}

 const grille=menfezGeo(),enamel=new T.MeshStandardMaterial({color:0x68645a,roughness:.72,metalness:.12,envMap:k.patina.envMap,envMapIntensity:.25})
 const items=SLOTS.map((slot,idx)=>{
  const {u,v,cx,cz}=slot,seed=107+idx*41,r=dice(seed)
  // 1. Sağlam panel ve kuzey çıta segmenti (başlangıçta B1 tavanıyla birebir aynı).
  const intact=mark(slot.menfez?new T.Mesh(grille,enamel):new T.Mesh(tileBox(u-CELL/2,u+CELL/2,H,H+THICK,v-CELL/2,v+CELL/2),ceiling)),home=slot.menfez?[u,H,v]:[0,0,0]
  intact.position.set(...home)
  intact.name='Panel · '+slot.id;group.add(intact)

  const railZ=slot.ri*CELL
  const railIntact=mark(new T.Mesh(new T.BoxGeometry(CELL,.024,.021).translate(u,2.642,railZ),steel))
  railIntact.name='Çıta · '+slot.id;group.add(railIntact)

  // 2. Kırık kenar (düzensiz alçıpan kalıntısı).
  const rim=mark(new T.Mesh(brokenRim(u,v,seed+13),[ceiling,gypsum]))
  rim.visible=false;rim.name='Kırık kenar · '+slot.id;group.add(rim)

  // 3. Sarkan bükülmüş çelik T-çıta ve askı teli (pivot köşede, kırılınca hafif sallanır).
  const railPivot=new T.Group();railPivot.position.set(u-CELL/2,2.642,railZ);railPivot.visible=false;group.add(railPivot)
  // İki parça: köşeden büküm noktasına ve bükümden sarkan uca (gerçek metal burkulması).
  const seg1=mark(new T.Mesh(new T.BoxGeometry(.25,.024,.021),bentSteel))
  seg1.position.set(.125,0,0)
  const seg2=mark(new T.Mesh(new T.BoxGeometry(.35,.024,.021),bentSteel))
  seg2.position.set(.25+.165,-.032,.016);seg2.rotation.set(.12,-.08,-.21)
  // T-profilin alt dudağı da seçilsin.
  const flg1=mark(new T.Mesh(new T.BoxGeometry(.25,.004,.032),bentSteel));flg1.position.set(.125,-.012,0)
  const flg2=mark(new T.Mesh(new T.BoxGeometry(.35,.004,.032),bentSteel));flg2.position.set(.25+.165,-.044,.016);flg2.rotation.set(.12,-.08,-.21)
  railPivot.add(seg1,seg2,flg1,flg2)

  // Delikten sarkan bükülmüş çelik askı teli.
  const wireCurve=new T.CatmullRomCurve3([
   new T.Vector3(u+.18,H+.34,v-.14),
   new T.Vector3(u+.16,H+.06,v-.12),
   new T.Vector3(u+.12,H-.16,v-.08),
   new T.Vector3(u+.17,H-.31,v-.04)
  ])
  const wire=mark(new T.Mesh(new T.TubeGeometry(wireCurve,16,.0022,6,false),wireMat))
  wire.visible=false;group.add(wire)

  // 4. İçerisi karanlık tavan arası boşluğu (y=2.668..3.34; tünel gizlenince açılır).
  const cavity=new T.Group();cavity.visible=!!slot.menfez;cavity.name='Tavan boşluğu · '+slot.id;group.add(cavity)
  const cw=.62,ch=.68,cy=H+THICK+ch/2
  const addC=(geo,m,x,y,z,rx=0,ry=0,rz=0)=>{
   const o=mark(new T.Mesh(geo,m));o.position.set(x,y,z);o.rotation.set(rx,ry,rz);cavity.add(o);return o
  }
  addC(new T.BoxGeometry(cw,.02,cw),darkBox,u,H+THICK+ch,v)
  for(const s of [-1,1]){
   addC(new T.BoxGeometry(.02,ch,cw),darkBox,u+s*cw/2,cy,v)
   addC(new T.BoxGeometry(cw,ch,.02),darkBox,u,cy,v+s*cw/2)
  }
  // Kiriş ve tesisat borusu silueti (fenerle yukarı bakınca gerçek derinlik okunur).
  addC(new T.BoxGeometry(.07,.11,cw-.04),joistMat,u-.14,H+THICK+.46,v)
  addC(new T.BoxGeometry(.07,.11,cw-.04),joistMat,u+.18,H+THICK+.46,v)
  addC(new T.CylinderGeometry(.018,.018,cw-.04,10),pipeMat,u+.04,H+THICK+.34,v,PI/2)

  // 5. Düşen ve yerde kalan kırık panel parçaları (8 adet).
  const pieces=[]
  if(slot.menfez){
   const m=mark(new T.Mesh(grille,enamel));m.visible=false;m.name='Düşen ızgara';group.add(m)
   pieces.push({mesh:m,home:[u,H,v],flat:0,yaw0:0,spread:[.22,.3],grille:true})
  }else for(const [i,q] of kirik(seed+50,u,v).entries()){
   const m=mark(new T.Mesh(q.geo,[dropFace,gypsum]));m.visible=false;m.name='Kırık parça · '+slot.id+'-'+i;group.add(m)
   // Ortadakiler gövdenin altında ezilip iner, kenardakiler içe devrilerek ardından gelir.
   const a=Math.atan2(q.at[1],q.at[0]),k=q.r/.3,hiz=.12+.34*r()+.42*k
   pieces.push({mesh:m,home:[u+q.at[0],H+.0105,v+q.at[1]],flat:r()<.45?0:PI,yaw0:0,spread:[cos(a)*hiz,sin(a)*hiz],dal:1.5-1.1*k,don:[sin(a)*(1.2+2.6*k),(r()-.5)*2,-cos(a)*(1.2+2.6*k)]})
  }
  // 6. Yerde kalıcı alçı tozu halkası.
  const decalMat=new T.MeshStandardMaterial({map:floorDustTex(seed+99),transparent:true,opacity:0,depthWrite:false,roughness:.98,polygonOffset:true,polygonOffsetFactor:-2})
  const decal=mark(new T.Mesh(new T.PlaneGeometry(1.45,1.45).rotateX(-PI/2),decalMat))
  decal.position.set(u,.005,v);decal.visible=false;group.add(decal)

  // 7. Havada süzülen alçı tozu taneleri (dünya koordinatında: power.js B1 bölgesini doğru okur).
  const N=230,pos=new Float32Array(N*3),vel=new Float32Array(N*3),life=new Float32Array(N)
  const dustGeo=new T.BufferGeometry();dustGeo.setAttribute('position',new T.BufferAttribute(pos,3))
  dustGeo.boundingSphere=new T.Sphere(new T.Vector3(0,1.3,0),2.2)
  const dustMat=new T.PointsMaterial({color:0x8d8776,map:moteMap,size:.042,transparent:true,opacity:0,depthWrite:false})
  const dust=new T.Points(dustGeo,dustMat);dust.position.set(cx,0,cz);dust.visible=false;dust.userData.cell='B1';scene.add(dust)

  const puf=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(16*3),3)),new T.PointsMaterial({color:0x8f897a,map:moteMap,size:.85,transparent:true,opacity:0,depthWrite:false}))
  puf.position.set(cx,0,cz);puf.visible=false;puf.frustumCulled=false;puf.userData.cell='B1';scene.add(puf);puf.userData.t=9

  return {
   puf,...slot,home,broken:false,crack:0,swingT:0,swingAmp:0,decalGoal:0,
   intact,railIntact,rim,railPivot,wire,cavity,pieces,decal,decalMat,dust,dustGeo,dustMat,pos,vel,life,dustOn:false
  }
 })

 function spawnDust(it,count,burst){
  it.dust.visible=true;it.dustOn=true
  let n=0
  for(let i=0;i<it.life.length&&n<count;i++){
   if(it.life[i]>0&&!burst)continue
   const a=Math.random()*2*PI,rad=(burst?.32:.22)*Math.sqrt(Math.random())
   it.pos[i*3]=cos(a)*rad
   it.pos[i*3+1]=H-.02-Math.random()*(burst?.14:.04)
   it.pos[i*3+2]=sin(a)*rad
   it.vel[i*3]=cos(a)*(burst?.38:.06)*Math.random()
   it.vel[i*3+1]=-(burst?.9+Math.random()*1.6:.42+Math.random()*.55)
   it.vel[i*3+2]=sin(a)*(burst?.38:.06)*Math.random()
   it.life[i]=burst?2.4+Math.random()*1.6:1.2+Math.random()*.9
   n++
  }
  it.dustGeo.attributes.position.needsUpdate=true
 }

 function crack(slot,stage=1){
  const it=items.find(q=>q.id===slot.id);if(!it||it.broken)return
  it.crack=stage
  // Çatlayan panel ve çıtası hafifçe çöker (döndürmeden: yerel shader konumu bozulmaz).
  it.intact.position.y=it.home[1]-(stage===1?.014:.038)
  it.railIntact.position.y=stage===1?-.006:-.022
  spawnDust(it,stage===1?50:110,false)
 }

 // Kırık kenardan dökülmeye devam eden toz da buradan gelir.
 function dustAt(slot,n=20){
  const it=items.find(q=>q.id===slot.id);if(it)spawnDust(it,n,false)
 }

 function breakPanel(slot,{cavity=true}={}){
  const it=items.find(q=>q.id===slot.id);if(!it)return
  if(it.broken){it.cavity.visible=cavity;return}
  it.broken=true;it.crack=3
  it.intact.visible=false;it.railIntact.visible=false
  it.rim.visible=!it.menfez;it.railPivot.visible=true;it.wire.visible=true
  it.cavity.visible=cavity
  it.swingT=0;it.swingAmp=1
  it.railPivot.rotation.set(.12,0,-.66)
  it.decal.visible=true;it.decalGoal=.82
  for(const p of it.pieces){
   p.mesh.visible=true
   p.mesh.position.set(...p.home)
   p.mesh.rotation.set(0,0,0);p.vx=p.spread[0];p.vz=p.spread[1]
   if(p.grille){p.wx=1.5;p.wy=.5;p.wz=-.6;p.vy=-.9}
   else{[p.wx,p.wy,p.wz]=p.don.map(w=>w*(.8+.4*Math.random()));p.vy=-.5-p.dal}
   p.rest=false;p.bounces=0
  }
  spawnDust(it,it.life.length,true)
  // Göğüs hizasında asılı kalan bulut parçaların ardından alçalır.
  const a=it.puf.geometry.attributes.position;for(let i=0;i<16;i++)a.setXYZ(i,(Math.random()-.5)*.9,.5+1.9*Math.random(),(Math.random()-.5)*.9);a.needsUpdate=true;it.puf.userData.t=0
 }

 function setCavity(slot,on){
  const it=items.find(q=>q.id===slot.id)
  if(it&&(it.broken||it.menfez))it.cavity.visible=on
 }

 function setCavities(on){
  for(const it of items)if(it.broken||it.menfez)it.cavity.visible=on
 }

 // Sıradaki sağlam çıkış, uzaktan yakına. Hepsi kırıldıysa en yakın delikten inilir.
 function next(){
  const pool=items.filter(i=>!i.early)
  return pool.find(i=>!i.broken)??pool.at(-1)
 }
 // z'nin üstündeki kırılabilir göz (yoksa en yakını).
 const earlyFor=z=>items.filter(i=>i.early).sort((a,b)=>abs(a.cz-z)-abs(b.cz-z))[0]

 function update(dt){
  if(!dt)return
  for(const it of items){
   // Sarkan çıtanın sönümlü salınımı.
   if(it.swingAmp>.003){
    it.swingT+=dt;it.swingAmp=max(0,it.swingAmp-dt*.24)
    const w=sin(it.swingT*6.8)*it.swingAmp
    it.railPivot.rotation.z=-.66+.18*w
    it.railPivot.rotation.x=.12+.06*cos(it.swingT*5.1)*it.swingAmp
   }
   // Yerdeki toz halkası parçalar inerken belirir.
   if(it.decal.visible&&it.decalMat.opacity<it.decalGoal){
    it.decalMat.opacity=min(it.decalGoal,it.decalMat.opacity+dt*.55)
   }
   // Düşen kırık parçaların yerçekimi ve halıda sekmesi.
   for(const p of it.pieces){
    if(!p.mesh.visible||p.rest)continue
    p.vy-=9.8*dt
    p.mesh.position.x+=p.vx*dt;p.mesh.position.y+=p.vy*dt;p.mesh.position.z+=p.vz*dt
    p.mesh.rotation.x+=p.wx*dt;p.mesh.rotation.y+=p.wy*dt;p.mesh.rotation.z+=p.wz*dt
    const floor=(p.grille?.016:.011)+p.bounces*.001
    if(p.mesh.position.y<=floor){
     p.mesh.position.y=floor
     if(p.grille&&p.bounces<2)sound.at('tik-sac',[ox+p.mesh.position.x,.05,oz+p.mesh.position.z],{volume:p.bounces?.4:1,near:1.8,rate:.7})
     if(p.bounces===0&&!p.grille&&abs(p.vy)>1.5)sound.at('tik-ahsap',[ox+p.mesh.position.x,.05,oz+p.mesh.position.z],{volume:.32,near:1.6,rate:.75+Math.random()*.45})
     p.bounces++
     if(abs(p.vy)<.45||p.bounces>=3){
      p.rest=true;p.vx=p.vy=p.vz=p.wx=p.wy=p.wz=0
      p.mesh.rotation.x=p.flat+(Math.random()-.5)*.08
      p.mesh.rotation.z=(Math.random()-.5)*.08
     }else{
      p.vy=-p.vy*.22;p.vx*=.48;p.vz*=.48;p.wx*=.35;p.wy*=.4;p.wz*=.35
     }
    }
   }
   const pt=it.puf.userData.t+=dt;if((it.puf.visible=pt<7)){it.puf.material.opacity=.075*min(1,pt*3)*(1-pt/7);it.puf.position.y=-.11*pt;it.puf.scale.setScalar(1+.12*pt)}
   // Havada süzülen toz taneleri.
   if(it.dustOn){
    let alive=0,peak=0
    for(let i=0;i<it.life.length;i++){
     if(it.life[i]<=0){it.pos[i*3+1]=-9;continue}
     it.life[i]-=dt
     if(it.life[i]<=0){it.pos[i*3+1]=-9;continue}
     alive++;peak=max(peak,min(1,it.life[i]))
     it.vel[i*3]*=Math.exp(-1.2*dt);it.vel[i*3+2]*=Math.exp(-1.2*dt)
     it.vel[i*3+1]=max(-.9,it.vel[i*3+1]-.45*dt)
     it.pos[i*3]+=it.vel[i*3]*dt
     it.pos[i*3+1]=max(.02,it.pos[i*3+1]+it.vel[i*3+1]*dt)
     it.pos[i*3+2]+=it.vel[i*3+2]*dt
    }
    it.dustGeo.attributes.position.needsUpdate=true
    it.dustMat.opacity=.5*peak
    if(!alive){it.dustOn=false;it.dust.visible=false;it.dustMat.opacity=0}
   }
  }
 }

 function reset(){
  for(const it of items){
   it.broken=false;it.crack=0;it.swingT=it.swingAmp=0;it.decalGoal=0
   it.intact.visible=true;it.intact.position.set(...it.home)
   it.railIntact.visible=true;it.railIntact.position.set(0,0,0)
   it.rim.visible=false;it.railPivot.visible=false;it.wire.visible=false;it.cavity.visible=!!it.menfez
   it.decal.visible=false;it.decalMat.opacity=0
   it.dustOn=false;it.dust.visible=false;it.dustMat.opacity=0;it.life.fill(0);it.puf.visible=false;it.puf.userData.t=9
   for(const p of it.pieces){p.mesh.visible=false;p.rest=false}
  }
 }

 return {
  group,slots:items,ceiling,next,earlyFor,crack,dustAt,breakPanel,setCavity,setCavities,update,reset,
  get broken(){return items.filter(i=>i.broken).map(i=>i.id)}
 }
}
