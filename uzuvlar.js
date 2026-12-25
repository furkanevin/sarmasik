import * as T from 'three'
import {bone,smin,wave,crease,JOINT,polygonise,clothRadius,weave} from './hand-torch.js'
import {LEATHER,GRAIN,twill} from './held-torch.js'

// Yakalanışın yakın plan parçaları (yakala.js): Bahçıvan'ın kalın iş eldiveni, oyuncunun botlu bacağı.
// Aynı uzaklık alanı ve deri gölgelendiricisi bağlı ellerde de kullanılır (bound-hands.js); burada
// deri açık renk süettir, dikişi kalın, avucu ve parmak uçları toprak ve eski kanla kararmıştır.
const {sin,cos,abs,min,max,exp,hypot,PI}=Math,V=T.Vector3
const step=(a,b,t)=>T.MathUtils.smoothstep(t,a,b),bell=x=>exp(-x*x)
const paint=(g,f)=>{const a=g.attributes.ao,c=[];for(let i=0;i<a.count;i++)c.push(...f(i,a.getX(i)));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g}

// Bilek başlangıç, +z dirseğe, -z parmaklara, +y elin sırtı, +x başparmak yanı (sol el; sağ el x'te aynalanır).
// Parmaklar: kök, iki boğum, uç (mm) ve yarıçap. Kavradığı şey `core` ile anlatılır: avuç ona yaslanır, içine girmez.
const POSES={
 // Omuza inen el: avuç kumaşın üstünde, dört parmak öne sarkıp bastırır, başparmak arkada kalır.
 omuz:{core:(x,y,z)=>hypot(y+.074,(z+.075)*.62)-.062,
  f:[[[36,4,-88],[37,9,-131],[34,-14,-158],[31,-41,-164],13.4],[[13,7,-94],[13,12,-141],[11,-12,-170],[9,-42,-176],13.8],[[-11,6,-91],[-13,10,-135],[-14,-13,-163],[-14,-41,-168],13.2],[[-33,1,-82],[-38,3,-118],[-40,-17,-141],[-39,-39,-146],11.8],[[22,-6,-18],[52,-13,-42],[66,-33,-66],[62,-54,-82],15.6]]},
 // Yakayı ve askıyı yumruğunda toplar.
 yaka:{core:(x,y,z)=>hypot(y+.022,z+.118)-.0165,
  f:[[[34,14,-88],[36,8,-134],[32,-34,-139],[27,-37,-104],13.4],[[11,18,-93],[12,11,-142],[9,-35,-147],[6,-39,-108],13.8],[[-12,16,-90],[-14,9,-136],[-15,-34,-142],[-14,-38,-105],13.2],[[-33,9,-82],[-37,2,-122],[-37,-32,-128],[-34,-36,-98],11.8],[[20,-4,-16],[46,-16,-46],[42,-38,-84],[18,-49,-103],15.6]]},
 // Bileğe kenetlenen el: botun koncuna dolanır.
 bilek:{core:(x,y,z)=>hypot(y+.055,z+.098)-.050,
  f:[[[36,10,-86],[37,3,-136],[33,-52,-164],[28,-92,-140],13.4],[[13,13,-91],[13,5,-145],[10,-54,-172],[6,-96,-146],13.8],[[-11,12,-88],[-13,3,-140],[-14,-53,-168],[-14,-94,-142],13.2],[[-33,6,-80],[-37,-2,-126],[-38,-50,-151],[-36,-84,-130],11.8],[[20,-6,-16],[50,-24,-32],[56,-68,-52],[40,-98,-74],15.6]]}
}
function gauntlet(name){
 const {core,f}=POSES[name],pts=f.map(([a,b,c,d,r])=>({p:[a,b,c,d].map(q=>q.map(n=>n*.001)),r:r*.001}))
 const digits=pts.map(({p:[u,v,w,t],r},i)=>{const th=i===4;return [[...u,...v,th?.0215:r*1.12,th?.0172:r*1.03],[...v,...w,r*1.03,r*.95],[...w,...t,r*.95,r*.86]]})
 const palm=[...pts.slice(0,4).map(({p:[u]},i)=>[u[0]*.52,.004,-.012,...u,.021,.0165-.0006*i]),[-.020,-.004,-.022,-.029,-.004,-.074,.0200,.0165],[.018,-.006,-.026,.020,-.002,-.082,.0205,.0170],[...pts[4].p[1],...pts[0].p[0],.0105,.0125]]
 const wrist=[-1,1].map(s=>[s*.0125,.001,-.008,s*.0140,.003,.070,.0255,.0330])
 const field=(x,y,z)=>{
  let p=9,d=9
  for(const b of palm)p=smin(p,bone(x,y,z,b),.021)
  for(let i=0;i<5;i++){
   const [a,j,k,t]=pts[i].p,b=digits[i];let e=smin(smin(bone(x,y,z,b[0]),bone(x,y,z,b[1]),.008),bone(x,y,z,b[2]),.006)
   if(abs(e)<.007){const q=[x,y,z];e+=1.25*crease(q,a,j,k,JOINT)+crease(q,j,k,t,JOINT)
    // Parmak ucunun dikişi ve üstündeki kabarık pay
    const l=hypot(t[0]-k[0],t[1]-k[1],t[2]-k[2]),s=((x-k[0])*(t[0]-k[0])+(y-k[1])*(t[1]-k[1])+(z-k[2])*(t[2]-k[2]))/l;e+=.0009*bell((s-.012)/.0011)}
   d=smin(d,e,i===4?.014:.0028)
  }
  d=smin(d,p,.013)
  if(z>-.07)d=smin(d,smin(bone(x,y,z,wrist[0]),bone(x,y,z,wrist[1]),.030),.021)
  if(abs(d)<.009){
   d+=.00046*wave(x*.8,y*.8,z*.8)*step(-.155,-.05,z)+.0020*bell((z+.010+.003*sin(x*120+y*70))/.0024)+.0017*bell((z-.002+.003*sin(x*90-y*80))/.0021)
   // Koncun kalın ağzı: içe dönük kenar ve iki sıra dikiş
   d-=.0032*step(.052,.056,z);d+=.0009*(bell((z-.0585)/.0008)+bell((z-.0635)/.0008))
  }
  return max(d,z-.0715,-core(x,y,z))
 }
 const seam=(x,y,z)=>{
  let best=9,cut=.02
  for(const b of digits.flat()){
   const d=bone(x,y,z,b);if(d>=best)continue;best=d
   const dx=b[3]-b[0],dy=b[4]-b[1],dz=b[5]-b[2],t=T.MathUtils.clamp(((x-b[0])*dx+(y-b[1])*dy+(z-b[2])*dz)/(dx*dx+dy*dy+dz*dz),0,1)
   cut=abs(x-b[0]-dx*t)-.80*(b[6]+(b[7]-b[6])*t)
  }
  return best<.006?cut:.02
 }
 const lo=[-.074,-.118,-.196],hi=[.086,.046,.074],g=polygonise(field,lo,hi,.0021,seam,(x,y,z)=>core(x,y,z)+.002)
 // Toprak: parmak uçları ve avuç koyu, elin sırtında eski kan sıçraması.
 const p=g.attributes.position,n=g.attributes.normal
 return paint(g,(i,v)=>{
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),tip=step(.118,.168,-z),under=step(.15,-.55,n.getY(i)),blot=max(0,wave(x*.31+.2,y*.3,z*.27)-.25)*step(-.02,-.07,z)
  const dirt=1-.52*tip-.34*under,k=v*max(.2,dirt);return [k*(1-.10*blot),k*(1-.62*min(1,blot)),k*(1-.70*min(1,blot))]
 })
}

