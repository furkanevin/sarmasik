import * as T from 'three'
import {mergeGeometries} from './batches.js'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {ARM,bone,smin,wave,polygonise,JOINT,handTorch} from './hand-torch.js'

// Amcanın toplu tabancası: altı yuvalı, 1930'lardan kalma, mavisi yer yer solmuş. Aynı örgü hem
// çekmecede hem elde. Yerel eksen: namlu -z'ye bakar, namlunun ortası y=0, topun arkası z=0.
// Gövde, top, horoz ve tetik ayrı döner; topta kalan fişeklerin dipleri arkadan görünür.
const {sin,cos,abs,max,min,sqrt,hypot,PI}=Math
const mix=(a,b,t)=>a+(b-a)*t,sat=t=>min(1,max(0,t)),step=(a,b,t)=>{t=sat((t-a)/(b-a));return t*t*(3-2*t)}
export const MUZZLE=.162
const AXIS=-.0125,DRUM=[.0405,.0183],RING=.0116,HAMMER=[-.0125,-.014],TRIGGER=[.0135,-.0375]
// Renk köşede taşınır: koyu mavi çelik, kenarlarda açığa çıkmış demir.
const BLUE=[.017,.021,.029],BARE=[.17,.162,.148],IRON=[.115,.112,.106],BRASS=[.46,.29,.095],WOOD=[.115,.042,.017],BLACK=[.004,.004,.005]
const worn=(t,a=BLUE,b=BARE)=>a.map((v,i)=>mix(v,b[i],sat(t)))
function paint(g,f){
 const p=g.attributes.position,n=g.attributes.normal,c=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++)c.set(typeof f==='function'?f(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)):f,i*3)
 g.setAttribute('color',new T.BufferAttribute(c,3));return g
}
// Yüzey: at(i,j) → [x,y,z,ton]. Boydaki dikişte normaller birleşir.
function surf(N,M,at,color,{closed=false,crease:hard=0}={}){
 const pos=[],uv=[],tone=[],ix=[]
 for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
  const [x,y,z,t=0,u=j/M,v=i/N]=at(i,j);pos.push(x,y,z);uv.push(u,v);tone.push(t)
  if(i&&j){const q=i*(M+1)+j,b=q-M-1;ix.push(b-1,b,q,b-1,q,q-1)}
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
 const c=[];for(const t of tone)c.push(...color(t));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals()
 if(closed){const n=g.attributes.normal,R=M+1,v=new T.Vector3(),w=new T.Vector3();for(let i=0;i<=N;i++){const a=i*R,b=a+M;v.fromBufferAttribute(n,a).add(w.fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)}}
 return hard?toCreasedNormals(g,hard):g
}
// Torna: profil [yarıçap, z, aşınma]; dış kenarlar kendiliğinden parlar.
function turn(profile,{n=40,color=worn,x=0,y=0}={}){
 const pts=[]
 profile.forEach((p,i)=>{
  const a=profile[i-1],b=profile[i+1];let k=0
  if(a&&b){const ux=p[0]-a[0],uy=p[1]-a[1],vx=b[0]-p[0],vy=b[1]-p[1];k=(ux*vy-uy*vx)/(hypot(ux,uy)*hypot(vx,vy)||1)}
  const t=p[2]??(k<-.2?.75*-k:0),e=.00045,l=a?hypot(p[0]-a[0],p[1]-a[1]):0,r=b?hypot(b[0]-p[0],b[1]-p[1]):0
  if(l>3*e)pts.push([mix(p[0],a[0],e/l),mix(p[1],a[1],e/l),p[2]??0]);pts.push([p[0],p[1],t]);if(r>3*e)pts.push([mix(p[0],b[0],e/r),mix(p[1],b[1],e/r),p[2]??0])
 })
 return surf(pts.length-1,n,(i,j)=>{const a=j/n*2*PI,[r,z,t]=pts[i];return [x+r*cos(a),y+r*sin(a),z,t]},color,{closed:true,crease:.55})
}
// Yan görünüş: u ileri (-z), v yukarı. x boyunca kalınlık; pahlar aşınır.
function slab(points,width,{bevel=.0011,x=0,holes=[],color=worn,wear=.4,segments=2}={}){
 const s=new T.Shape(points.map(p=>new T.Vector2(...p)));for(const h of holes)s.holes.push(new T.Path(h.map(p=>new T.Vector2(...p))))
 const g=new T.ExtrudeGeometry(s,{depth:width-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:segments,curveSegments:10})
 g.translate(0,0,bevel-width/2).rotateY(PI/2).translate(x,0,0)
 paint(g,(a,b,c,nx)=>color(abs(nx)>.12&&abs(nx)<.97?wear:0));return toCreasedNormals(g,.62)
}
const spline=(pts,n)=>new T.CatmullRomCurve3(pts.map(([u,v])=>new T.Vector3(u,v,0)),false,'centripetal').getPoints(n).map(p=>[p.x,p.y])
const merge=l=>{for(const g of l){if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));for(const k of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(k))g.deleteAttribute(k)}return l.length>1?mergeGeometries(l):l[0]}
const ball=(r,x,y,z,color,[a=1,b=1,c=1]=[])=>paint(new T.SphereGeometry(r,14,10).scale(a,b,c).translate(x,y,z),color)
const plate=(w,h,d,x,y,z,color=worn(0),rx=0)=>paint(new T.BoxGeometry(w,h,d).rotateX(rx).translate(x,y,z),color)
// Yarıklı vida: başı yan yüzeye oturur.
const screw=(s,u,v,r=.0026,x=.0083)=>[paint(new T.CylinderGeometry(r*.92,r,.0008,18).rotateZ(-s*PI/2).translate(s*(x+.0003),v,-u),worn(.5)),paint(new T.BoxGeometry(.0002,r*1.7,r*.3).rotateX(u*400).translate(s*(x+.00072),v,-u),BLACK)]

