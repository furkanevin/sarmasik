import * as T from 'three'
import * as sound from './sound.js'
import {limbs} from './uzuvlar.js'
import {DOORS} from './layout.js'
import {glove as mine,jacket,materials} from './bound-hands.js'

// Yakalanış sahneleri. Her birinde neden görülür, sonuç ondan doğar:
//  on     yakadan tutar, duvara çarpar, yüzünü dayar, kancanın sapıyla vurur; yerde botları gelir, göz kapanır.
//  arka   el omza iner, sıkar, savurup çevirir; iki eliyle boğazlar, ellerimiz bileğine yapışır, güç kesilir.
//  sakli  açıklıktan bakar, çekilir, kancayı beline asar; ayak bileği iki elle kavranır, iki çekişte dışarı sürüklenir; vurur.
//  cekip  ayakta saklanılan yer (paravan, perde, dolap): önünde durur, kol içeri dalar, çekip çıkarır, vurur.
//  surukle bayıldıktan sonra göz üç kez aralanır: koridor, merdiven, üst kattaki sandalye.
// Bütün hareket saniyeye bağlı çizelgelerdendir (yol, egri). Yerel eksen: r sağ, u yukarı, f onun durduğu yön; başlangıç oyuncunun ayağı.
// Gövde önce kökünden yürür (adimla tabanları yere çakar), sonra leğen, bel, göğüs, omuz ve en son el gelir (gardener-body.js, poz ve uzat).
const {sin,cos,exp,PI,min,max,abs,atan2,hypot,sign}=Math,V=T.Vector3,lerp=T.MathUtils.lerp
const step=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const EASE={io:e=>e*e*(3-2*e),in:e=>e*e*e,out:e=>1-(1-e)**3,snap:e=>1-(1-e)**5,lin:e=>e,fall:e=>e*e,cek:e=>1-(1-e)**2,back:e=>1+2.2*(e-1)**3+1.2*(e-1)**2}
// [[t,değer,geçiş]]: geçiş o anahtara varışındır.
export function yol(keys){
 return t=>{
  let i=0;while(i<keys.length&&keys[i][0]<=t)i++
  if(!i)return keys[0][1];if(i===keys.length)return keys[i-1][1]
  const [a,p]=keys[i-1],[b,q,k='io']=keys[i],e=EASE[k]((t-a)/(b-a));return Array.isArray(p)?p.map((v,j)=>v+(q[j]-v)*e):p+(q-p)*e
 }
}
// Anahtarlarda durmayan eğri: hız süreklidir, anahtarın ötesine taşmaz. 'vur': hızlanarak varır, orada kesilir.
export function egri(keys){
 const n=keys.length,dizi=Array.isArray(keys[0][1]),val=(i,c)=>dizi?keys[i][1][c]:keys[i][1],C=dizi?keys[0][1].length:1,mi=[],mo=[]
 for(let i=0;i<n;i++){mi.push([]);mo.push([])
  for(let c=0;c<C;c++){
   let m=0;const h0=i?keys[i][0]-keys[i-1][0]:0,h1=i<n-1?keys[i+1][0]-keys[i][0]:0,d0=h0?(val(i,c)-val(i-1,c))/h0:0,d1=h1?(val(i+1,c)-val(i,c))/h1:0
   if(d0*d1>0)m=3*(h0+h1)/((2*h1+h0)/d0+(h1+2*h0)/d1)
   if(keys[i][2]==='vur'){mi[i].push(2.1*d0);mo[i].push(0)}else{mi[i].push(m);mo[i].push(m)}
  }}
 const out=dizi?new Array(C):0
 return t=>{
  let i=0;while(i<n&&keys[i][0]<=t)i++
  if(!i)return keys[0][1];if(i===n)return keys[n-1][1]
  const a=i-1,h=keys[i][0]-keys[a][0],e=(t-keys[a][0])/h,e2=e*e,e3=e2*e,f=c=>(2*e3-3*e2+1)*val(a,c)+(e3-2*e2+e)*h*mo[a][c]+(3*e2-2*e3)*val(i,c)+(e3-e2)*h*mi[i][c]
  if(!dizi)return f(0);for(let c=0;c<C;c++)out[c]=f(c);return out.slice()
 }
}
// Darbe yayı: [an, [r,u,f], [pitch,yaw,roll], Hz, sönüm]. Dokunan şeyin ağırlığı frekansından okunur.
function kicks(list,t,out){
 out.fill(0)
 for(const [at,p,o,hz=5,d=7] of list){const s=t-at;if(s<0||s>2.2)continue;const w=sin(2*PI*hz*s)*exp(-d*s);for(let i=0;i<3;i++){out[i]+=p[i]*w;out[i+3]+=o[i]*w}}
 return out
}
const ADIM=.05,shake=(t,a,k=1)=>a*(sin(t*31*k)*.6+sin(t*47.3*k+1.3)*.4)

// Adım planı. kok(t) → [r,f,yaw]; taban yere basınca bir sonraki adıma dek orada kalır. Önü -f'dir (yaw 0): solu +r.
// ilk: iki tabanın sahne başındaki yeri [r,f,yaw] (sağ, sol). en: iki taban arasının yarısı. basamak(r,f): yerin yüksekliği.
export function adimla(kok,sure,{ilk=null,en=.135,esik=.15,acik=.10,yuk=.075,hiz=.34,one=null}={}){
 const h=1/60,ev=(i,t,k=0)=>{const [r,f,y]=kok(t),s=i?1:-1,o=one?.(i,t)??[0,0],e=s*(en+o[1]),b=o[0];return [r+cos(y)*e+sin(y)*b,f+sin(y)*e-cos(y)*b,y+s*acik]},A=[[],[]],son=[0,1].map(i=>ilk?.[i]??ev(i,0)),bas=son.map(p=>p.slice()),kadar=[0,0]
 let once=-1
 for(let t=0;t<sure;t+=h){
  if(kadar.some(k=>k>t))continue
  const [r0,f0]=kok(t),[r1,f1]=kok(t+.1),v=hypot(r1-r0,f1-f0)/.1,D=T.MathUtils.clamp(hiz-.06*v,.22,.42),err=[0,1].map(i=>{const p=ev(i,t+D*.6);return hypot(p[0]-son[i][0],p[1]-son[i][1])+.16*abs(p[2]-son[i][2])})
  let i=err[0]>err[1]?0:1;if(i===once&&v>.25&&err[1-i]>.4*esik)i=1-i
  if(err[i]<esik)continue
  const to=ev(i,t+D+min(.16,.35*v*D));A[i].push([t,t+D,son[i],to,min(1,hypot(to[0]-son[i][0],to[1]-son[i][1])/.35)]);son[i]=to;kadar[i]=t+D;once=i
 }
 // Tabanın o andaki hali: {r,f,yaw,air,pitch}. Önce topuk kalkar, burnun üstünde döner; topuk iner, taban yatar.
 const taban=(i,t)=>{
  let p=bas[i],q=null;for(const a of A[i]){if(t<a[0]){q=a;break}if(t<a[1]){
    const u=(t-a[0])/(a[1]-a[0]),e=u*u*(3-2*u),g=a[4];return {r:lerp(a[2][0],a[3][0],e),f:lerp(a[2][1],a[3][1],e),yaw:lerp(a[2][2],a[3][2],e),air:yuk*(.35+.65*g)*sin(PI*u)**1.2,pitch:g*(.42*(1-step(0,.45,u))-.20*step(.55,1,u)),hava:sin(PI*u)}}
   p=a[3];q=null}
  const onceki=A[i].findLast?.(a=>a[1]<=t),g0=q?q[4]*.42*step(q[0]-.10,q[0],t):0,g1=onceki?-onceki[4]*.20*(1-step(onceki[1],onceki[1]+.09,t)):0
  return {r:p[0],f:p[1],yaw:p[2],air:0,pitch:g0||g1,hava:0}
 }
 return {taban,bas:A.flatMap((l,i)=>l.map(a=>[a[1],i,a[3]])).sort((a,b)=>a[0]-b[0]),A}
}

