import * as T from 'three'
import {unpack} from './forms.js'
import {BED,mattressTop,bodyPrint} from './infirmary-mattress.js'
import {sheet,wool,pillow} from './infirmary-cloth.js'

const pi=Math.PI
const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}

// Çatallı hastane tekeri. lock: basılı fren pedalı.
export function caster(k,x,z,angle,r=.036,lock=false,stem=.05){
 const {place,turn,slab,rubber,steel,iron2,bolt}=k
 place(x,z,angle,()=>{
  turn(steel,0,2*r+.012,0,[[0,0],[r*.62,0],[r*.62,.008],[.011,.014],[.011,stem],[0,stem]],0,0,16)
  for(const s of [-1,1])slab(steel,s*r*.46,r*1.36,-r*.35,.004,r*1.6,r*.8,.0015,.34)
  turn(rubber,0,r,-r*.72,[[r*.62,-r*.3],[r*.93,-r*.3],[r,-r*.18],[r,r*.18],[r*.93,r*.3],[r*.62,r*.3]],0,pi/2,22)
  turn(iron2,0,r,-r*.72,[[0,-r*.36],[r*.22,-r*.36],[r*.26,-r*.2],[r*.64,-r*.2],[r*.64,r*.2],[r*.26,r*.2],[r*.22,r*.36],[0,r*.36]],0,pi/2,18)
  bolt(steel,r*.5,r,-r*.72,.0055,'x');bolt(steel,-r*.5,r,-r*.72,.0055,'-x')
  if(lock){slab(iron2,0,r*2.06,-r*1.72,r*.86,.005,r*1.1,.002,-.3);slab(iron2,0,r*1.72,-r*1.2,r*.5,.005,r*.7,.002,-.95)}
 })
}

