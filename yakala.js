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
const shake=(t,a,k=1)=>a*(sin(t*31*k)*.6+sin(t*47.3*k+1.3)*.4)

export function yakalama({scene,cam,surfaces,face,fx,body,clear,level}){
 const kit=limbs(surfaces),el={omuz:kit.glove('omuz'),yaka:kit.glove('yaka'),bilek:kit.glove('bilek')},bacak=kit.leg(),omuz=kit.omuz()
 const m=materials(surfaces),biz=[-1,1].map(s=>{const o=new T.Group(),i=new T.Group();for(const [g,mat] of [[mine(s<0),m.hide],[jacket(s<0),m.fabric]]){const q=new T.Mesh(g,mat);q.frustumCulled=false;q.castShadow=q.receiveShadow=true;i.add(q)}i.scale.x=s;i.position.y=-.02;o.add(i);o.visible=false;return o})
 const props=[...Object.values(el),bacak,omuz,...biz];scene.add(...props)
 const perde=document.createElement('div');perde.id='yakala';perde.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:1'
 perde.innerHTML='<i style="position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse 74% 82% at 50% 50%,#0000 22%,#050202d9 74%,#050202 100%)"></i><i style="position:absolute;inset:0;opacity:0;background:#e9e2d4"></i><i style="position:absolute;inset:0;opacity:0;background:#020202"></i>'
 document.body.append(perde);const [bogu,flas,kara]=perde.children
 const lampWas={c:new T.Color(),i:0,d:0},F=new V(),R=new V(),O=new V(),a=new V(),b=new V(),c=new V(),x=new V(),y=new V(),z=new V(),q=new T.Quaternion(),m4=new T.Matrix4(),K=new Float32Array(6)
 let s=null
 const at=(v,r,u,f)=>v.set(O.x+R.x*r+F.x*f,O.y+u,O.z+R.z*r+F.z*f)
 const dir=(v,r,u,f)=>v.set(R.x*r+F.x*f,u,R.z*r+F.z*f)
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
  const k=s.soft?.32:1;kicks(s.vur,s.t,K)
  at(cam.position,p[0]+K[0]*k,max(.085,p[1]+K[1]*k),p[2]+K[2]*k)
  s.yaw=s.psi+ya+K[4]*k;s.pitch=pit+K[3]*k
  cam.rotation.set(s.pitch,s.yaw,(ro+K[5]*k)*(s.soft?.55:1),'YXZ');cam.updateMatrixWorld()
 }
 const adam=(r,f,yaw)=>{at(a,r,0,f);body.group.position.copy(a);body.group.rotation.y=s.psi+PI+PI+yaw;body.group.visible=true;body.group.updateMatrixWorld(true)}
 const isik=(p,i,renk=0xffdcae,d=3.2)=>{at(face.position,...p);face.color.setHex(renk);face.intensity=i;face.distance=d;face.updateMatrixWorld()}
 const cross=v=>s.was<v&&s.t>=v
 const opak=(e,v)=>{e.style.opacity=v<.004?'0':v.toFixed(3)}
 // Sapla vuruş: iki karelik parlama, çınlama, netliği kaçan görüntü.
 function darbe(){flas.style.opacity=s.soft?'0':'.62';s.isik=.10;s.sersem=1;fx.adapt?.(s.soft?.8:2.2);ses('y-sap',null,{volume:1});ses('y-inle',null,{volume:.8,delay:.03});ses('y-cinlama',null,{volume:.55,delay:.05});sound.duck(6,.05);sound.veil(620)}

 // Kancayı kaldıran sağ kol: el yolu yerel eksende, kamera hizasından (r,u,f).
 function kanca(p,hint=[.8,-.35,.35]){at(b,...p);dir(c,...hint);body.kol('R',b,c)}

 const SAHNE={
  // ── Önden ─────────────────────────────────────────────────────────────────────
  on:{sure:6.1,kur(){const D=s.geri;s.D=D;s.vur=[[.19,[0,-.02,.05],[-.10,.02,.05],6,9],[.98,[0,.035,-.03],[.17,-.05,.07],4.6,6.5],[1.02,[.02,0,.012],[0,.05,.04],13,11],[3.16,[-.05,.02,-.06],[.22,-.40,.30],5.2,5],[3.84,[0,.06,0],[.10,.03,-.16],6,8.5]]
    s.kam={r:yol([[0,0],[3.16,0],[3.84,.34,'io']]),u:yol([[0,1.46],[.3,1.47],[.98,1.50,'out'],[1.5,1.45],[3.16,1.45],[3.84,.135,'fall']]),f:yol([[0,0],[.19,0],[.34,.07,'out'],[.98,-D,'in'],[3.16,-D],[3.84,-D-.10]])}
    s.bak={p:yol([[0,s.pit0],[.19,-.02],[.98,.10],[1.3,.0],[2.3,.035],[3.16,.05],[3.84,-.02],[6.1,.03]]),y:yol([[0,s.del],[.19,s.del*.35,'out'],[.5,0],[2.9,0],[3.14,-.16,'out'],[3.84,-.10],[4.6,.06],[6.1,.02]]),r:yol([[0,0],[.98,.05],[1.6,-.035],[3.16,-.02],[3.84,1.36,'in'],[4.2,1.31],[6.1,1.38]])}
    s.o={f:yol([[0,s.f0],[.19,.78,'out'],[.34,.72],[.98,.72-D,'in'],[1.35,.68-D],[2.3,.62-D],[2.62,.70-D],[2.98,.76-D],[3.16,.60-D,'in'],[3.6,.92-D],[4.0,.94-D],[4.7,.50-D],[6.1,.48-D]]),r:yol([[0,s.r0],[.19,.03],[3.2,.03],[3.9,.18],[4.6,.10]]),lean:yol([[0,.22],[.19,.40,'out'],[.98,.20],[1.4,.30],[2.3,.46],[2.7,.12],[2.98,.02],[3.14,.44,'in'],[3.6,.20],[4.4,.10]]),bas:yol([[0,.02],[.98,.0],[1.45,-.05],[1.75,-.02],[2.3,.0],[2.98,-.06],[3.4,.25],[4.6,.62],[6.1,.75]]),yan:yol([[0,0],[1.35,0],[1.9,.13],[2.35,.10],[2.6,-.03]]),diz:yol([[0,0],[4.72,0],[5.5,1]])}
    s.sap=yol([[0,[.34,.98,.62]],[2.38,[.36,1.02,.52]],[2.72,[.47,1.62,.60],'out'],[2.92,[.38,1.88,.56],'io'],[3.02,[.39,1.92,.58]],[3.16,[.05,1.52,.20],'in'],[3.34,[-.16,1.24,.34],'out'],[3.9,[.30,.86,.40]],[6.1,[.32,.84,.42]]])},
   oyna(t){const D=s.D,o=s.o,lean=o.lean(t),diz=o.diz(t),cu=s.kam.u(t),hold=t>.16&&t<3.2
    if(cross(.17)){ses('y-kavra',null);ses('y-irkil',null,{volume:.9,delay:.04})}
    if(cross(.36))ses('y-savur',loc(0,.1,-.2),{volume:.8});if(cross(.95)){ses('y-duvar',null,{volume:1});sound.duck(2.4,.1)}
    if(cross(1.32))ses('bahce-kokla-2',loc(0,1.5,.3-D),{near:.6,volume:.9});if(cross(1.95))ses('bahce-kulak-1',loc(0,1.5,.3-D),{near:.7,volume:1})
    if(cross(3.13))darbe();if(cross(3.80))ses('y-dusus',null,{volume:1});if(cross(4.12))ses('y-cizme',loc(.1,.1,.7-D),{near:1,volume:.9})
    adam(o.r(t),o.f(t),0)
    const w=t<.98?t*9:t>3.3&&t<4.75?(t-3.3)*5.2:0,l=t<.98||t>3.3&&t<4.75?1:0
    body.oyna({hips:[0,-20*lean-10,40*lean],turn:[.10*lean,.10*sin(w)*l,0],feet:[[-92,-60+90*sin(w)*l,.12*max(0,sin(w+1.2))*l,34*max(0,cos(w))*l],[88,70-90*sin(w)*l,.12*max(0,sin(w-1.9))*l,34*max(0,-cos(w))*l]],diz,
     rot:{Spine:[.16+.42*lean+.30*diz,0,.02],Chest:[.10+.34*lean+.18*diz,-.12,.02],Neck:[-.06-.20*lean,0,0],Head:[o.bas(t)-(.30+.56*lean+.48*diz),.04*o.yan(t),-o.yan(t)]}})
    kanca([s.sap(t)[0],s.sap(t)[1],s.sap(t)[2]+s.kam.f(t)])
    // Yumruk askıyı toplar; bırakınca aşağı iner. Sonda açık el merceği kapatır.
    if(t<3.34){const k=step(.02,.19,t),d=step(3.14,3.34,t);at(b,.05*(1-k)+.035-.10*d,lerp(1.16,cu-.118,k)-.34*d+.004*sin(t*21),s.kam.f(t)+lerp(.46,.262,k)+.12*d);dir(c,-.55,-.75,.25);dir(x,.12,1,-.10);const up=x.clone();kavra('yaka',b,c,up)}
    else if(t>4.62){const k=step(4.62,5.62,t);at(b,lerp(.02,.33,k),lerp(.70,.15,k),lerp(.30,.115,k)-D-.10);dir(c,-.9,.5,.2);kavra('omuz',b,c,dir(new V(),-.15,.25,-1))}
    else{for(const k in el)el[k].visible=false;body.elsiz('L',false)}
    body.otur(s.dt,.5)
    const tr=(t>.3&&t<3.1?1:0)*(s.soft?.3:1);kamera([s.kam.r(t)+shake(t,.0028*tr),cu+shake(t+3,.0034*tr),s.kam.f(t)],[s.bak.p(t)+shake(t+1,.010*tr),s.bak.y(t)+shake(t+2,.012*tr,.8),s.bak.r(t)])
    // Fener elden kayar: önce yüzünü alttan tarar, sonra yere düşüp botlarını yalar.
    t<3.16?isik([lerp(.30,-.40,step(.15,.95,t)),lerp(1.0,1.50,step(.15,1.0,t)),lerp(.30,.10,step(.2,1,t))-D*step(.3,.98,t)],lerp(0,.95,step(.1,.5,t))*(1-.45*max(0,sin(t*23))*step(.95,1,t)*(1-step(1.15,1.5,t))),0xffdcae,2.6):isik([-.42,.10,.18-D],1.5*step(3.5,3.86,t)*(1-.8*step(5.1,5.7,t)))
    s.goz=yol([[4.3,1.3],[4.62,.42],[4.9,.78],[5.35,.30],[5.52,.44],[5.9,0]])(t)
   }},
  // ── Arkadan ───────────────────────────────────────────────────────────────────
  // Baştaki yön oyuncunun baktığı yöndür; adam -f tarafında.
  arka:{sure:6.6,kur(){
    s.vur=[[.10,[-.03,-.075,.02],[-.13,.04,.17],3.6,5.5],[1.02,[-.006,-.022,0],[-.02,.01,.05],4,8],[1.86,[0,.02,.03],[.06,-.14,-.10],4.4,6],[2.02,[0,.03,-.02],[.12,.02,0],6,8]]
    s.kam={r:yol([[0,0],[1.5,0],[1.86,.05],[6.6,.02]]),u:yol([[0,1.46],[.3,1.42],[.76,1.505],[1.46,1.50],[2.05,1.47],[2.6,1.51],[3.6,1.54],[4.4,1.52],[5.4,1.16,'in'],[6.3,.62,'in']]),f:yol([[0,0],[.14,.05,'out'],[.6,.02],[1.5,0],[1.86,-.05],[6.6,-.03]])}
    s.bak={p:yol([[0,s.pit0],[.40,s.pit0-.03],[.76,-.60,'io'],[1.44,-.56],[1.80,.02],[2.3,.10],[4.2,.20],[5.4,.62],[6.6,.92]]),y:yol([[0,0],[.42,.03],[.76,1.12,'io'],[1.44,1.04],[1.86,PI+.10,'io'],[2.06,PI],[4.3,PI-.03],[6.6,PI+.18]]),r:yol([[0,0],[.3,.05],[.76,.10],[1.44,.07],[1.66,-.24],[1.92,.03],[4.2,.05],[6.4,.42]])}
    s.o={f:yol([[0,-min(1.05,s.f0)],[.10,-.56,'out'],[1.5,-.54],[1.90,-.74],[2.4,-.72],[3.8,-.63],[5.4,-.66]]),r:yol([[0,-.04],[.12,-.10],[1.5,-.08],[1.9,0]]),lean:yol([[0,.1],[.12,.34,'out'],[.8,.30],[1.3,.42],[1.86,.22],[2.4,.34],[4.2,.38],[5.6,.66]])}
    s.guc=yol([[2.05,0],[2.5,1,'out'],[3.5,.95],[4.5,.35],[5.0,0]])},
   oyna(t){const o=s.o,lean=o.lean(t),cu=s.kam.u(t),kf=s.kam.f(t)
    if(cross(.09)){ses('y-omuz',loc(-.22,1.4,0),{volume:1});ses('y-irkil',null,{volume:1,delay:.10});sound.duck(5,.05)}
    if(cross(.62))ses('bahce-kulak-2',loc(-.10,1.5,-.24),{near:.5,volume:1});if(cross(1.55))ses('y-kavra',null,{volume:.9})
    if(cross(2.0)){ses('y-bogaz',null,{volume:1});ses('y-bogul',null,{volume:1,delay:.12})}if(cross(2.75))s.mir=ses('bahce-mirilti-7',loc(0,1.55,-.4),{near:.8,volume:.9});if(cross(3.6))ses('y-bogul',null,{volume:.7,rate:.9});if(cross(5.9))ses('y-dusus',null,{volume:.8,muffle:700})
    adam(o.r(t),o.f(t),PI)
    const once=t<1.62
    body.oyna({hips:[0,-14*lean,36*lean],turn:[.10*lean,0,0],feet:[[-96,-70,0,0],[86,62,0,0]],
     rot:{Spine:[.14+.40*lean,once?-.16:0,.02],Chest:[.08+.34*lean,once?-.22:-.04,0],Neck:[-.05-.2*lean,0,0],Head:[-(.22+.54*lean)+(once?.10:.02)+.30*step(4.6,5.8,t),once?.28:.06*step(2.6,3.6,t),once?.10:.17*step(2.5,3.7,t)-.10*step(4.2,5.2,t)]}})
    // Sağ el kancayı yanda, aşağıda tutar: bu sefer ona ihtiyacı yok.
    kanca([once?.34:-.36,.92,o.f(t)-.02],once?[.8,-.3,-.4]:[-.8,-.3,-.3])
    if(t<1.52){
     // Omuz: el iner, kumaş çöker, parmaklar sıkar.
     const k=step(-.02,.10,t),sik=step(.98,1.16,t)+.5*step(1.44,1.54,t),dip=K[1]*.6;at(b,lerp(-.24,-.178,k),lerp(1.70,1.352,k)+dip-.010*sik,lerp(-.20,.012,k)+.02*step(1.40,1.52,t));dir(c,-.35,.5,-.8)
     kavra('omuz',b,c,dir(new V(),.05,1,.18+.10*sik));el.omuz.scale.setScalar(1);el.omuz.children[0].scale.set(1-.03*sik,1,1-.02*sik)
     at(omuz.position,0,1.372+dip*.9-.012*sik-.006*step(.05,.12,t),0);omuz.rotation.set(0,s.psi,.03*sik);omuz.visible=t>.3
    }else{
     omuz.visible=false;const k=step(1.66,2.04,t),gev=step(5.2,6.2,t),pr=.006*sin(t*13)*s.guc(t);at(b,lerp(-.24,.0,k)+pr,lerp(1.30,cu-.128,k)-.03*gev,kf-lerp(.40,.235,k));dir(c,.6,-.7,-.2);kavra('yaka',b,c,dir(new V(),-.08,1,.22))
    }
    // Ellerimiz: bileğine yapışır, çeker, gücü biter, kayıp düşer.
    const g=s.guc(t)
    for(const [i,o2] of biz.entries()){const sg=i?1:-1;if(t<2.02||t>5.2){o2.visible=false;continue}
     const cek=.012*sin(t*9.5+i)*g,k=step(2.04,2.42+.08*i,t),dus=step(4.25+.18*i,5.05+.1*i,t);at(b,-sg*(lerp(.30,.098,k)+.05*dus),cu-lerp(.52,.118,k)+cek-.50*dus,kf-lerp(.10,.330,k)+.06*dus);dir(z,-sg*.72,-.60,.55-.25*dus);dir(y,0,.9,-.35);koy(o2,b,z.clone(),y.clone())}
    body.otur(s.dt,.5)
    const tr=t>2.1?g:t<1.5&&t>.2?.35:0;kamera([s.kam.r(t)+shake(t,.0045*tr),cu+shake(t+3,.0050*tr),kf],[s.bak.p(t)+shake(t+1,.016*tr),s.bak.y(t)+shake(t+2,.020*tr,.7),s.bak.r(t)])
    t<1.6?isik([-.62,1.78,.42],.62*step(.1,.5,t),0xffdcae,2.4):isik([-.24,1.02,-.26],lerp(.9,.42,step(4,5.6,t)))
    const nb=.5+.5*sin(t*7.4);s.bogul=step(2.4,5.0,t)*(.62+.30*nb*(1-step(4.6,5.6,t)))+.4*step(4.6,5.6,t);sound.veil(lerp(18000,420,step(3.0,5.0,t)**.35));fx.dream(.55*step(3.4,5.6,t),.016*step(3.6,5.2,t)*sin(t*2.2))
    s.goz=yol([[4.5,1.3],[4.95,.55],[5.2,.86],[5.7,.34],[5.95,.40],[6.4,0]])(t)
   }},
  // ── Saklandığı yerden ─────────────────────────────────────────────────────────
  // Baş yön açıklıktan odaya bakar; bacaklarımız açıklığa uzanmıştır. yer: kameranın saklı yeri (u: spot.at[1]).
  sakli:{sure:9.3,kur(){const h=s.spot.at[1],C=[[4.52,.50],[5.55,1.42]];s.h=h
    s.vur=[[3.52,[0,.03,.05],[-.16,.05,.10],6.5,8],[4.06,[0,.045,.02],[.20,-.06,-.12],5,6],[5.02,[.02,.05,0],[.16,.08,.16],5.5,6],[6.5,[0,.03,0],[.09,0,.05],7,9],[8.9,[0,-.04,0],[.3,.2,.4],6,6]]
    s.kam={r:yol([[0,0],[4.0,0],[5.6,.03]]),u:yol([[0,h],[3.5,h],[3.62,h+.03],[4.5,min(h,.34)],[5.55,.30],[6.3,.27]]),f:yol([[0,0],[4.0,0],[4.42,.52,'out'],[4.98,.55],[5.55,1.38,'out'],[6.4,1.44]])}
    s.bak={p:yol([[0,s.pit0],[.7,.04],[2.6,.05],[3.0,.0],[3.5,.0],[3.68,-.62,'snap'],[4.02,-.56],[4.42,.02,'out'],[4.96,-.18],[5.55,.26,'out'],[6.5,.30],[7.4,.74],[8.6,.92],[8.95,.86]]),y:yol([[0,s.del],[.6,0],[2.7,0],[3.1,.16],[3.45,-.10],[3.66,0,'snap'],[4.6,.05],[5.0,.34],[5.5,-.02],[7.2,.02],[8.9,0]]),r:yol([[0,0],[3.6,.05],[4.42,-.10],[5.0,.14],[5.6,-.06],[7.2,.05],[8.9,.10]])}
    // Bacağımız: ayak bileği (r,u,f) ve dize doğru yön.
    s.ayak={r:yol([[0,.10],[4.0,.10],[5.55,.04],[6.5,.06],[6.62,.09]]),u:yol([[0,.115],[3.55,.115],[3.9,.17],[4.5,.40,'out'],[5.0,.36],[5.55,.50,'out'],[6.42,.47],[6.56,.115,'fall']]),f:yol([[0,.74],[3.95,.70],[4.42,1.26,'out'],[4.98,1.26],[5.55,2.12,'out'],[6.42,2.16],[6.56,2.12]])}
    s.o={f:yol([[0,s.f0],[.5,1.02],[2.2,1.02],[2.7,1.18],[3.4,1.24],[4.0,1.22],[4.42,1.86,'out'],[4.98,1.86],[5.55,2.72,'out'],[6.5,2.76],[7.5,2.10],[8.9,2.02]]),low:yol([[0,.2],[.55,1.39-h],[2.25,1.39-h],[2.72,.45],[3.0,.35]]),tilt:yol([[0,0],[1.0,.6],[2.2,1],[2.7,0]])}
    s.sap=yol([[0,[-.40,.80,.0]],[6.6,[-.42,.86,-.05]],[7.7,[-.36,1.20,-.10]],[8.40,[-.30,2.02,.02],'out'],[8.70,[-.29,2.05,.04]],[8.90,[-.06,.92,-.58],'in']])},
   oyna(t){const o=s.o,h=s.h,cu=s.kam.u(t),kf=s.kam.f(t)
    if(cross(.02))ses('y-cizme',loc(0,.1,1.0),{near:1,volume:.8});if(cross(.62))ses('bahce-soluk-2',loc(0,h,.55),{near:.6,volume:.9});if(cross(1.45))ses('bahce-kokla-1',loc(0,h,.55),{near:.6,volume:.8});if(cross(2.3))ses('sandalye-don',loc(0,.1,1.2),{volume:.7})
    if(cross(2.75))ses('y-sindir',null,{volume:.6});if(cross(3.50)){ses('y-bilek',loc(.1,.15,.7),{volume:1});ses('y-irkil',null,{volume:1,delay:.03});sound.duck(6,.05)}
    if(cross(3.98)){ses('y-cek-1',null,{volume:1});ses('y-cekil',null,{volume:.9})}if(cross(4.55))ses('y-tirnak',loc(-.2,.1,kf),{volume:.9});if(cross(4.99))ses('y-cek-2',null,{volume:1})
    if(cross(6.53))ses('y-birak',loc(.1,.05,2.1),{volume:1});if(cross(6.85))ses('y-cizme',loc(.1,.1,2.0),{near:1.2,volume:.8});if(cross(8.0))ses('bahce-kulak-1',loc(0,1.4,2.0),{near:1,volume:.8});if(cross(8.88))darbe()
    const ayak=[s.ayak.r(t)+.018*sin(t*19)*step(3.6,3.7,t)*(1-step(6.4,6.5,t)),s.ayak.u(t),s.ayak.f(t)]
    // Diz, kalçadan bileğe uzanan bacağın ortasında; kalça kameranın altında.
    at(b,...ayak);dir(z,.02,min(.10,cu*.5)-ayak[1]+.10,kf+.10-ayak[2]);dir(y,0,1,.25);koy(bacak,b,z.clone(),y.clone());bacak.visible=t>3.3||cu<.9&&t>.0&&s.bak.p(t)<-.25
    adam(0,o.f(t),0)
    if(t<3.44){
     body.group.visible=t<2.86;body.elsiz('L',false);for(const k in el)el[k].visible=false
     body.seize(0,{low:o.low(t),lean:0,back:false,tilt:o.tilt(t),sniff:0});body.otur(s.dt,.4)
    }else{
     const cek=step(3.98,4.3,t)*(1-step(6.42,6.6,t)),as=step(3.98,4.42,t)*(1-step(4.42,4.9,t))+step(4.98,5.4,t)*(1-step(5.5,6.2,t)),egil=t<3.98?1.05:lerp(1.0,.62,step(4,4.6,t))*(1-step(6.5,7.2,t))+.30*step(7.2,8.0,t)+.52*step(8.70,8.9,t)
     const w=t*8.2,wl=t>4&&t<5.6||t>6.7&&t<7.5?1:0,di=t<4.1?.92*(1-step(3.98,4.16,t)):0
     body.oyna({hips:[0,-46*cek,-70*as],turn:[.16*egil-.42*as,0,0],feet:[[-104,-110+100*sin(w)*wl,0,30*max(0,cos(w))*wl],[98,90-100*sin(w)*wl,0,30*max(0,-cos(w))*wl]],diz:di,
      rot:{Spine:[.12+.52*egil,0,0],Chest:[.08+.42*egil,.10*cek,0],Neck:[.02,0,0],Head:[-.12+.16*(1-cek),0,.05*sin(t*1.7)]}})
     if(t<6.5){at(b,ayak[0],ayak[1]+.052,ayak[2]-.028);dir(c,.5,.2,.6);const k=step(3.42,3.53,t);if(k<1)b.lerp(at(a,.42,.30,1.5),1-k);kavra('bilek',b,c,dir(new V(),.10,1,-.15))}
     else{for(const k in el)el[k].visible=false;body.elsiz('L',false)}
     if(t>6.4)kanca(s.sap(t).map((v,i)=>i===2?v+o.f(t):v),[-.7,-.3,.3]);else if(cek>.1)kanca([-.30,.74,o.f(t)-.30],[-.8,.1,.4])
     body.otur(s.dt,.5)
    }
    // Tutunma: sol elimiz kenara yapışır, ikinci çekişte tırnaklarıyla kayar.
    const [sol]=[biz[0]];if(t>4.30&&t<5.9){const k=step(4.30,4.52,t),kay=step(5.0,5.45,t);at(b,-.30+.02*sin(t*23)*(1-kay),lerp(.34,.075,k),lerp(kf+.10,1.02,k)+.42*kay);dir(z,.35,.25,-.9);dir(y,0,1,.15);koy(sol,b,z.clone(),y.clone());sol.visible=true}else sol.visible=false
    const tr=t<3.4?.35:t<6.5?1:.5;kamera([s.kam.r(t)+shake(t,.0040*tr),cu+shake(t+3,.0038*tr),kf],[s.bak.p(t)+shake(t+1,.010*tr),s.bak.y(t)+shake(t+2,.010*tr,.8),s.bak.r(t)])
    t<3.4?isik([.45,h+.25,.30],.42*step(.3,.8,t)*(1-step(2.3,2.8,t)),0xffe0b8,2.2):isik([lerp(.40,-.55,step(6.4,7.4,t)),lerp(.42,1.1,step(6.4,7.4,t)),kf+lerp(.35,.55,step(6.4,7.4,t))],.95*step(3.44,3.6,t),0xffdcae,3.0)
    s.goz=1.3
   }}
 }

 function basla(kind,o){
  // o: {x,z,h,yaw,pitch,him:[x,z],soft,spot}
  F.set(o.him[0]-o.x,0,o.him[1]-o.z);let d=F.length();if(d<.05){F.set(-sin(o.yaw),0,-cos(o.yaw));d=.6}F.normalize();if(kind==='arka')F.set(-sin(o.yaw),0,-cos(o.yaw))
  R.set(-F.z,0,F.x);O.set(o.x,o.h,o.z)
  let geri=0;while(geri<.72&&clear(o.x-F.x*(geri+.05),o.z-F.z*(geri+.05)))geri+=.04
  s={kind,t:0,was:-1,dt:0,fx:[],soft:o.soft,psi:atan2(-F.x,-F.z),pit0:o.pitch,f0:max(.62,d),r0:0,geri,isik:0,sersem:0,goz:1.3,o:null}
  s.del=atan2(sin(o.yaw-s.psi),cos(o.yaw-s.psi));Object.assign(s,o.ek)
  lampWas.c.copy(face.color);lampWas.i=face.intensity;lampWas.d=face.distance
  s.sahne=SAHNE[kind];s.sahne.kur();body.close.value=0;body.lamp.value=.55;return s.sahne.sure
 }
 function adim(dt){
  s.dt=dt;s.was=s.t;s.t+=dt;s.sahne.oyna(s.t)
  if(s.isik>0&&(s.isik-=dt)<=0)opak(flas,0)
  if(s.sersem>0){const k=s.t-(s.vurdu??=s.t);fx.dream((s.soft?.4:1)*(min(1,.95*exp(-k*2.1)+.20*exp(-k*.35))),(s.soft?0:1)*.020*exp(-k*.6)*(1+.4*sin(k*2.6)))}
  opak(bogu,min(1,(s.bogul??0)+(s.sersem?.35:0)));opak(kara,step(s.sahne.sure-.22,s.sahne.sure-.02,s.t))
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