// Kabzanın ön ve arka çizgisi (u,v): el de buna sarılır.
const BACK=[[-.0135,-.0035],[-.022,-.0068],[-.0325,-.0145],[-.0405,-.0265],[-.0445,-.042],[-.0495,-.062],[-.0565,-.084],[-.0635,-.106]]
const FRONT=[[-.0085,-.050],[-.0125,-.0585],[-.0175,-.070],[-.0235,-.084],[-.0285,-.0965],[-.0335,-.1115]]

let built
export function revolverParts(){
 if(built)return built
 const body={mavi:[],celik:[],agac:[],kara:[]},drum={mavi:[],kara:[],celik:[]}
 // Namlu: uca doğru incelir, ağzı yuvarlatılmış, içi gerçekten boş.
 body.mavi.push(turn([[.0049,-MUZZLE+.004,0],[.0051,-MUZZLE+.0006,.6],[.0062,-MUZZLE,.9],[.0072,-MUZZLE+.0008,1],[.0077,-MUZZLE+.0022,.55],[.0078,-MUZZLE+.012,.12],[.0082,-.100],[.0089,-.058],[.0092,-.0535],[.0106,-.0525],[.0106,-.0445],[.006,-.0445]],{n:48}))
 body.kara.push(paint(new T.CylinderGeometry(.005,.005,.05,24,1,true).rotateX(PI/2).translate(0,0,-MUZZLE+.027).scale(-1,1,1),BLACK),paint(new T.CircleGeometry(.005,20).rotateY(PI).translate(0,0,-MUZZLE+.045),BLACK))
 // Arpacık: yarım ay, tabanı namluya oturur.
 body.mavi.push(slab([[.128,.0068],...Array.from({length:13},(_,i)=>{const a=PI*(1-i/12);return [.1425+.0125*cos(a),.0082+.0088*sin(a)]}),[.157,.0068]],.0026,{bevel:.0005,wear:.7}))
 body.mavi.push(plate(.0048,.0026,.033,0,.0082,-.1425))
 // Çubuk ve namlunun altındaki yuvası
 body.celik.push(turn([[0,-.1125,.4],[.0034,-.112,.5],[.0036,-.1105],[.0036,-.103],[.003,-.102],[.003,-.0445]],{n:20,y:AXIS,color:t=>worn(.35+t,BLUE,BARE)}))
 body.mavi.push(slab([[.1105,-.0065],[.1255,-.0065],[.1205,-.0145],[.1165,-.0172],[.1115,-.0172]],.0075,{bevel:.0009}))

 // Çerçeve: üst köprü, topun penceresi, arka siper, kabza demiri. Topun iki yanı açıktır.
 const outline=[[.0525,.0108],[.0495,.0128],[.012,.0142],[-.0035,.0146],[-.0062,.0118],[-.0078,.0035],...spline(BACK,34),[-.0612,-.1128],[-.0365,-.1148],...spline(FRONT,24).reverse(),[-.0075,-.0445],[-.001,-.0405],[.012,-.0392],[.043,-.0382],[.0508,-.0345],[.0532,-.028],[.0532,-.0215],[.0535,.004]]
 const window_=[[.0428,.0074],[.0428,-.0318],[-.0002,-.0318],[-.0002,.0074]]
 body.mavi.push(slab(outline,.0165,{bevel:.0013,holes:[window_]}))
 // Siperin iki yana taşan dar yuvarlağı: fişek diplerinin yarısı arkadan açıkta kalır.
 body.mavi.push(turn([[0,.0003],[.0092,.0003],[.0102,.0009],[.0102,.0048],[.0088,.0062],[0,.0062]],{n:36,y:AXIS+.002}))
 // Gez: üst köprüdeki oluk
 body.kara.push(plate(.0026,.0006,.03,0,.0144,-.012,BLACK,-.012))
 // Yan kapağın çizgisi ve vidaları, top mandalı
 for(const s of [-1,1])for(const [u,v,r] of [[-.004,-.0372,.0026],[.0465,-.0338,.0024],[-.0225,-.0215,.0028]]){const [a,b]=screw(s,u,v,r);body.celik.push(a);body.kara.push(b)}
 body.celik.push(slab([[-.0215,-.0035],[-.0125,-.0018],[-.0095,-.0065],[-.0115,-.0105],[-.0195,-.0112],[-.0228,-.0078]],.0036,{bevel:.0007,x:-.0098,color:t=>worn(.25+t)}))
 // Tetik korkuluğu: yassı lama, arkası ön kabzaya karışır.
 {const o=spline([[-.0085,-.0525],[-.004,-.0615],[.006,-.0672],[.0205,-.0675],[.033,-.0625],[.0415,-.0515],[.0452,-.0385]],44),q=o.map(([u,v],i)=>{const a=o[max(0,i-1)],b=o[min(o.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1]),k=.0027+.0012*(1-min(1,i/9));return [u-(b[1]-a[1])/l*k,v+(b[0]-a[0])/l*k]})
  body.mavi.push(slab([...o,...q.reverse()],.0078,{bevel:.0009,wear:.45}))}
 // Dipteki halka
 body.celik.push(turn([[0,.0,.3],[.0042,.0004],[.0042,.0022],[.0024,.003],[.0024,.0056],[0,.006]],{n:18,color:t=>worn(.4+t)}).rotateX(PI/2).translate(0,-.1132,.0485))
 body.celik.push(paint(new T.TorusGeometry(.0068,.0011,8,26).rotateY(.5).rotateX(.35).translate(0,-.1255,.0505),worn(.55)))

 // Ceviz kabza: iki yanak, ortasında pirinç göbekli vida, baklava dilimi işleme (doku).
 const back=new T.CatmullRomCurve3(BACK.slice(3).map(([u,v])=>new T.Vector3(u,v,0))),front=new T.CatmullRomCurve3(FRONT.map(([u,v])=>new T.Vector3(u,v,0))),a=new T.Vector3(),b=new T.Vector3()
 for(const s of [-1,1]){
  const N=44,M=30
  body.agac.push(surf(N,M,(i,j)=>{
   const t=i/N,k=s>0?j/M:1-j/M;back.getPoint(mix(.02,.965,t),a);front.getPoint(mix(.05,.965,t),b)
   // Üst ucu yuvarlak: yanak baştan daralarak başlar.
   const c=.5+(k-.5)*(.93-.0*t)*sqrt(1-(1-min(1,t/.13))**2*.92),e=abs(2*k-1),h=(.0052+.0016*sin(t*PI*.9+.35)+.0012*t*t)*(1-e**3.2)**.6*min(1,sqrt(max(0,(1-t)/.045)),sqrt(t/.05+.05))
   return [s*(.0079+h),mix(b.y,a.y,c),-mix(b.x,a.x,c),.5*e**6,k,t]
  },t=>worn(t,WOOD,[.045,.018,.009])))
  body.celik.push(paint(new T.CylinderGeometry(.0042,.0044,.0012,22).rotateZ(-s*PI/2).translate(s*.0146,-.0705,.0335),BRASS))
  body.kara.push(paint(new T.BoxGeometry(.0003,.0052,.0007).rotateX(.6).translate(s*.01525,-.0705,.0335),BLACK))
 }

 // Top: altı oluk, arkada altı kilit gediği. Olukların arka ucu yuvarlaktır.
 const [L,R]=DRUM,rows=[[.0086,-L],[R-.0016,-L],[R-.0004,-L+.0008]];for(let i=0;i<=30;i++)rows.push([R,-L+.0012+(L-.0024)*i/30]);rows.push([R-.0005,-.0006],[R-.0016,0],[.0086,0])
 drum.mavi.push(surf(rows.length-1,168,(i,j)=>{
  const t=j/168*2*PI,[r,z]=rows[i],d=abs(((t-PI/6*0)/(PI/3)%1+1)%1-.5)*2,u=(1-d)*PI/6*R // oluk ekseni yuvaların arasında
  const back=-.0145,ease=z<back?1:0,round=z<back-.0056?1:sqrt(max(0,1-((z-back+.0056)/.0056)**2)),w=.0056*(z<back?round:0),dip=ease&&u<w?sqrt(max(0,w*w-u*u))*.72:0
  // Kilit gedikleri
  const n=abs((((t-PI/6)/(PI/3)%1)+1)%1-.5)*2,notch=(1-n)*PI/6*R<.0014&&z>-.0082&&z<-.0042?.0011:0
  const edge=ease&&u>w-.0006&&u<w+.0009&&r>R-.0002?.65:0
  const q=min(r,R-dip-notch);return [q*cos(t),q*sin(t),z,r<R-.0001&&r>.01?.8:notch?.2:edge]
 },worn,{closed:true,crease:.5}))
 const at=k=>[RING*cos(PI/2+k*PI/3),RING*sin(PI/2+k*PI/3)]
 for(let k=0;k<6;k++){const [x,y]=at(k);for(const [z,f] of [[.0002,0],[-L-.0002,PI]])drum.kara.push(paint(new T.CircleGeometry(.0049,22).rotateY(f).translate(x,y,z),BLACK));drum.celik.push(paint(new T.RingGeometry(.0049,.0055,22).translate(x,y,.00025),worn(.45)))}
 // Yıldız dişli
 drum.celik.push(paint(toCreasedNormals(new T.CylinderGeometry(.0052,.0056,.0022,6).rotateX(PI/2).translate(0,0,.0011),.3),worn(.6)))

 // Horoz: sırtı tırtıklı mahmuz. Tetik: hilal.
 const [hu,hv]=HAMMER,horoz=merge([slab([[-.0075,-.021],[-.0018,-.012],[-.0004,.0032],[-.0026,.0072],[-.0085,.0078],[-.0155,.0118],[-.0245,.0136],[-.0292,.0118],[-.0285,.009],[-.0215,.0076],[-.0172,.0012],[-.0168,-.018]].map(([u,v])=>[u-hu,v-hv]),.0066,{bevel:.0009,color:t=>worn(.3+t,BLUE,BARE)}),
  slab([[-.0165,.0114],[-.0245,.0138],[-.0294,.0118],[-.0287,.0092],[-.0205,.0094]].map(([u,v])=>[u-hu,v-hv]),.0102,{bevel:.001,color:t=>worn(.35+t)}),...Array.from({length:5},(_,i)=>plate(.009,.0007,.0006,0,.0128-.00012*i*i-hv+.0005,.0192+i*.0021+hu,worn(1)))])
 const [tu,tv]=TRIGGER,crescent=spline([[.0005,.004],[.0035,-.004],[.0035,-.0115],[.0068,-.0185]],16),spine=spline([[.0042,-.0198],[-.0002,-.0135],[-.0012,-.006],[-.0055,.004]],16)
 const tetik=slab([...crescent,...spine],.0068,{bevel:.0011,color:t=>worn(.4+t)})
 // Fişek dibi: kenarlı pirinç, ortasında kapsül. Boşalanın kapsülünde iğne izi vardır.
 const dip=(spent)=>merge([turn([[.0048,-.0004],[.0056,.0001],[.0056,.0008],[.0051,.0012],[.0026,.0011],[.00235,.0008],[.0022,.0011],[0,.0011]],{n:26,color:t=>worn(t*.6,spent?[.13,.092,.05]:BRASS,spent?[.2,.15,.09]:[.72,.5,.2])}),paint(new T.CircleGeometry(.0021,16).translate(0,0,.00125),spent?[.05,.03,.02]:[.42,.19,.09]),...(spent?[paint(new T.CircleGeometry(.0008,10).translate(0,0,.00135),BLACK)]:[])])
 const all=o=>Object.fromEntries(Object.entries(o).filter(([,l])=>l.length).map(([k,l])=>[k,merge(l)]))
 const dolu=dip(false),bos=dip(true);dolu.computeBoundingBox();bos.computeBoundingBox() // atılınca örgü değişir; oda elemesi kutusunu ister (visibility.js)
 return built={govde:all(body),top:all(drum),horoz,tetik,dolu,bos}
}