export function bed(k){
 const {slab,rod,bend,turn,wire,bolt,put,place,fabric,white,steel,iron2,linen,blanket,leather,chrome}=k
 const z0=.235,z1=1.155,mid=(BED.z0+BED.z1)/2
 const collar=(x,y,z,r)=>turn(white,x,y,z,[[r,-.016],[r+.004,-.014],[r+.0065,-.005],[r+.0065,.005],[r+.004,.014],[r,.016]],0,0,14)
 for(const s of [-1,1]){
  const x=s*1.02,top=s>0?1.07:.83
  rod(white,bend([[x,.1,z0],[x,top,z0],[x,top,z1],[x,.1,z1]],.15,9),.0172,12,{cap:false})
  // Çubuklar iki yatay demire oturur, her birleşimde dökme bilezik var.
  rod(white,[[x,.335,z0],[x,.335,z1]],.0125,10);rod(white,[[x,top-.135,z0],[x,top-.135,z1]],.0105,10)
  for(const z of [z0,z1]){
   collar(x,top-.135,z,.0172);collar(x,.335,z,.0172)
   slab(white,x-s*.004,.385,z,.05,.078,.044,.009);bolt(steel,x,.385,z+(z===z0?-.022:.022),.0065,z===z0?'-z':'z')
   slab(iron2,x-s*.031,.385,z,.026,.052,.018,.003)
   collar(x,.118,z,.0172);caster(k,x,z,s>0?.5+z:z*1.4-2.2,.036,z===z1,.036)
  }
  for(let i=0;i<6;i++){
   const z=mid+(i-2.5)*.131
   rod(white,[[x,.335,z],[x,top-.004,z]],.0062,8,{cap:false})
   for(const y of [.349,top-.135,top-.024])collar(x,y,z,.0062)
  }
 }
 // Köşebent yan demirler ve yaylı çelik şerit taban.
 for(const [z,s] of [[z0+.027,1],[z1-.027,-1]]){
  slab(white,0,.385,z,1.955,.05,.005,.0015);slab(white,0,.362,z+s*.019,1.955,.005,.04,.0015)
 }
 const sag=x=>.386-.034*(1-(x/.98)**2)
 for(let i=0;i<7;i++){
  const z=mid+(i-3)*.117
  rod(steel,Array.from({length:13},(_,j)=>{const x=-.905+j*1.81/12;return [x,sag(x),z]}),.0011,6,{flat:12,cap:false})
  for(const s of [-1,1])rod(steel,Array.from({length:40},(_,j)=>[s*(.902+j*.0021),.386+.0085*Math.sin(j*.94),z+.0085*Math.cos(j*.94)]),.0013,4)
 }
 for(const s of [-1,1])slab(steel,s*.992,.386,mid,.005,.03,.86,.0015)
 for(let i=0;i<9;i++){
  const x=-.8+i*.2
  rod(steel,[[x,sag(x)+.002,z0+.02],[x,sag(x)-.004,mid],[x,sag(x)+.002,z1-.02]],.0011,6,{flat:9,cap:false})
 }
 mattress(k,mid)
 const S=unpack(sheet),W=unpack(wool)
 // Gövdenin yattığı yer terden koyulaşmış.
 fabric(linen,S.nu,S.nv,1.84,1.24,S.point,.0022,(i,j)=>{const [x,,z]=S.point(i,j);return 1-.36*Math.min(1,bodyPrint(x,z)/.021)**.8})
 fabric(blanket,W.nu,W.nv,1.42,1.62,W.point,.0062)
 cushion(k,unpack(pillow))
 // Çarşafın yüzeyi: gevşek deri kayış kırışıkların üzerine serilir.
 const high=(x,z)=>{
  let y=0
  for(let j=0;j<S.nv;j++)for(let i=0;i<S.nu;i++){const [a,b,c]=S.point(i,j);if((a-x)**2+(c-z)**2<.0005&&b>y)y=b}
  return y||mattressTop(x,z)
 }
 const lay=(x,z,h=.006)=>[x,high(x,z)+h,z]
 function strap(pts,twist){
  const path=k.smooth(pts,pts.length*7),n=path.length,d=new T.Vector3(),side=new T.Vector3()
  fabric(leather,n,4,n*.02,.042,(i,j)=>{
   const p=path[i],e=(j/3-.5)*.042
   d.copy(path[Math.min(n-1,i+1)]).sub(path[Math.max(0,i-1)]).normalize()
   side.set(1,0,0).addScaledVector(d,-d.x).normalize().applyAxisAngle(d,twist*Math.sin(i/n*3))
   return [p.x+side.x*e,p.y+side.y*e,p.z+side.z*e]
  },.0036)
 }
 strap([[.30,.39,z1-.03],[.30,.372,z1+.006],[.30,.42,z1+.012],[.299,.488,1.134],lay(.296,1.085,.012),lay(.29,1.0),lay(.274,.91),lay(.25,.83,.008),[.228,high(.228,.77)+.022,.765],lay(.215,.72)],.25)
 strap([[.33,.39,z0+.02],[.33,.45,z0+.008],lay(.33,.30,.012),lay(.335,.38),lay(.35,.46),lay(.372,.535,.007)],-.15)
 const y=high(.374,.548)+.009
 place(.374,.548,.32,()=>{
  rod(chrome,bend([[-.028,y,-.02],[.028,y,-.02],[.028,y+.004,.022],[-.028,y+.004,.022],[-.028,y,-.02]],.006,3),.0026,7)
  rod(chrome,[[-.028,y+.001,0],[.028,y+.001,0]],.0021,6);rod(chrome,[[0,y+.002,0],[.002,y+.006,.024]],.0018,5)
 })
 // Ayak bileği kayışı çözülüp yan demirden sarkmış.
 strap([[.62,.40,z1-.012],[.62,.415,z1+.006],[.62,.36,z1+.016],[.618,.25,z1+.014],[.611,.15,z1+.02],[.606,.09,z1+.034]],.5)
 place(.605,z1+.036,0,()=>rod(chrome,bend([[-.027,.083,0],[.027,.083,0],[.025,.045,.006],[-.025,.045,.006],[-.027,.083,0]],.006,3),.0026,7))
 // Ayakucunda asılı hasta tabelası.
 place(-1.04,mid+.02,-pi/2,()=>{
  slab(k.darkwood,0,.6,.012,.225,.315,.007,.003,.05)
  put(new T.PlaneGeometry(.2,.27),record(k),0,.594,.0168,.05)
  slab(chrome,0,.737,.025,.07,.02,.009,.003,.05)
  wire(chrome,[[-.03,.745,.026],[-.02,.768,.032],[.02,.768,.032],[.03,.745,.026]],.002,10)
  for(const s of [-1,1])wire(steel,[[s*.075,.745,.022],[s*.075,.83,.028],[s*.075,.853,.004],[s*.075,.835,-.026],[s*.075,.815,-.03]],.0019,12)
 })
}

