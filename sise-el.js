import * as T from 'three'
import {ARM,bone,smin,wave,polygonise,handTorch} from './hand-torch.js'
import {fold,creased,kure,beyond,lean,limb} from './revolver.js'

// Şişeyi boynundan kavrayan el. Fener eli gövde boyunca yatar; burada ön kol boyna yandan gelir,
// dört parmak uzak yüzü dolanır, başparmak yakın yüzden karşılarına kapanır. Sağ el olarak örülür,
// takan yer x'te aynalar. Yerel eksen şişeninki: boyun z boyunca, gövde -z'de, ağız +z'de; +y bakana döner.
const {sin,cos,abs,max,min,sqrt,hypot,exp,PI}=Math
const mix=(a,b,t)=>a+(b-a)*t,sat=t=>min(1,max(0,t)),step=(a,b,t)=>{t=sat((t-a)/(b-a));return t*t*(3-2*t)}
// Camın dış yüzü [z, yarıçap]: defense-models.js'teki şişe profiliyle aynı.
const GLASS=[[-.235,.0368],[-.112,.0368],[-.098,.0352],[-.078,.028],[-.062,.0195],[-.048,.0162],[-.03,.0155],[.032,.0155],[.034,.0185],[.044,.0188],[.0465,.0172]]
function solid(x,y,z){
 const r=sqrt(x*x+y*y);if(z>.0465)return max(r-.0172,z-.0465)
 let i=1;while(i<GLASS.length-1&&z>GLASS[i][0])i++
 const [a,p]=GLASS[i-1],[b,q]=GLASS[i],k=min(1,abs((q-p)/(b-a)))
 // Omuzda yüzey eğik: dik uzaklık yataydakinden kısadır.
 return (r-mix(p,q,sat((z-a)/(b-a))))/sqrt(1+k*k)
}
const on=([a,d,z])=>[d*cos(a*PI/180),d*sin(a*PI/180),z]
// Boğumlar boynun çevresinde açı, uzaklık ve boydaki yer
const FINGERS=[
 [[6,.0425,-.0365],[-52,.0322,-.0405],[-112,.0312,-.0395],[-155,.0266,-.0352],.0113],
 [[2,.0438,-.0145],[-57,.0326,-.0180],[-122,.0315,-.0172],[-177,.0268,-.0132],.0116],
 [[-3,.0428,.0070],[-60,.0320,.0042],[-124,.0309,.0052],[-180,.0263,.0088],.0109],
 [[-10,.0402,.0265],[-63,.0304,.0250],[-120,.0296,.0262],[-172,.0255,.0290],.0097]
].map(f=>[...f.slice(0,4).map(on),f[4]])
const THUMB=[[.0285,.0720,.0170],[.0105,.0385,-.0050],[-.0132,.0276,-.0225],[-.0226,.0133,-.0325]]
const WRIST=new T.Vector3(.0385,.0800,.0400),FOREARM=new T.Vector3(.17,.62,.77).normalize(),WIDE=new T.Vector3(0,.55,-.83).addScaledVector(FOREARM,-FOREARM.dot(new T.Vector3(0,.55,-.83))).normalize()
// Elin kendi ekseni fener elininkiyle aynıdır: kemer, manşet ve mont kolu olduğu gibi oturur.
const F=new T.Vector3(...ARM.dir).normalize(),UP=new T.Vector3(0,1,0).addScaledVector(F,-F.y).normalize()
const frame=(f,w)=>new T.Matrix4().makeBasis(f,w,f.clone().cross(w))
const turn=frame(FOREARM,WIDE).multiply(frame(F,UP).transpose())
export const GRASP=new T.Matrix4().makeTranslation(...WRIST).multiply(turn).multiply(new T.Matrix4().makeTranslation(...ARM.at.map(v=>-v)))
const M=GRASP.elements,wristAt=(f,w,n=0)=>WRIST.clone().addScaledVector(FOREARM,f).addScaledVector(WIDE,w).add(new T.Vector3(n,0,0)).toArray()
const CARPAL=[wristAt(-.007,.0130,.002),wristAt(-.005,.0045,.004),wristAt(-.004,-.0040,.002),wristAt(-.005,-.0120,-.002)]
const fingers=FINGERS.map(([a,b,c,d,r])=>[[...a,...b,r*1.13,r*1.03],[...b,...c,r*1.03,r*.95],[...c,...d,r*.95,r*.84]])
const palm=[...FINGERS.map(([a],i)=>[...a,...CARPAL[i],.0137-.0006*i,.0145]),
 // Cama oturan ayalar: parmak dipleri, başparmak kökü, serçe parmağın altındaki yastık
 [.0285,.0050,-.0300,.0275,.0040,.0260,.0126,.0118],[.0225,.0225,-.0060,.0290,.0680,.0230,.0128,.0150],[.0240,.0170,.0240,.0320,.0620,.0420,.0120,.0145]]
