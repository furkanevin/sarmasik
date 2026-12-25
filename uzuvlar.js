import * as T from 'three'
import {bone,smin,wave,crease,JOINT,polygonise,clothRadius,weave} from './hand-torch.js'
import {LEATHER,GRAIN,twill} from './held-torch.js'
import {mergeGeometries} from './batches.js'

// Bahçıvan'ın iki elindeki koyu iş eldiveni (gardener-body.js) ve yakalanışın yakın plan parçaları (yakala.js):
// oyuncunun botlu bacağı ve omzu. Aynı uzaklık alanı ve deri gölgelendiricisi bağlı ellerde de kullanılır (bound-hands.js).
const {sin,cos,abs,min,max,exp,hypot,PI}=Math,V=T.Vector3
const step=(a,b,t)=>T.MathUtils.smoothstep(t,a,b),bell=x=>exp(-x*x)
const paint=(g,f)=>{const a=g.attributes.ao,c=[];for(let i=0;i<a.count;i++)c.push(...f(i,a.getX(i)));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g}

// ── Bahçıvan'ın eldiveni ───────────────────────────────────────────────────────────
// Tek örgü, parmak kemikli: iki elinde de hep budur (gardener-body.js). Duruş değişince el değişmez, parmaklar kapanır.
// Bilek başlangıç, +z dirseğe, -z parmaklara, +y elin sırtı, +x başparmak yanı (sol el; sağ el x'te aynalanır). Ölçüler metre.
// Parmak: [kök, boy×3, yarıçap, yana açıklık]. Örgü yarı kapalı duruşta yontulur ki iki uçta da deri az gerilsin.
const PARMAK=[[[33,2,-90],[45,28,24],11.6,-.10],[[11,5,-96],[49,31,25],12,-.015],[[-11,4,-93],[45,29,25],11.5,.06],[[-31,-1,-85],[36,22,22],10.4,.15]].map(([k,l,r,s])=>({k:k.map(n=>n*.001),l:l.map(n=>n*.001),r:r*.001,s}))
const BAS={k:[.019,-.007,-.022],d:[.62,-.30,-.72],n:[.60,.74,.10],l:[.043,.033,.028],r:.0138}
// Duruşlar: dört parmak [kök, orta, uç] kapanışı (derece) ve yana açıklık; başparmak [yana, kapanış, orta, uç].
export const DURUS={
 dokum:{p:[[14,24,16],[14,24,16],[15,25,16],[17,26,16]],y:0,b:[0,0,10,14]},
 rahat:{p:[[20,30,18],[25,34,20],[29,37,22],[32,38,22]],y:-.02,b:[2,6,14,18]},
 // Uzanan el: parmaklar açık, uçları kıvrık.
 uzan:{p:[[-8,26,20],[-6,24,18],[-4,26,19],[0,30,20]],y:.10,b:[-16,-14,8,20]},
 yumruk:{p:[[66,92,52],[70,95,54],[73,95,54],[76,92,52]],y:-.03,b:[26,36,34,38]},
 kanca:{p:[[54,84,44],[58,86,46],[60,86,46],[62,84,44]],y:-.03,b:[24,30,30,30]},
 // Boğaz: parmaklar enseye dolanır, başparmak öne basar.
 bogaz:{p:[[24,44,34],[26,46,34],[30,48,36],[34,48,36]],y:.03,b:[-12,20,14,8]},
 omuz:{p:[[26,44,30],[27,46,31],[30,46,31],[34,44,30]],y:.05,b:[-10,8,20,24]},
 bilek:{p:[[44,62,40],[47,64,42],[50,64,42],[54,62,40]],y:.0,b:[14,30,28,24]},
 avuc:{p:[[-4,8,6],[-4,8,6],[-3,9,6],[-1,10,7]],y:.10,b:[-14,-6,4,8]}
}
const DER=PI/180,ucgen=new T.Euler(0,0,0,'YXZ')
// Bir duruşu 5×3 kemik açısına yazar.
export function parmaklar(out,durus,j,i){
 const D=durus;if(j<4){const a=D.p[j];return i?out.setFromEuler(ucgen.set(-a[i]*DER,0,0,'YXZ')):out.setFromEuler(ucgen.set(-a[0]*DER,PARMAK[j].s*(1+D.y*8)*max(.15,1-max(0,a[0])/80),0,'YXZ'))}
 return i?out.setFromEuler(ucgen.set(-D.b[i+1]*DER,0,0,'YXZ')):out.setFromEuler(ucgen.set(-D.b[1]*DER,D.b[0]*DER,0,'YXZ'))
}
const basCer=(()=>{const z=new V(...BAS.d).normalize().negate(),y=new V(...BAS.n);y.addScaledVector(z,-y.dot(z)).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new V().crossVectors(y,z),y,z))})()
// Kemiklerin döküm duruşu: {at, q (el ekseninde)} zinciri.
function zincir(durus){
 return [...PARMAK,BAS].map((f,j)=>{
  const q=j<4?new T.Quaternion():basCer.clone(),p=new V(...f.k),out=[],r=new T.Quaternion()
  for(let i=0;i<3;i++){q.multiply(parmaklar(r,durus,j,i));out.push({at:p.clone(),q:q.clone()});p.addScaledVector(new V(0,0,-1).applyQuaternion(q),f.l[i])}
  out.push({at:p.clone(),q:q.clone()});return out
 })
}
// Koncun kesiti: bileği sıkar, kemerden sonra açılır.
const konc=z=>[.0345+.0145*step(.034,.086,z)+.0022*bell((z-.040)/.012),.0300+.0170*step(.034,.086,z)+.0020*bell((z-.040)/.012)]
let dokum=null
export function eldiven(){
 if(dokum)return dokum
 const Z=zincir(DURUS.dokum),pts=Z.map(c=>c.map(b=>b.at.toArray())),rad=[...PARMAK,BAS].map(f=>f.r)
 const digits=pts.map(([u,v,w,t],i)=>{const r=rad[i],th=i===4;return [[...u,...v,th?.0190:r*1.10,th?.0152:r*1.02],[...v,...w,r*1.03,r*.95],[...w,...t,r*.95,r*.84]]})
 const palm=[...pts.slice(0,4).map(([u],i)=>[u[0]*.55,.002,-.012,u[0],u[1]-.001,u[2]+.004,.0190,.0145-.0006*i]),[-.017,-.008,-.022,-.026,-.010,-.070,.0170,.0140],[.016,-.010,-.028,.018,-.009,-.080,.0180,.0135],[...pts[4][1].map((n,k)=>n*.8+pts[0][0][k]*.2),...pts[0][0],.0085,.0110],[.022,-.004,-.036,.028,-.002,-.074,.0125,.0120]]
 const wrist=[-1,1].map(s=>[s*.0105,.000,-.014,s*.0120,.000,.020,.0225,.0235])
 const field=(x,y,z)=>{
  let p=9,d=9
  if(z<.03){
   for(const b of palm)p=smin(p,bone(x,y,z,b),.017)
   for(let i=0;i<5;i++){
    const [a,j,k,t]=pts[i],b=digits[i];let e=smin(smin(bone(x,y,z,b[0]),bone(x,y,z,b[1]),.007),bone(x,y,z,b[2]),.005)
    if(abs(e)<.007){const q=[x,y,z];e+=.9*crease(q,a,j,k,JOINT)+.8*crease(q,j,k,t,JOINT)
     // Boğumun sırtı kabarır; parmak ucunda dikiş
     for(const g of [j,k])e-=.0011*bell(hypot(x-g[0],y-g[1]-.006,z-g[2])/.0095)
     const l=hypot(t[0]-k[0],t[1]-k[1],t[2]-k[2]),s=((x-k[0])*(t[0]-k[0])+(y-k[1])*(t[1]-k[1])+(z-k[2])*(t[2]-k[2]))/l;e+=.0008*bell((s-.012)/.001)}
    d=smin(d,e,i===4?.012:.0022)
   }
   d=smin(d,p,.011)
  }
  if(z>-.07)d=smin(d,smin(bone(x,y,z,wrist[0]),bone(x,y,z,wrist[1]),.026),.018)
  if(z>-.004){const [rx,ry]=konc(z),l=hypot(x/rx,y/ry),c=(l-1)*min(rx,ry);d=smin(max(d,z-.018),max(c,-.004-z),.007)}
  if(abs(d)<.009){
   // Bilekte toplanan deri, elin sırtında üç pens, koncun kırışığı
   d+=.00038*wave(x*.8,y*.8,z*.8)*step(-.155,-.05,z)*(1-step(.010,.016,z)*(1-step(.034,.040,z)))+.0017*bell((z+.013+.003*sin(x*120+y*70))/.0022)+.0014*bell((z+.001+.003*sin(x*90-y*80))/.0020)
   if(y>.006&&z<-.03&&z>-.084)for(const o of [-.021,.001,.022])d+=.0012*bell((x-o-(-z-.03)*o*.35)/.0011)*bell((z+.057)/.021)
   if(z>.036)d+=.0011*sin(z*230+2.2*sin(Math.atan2(y,x)*2+z*40))*step(.036,.05,z)*(1-step(.078,.084,z))
   // Kemer: bileğin üstünden dolanan deri şerit
   d-=.0021*step(.0128,.0140,z)*(1-step(.0325,.0337,z))
   // Koncun dönük ağzı ve dikişi
   d-=.0015*step(.0785,.0800,z);d+=.0008*bell((z-.0772)/.0008)
  }
  // İçi boştur: ön kol ağzından girer.
  if(z>.045){const [rx,ry]=konc(z);d=max(d,-(hypot(x/(rx-.0034),y/(ry-.0034))-1)*min(rx,ry))}
  return max(d,z-.0865)
 }
 const seam=(x,y,z)=>{
  if(z>.03)return .02
  let best=9,cut=.02
  for(const b of digits.flat()){
   const d=bone(x,y,z,b);if(d>=best)continue;best=d
   const dx=b[3]-b[0],dy=b[4]-b[1],dz=b[5]-b[2],t=T.MathUtils.clamp(((x-b[0])*dx+(y-b[1])*dy+(z-b[2])*dz)/(dx*dx+dy*dy+dz*dz),0,1)
   cut=abs(x-b[0]-dx*t)-.80*(b[6]+(b[7]-b[6])*t)
  }
  return best<.006?cut:.02
 }
 const g=polygonise(field,[-.074,-.098,-.206],[.092,.052,.090],.003,seam,()=>9)
 const p=g.attributes.position,n=g.attributes.normal,N=p.count,si=new Uint16Array(N*4),sw=new Float32Array(N*4),c=new V(),axis=Z.map(ch=>ch.map(b=>new V(0,0,-1).applyQuaternion(b.q)))
 // Kemikler: 0 ön kol, 1 el, 2.. parmaklar (her biri üç kemik). Bilekteki geçiş ön kolun örgüsüyle aynıdır (basibos.js). Boğumda dar geçiş: parmak boru gibi değil, eklem gibi kırılır.
 for(let v=0;v<N;v++){
  c.fromBufferAttribute(p,v);const w=[]
  const kol=step(-.013,.046,c.z);if(kol>0)w.push([0,kol])
  let el=1-kol
  if(c.z<-.012){
   const near=digits.map(b=>min(bone(c.x,c.y,c.z,b[0]),bone(c.x,c.y,c.z,b[1]),bone(c.x,c.y,c.z,b[2]))),low=min(...near),own=near.map(d=>exp(-(((d-low)/.0032)**2)*1.2)),sum=own.reduce((a,b)=>a+b,0)
   for(let j=0;j<5;j++){
    const o=own[j]/sum;if(o<.02)continue
    const s=i=>axis[j][i].dot(c)-axis[j][i].dot(Z[j][i].at)
    const b0=o*(j===4?step(-.004,.022,s(0)):step(-.013,.013,s(0))),b1=step(-.0085,.0085,s(1)+.25*min(0,s(1)-s(0)*0)),b2=step(-.0075,.0075,s(2))
    if(b0<.004)continue
    el-=b0;w.push([2+j*3,b0*(1-b1)],[3+j*3,b0*b1*(1-b2)],[4+j*3,b0*b1*b2])
   }
  }
  w.push([1,max(0,el)]);w.sort((a,b)=>b[1]-a[1]);w.length=min(4,w.length);const t=w.reduce((a,b)=>a+b[1],0);w.forEach(([b,k],i)=>{si[v*4+i]=b;sw[v*4+i]=k/t})
 }
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4))
 // Toprak parmak uçlarında ve avuçta; sırtında eski kan.
 paint(g,(i,v)=>{
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),tip=step(.125,.180,-z),under=step(.15,-.55,n.getY(i)),blot=max(0,wave(x*.31+.2,y*.3,z*.27)-.2)*step(-.02,-.07,z),kemer=step(.0126,.0140,z)*(1-step(.0325,.0339,z))
  const k=v*max(.26,1-.40*tip-.26*under)*(1-.42*kemer);return [k*(1-.10*blot),k*(1-.55*min(1,blot)),k*(1-.62*min(1,blot))]
 })
 return dokum={g,Z}
}
// Kemerin tokası: küçük pirinç halka ve dil.
export function toka(){
 const c=new T.CatmullRomCurve3([[-.0075,0,-.0125],[.0075,0,-.0125],[.0095,0,-.010],[.0095,0,.010],[.0075,0,.0125],[-.0075,0,.0125],[-.0095,0,.010],[-.0095,0,-.010]].map(a=>new V(...a)),true)
 return mergeGeometries([new T.TubeGeometry(c,48,.0014,8,true),new T.CylinderGeometry(.0010,.0011,.019,8).rotateZ(PI/2).translate(.001,.0014,0)])
}