// Köşesi yuvarlak, kenarı fitilli, ortası çökmüş şilte.
function mattress({project,put,rod,ticking},mid){
 const hx=BED.x,hz=(BED.z1-BED.z0)/2,hy=(BED.top-BED.low)/2,cy=(BED.top+BED.low)/2,r=.041
 const g=new T.BoxGeometry(2*hx,2*hy,2*hz,64,5,30),p=g.attributes.position,v=new T.Vector3(),c=new T.Vector3()
 const inside=(a,h)=>Math.max(r-h,Math.min(h-r,a))
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);c.set(inside(v.x,hx),inside(v.y,hy),inside(v.z,hz))
  v.sub(c).setLength(r).add(c)
  const dent=BED.top-mattressTop(v.x,v.z+mid),up=step(-hy,hy-.02,v.y)
  p.setXYZ(i,v.x,v.y+cy-.0035-dent*up-(1-up)*.03*(1-(v.x/hx)**2)+.0025*Math.sin(v.x*23)*Math.sin(v.z*19+v.x*5),v.z+mid)
 }
 g.computeVertexNormals();put(project(g,ticking,0),ticking)
 const path=[],a=hx-.012,b=hz-.012,q=.034,line=[]
 for(const [sx,sz,t] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let i=0;i<=5;i++){
  const w=(t+i/5)*pi/2;path.push([sx*(a-q)+q*Math.cos(w),sz*(b-q)+q*Math.sin(w)])
 }
 path.forEach(([x,z],i)=>{
  const [u,w]=path[(i+1)%path.length],n=Math.max(1,Math.round(Math.hypot(u-x,w-z)/.06))
  for(let j=0;j<n;j++)line.push([x+(u-x)*j/n,z+(w-z)*j/n])
 })
 for(const top of [1,0])rod(ticking,line.map(([x,z])=>[x,top?mattressTop(x,z+mid)-.0135:BED.low+.008-.03*(1-(x/hx)**2),z+mid]),.0062,7,{closed:true})
}

// Benzetimden gelen iki yüzü birleştir, dikişe ince biye koy.
function cushion(k,{nu,nv,point}){
 const h=nv/2,pos=[],uv=[],ix=[]
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){pos.push(...point(i,j));uv.push(i/(nu-1),(j%h)/(h-1)*.68+(j<h?0:.7))}
 for(let s=0;s<2;s++)for(let j=1;j<h;j++)for(let i=1;i<nu;i++){
  const e=(s*h+j)*nu+i,a=e-nu-1,b=e-1,c=e-nu
  s?ix.push(a,b,c,c,b,e):ix.push(a,c,b,c,e,b)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeVertexNormals();k.put(g,k.linen)
 const edge=[]
 for(let i=0;i<nu-1;i++)edge.push(point(i,0))
 for(let j=0;j<h-1;j++)edge.push(point(nu-1,j))
 for(let i=nu-1;i>0;i--)edge.push(point(i,h-1))
 for(let j=h-1;j>0;j--)edge.push(point(0,j))
 k.rod(k.linen,edge,.0032,6,{closed:true})
}