// mats: {mavi,celik,agac,pirinc,kara}. Dönen: grup ve oynayan yerleri.
// Altı yuvanın üçü boştur: 90°, 150° ve 210°. Sıradaki dolu yuva sağ üstten gelir.
export function revolver(mats,{held=false}={}){
 const p=revolverParts(),group=new T.Group(),drum=new T.Group(),hammer=new T.Group(),trigger=new T.Group()
 const put=(parent,g,m,name)=>{const o=new T.Mesh(g,m);o.name=(held?'Elde / ':'')+name;o.castShadow=!held&&name!=='kara';o.receiveShadow=true;if(held)o.frustumCulled=false;parent.add(o);return o}
 for(const [k,g] of Object.entries(p.govde))put(group,g,mats[k],k)
 for(const [k,g] of Object.entries(p.top))put(drum,g,mats[k],'top '+k)
 drum.position.y=AXIS;hammer.position.set(0,HAMMER[1],-HAMMER[0]);trigger.position.set(0,TRIGGER[1],-TRIGGER[0]);group.add(drum,hammer,trigger)
 put(hammer,p.horoz,mats.celik,'horoz');put(trigger,p.tetik,mats.celik,'tetik')
 const rounds=[0,1,2].map(i=>{const a=PI/2-(i+1)*PI/3,o=put(drum,p.dolu,mats.pirinc,'fişek');o.position.set(RING*cos(a),RING*sin(a),.0002);return o})
 return {group,drum,hammer,trigger,
  // n: kalan fişek. turn: topun dönüşü (yuva). cock: horoz 0-1. pull: tetik 0-1.
  set(n,turn=3-n,cock=0,pull=0){rounds.forEach((o,i)=>{o.geometry=i<3-n?p.bos:p.dolu});drum.rotation.z=turn*PI/3;hammer.rotation.x=.82*cock;trigger.rotation.x=.3*max(pull,cock*.55)}}
}