// ── Oyuncunun bacağı ───────────────────────────────────────────────────────────────
// Ayak bileği başlangıç; +z dize, -z tabana, -y ayak ucuna (sırtüstü yatarken burun yukarı bakar: çağıran döndürür).
function boot(){
 const sole=(x,u)=>{const t=T.MathUtils.clamp((u+.075)/.29,0,1);return .036+.012*sin(PI*min(1,t*1.15))-.010*t}
 // u: topuktan buruna, h: tabandan yukarı.
 const field=(x,y,z)=>{
  const u=-y,h=z+.105
  const heel=bone(x,u,h,[0,-.042,.036,0,-.030,.092,.0355,.0385]),mid=bone(x,u,h,[0,-.020,.040,0,.096,.038,.0370,.0400]),toe=bone(x*.93,u,h*1.05,[0,.098,.036,0,.170,.032,.0420,.0355]),vamp=bone(x,u,h,[0,.010,.098,0,.105,.052,.0375,.0300])
  const shaft=bone(x,u,h,[0,-.014,.085,0,-.012,.245,.0420,.0515])
  let d=smin(smin(smin(heel,mid,.026),toe,.030),smin(vamp,shaft,.034),.028)
  if(abs(d)<.012){
   // Bilekteki kırışlar, burun kapağı ve yan dikişler
   d+=.0030*bell((h-.118-.18*(u))/.0040)*step(-.01,.05,u)+.0024*bell((h-.134-.16*u)/.0034)*step(-.01,.04,u)+.0018*bell((h-.101-.22*u)/.0032)*step(.0,.05,u)
   d-=.0014*step(.128,.131,u)*step(.0,.02,h);d+=.0009*bell((u-.1265)/.0010)
   d+=.00042*wave(x*.7,u*.7,h*.7)
   // Dil ve bağcık yatağı
   const lace=abs(x)<.017&&u>.012&&h>.070?1:0;d-=.0028*lace*bell(x/.012)
  }
  d=max(d,.018-h)
  // Kauçuk taban: üstten taşar, altı dişli
  const w=sole(x,u),rim=max(abs(x)-w,-.079-u,u-.211,abs(h-.0125)-.0125),round=hypot(max(0,abs(x)-w+.02),max(0,u-.186))-.024
  const tread=.0052*step(.2,.6,sin(u*190)*(h<.006?1:0));return smin(d,max(rim,round)+tread,.0025)
 }
 const g=polygonise(field,[-.062,-.224,-.110],[.062,.092,.150],.0026,()=>.02,()=>9),p=g.attributes.position
 return paint(g,(i,v)=>{const h=p.getZ(i)+.105,rubber=1-step(.022,.028,h),mud=.72+.28*step(.03,.09,h);const k=v*mud;return rubber>.5?[k*.36,k*.36,k*.37]:[k,k*.97,k*.93]})
}
function laces(){
 const c=[],P=(x,u,h)=>new V(x,-u,h-.105)
 const rows=[[.100,.0935],[.082,.1035],[.064,.1140],[.047,.1265],[.036,.1420],[.030,.1600]]
 rows.forEach(([u,h],i)=>{const n=rows[i+1];for(const s of [-1,1])if(n)c.push(new T.TubeGeometry(new T.CatmullRomCurve3([P(s*.0195,u,h-.004),P(s*.010,u-.002,h+.0035),P(0,(u+n[0])/2,(h+n[1])/2+.0055),P(-s*.010,n[0]+.002,n[1]+.0035),P(-s*.0195,n[0],n[1]-.004)]),18,.0019,7))})
 // Çözülmüş uçlar: çekilirken savrulur.
 c.push(new T.TubeGeometry(new T.CatmullRomCurve3([P(.015,.030,.163),P(.030,.040,.176),P(.050,.046,.160),P(.057,.052,.126)]),22,.0018,7),new T.TubeGeometry(new T.CatmullRomCurve3([P(-.015,.030,.163),P(-.032,.036,.172),P(-.049,.030,.150),P(-.052,.022,.118)]),22,.0018,7))
 return c
}
// Paça: botun koncunun üstüne düşer, dize doğru genişler; kıvrımları bileğe toplanır.
function trouser(len=.50){
 const g=weave(150,64,(i,j)=>{
  const s=len*i/150,a=j/64*2*PI,low=1-step(.02,.16,s)
  let r=.060+.013*step(.05,.50,s),fold=0
  for(let k=0;k<7;k++){const at=.018+.026*k+.012*sin(k*2.3),q=sin(a+k*1.9+3*s)*.5+.5,h=(.0085-.0007*k)*q*bell((s-at-.012*sin(a*2+k))/.0085);r+=h;fold+=h/.0085}
  r+=.0035*sin(a*2+s*14)+.0022*sin(a*3-s*31)*low-.006*bell((s-.012)/.006)*low
  // Diz: kumaş yuvarlanıp kapanır, içi görünmez.
  r*=Math.sqrt(max(0,1-max(0,(s-len+.085)/.085)**2))
  return [new V(cos(a)*r*1.02,sin(a)*r*.98+.010*step(.1,.5,s),s+.088),a*.07,s,min(1,.58+.38*fold)]
 })
 return paint(g,(i,v)=>[v,v,v])
}