function record(k){
 const {rnd}=k
 return k.mat(0xcfc6ab,.95,{vertexColors:true,map:k.texture(384,512,(c,w,h)=>{
  c.fillStyle='#dccfa8';c.fillRect(0,0,w,h)
  for(let i=0;i<500;i++){c.fillStyle='#6b4a1f14';c.fillRect(rnd()*w,rnd()*h,1+rnd()*4,1+rnd()*3)}
  c.fillStyle='#2b241a';c.textAlign='center';c.font='bold 24px Georgia';c.fillText('HASTA MÜŞAHEDE KÂĞIDI',w/2,42)
  c.font='17px Georgia';c.textAlign='left';c.fillText('Adı:',28,82);c.fillText('Yatak: 4',250,82);c.fillText('Giriş: 11.VIII.1957',28,112)
  // Adın üzeri kazınmış.
  for(let i=0;i<40;i++){
   c.strokeStyle=i%3?'#1b140dcc':'#efe3bdaa';c.lineWidth=1+rnd()*2
   c.beginPath();c.moveTo(66+rnd()*20,70+rnd()*15);c.lineTo(200+rnd()*28,68+rnd()*17);c.stroke()
  }
  c.strokeStyle='#9a5a4a66';c.lineWidth=1
  for(let x=28;x<=356;x+=20.5){c.beginPath();c.moveTo(x,135);c.lineTo(x,400);c.stroke()}
  for(let y=135;y<=401;y+=19){c.beginPath();c.moveTo(28,y);c.lineTo(356,y);c.stroke()}
  c.strokeStyle='#22345c';c.lineWidth=3;c.beginPath()
  ;[310,282,296,238,262,214,226,180,196,166,172,160].forEach((y,i)=>c.lineTo(38+i*20.5,y));c.stroke()
  c.font='italic 19px Georgia';c.fillStyle='#22345c';c.fillText('gece yatağında yok',30,438);c.fillText('pencere içeriden açılmış',30,466)
 })})
}

// Yatak boyundaki lambri, başucu lambası, zil düğmesi ve yatak numarası.
export function bedhead(k){
 const {slab,rod,wire,turn,disk,ring,screw,joinery,white,steel,bakelite,brass,put}=k,x0=-.04
 for(let i=0;i<14;i++){
  const x=x0+(i-6.5)*.136
  slab(joinery,x,1.445,.013+.0015*Math.sin(i*2.7),.1335,.72,.02,.0035)
  for(const y of [1.13,1.76])screw(steel,x+.04*Math.sin(i*5),y,.0235,.0045)
 }
 slab(joinery,x0,1.815,.022,1.94,.05,.044,.008);slab(joinery,x0,1.846,.029,1.98,.018,.062,.006)
 slab(joinery,x0,1.09,.019,1.94,.06,.036,.007)
 for(const s of [-1,1])slab(joinery,x0+s*.962,1.45,.019,.034,.78,.037,.007)
 // Çubuk ampul iki porselen duy arasında, arkasında eğri emaye yansıtıcı.
 const y=1.985,len=.86,curve=Array.from({length:10},(_,i)=>{const a=i*.27-.95;return [.075*Math.sin(a)-.004,.105-.095*Math.cos(a)]})
 k.fabric(white,2,curve.length,len,.24,(i,j)=>[.025+(i-.5)*len,y+curve[j][0]+.012,curve[j][1]],-.003)
 for(const s of [-1,1]){
  slab(white,.025+s*len/2,y+.004,.058,.012,.15,.112,.005)
  disk(white,.025+s*(len/2-.03),y-.008,.088,.021,.044,0,pi/2)
  slab(steel,.025+s*.3,y+.03,.006,.04,.07,.012,.003);screw(steel,.025+s*.3,y+.055,.012,.0045)
 }
 put(new T.CylinderGeometry(.0165,.0165,len-.1,16),k.warm,.025,y-.008,.088,0,0,pi/2)
 // Lambanın zinciri, bakalit zil düğmesi ve ondan sarkan kordon.
 for(let i=0;i<19;i++)ring(brass,.36,y-.07-i*.0085,.095,.0036,.0008,0,7,i%2?pi/2:0)
 turn(bakelite,.36,y-.258,.095,[[0,0],[.007,.003],[.0085,.012],[.004,.024],[0,.026]],0,0,12)
 slab(bakelite,.70,1.66,.03,.07,.105,.018,.006);disk(white,.70,1.675,.042,.013,.012,pi/2)
 wire(k.hose,[[.70,1.61,.034],[.705,1.5,.045],[.72,1.33,.05],[.715,1.13,.06],[.735,.99,.075],[.728,.9,.10]],.0032,26)
 turn(bakelite,.727,.862,.104,[[0,0],[.013,.004],[.0145,.02],[.012,.044],[.005,.056],[0,.057]],-.1,0,16)
 disk(white,-.62,1.66,.027,.052,.006,pi/2,0,30)
 const number=k.mat(0xffffff,.5,{vertexColors:true,transparent:true,map:k.texture(128,128,(c,w,h)=>{
  c.fillStyle='#1c2230';c.font='bold 118px Georgia';c.textAlign='center';c.fillText('4',w/2,h*.83)
 })})
 put(new T.PlaneGeometry(.06,.07),number,-.62,1.66,.0306)
 for(const s of [-1,1])screw(brass,-.62+s*.043,1.66,.03,.0035)
}

