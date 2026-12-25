import * as T from 'three'
import * as sound from './sound.js'
import {limbs} from './uzuvlar.js'
import {glove as mine,jacket,materials} from './bound-hands.js'

// Yakalanış sahneleri. Her birinde neden görülür, sonuç ondan doğar:
//  on     yakadan tutar, duvara çarpar, yüzünü dayar, kancanın sapıyla vurur; yerde botları gelir, göz kapanır.
//  arka   el omza iner, sıkar, savurup çevirir; boğazlar, ellerimiz bileğine yapışır, güç kesilir.
//  sakli  açıklıktan bakar, çekilir; ayak bileği kavranır, iki çekişte dışarı sürüklenir; üstümüze dikilip vurur.
//  cekip  ayakta saklanılan yer (paravan, perde, dolap): önünde durur, kol içeri dalar, çekip çıkarır, vurur.
// Bütün hareket saniyeye bağlı çizelgelerdendir (yol). Yerel eksen: r sağ, u yukarı, f onun durduğu yön; başlangıç oyuncunun ayağı.
const {sin,cos,exp,PI,min,max,abs,atan2,hypot}=Math,V=T.Vector3,lerp=T.MathUtils.lerp
const step=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const EASE={io:e=>e*e*(3-2*e),in:e=>e*e*e,out:e=>1-(1-e)**3,snap:e=>1-(1-e)**5,lin:e=>e,fall:e=>e*e,back:e=>1+2.2*(e-1)**3+1.2*(e-1)**2}
// [[t,değer,geçiş]]: geçiş o anahtara varışındır.
export function yol(keys){
 return t=>{
  let i=0;while(i<keys.length&&keys[i][0]<=t)i++
  if(!i)return keys[0][1];if(i===keys.length)return keys[i-1][1]
  const [a,p]=keys[i-1],[b,q,k='io']=keys[i],e=EASE[k]((t-a)/(b-a));return Array.isArray(p)?p.map((v,j)=>v+(q[j]-v)*e):p+(q-p)*e
 }
}
// Darbe yayı: [an, [r,u,f], [pitch,yaw,roll], Hz, sönüm]. Dokunan şeyin ağırlığı frekansından okunur.
function kicks(list,t,out){
 out.fill(0)
 for(const [at,p,o,hz=5,d=7] of list){const s=t-at;if(s<0||s>2.2)continue;const w=sin(2*PI*hz*s)*exp(-d*s);for(let i=0;i<3;i++){out[i]+=p[i]*w;out[i+3]+=o[i]*w}}
 return out
}
const ADIM=.05
const shake=(t,a,k=1)=>a*(sin(t*31*k)*.6+sin(t*47.3*k+1.3)*.4)