// Oyuncunun omzu: yakadan kola inen mont ve göğüs kamerasının askısı. Yalnız eldiven oraya inince, başını çevirdiği anda görünür.
// Sol omuz; başlangıç kameranın yeri, -x sol, +y yukarı, -z ileri.
const YOL=new T.CatmullRomCurve3([[.135,-.150,.070],[.030,-.098,.052],[-.075,-.070,.034],[-.165,-.074,.018],[-.236,-.112,.006],[-.282,-.205,-.006],[-.304,-.325,-.014]].map(p=>new V(...p)))
function shoulder(){
 const N=110,M=64,f=YOL.computeFrenetFrames(N),g=weave(N,M,(i,j)=>{
  const u=i/N,p=YOL.getPointAt(u),a=j/M*2*PI,up=new V(0,1,0),t=f.tangents[i],n=up.clone().addScaledVector(t,-up.dot(t)).normalize(),b=new V().crossVectors(t,n)
  let r=.080+.006*step(0,.3,u)-.012*step(.5,1,u),crest=0
  for(const [at,w,h,ph] of [[.34,.020,.0046,.4],[.41,.015,.0034,2.1],[.50,.016,.0052,1.2],[.57,.013,.0042,3.4],[.64,.015,.0056,.2],[.72,.014,.0046,2.6],[.81,.016,.0050,1.0]]){const q=(sin(a+ph)*.5+.5)**1.6*bell((u-at-.02*sin(a*2+ph))/w);r+=h*q;crest+=q}
  // Kolun gövdeye dikildiği çizgi
  r-=.0028*bell((u-.595)/.005);r+=.0020*bell((u-.608)/.006)
  return [p.addScaledVector(n,cos(a)*r).addScaledVector(b,sin(a)*r*.97),a*.06,u*.42,min(1,.60+.36*crest)]
 })
 return paint(g,(i,v)=>[v,v,v])
}
function strap(){
 const c=new T.CatmullRomCurve3([[-.050,-.050,.130],[-.072,.006,.075],[-.080,.013,.020],[-.078,-.022,-.040],[-.062,-.120,-.062]].map(p=>new V(...p)))
 const g=weave(60,10,(i,j)=>{const u=i/60,p=c.getPointAt(u),t=c.getTangentAt(u),x=new V(1,.12,0).addScaledVector(t,-t.x).normalize(),n=new V().crossVectors(x,t).normalize(),v=j/10*2-1;return [p.addScaledVector(x,v*.0145).addScaledVector(n,-.0016*(1-v**6)),v*.3,u*.6,.7+.3*(1-v**4)]})
 return paint(g,(i,v)=>[v,v,v])
}

