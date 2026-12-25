import * as T from 'three'
import * as sound from './sound.js'

// B1 (2010 ofisi) asma tavanındaki kırılabilir 60×60 cm paneller.
// Kırılan panel oyunun sonuna dek eksik kalır: kırık alçıpan kenarı, sarkan çelik çıta,
// içeride karanlık tavan arası boşluğu, zeminde düşen parçalar ve alçı tozu.
const CELL=.60,THICK=.018,OX=0,OZ=-8.86,H=2.65
const {sin,cos,abs,min,max,PI}=Math
// [ci, ri, early]: sütun (-3: x=-1.50, -2: x=-0.90), satır (-1: z=-9.16, 1: z=-7.96, 3: z=-6.76).
// Hepsi B1'de boş, kuru halı üstü ve floresan armatürsüz (armatürler ci=-1'de).
const DEFS=[
 {id:'b1-a',ci:-3,ri:1,early:false},
 {id:'b1-c',ci:-2,ri:1,early:false},
 {id:'b1-b',ci:-3,ri:-1,early:false},
 {id:'b1-d',ci:-2,ri:-1,early:false},
 {id:'b1-e1',ci:-3,ri:3,early:true},
 {id:'b1-e2',ci:-2,ri:3,early:true}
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

// B1'in sabit tavanı: 6 kırılabilir kare hariç tüm 7,2 × 7,2 m alanı kesintisiz örer.
export function tavanShell(k,ceiling,h=H){
 const parts=[
  [-3.6,-1.8,-3.6,3.6],
  [-.6,3.6,-3.6,3.6],
  [-1.8,-.6,-3.6,-.6],
  [-1.8,-.6,0,.6],
  [-1.8,-.6,1.2,1.8],
  [-1.8,-.6,2.4,3.6]
 ]
 for(const [u0,u1,v0,v1] of parts)k.add(tileBox(u0,u1,h,h+THICK,v0,v1),ceiling)
 // Eski tek box(ceiling) çağrısının doku payını koru.
 k.rnd()
}

// B1 X-çıtaları: kırılabilir panellerin kuzey kenarındaki (j=-1,1,3) orta segmenti tavan.js çizer.
export function ceilingRails(k,steel,j,a){
 k.box(steel,a,2.64,0,.021,.026,7.2)
 if(j===-1||j===1||j===3){
  k.box(steel,-2.7,2.642,a,1.8,.024,.021)
  k.box(steel,1.5,2.642,a,4.2,.024,.021)
 }else k.box(steel,0,2.642,a,7.2,.024,.021)
}

// Düzensiz kırık kenar: çıtaya tutunmuş alçıpan kalıntıları, düz kare kesik değil.
function brokenRim(u,v,seed){
 const r=dice(seed),half=CELL/2-.004
 const outer=new T.Shape()
 outer.moveTo(-half,-half);outer.lineTo(half,-half);outer.lineTo(half,half);outer.lineTo(-half,half);outer.closePath()
 const pts=[],n=22
 for(let i=0;i<n;i++){
  const a=i/n*2*PI,c=cos(a),s=sin(a),box=1/max(abs(c),abs(s))
  // Bazı köşelerde geniş alçıpan dili kalır, bazı yerlerde çıtaya kadar kopar.
  const jagged=.66+.29*r()-.14*Math.pow(max(0,sin(a*3+seed)),2)
  const rad=min(half-.012,half*min(1.18,box)*jagged)
  pts.push([c*rad,s*rad])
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

// Düşen tek kırık alçıpan parçası: düzensiz çokgen, 16 mm kalınlık.
function shardGeo(radius,seed){
 const r=dice(seed),n=5+Math.floor(r()*3),s=new T.Shape()
 for(let i=0;i<n;i++){
  const a=i/n*2*PI+(r()-.5)*.28,rad=radius*(.65+.55*r())
  i?s.lineTo(cos(a)*rad,sin(a)*rad):s.moveTo(cos(a)*rad,sin(a)*rad)
 }
 s.closePath()
 const g=new T.ExtrudeGeometry(s,{depth:.015,bevelEnabled:false})
 g.rotateX(PI/2);g.translate(0,.0075,0)
 const p=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/2.4+.3,p.getZ(i)/2.4+.3)
 g.computeVertexNormals()
 return g
}

function dustTex(){
 const c=document.createElement('canvas');c.width=c.height=64
 const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,30)
 g.addColorStop(0,'rgba(222,216,198,.85)');g.addColorStop(.5,'rgba(196,190,174,.38)');g.addColorStop(1,'rgba(180,174,160,0)')
 x.fillStyle=g;x.fillRect(0,0,64,64)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}

function floorDustTex(seed){
 const c=document.createElement('canvas');c.width=c.height=256
 const x=c.getContext('2d'),r=dice(seed)
 const g=x.createRadialGradient(128,128,12,128,128,122)
 g.addColorStop(0,'rgba(216,209,190,.66)');g.addColorStop(.48,'rgba(202,195,176,.34)');g.addColorStop(.82,'rgba(184,177,160,.1)');g.addColorStop(1,'rgba(184,177,160,0)')
 x.fillStyle=g;x.fillRect(0,0,256,256)
 // Ufak alçı kırıntıları ve dağılan pudra izleri.
 for(let i=0;i<180;i++){
  const a=r()*2*PI,d=Math.pow(r(),.7)*114,rad=1+r()*3.5
  x.fillStyle=i%3?'rgba(228,221,202,.65)':'rgba(165,158,142,.45)'
  x.beginPath();x.ellipse(128+cos(a)*d,128+sin(a)*d,rad,rad*(.5+.6*r()),r()*3,0,7);x.fill()
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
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

 const items=SLOTS.map((slot,idx)=>{
  const {u,v,cx,cz}=slot,seed=107+idx*41,r=dice(seed)
  // 1. Sağlam panel ve kuzey çıta segmenti (başlangıçta B1 tavanıyla birebir aynı).
  const intact=mark(new T.Mesh(tileBox(u-CELL/2,u+CELL/2,H,H+THICK,v-CELL/2,v+CELL/2),ceiling))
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
  const cavity=new T.Group();cavity.visible=false;cavity.name='Tavan boşluğu · '+slot.id;group.add(cavity)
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
  for(let i=0;i<8;i++){
   const rad=i<3?.14+.05*r():i<6?.09+.04*r():.055+.03*r()
   const m=mark(new T.Mesh(shardGeo(rad,seed+50+i*19),[dropFace,gypsum]))
   m.visible=false;m.name='Kırık parça · '+slot.id+'-'+i;group.add(m)
   const a=i/8*2*PI+(r()-.5)*.45,d=.04+.16*r()
   pieces.push({
    mesh:m,
    home:[u+cos(a)*d,H-.01-(i%3)*.012,v+sin(a)*d],
    vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,
    rest:false,bounces:0,flat:r()<.5?0:PI,yaw0:r()*2*PI,
    spread:[cos(a)*(.35+.55*r()),sin(a)*(.35+.55*r())]
   })
  }

  // 6. Yerde kalıcı alçı tozu halkası.
  const decalMat=new T.MeshStandardMaterial({map:floorDustTex(seed+99),transparent:true,opacity:0,depthWrite:false,roughness:.98,polygonOffset:true,polygonOffsetFactor:-2})
  const decal=mark(new T.Mesh(new T.PlaneGeometry(1.45,1.45).rotateX(-PI/2),decalMat))
  decal.position.set(u,.005,v);decal.visible=false;group.add(decal)

  // 7. Havada süzülen alçı tozu taneleri (dünya koordinatında: power.js B1 bölgesini doğru okur).
  const N=96,pos=new Float32Array(N*3),vel=new Float32Array(N*3),life=new Float32Array(N)
  const dustGeo=new T.BufferGeometry();dustGeo.setAttribute('position',new T.BufferAttribute(pos,3))
  dustGeo.boundingSphere=new T.Sphere(new T.Vector3(0,1.3,0),2.2)
  const dustMat=new T.PointsMaterial({color:0xd8d1be,map:moteMap,size:.11,transparent:true,opacity:0,depthWrite:false})
  const dust=new T.Points(dustGeo,dustMat);dust.position.set(cx,0,cz);dust.visible=false;dust.userData.cell='B1';scene.add(dust)

  return {
   ...slot,broken:false,crack:0,swingT:0,swingAmp:0,decalGoal:0,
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
  it.intact.position.y=stage===1?-.014:-.038
  it.railIntact.position.y=stage===1?-.006:-.022
  spawnDust(it,stage===1?28:56,false)
 }

 function dustAt(slot){
  const it=items.find(q=>q.id===slot.id);if(!it||it.broken)return
  spawnDust(it,20,false)
 }

 function breakPanel(slot,{cavity=true}={}){
  const it=items.find(q=>q.id===slot.id);if(!it)return
  if(it.broken){it.cavity.visible=cavity;return}
  it.broken=true;it.crack=3
  it.intact.visible=false;it.railIntact.visible=false
  it.rim.visible=true;it.railPivot.visible=true;it.wire.visible=true
  it.cavity.visible=cavity
  it.swingT=0;it.swingAmp=1
  it.railPivot.rotation.set(.12,0,-.66)
  it.decal.visible=true;it.decalGoal=.82
  for(const p of it.pieces){
   p.mesh.visible=true
   p.mesh.position.set(...p.home)
   p.mesh.rotation.set((Math.random()-.5)*.5,p.yaw0,(Math.random()-.5)*.5)
   p.vx=p.spread[0];p.vz=p.spread[1];p.vy=-.4-Math.random()*1.1
   p.wx=(Math.random()-.5)*6.5;p.wy=(Math.random()-.5)*4.5;p.wz=(Math.random()-.5)*6.5
   p.rest=false;p.bounces=0
  }
  spawnDust(it,it.life.length,true)
 }

 function setCavity(slot,on){
  const it=items.find(q=>q.id===slot.id)
  if(it&&it.broken)it.cavity.visible=on
 }

 function setCavities(on){
  for(const it of items)if(it.broken)it.cavity.visible=on
 }

 // Sıradaki kırılmamış normal çıkış paneli. Hepsi kırıldıysa sonuncuya düşer.
 function next(){
  const pool=items.filter(i=>!i.early)
  return pool.find(i=>!i.broken)??pool.at(-1)
 }
 function earlyFor(slot){
  return items.find(i=>i.early&&i.ci===slot.ci)??items.find(i=>i.early)
 }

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
    const floor=.011+p.bounces*.001
    if(p.mesh.position.y<=floor){
     p.mesh.position.y=floor
     if(p.bounces===0&&abs(p.vy)>1.5)sound.at('tik-ahsap',[ox+p.mesh.position.x,.05,oz+p.mesh.position.z],{volume:.32,near:1.6,rate:.75+Math.random()*.45})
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
    it.dustMat.opacity=.58*peak
    if(!alive){it.dustOn=false;it.dust.visible=false;it.dustMat.opacity=0}
   }
  }
 }

 function reset(){
  for(const it of items){
   it.broken=false;it.crack=0;it.swingT=it.swingAmp=0;it.decalGoal=0
   it.intact.visible=true;it.intact.position.set(0,0,0)
   it.railIntact.visible=true;it.railIntact.position.set(0,0,0)
   it.rim.visible=false;it.railPivot.visible=false;it.wire.visible=false;it.cavity.visible=false
   it.decal.visible=false;it.decalMat.opacity=0
   it.dustOn=false;it.dust.visible=false;it.dustMat.opacity=0;it.life.fill(0)
   for(const p of it.pieces){p.mesh.visible=false;p.rest=false}
  }
 }

 return {
  group,slots:items,next,earlyFor,crack,dustAt,breakPanel,setCavity,setCavities,update,reset,
  get broken(){return items.filter(i=>i.broken).map(i=>i.id)}
 }
}