// clear: oyuncunun, fits: onun gövdesinin sığdığı yerler.
export function yakalama({scene,cam,surfaces,face,fx,body,clear,fits=clear}){
 const kit=limbs(surfaces),bacaklar=[kit.leg(),kit.leg()],butlar=[kit.uyluk(),kit.uyluk()],[bacak]=bacaklar,[but]=butlar,omuz=kit.omuz()
 const m=materials(surfaces),biz=[-1,1].map(s=>{const o=new T.Group(),i=new T.Group();for(const [g,mat] of [[mine(s<0),m.hide],[jacket(s<0),m.fabric]]){const q=new T.Mesh(g,mat);q.frustumCulled=false;q.castShadow=q.receiveShadow=true;i.add(q)}i.scale.x=s;i.position.y=-.02;o.add(i);o.visible=false;return o})
 const props=[...bacaklar,...butlar,omuz,...biz];scene.add(...props)
 const perde=document.createElement('div');perde.id='yakala';perde.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:1'
 perde.innerHTML='<i style="position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse 74% 82% at 50% 50%,#0000 22%,#050202d9 74%,#050202 100%)"></i><i style="position:absolute;inset:0;opacity:0;background:#e9e2d4"></i><i style="position:absolute;inset:0;opacity:0;background:#020202"></i>'
 document.body.append(perde);const [bogu,flas,kara]=perde.children
 const lampWas={c:new T.Color(),i:0,d:0},F=new V(),R=new V(),O=new V(),a=new V(),b=new V(),c=new V(),x=new V(),y=new V(),z=new V(),q=new T.Quaternion(),m4=new T.Matrix4(),K=new Float32Array(6)
 let s=null,eBasili=false
 // Sürükleniş sonraki yakalanışlarda E basılı tutularak geçilir (main.js bu sırada tuşları saymaz).
 addEventListener('keydown',e=>{if(e.code==='KeyE')eBasili=true});for(const n of ['keyup','blur'])addEventListener(n,e=>{if(n==='blur'||e.code==='KeyE')eBasili=false})
 // Yerden sürükleniş düz çizgi değildir: açıklıktan çıkınca odanın boş yanına kıvrılır (s.iz: [x,z,dönüş]). bur: o andaki dönüş, dir onu kullanır.
 let bur=0
 const don=f=>{const l=s?.iz;if(!l)return 0;const i=min(l.length-1.001,max(0,f/ADIM)),k=Math.floor(i);return lerp(l[k][2],l[k+1][2],i-k)}
 function at(v,r,u,f){
  const l=s?.iz;if(!l)return v.set(O.x+R.x*r+F.x*f,O.y+u,O.z+R.z*r+F.z*f)
  const i=min(l.length-1.001,max(0,f/ADIM)),k=Math.floor(i),e=i-k,A=l[k],B=l[k+1],h=s.psi+lerp(A[2],B[2],e),d=f-i*ADIM
  return v.set(lerp(A[0],B[0],e)+cos(h)*r-sin(h)*d,O.y+u,lerp(A[1],B[1],e)-sin(h)*r-cos(h)*d)
 }
 function dir(v,r,u,f){if(!bur)return v.set(R.x*r+F.x*f,u,R.z*r+F.z*f);const h=s.psi+bur;return v.set(cos(h)*r-sin(h)*f,u,-sin(h)*r-cos(h)*f)}
 // Bizim [a,b], onun [c,d] arasında geçeceği yerler boş olana dek yol iki yana kırılır; en az dönen kazanır.
 function kivril(ac,a,b,c,d){
  let en=1e9,sec=null
  for(let i=0;i<25;i++){
   const k=(i%2?1:-1)*Math.ceil(i/2)*.12,l=[];let X=O.x,Z=O.z,bedel=abs(k)*.8
   for(let f=0;f<=d+.3;f+=ADIM){
    const h=k*step(ac-.25,ac+.75,f),q=s.psi+h;l.push([X,Z,h])
    if(f>=max(ac,a)&&f<=b&&!clear(X,Z)||f>=c&&f<=d&&!fits(X,Z))bedel+=.5
    X-=sin(q)*ADIM;Z-=cos(q)*ADIM
   }
   if(bedel<en){en=bedel;sec=l}
  }
  return sec
 }
 // Dünyadaki noktanın yerel karşılığı [r,u,f]
 const yerel=p=>{const X=p.x-O.x,Z=p.z-O.z;return [X*R.x+Z*R.z,p.y-O.y,X*F.x+Z*F.z]}
 // Onun gövdesine göre yön: dışa, yukarı, öne.
 const ondan=(v,side,o,u,n)=>{const k=side==='L'?1:-1,Y=s.yon;return dir(v,k*o*cos(Y)+n*sin(Y),u,k*o*sin(Y)-n*cos(Y))}
 // z ekseni dirseğe (ya da dize) bakan parça.
 function koy(o,p,back,up){z.copy(back).normalize();x.crossVectors(up,z).normalize();y.crossVectors(z,x);o.position.copy(p);o.quaternion.setFromRotationMatrix(m4.makeBasis(x,y,z));o.visible=true}
 const ses=(ad,p,o={})=>{const f=sound.at(ad,p,{near:.8,volume:1,...o});if(f)s.fx.push(f);return f}
 const loc=(r,u,f)=>at(new V(),r,u,f).toArray()
 // Kamera: yerel konum, sahnenin yönüne göre bakış (y sola), eğim, yatış.
 function kamera(p,[pit,ya,ro]){
  const k=s.soft?.32:1;kicks(s.vur,s.t-s.kay,K)
  // tavan: başının üstündeki eşyanın kenarı; altından çıkana dek sarsıntı onu aşırmaz.
  at(cam.position,p[0]+K[0]*k,min(s.tavan&&p[2]<s.kenar?s.tavan:9,max(.085,p[1]+K[1]*k)),p[2]+K[2]*k)
  s.yaw=s.psi+don(p[2])+ya+K[4]*k;s.pitch=pit+K[3]*k
  cam.rotation.set(s.pitch,s.yaw,(ro+K[5]*k)*(s.soft?.55:1),'YXZ');cam.updateMatrixWorld()
 }
 // Gövde. L: öne eğiliş, B: sola dönüş, Y: sola yatış (radyan; leğen, bel ve göğse dağılır), cok: çöküş (m).
 function govde({r,f,yaw=0,u=0,L=0,B=0,Y=0,cok=0,kx=0,kz=0,omuz,pay=[.22,.42,.36],topuk=null}){
  const P=s.plan,T0=s.pz,t=[0,1].map(i=>P.taban(i,T0)),kay=(t[0].hava-t[1].hava);s.yon=yaw;at(a,r,u,f)
  // Yol kıvrılsa da yüzü hep bize dönüktür.
  bur=don(f);if(s.iz){at(b,s.bizde[0],0,s.bizde[1]);const q=atan2(b.x-a.x,b.z-a.z)-s.psi;bur+=atan2(sin(q-bur),cos(q-bur))}
  const ayak=t.map((p,i)=>{at(b,p.r,p.u??0,p.f);const o={x:b.x,y:b.y,z:b.z,yaw:s.psi+(s.iz?don(p.f):0)+p.yaw,pitch:p.pitch,air:p.air};if(topuk?.[i])o.pitch=lerp(o.pitch,1.05,min(1,topuk[i]/1.05));return o})
  body.poz({yer:a.toArray(),yon:s.psi+bur+yaw,kalca:[kx+.028*kay,.955-cok-.012*abs(kay),kz-.10*L],don:[pay[0]*L,.25*B+.05*kay,-.24*Y-.05*kay],bel:[.05+pay[1]*L,.35*B-.03*kay,-.38*Y+.03*kay],gogus:[.04+pay[2]*L,.40*B-.03*kay,-.38*Y+.02*kay],omuz,ayak})
 }
 // Bir kol. n: omza göre bilek [dışa, yukarı, öne]; p: dünyada kavranan nokta, h ve l: o noktanın elin sırtına ve parmaklarına göre
 // uzaklığı. k: n'den p'ye geçiş, yay: geçişin kabarması [dışa, yukarı, öne]. d: dirsek, b: elin sırtı (onun ekseninde ya da dünyada V).
 const elYon=(parmak,sirt)=>{z.copy(parmak).negate().normalize();y.copy(sirt).addScaledVector(z,-sirt.dot(z)).normalize();x.crossVectors(y,z);return new T.Quaternion().setFromRotationMatrix(m4.makeBasis(x,y,z))},lerpA=(p,r,k)=>p.map((v,i)=>v+(r[i]-v)*k),q2=h=>1-.5*step(.16,.42,h),q4=new T.Quaternion()
 const wA=new V(),wB=new V(),pol=new V(),sr=new V(),sh=new V(),fr=new V()
 function kol(side,{n=null,p=null,k=1,h=0,l=0,d=[.7,-.6,-.2],b:B=[1,0,.1],buk=0,yan=0,yay=null,q:Q=null}){
  const o={buk,yan};ondan(pol,side,...d);B.isVector3?sr.copy(B):ondan(sr,side,...B);body.omuzYeri(side,sh)
  if(n)ondan(wA,side,...n).add(sh)
  if(Q&&p){
   // Elin yönü bellidir (döşemeye basan avuç): bilek ondan bulunur, geçerken ön kolun yönüne karışır.
   wB.copy(p);if(n&&k<1)wB.lerpVectors(wA,p,k);if(k<1){const r=body.uzat(side,wB,pol,sr,o);q4.copy(body.bones['Hand.'+side].getWorldQuaternion(q)).multiply(body.eller[side].Mg).slerp(Q,k);return body.uzat(side,wB,pol,sr,{q:q4})}
   return body.uzat(side,wB,pol,sr,{q:Q})
  }
  if(p&&k>0){
   let r;fr.copy(sh).sub(p).normalize()
   // Bileğin yeri ön kolun yönüne, o da bileğin yerine bağlıdır: dört yinelemede oturur.
   for(let i=0;i<4;i++){z.copy(fr);y.copy(sr).addScaledVector(z,-sr.dot(z)).normalize();x.crossVectors(y,z);if(buk){q.setFromAxisAngle(x,-buk);y.applyQuaternion(q);z.applyQuaternion(q)}wB.copy(p).addScaledVector(y,-h).addScaledVector(z,-l);r=body.uzat(side,wB,pol,sr,o);fr.copy(r.fore)}
   if(n&&k<1){wB.lerpVectors(wA,wB,k);if(yay){const e=sin(PI*k);wB.add(ondan(x,side,yay[0]*e,yay[1]*e,yay[2]*e))}}
  }else wB.copy(wA)
  return body.uzat(side,wB,pol,sr,o)
 }
 // Boşta sallanan kol: karşı bacakla birlikte gider.
 const BOS={d:[.45,-.10,-.9],b:[.96,.05,.25]}
 function sal(side,on=0){const t=[0,1].map(i=>s.plan.taban(i,s.pz)),fark=(t[1].f-t[0].f)*-cos(s.yon)+(t[1].r-t[0].r)*sin(s.yon);return [.085,-.49,.10+on+(side==='L'?-1:1)*.22*fark]}
 const isik=(p,i,renk=0xffdcae,d=3.2)=>{at(face.position,...p);face.color.setHex(renk);face.intensity=i;face.distance=d;face.updateMatrixWorld()}
 const cross=v=>s.was-s.kay<v&&s.t-s.kay>=v
 const opak=(e,v)=>{e.style.opacity=v<.004?'0':v.toFixed(3)}
 // Sapla vuruş: iki karelik parlama, çınlama, netliği kaçan görüntü.
 function darbe(){flas.style.opacity=s.soft?'0':'.26';s.isik=.055;s.sersem=1;fx.adapt?.(s.soft?.8:2.2);ses('y-sap',null,{volume:1});ses('y-inle',null,{volume:.8,delay:.03});ses('y-cinlama',null,{volume:.55,delay:.05});sound.duck(6,.05);sound.veil(620)}
 // Yere basan tabanın sesi plandan gelir.
 function adimlar(v=.7){for(const [t,i,p] of s.plan.bas)if(cross(t))ses('bahce-adim-'+(1+Math.floor(Math.random()*4)),loc(p[0],.05,p[1]),{near:1,volume:v})}
 const kafa=()=>cam.position,UZ=[.10,.04,.03]
 // Elimiz onun ön koluna dolanır. gel: aşağıdan yetişir, dus: gücü biter, kol boyunca kayıp düşer. cek: çekiştirme.
 const elY=new V(),disa=new V(),onk=new V()
 function tutun(o,side,gel,dus,cek){
  body.bones['Hand.'+side].getWorldPosition(elY);body.bones['Forearm.'+side].getWorldPosition(onk).sub(elY).normalize()
  ondan(disa,side,.90,-.22,.12);disa.addScaledVector(onk,-disa.dot(onk)).normalize()
  ondan(z,side,.55,-.62,.55);z.addScaledVector(onk,-.55*z.dot(onk)).normalize()
  const p=elY.clone().addScaledVector(onk,.026-.03*dus+cek).addScaledVector(disa,.050).addScaledVector(z,.085);p.addScaledVector(ondan(new V(),side,.16,-.42,.10),1-gel);p.addScaledVector(ondan(new V(),side,.05,-.62,.05),dus*dus);koy(o,p,z.clone(),disa.clone())
 }

 const SAHNE={
  // ── Önden ─────────────────────────────────────────────────────────────────────
  on:{sure:6.5,kur(){const D=s.geri;s.D=D
    // Kanca onun sağ elindedir: darbe solumuzdan gelir, baş sağa savrulur, sağ yanımıza düşeriz. Orada duvar varsa daha dik.
    let Y=0;while(Y<.30&&clear(O.x-F.x*D+R.x*(Y+.05),O.z-F.z*D+R.z*(Y+.05)))Y+=.04;s.Y=Y
    s.vur=[[.42,[0,-.02,.05],[-.10,.02,.05],6,9],...s.duvar?[[1.18,[0,.035,-.03],[.17,-.05,.07],4.6,6.5],[1.22,[.02,0,.012],[0,.05,.04],13,11]]:[[1.18,[0,.018,-.03],[.09,-.02,.03],3.4,6]],[3.30,[.05,.02,-.06],[.22,-.40,-.30],5.2,5],[4.06,[0,.06,0],[.10,-.03,.16],6,8.5]]
    s.hizli=[...abs(s.del)>.9?[[.10,.44]]:[],[.84,1.24],[3.36,4.10]]
    s.kam=egri([[0,[0,1.46,0]],[.42,[0,1.46,0]],[.74,[.01,1.50,.12]],[1.18,[0,1.515,-D],'vur'],[1.6,[0,1.455,-D]],[3.34,[0,1.46,-D]],[3.55,[.05,1.41,-D]],[4.06,[Y,.135,-D+.02],'vur'],[6.5,[Y+.01,.13,-D+.02]]])
    s.bak={p:yol([[0,s.pit0],[.40,-.03],[1.18,.10],[1.5,.0],[2.4,.035],[3.34,.05],[4.06,-.02],[6.5,.03]]),y:yol([[0,s.del],[.40,s.del*.2,'out'],[.7,0],[2.55,0],[2.95,.10],[3.32,.04],[4.06,.10],[4.8,-.06],[6.5,-.02]]),r:yol([[0,0],[1.18,.05],[1.8,-.035],[3.34,-.02],[4.06,-1.36,'in'],[4.4,-1.31],[6.5,-1.38]])}
    s.kok=egri([[0,[s.r0,s.f0,s.y0]],[.42,[.02,.80,0]],[.74,[.02,.90,0]],[1.18,[.02,.82-D,0],'vur'],[1.45,[.02,.80-D,0]],[2.0,[.02,.68-D,0]],[2.5,[.02,.69-D,0]],[3.02,[.03,.80-D,0]],[3.34,[.02,.74-D,0]],[3.8,[.0,.88-D,0]],[4.4,[Y-.24,.92-D,0]],[5.1,[Y-.20,.72-D,0]],[6.5,[Y-.20,.70-D,0]]])
    s.plan=adimla(s.kok,this.sure,{ilk:s.ilk,one:i=>i?[.09,0]:[-.11,0]})
    s.g=egri([[0,s.g0??[.30,-.15,.04]],[.42,[.44,-.38,.08]],[.74,[.06,.20,.05]],[1.0,[.42,-.16,.11]],[1.18,[.52,-.34,.09]],[1.40,[.36,-.22,.06]],[2.0,[.58,-.10,.05]],[2.5,[.56,-.12,.05]],[3.0,[.06,-.58,.05]],[3.14,[.04,-.60,.07]],[3.34,[.50,.40,.10],'vur'],[3.55,[.56,.46,.09]],[4.2,[.20,.02,.03]],[4.9,[.18,0,.04]],[5.8,[.66,-.12,.46]],[6.5,[.70,-.14,.48]]])
    // Sağ kol: omza göre bilek, dirsek, elin sırtı. Yandan kalkar, kulak hizasında kurulur; önce dirsek iner, el arkadan gelir.
    s.sag=egri([[2.30,[.10,-.47,.16]],[2.58,[.27,-.36,.17]],[2.80,[.38,-.10,.14]],[2.98,[.32,.23,.05]],[3.09,[.27,.30,.01]],[3.20,[.23,.21,.17]],[3.34,[.08,.04,.40],'vur'],[3.46,[-.06,-.16,.40]],[3.8,[.02,-.40,.26]],[4.4,[.09,-.48,.14]]])
    s.dir=egri([[2.30,[.45,-.10,-.9]],[2.62,[.85,-.15,-.5]],[2.85,[.95,-.35,.05]],[3.06,[.92,-.35,.20]],[3.22,[.75,-.62,.25]],[3.34,[.55,-.82,.05]],[3.6,[.6,-.4,-.6]],[4.4,[.45,-.10,-.9]]])
    s.srt=egri([[2.30,[.96,.05,.25]],[2.8,[.85,.40,-.2]],[3.05,[.90,.05,-.42]],[3.34,[.96,.22,.10]],[3.8,[.94,.1,.3]],[4.4,[.96,.05,.25]]])},
   oyna(t){const D=s.D,[L,B,cok]=s.g(t),[kr,cu,kf]=s.kam(t),kok=s.kok(t)
    if(cross(.40)){ses('y-kavra',null);ses('y-omuz',null,{volume:.45});ses('y-irkil',null,{volume:.9,delay:.04})}
    if(cross(.66))ses('y-savur',loc(0,.1,-.2),{volume:.8});if(cross(1.15)){if(s.duvar){ses('y-duvar',null,{volume:1});sound.duck(2.4,.1)}else ses('y-kavra',null,{volume:.7,rate:.86})}
    if(cross(1.52))ses('bahce-kokla-2',loc(0,1.5,.3-D),{near:.6,volume:.9});if(cross(2.12))ses(s.tekrar?'bahce-soluk-3':'bahce-kulak-1',loc(0,1.5,.3-D),{near:.7,volume:1})
    if(cross(3.295))darbe();if(cross(4.02)){ses('y-dusus',null,{volume:1});ses('y-omuz',null,{volume:.55,delay:.03})}
    if(t<1.2||t>3.4)adimlar(t>3?.9:.6)
    const tr=(t>.5&&t<3.3?1:0)*(s.soft?.3:1);kamera([kr+shake(t,.0028*tr),cu+shake(t+3,.0034*tr),kf],[s.bak.p(t)+shake(t+1,.010*tr),s.bak.y(t)+shake(t+2,.012*tr,.8),s.bak.r(t)])
    govde({r:kok[0],f:kok[1],yaw:kok[2],L,B,cok,omuz:{L:[.22*step(.1,.4,t)*(1-step(3.4,3.8,t)),.05],R:[.10*step(3.1,3.34,t),.30*step(2.6,3.05,t)*(1-step(3.2,3.5,t))]}})
    body.bak(kafa(),{yat:(s.tekrar?-.16:.14)*step(1.55,2.1,t)*(1-step(2.5,2.8,t))-.10*step(2.6,3.0,t)*(1-step(3.2,3.4,t)),pay:step(0,.25,t)})
    // Sol el: uzanır, yakayı toplar, bırakmaz; darbeden sonra açılır.
    const tut=step(s.uz0??.08,.42,t),birak=step(3.40,3.80,t),uz=step(5.05,6.0,t)
    if(t<3.4)at(b,kr+.032,cu-.128+.004*sin(t*21)*tr,kf+.265);else at(b,lerp(.03,.10,birak),lerp(1.30,1.02,birak),lerp(.27,.55,birak)-D)
    if(uz>0){at(b,s.Y-.01,lerp(.55,.19,uz),lerp(.40,.17,uz)-D);kol('L',{n:lerpA(sal('L'),[.12,-.42,.22],step(0,.3,uz)),p:b,k:uz,h:-.03,l:-.09,d:lerpA([.45,-.2,-.8],[.75,-.2,.1],uz),b:ondan(new V(),'L',.96,.05,.25).lerp(dir(x,.1,.75,.6),uz)});body.parmak('L','rahat','uzan',step(0,.5,uz))}
    else{const son=step(3.46,4.1,t);kol('L',{n:sal('L',.05*(1-tut)),p:b,k:tut*(1-son),h:-.024,l:-.098,yay:t<1?UZ:null,d:[lerp(.62,.97,tut)*(1-son)+.45*son,lerp(-.52,-.14,tut)*(1-son)-.2*son,lerp(-.4,0,tut)*(1-son)-.8*son],b:son>0?ondan(new V(),'L',.96*son+.2*(1-son),.05+.9*(1-son),.25):ondan(new V(),'L',lerp(.96,.30,tut),lerp(.05,.92,tut),lerp(.25,.10,tut))})
     if(t<.34)body.parmak('L','rahat','uzan',s.uz0?1:step(.02,.26,t));else if(t<3.4)body.parmak('L','uzan','yumruk',step(.36,.47,t),3*sin(t*17)*tr);else body.parmak('L','yumruk','rahat',step(3.40,3.62,t))}
    // Sağ kol ve kanca. Darbe anında sapın ucu alnımızdadır.
    const vur=step(3.10,3.30,t)*(1-step(3.36,3.46,t));at(b,-.045,cu+.015,kf+.285);kol('R',{n:t<2.3||t>4.4?sal('R'):s.sag(t),p:b,k:vur,d:s.dir(t),b:s.srt(t),yan:-.25*step(3.0,3.13,t)*(1-step(3.2,3.34,t))+.20*step(3.24,3.34,t)*(1-step(3.4,3.7,t))})
    body.kancaKemerde(0);body.otur(s.dt,.34)
    // Fener elden kayar: önce yüzünü alttan tarar, sonra yere düşüp botlarını yalar.
    t<3.34?isik([lerp(s.uz0?.34:.42,-.40,step(.5,1.3,t)),lerp(s.uz0?1.46:1.56,1.50,step(.3,1.2,t)),lerp(.02,.10,step(.4,1.2,t))-D*step(.6,1.18,t)],(s.uz0?lerp(.22,.95,step(.75,1.15,t)):lerp(.12,.95,step(.02,.55,t)))*(1-.45*max(0,sin(t*23))*step(1.15,1.2,t)*(1-step(1.35,1.7,t))),0xffdcae,2.6):isik([s.Y-.66,.10,.20-D],1.5*step(3.7,4.08,t)*(1-.8*step(5.4,6.0,t)))
    s.goz=yol([[4.7,1.3],[5.0,.55],[5.25,.95],[5.75,.62],[5.95,.70],[6.36,0]])(t)
   }},
  // ── Arkadan ───────────────────────────────────────────────────────────────────
  // Baştaki yön oyuncunun baktığı yöndür; adam -f tarafında. Kanca bu sahnede hep belindedir: iki eli de lazım.
  // s.M: ikinci kez üst üste geldiğinde sahne aynalanır; bu kez sağ omza, sağ eliyle iner.
  arka:{sure:6.7,kur(){const M=s.M=s.tekrar?-1:1
    s.hizli=[[.52,.86],[1.48,2.18]];s.vur=[[.37,[-.03,-.075,.02],[-.13,.04,.17],3.6,5.5],[1.02,[-.006,-.022,0],[-.02,.01,.05],4,8],[2.02,[0,.02,.03],[.06,-.10,-.08],4.4,6],[2.16,[0,.03,-.02],[.12,.02,0],6,8],[2.86,[.004,.014,.022],[.055,.03,.03],3.6,5],[3.62,[-.004,.016,.020],[.060,-.035,-.03],3.6,5]].map(([a,[x,y,z],[p,q,w],...n])=>[a,[M*x,y,z],[p,M*q,M*w],...n])
    s.kam={r:yol([[0,0],[1.5,0],[1.9,.05],[6.6,.02]]),u:yol([[0,1.46],[.35,1.46],[.52,1.42],[.88,1.505],[1.46,1.50],[2.1,1.47]]),f:yol([[0,0],[.35,0],[.47,.05,'out'],[.74,.02],[1.5,0],[1.95,-.04],[6.6,-.03]])}
    s.kalk=egri([[2.1,1.47],[2.5,1.48],[3.3,1.545],[4.2,1.535],[4.9,1.42],[5.7,.98],[6.7,.60]])
    s.bak={p:yol([[0,s.pit0],[.50,s.pit0-.03],[.88,-.60,'io'],[1.44,-.56],[1.86,.0],[2.3,-.15],[3.2,-.13],[4.2,-.05],[5.4,.34],[6.6,.60]]),y:yol([[0,0],[.52,.03],[.88,1.12,'io'],[1.44,1.04],[1.56,.98],[2.02,PI+.10,'io'],[2.2,PI],[4.3,PI-.03],[6.6,PI+.18]]),r:yol([[0,0],[.40,.05],[.84,.10],[1.44,.07],[1.74,-.20],[2.02,.03],[4.2,.05],[6.4,.34]])}
    s.don=egri([[1.44,0],[1.62,.28],[1.98,2.75],[2.16,PI]])
    const kok=egri([[0,[-.04,-min(1.05,s.f0),PI]],[.42,[-.08,-.60,PI]],[1.44,[-.07,-.56,PI]],[1.72,[-.05,-.66,PI]],[2.1,[0,-.84,PI]],[2.6,[0,-.80,PI]],[3.4,[0,-.88,PI]],[3.8,[0,-.87,PI]],[4.7,[0,-.74,PI]],[5.6,[0,-.72,PI]],[6.7,[0,-.72,PI]]]);s.kok=t=>{const p=kok(t);return [M*p[0],p[1],p[2]]}
    s.plan=adimla(s.kok,this.sure,{ilk:s.ilk,one:(i,t)=>{const on=s.tekrar?!i:!!i;return t<1.5?on?[.02,0]:[-.10,0]:on?[.10,.02]:[-.18,.02]}})
    s.g=egri([[0,[.18,-.22,.03]],[.22,[.34,-.30,.05]],[.8,[.30,-.26,.04]],[1.3,[.44,-.22,.05]],[1.50,[.34,-.36,.06]],[1.78,[.18,.34,.08]],[2.14,[.30,-.02,.08]],[2.6,[.40,0,.06]],[3.4,[.24,0,.0]],[3.8,[.27,0,.0]],[4.7,[.50,0,.06]],[5.2,[.62,0,.14]],[5.8,[.82,0,.30]],[6.7,[.92,0,.42]]])
    s.guc=yol([[2.15,0],[2.6,1,'out'],[3.5,.95],[4.5,.35],[5.0,0]])},
   oyna(t){const M=s.M,EL=M>0?'L':'R',OT=M>0?'R':'L',[L,B,cok]=s.g(t),kok=s.kok(t),kr=M*s.kam.r(t),cu=t<2.1?s.kam.u(t):s.kalk(t),kf=s.kam.f(t),g=s.guc(t)
    if(cross(.35)){ses('y-omuz',loc(-.22*M,1.4,0),{volume:1});ses('y-bogaz',loc(-.22*M,1.4,0),{volume:.5,delay:.35});ses('y-irkil',null,{volume:1,delay:.10});sound.duck(5,.05)}
    if(cross(.62))ses('bahce-kulak-2',loc(-.10*M,1.5,-.24),{near:.5,volume:1});if(cross(1.62))ses('y-kavra',null,{volume:.9})
    if(cross(2.12)){ses('y-bogaz',null,{volume:1});ses('y-bogul',null,{volume:1,delay:.12})}if(cross(2.85))s.mir=ses('bahce-mirilti-7',loc(0,1.55,-.4),{near:.8,volume:.9});if(cross(3.7))ses('y-bogul',null,{volume:.7,rate:.9});if(cross(6.0))ses('y-dusus',null,{volume:.8,muffle:700});if(t>1.4)adimlar(.5)
    const tr=t>2.2?g:t<1.5&&t>.2?.35:0,ti=.0050*g;kamera([kr+shake(t,.0045*tr),cu+shake(t+3,.0050*tr),kf],[s.bak.p(t)+shake(t+1,.016*tr),M*s.bak.y(t)+shake(t+2,.020*tr,.7),M*s.bak.r(t)])
    const ger=step(2.7,3.4,t)*(1-step(4.4,5.0,t));govde({r:kok[0],f:kok[1],yaw:kok[2],L:L+.006*sin(t*23)*g,B:M*B+.01*sin(t*17)*g,cok,omuz:{[EL]:[.20+.10*ger,.10*ger],[OT]:[.20*step(1.6,2.1,t)+.10*ger,.10*ger]}})
    body.bak(kafa(),{yat:M*(t<1.5?.10*step(.4,.8,t):.17*step(2.7,3.8,t)-.10*step(4.3,5.2,t)),pay:step(0,.12,t)})
    // Omzumuz gövdemizle döner: el önce onu kendine çeker, sonra boğaza kayar.
    const th=s.don(t),sik=step(.98,1.16,t)+.5*step(1.44,1.54,t),dip=t<1.44?K[1]*.6:0,bg=step(1.74,2.10,t)
    at(b,kr-M*.180*cos(th),1.352+dip-.010*sik+.03*sin(PI*bg),-.022-.162*sin(th))
    const G=(k,v)=>at(v,kr+k*(.050+ti*sin(t*41)),cu-.128+ti*sin(t*37+k),kf-.205+.004*sin(t*29)*g)
    if(bg>0)b.lerp(G(-M,c),bg)
    const Lb=dir(new V(),.05*M,1,.42+.12*sik*(t<1.5?1:0)).normalize();if(bg>0)Lb.lerp(ondan(x,EL,.80,.58,.0),bg)
    kol(EL,{p:b.clone(),h:lerp(-.030,-.026,bg),l:-.088,buk:-.18*bg,d:[lerp(.62,.96,bg),lerp(-.72,-.12-.12*(1-ger),bg),lerp(-.25,.0,bg)],b:Lb,n:t<.42?[.10,-.36,.30]:null,k:step(0,.42,t),yay:[.03,.14,-.02]})
    if(t<1.9)body.parmak(EL,'omuz','bogaz',step(1.72,1.9,t),t<1.5?7*sik:0);else body.parmak(EL,'bogaz','bogaz',0,-10*(1-step(2.06,2.22,t))+4*g+3*sin(t*13)*g)
    // Sağ el boştur: dönerken boğazın öbür yanına gelir.
    const sg=step(1.62,2.12,t);kol(OT,{n:sal(OT,.02),p:G(M,b).clone(),k:sg,yay:[.12,.02,.0],h:-.026,l:-.088,buk:-.18*sg,d:[lerp(.45,.96,sg),lerp(-.10,-.12-.12*(1-ger),sg),lerp(-.9,.0,sg)],b:ondan(new V(),OT,lerp(.96,.80,sg),lerp(.05,.58,sg),lerp(.25,0,sg))})
    body.parmak(OT,'rahat',t<2.0?'uzan':'bogaz',t<2.0?step(1.62,1.9,t):1,t<2.0?0:-10*(1-step(2.08,2.24,t))+4*g+3*sin(t*13+1)*g)
    body.kancaKemerde(1)
    if(t<1.6){at(omuz.position,0,1.372+dip*.9-.012*sik-.006*step(.28,.35,t),0);omuz.scale.x=M;omuz.rotation.set(0,s.psi+M*th,.03*M*sik);omuz.visible=t>.3}else omuz.visible=false
    // Ellerimiz: bileklerine yapışır, çeker, gücü biter, kayıp düşer.
    for(const [i,o2] of biz.entries()){const sd=i?'L':'R';if(t<2.2||t>5.6){o2.visible=false;continue}tutun(o2,sd,step(2.2,2.62+.08*i,t),step(4.25+.18*i,5.15+.1*i,t),.010*sin(t*9.5+i)*g)}
    body.otur(s.dt,.22)
    t<1.7?isik([-.62*M,1.78,.42],.40*step(.1,.5,t),0xffdcae,2.4):isik([.36*M,1.52+.6*(cu-1.5),.02],lerp(.62,.34,step(4,5.6,t)))
    const nb=.5+.5*sin(t*7.4);s.bogul=step(2.6,5.1,t)*(.50+.30*nb*(1-step(4.7,5.7,t)))+.5*step(4.7,5.7,t);sound.veil(lerp(18000,420,step(3.1,5.1,t)**.35));fx.dream(.55*step(3.8,5.7,t),.016*step(3.7,5.3,t)*sin(t*2.2))
    s.goz=yol([[4.6,1.3],[5.05,.55],[5.3,.86],[5.8,.34],[6.05,.40],[6.5,0]])(t)
   }},
  // ── Saklandığı yerden ─────────────────────────────────────────────────────────
  // Baş yön açıklıktan odaya bakar; bacaklarımız açıklığa uzanmıştır. yer: kameranın saklı yeri (u: spot.at[1]).
  // Diz çöküp içeri bakar, çekilir ve kancayı beline asar: bileği iki eliyle tutacak. Çekerken geri geri doğrulur.
  sakli:{sure:8.7,kur(){const h=s.spot.at[1],ac=hypot(s.spot.out[0]-s.spot.at[0],s.spot.out[1]-s.spot.at[2]),B=min(.62,ac*.37),boru=s.spot.id==='F',yatak=h<.2,n=B+(ac>1.6?1.5:1.14),X=-.20*(1-step(.16,.42,h));s.h=h;s.B=B
    // Yatağın örtüsü ve deponun borusu alçaktır: altından çıkana dek kamera yerden kalkmaz.
    const alt=yatak?.125:boru?.20:max(.16,h-.02),cik=yatak?alt:boru?.21:max(.185,min(h,.34));s.yatak=yatak;if(yatak){s.tavan=.13;s.kenar=B+.14}
    s.iz=kivril(ac,B,B+1.36,B+1.30,B+2.95);s.hizli=[[3.60,4.02],[4.60,5.14]]
    s.vur=[[3.12,[0,.03,.05],[-.16,.05,.10],6.5,8],[3.66,[0,.045,.02],[.20,-.06,-.12],5,6],[4.62,[.02,.05,0],[.16,.08,.16],5.5,6],[6.02,[0,.03,0],[.09,0,.05],7,9],[8.10,[0,-.04,0],[.3,.2,.4],6,6]]
    s.kam={r:yol([[0,0],[3.6,0],[5.2,.03]]),u:yol([[0,h],[.45,alt],[2.9,alt],[3.24,yatak?alt:max(.185,alt)],[3.66,cik],[4.1,boru?.23:.33],[5.15,boru?.25:.31],[5.9,.28]]),f:yol([[0,0],[.45,B,'out'],[2.5,B],[3.05,B-.02],[3.6,B],[4.02,B+.45,'out'],[4.58,B+.48],[5.15,B+1.30,'cek'],[6.0,B+1.36]])}
    s.bak={p:yol([[0,s.pit0],[.5,.03],[2.3,.05],[2.7,-.02],[3.1,-.02],[3.30,-.16,'snap'],[3.62,-.10],[4.02,.06,'out'],[4.56,.0],[5.15,.16,'out'],[6.0,.18],[6.8,.62],[7.7,.80],[8.14,.72]]),y:yol([[0,s.del],[.5,0],[2.4,0],[2.75,.14],[3.05,-.10],[3.26,0,'snap'],[4.2,.05],[4.55,.40],[5.1,-.02],[6.8,.04],[8.0,.03]]),r:yol([[0,0],[3.2,.05],[4.02,-.10],[4.6,.14],[5.2,-.06],[6.8,.05],[8.0,.10]])}
    // Bacağımız: ayak bileğinin yeri. Kameradan bir metre ötede, açıklığın ağzında.
    s.ayak={r:yol([[0,X*.5],[3.6,X*.5],[5.15,-.02],[6.02,.0],[6.14,.06]]),u:yol([[0,.115],[3.15,.115],[3.5,.18],[4.1,.42,'out'],[4.6,.38],[5.15,.52,'cek'],[5.94,.49],[6.10,.115,'fall']]),f:yol([[0,B+.86],[3.6,B+.84],[4.02,B+1.46,'out'],[4.58,B+1.46],[5.15,B+2.34,'cek'],[5.94,B+2.36],[6.10,B+2.32]])}
    const al=boru?0:step(.16,.42,h),q=1-.26*al,az=1-.25*al
    s.kok=egri([[0,[s.r0,s.f0,s.y0]],[.45,[X,n,0]],[2.2,[X,n,0]],[2.75,[X*.8,n+.12,0]],[3.02,[X*.6,B+1.30,0]],[3.58,[X*.6,B+1.33,0]],[4.06,[X*.3,B+2.02,0]],[4.56,[0,B+2.03,0]],[5.20,[0,B+2.92,0]],[5.95,[0,B+2.92,0]],[6.95,[-.04,B+2.12,0]],[8.7,[-.04,B+2.06,0]]])
    s.plan=adimla(s.kok,this.sure,{ilk:s.ilk,hiz:.30,one:(i,t)=>t<3.5?i?[.20,.03]:[-.12,.02]:t<5.9?i?[.10,.03]:[-.12,.03]:i?[.12,0]:[-.20,.02]})
    s.g=egri([[0,[1.0,0,.32]],[.5,[2.04*q,0,.60*az]],[1.1,[2.12*q,.05,.61*az]],[2.05,[2.10*q,.04,.61*az]],[2.5,[1.35,-.10,.50]],[2.9,[1.40,-.10,.51]],[3.08,[1.74,-.05,.56]],[3.55,[1.62,0,.54]],[4.06,[.80,0,.20]],[4.56,[1.02,0,.28]],[5.20,[.62,0,.12]],[5.90,[.80,0,.16]],[6.3,[.34,-.10,.05]],[6.95,[.60,-.10,.14]],[7.55,[1.0,-.42,.32]],[7.80,[.96,-.52,.31]],[8.12,[1.42,.30,.38],'vur'],[8.7,[1.46,.34,.39]]])
    s.sag=egri([[6.95,[.12,-.42,.20]],[7.25,[.34,-.22,.20]],[7.50,[.38,.10,.14]],[7.78,[.30,.28,.04]],[7.95,[.24,.21,.16]],[8.12,[.08,-.02,.40],'vur'],[8.7,[.06,-.10,.40]]])},
   oyna(t){const h=s.h,kr=s.kam.r(t),cu=s.kam.u(t),kf=s.kam.f(t),[L,Bu,cok]=s.g(t),kok=s.kok(t)
    if(cross(.02))ses('bahce-soluk-3',loc(0,h+.2,1.1),{near:.8,volume:.9});if(cross(1.05))ses('bahce-kokla-1',loc(0,h,.95),{near:.7,volume:.9});if(cross(2.12))ses('y-cizme',loc(0,.1,1.4),{near:1,volume:.5})
    if(cross(2.45))ses('y-sindir',null,{volume:.55});if(cross(3.10)){ses('y-bilek',loc(.1,.15,.9),{volume:1});ses('y-irkil',null,{volume:1,delay:.04});sound.duck(6,.05)}
    if(cross(3.58)){ses('y-cek-1',null,{volume:1});ses('y-cekil',null,{volume:.9})}if(cross(4.59))ses('y-cek-2',null,{volume:1})
    if(cross(6.05))ses('y-birak',loc(.1,.05,2.3),{volume:1});if(cross(6.42))ses('bahce-kanca',loc(-.2,.9,s.B+2.8),{near:1,volume:.6});if(cross(7.3))ses('bahce-kulak-1',loc(0,1.4,2.0),{near:1,volume:.8});if(cross(8.08))darbe();if(t>3.2)adimlar(.8)
    const tr=t<3.0?.3:t<6?1:.5;kamera([kr+shake(t,.0040*tr),cu+shake(t+3,.0038*tr),kf],[s.bak.p(t)+shake(t+1,.010*tr),s.bak.y(t)+shake(t+2,.010*tr,.8),s.bak.r(t)])
    // Çekilince ayağımızı toplamaya çalışırız: bacak açıklığa kayar, onu gören el oraya iner.
    const gir=1-step(2.28,2.82,t),ayak=[s.ayak.r(t)+1.08*gir+.018*sin(t*19)*step(3.2,3.3,t)*(1-step(5.95,6.02,t)),s.ayak.u(t),s.ayak.f(t)-.30*gir]
    // Bilekten dize: diz kameranın önünde ve altında kalır.
    s.bizde=[kr,kf];bur=don(kf);at(b,...ayak);{const L=.50,k=step(3.6,4,t),du=(s.yatak?.075:.085)+.07*k-ayak[1],dr=lerp(.30,.17,k);at(z,ayak[0]+dr,ayak[1]+du,ayak[2]-Math.sqrt(max(.0125,L*L-du*du-dr*dr))).sub(b)}dir(y,0,-1,-.30);koy(bacak,b,z.clone(),y.clone());bacak.visible=t>2.26
    // Uyluk dizden, kameranın altındaki kalçaya gider.
    a.copy(bacak.position).addScaledVector(z.set(0,0,1).applyQuaternion(bacak.quaternion),.515);at(b,lerp(.27,.15,step(3.6,4,t)),max(.04,cu-.25),kf-.10);z.copy(b).sub(a);const ul=z.length();koy(but,a,z.clone(),dir(new V(),0,1,.1));but.scale.z=max(.4,ul/.46);but.visible=bacak.visible
    const diz=step(0,.35,t)*(1-step(3.62,3.86,t)),cek=step(3.58,3.8,t)*(1-step(5.94,6.1,t)),zor=.012*sin(t*21)*cek
    govde({r:kok[0],f:kok[1],yaw:kok[2],L:L+zor+.014*sin(t*2.6)*(1-step(2.0,2.4,t)),B:Bu,cok,topuk:[1.05*diz||null,null],omuz:{L:[.24*step(2.9,3.1,t),0],R:[.24*step(2.9,3.3,t),.18*step(7.3,7.8,t)*(1-step(8.0,8.12,t))]}})
    const kok2=v=>exp(-(((t-v)/.11)**2)),koku=kok2(1.12)+kok2(1.38)+.7*kok2(1.62),yuz=step(.35,.9,t)*(1-step(2.05,2.45,t))
    // Donuk durmaz: burnunu üç kez çeker, başını ağır ağır yere yatırır.
    body.bak(t>2.3&&t<6?at(c,ayak[0],ayak[1]+.25,lerp(kf,ayak[2],.5)):kafa(),{yat:(s.tekrar&&!s.yatak?-1:1)*(.50+.22*step(.8,2.0,t))*yuz-.12*step(6.9,7.6,t),pitch:-.075*koku*yuz,yaw:.06*sin(t*1.7)*yuz,pay:step(0,.25,t),geri:t<2.6?1.6:1.05})
    // İki el de bacağın üstünde: sol eli bileğin üstünden, sağ eli ayağın sırtından tutar.
    const yer=1-step(2.05,2.45,t),sol=step(2.98,3.12,t)*(1-step(5.95,6.22,t)),sag=step(3.22,3.46,t)*(1-step(5.95,6.22,t))
    if(t<2.75){at(b,kok[0]+.25,.050,kok[1]-lerp(.62,.52,1-q2(h)));kol('L',{n:[.06,-.40,.26],p:b,k:yer*step(.05,.4,t),q:elYon(dir(new V(),-.25,-.05,-1),dir(new V(),0,1,0)),d:[.85,.25,.35],b:[.1,1,.1]});body.parmak('L','rahat','avuc',yer)}
    else{const g=step(6.55,7.1,t);at(b,ayak[0]+.012,ayak[1]+.062,ayak[2]-.075);const tut=max(sol,0);if(g>0){at(b,kr+.05,cu-.10,kf+.24);kol('L',{n:sal('L'),p:b,k:g,h:-.024,l:-.098,d:lerpA(BOS.d,[.92,-.10,.05],g),b:ondan(new V(),'L',...BOS.b).lerp(dir(x,.15,.95,.2),g)});body.parmak('L','rahat','yumruk',step(6.9,7.12,t))}
     else{kol('L',{n:lerpA([.05,-.38,.30],sal('L'),step(6.0,6.4,t)),p:b,k:tut,yay:t<3.2?[.04,.10,.02]:null,h:-.044,l:-.080,buk:.10,d:lerpA([.85,-.35,.15],BOS.d,step(6.0,6.45,t)),b:dir(new V(),.42,.86,.30).lerp(ondan(x,'L',...BOS.b),step(6.0,6.45,t))});body.parmak('L',t<3.6?'uzan':'rahat','bilek',t<3.6?step(3.02,3.14,t):1-step(5.94,6.1,t),5*cek+3*sin(t*15)*cek)}}
    {const al=step(6.20,6.48,t)*(1-step(6.54,6.90,t)),as=step(2.30,2.62,t)*(1-step(2.78,3.18,t))
     if(t<3.2){at(b,kok[0]-.44,.115,kok[1]-.40);const n=[.20,-.40,.22];body.uzatma=0;if(as>0)kol('R',{n,p:body.kemer(c),k:as,h:-.02,l:-.09,d:[.75,.10,-.65],b:[.96,.05,.25]});else kol('R',{n,p:b,k:yer*step(.05,.4,t),h:-.02,l:-.09,d:[.85,.2,-.2],b:[.96,.15,.1]});body.parmak('R','kanca','rahat',step(2.70,2.86,t))}
     else if(t<6.22){at(b,ayak[0]-.030,ayak[1]+.150,ayak[2]+.052);kol('R',{n:lerpA([.20,-.40,.22],[.10,-.46,.18],step(5.9,6.2,t)),p:b,k:sag,yay:t<3.5?[.05,.08,0]:null,h:-.040,l:-.082,buk:.08,d:lerpA([.88,-.30,.12],[.80,.05,-.50],step(5.9,6.2,t)),b:dir(new V(),-.46,.80,.42).lerp(ondan(x,'R',.96,.05,.25),step(5.9,6.2,t))});body.parmak('R','uzan',t<5.6?'bilek':'bilek',step(3.30,3.44,t)*(1-step(5.94,6.08,t)),5*cek+3*sin(t*14+2)*cek)}
     else if(t<6.95){kol('R',{n:lerpA([.10,-.46,.18],[.12,-.42,.20],step(6.5,6.95,t)),p:body.kemer(c),k:al,h:-.02,l:-.09,d:lerpA([.88,-.30,.12],[.80,.05,-.50],step(5.9,6.2,t)),b:dir(new V(),-.46,.80,.42).lerp(ondan(x,'R',.96,.05,.25),step(5.9,6.2,t))});body.parmak('R','uzan','kanca',step(6.38,6.52,t))}
     else{const v=step(7.80,8.12,t);at(b,kr-.05,cu+.125,kf+.235);kol('R',{n:s.sag(t),p:b,k:v,d:lerpA([.80,.05,-.50],[.85,-.45,.20],step(6.95,7.6,t)),b:lerpA([.96,.05,.25],[.94,.10,-.15],step(6.95,7.7,t))});body.parmak('R','kanca')}}
    body.kancaKemerde(step(2.66,2.80,t)*(1-step(6.46,6.56,t)));body.otur(s.dt,.4)
    // Tutunma: sol elimiz döşemeye yapışır, ikinci çekişte tırnaklarıyla kayar.
    bur=don(kf);const bs=biz[0];if(t>3.92&&t<5.35){const k=step(3.92,4.14,t),kay=step(4.60,5.1,t);at(b,-.27+.012*sin(t*23)*(1-kay),lerp(.30,.062,k),lerp(kf+.10,s.B+.90,k)+.16*kay);at(a,-.33,cu-.14,kf-.30);z.copy(a).sub(b);dir(y,0,1,.35);koy(bs,b,z.clone(),y.clone())}else bs.visible=false
    bur=0
    t<3.0?isik([.55,h+.10,s.B-.05],.16*step(.3,.8,t)*(1-step(2.0,2.5,t)),0xdfe4e6,1.8):isik([lerp(.55,-.72,step(6.0,6.9,t)),lerp(.62,.50,step(6.0,6.9,t)),kf+lerp(.30,.05,step(6.0,6.9,t))],.75*step(3.04,3.2,t),0xffdcae,3.0)
    s.goz=1.3
   }},
  // ── Çekip çıkarır ─────────────────────────────────────────────────────────────
  // Paravan, perde, dolap: önünde durur, eğilir, aralıktan tek gözüyle içeri bakar; bir an çekilir, sonra kolu içeri dalar.
  // Gerisi önden yakalanıştır, duvar yerine dışarı çekiş.
  cekip:{sure:9.5,kur(){const S0=s.spot,ac=hypot(S0.out[0]-S0.at[0],S0.out[1]-S0.at[2]),bas=[s.r0,s.f0,s.y0],ilk=s.ilk;s.geri=-min(.95,ac)
    // Aralığın yeri: paravanda yırtık (sağda), dolapta ızgara, perdede kenar. [sağ, yükseklik farkı]
    const h=S0.at[1],[dr,du]=S0.id==='B3'||S0.id==='B5'?[.335,.03]:S0.door!==undefined?[.02,.02]:[.20,.02];s.goz0=[dr,h+du]
    s.on2=egri([[0,bas],[.9,[dr,max(.86,min(bas[1],1.0)),0]],[1.3,[dr,.76,0]],[2.30,[dr,.74,0]],[2.72,[dr-.12,1.0,0]],[3.0,[.05,.98,0]]]);s.plan1=adimla(s.on2,3.05,{ilk,one:i=>i?[.05,0]:[-.10,0]})
    const son=[0,1].map(i=>{const p=s.plan1.taban(i,3.04);return [p.r,p.f,p.yaw]});s.duvar=false;Object.assign(s,{r0:.05,f0:.98,y0:0,ilk:son,uz0:-.24,g0:[.36,-.25,.03]});SAHNE.on.kur();s.plan2=s.plan;s.kay=3.0;const on=s.kam;s.kam=t=>{const p=on(t);return [p[0],lerp(h,p[1],step(.2,.9,t)),p[2]]}
    // Örgünün içinden geçtiği an (T .95) karanlıktadır; perde merceği siler, dolabın kapağı zaten açıktır.
    const pano=S0.id==='B3'||S0.id==='B5';s.karart=pano?[.66,.80,1.03,1.18]:S0.door===undefined?[.26,.38,.68,.84]:null;s.gecis=pano?.92:S0.door===undefined?.52:.80
    s.cokme=egri([[0,0],[.75,0],[1.3,1],[2.30,1],[2.72,.06],[3.0,0]]);s.yat=yol([[0,0],[1.1,0],[1.6,.16],[2.2,.10],[2.6,0]])},
   oyna(t){const T=t-s.kay
    if(T<0){s.plan=s.plan1;s.pz=t;const o=s.on2(t),k=step(2.80,3.0,t),c1=s.cokme(t),duy=v=>s.was<v&&t>=v,ind=max(0,1.545-s.goz0[1])*c1
     if(duy(.05))ses('y-cizme',loc(-.2,.1,s.f0),{near:1,volume:.6});if(duy(1.0))ses('bahce-soluk-3',loc(s.goz0[0],s.goz0[1],.6),{near:.6,volume:.8});if(duy(1.75))ses('bahce-yutkun-1',loc(s.goz0[0],s.goz0[1],.6),{near:.5,volume:.8});if(duy(2.25))ses('bahce-tut-1',loc(s.goz0[0],s.goz0[1],.6),{near:.6,volume:1})
     // Gözü aralığa tam oturur: kalan fark her karede kapanır.
     const D=s.duz??=[0,0,0];govde({r:o[0]+D[0]*c1,f:o[1]+D[2]*c1,yaw:o[2],L:.10+.46*c1+.26*k,B:-.25*k,cok:max(0,ind*.74-D[1]*c1)+.03,omuz:{L:[0,.05]}})
     body.bak(at(c,0,s.spot.at[1],0),{yat:s.yat(t),pay:step(.1,.5,t)})
     kol('R',{n:sal('R',.03),d:BOS.d,b:BOS.b});at(b,.032,s.spot.at[1]-.128,.265)
     const tut=step(2.76,3.42,t);kol('L',{n:sal('L',.05*(1-tut)),p:b,k:tut,yay:UZ,h:-.024,l:-.098,d:[lerp(.62,.97,tut),lerp(-.52,-.14,tut),lerp(-.4,0,tut)],b:ondan(new V(),'L',lerp(.96,.30,tut),lerp(.05,.92,tut),lerp(.25,.10,tut))});body.parmak('L','rahat','uzan',step(2.7,2.95,t));body.parmak('R','kanca');body.kancaKemerde(0);body.otur(s.dt,.4)
     if(c1>.3){const e=body.eye(new V()),g=.22;a.copy(e).sub(O);D[0]+=g*(s.goz0[0]*1.0-.028-(a.x*R.x+a.z*R.z));D[1]+=g*(s.goz0[1]-.034-a.y);D[2]+=g*(.56-(a.x*F.x+a.z*F.z))}
     // Bakışımız göze kayar; o çekilince nefesimizi tutup aralığa bakarız.
     const by=-.62*atan2(s.goz0[0],.72)*step(.9,1.6,t)*(1-step(2.8,3.0,t));kamera([shake(t,.0022),s.spot.at[1]+shake(t+3,.0022),0],[lerp(s.pit0,.02,step(0,.6,t)),s.del*(1-step(0,.6,t))+by+shake(t,.006),0]);isik([s.goz0[0]*.86,s.goz0[1]+.05,.405],.085*step(1.0,1.6,t)*(1-step(2.25,2.6,t)),0xe6dcc8,1.2);s.goz=1.3;return
    }
    s.plan=s.plan2;SAHNE.on.oyna(T);if(cross(s.gecis))ses(s.spot.door===undefined?'sakla-cik':'dolap-sac-ac',null,{volume:.9});const q=s.karart;s.ort=q?step(q[0],q[1],T)*(1-step(q[2],q[3],T)):0
   }},
  // ── Sürükleniş ────────────────────────────────────────────────────────────────
  // Baygınken göz üç kez aralanır; her aralanış evin gerçek bir yeridir, arası karanlık ve yalnız ses. Bölümler sıraya girer:
  //  yol      iki ayak bileğimizi kalçasında tutmuş, sırtı bize dönük, öne eğik çekiyor. Başımız ilk eşikte sarsılır.
  //  merdiven basamak basamak yukarı; bir an durup omzunun üstünden bize bakar.
  //  oda      sandalyeye bastırır, diz çöker, bileğimize ip dolar.
  surukle:{sure:0,kur(){
    const hepsi=[];hepsi.push(['yol',esikBul(s.yol,s.kapali)],['merdiven'],['oda'])
    // İlkinde üçü de, sonra ikisi değişerek.
    const sira=!s.kez||hepsi.length<3?hepsi:hepsi.filter((_,i)=>i!==[1,2,0][s.kez%3]);s.bolum=[];let t=s.soft?.35:.7
    for(const [ad,ek] of sira){const b={ad,ek,bas:t,...BOLUM[ad],kuruldu:false};b.sure=BOLUM[ad].sure*(s.soft?.8:1);t+=b.sure+(s.soft?.45:.85);s.bolum.push(b)}
    this.sure=t-(s.soft?.25:.5);s.cek=0;s.mirilti=false},
   oyna(t){
    // Karanlıkta yalnız kumaşın tahtaya sürtünmesi, kalp ve onun mırıltısı.
    if(s.kez>0&&eBasili&&(s.tut=(s.tut??0)+s.dt)>.5)s.gec=true;else if(!eBasili)s.tut=0
    if(s.gec){s.goz=s.perde=0;s.perde=1;gizle();s.t=max(t,this.sure-.05);return}
    const b=s.bolum.find((b,i)=>t<b.bas+b.sure+.02),T=b?t-b.bas:0,acik=!!b&&T>=0
    if((s.kalpte=(s.kalpte??.2)-s.dt)<=0){s.kalpte=1.12;ses('kalp',null,{volume:.55})}
    if(b&&b.ad!=='oda'){
     if((s.cek-=s.dt)<=0&&!b.sus?.(T)){s.cek=b.ad==='yol'?2.1:9;ses(b.ad==='yol'?'y-cek-1':'y-merdiven',null,{volume:b.ad==='yol'?.75:.95,muffle:2400})}
     if(!s.mirilti&&t>.3){s.mirilti=true;s.ezgi=sound.voice('bahce-mirilti-'+(2+Math.floor(Math.random()*6)),{volume:.62,muffle:1500,near:2.4});if(s.ezgi)s.fx.push(s.ezgi)}
    }
    if(!b||!acik){s.goz=0;s.perde=1;sound.veil(520);if(b&&s.son!==b){s.son=b;s.cek=0;if(b.ad==='oda'){s.ezgi?.stop?.();ses('y-cizme',null,{volume:.5,muffle:1400})}};gizle();return}
    if(!b.kuruldu){b.kuruldu=true;s.pz=0;b.kur(b);body.blend();body.otur(1,.01)}
    const once=s.was;s.pz=T;s.was=once-b.bas;const tt=s.t;s.t=T;b.oyna(T,b);s.t=tt;s.was=once
    const u=T/b.sure,g=yol(b.goz)(u);s.goz=s.soft?1.1*step(0,.12,u)*(1-step(.86,1,u)):g;s.perde=s.goz<.03?1:0
    fx.dream((s.soft?.05:.075)*(1-.45*(b.net?.(T)??0))+(s.soft?.1:.34)*(1-step(0,.30,u))+.30*step(.80,1,u),(s.soft?0:1)*(.0032+.012*(1-step(0,.4,u)))*(1+.4*sin(t*2.1)));sound.veil(lerp(620,3400,step(0,.3,u)*(1-step(.8,1,u))))
   }}
 }
 function gizle(){body.group.visible=false;for(const o of props)o.visible=false}
 // Yeni yer: başlangıç noktası, yükseklik ve bakış yönü.
 function cerceve(px,h,pz,dx,dz){const l=hypot(dx,dz);F.set(dx/l,0,dz/l);R.set(-F.z,0,F.x);O.set(px,h,pz);s.psi=atan2(-F.x,-F.z);s.kay=0}
 // Yakalandığı yerden merdivene giden yolun ilk açık eşiği: kapının ortasından geçen düz ve boş bir çizgi, gerekirse az yatık.
 // Eşik yoksa yolun ilk uzun düzlüğü. Bütün yollar antreden geçer: son çare oradaki orta aralıktır.
 function esikBul(pts,kapali){
  const bos=(x,z,a,l0,l1)=>{const dx=sin(a),dz=cos(a);for(let d=l0;d<=l1;d+=.12)for(const e of d<0?[-.10,.10]:[-.15,0,.15])if(!clear(x+dx*d-dz*e,z+dz*d+dx*e))return false;return true},sap=[0,.16,-.16,.32,-.32,.46,-.46]
  for(let i=1;i<(pts?.length??0);i++){const [ax,az]=pts[i-1],[bx,bz]=pts[i]
   for(const d of DOORS){const e=d.axis==='x',p=e?ax:az,q=e?bx:bz;if((p-d.at)*(q-d.at)>=0||kapali?.(d.id)||abs(lerp(e?az:ax,e?bz:bx,(d.at-p)/(q-p))-d.c)>d.w/2+.1)continue
    const k=sign(q-p),y0=atan2(e?k:0,e?0:k);for(const a of sap)for(const o of [0,.14,-.14]){const x=e?d.at:d.c+o,z=e?d.c+o:d.at,y=y0+a;if(bos(x,z,y,-1.1,2.24))return {x:x-sin(y)*1.15,z:z-cos(y)*1.15,dx:sin(y),dz:cos(y),esik:1.15}}}
  }
  for(let i=1;i<(pts?.length??0);i++){const [ax,az]=pts[i-1],[bx,bz]=pts[i],l=hypot(bx-ax,bz-az),y=atan2(bx-ax,bz-az);for(let d=0;d<l;d+=.3){const x=ax+sin(y)*d,z=az+cos(y)*d;if(bos(x,z,y,0,3.6))return {x,z,dx:sin(y),dz:cos(y),esik:9}}}
  return {x:0,z:-3.5,dx:0,dz:1,esik:9}
 }
 // Oyuncunun bacağı bilekten kalçaya: diz yukarı kırılır. ust: ayak ucunun baktığı yön.
 const di=new V(),dk=new V(),dz2=new V()
 function bacakla(i,bilek,kalca,ust){
  const A=.515,B=.56;di.copy(kalca).sub(bilek);const d=T.MathUtils.clamp(di.length(),.2,(A+B)*.998);di.normalize();dk.copy(ust).addScaledVector(di,-ust.dot(di)).normalize()
  const c=(A*A+d*d-B*B)/(2*A*d);dz2.copy(di).multiplyScalar(c).addScaledVector(dk,Math.sqrt(max(0,1-c*c)));const diz=bilek.clone().addScaledVector(dz2,A)
  koy(bacaklar[i],bilek,dz2.clone(),ust.clone().negate());koy(butlar[i],diz,kalca.clone().sub(diz),ust.clone());butlar[i].scale.set(.84,.84,1.28)
 }
 const BOLUM={
  yol:{sure:2.5,goz:[[0,0],[.13,.62],[.20,.50],[.34,.95],[.50,.88],[.56,.30],[.63,.92],[.84,.80],[1,0]],
   kur(b){const e=b.ek;cerceve(e.x,s.zemin,e.z,e.dx,e.dz);const V0=.80,ye=e.esik/V0;b.yer=t=>V0*t+.035*sin(2*PI*t/.62)
    s.vur=e.esik<3?[[ye-.02,[0,.055,-.03],[.20,.04,.10],5.5,6.5],[ye+.12,[.01,-.03,0],[-.09,0,-.06],7,8]]:[[1.3,[0,.02,0],[.06,.02,.04],6,7]];b.ye=ye
    s.plan=adimla(t=>[0,1.12+b.yer(t),PI],b.sure+.2,{en:.12,esik:.17,hiz:.36,yuk:.06})},
   oyna(t,b){const f=b.yer(t),adim=sin(2*PI*t/.62),kf=b.yer(max(0,t-.05));adimlar(.8)
    if(b.ye<b.sure&&cross(b.ye)){ses('y-omuz',null,{volume:.9});ses('bahce-tahta-3',null,{volume:.5});s.isik=0}
    kamera([.03*sin(t*2.3)+shake(t,.003),.205+.008*adim+shake(t+3,.004),kf],[.40+.03*adim+.02*sin(t*1.7),.05*sin(t*2.6),.16*sin(t*1.9+.6)])
    govde({r:.0,f:1.12+f,yaw:PI,L:.80+.07*adim,B:.10*sin(PI*t/.62),cok:.07+.015*adim,omuz:{L:[-.04,-.10],R:[-.04,-.10]}})
    body.bak(at(c,.3*sin(t),1.25,6+f),{pay:.9})
    for(const [i,sd] of ['R','L'].entries()){const k=i?-1:1,p=at(new V(),k*.315,.68+.018*sin(PI*t/.62+i*PI),1.12+f-.10+.02*adim)
     kol(sd,{p,h:-.046,l:-.082,d:[.55,.25,-.60],b:ondan(new V(),sd,.95,.10,-.15)});body.parmak(sd,'bilek','bilek',0,8+3*adim)
     bacakla(i,p,at(a,k*.115,.02,kf+.02).clone(),dir(new V(),k*.35,.8,-.42))}
    body.kancaKemerde(1);isik([-.72,1.15,kf+.25],.95,0xffdcae,3.6)}},
  merdiven:{sure:3.5,goz:[[0,0],[.09,.70],[.14,.58],[.26,1.0],[.44,.92],[.49,.25],[.55,.95],[.92,.88],[1,0]],sus:t=>t>1.7,net:t=>step(1.8,2.2,t),
   kur(b){cerceve(-2.74,0,.50,0,-1);const N=[[6,5],[8,7]];b.adim=[[.10,.62,0],[.66,1.18,1],[1.22,1.70,0]]
    const yuv=n=>[(.50-1.35)+.3*n,(n+1)*.175],ilk=[5,6],hal=(i,t)=>{let n=ilk[i],h=0,pi=0;for(const [p,q,k] of b.adim)if(k===i){if(t>=q)n+=2;else if(t>p){const u=(t-p)/(q-p),A=yuv(n),B=yuv(n+2),e=u*u*(3-2*u),eu=step(0,.62,u);return {r:i?-.12:.12,f:lerp(A[0],B[0],step(.18,1,u)),u:lerp(A[1],B[1],eu),yaw:PI-(i?-1:1)*.10,air:.055*sin(PI*u),pitch:.45*(1-step(0,.4,u)),hava:sin(PI*u)}}}
     const [f,u]=yuv(n);return {r:i?-.12:.12,f,u,yaw:PI-(i?-1:1)*.10,air:0,pitch:0,hava:0}}
    s.plan={taban:hal,bas:b.adim.map(([,q,i])=>[q,i,[0,0]]),A:[[],[]]}
    b.orta=t=>{const o=[0,0];for(let j=-6;j<=6;j++){const x=hal(0,t+j*.03),y=hal(1,t+j*.03);o[0]+=(x.f+y.f)/26;o[1]+=(x.u+y.u)/26}return o}
    b.d=egri([[0,0],[1.92,0],[2.42,1],[3.3,1],[3.6,.95]])
    s.vur=[];b.yer=t=>b.orta(max(0,t-.06))[0]-.90;for(let t=0,q=null;t<1.9;t+=1/60){const k=Math.floor((b.yer(t)+.27)/.3);if(q!==null&&k!==q)s.vur.push([t,[.01*(k%2?1:-1),.045,-.02],[.13,.03*(k%2?1:-1),.07*(k%2?1:-1)],6,7]);q=k}s.vur.push([1.98,[0,.030,0],[.07,0,.05],5.5,7])},
   oyna(t,b){const [f,u]=b.orta(t),kf=b.yer(t),d=b.d(t),ph=(kf+.27)/.3,zem=(1.8-(.50-kf))*.58333+.027
    for(const [p,q] of b.adim){if(cross(q))ses('bahce-tahta-'+(1+Math.floor(Math.random()*5)),loc(0,u,f),{volume:.8,near:1.4})}for(const [k] of s.vur)if(cross(k))ses('surun-2',null,{volume:.45,muffle:1800})
    // Sağ bacağımız elinden kayar, basamağa vurur: ezgi kesilir, durup omzunun üstünden bakar.
    if(cross(1.70)){s.ezgi?.stop?.();ses('y-kavra',null,{volume:.35,rate:.8})}if(cross(1.96)){ses('y-birak',loc(.2,u-.3,f-.4),{volume:1});ses('bahce-tahta-2',null,{volume:.6})}if(cross(2.30))ses('bahce-soluk-1',loc(-.2,u+1.5,f),{near:1.2,volume:.8})
    kamera([.05*sin(t*1.6)+shake(t,.003),zem+.185-.045*abs(sin(PI*ph))+shake(t+3,.003),kf-.08*d],[.70+.16*d+.03*sin(t*2.1),.10*sin(t*1.4)+.05*d,.20*sin(t*1.5+.4)*(1-.6*d)-.10*d])
    const cek=t<1.75?max(0,sin(PI*((t-.10)/.56%1))):0
    govde({r:0,f,yaw:PI,u,L:.92+.08*cek-1.1*d,B:.90*d+.06*sin(PI*(t-.1)/.56)*(1-d),Y:1.1*d,kx:-.10*d,cok:.12-.06*d,omuz:{L:[-.04,-.08],R:[-.04,-.08*(1-d)]}})
    if(d>.02)body.bak(kafa(),{pay:step(.05,.9,d),yat:-.10*d});else body.bak(at(c,0,u+1.7,f+4),{pay:.8})
    const kay=step(1.68,1.80,t),in_=min(1,max(0,(t-1.70)/.27))**2,eg=z=>(1.8-(.50-z))*.58333+.027
    for(const [i,sd] of ['R','L'].entries()){const k=i?-1:1,p=at(new V(),k*.315-(i?.05*d:0),u+.56+.02*cek-(i?.12*d:0),f-.15+(i?.05*d:0)),sag=!i&&t>1.68
     kol(sd,{p,n:sag?lerpA([.33,-.37,.16],[.42,-.35,.14],d):null,k:sag?1-step(1.70,2.10,t):1,h:-.046,l:-.082,d:i?lerpA([.60,.15,-.55],[.30,-.50,-.80],d):lerpA([.60,.15,-.55],[.85,.20,-.40],step(1.75,2.1,t)),b:ondan(new V(),sd,.95,.10,-.15)});body.parmak(sd,'bilek',i?'bilek':'rahat',i?0:kay,i?8:8*(1-kay))
     if(sag){at(b2,.25,eg(kf+.80)+.09,kf+.80);p.lerp(b2,in_)}
     bacakla(i,p,at(a,k*.115,zem-.05,kf+.02).clone(),dir(new V(),k*.40,.5+.3*in_*(1-i),-.75))}
    body.kancaKemerde(1);isik([-.55,zem+1.35,kf+.42],.80,0xffcf9a,3.4)}},
  oda:{sure:2.9,goz:[[0,0],[.08,.72],[.14,.55],[.24,.98],[.31,.20],[.38,.90],[.88,.85],[1,0]],
   kur(b){const L=s.loftYer;cerceve(L.x,L.y,L.z,-1,0);s.oda?.(true);s.vur=[[.34,[0,.05,0],[.16,.02,.08],5,7]];s.ip=s.loft.arms[0].wraps
    b.kok=egri([[0,[-.02,.66,0]],[.62,[.0,.68,0]],[1.12,[.40,.98,-.36]],[3.1,[.40,.97,-.37]]]);s.plan=adimla(b.kok,b.sure+.2,{hiz:.30,one:(i,t)=>t<.6?i?[.02,.03]:[-.06,.03]:i?[.16,.03]:[-.10,.02]})
    b.g=egri([[0,[.72,0,.10]],[.34,[.92,0,.20]],[.62,[.62,0,.12]],[1.10,[.70,-.06,.46]],[1.35,[.86,-.05,.50]],[3.1,[.90,-.05,.50]]])
    b.tur=yol([[1.22,-.9],[2.72,PI*5.1,'lin']])},
   oyna(t,b){const kok=b.kok(t),[L,B,cok]=b.g(t),otur=step(.10,.34,t),as=step(.62,1.05,t),A=[.205,.781,.262]
    if(cross(.32)){ses('y-omuz',null,{volume:.8});ses('sakla-gir',null,{volume:.5})}if(cross(1.15))ses('y-ip',loc(...A),{near:.7,volume:1});adimlar(.5)
    kamera([.02*sin(t*1.7),lerp(1.24,1.08,otur)+shake(t,.002),lerp(.10,0,otur)],[lerp(.34,.40,otur)-.98*as+.03*sin(t*1.9),lerp(.12,.16,otur)-.42*as,.14-.10*otur+.16*as+.03*sin(t*1.3)])
    govde({r:kok[0],f:kok[1],yaw:kok[2],L:L+.01*sin(t*6),B,cok,topuk:[1.05*step(.85,1.1,t)||null,null],omuz:{L:[.15,0],R:[.15,.05*as]}})
    body.bak(t<.72?kafa():at(c,...A),{yat:.10*as,pay:1})
    // Önce iki eliyle omuzlarımızdan bastırır; sonra sol eli elimizi tutar, sağ eli ipi bileğin çevresinden dolaştırır.
    const birak=step(.56,1.12,t),fi=b.tur(t),ro=.098,ip=at(new V(),A[0]+cos(fi)*ro,A[1]-.004+sin(fi)*ro*.86,A[2]+.012*(fi/PI)*.5+.035)
    kol('L',{p:at(new V(),.185,1.055-.05*otur,.03).lerp(at(b2,A[0]+.012,.835,.40),birak),yay:null,h:lerp(-.030,-.034,birak),l:-.088,d:[.85,lerp(-.35,.10,birak),.1],b:dir(new V(),lerp(.15,.25,birak),1,lerp(.45,.10,birak))});body.parmak('L','omuz','bilek',birak,4)
    kol('R',{p:at(new V(),-.185,1.055-.05*otur,.03).lerp(ip,step(.58,1.22,t)),h:lerp(-.030,-.020,birak),l:lerp(-.088,-.098,birak),d:[.88,lerp(-.35,-.05,birak),.05],b:dir(new V(),lerp(-.15,-.62,birak),lerp(1,.62,birak),.45)});body.parmak('R','omuz','yumruk',step(.62,1.05,t),4)
    body.kancaKemerde(1);iple(fi,A,ip,t>1.1)
    s.ip.forEach((w,i)=>{w.visible=fi>PI*(.9+i*.95)});isik([lerp(-.62,-.42,as),lerp(1.66,1.45,as),lerp(1.30,.62,as)],lerp(2.4,1.25,as),0xffa560,3.6);s.loft.man(body.group.position.x,body.group.position.z,1,1.9-cok)}}
 }
 // Gerilen ip: son sargıdan onun yumruğuna.
 const b2=new V();let ipMesh=null
 function iple(fi,A,el,on){
  if(!ipMesh){ipMesh=new T.Mesh(new T.BufferGeometry(),s.ip[0].material);ipMesh.frustumCulled=false;ipMesh.castShadow=true;props.push(ipMesh);scene.add(ipMesh)}
  ipMesh.visible=on;if(!on)return
  const r=.046,p=k=>at(new V(),A[0]+cos(fi-k)*r,A[1]-.004+sin(fi-k)*r*.86,A[2]+.006*(fi/PI)*.8);ipMesh.geometry.dispose();ipMesh.geometry=new T.TubeGeometry(new T.CatmullRomCurve3([p(1.5),p(1.05),p(.6),p(.35).lerp(el,.35),el.clone(),el.clone().add(at(x,0,-.09,.02).sub(O))]),30,.0056,8)
 }

 function basla(kind,o){
  // o: {x,z,h,yaw,pitch,him:[x,z],soft,spot,govde:{x,z,yaw}}
  F.set(o.him[0]-o.x,0,o.him[1]-o.z);let d=F.length();if(d<.05){F.set(-sin(o.yaw),0,-cos(o.yaw));d=.6}F.normalize();if(kind==='arka')F.set(-sin(o.yaw),0,-cos(o.yaw))
  R.set(-F.z,0,F.x);O.set(o.x,o.h,o.z)
  // Arkasındaki duvara kadar götürür; duvar uzaksa boşlukta kolunun ucunda sarsıp durdurur.
  let geri=0;while(geri<1.04&&clear(o.x-F.x*(geri+.05),o.z-F.z*(geri+.05)))geri+=.04
  const duvar=geri<1.02;if(!duvar)geri=.6
  bur=0;s={kind,duvar,bizde:[0,0],zemin:o.h,kay:0,t:0,was:-1,dt:0,fx:[],soft:o.soft,psi:atan2(-F.x,-F.z),pit0:o.pitch,f0:max(.62,d),r0:0,y0:0,yon:0,geri,isik:0,sersem:0,goz:1.3,o:null,ilk:null}
  s.del=atan2(sin(o.yaw-s.psi),cos(o.yaw-s.psi));Object.assign(s,o.ek)
  // Sahne onun olduğu yerden, bastığı tabanlardan ve o anki duruşundan başlar.
  if(body.group.visible&&kind!=='surukle'){
   const y=body.group.rotation.y,c=cos(y),n=sin(y),g=body.group.position;s.ilk=body.feet.map(f=>{const l=74*sin(f.pitch)+f.pivot*(1-cos(f.pitch)),X=f.position.x*.00185,Z=(f.position.z-l)*.00185,[r,,e]=yerel(b.set(g.x+X*c+Z*n,O.y,g.z-X*n+Z*c));return [r,e,atan2(sin(y-s.psi),cos(y-s.psi))]})
   const [r,,f]=yerel(g);if(kind!=='arka'&&hypot(r,f-s.f0)<.45){s.r0=r;s.f0=max(.62,f);s.y0=atan2(sin(y-s.psi),cos(y-s.psi))}else if(kind!=='arka')s.ilk=null
   body.blend()
  }
  lampWas.c.copy(face.color);lampWas.i=face.intensity;lampWas.d=face.distance
  s.sahne=SAHNE[kind];s.sahne.kur();if(kind==='surukle')gizle();body.close.value=0;body.lamp.value=.55;return s.sahne.sure
 }
 function adim(dt){
  s.dt=dt;s.was=s.t;s.t+=dt;s.pz=s.t-s.kay;s.sahne.oyna(s.t)
  if(s.isik>0&&(s.isik-=dt)<=0)opak(flas,0)
  if(s.sersem>0){const k=s.t-(s.vurdu??=s.t);fx.dream((s.soft?.4:1)*(min(1,.95*exp(-k*2.3)+.11*exp(-k*.35))),(s.soft?0:1)*.020*exp(-k*.6)*(1+.4*sin(k*2.6)))}
  // Konfor kipinde ani dönüş ve savruluş göz kırpışının ardında kalır.
  let kirp=0;if(s.soft)for(const [p,q] of s.hizli??[]){const T=s.t-s.kay;kirp=max(kirp,.97*step(p-.12,p,T)*(1-step(q,q+.22,T)))}
  opak(bogu,min(1,(s.bogul??0)+(s.sersem?.35:0)));opak(kara,max(s.perde??0,kirp,.94*(s.ort??0),s.kind==='surukle'?0:step(s.sahne.sure-.22,s.sahne.sure-.02,s.t)))
  return s.t>=s.sahne.sure
 }
 // Karanlık, kapaklar (uyanis.js) devralana dek kalır.
 function bitir(){
  for(const o of props)o.visible=false
  body.birak();s.oda?.(false);face.color.copy(lampWas.c);face.intensity=lampWas.i;face.distance=lampWas.d
  opak(bogu,0);opak(flas,0);opak(kara,0);fx.dream(0,0);sound.veil(0);const r=s;s=null;return r
 }
 const api={basla,adim,bitir,get goz(){return s?.goz??1.3},get etkin(){return !!s},get bakis(){return s?[s.yaw,s.pitch]:null},get t(){return s?.t??0},sustur(){for(const f of s?.fx??[])f?.stop()},SAHNE,ara:{at,dir,yerel,esikBul,get s(){return s},body,F,R,O}}
 if(import.meta.env.DEV)window.__yakala=api
 return api
}