// Uyluk: dizden kalçaya; kameranın altında kaybolur. İki ucu da kapalıdır.
function thigh(len=.46){
 const g=weave(90,64,(i,j)=>{
  const s=len*i/90,a=j/64*2*PI;let r=.072+.020*step(0,len,s),c=0
  for(let k=0;k<5;k++){const q=sin(a+k*2.1)*.5+.5,h=.0062*q*bell((s-.05-.034*k-.014*sin(a*2+k*1.7))/.010);r+=h;c+=h/.0062}
  r+=.003*sin(a*2+s*17);r*=Math.sqrt(max(0,1-max(0,(.075-s)/.075)**2))*Math.sqrt(max(0,1-max(0,(s-len+.05)/.05)**2))
  return [new V(cos(a)*r,sin(a)*r*.95,s),a*.08,s,min(1,.60+.34*c)]
 })
 return paint(g,(i,v)=>[v,v,v])
}

export function hide(surfaces,{color,rough=.82}){
 const m=new T.MeshStandardMaterial({color,roughness:rough,vertexColors:true}),{leather,ceil}=surfaces
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{skin:{value:leather.map},soil:{value:ceil.map}})
  const vary='varying vec3 vAt,vN0;varying float vCut;\n'
  sh.vertexShader=vary+'attribute float cut;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;vN0=normal;vCut=cut;')
  sh.fragmentShader=vary+'uniform sampler2D skin,soil;\nfloat gone(float w){return 1.-smoothstep(.35,.9,w);}\n'+sh.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\n'+LEATHER.replace('ARMAT','0.,0.,9.').replace('ARMDIR','0.,0.,1.'))
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+GRAIN)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.94,'+rough.toFixed(2)+',worn);')
 }
 return m
}