const thumb=[[...THUMB[0],...THUMB[1],.0172,.0148],[...THUMB[1],...THUMB[2],.0138,.0122],[...THUMB[2],...THUMB[3],.0122,.0096]]
const folds=[...FINGERS,THUMB].map(J=>[fold(J[0],J[1],J[2]),fold(J[1],J[2],J[3])]),balls=fingers.map(kure)
const web=[[...THUMB[1],...FINGERS[0][0],.0095,.0100],[.0190,.0450,-.0020,.0380,.0200,-.0220,.0120,.0125]]
const out=(s,y)=>[ARM.at[0]+ARM.dir[0]*s,ARM.at[1]+ARM.dir[1]*s+y,ARM.at[2]+ARM.dir[2]*s]
const wrist=[-1,1].map(k=>[...out(-.012,k*.0098),...out(.062,k*.0075),.0208,.0262])
const at=(X,Y,Z)=>[M[0]*X+M[4]*Y+M[8]*Z+M[12],M[1]*X+M[5]*Y+M[9]*Z+M[13],M[2]*X+M[6]*Y+M[10]*Z+M[14]]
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
   d+=.0007*exp(-(((s-.011)/.0008)**2))-.0004*step(.0105,.0125,s)
  }
  f=smin(f,d,.0026)
 }
 let p=9;for(const b of L.palm)p=smin(p,limb(x,y,z,b),.013)
 let t=smin(smin(limb(x,y,z,L.thumb[0]),limb(x,y,z,L.thumb[1]),.010),limb(x,y,z,L.thumb[2]),.006)
 if(t<.006){
  t+=.75*creased(folds[4][0],x,y,z)+.5*creased(folds[4][1],x,y,z)
  const u=THUMB[2],v=THUMB[3],l=sqrt((v[0]-u[0])**2+(v[1]-u[1])**2+(v[2]-u[2])**2),s=((x-u[0])*(v[0]-u[0])+(y-u[1])*(v[1]-u[1])+(z-u[2])*(v[2]-u[2]))/l
  t+=.0007*exp(-(((s-.0125)/.0008)**2))
 }
 for(const b of L.web)p=smin(p,limb(x,y,z,b),.016)
 // Uçlar avuca ve birbirine değer ama kaynamaz.
 const k=step(-.008,.020,x);let d=smin(smin(f,p,.0004+.0096*k),t,.0004+.0106*k)
 const s=(X-ARM.at[0])*ARM.dir[0]+(Y-ARM.at[1])*ARM.dir[1]+(Z-ARM.at[2])*ARM.dir[2]
 d=smin(d,smin(limb(X,Y,Z,L.wrist[0]),limb(X,Y,Z,L.wrist[1]),.03),.018)
 if(d<.006){
  if(s<.012&&y>-.01)d+=.00020*wave(x,y,z)*step(-.01,.03,y)*(1-step(.004,.012,s))
  if(s>-.036&&s<.012){const n=.0022*sin(Y*190+X*90)
  d+=.0015*exp(-(((s+.0115+n)/.0016)**2))+.0017*exp(-(((s+.0045-n*.7)/.0014)**2))+.0010*exp(-(((s+.0190-n*1.4)/.0018)**2))}
  d-=.0021*step(.0005,.0018,s)*(1-step(.0205,.0218,s))
  if(s>.0218)d+=.0009*sin((s-.0218)*980)*step(.0218,.025,s)
 }
 return max(d,.0003-solid(x,y,z),s-.046)
}
const along=(b,x,y,z)=>sat(((x-b[0])*(b[3]-b[0])+(y-b[1])*(b[4]-b[1])+(z-b[2])*(b[5]-b[2]))/((b[3]-b[0])**2+(b[4]-b[1])**2+(b[5]-b[2])**2))
// Dikiş: parmakların sırtla iç yüzü ayıran iki yanında, başparmağın dış yanında
function seam(X,Y,Z){
 const [x,y,z]=at(X,Y,Z);let best=9,value=.01
 const see=(b,v)=>{const d=bone(x,y,z,b);if(d<best){best=d;value=v}}
 fingers.forEach(f=>f.forEach((b,i)=>see(b,i?abs(z-mix(b[2],b[5],along(b,x,y,z)))-.0078:.01)))
 for(const b of thumb)see(b,abs(z-mix(b[2],b[5],along(b,x,y,z)))-.0092)
 for(const b of [...palm,...web])see(b,.01)
 return value
}
// Bırakınca parmaklar açılır: aynı örgünün köşeleri boğumlardan geriye döndürülür.
function open(g){
 const o=g.clone(),p=o.attributes.position,n=o.attributes.normal,v=new T.Vector3(),m=new T.Vector3(),inverse=GRASP.clone().invert(),rot=new T.Quaternion(),c=new T.Vector3()
 const chain=(J,axis,turns)=>({J:J.map(j=>new T.Vector3(...j)),axis,turns})
 const list=[...FINGERS.map((f,i)=>chain(f.slice(0,4),new T.Vector3(0,0,1),[.30+.06*i,.88,.72])),chain(THUMB,new T.Vector3(.35,.1,1).normalize(),[.25,.1,-.15])],bones=[...fingers,thumb],rest=[...palm,...web]
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(GRASP);m.fromBufferAttribute(n,i).transformDirection(GRASP)
  let best=9,which=-1;bones.forEach((q,k)=>q.forEach(b=>{const d=bone(v.x,v.y,v.z,b);if(d<best){best=d;which=k}}))
  // Avuca ait köşe yerinde kalır; parmağın dibinde ikisi yumuşak geçer.
  let q=9;for(const b of rest)q=min(q,bone(v.x,v.y,v.z,b));const own=step(-.004,.001,q-best);if(!own)continue
  // Kıvrık parmakta avuca yakın köşe uç boğumun da önünde kalır: önceki kemiği geçmemişse o eklem onu döndürmez.
  const {J,axis,turns}=list[which],from=v.toArray()
  // Uçtan köke: her boğum kendinden ötesini döndürür, kıvrımda yumuşar.
  for(let k=2;k>=0;k--){
   const a=J[k],b=J[k+1],dir=c.copy(b).sub(a),l=dir.length(),w=step(-.007,.009,v.clone().sub(a).dot(dir)/l)*own*(k?step(.05,.55,along(bones[which][k-1],...from)):1);if(!w)continue
   // Kıvrımın önündeki boğumlar da bu dönüşü izlesin diye köşe zaten açılmış yerinde sayılır.
   rot.setFromAxisAngle(axis,turns[k]*w);v.sub(a).applyQuaternion(rot).add(a);m.applyQuaternion(rot)
  }
  v.applyMatrix4(inverse);m.transformDirection(inverse);p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,m.x,m.y,m.z)
 }
 return o
}
let glove
// {deri, acik, kumas}: kavrayan el, bırakmış el, montun kolu
export function bottleHand(){
 if(glove)return glove
 // Örgünün kutusu kemiklerden çıkar.
 const lo=[9,9,9],hi=[-9,-9,-9],back=GRASP.clone().invert(),v=new T.Vector3()
 const see=(a,r)=>a.forEach((c,i)=>{lo[i]=min(lo[i],c-r);hi[i]=max(hi[i],c+r)})
 for(const b of [...fingers.flat(),...palm,...thumb])for(const i of [0,3])see(v.set(b[i],b[i+1],b[i+2]).applyMatrix4(back).toArray(),b[6]+.006)
 for(const s of [0,.046])see(out(s,0),.040)
 const deri=polygonise(hand,lo,hi,.0022,seam,(X,Y,Z)=>solid(...at(X,Y,Z)))
 const ao=deri.attributes.ao,c=new Float32Array(ao.count*3);for(let i=0;i<ao.count;i++)c[i*3]=c[i*3+1]=c[i*3+2]=ao.getX(i)
 deri.setAttribute('color',new T.BufferAttribute(c,3))
 return glove={deri,acik:open(deri),kumas:handTorch().kumas}
}
// Sınama: camın içinde kalan köşe ve her parmağın cama en yakın yeri (m)
export function gripCheck(){
 const p=bottleHand().deri.attributes.position,near=[9,9,9,9,9,9];let inside=0
 for(let i=0;i<p.count;i++){
  const [x,y,z]=at(p.getX(i),p.getY(i),p.getZ(i)),s=solid(x,y,z);if(s<-.0002)inside++
  let best=9,k=5;[...fingers,thumb].forEach((f,j)=>f.forEach(b=>{const d=bone(x,y,z,b);if(d<best){best=d;k=j}}));for(const b of palm)if(bone(x,y,z,b)<best){best=bone(x,y,z,b);k=5}
  near[k]=min(near[k],s)
 }
 return {inside,count:p.count,near}
}