// ── Kabzadaki el ────────────────────────────────────────────────────────────────
// Sağ el olarak örülür, takan yer x'te aynalar. Boğumlar kabzanın çevresinde açı ve uzaklıkla durur.
const DOWN=[0,-.949,.316],FORE=[0,-.316,-.949],GRIP=[0,-.055,.0305],HX=.0142,HW=.0182
const on=(deg,off,s)=>{const a=deg*PI/180,x=(HX+off)*cos(a),f=(HW+off)*sin(a);return [x,GRIP[1]+DOWN[1]*s+FORE[1]*f,GRIP[2]+DOWN[2]*s+FORE[2]*f]}
const FINGERS=[
 [[.0355,-.0335,.0300],[.0285,-.0425,-.0135],[.0125,-.0495,-.0300],[-.0085,-.0500,-.0290],.0106],
 [on(-4,.0215,.0035),on(56,.0126,.0050),on(121,.0116,.0065),on(184,.0106,.0045),.0113],
 [on(-7,.0205,.0240),on(55,.0120,.0250),on(122,.0110,.0262),on(182,.0101,.0240),.0107],
 [on(-11,.0185,.0432),on(52,.0108,.0436),on(118,.0100,.0444),on(172,.0092,.0425),.0095]]
const THUMB=[[.0050,-.0530,.1080],[-.0150,-.0395,.0660],[-.0262,-.0345,.0310],[-.0235,-.0345,.0015]]
const WRIST=[.0175,-.0610,.1270],FOREARM=new T.Vector3(.27,-.37,.889).normalize()
const F=new T.Vector3(...ARM.dir).normalize(),turnTo=new T.Quaternion().setFromUnitVectors(FOREARM,F),turnBack=turnTo.clone().invert()
// Elin kendi ekseni (fener elinin ön koluyla aynı) → tabancanın ekseni
export const GRASP=new T.Matrix4().compose(new T.Vector3(...ARM.at).applyQuaternion(turnBack).negate().add(new T.Vector3(...WRIST)),turnBack,new T.Vector3(1,1,1))
const M=GRASP.elements
const fingers=FINGERS.map(([a,b,c,d,r])=>[[...a,...b,r*1.12,r*1.02],[...b,...c,r*1.02,r*.95],[...c,...d,r*.95,r*.82]])
const CARPAL=[[.0205,-.0490,.1150],[.0235,-.0565,.1175],[.0215,-.0650,.1190],[.0155,-.0720,.1190]]
const palm=[...FINGERS.map(([a],i)=>[...a,...CARPAL[i],.0134-.0006*i,.0148]),
 // Kabzanın arkasına ve sağ yanağına oturan ayalar
 [.0060,-.0560,.0700,.0100,-.0640,.1080,.0165,.0172],[.0190,-.0760,.0560,.0170,-.0750,.1100,.0140,.0150],[.0240,-.0500,.0500,.0200,-.0560,.1050,.0130,.0150]]