// Ters asılı cam serum şişesi: tel kafes, lastik tıpa, damla haznesi, kıskaç.
export function drip(k,x,z){
 const {turn,rod,wire,bend,disk,ring,slab,place,put,knob,chrome,steel,white,hose,rubber,clear,liquid,brass,bakelite}=k
 k.contact(x,z,.62,.62)
 for(let i=0;i<5;i++)place(x,z,i*2*pi/5+.3,()=>{
  rod(white,bend([[0,.135,0],[0,.125,.05],[0,.095,.235]],.05,5),t=>.0135-.004*t,9)
  caster(k,0,.226,i*1.9,.022,false,.026)
 })
 turn(white,x,.1,z,[[0,0],[.03,0],[.034,.012],[.03,.05],[.02,.066],[.0165,.12],[0,.12]],0,0,20)
 rod(white,[[x,.15,z],[x,1.17,z]],.0125,12);rod(chrome,[[x,1.15,z],[x,2.05,z]],.0085,10)
 turn(chrome,x,1.165,z,[[.0128,-.03],[.019,-.028],[.019,.014],[.013,.024],[.0086,.026]],0,0,16)
 rod(chrome,[[x+.015,1.16,z],[x+.05,1.16,z]],.004,8);knob(bakelite,x+.055,1.16,z,.012)
 const y=2.05,u=x-.134,b=1.8
 for(const s of [-1,1])rod(chrome,bend([[x,y,z],[x,y+.035,z],[x+s*.13,y+.055,z],[x+s*.155,y+.02,z],[x+s*.13,y-.004,z],[x+s*.112,y+.012,z]],.018,4),.0045,8)
 knob(chrome,x,y+.042,z,.011)
 // Şişenin dibi yukarıda, boynu aşağıda.
 turn(clear,u,b,z,[[0,.170],[.036,.170],[.044,.162],[.046,.150],[.046,.012],[.041,-.012],[.023,-.034],[.017,-.042],[.017,-.062],[.0195,-.064],[.0195,-.074]])
 turn(liquid,u,b,z,[[0,.052],[.0435,.052],[.0435,.012],[.039,-.011],[.021,-.033],[.015,-.042],[.015,-.066],[0,-.066]],0,0,24)
 turn(rubber,u,b-.074,z,[[0,-.012],[.012,-.012],[.0155,.006],[.0205,.007],[.0205,.016],[0,.016]],0,0,18)
 const label=k.mat(0xcfc5a4,.9,{vertexColors:true,map:k.texture(256,128,(c,w,h)=>{
  c.fillStyle='#d8caa0';c.fillRect(0,0,w,h);c.strokeStyle='#4a2a20';c.lineWidth=3;c.strokeRect(6,6,w-12,h-12)
  c.fillStyle='#35231c';c.textAlign='center';c.font='bold 30px Georgia';c.fillText('SERUM',w/2,46)
  c.font='18px Georgia';c.fillText('FİZYOLOJİK · 500 cc',w/2,74);c.fillText('11.VIII.1957',w/2,102)
 })})
 put(new T.CylinderGeometry(.0465,.0465,.062,20,1,true,-1.05,2.1),label,u,b+.092,z)
 for(const q of [.02,.142])ring(steel,u,b+q,z,.0485,.0014,pi/2,24)
 for(let i=0;i<4;i++){
  const a=i*pi/2+.5,p=Math.cos(a),q=Math.sin(a)
  wire(steel,[[u+.0485*p,b+.012,z+.0485*q],[u+.0488*p,b+.15,z+.0488*q],[u+.03*p,b+.19,z+.03*q],[u,b+.215,z]],.0013,12,5)
 }
 wire(steel,[[u,b+.212,z],[u+.006,b+.236,z],[u+.003,b+.252,z],[u-.009,b+.248,z]],.002,12)
 turn(clear,u,b-.165,z,[[.003,.072],[.0045,.066],[.0105,.058],[.0105,.012],[.004,.002],[.003,-.006]],0,0,14)
 rod(steel,[[u,b-.084,z],[u,b-.1,z]],.003,6)
 // Hortum yastığın yanından iner, ucu yere değmeden sallanır.
 wire(hose,[[u,b-.168,z],[u-.004,1.44,z+.004],[u+.012,1.22,z+.02],[u+.02,1.02,z+.05],[u-.012,.86,z+.11],[u-.03,.74,z+.2],[u-.01,.62,z+.265],[u+.012,.40,z+.275],[u+.016,.26,z+.268]],.0034,54,7)
 place(u+.004,z+.012,.3,()=>{slab(white,0,1.33,.002,.022,.044,.014,.004);disk(brass,0,1.333,.010,.008,.012,0,pi/2)})
 turn(chrome,u+.0165,.222,z+.267,[[0,0],[.0008,.001],[.0008,.028],[.004,.030],[.004,.042],[0,.042]],0,0,10)
}