export function yakalama({scene,cam,surfaces,face,fx,body,clear,fits=clear}){
 const kit=limbs(surfaces),el={omuz:kit.glove('omuz'),yaka:kit.glove('yaka'),bilek:kit.glove('bilek')},bacak=kit.leg(),but=kit.uyluk(),omuz=kit.omuz()
 const m=materials(surfaces),biz=[-1,1].map(s=>{const o=new T.Group(),i=new T.Group();for(const [g,mat] of [[mine(s<0),m.hide],[jacket(s<0),m.fabric]]){const q=new T.Mesh(g,mat);q.frustumCulled=false;q.castShadow=q.receiveShadow=true;i.add(q)}i.scale.x=s;i.position.y=-.02;o.add(i);o.visible=false;return o})
 const props=[...Object.values(el),bacak,but,omuz,...biz];scene.add(...props)
 const perde=document.createElement('div');perde.id='yakala';perde.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:1'
 perde.innerHTML='<i style="position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse 74% 82% at 50% 50%,#0000 22%,#050202d9 74%,#050202 100%)"></i><i style="position:absolute;inset:0;opacity:0;background:#e9e2d4"></i><i style="position:absolute;inset:0;opacity:0;background:#020202"></i>'
 document.body.append(perde);const [bogu,flas,kara]=perde.children
 const lampWas={c:new T.Color(),i:0,d:0},F=new V(),R=new V(),O=new V(),a=new V(),b=new V(),c=new V(),x=new V(),y=new V(),z=new V(),q=new T.Quaternion(),m4=new T.Matrix4(),m0=new V(),K=new Float32Array(6)
 let s=null
 // Sürükleniş düz çizgi değildir: açıklıktan çıkınca odanın boş yanına kıvrılır (iz). yon: o yerdeki dönüş, `dir` onu kullanır.
 let yon=0
 const don=f=>{const l=s.iz;if(!l)return 0;const i=min(l.length-1.001,max(0,f/ADIM)),k=Math.floor(i);return lerp(l[k][2],l[k+1][2],i-k)}
 function at(v,r,u,f){
  const l=s.iz;if(!l)return v.set(O.x+R.x*r+F.x*f,O.y+u,O.z+R.z*r+F.z*f)
  const i=min(l.length-1.001,max(0,f/ADIM)),k=Math.floor(i),e=i-k,A=l[k],B=l[k+1],q=s.psi+lerp(A[2],B[2],e),fark=f-i*ADIM
  return v.set(lerp(A[0],B[0],e)+cos(q)*r-sin(q)*fark,O.y+u,lerp(A[1],B[1],e)-sin(q)*r-cos(q)*fark)
 }
 function dir(v,r,u,f){if(!yon)return v.set(R.x*r+F.x*f,u,R.z*r+F.z*f);const q=s.psi+yon;return v.set(cos(q)*r-sin(q)*f,u,-sin(q)*r-cos(q)*f)}
 // Kameranın [a,b] ve onun [c,d] arasında basacağı yerler boş olana dek yol iki yana kırılır; en az dönen kazanır.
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
 // z ekseni dirseğe (ya da dize) bakan parça.
 function koy(o,p,back,up){z.copy(back).normalize();x.crossVectors(up,z).normalize();y.crossVectors(z,x);o.position.copy(p);o.quaternion.setFromRotationMatrix(m4.makeBasis(x,y,z));o.visible=true}
 // Onun sol eli bir noktayı kavrar. tut: eldivendeki kavrama noktası (bilekten, metre).
 const TUT={omuz:[0,-.066,-.078],yaka:[0,-.020,-.118],bilek:[0,-.052,-.098]}
 function kavra(poz,p,hint,up){
  for(const k in el)el[k].visible=false
  const o=el[poz],[,h,l]=TUT[poz],w=new V().copy(p);let r
  // Ön kolun yönü bileğin yerine, bileğin yeri ön kola bağlıdır: üç yinelemede oturur.
  for(let i=0;i<3;i++){r=body.kol('L',w,hint);z.copy(r.fore);x.crossVectors(up,z).normalize();y.crossVectors(z,x);w.copy(p).addScaledVector(y,-h).addScaledVector(z,-l)}
  koy(o,r.wrist,r.fore,up);body.elsiz('L',true);return o
 }
 const ses=(ad,p,o={})=>{const f=sound.at(ad,p,{near:.8,volume:1,...o});if(f)s.fx.push(f)}
 const loc=(r,u,f)=>at(new V(),r,u,f).toArray()
 // Kamera: yerel konum, sahnenin yönüne göre bakış (y sola), eğim, yatış.
 function kamera(p,[pit,ya,ro]){
  const k=s.soft?.32:1;kicks(s.vur,s.t-s.kay,K)
  // tavan: başının üstündeki eşyanın kenarı; altından çıkana dek sarsıntı onu aşırmaz.
  at(cam.position,p[0]+K[0]*k,min(s.tavan&&p[2]<s.kenar?s.tavan:9,max(.085,p[1]+K[1]*k)),p[2]+K[2]*k)
  s.yaw=s.psi+don(p[2])+ya+K[4]*k;s.pitch=pit+K[3]*k
  cam.rotation.set(s.pitch,s.yaw,(ro+K[5]*k)*(s.soft?.55:1),'YXZ');cam.updateMatrixWorld()
 }
 const adam=(r,f,yaw)=>{at(a,r,0,f);body.group.position.copy(a);body.group.rotation.y=s.psi+don(f)+yaw;body.group.visible=true;body.group.updateMatrixWorld(true)}
 const isik=(p,i,renk=0xffdcae,d=3.2)=>{at(face.position,...p);face.color.setHex(renk);face.intensity=i;face.distance=d;face.updateMatrixWorld()}
 const cross=v=>s.was-s.kay<v&&s.t-s.kay>=v
 const opak=(e,v)=>{e.style.opacity=v<.004?'0':v.toFixed(3)}
 // Sapla vuruş: iki karelik parlama, çınlama, netliği kaçan görüntü.
 function darbe(){flas.style.opacity=s.soft?'0':'.26';s.isik=.055;s.sersem=1;fx.adapt?.(s.soft?.8:2.2);ses('y-sap',null,{volume:1});ses('y-inle',null,{volume:.8,delay:.03});ses('y-cinlama',null,{volume:.55,delay:.05});sound.duck(6,.05);sound.veil(620)}

 // Kancayı kaldıran sağ kol: el yolu yerel eksende, kamera hizasından (r,u,f).
 function kanca(p,hint=[.8,-.35,.35]){at(b,...p);dir(c,...hint);body.kol('R',b,c)}

 const SAHNE={
  // ── Önden ─────────────────────────────────────────────────────────────────────
  on:{sure:6.1,kur(){const D=s.geri;s.D=D
    // Kanca onun sağ elindedir: darbe solumuzdan gelir, baş sağa savrulur, sağ yanımıza düşeriz. Orada duvar varsa daha dik.
    let Y=0;while(Y<.28&&clear(O.x-F.x*D+R.x*(Y+.05),O.z-F.z*D+R.z*(Y+.05)))Y+=.04
    s.Y=Y;const Q=Y>.2&&fits(O.x+F.x*(.9-D)+R.x*(Y+.2),O.z+F.z*(.9-D)+R.z*(Y+.2))?Y+.2:max(0,Y-.1)
    s.vur=[[.19,[0,-.02,.05],[-.10,.02,.05],6,9],...s.duvar?[[.98,[0,.035,-.03],[.17,-.05,.07],4.6,6.5],[1.02,[.02,0,.012],[0,.05,.04],13,11]]:[[.98,[0,.015,-.03],[.08,-.02,.03],3.4,6]],[3.16,[.05,.02,-.06],[.22,-.40,-.30],5.2,5],[3.84,[0,.06,0],[.10,-.03,.16],6,8.5]]
    s.hizli=[...abs(s.del)>.9?[[.08,.42]]:[],...s.duvar||s.geri<0?[[.62,1.02]]:[],[3.20,3.86]]
    s.kam={r:yol([[0,0],[3.16,0],[3.84,Y,'io']]),u:yol([[0,1.46],[.3,1.47],[.98,1.50,'out'],[1.5,1.45],[3.16,1.45],[3.84,.135,'fall']]),f:yol([[0,0],[.19,0],[.34,.07,'out'],[.98,-D,'in'],[3.16,-D],[3.84,-D-.10]])}
    s.bak={p:yol([[0,s.pit0],[.19,-.02],[.98,.10],[1.3,.0],[2.3,.035],[3.16,.05],[3.84,-.02],[6.1,.03]]),y:yol([[0,s.del],[.19,s.del*.35,'out'],[.5,0],[2.55,0],[2.95,.17,'out'],[3.84,-.10],[4.6,-.06],[6.1,-.02]]),r:yol([[0,0],[.98,.05],[1.6,-.035],[3.16,-.02],[3.84,-1.36,'in'],[4.2,-1.31],[6.1,-1.38]])}
    s.o={f:yol([[0,s.f0],[.19,.78,'out'],[.34,.72],[.98,.72-D,'in'],[1.35,.68-D],[2.3,.62-D],[2.62,.70-D],[2.98,.76-D],[3.16,.60-D,'in'],[3.6,.92-D],[4.0,.94-D],[4.7,.50-D],[6.1,.48-D]]),r:yol([[0,s.r0],[.19,.03],[3.2,.03],[3.9,Q+.05],[4.6,Q]]),lean:yol([[0,.22],[.19,.40,'out'],[.98,.20],[1.4,.30],[2.3,.46],[2.7,.12],[2.98,.02],[3.14,.44,'in'],[3.6,.20],[4.4,.10]]),bas:yol([[0,.02],[.98,.0],[1.45,-.05],[1.75,-.02],[2.3,.0],[2.98,-.06],[3.4,.25],[4.6,.62],[6.1,.75]]),yan:yol([[0,0],[1.35,0],[1.9,.13],[2.35,.10],[2.6,-.03]]),diz:yol([[0,0],[4.72,0],[5.5,1]])}
    s.sap=yol([[0,[-.34,.98,.62]],[2.38,[-.36,1.02,.52]],[2.72,[-.47,1.62,.60],'out'],[2.92,[-.38,1.88,.56],'io'],[3.02,[-.39,1.92,.58]],[3.16,[-.05,1.52,.20],'in'],[3.34,[.16,1.24,.34],'out'],[3.9,[Q-.34,.86,.40]],[6.1,[Q-.36,.84,.42]]])},
   oyna(t){const D=s.D,o=s.o,lean=o.lean(t),diz=o.diz(t),cu=s.kam.u(t),hold=t>.16&&t<3.2
    if(cross(.17)){ses('y-kavra',null);ses('y-irkil',null,{volume:.9,delay:.04})}
    if(cross(.36))ses('y-savur',loc(0,.1,-.2),{volume:.8});if(cross(.95)){if(s.duvar){ses('y-duvar',null,{volume:1});sound.duck(2.4,.1)}else ses('y-kavra',null,{volume:.7,rate:.86})}
    if(cross(1.32))ses('bahce-kokla-2',loc(0,1.5,.3-D),{near:.6,volume:.9});if(cross(1.95))ses('bahce-kulak-1',loc(0,1.5,.3-D),{near:.7,volume:1})
    if(cross(3.13))darbe();if(cross(3.80))ses('y-dusus',null,{volume:1});if(cross(4.12))ses('y-cizme',loc(.1,.1,.7-D),{near:1,volume:.9})
    adam(o.r(t),o.f(t),0)
    const w=t<.98?t*9:t>3.3&&t<4.75?(t-3.3)*5.2:0,l=t<.98||t>3.3&&t<4.75?1:0
    body.oyna({hips:[0,-20*lean-10,40*lean],turn:[.10*lean,.10*sin(w)*l,0],feet:[[-92,-60+90*sin(w)*l,.12*max(0,sin(w+1.2))*l,34*max(0,cos(w))*l],[88,70-90*sin(w)*l,.12*max(0,sin(w-1.9))*l,34*max(0,-cos(w))*l]],diz,
     rot:{Spine:[.16+.42*lean+.30*diz,0,.02],Chest:[.10+.34*lean+.18*diz,-.12,.02],Neck:[-.06-.20*lean,0,0],Head:[o.bas(t)-(.30+.56*lean+.48*diz),.04*o.yan(t),-o.yan(t)]}})
    kanca([s.sap(t)[0],s.sap(t)[1],s.sap(t)[2]+s.kam.f(t)],[-.8,-.35,.35])
    // Yumruk askıyı toplar; bırakınca aşağı iner. Sonda açık el merceği kapatır.
    if(t<3.34){const k=step(.02,.19,t),d=step(3.14,3.34,t);at(b,.05*(1-k)+.035-.10*d,lerp(1.16,cu-.118,k)-.34*d+.004*sin(t*21),s.kam.f(t)+lerp(.46,.262,k)+.12*d);dir(c,.66,-.62,.28);dir(x,.12,1,-.10);const up=x.clone();kavra('yaka',b,c,up)}
    else if(t>4.62){const k=step(4.62,5.62,t);at(b,lerp(s.Y+.26,s.Y-.01,k),lerp(.70,.15,k),lerp(.34,.115,k)-D-.10);dir(c,.2,.8,.5);kavra('omuz',b,c,dir(new V(),0,-.5,.85))}
    else{for(const k in el)el[k].visible=false;body.elsiz('L',false)}
    body.otur(s.dt,.5)
    const tr=(t>.3&&t<3.1?1:0)*(s.soft?.3:1);kamera([s.kam.r(t)+shake(t,.0028*tr),cu+shake(t+3,.0034*tr),s.kam.f(t)],[s.bak.p(t)+shake(t+1,.010*tr),s.bak.y(t)+shake(t+2,.012*tr,.8),s.bak.r(t)])
    // Fener elden kayar: önce yüzünü alttan tarar, sonra yere düşüp botlarını yalar.
    t<3.16?isik([lerp(.30,-.40,step(.15,.95,t)),lerp(1.0,1.50,step(.15,1.0,t)),lerp(.30,.10,step(.2,1,t))-D*step(.3,.98,t)],lerp(0,.95,step(.1,.5,t))*(1-.45*max(0,sin(t*23))*step(.95,1,t)*(1-step(1.15,1.5,t))),0xffdcae,2.6):isik([s.Y-.62,.10,.20-D],1.5*step(3.5,3.86,t)*(1-.8*step(5.1,5.7,t)))
    s.goz=yol([[4.3,1.3],[4.62,.42],[4.9,.78],[5.35,.30],[5.52,.44],[5.9,0]])(t)
   }},
  // ── Arkadan ───────────────────────────────────────────────────────────────────
  // Baştaki yön oyuncunun baktığı yöndür; adam -f tarafında.
  arka:{sure:6.6,kur(){
    s.vur=[[.10,[-.03,-.075,.02],[-.13,.04,.17],3.6,5.5],[1.02,[-.014,-.050,.01],[-.055,.02,.10],3.6,6],[1.86,[0,.02,.03],[.06,-.14,-.10],4.4,6],[2.02,[0,.03,-.02],[.12,.02,0],6,8]]
    s.kam={r:yol([[0,0],[1.5,0],[1.86,.05],[6.6,.02]]),u:yol([[0,1.46],[.3,1.42],[.76,1.505],[1.46,1.50],[2.05,1.47],[2.6,1.51],[3.6,1.54],[4.4,1.52],[5.4,1.16,'in'],[6.3,.62,'in']]),f:yol([[0,0],[.14,.05,'out'],[.6,.02],[1.5,0],[1.86,-.05],[6.6,-.03]])}
    s.bak={p:yol([[0,s.pit0],[.40,s.pit0-.03],[.76,-.60,'io'],[1.44,-.56],[1.80,.02],[2.3,.10],[4.2,.20],[5.4,.62],[6.6,.92]]),y:yol([[0,0],[.42,.03],[.76,1.12,'io'],[1.44,1.04],[1.86,PI+.10,'io'],[2.06,PI],[4.3,PI-.03],[6.6,PI+.18]]),r:yol([[0,0],[.3,.05],[.76,.10],[1.44,.07],[1.66,-.24],[1.92,.03],[4.2,.05],[6.4,.42]])}
    s.o={f:yol([[0,-min(1.05,s.f0)],[.10,-.56,'out'],[1.5,-.54],[1.90,-.74],[2.4,-.72],[3.8,-.63],[5.4,-.66]]),r:yol([[0,-.04],[.12,-.10],[1.5,-.08],[1.9,0]]),lean:yol([[0,.1],[.12,.34,'out'],[.8,.30],[1.3,.42],[1.86,.22],[2.4,.34],[4.2,.38],[5.6,.66]])}
    s.hizli=[[.50,.72],[1.50,1.92]];s.guc=yol([[2.05,0],[2.5,1,'out'],[3.5,.95],[4.5,.35],[5.0,0]])},
   oyna(t){const o=s.o,lean=o.lean(t),cu=s.kam.u(t),kf=s.kam.f(t)
    if(cross(.09)){ses('y-omuz',loc(-.22,1.4,0),{volume:1});ses('y-irkil',null,{volume:1,delay:.10});sound.duck(5,.05)}
    if(cross(.62))ses('bahce-kulak-2',loc(-.10,1.5,-.24),{near:.5,volume:1});if(cross(1.55))ses('y-kavra',null,{volume:.9})
    if(cross(2.0)){ses('y-bogaz',null,{volume:1});ses('y-bogul',null,{volume:1,delay:.12})}if(cross(2.75))s.mir=ses('bahce-mirilti-7',loc(0,1.55,-.4),{near:.8,volume:.9});if(cross(3.6))ses('y-bogul',null,{volume:.7,rate:.9});if(cross(5.9))ses('y-dusus',null,{volume:.8,muffle:700})
    adam(o.r(t),o.f(t),PI)
    const once=t<1.62
    body.oyna({hips:[0,-14*lean,36*lean],turn:[.10*lean,0,0],feet:[[-96,-70,0,0],[86,62,0,0]],
     rot:{Spine:[.14+.40*lean,once?-.16:0,.02],Chest:[.08+.34*lean,once?-.22:-.04,0],Neck:[-.05-.2*lean,0,0],Head:[-(.22+.54*lean)+(once?.10:.02)+.30*step(4.6,5.8,t),once?.28:.06*step(2.6,3.6,t),once?.10:.17*step(2.5,3.7,t)-.10*step(4.2,5.2,t)]}})
    // Sağ el kancayı yanda, aşağıda tutar: bu sefer ona ihtiyacı yok.
    kanca([.35,.92,o.f(t)-.02],[.8,-.3,-.35])
    if(t<1.52){
     // Omuz: el iner, kumaş çöker, parmaklar sıkar.
     const k=step(-.02,.10,t),sik=step(.98,1.16,t)+.5*step(1.44,1.54,t),dip=K[1]*.6;at(b,lerp(-.24,-.178,k),lerp(1.70,1.352,k)+dip-.018*sik,lerp(-.20,-.022,k)+.02*step(1.40,1.52,t));dir(c,-.35,.5,-.8)
     kavra('omuz',b,c,dir(new V(),.05,1,.42+.12*sik));el.omuz.scale.setScalar(1);el.omuz.children[0].scale.set(1-.055*sik,1-.05*sik,1-.035*sik)
     at(omuz.position,0,1.372+dip*.9-.022*sik-.006*step(.05,.12,t),0);omuz.rotation.set(0,s.psi,.03*sik);omuz.visible=t>.3
    }else{
     omuz.visible=false;const k=step(1.66,2.04,t),gev=step(5.2,6.2,t),pr=.006*sin(t*13)*s.guc(t);at(b,lerp(-.24,.0,k)+pr,lerp(1.30,cu-.128,k)-.03*gev,kf-lerp(.40,.235,k));dir(c,-.66,-.62,-.25);kavra('yaka',b,c,dir(new V(),-.08,1,.22))
    }
    // Ellerimiz: bileğine yapışır, çeker, gücü biter, kayıp düşer.
    const g=s.guc(t)
    for(const [i,o2] of biz.entries()){const sg=i?1:-1;if(t<2.02||t>5.2){o2.visible=false;continue}
     const cek=.012*sin(t*9.5+i)*g,k=step(2.04,2.42+.08*i,t),dus=step(4.25+.18*i,5.05+.1*i,t);at(b,-sg*(lerp(.30,.098,k)+.05*dus),cu-lerp(.52,.118,k)+cek-.50*dus,kf-lerp(.10,.330,k)+.06*dus);dir(z,-sg*.72,-.60,.55-.25*dus);dir(y,0,.9,-.35);koy(o2,b,z.clone(),y.clone())}
    body.otur(s.dt,.5)
    const tr=t>2.1?g:t<1.5&&t>.2?.35:0;kamera([s.kam.r(t)+shake(t,.0045*tr),cu+shake(t+3,.0050*tr),kf],[s.bak.p(t)+shake(t+1,.016*tr),s.bak.y(t)+shake(t+2,.020*tr,.7),s.bak.r(t)])
    t<1.6?isik([-.62,1.78,.42],.40*step(.1,.5,t),0xffdcae,2.4):isik([-.24,1.02,-.26],lerp(1.25,.5,step(4,5.6,t)))
    const nb=.5+.5*sin(t*7.4);s.bogul=step(2.4,5.0,t)*(.62+.30*nb*(1-step(4.6,5.6,t)))+.4*step(4.6,5.6,t);sound.veil(lerp(18000,420,step(3.0,5.0,t)**.35));fx.dream(.55*step(3.4,5.6,t),.016*step(3.6,5.2,t)*sin(t*2.2))
    s.goz=yol([[4.5,1.3],[4.95,.55],[5.2,.86],[5.7,.34],[5.95,.40],[6.4,0]])(t)
   }},
  // ── Saklandığı yerden ─────────────────────────────────────────────────────────
  // Baş yön açıklıktan odaya bakar; bacaklarımız açıklığa uzanmıştır. yer: kameranın saklı yeri (u: spot.at[1]).
  sakli:{sure:8.5,kur(){const S0=s.spot,h=S0.at[1],ac=hypot(S0.out[0]-S0.at[0],S0.out[1]-S0.at[2]),B=min(.62,ac*.37),boru=S0.id==='F',yatak=h<.2
    // n: eğilip baktığı uzaklık. Yüzü merceğe hep aynı uzaklıkta durur; kökün ve deponun arkasına ise sığmaz, ağzından bakar.
    const n=B+(ac>1.6?1.35:.85+max(0,h-.36)*2),alt=yatak?.125:boru?.2:max(.16,h-.02),cik=yatak?alt:boru?.21:max(.185,min(h,.34));s.h=h;s.B=B;s.f0=n
    if(yatak){s.tavan=.13;s.kenar=B+.14}s.iz=kivril(ac,B,B+1.36,B+1.34,B+2.95)
    s.hizli=[[3.62,3.96],[4.62,5.02]]
    s.vur=[[3.12,[0,.03,.05],[-.16,.05,.10],6.5,8],[3.66,[0,.045,.02],[.20,-.06,-.12],5,6],[4.62,[.02,.05,0],[.16,.08,.16],5.5,6],[6.02,[0,.03,0],[.09,0,.05],7,9],[8.02,[0,-.04,0],[.3,.2,.4],6,6]]
    s.kam={r:yol([[0,0],[3.6,0],[5.2,.03]]),u:yol([[0,h],[.45,alt],[3.1,alt],[3.24,yatak?alt:max(.185,alt)],[3.66,cik],[4.1,boru?.23:.33],[5.15,boru?.25:.31],[5.9,.28]]),f:yol([[0,0],[.45,B,'out'],[2.5,B],[3.05,B-.02],[3.6,B],[4.02,B+.45,'out'],[4.58,B+.48],[5.15,B+1.30,'out'],[6.0,B+1.36]])}
    s.bak={p:yol([[0,s.pit0],[.5,.03],[2.3,.05],[2.7,-.02],[3.1,-.02],[3.30,-.24,'snap'],[3.62,-.20],[4.02,-.12,'out'],[4.56,-.24],[5.15,.02,'out'],[6.0,.04],[6.8,.62],[7.7,.80],[8.05,.72]]),y:yol([[0,s.del],[.5,0],[2.4,0],[2.75,.14],[3.05,-.10],[3.26,0,'snap'],[4.2,.05],[4.55,.40],[5.1,-.02],[6.8,.04],[8.0,.03]]),r:yol([[0,0],[3.2,.05],[4.02,-.10],[4.6,.14],[5.2,-.06],[6.8,.05],[8.0,.10]])}
    // Bacağımız: ayak bileğinin yeri. Kameradan bir metre ötede, açıklığın ağzında.
    s.ayak={r:yol([[0,.03],[3.6,.02],[5.15,-.02],[6.02,.0],[6.14,.06]]),u:yol([[0,.115],[3.15,.115],[3.5,.18],[4.1,.42,'out'],[4.6,.38],[5.15,.52,'out'],[5.94,.49],[6.08,.115,'fall']]),f:yol([[0,B+.86],[3.6,B+.84],[4.02,B+1.46,'out'],[4.58,B+1.46],[5.15,B+2.34,'out'],[5.94,B+2.36],[6.08,B+2.32]])}
    s.o={r:yol([[0,s.r0],[3.0,0],[6.2,.0],[6.9,-.06]]),f:yol([[0,n],[2.2,n],[2.62,n+.16],[3.0,B+1.34],[3.6,B+1.34],[4.02,B+2.0,'out'],[4.58,B+2.0],[5.15,B+2.88,'out'],[6.0,B+2.92],[6.95,B+2.18],[8.0,B+2.08]]),low:yol([[0,.12],[.5,1.39-h],[2.05,1.39-h],[2.42,.55],[2.7,.45]]),tilt:yol([[0,0],[.9,.6],[2.0,1],[2.5,.1]])}
    s.sap=yol([[0,[-.40,.80,.0]],[6.1,[-.42,.86,-.05]],[7.0,[-.44,1.18,-.12]],[7.55,[-.46,1.25,-.17],'out'],[7.80,[-.48,1.31,-.16]],[8.02,[-.04,.80,-.62],'in']])},
   oyna(t){const o=s.o,h=s.h,yatakta=!!s.tavan,cu=s.kam.u(t),kf=s.kam.f(t)
    if(cross(.02))ses('bahce-soluk-3',loc(0,h+.2,1.1),{near:.8,volume:.9});if(cross(1.05))ses('bahce-kokla-1',loc(0,h,.95),{near:.7,volume:.9});if(cross(2.12))ses('y-cizme',loc(0,.1,1.4),{near:1,volume:.5})
    if(cross(2.45))ses('y-sindir',null,{volume:.55});if(cross(3.10)){ses('y-bilek',loc(.1,.15,.9),{volume:1});ses('y-irkil',null,{volume:1,delay:.04});sound.duck(6,.05)}
    if(cross(3.58)){ses('y-cek-1',null,{volume:1});ses('y-cekil',null,{volume:.9})}if(cross(4.14))ses('y-tirnak',loc(-.3,.1,kf),{volume:.9});if(cross(4.59))ses('y-cek-2',null,{volume:1})
    if(cross(6.05))ses('y-birak',loc(.1,.05,2.3),{volume:1});if(cross(6.3))ses('y-cizme',loc(.1,.1,2.2),{near:1.2,volume:.9});if(cross(7.3))ses('bahce-kulak-1',loc(0,1.4,2.0),{near:1,volume:.8});if(cross(8.0))darbe()
    const ayak=[s.ayak.r(t)+.018*sin(t*19)*step(3.2,3.3,t)*(1-step(5.95,6.02,t)),s.ayak.u(t),s.ayak.f(t)]
    // Bilekten dize: diz kameranın önünde ve altında kalır.
    yon=don(kf);at(b,...ayak);{const L=.50,du=(yatakta?.078:.125)+(yatakta?.077:.03)*step(3.6,4,t)-ayak[1],dr=.17;at(z,ayak[0]+dr,ayak[1]+du,ayak[2]-Math.sqrt(max(.0125,L*L-du*du-dr*dr))).sub(b)}dir(y,0,-1,-.30);koy(bacak,b,z.clone(),y.clone());bacak.visible=t>2.7
    // Uyluk dizden, kameranın altındaki kalçaya gider.
    a.copy(bacak.position).addScaledVector(z.set(0,0,1).applyQuaternion(bacak.quaternion),.515);at(b,.15,max(.07,cu-.25),kf-.10);z.copy(b).sub(a);const ul=z.length();koy(but,a,z.clone(),dir(new V(),0,1,.1));but.scale.z=max(.4,ul/.46);but.visible=bacak.visible
    yon=don(o.f(t));adam(o.r(t),o.f(t),0)
    // Yol kıvrılsa da yüzü hep bize dönüktür.
    if(s.iz){at(c,s.kam.r(t),0,kf);body.group.rotation.y=atan2(c.x-body.group.position.x,c.z-body.group.position.z);body.group.updateMatrixWorld(true)}
    if(t<3.04){
     body.group.visible=t<2.56;body.elsiz('L',false);for(const k in el)el[k].visible=false
     body.seize(0,{low:o.low(t)+.016*sin(t*2.6)*step(.5,.9,t),lean:0,back:false,tilt:o.tilt(t),sniff:0})
     // Donuk durmaz: iki kez burnunu çeker, başını bize doğru yavaşça yatırır.
     const cek=v=>exp(-(((t-v)/.11)**2));body.bones.Head.rotateX(-.055*(cek(1.12)+cek(1.38)+.7*cek(1.62)));body.bones.Head.rotateZ(.13*step(.7,1.9,t));body.bones.Head.rotateY(.05*sin(t*1.7));body.otur(s.dt,.4)
    }else{
     const cek=step(3.58,3.9,t)*(1-step(5.94,6.1,t)),as=step(3.58,4.02,t)*(1-step(4.02,4.5,t))+step(4.58,5.0,t)*(1-step(5.1,5.8,t)),egil=t<3.58?1.05:lerp(1.0,.66,step(3.6,4.2,t))*(1-step(6.0,6.8,t))+.22*step(6.8,7.5,t)+.62*step(7.80,8.02,t)
     const w=t*8.2,wl=t>3.6&&t<5.2||t>6.2&&t<6.95?1:0,di=t<3.7?.92*(1-step(3.58,3.76,t)):0,bos=step(6.0,6.3,t)
     body.oyna({hips:[0,-46*cek,-70*as],turn:[.16*egil-.42*as,0,0],feet:[[-104,-110+100*sin(w)*wl,0,30*max(0,cos(w))*wl],[98,90-100*sin(w)*wl,0,30*max(0,-cos(w))*wl]],diz:di,
      rot:{Spine:[.10+.52*egil,0,0],Chest:[.08+.42*egil,.10*cek,0],Neck:[.02,0,0],Head:[lerp(-.10,.30,bos),0,.05*sin(t*1.7)],...(bos?{'Arm.L':[.12,0,-.16],'Forearm.L':[-.30,0,0]}:{})}})
     if(t<5.98){at(b,ayak[0]+.004,ayak[1]+.030,ayak[2]-.020);dir(c,.5,.2,.6);const k=step(3.02,3.13,t);if(k<1)b.lerp(at(a,.42,.30,s.B+1.5),1-k);kavra('bilek',b,dir(c,.55,.35,.45),dir(new V(),1,.12,.10))}
     else{for(const k in el)el[k].visible=false;body.elsiz('L',false)}
     if(t>5.9)kanca(s.sap(t).map((v,i)=>i===2?v+o.f(t):v),[-.7,-.3,.3]);else if(cek>.1)kanca([-.30,.74,o.f(t)-.30],[-.8,.1,.4])
     body.otur(s.dt,.5)
    }
    // Tutunma: sol elimiz döşemeye yapışır, ikinci çekişte tırnaklarıyla kayar.
    const sol=biz[0];yon=don(kf);if(t>3.92&&t<5.35){const k=step(3.92,4.14,t),kay=step(4.60,5.1,t);// El, tutunduğu andaki yönde kalır: yol kıvrılırken döşemeden kopmaz.
     const f0=s.B+.45,duz=(v,r,u,f)=>{yon=don(f0);at(m0,0,0,f0);return dir(v,r,u,f-f0).add(m0)};duz(b,-.27+.012*sin(t*23)*(1-kay),lerp(.30,.062,k),lerp(kf+.10,s.B+.90,k)+.16*kay);duz(a,-.33,cu-.14,kf-.30);z.copy(a).sub(b);dir(y,0,1,.35);koy(sol,b,z.clone(),y.clone())}else sol.visible=false
    const tr=t<3.0?.3:t<6?1:.5;kamera([s.kam.r(t)+shake(t,.0040*tr),cu+shake(t+3,.0038*tr),kf],[s.bak.p(t)+shake(t+1,.010*tr),s.bak.y(t)+shake(t+2,.010*tr,.8),s.bak.r(t)])
    t<3.0?isik([.55,h+.10,s.f0-.90],(s.f0-s.B>1?.34:.16)*step(.3,.8,t)*(1-step(2.0,2.5,t)),0xdfe4e6,1.8):isik([lerp(.55,-.60,step(6.0,6.9,t)),lerp(.62,1.1,step(6.0,6.9,t)),kf+lerp(.30,.45,step(6.0,6.9,t))],.75*step(3.04,3.2,t),0xffdcae,3.0)
    yon=0;s.goz=1.3
   }},
  // ── Çekip çıkarır ─────────────────────────────────────────────────────────────
  // Paravan, perde, dolap: önünde durur, eğilir, aralıktan tek gözüyle içeri bakar; bir an çekilir, sonra kolu içeri dalar.
  // Gerisi önden yakalanıştır, duvar yerine dışarı çekiş.
  cekip:{sure:9.1,kur(){const S0=s.spot,ac=hypot(S0.out[0]-S0.at[0],S0.out[1]-S0.at[2]);s.geri=-min(1.1,ac);s.duvar=false;SAHNE.on.kur();s.kay=3.0;
    // Örgünün içinden geçtiği an karanlıktadır; perde merceği siler, dolabın kapağı zaten açıktır.
    const pano=S0.id==='B3'||S0.id==='B5';s.karart=pano?[.36,.52,.84,.98]:S0.door===undefined?[.24,.36,.58,.74]:null;s.gecis=pano?.70:S0.door===undefined?.46:.50;const u=s.kam.u,h=S0.at[1];s.kam.u=t=>lerp(h,u(t),step(.2,.9,t))
    // Aralığın yeri: paravanda yırtık (sağda), dolapta ızgara, perdede kenar. [sağ, yükseklik farkı]
    const [dr,du]=S0.id==='B3'||S0.id==='B5'?[.335,.03]:S0.door!==undefined?[.02,.02]:[.20,.02];s.goz0=[dr,h+du]
    s.on2={r:yol([[0,s.r0-.35],[.9,dr],[2.35,dr],[2.75,dr-.12],[3.0,.05]]),f:yol([[0,s.f0+.10],[.9,s.f0-.10],[1.25,.74],[2.30,.72],[2.70,.98],[3.0,.92]]),cok:yol([[0,0],[.75,0],[1.3,1],[2.30,1],[2.65,.15],[3.0,0]]),yan:yol([[0,0],[1.1,0],[1.6,.16],[2.2,.10],[2.6,0]])}},
   oyna(t){const T=t-s.kay
    if(T<0){const o=s.on2,k=step(2.86,3.0,t),c1=o.cok(t),duy=v=>s.was<v&&t>=v,ind=max(0,1.545-s.goz0[1])*c1
     if(duy(.05))ses('y-cizme',loc(-.2,.1,s.f0),{near:1,volume:.6});if(duy(1.0))ses('bahce-soluk-3',loc(s.goz0[0],s.goz0[1],.6),{near:.6,volume:.8});if(duy(1.75))ses('bahce-yutkun-1',loc(s.goz0[0],s.goz0[1],.6),{near:.5,volume:.8});if(duy(2.25))ses('bahce-tut-1',loc(s.goz0[0],s.goz0[1],.6),{near:.6,volume:1})
     const D=s.duz??=[0,0,0];adam(o.r(t)+D[0]*c1,o.f(t)+D[2]*c1,0);const w=t<.9?t*7:0,wl=t<.9?1:0
     body.oyna({hips:[0,(-ind*.74+D[1]*c1)/.00185,-40*c1],feet:[[-96,-50+70*sin(w)*wl,0,26*max(0,cos(w))*wl],[90,60-70*sin(w)*wl,0,26*max(0,-cos(w))*wl]],rot:{Spine:[.14+.26*c1+.34*k,0,0],Chest:[.10+.20*c1+.22*k,0,0],Neck:[-.05,0,0],Head:[-(.19+.46*c1)-.5*k,0,-o.yan(t)]}})
     kanca([o.r(t)-.42,.86-ind*.5,o.f(t)])
     if(k>0){at(b,lerp(.30,.04,k),lerp(1.05,s.spot.at[1]-.10,k),lerp(.70,.27,k));dir(c,.66,-.62,.28);kavra('yaka',b,c,dir(new V(),.12,1,-.10))}else{for(const n in el)el[n].visible=false;body.elsiz('L',false)}
     body.otur(s.dt,.4)
     // Gözü aralığa tam oturur: kalan fark her karede kapanır.
     if(c1>.3){const e=body.eye(new V()),g=.22;a.copy(e).sub(O);D[0]+=g*(s.goz0[0]*1.0-.028-(a.x*R.x+a.z*R.z));D[1]+=g*(s.goz0[1]-.034-a.y);D[2]+=g*(.56-(a.x*F.x+a.z*F.z))}
     // Bakışımız göze kayar; o çekilince nefesimizi tutup aralığa bakarız.
     const by=-.62*atan2(s.goz0[0],.72)*step(.9,1.6,t)*(1-step(2.8,3.0,t));kamera([shake(t,.0022),s.spot.at[1]+shake(t+3,.0022),0],[lerp(s.pit0,.02,step(0,.6,t)),s.del*(1-step(0,.6,t))+by+shake(t,.006),0]);isik([s.goz0[0]*.86,s.goz0[1]+.05,.405],.085*step(1.0,1.6,t)*(1-step(2.25,2.6,t)),0xe6dcc8,1.2);s.goz=1.3;return
    }
    SAHNE.on.oyna(T);if(cross(s.gecis)){if(s.spot.door===undefined)ses('sakla-cik',null,{volume:1});else ses('dolap-sac-ac',null,{volume:.7})}
    const q=s.karart;s.ort=q?step(q[0],q[1],T)*(1-step(q[2],q[3],T)):0
   }}
 }

 function basla(kind,o){
  // o: {x,z,h,yaw,pitch,him:[x,z],soft,spot}
  F.set(o.him[0]-o.x,0,o.him[1]-o.z);let d=F.length();if(d<.05){F.set(-sin(o.yaw),0,-cos(o.yaw));d=.6}F.normalize();if(kind==='arka')F.set(-sin(o.yaw),0,-cos(o.yaw))
  R.set(-F.z,0,F.x);O.set(o.x,o.h,o.z)
  // Arkasındaki duvara kadar götürür; duvar uzaksa boşlukta kolunun ucunda sarsıp durdurur.
  let geri=0;while(geri<1.12&&clear(o.x-F.x*(geri+.05),o.z-F.z*(geri+.05)))geri+=.04
  const duvar=geri<1.1;if(!duvar)geri=.6
  yon=0;s={kind,duvar,kay:0,t:0,was:-1,dt:0,fx:[],soft:o.soft,psi:atan2(-F.x,-F.z),pit0:o.pitch,f0:max(.62,d),r0:0,geri,isik:0,sersem:0,goz:1.3,o:null}
  s.del=atan2(sin(o.yaw-s.psi),cos(o.yaw-s.psi));Object.assign(s,o.ek)
  lampWas.c.copy(face.color);lampWas.i=face.intensity;lampWas.d=face.distance
  s.sahne=SAHNE[kind];s.sahne.kur();body.close.value=0;body.lamp.value=.55;return s.sahne.sure
 }
 function adim(dt){
  s.dt=dt;s.was=s.t;s.t+=dt;s.sahne.oyna(s.t)
  if(s.isik>0&&(s.isik-=dt)<=0)opak(flas,0)
  if(s.sersem>0){const k=s.t-(s.vurdu??=s.t);fx.dream((s.soft?.4:1)*(min(1,.95*exp(-k*2.1)+.20*exp(-k*.35))),(s.soft?0:1)*.020*exp(-k*.6)*(1+.4*sin(k*2.6)))}
  opak(bogu,min(1,(s.bogul??0)+(s.sersem?.35:0)));// Konfor kipinde ani dönüş ve savruluş göz kırpışının ardında kalır.
  let kirp=0;if(s.soft)for(const [p,q] of s.hizli??[]){const T=s.t-s.kay;kirp=max(kirp,step(p-.12,p,T)*(1-step(q,q+.22,T)))}
  opak(kara,max(.94*(s.ort??0),.97*kirp,step(s.sahne.sure-.22,s.sahne.sure-.02,s.t)))
  return s.t>=s.sahne.sure
 }
 // Karanlık, kapaklar (uyanis.js) devralana dek kalır.
 function bitir(){
  for(const o of props)o.visible=false
  body.elsiz('L',false);body.elsiz('R',false);face.color.copy(lampWas.c);face.intensity=lampWas.i;face.distance=lampWas.d
  opak(bogu,0);opak(flas,0);opak(kara,0);fx.dream(0,0);sound.veil(0);const r=s;s=null;return r
 }
 return {basla,adim,bitir,get goz(){return s?.goz??1.3},get etkin(){return !!s},get bakis(){return s?[s.yaw,s.pitch]:null},get t(){return s?.t??0},sustur(){for(const f of s?.fx??[])f?.stop()},SAHNE,ara:{at,dir,koy,kavra,ses,loc,kamera,adam,isik,cross,darbe,kanca,step,lerp,yol,shake,biz,bacak,omuz,el,get s(){return s},body,F,R,O}}
}