const thumb=[[...THUMB[0],...THUMB[1],.0180,.0150],[...THUMB[1],...THUMB[2],.0139,.0122],[...THUMB[2],...THUMB[3],.0122,.0094]]
// Başparmakla işaret parmağı arası: kabzanın sırtına dayanır.
const web=[[-.0130,-.0370,.0680,.0100,-.0290,.0640,.0118,.0100],[.0100,-.0290,.0640,.0330,-.0320,.0350,.0100,.0112],[-.0060,-.0460,.0740,.0220,-.0420,.0620,.0125,.0120]]
// Kırışığın eklemden çıkan değişmezleri bir kez hesaplanır; örgü yüz binlerce kez sorar (crease'in hızlısı).
export const fold=(a,j,b)=>{
 const l=(p,q)=>{const d=q.map((v,i)=>v-p[i]),n=hypot(...d);return d.map(v=>v/n)},u=l(a,j),v=l(j,b),t=l([0,0,0],u.map((c,i)=>c+v[i])),n=l([0,0,0],v.map((c,i)=>c-u[i]));return [...j,...t,...n]
}
export function creased(q,x,y,z){
 x-=q[0];y-=q[1];z-=q[2];const s=x*q[3]+y*q[4]+z*q[5];if(s<-.013||s>.015)return 0
 const k=step(-.0065,.006,x*q[6]+y*q[7]+z*q[8]);if(!k)return 0
 let d=0;for(const [at,w,h] of JOINT){const e=(s-at-.0012*sin(z*600+at*900))/w;d+=h*Math.exp(-e*e)}
 return d*k
}
// Kemiğin hesabı hazır hâli: başı, yönü, 1/boy², yarıçapı ve farkı. bone ile aynı sonucu bölmesiz verir.
export const lean=b=>{const x=b[3]-b[0],y=b[4]-b[1],z=b[5]-b[2];return new Float64Array([b[0],b[1],b[2],x,y,z,1/(x*x+y*y+z*z),b[6],b[7]-b[6]])}
export function limb(x,y,z,q){
 x-=q[0];y-=q[1];z-=q[2];let t=(x*q[3]+y*q[4]+z*q[5])*q[6];t=t<0?0:t>1?1:t
 x-=q[3]*t;y-=q[4]*t;z-=q[5]*t;return sqrt(x*x+y*y+z*z)-q[7]-q[8]*t
}
// Kemik öbeğini saran küre: [x,y,z,yarıçap]. Uzaktaki parmak hiç hesaplanmaz.
export const kure=list=>{const c=[0,1,2].map(i=>list.reduce((s,b)=>s+b[i]+b[i+3],0)/list.length/2);return [...c,max(...list.flatMap(b=>[hypot(b[0]-c[0],b[1]-c[1],b[2]-c[2])+b[6],hypot(b[3]-c[0],b[4]-c[1],b[5]-c[2])+b[7]]))]}
export const beyond=(q,x,y,z,d)=>{x-=q[0];y-=q[1];z-=q[2];d+=q[3];return d>0&&x*x+y*y+z*z>d*d}
const folds=[...FINGERS,THUMB].map(J=>[fold(J[0],J[1],J[2]),fold(J[1],J[2],J[3])]),balls=fingers.map(kure)
const out=(s,y)=>[ARM.at[0]+ARM.dir[0]*s,ARM.at[1]+ARM.dir[1]*s+y,ARM.at[2]+ARM.dir[2]*s]
const wrist=[-1,1].map(k=>[...out(-.012,k*.0098),...out(.062,k*.0075),.0208,.0262])
// Tabancanın elin değdiği kabası: kabza, çerçeve, korkuluk
const boxy=(x,y,z,[a,b,c],[u,v,w],r)=>{const p=abs(x-a)-u+r,q=abs(y-b)-v+r,s=abs(z-c)-w+r;const i=max(p,0),j=max(q,0),k=max(s,0);return sqrt(i*i+j*j+k*k)+min(max(p,q,s),0)-r}
function solid(x,y,z){
 const v=y-GRIP[1],w=z-GRIP[2],s=v*DOWN[1]+w*DOWN[2],f=v*FORE[1]+w*FORE[2],k=sqrt(x*x/(HX*HX)+f*f/(HW*HW))
 const grip=max((k-1)*min(HX,HW),-s-.034,s-.062)
 return min(grip,boxy(x,y,z,[0,-.018,.002],[.0083,.021,.034],.002),abs(x)<.0045?boxy(x,y,z,[0,-.066,-.018],[.0039,.0018,.02],.001):9)
}
const L={fingers:fingers.map(f=>f.map(lean)),palm:palm.map(lean),thumb:thumb.map(lean),web:web.map(lean),wrist:wrist.map(lean)}
function hand(X,Y,Z){
 const x=M[0]*X+M[4]*Y+M[8]*Z+M[12],y=M[1]*X+M[5]*Y+M[9]*Z+M[13],z=M[2]*X+M[6]*Y+M[10]*Z+M[14]
 let f=9
 for(let i=0;i<4;i++){
  if(beyond(balls[i],x,y,z,f+.004))continue
  const q=L.fingers[i];let d=smin(smin(limb(x,y,z,q[0]),limb(x,y,z,q[1]),.006),limb(x,y,z,q[2]),.005)
  if(d<.005){
   const J=FINGERS[i];d+=creased(folds[i][0],x,y,z)+.8*creased(folds[i][1],x,y,z)
   const t=J[3],u=J[2],l=sqrt((t[0]-u[0])**2+(t[1]-u[1])**2+(t[2]-u[2])**2),s=((x-u[0])*(t[0]-u[0])+(y-u[1])*(t[1]-u[1])+(z-u[2])*(t[2]-u[2]))/l
   d+=.0007*Math.exp(-(((s-.011)/.0008)**2))-.0004*step(.0105,.0125,s)
  }
  f=smin(f,d,i===1?.0018:.0032)
 }
 let p=9;for(const b of L.palm)p=smin(p,limb(x,y,z,b),.013)
 let t=smin(smin(limb(x,y,z,L.thumb[0]),limb(x,y,z,L.thumb[1]),.010),limb(x,y,z,L.thumb[2]),.006)
 if(t<.006){t+=.75*creased(folds[4][0],x,y,z)+.5*creased(folds[4][1],x,y,z)+.0007*Math.exp(-(((z-.0125)/.0008)**2))}
 for(const b of L.web)p=smin(p,limb(x,y,z,b),.016)
 let d=smin(smin(f,p,.010),t,.011)
 const s=(X-ARM.at[0])*ARM.dir[0]+(Y-ARM.at[1])*ARM.dir[1]+(Z-ARM.at[2])*ARM.dir[2]
 d=smin(d,smin(limb(X,Y,Z,L.wrist[0]),limb(X,Y,Z,L.wrist[1]),.03),.018)
 if(d<.006){
  if(s<.012&&z>-.035)d+=.00020*wave(x,y,z)*step(-.035,.01,z)*(1-step(.004,.012,s))
  if(s>-.036&&s<.012){const n=.0022*sin(Y*190+X*90)
  d+=.0015*Math.exp(-(((s+.0115+n)/.0016)**2))+.0017*Math.exp(-(((s+.0045-n*.7)/.0014)**2))+.0010*Math.exp(-(((s+.0190-n*1.4)/.0018)**2))}
  d-=.0021*step(.0005,.0018,s)*(1-step(.0205,.0218,s))
  if(s>.0218)d+=.0009*sin((s-.0218)*980)*step(.0218,.025,s)
 }
 return max(d,.0003-solid(x,y,z),s-.046) // gerisi manşetin içinde
}
// Dikiş: parmakların sırtla iç yüzü ayıran iki yanında
function seam(X,Y,Z){
 const x=M[0]*X+M[4]*Y+M[8]*Z+M[12],y=M[1]*X+M[5]*Y+M[9]*Z+M[13],z=M[2]*X+M[6]*Y+M[10]*Z+M[14]
 let best=9,value=.01
 const see=(b,v)=>{const d=bone(x,y,z,b);if(d<best){best=d;value=v}}
 fingers.forEach((f,k)=>f.forEach((b,i)=>{
  const l=(b[3]-b[0])**2+(b[4]-b[1])**2+(b[5]-b[2])**2,t=sat(((x-b[0])*(b[3]-b[0])+(y-b[1])*(b[4]-b[1])+(z-b[2])*(b[5]-b[2]))/l)
  const o=(y-mix(b[1],b[4],t))*DOWN[1]+(z-mix(b[2],b[5],t))*DOWN[2];see(b,i?abs(o)-.0076:.01)}))
 for(const b of thumb){const l=(b[3]-b[0])**2+(b[4]-b[1])**2+(b[5]-b[2])**2,t=sat(((x-b[0])*(b[3]-b[0])+(y-b[1])*(b[4]-b[1])+(z-b[2])*(b[5]-b[2]))/l);see(b,abs(x-mix(b[0],b[3],t))-.0092)}
 for(const b of [...palm,...web])see(b,.01)
 return value
}
let glove
export function gunHand(){
 if(glove)return glove
 const deri=polygonise(hand,[-.052,-.062,-.078],[.098,.066,.152],.0018,seam,(X,Y,Z)=>solid(M[0]*X+M[4]*Y+M[8]*Z+M[12],M[1]*X+M[5]*Y+M[9]*Z+M[13],M[2]*X+M[6]*Y+M[10]*Z+M[14]))
 const ao=deri.attributes.ao,c=new Float32Array(ao.count*3);for(let i=0;i<ao.count;i++)c[i*3]=c[i*3+1]=c[i*3+2]=ao.getX(i)
 deri.setAttribute('color',new T.BufferAttribute(c,3))
 return glove={deri,kumas:handTorch().kumas}
}