export function eyeChart(k,x,y){
 const {slab,frame,screw,steel,joinery,rnd}=k,w=.52,h=.86
 k.wallShade(x,y-.01,.0025,w*1.35,h*1.22)
 slab(joinery,x,y,.010,w,h,.014,.002)
 k.put(new T.PlaneGeometry(w-.02,h-.02),k.mat(0xc9c5b2,.75,{vertexColors:true,map:k.texture(512,848,(c,a,b)=>{
  c.fillStyle='#d9d2b8';c.fillRect(0,0,a,b)
  for(let i=0;i<900;i++){c.fillStyle=i%2?'#6b532a12':'#ffffff14';c.beginPath();c.arc(rnd()*a,rnd()*b,rnd()**3*26,0,7);c.fill()}
  c.fillStyle='#1b1a17';c.textAlign='center'
  let v=0
  for(const [t,s] of [['E',190],['B U',118],['R A D A',84],['K İ M S E',62],['K A L M A D I',46],['P E N C E R E Y E',32],['B A K M A',23]]){
   v+=s*.86+20;c.font=`bold ${s}px Arial`;c.fillText(t,a/2,v)
  }
  c.font='15px Georgia';c.fillText('Beş metreden okunur · Revir 1954',a/2,b-24)
 })}),x,y,.0176)
 frame(steel,x,y,0,w-.02,h-.02,[[0,.012],[0,.022],[.012,.024],[.016,.02],[.016,.004]])
 for(const s of [-1,1])for(const t of [-1,1])screw(steel,x+s*(w/2-.004),y+t*(h/2-.004),.0245,.005)
}