// Kol: koyu iş gömleğinin sıvanmış ağzı, altından çıkan ön kol. Eldivenin koncu bunun üstündedir.
function shirt(len=.34){
 const g=weave(96,56,(i,j)=>{
  const s=-.012+len*i/96,a=j/56*2*PI,[r,c]=clothRadius(max(0,s),a+1.1,0),k=1.05+.34*step(0,.22,s)
  return [new V(cos(a)*r*k,sin(a)*r*k*.94,s+.060),a*.05,s,min(1,.62+.36*c)]
 })
 return paint(g,(i,v)=>[v,v,v])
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
  r+=.003*sin(a*2+s*17);r*=Math.sqrt(max(0,1-max(0,(.075-s)/.075)**2))
  return [new V(cos(a)*r,sin(a)*r*.95,s),a*.08,s,min(1,.60+.34*c)]
 })
 return paint(g,(i,v)=>[v,v,v])
}

function hide(surfaces,{color,rough=.82}){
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
 const suede=hide(surfaces,{color:0xa8916a}),black=hide(surfaces,{color:0x4a3426,rough:.62}),map=twill()
 const cloth=(color)=>new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:.4,side:T.DoubleSide,vertexColors:true,roughness:.95})
 const dark=cloth(0x2c2f33),pants=cloth(0x3c4250),cord=new T.MeshStandardMaterial({color:0x8d8064,roughness:.9})
 const mesh=(g,m,name)=>{const o=new T.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;return o}
 const sleeve=shirt(),made={}
 function glove(pose,right=false){
  const o=new T.Group();o.name='Eldiven '+pose;o.add(mesh(made[pose]??=gauntlet(pose),suede,'Eldiven'),mesh(sleeve,dark,'Gömlek kolu'));if(right)o.scale.x=-1;o.visible=false;return o
 }
 function leg(){
  const o=new T.Group();o.name='Oyuncunun bacağı';o.add(mesh(boot(),black,'Bot'),mesh(trouser(),pants,'Paça'));for(const g of laces())o.add(mesh(g,cord,'Bağcık'));o.visible=false;return o
 }
 const uyluk=()=>{const o=mesh(thigh(),pants,'Uyluk');o.visible=false;return o}
 const olive=cloth(0x565b4c),web=cloth(0x24262a)
 const omuz=()=>{const o=new T.Group();o.name='Oyuncunun omzu';o.add(mesh(shoulder(),olive,'Mont'),mesh(strap(),web,'Askı'));o.visible=false;return o}
 return {glove,leg,uyluk,omuz,suede,pants,dark}
}