// Parçalar ilk gerektiğinde değil, ev kurulurken sırayla yontulur: yakalanış anında takılma olmasın.
export function limbs(surfaces){
 const black=hide(surfaces,{color:0x4a3426,rough:.62}),map=twill()
 const cloth=(color)=>new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:.4,side:T.DoubleSide,vertexColors:true,roughness:.95})
 const pants=cloth(0x3c4250),cord=new T.MeshStandardMaterial({color:0x8d8064,roughness:.9})
 const mesh=(g,m,name)=>{const o=new T.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;return o}
 // İki bacak aynı örgüleri paylaşır.
 let bot=null
 function leg(){
  const o=new T.Group();bot??=[boot(),trouser(),laces(),thigh()];o.name='Oyuncunun bacağı';o.add(mesh(bot[0],black,'Bot'),mesh(bot[1],pants,'Paça'));for(const g of bot[2])o.add(mesh(g,cord,'Bağcık'));o.visible=false;return o
 }
 const uyluk=()=>{const o=mesh(bot?.[3]??thigh(),pants,'Uyluk');o.visible=false;return o}
 const olive=cloth(0x565b4c),web=cloth(0x24262a)
 const omuz=()=>{const o=new T.Group();o.name='Oyuncunun omzu';o.add(mesh(shoulder(),olive,'Mont'),mesh(strap(),web,'Askı'));o.visible=false;return o}
 return {leg,uyluk,omuz,pants}
}
