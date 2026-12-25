import * as T from 'three'
import {brassKey} from './lock-plate.js'
import {bottleHand,GRASP} from './sise-el.js'
import {ARM,clothRadius,weave} from './hand-torch.js'

export const X=-1.75,Z=-5.69,KEY=[X+.135,.703,Z-.388]
export const WEDGE=[X+.31,.022,Z-.265],PLIERS=[-3.33,.862,-6.98]
export const NAILS=[[-1.99,.006,-5.68],[-1.51,.006,-5.68]]

const {sin,cos,abs,min,max,hypot,PI}=Math
const dice=s=>()=>(s=Math.imul(s,48271)>>>0)/4294967296

function leafGeo(l,up){
 const p=(u,w,h)=>[u*l,h*l,w*l],P=[[0,0],[.2,.13],[.45,.17],[.74,.1],[1,0]],pos=[]
 for(let i=1;i<5;i++)for(const e of [-1,1]){
  const [u,w]=P[i-1],[q,b]=P[i],h=t=>up*t-.18*t*t
  const A=p(u,0,h(u)),B=p(q,0,h(q)),C=p(q,e*b,h(q)+b*.55),D=p(u,e*w,h(u)+w*.55)
  pos.push(...A,...B,...C,...A,...C,...D)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
 g.computeVertexNormals();return g
}

// Montun kolu bilekten omza sürer: eldeki eşyada kol kadrajın hemen dışında biter, burada iş uzaktadır.
function longSleeve(){
 const f=new T.Vector3(...ARM.dir).normalize(),side=new T.Vector3(0,1,0).cross(f).normalize(),over=f.clone().cross(side),M=48,N=70
 const g=weave(N,M,(i,j)=>{
  const s=.27+.62*i/N,a=j/M*2*PI,t=max(0,s-.29)/.6,[r0,c]=clothRadius(min(s,.299),a)
  const r=r0+.024*t+t*(1-t)*.03*sin(a*2+s*33)*sin(s*61+a)+.002*sin(a*3-s*47)*min(1,t*9)
  return [new T.Vector3(...ARM.at).addScaledVector(f,.036+s).addScaledVector(side,cos(a)*r*.96).addScaledVector(over,sin(a)*r*1.05),a*.045,s,.72+.2*c+.12*sin(s*61+a)*min(1,t*9)]
 }),ao=g.attributes.ao,c=[];for(let i=0;i<ao.count;i++)c.push(ao.getX(i),ao.getX(i),ao.getX(i))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g
}

export function routes(scene,k,root,FLOOR,{wood,oak,iron,floor,dry,linen,splinter,cordM,board}){
 const {box,contact,tube,ball}=k,{S,plank,block,rivet,rod,lathe,plate}=k.fit
 const group=(name,parent=root,vis=false)=>{
  const o=new T.Group();o.name=name;o.visible=vis;parent.add(o);return o
 }
 const hitBox=(parent,w,h,d,x=0,y=0,z=0)=>{
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial())
  m.position.set(x,y,z);m.visible=false;parent.add(m);return m
 }

 // ── Sandık (uyuyan ve baca kipleri paylaşır) ────────────────────────────────────
 const chest=group('Sandık')
 chest.position.set(X,FLOOR,Z)
 k.start(()=>{
  for(let i=0;i<4;i++){
   for(const s of [-1,1]){
    plank(wood,0,.078+.088*i,s*.249,.81,.087,.03,{c:.004,seed:s+i})
    plank(oak,s*.39,.078+.088*i,0,.03,.087,.47,{c:.003,seed:s+i})
   }
   plank(wood,0,.411,(i-1.5)*.134,.832,.047,.133,{c:.005,seed:i*7})
  }
  for(const x of [-.31,.31]){
   for(const z of [-.19,.19])block(oak,x,.025,z,.093,.05,.084,.005)
   block(iron,x,.209,-.267,.04,.356,.007,.003)
   block(iron,x,.436,0,.04,.005,.528,.002)
   for(const y of [.06,.17,.35])rivet(S.bolt,[x,y,-.273],[0,0,-1],.005)
  }
  block(iron,0,.248,-.269,.147,.077,.008,.004)
  tube(S.brass,[[-.057,.257,-.272],[-.054,.234,-.307],[-.045,.19,-.32],[.045,.19,-.32],[.054,.234,-.307],[.057,.257,-.272]],.007,18)
  contact(0,0,1.27,.94)
 })
 k.flush('Sandık',chest)

 // ── Uyuyan kip: kucaktaki anahtar ───────────────────────────────────────────────
 const lap=group('Kucaktaki anahtar')
 lap.position.set(KEY[0],FLOOR+KEY[1],KEY[2])
 k.start(()=>{
  tube(iron,[[.052,.107,.254],[.046,.058,.19],[.033,.033,.132],[.018,.014,.06],[.004,.024,.037]],.004,18)
  k.add(new T.TorusGeometry(.023,.0031,8,24),S.brass,.004,.02,.06,.37,.38)
 })
 k.flush('Kösele',lap)
 const key=new T.Group();lap.add(key);key.rotation.set(.06,1.23,-.28,'YXZ');brassKey(k,key,{scale:.78})
 key.traverse(o=>{if(o.material){o.material.metalness=.48;o.material.emissive.setHex(0x59340e);o.material.emissiveIntensity=.31}})

 // ── Baca Adım 1: hava akımı ipuçları (kıpırdayan bez şeridi + kuru yapraklar) ───
 const draft=group('Hava akımı')
 const stripGeo=new T.PlaneGeometry(.038,.27,2,14)
 stripGeo.translate(0,-.135,0)
 const stripBase=Float32Array.from(stripGeo.attributes.position.array)
 // Güney duvarında sandığın hemen yanındaki küçük çividen sarkan yıpranmış bez şeridi.
 const ribbon=new T.Mesh(stripGeo,linen);ribbon.name='Bez şeridi'
 ribbon.position.set(X+.49,FLOOR+.29,-5.355);ribbon.rotation.y=.12;draft.add(ribbon)
 const pin=new T.Mesh(new T.CylinderGeometry(.003,.003,.026,8).rotateX(PI/2),S.bolt)
 pin.position.set(X+.49,FLOOR+.29,-5.343);draft.add(pin)
 // Sandığın sağ ön köşesindeki demir şeritten sarkan ince ip ucu (sandıkla taşınır).
 const cordGeo=new T.PlaneGeometry(.008,.22,1,10);cordGeo.translate(0,-.11,0)
 const cordBase=Float32Array.from(cordGeo.attributes.position.array)
 const cordStrip=new T.Mesh(cordGeo,cordM);cordStrip.name='İp ucu'
 cordStrip.position.set(.415,.25,-.18);cordStrip.rotation.y=-.35;cordStrip.visible=false;chest.add(cordStrip)
 // Sandığın ön ve yan dibindeki 12 kuru yaprak: esintide ara sıra havalanıp oynar.
 const rLeaf=dice(911),leaves=[]
 for(let i=0;i<12;i++){
  const m=new T.Mesh(leafGeo(.036+.024*rLeaf(),.12*rLeaf()),dry[i%3])
  const lx=X-.44+rLeaf()*.96,lz=Z-.28-rLeaf()*.30,ry=rLeaf()*2*PI
  m.position.set(lx,FLOOR+.005,lz);m.rotation.y=ry;draft.add(m)
  leaves.push({mesh:m,x:lx,z:lz,ry,phase:rLeaf()*6.28,cool:.4+rLeaf()*2.4,t:0,dur:0,dir:rLeaf()*6.28})
 }

 // ── Baca Adım 2a: sandığın sağ ön ayağına çakılı küçük tahta takoz ─────────────
 const wedge=group('Tahta takoz')
 wedge.position.set(WEDGE[0],FLOOR,WEDGE[2])
 k.start(()=>{
  // Kama kesitli meşe takoz: kalın sırtı (+z) sandık ayağına dayalı, ince ucu (-z) öne bakar.
  const s=new T.Shape()
  s.moveTo(-.056,0);s.lineTo(.034,0);s.lineTo(.034,.044);s.lineTo(-.056,.012);s.closePath()
  plate(oak,s,.052,[0,0,0],{bevel:.0025,ry:-PI/2})
  // Ortasından döşemeye hafif eğik çakılmış paslı çivi.
  rod(S.bolt,[0,.002,-.008],[.003,.036,-.014],.0022,8)
  rivet(S.bolt,[.003,.035,-.014],[0,1,-.2],.0055)
  contact(0,0,.13,.16,.001)
 })
 k.flush('Tahta takoz',wedge)
 const wedgeHit=hitBox(wedge,.14,.08,.15,0,.03,-.01)

 // ── Baca Adım 2b: tezgâhtaki demir kerpeten ─────────────────────────────────────
 // İki kol mafsalda döner: kapalıyken saplar avuca sığacak kadar yakındır, tezgâhta aralık yatar.
 const pliers=group('Kerpeten'),halves=[-1,1].map(s=>group('Kerpeten kolu',pliers,true))
 pliers.position.set(PLIERS[0],FLOOR+PLIERS[1],PLIERS[2]);pliers.rotation.y=2.05
 for(const [i,s] of [-1,1].entries()){
  k.start(()=>{
   // Yarım ay çene: dışı bombeli, uçta karşısına kapanan ağız. Sap öbür yana geçer.
   const jaw=new T.Shape()
   jaw.moveTo(-s*.004,-.012);jaw.bezierCurveTo(s*.022,-.014,s*.034,.022,s*.0022,.047)
   jaw.lineTo(s*.0008,.044);jaw.bezierCurveTo(s*.017,.03,s*.019,.012,s*.004,.008);jaw.closePath()
   plate(S.tool,jaw,.0125,[0,.009,0],{bevel:.0016,rx:PI/2})
   tube(S.cast,[[s*.004,.009,.002],[-s*.0085,.009,-.022],[-s*.0125,.009,-.06],[-s*.0125,.009,-.12],[-s*.0105,.009,-.168],[-s*.0125,.009,-.186]],.0052,24)
   ball(S.cast,-s*.0125,.009,-.187,.0062)
  })
  k.flush('Kerpeten kolu',halves[i])
 }
 k.start(()=>{
  lathe(S.steel,[0,.0015,0],[0,1,0],[[0,0],[.0125,0],[.0135,.001],[.0135,.014],[.0125,.015],[0,.015]],22)
  rivet(S.bright,[0,.0165,0],[0,1,0],.0056)
 })
 k.flush('Kerpeten mafsalı',pliers)
 const shadow=group('Kerpeten gölgesi',pliers,true)
 k.start(()=>contact(0,-.07,.13,.27,.001));k.flush('Kerpeten gölgesi',shadow)
 const spread=(o,a)=>o.children.filter(q=>q.name==='Kerpeten kolu').forEach((q,i)=>{q.rotation.y=(i?1:-1)*a})
 spread(pliers,.13)
 const pliersHit=hitBox(pliers,.13,.06,.27,0,.02,-.07)
 // Eldeki kerpeten: başlangıç noktası çenenin ağzı, sap +z'ye uzanır. Fener sağdadır; bu, şişeyi kavrayan sol
 // elin aynısı (sise-el.js).
 let tool=null
 function alet(){
  if(tool)return tool
  const group=new T.Group(),grip=pliers.clone(),el=new T.Group(),glove=bottleHand()
  grip.children.filter(o=>o.name==='Kerpeten gölgesi').forEach(o=>grip.remove(o))
  grip.visible=true;grip.position.set(0,-.009,.047);grip.rotation.set(0,PI,0);group.add(grip)
  el.matrixAutoUpdate=false;el.matrix.makeScale(-1,1,1).premultiply(new T.Matrix4().makeTranslation(0,0,.177)).multiply(GRASP);group.add(el)
  for(const [slot,geo] of [['deri',glove.deri],['kumas',glove.kumas],['kumas',longSleeve()]]){
   const m=scene.getObjectByName('Şişedeki el / '+slot)?.material;if(!m)continue
   const o=new T.Mesh(geo,m);o.frustumCulled=false;o.receiveShadow=true;el.add(o)
  }
  // Kopya, tezgâhtakinin o anki görünürlük katmanını taşımasın (visibility.js).
  group.traverse(o=>{o.layers.set(0);if(o.isMesh)o.castShadow=false})
  group.name='Eldeki kerpeten';group.visible=false;scene.add(group)
  // Sap h yönüne bakar, ön kol omza (s) en yakın dönüşte uzanır. Kolun sapla açısı sabittir: 39°.
  const h=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),m=new T.Matrix4(),yerel=new T.Matrix4().makeBasis(new T.Vector3(-.264,.964,0),new T.Vector3(-.964,-.264,0),new T.Vector3(0,0,1)).transpose()
  return tool={group,ac:a=>spread(grip,a),
   tut(p,yon,s){
    group.position.set(...p);h.set(...yon).normalize();u.copy(s).sub(group.position).addScaledVector(h,-.177);u.addScaledVector(h,-u.dot(h)).normalize();v.crossVectors(h,u)
    group.quaternion.setFromRotationMatrix(m.makeBasis(u,v,h).multiply(yerel))
   }}
 }

 // ── Baca Adım 3: üç döşeme tahtası, iki yeni çivi ve alttaki karanlık boşluk ───
 // Her kipte döşeme deliğini kapatır; yalnız baca kipinde yeni çiviler görünür ve açılır.
 const planks=group('Döşeme tahtaları',root,true)
 const backPlank=group('Arka tahta',planks,true)
 const midPlank=group('Orta tahta',planks,true)
 const frontPlank=group('Ön tahta',planks,true)
 // Arka tahta (sabit, eski paslı gömük çiviler).
 backPlank.position.set(X,FLOOR,-5.507)
 k.start(()=>{
  plank(floor,0,-.014,0,.616,.028,.1722,{c:.0006,size:3.1,seed:11})
  for(const x of [-.24,.24])rivet(S.cast,[x,.0005,0],[0,1,0],.0045)
 })
 k.flush('Arka tahta',backPlank)
 // Orta tahta (kaldırılır): sol ve sağ ucunda taze kıymık halkası.
 midPlank.position.set(X,FLOOR,-5.68)
 k.start(()=>{
  plank(floor,0,-.014,0,.616,.028,.1722,{c:.0006,size:3.1,seed:23})
  for(const x of [-.24,.24])for(let i=0;i<3;i++)block(splinter,x+(i-1)*.008,.0005,(i%2?1:-1)*.009,.014,.0016,.004,.0005)
 })
 k.flush('Orta tahta',midPlank)
 const midHit=hitBox(midPlank,.62,.08,.18,0,.02,0)
 // Ön tahta (gevşek; orta tahta kalkınca yana kayıp omuz genişliğinde delik açar).
 frontPlank.position.set(X,FLOOR,-5.853)
 k.start(()=>{
  plank(floor,0,-.014,0,.616,.028,.1722,{c:.0006,size:3.1,seed:37})
 })
 k.flush('Ön tahta',frontPlank)

 // İki yeni parlak çelik çivi (orta tahtanın iki ucunda, başları ~6 mm dışarıda).
 const nails=NAILS.map(([nx,,nz],i)=>{
  const g=group('Yeni çivi '+(i+1),root,false)
  g.position.set(nx,FLOOR,nz)
  k.start(()=>{
   rod(S.bright,[0,-.024,0],[0,.0075,0],.0026,10)
   lathe(S.bright,[0,.007,0],[0,1,0],[[0,0],[.0075,0],[.0075,.0024],[.004,.003],[0,.0032]],14)
  })
  k.flush('Yeni çivi',g)
  const hit=hitBox(g,.11,.06,.11,0,.015,0)
  return {group:g,hit,home:[nx,FLOOR,nz]}
 })

 // Tahta kalkınca görünen sığ karanlık boşluk (kirişler + altta B1 floresan ışığı çizgisi).
 const shaft=group('Döşeme altı')
 shaft.position.set(X,FLOOR,-5.68)
 const dark=new T.MeshBasicMaterial({color:0x070807});dark.userData.mains=false
 const slitGlow=new T.MeshBasicMaterial({color:0x31483f});slitGlow.userData.mains=false
 k.start(()=>{
  const w=.62,d=.52,h=.34
  box(dark,0,-h,0,w+.02,.02,d+.02)
  for(const s of [-1,1]){
   box(dark,s*(w/2+.01),-h/2-.015,0,.02,h,d+.02)
   box(dark,0,-h/2-.015,s*(d/2+.01),w+.02,h,.02)
  }
  for(const x of [-.27,.27])plank(oak,x,-.16,0,.055,.16,d-.02,{c:.003})
  // Altta B1 asma tavanının çıtasından sızan ince soğuk floresan ışığı.
  box(iron,0,-h+.026,-.02,w-.06,.03,.004);box(iron,-.235,-h+.026,0,.004,.03,d-.02)
  for(const s of [-1,1]){box(slitGlow,0,-h+.012,-.02+s*.006,w-.06,.003,.004);box(slitGlow,-.235+s*.006,-h+.012,0,.004,.003,d-.02)}
 })
 k.flush('Döşeme altı',shaft)
 const holeHit=hitBox(shaft,.58,.14,.42,0,-.02,-.04)

 // ── B1'in asma tavanı ile çatı odasının döşemesi arasındaki boşluk ─────────────
 // Yerel y=0 panelin üstüdür (dünya 2,668). Göz burada odanın yüksekliğindedir ama B1'i görür (visibility.js, goz).
 // Işık yalnız alttan gelir: panel ile çıta arasındaki aralıklardan yelpaze olup yukarı açılır, menfezden dolu iner.
 const tunnel=group('Servis bacası',scene,false),GRID=-6.76,ROWS=[5,4,3,2,1,0,-1,-2,-3,-4,-5,-6],rowZ=r=>-8.86+r*.6
 tunnel.position.set(-1.5,2.668,0)
 const tU={manX:{value:-9},manZ:{value:-7.5},manOn:{value:0},manLook:{value:0},b1Pow:{value:1},camZ:{value:-5.7},dim:{value:0}}
 // kind: '' yüzey, 'slit' aralığın kendisi, 'warm' döşeme arasından sızan fener
 const tMat=(m,kind='',shade=1)=>{
  const n=new T.MeshBasicMaterial({map:m?.map??null,color:m?m.color.clone().multiplyScalar(shade):0xffffff,side:T.DoubleSide})
  n.userData={mains:false,cell:'B1'}
  n.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,tU)
   sh.vertexShader='varying vec3 wp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;')
   sh.fragmentShader='varying vec3 wp;uniform float manX,manZ,manOn,manLook,b1Pow,camZ,dim;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
    float lx=wp.x+1.5,up=max(0.,wp.y-2.676),w=.009+.3*up,far=exp(-.34*abs(wp.z-camZ));
    vec3 face=normalize(cross(dFdx(wp),dFdy(wp)));if(dot(face,cameraPosition-wp)<0.)face=-face;
    float gz=abs(fract((wp.z+8.86)/.6+.5)-.5)*.6,gx=.296-abs(lx);
    float fan=min(1.,.05/w)*(exp(-gz*gz/(2.*w*w))+.55*exp(-gx*gx/(2.*w*w)));
    // Menfezin ışığı: tabanda lamaların çizgileri, yükseldikçe birbirine karışır.
    vec2 q=max(abs(vec2(lx,wp.z-(${GRID.toFixed(2)})))-.25,0.);float soft=.03+.42*up;
    float grid=exp(-dot(q,q)/(soft*soft))*mix(.62+.38*cos((wp.z-(${GRID.toFixed(2)}))*109.3),1.,smoothstep(.12,.4,up));
    vec2 md=vec2(wp.x-manX,(wp.z-manZ)*.8);float mr=mix(.62,.8,manLook);
    float man=1.-manOn*.9*exp(-dot(md,md)/(mr*mr));
    vec2 mg=vec2(-1.5-manX,.5*((${GRID.toFixed(2)})-manZ));float over=1.-manOn*.72*exp(-dot(mg,mg)/.5);
    vec3 cold=vec3(.74,.96,.90)*max(.05,b1Pow);
    float below=.16+.84*max(0.,-face.y)+.42*(1.-abs(face.y));
    outgoingLight=${kind==='slit'
     ?'cold*.5*man*far*dim'
     :kind==='warm'?'vec3(.9,.46,.17)*.34*far*dim'
     :'diffuseColor.rgb*(vec3(.6,.58,.52)*(.022+.05*exp(-1.8*abs(wp.z-camZ)))+cold*below*(1.15*fan*man+1.05*grid*over))*far*dim'};
    #include <opaque_fragment>`)
  }
  n.customProgramCacheKey=()=>'baca-t-'+kind
  return n
 }
 const tPlank=tMat(wood,'',.8),tBeam=tMat(oak,'',.75),tMetal=tMat(iron,'',1.5),tCable=tMat(cordM,'',.16),tTile=tMat(board,'',.62),tNail=tMat(iron,'',2.2),tFresh=tMat(splinter),tSlit=tMat(null,'slit'),tWarm=tMat(null,'warm')
 k.start(()=>{
  const z0=-5.45,z1=-12.45,zm=(z0+z1)/2,len=z0-z1,r=dice(4177)
  // İki yanda döşeme kirişleri: aralarında bir omuz genişliği var.
  for(const s of [-1,1])for(let i=0;i<2;i++)for(let j=0;j<3;j++)plank(tPlank,s*(.327+.003*j%2),.16+i*.262,z0-(j+.5)*len/3,.05,.256,len/3-.004,{c:.004,seed:i*5+s+j*3})
  // Başının hemen üstü: çatı odasının döşeme tahtaları, uçları delip çıkmış çiviler, aralardan sızan fener ışığı.
  for(let i=0;i<45;i++){
   const z=z0-.08-i*.156;plank(tPlank,0,.57,z,.66,.03,.151,{c:.003,seed:i*1.7})
   if(z>-9.1&&i%3!==1)box(tWarm,.08*(i%2?1:-1),.5555,z-.078,.34+.2*r(),.002,.0035)
   if(i%2)for(const s of [-1,1]){const n=.012+.016*r();k.add(new T.ConeGeometry(.0019,n,5),tNail,s*(.2+.05*r()),.555-n/2,z+.05*(r()-.5),PI+.3*(r()-.5),0,.3*(r()-.5))}
  }
  for(const row of ROWS){
   const z=rowZ(row)
   // Ters T çıta ve iki yanındaki aralık
   box(tMetal,0,.016,z,.592,.03,.003);box(tMetal,0,.033,z,.592,.006,.008)
   for(const s of [-1,1]){box(tSlit,0,.0015,z+s*.0055,.58,.003,.0045);rod(tNail,[s*.27,.03,z],[s*(.255+.02*r()),.56,z+.03*(r()-.5)],.0011,5)}
   // Kirişleri bağlayan enine takoz, iki sırada bir: başını eğdirir.
   if(row%2===0)plank(tBeam,0,.505,z-.3,.604,.085,.042,{c:.005,seed:row*3.3+20})
  }
  for(const s of [-1,1]){box(tMetal,s*.296,.016,zm,.003,.03,len);box(tMetal,s*.296,.033,zm,.008,.006,len);box(tSlit,s*.2905,.0015,zm,.0045,.003,len)}
  // Çıtanın üstüne bırakılmış kablo demeti ve kiriş boyunca giden ince boru
  for(let i=0;i<3;i++){const p=[];for(let j=0;j<=16;j++)p.push([-.262+.011*i+.012*sin(j*1.9+i),.04+.009*i+.012*abs(sin(j*.8+i*.4)),z0-.02-j*len/16]);tube(tCable,p,.0052,90)}
  tube(tMetal,[[.285,.43,z0],[.287,.425,-8.2],[.283,.432,-10],[.286,.43,z1]],.0085,30);for(let i=0;i<9;i++)box(tMetal,.293,.43,z0-.35-i*.8,.022,.026,.012)
  // Geriye çekilmiş dört tırnak
  for(let i=0;i<4;i++)rod(tFresh,[-.3015,.235-.024*i+.006*(i%2),-8.72+.03*(i%3)],[-.3015,.13-.017*i,-8.33-.045*((i*2)%3)],.0016,5)
  box(dark,0,.28,z0+.01,.7,.62,.02);box(dark,0,.28,z1,.7,.62,.02)
 })
 k.flush('Servis bacası',tunnel)
 // Her satırda ayrı panel: kırılan göz gizlenir, altından gerçek oda görünür. Menfezin gözünde panel yoktur.
 const floorTiles=new Map()
 for(const ri of ROWS.slice(1)){
  const g=new T.BoxGeometry(.578,.016,.578),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.24+.31*ri,uv.getY(i)*.24)
  const m=new T.Mesh(g,tTile);m.name='Baca tabanı '+ri;m.position.set(0,.008,rowZ(ri)+.3);tunnel.add(m);floorTiles.set(ri,m)
 }
 tunnel.traverse(o=>{if(o.isMesh){o.userData.cell='B1';o.castShadow=false}})

 let draftTime=0
 function tickDraft(dt,active){
  if(!active||!draft.visible)return
  draftTime+=dt
  // Düzensiz, nefes gibi yükselen hava akımı.
  const gust=.42+.58*pow01(.5+.35*sin(draftTime*1.85)+.28*sin(draftTime*.73+1.2)+.22*sin(draftTime*3.9+.4))
  // Bez şeridi deformasyonu: ucu esintiyle yukarı-dışarı dalgalanır.
  const sp=stripGeo.attributes.position
  for(let i=0;i<sp.count;i++){
   const bx=stripBase[i*3],by=stripBase[i*3+1],t=min(1,-by/.27),t2=t*t
   const sway=(.018+.052*gust)*t2*sin(draftTime*4.2-t*3.1)+.014*t*gust*cos(draftTime*7.1-t*5)
   const lift=(.028+.055*gust)*t2*(.5+.5*sin(draftTime*2.3-t*2))
   sp.setXYZ(i,bx+sway*.65,by+lift*.45,-lift-abs(sway)*.25)
  }
  sp.needsUpdate=true;stripGeo.computeVertexNormals()
  // İnce ip ucu.
  const cp=cordGeo.attributes.position
  for(let i=0;i<cp.count;i++){
   const bx=cordBase[i*3],by=cordBase[i*3+1],t=min(1,-by/.22)
   cp.setXYZ(i,bx+.026*gust*t*t*sin(draftTime*5.1-t*2.8),by,.035*gust*t*t*(.5+.5*cos(draftTime*3.2-t*2)))
  }
  cp.needsUpdate=true
  // Kuru yapraklar: ara sıra birkaçı hafifçe havalanıp kayar.
  for(const l of leaves){
   if(l.dur>0){
    l.t+=dt
    const u=min(1,l.t/l.dur),arc=sin(u*PI)
    l.mesh.position.set(l.x+cos(l.dir)*.022*arc,FLOOR+.005+(.008+.012*gust)*arc,l.z+sin(l.dir)*.022*arc)
    l.mesh.rotation.set(.26*arc*sin(u*11),l.ry+.34*arc,.22*arc*cos(u*9))
    if(l.t>=l.dur){l.dur=0;l.cool=1.4+Math.random()*3.2;l.mesh.position.set(l.x,FLOOR+.005,l.z);l.mesh.rotation.set(0,l.ry,0)}
   }else if((l.cool-=dt*(.5+gust))<=0){
    l.t=0;l.dur=.42+Math.random()*.48;l.dir=Math.random()*2*PI
   }
  }
 }
 const pow01=v=>min(1,max(0,v))

 function setNail(i,lift){
  const n=nails[i];n.group.position.set(n.home[0],n.home[1]+lift,n.home[2]);n.group.rotation.set(0,0,0)
 }
 // Orta tahta güney kenarı üstünde devrilip arka tahtanın üstüne ters yatar (a: 0-1). Ön tahta çivisizdir:
 // aynı yolla kuzeye, döşemenin üstüne devrilir (b: 0-1).
 const flip=(o,x,edge,side,e,lean=0)=>{
  const t=e*(PI-.02),r=.085
  o.position.set(x+lean*e,FLOOR+.001+r*sin(t),edge-side*r*cos(t));o.rotation.set(side*t,lean*.7*e,0)
 }
 function setBoard(a,b=0){
  flip(midPlank,X,-5.595,1,a,.03)
  flip(frontPlank,X,-5.938,-1,b,-.05)
 }

 // Panelin çatlakları: alttaki floresan yarıklardan sızar. İlk çatırtıda üç kol, ikincide hepsi.
 const crackM=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide});crackM.userData={mains:false,cell:'B1'}
 const cracks=[0,1].map(late=>{
  const r=dice(late?913:907),pos=[]
  // Ana kırık panelin bir kenarından öbürüne iner; ikinci çatırtıda ondan yarıklar ayrılır.
  const yol=[[-.29,-.12],[-.21,-.075],[-.155,-.095],[-.08,-.02],[-.035,-.03],[.03,.035],[.075,.02],[.14,.085],[.2,.07],[.29,.15]]
  const parca=(x,z,u,v,w,q)=>{const l=hypot(u-x,v-z)||1,nx=-(v-z)/l,nz=(u-x)/l;pos.push(x-nx*w,0,z-nz*w,x+nx*w,0,z+nz*w,u+nx*q,0,v+nz*q,x-nx*w,0,z-nz*w,u+nx*q,0,v+nz*q,u-nx*q,0,v-nz*q)}
  const cat=(pts,w0,w1)=>{let px=pts[0][0],pz=pts[0][1],pw=w0;const n=pts.length*4;for(let i=1;i<=n;i++){const f=i/n*(pts.length-1),j=min(pts.length-2,Math.floor(f)),t=f-j,u=pts[j][0]+(pts[j+1][0]-pts[j][0])*t+(r()-.5)*.011,v=pts[j][1]+(pts[j+1][1]-pts[j][1])*t+(r()-.5)*.011,q=(w0+(w1-w0)*i/n)*(.45+1.1*r());parca(px,pz,u,v,pw,q);px=u;pz=v;pw=q}}
  if(!late)cat(yol,.0003,.0005)
  else{
   cat(yol.map(([x,z])=>[x+.002,z+.003]),.0009,.0007)
   for(const [i,to,w] of [[1,[-.24,.29],.0005],[3,[-.03,-.29],.0007],[4,[-.1,.29],.0005],[6,[.17,-.29],.0006],[7,[.12,.29],.0007],[8,[.29,-.05],.0004]]){const [x,z]=yol[i],[u,v]=to;cat([[x,z],[x+(u-x)*.35+(r()-.5)*.06,z+(v-z)*.35+(r()-.5)*.06],[x+(u-x)*.7+(r()-.5)*.05,z+(v-z)*.7+(r()-.5)*.05],[u,v]],w,w*.5)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  // Yarığın kendisi karadır, ışık ortasından sızar.
  const kara=g.clone(),p=kara.attributes.position,q=g.attributes.position;for(let i=0;i<p.count;i+=6){for(const [a,b] of [[0,1],[2,5]]){const mx=(q.getX(i+a)+q.getX(i+b))/2,mz=(q.getZ(i+a)+q.getZ(i+b))/2;for(const j of a?[2,4,5]:[0,1,3])p.setXYZ(i+j,mx+(q.getX(i+j)-mx)*3.4,-.0006,mz+(q.getZ(i+j)-mz)*3.4)}}
  const m=new T.Group(),dip=new T.MeshBasicMaterial({color:0x030303,side:T.DoubleSide});dip.userData={mains:false,cell:'B1'}
  m.add(new T.Mesh(kara,dip),new T.Mesh(g,crackM));m.name='Panel çatlağı';m.visible=false;tunnel.add(m);return m
 })
 // stage: 0 sağlam, 1 ilk çatırtı, 2 kırılmak üzere
 function crack(slot,stage){
  const m=floorTiles.get(slot.ri);if(!m)return
  m.position.y=.008-(stage?stage===1?.003:.012:0);m.rotation.set(stage*.008,0,-stage*.011)
  crackM.color.setRGB(.78,.9,.82).multiplyScalar((stage===2?.10:.055)*max(.08,tU.b1Pow.value))
  cracks.forEach((c,i)=>{c.visible=stage>i&&!slot.menfez;c.position.set(0,m.position.y+.009,slot.cz);c.rotation.copy(m.rotation)})
 }
 function setupTunnel(){
  for(const [ri,m] of floorTiles){m.visible=ri!==3;m.position.y=.008;m.rotation.set(0,0,0)}
  for(const c of cracks)c.visible=false
  tU.manOn.value=0;tU.manLook.value=0;tU.dim.value=0
 }
 function openTunnelTile(ri){
  const m=floorTiles.get(ri)
  if(m)m.visible=false
  for(const c of cracks)c.visible=false
 }

 return {
  chest,lap,wedge,wedgeHit,pliers,pliersHit,draft,planks,midPlank,midHit,frontPlank,nails,shaft,holeHit,
  tunnel,tU,tickDraft,alet,setNail,setBoard,crack,setupTunnel,openTunnelTile,
  set(mode){
   const baca=mode==='baca'
   chest.visible=!!mode;chest.position.set(X,FLOOR,Z);chest.rotation.set(0,0,0)
   lap.visible=mode==='uyuyan'
   draft.visible=wedge.visible=pliers.visible=shaft.visible=cordStrip.visible=baca
   wedge.position.set(WEDGE[0],FLOOR,WEDGE[2]);wedge.rotation.set(0,0,0);wedge.scale.setScalar(1);setBoard(0)
   if(tool)tool.group.visible=false
   nails.forEach((n,i)=>{n.group.visible=baca;setNail(i,0)})
   tunnel.visible=false
  }
 }
}
