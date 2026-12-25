import * as T from 'three'
import * as sound from './sound.js'
import {proxy} from './interact.js'
import {X,Z,WEDGE,NAILS} from './loft-routes.js'
import {FLOOR} from './loft.js'
import {goz} from './visibility.js'

// Servis bacası: üst kattaki odadan B1'in asma tavanına (captive.js, `baca` kipi).
//  giriş  sandığın dibinden hava gelir, altından onun mırıltısı. Çakılı takoz kerpetenle sökülür, sandık iki
//         hamlede itilir, yeni çivili tahta kalkar. Her iş gürültü yapar; mırıltı susarsa dinliyordur.
//  yol    W ile sürünülür. O altından geçerken kıpırdayan paneli çıtlatır, sürdüren önüne düşer.
//  çıkış  panel çatlar, kırılır, oyuncu B1'in gerçek tavanından gerçek zeminine iner. Delik kalır (tavan.js).
// Gürültü kendiliğinden söner (iner, sn'de). dolu olunca yukarı bakmaya çıkar.
export const GURULTU={dolu:1,susar:.6,iner:.034,zorla:.12,takoz:.22,it:[.32,.4],civi:.2,tahta:.28}
const ADIM=.3,SURE=1.04,GOZ=2.92,MENFEZ=-6.76
const {sin,cos,atan2,hypot,min,max,abs,sqrt,exp,PI}=Math,lerp=T.MathUtils.lerp
const ease=t=>{t=min(1,max(0,t));return t*t*(3-2*t)},span=(a,b,t)=>ease((t-a)/(b-a)),wrap=a=>atan2(sin(a),cos(a))

// o: captive.js'in iç durumu (dt, low, bound, free, body, coming, inside) ve üreteç yardımcıları.
export function servis(g,o){
 const {P,act,keys,cam,torch}=g,{paths,until,run}=o,tavan=g.layout.tavan
 const taze=()=>({kerpeten:false,takoz:0,hamle:0,kay:0,civi:[0,0],tahta:0,gurultu:0,asagi:false,kirik:false,bitti:null,adim:0})
 let s=taze(),is=null,mir=null,ara=0,sustu=false,egik=0,yan=0,sars=0,sarsT=0,esinti=null,ezgi=0
 const ses=(ad,yedek,pos,opt={})=>sound.at(ad,pos,opt)||(yedek?sound.at(yedek,pos,opt):false)
 const duy=n=>{s.gurultu+=n}
 // Ham süre: 0-1, yumuşatmadan.
 function*kare(len,f){let t=0;while(t<len){t=min(len,t+o.dt);f(t/len);yield 0}}
 const poz=()=>({x:P.x,z:P.z,yaw:P.yaw,pitch:P.pitch,low:o.low})
 const git=(a,b,e)=>{o.low=lerp(a.low,b.low,e);g.pose(lerp(a.x,b.x,e),lerp(a.z,b.z,e),a.yaw+wrap(b.yaw-a.yaw)*e,lerp(a.pitch,b.pitch,e))}
 // İşin başı: göz h yüksekte. Fener sağ aşağıyı aydınlatır; iş kadrajın o yanında kalsın diye bakış biraz sola, yukarı.
 const isBasi=(x,h,z,[a,b,c],sol=.24,ust=.17)=>({x,z,low:h-1.46,yaw:atan2(x-a,z-c)+sol,pitch:atan2(b-FLOOR-h,hypot(a-x,c-z))+ust})
 // Diz çöküp işe eğilir, iş bitince yerinde doğrulur.
 function*egil(to,len=.75){const a=poz();o.bound=true;yield* kare(len,t=>git(a,to,ease(t)))}
 function*dogrul(len=.7){const a=poz(),b={...a,low:0,pitch:a.pitch*.62,z:min(a.z,-6.3)};yield* kare(len,t=>git(a,b,ease(t)));o.bound=false}
 const basla=make=>{is=run(function*(){try{yield* make()}finally{alet(false)}})}

 // ── Eldeki kerpeten ─────────────────────────────────────────────────────────────
 const el=()=>paths.alet()
 function alet(on){if(on||s.elde){s.elde=on;el().group.visible=on}}
 // [x,y,z] çenenin ağzı; a: sapın yatayla açısı, yan: sapın kuzeyden doğuya (oyuncunun soluna) dönüşü, ac: çene aralığı.
 const omuz=new T.Vector3()
 function tut(x,y,z,a,yan=0,ac=0){
  const c=cos(P.yaw),n=sin(P.yaw)
  omuz.set(cam.position.x-.24*c+.12*n,cam.position.y-.27,cam.position.z+.24*n+.12*c)
  el().tut([x,y,z],[sin(yan)*cos(a),sin(a),-cos(yan)*cos(a)],omuz);el().ac(ac)
 }

 const YAN=.95
 // Alet kadrajın soluna, aşağı iner.
 function*cekil(){const p=el().group.position.clone();yield* kare(.38,t=>{const e=t*t;tut(p.x+.34*e,p.y+.1*e,p.z-.42*e,.5,YAN,.1)})}

 // ── Giriş ───────────────────────────────────────────────────────────────────────
 const serbest=()=>o.mode==='baca'&&o.free()&&!is
 const T0=[WEDGE[0],FLOOR,WEDGE[2]]
 function*takozElle(){
  // Çıplak el: kıpırdar, çıkmaz.
  duy(GURULTU.zorla);sound.creak([T0[0],FLOOR+.05,T0[2]],{volume:.7,near:.9,rate:1.32})
  yield* kare(.42,t=>{const k=sin(t*PI)*sin(t*31);paths.wedge.rotation.set(0,.035*k,.03*k);paths.wedge.position.x=T0[0]+.0018*k})
  paths.wedge.rotation.set(0,0,0);paths.wedge.position.x=T0[0]
 }
 function*takozSok(){
  yield* egil(isBasi(T0[0]-.02,.44,-6.36,[T0[0],FLOOR+.02,T0[2]]))
  const w=paths.wedge,uc=-.05
  alet(true)
  yield* kare(.5,t=>tut(T0[0]+.16*(1-ease(t)),FLOOR+.022+.2*(1-ease(t)),T0[2]+uc-.3*(1-ease(t)),.26,YAN,.2-.13*span(.7,1,t)))
  ses('takoz-sok','bahce-tahta-4',[T0[0],FLOOR+.05,T0[2]],{volume:.95,near:1.1});duy(GURULTU.takoz)
  // İki yana kanırtır; her seferinde biraz daha gelir, sonra birden çıkar.
  yield* kare(1.15,t=>{
   const k=sin(t*PI*5)*(.35+.65*t)*(1-span(.93,1,t)),gel=.012*Math.floor(t*5)/5
   w.rotation.set(0,.2*k,.05*k);w.position.set(T0[0]+.01*k,FLOOR+.004*t,T0[2]-gel)
   tut(w.position.x+uc*sin(w.rotation.y),FLOOR+.022+.004*t,w.position.z+uc*cos(w.rotation.y),.26,YAN+.2*k,.07)
  })
  const from=w.position.clone()
  yield* kare(.62,t=>{
   const e=1-(1-t)**2.4
   w.position.set(from.x+.05*e,from.y+.16*e,from.z-.3*e);w.rotation.set(-.5*e,-.2*e,.5*e)
   const v=new T.Vector3(0,.02,uc).applyEuler(w.rotation).add(w.position);tut(v.x,v.y,v.z,.26+.3*e,YAN-.2*e,.07)
  })
  // Söktüğünü sessizce yanına bırakır.
  const bir=w.position.clone(),rz=w.rotation.clone()
  yield* kare(.55,t=>{
   const e=ease(t);w.position.set(lerp(bir.x,T0[0]+.42,e),lerp(bir.y,FLOOR+.027,e),lerp(bir.z,-6.18,e));w.rotation.set(lerp(rz.x,0,e),lerp(rz.y,.9,e),lerp(rz.z,PI/2,e))
   const v=new T.Vector3(0,.02,uc).applyEuler(w.rotation).add(w.position);tut(v.x,v.y+.004,v.z,.56,YAN-.2+.2*e,.07+.12*span(.9,1,t))
  })
  sound.at('tik-ahsap',w.position.toArray(),{volume:.3,near:.8});s.takoz=1
  yield* cekil()
  alet(false);g.dirty();yield* dogrul()
 }
 // İki hamle: ilki yerinden koparır, ikincisi köşeye dek sürer. Oyuncu omzuyla dayanır, sandıkla birlikte yürür.
 const DAYAN=.7,YOL=[.36,1.6]
 function*sandik(){
  const n=s.hamle,a=s.kay,b=YOL[n],c=paths.chest,yer=k=>({x:X-k+DAYAN,z:-5.79,yaw:PI/2,pitch:-.5,low:-.6})
  yield* egil(yer(a),n?.8:.95)
  const it=k=>{s.kay=k;c.position.x=X-k;g.dirty()}
  // Dayanır: önce yalnız gövde gider, tahta inler.
  sound.creak([X-a,FLOOR+.1,Z],{volume:.8,near:1.2,rate:.8})
  yield* kare(n?.32:.6,t=>{const p=yer(a);p.x-=.075*ease(t);p.pitch-=.07*ease(t);p.low-=.05*ease(t);git(p,p,1);c.rotation.z=.006*sin(t*40)*t})
  const cek=sound.at('bahce-suruk-1',[X-a,FLOOR+.12,Z],{near:1.6,volume:n?.92:.8,rate:n?.94:1.08});duy(GURULTU.it[n])
  // Sürtünme düz akmaz: tutar, bırakır.
  const yay=n?t=>{const u=t*4,i=Math.floor(u);return min(1,(i+span(.08,.86,u-i))/4)}:t=>1-(1-min(1,t*1.12))**2.2
  yield* kare(n?3.7:.85,t=>{
   const k=lerp(a,b,yay(t)),p=yer(k),d=k-s.kay;it(k)
   const hiz=min(1,d/max(1e-4,o.dt)/.55);p.x-=.075;p.pitch-=.07;p.low-=.05+.028*hiz+.02*sin(t*PI*(n?8:2))
   c.rotation.set(0,(n?.03:.014)*sin(t*PI*(n?4:1)),.004*hiz*sin(t*90));git(p,p,1);cek?.move?.([X-k,FLOOR+.12,Z])
  })
  it(b);c.rotation.set(0,n?.02:0,0);cek?.stop?.();s.hamle++
  if(n)sound.at('bahce-duvar',[X-b-.4,FLOOR+.2,Z],{volume:.4,near:1.2,rate:1.25})
  sars=.4;yield* dogrul(.8)
 }
 function*civi(i){
  const [nx,,nz]=NAILS[i],y=FLOOR+.012,yan=i?-1:1,goz=isBasi(nx+.04*yan,.42,-6.12,[nx,y,nz])
  yield* egil(goz,.8)
  alet(true)
  yield* kare(.5,t=>{const e=1-ease(t);tut(nx+.16*e,y+.2*e,nz-.3*e,.16+.2*e,YAN,.16-.12*span(.75,1,t))})
  ses('civi-'+(i+1),'creak',[nx,FLOOR+.04,nz],{volume:.8,near:1});duy(GURULTU.civi)
  // Çene tahtaya dayanıp kaldıraç olur: iki kez basar, çivi her seferinde biraz yükselir.
  const cik=t=>t<.42?.011*span(0,.4,t):t<.56?.011:.011+.019*span(.56,1,t)
  yield* kare(1.35,t=>{
   const h=cik(t),k=t<.42?span(0,.4,t):t<.56?1-span(.42,.56,t):span(.56,1,t)
   paths.setNail(i,h);tut(nx,y+h,nz-.004*k,.16+.46*k,YAN+.03*sin(t*46)*(1-t),.04)
   o.low=goz.low+.014*k
  })
  paths.nails[i].group.rotation.set(0,0,0);sound.at('tik-sac',[nx,FLOOR+.05,nz],{volume:.22,near:.8,rate:1.4})
  yield* kare(.5,t=>{const e=t*t;paths.setNail(i,.03+.3*e);const q=paths.nails[i].group;q.position.z-=.36*e;q.position.x+=.06*e*yan;tut(q.position.x,q.position.y+.012,q.position.z,.62-.2*e,YAN,.04)})
  paths.nails[i].group.visible=false;alet(false);s.civi[i]=1
  yield* dogrul()
 }
 // Kerpetenin ağzı tahtanın kenarına girer; kalkan kenarı el izler.
 function*tahta(){
  yield* egil(isBasi(X+.06,.56,-6.3,[X+.06,FLOOR,-5.72]),.8)
  alet(true);const kenar=(e,yon)=>{const a=e*(PI-.02);return yon>0?[X+.13,FLOOR+.004+.166*sin(a),-5.595-.166*cos(a)]:[X+.13,FLOOR+.004+.166*sin(a),-5.938+.166*cos(a)]}
  const [,y0,z0]=kenar(0,1)
  yield* kare(.5,t=>{const e=1-ease(t);tut(X+.13+.16*e,y0+.2*e,z0-.3*e,.26,YAN,.14)})
  ses('tahta-kaldir','kapi-ahsap',[X,FLOOR+.05,-5.68],{volume:.9,near:1.2});duy(GURULTU.tahta)
  yield* kare(.42,t=>{const e=.055*ease(t)+.012*sin(t*30)*(1-t);paths.setBoard(e);const [x,y,z]=kenar(e,1);tut(x,y,z,.26-.16*ease(t),YAN,.05)})
  s.acik=true
  yield* kare(.95,t=>{const e=lerp(.055,1,t<.62?ease(t/.62)*.72:.72+.28*((t-.62)/.38)**2);paths.setBoard(e);const [x,y,z]=kenar(min(e,.62),1),b=span(.6,.85,t);tut(x+.1*b,y+.12*b,z-.3*b,.1-.3*min(1,e*1.4)+.4*b,YAN,.05+.1*b)})
  sound.at('tik-ahsap',[X,FLOOR+.03,-5.5],{volume:.5,near:1,rate:.8})
  // Yanındaki çivisizdir: kenarından tutulup beriye çevrilir.
  const [,,z1]=kenar(0,-1)
  yield* kare(.4,t=>{const e=1-ease(t);tut(X+.13+.05*e,FLOOR-.006+.16*e,z1-.12*e,.5,YAN,.14-.09*span(.7,1,t))})
  sound.creak([X,FLOOR+.03,-5.85],{volume:.5,near:1,rate:1.15})
  yield* kare(.8,t=>{const e=ease(t)**1.2;paths.setBoard(1,e);const [x,y,z]=kenar(min(e,.7),-1),b=span(.55,.85,t);tut(x+.1*b,y+.1*b,z-.16*b,.5+.2*b,YAN,.05+.1*b)})
  sound.at('tik-ahsap',[X,FLOOR+.03,-6],{volume:.4,near:1,rate:.9});yield* cekil();alet(false);s.tahta=1;g.dirty()
  yield* dogrul()
 }
 const R=.97
 act.add({targets:[paths.pliersHit],range:2.2,enabled:()=>o.mode==='baca'&&o.free()&&!s.kerpeten,label:()=>'Al',use(){s.kerpeten=true;paths.pliers.visible=false;sound.at('bahce-makas-1',paths.pliers.position.toArray(),{volume:.55,near:1});g.dirty()}})
 act.add({targets:[paths.wedgeHit],range:R,enabled:()=>serbest()&&!s.takoz,label:()=>'Çek',use:()=>basla(s.kerpeten?takozSok:takozElle)})
 act.add({targets:[paths.chest],range:1.9,enabled:()=>serbest()&&!!s.takoz&&s.hamle<2,label:()=>'İt',use:()=>basla(sandik)})
 for(const [i,n] of paths.nails.entries())act.add({targets:[n.hit],range:1.05,enabled:()=>serbest()&&s.hamle===2&&!s.civi[i],label:()=>'Çek',use:()=>basla(()=>civi(i))})
 act.add({targets:[paths.midHit],range:1.25,enabled:()=>serbest()&&!!s.civi[0]&&!!s.civi[1]&&!s.tahta,label:()=>'Kaldır',use:()=>basla(tahta)})
 act.add({targets:[proxy(g.scene,[X-.3,X+.3,FLOOR-.12,FLOOR+.01,-5.94,-5.6])],range:1.9,enabled:()=>serbest()&&!!s.tahta&&!o.inside,label:()=>'İn',use:()=>o.basla(gecit)})

 // ── Yol ─────────────────────────────────────────────────────────────────────────
 // Göz yüksekliği dünyada y'dir; roll ve sarsıntı kameraya update'te biner.
 const yer=(x,y,z,yaw,pitch)=>{o.low=y-1.46-FLOOR;g.pose(x,z,yaw,pitch)}
 function ezgiler(pos,muffle,near,volume=.93){
  ezgi=(ezgi+Math.floor(Math.random()*6))%7+1
  return sound.voice(ezgi===1?'bahce-mirilti':'bahce-mirilti-'+ezgi,{pos,muffle,volume,near,roll:near<1?1.9:1.15})
 }
 function sus(){mir?.stop();mir=null}
 // Menfezden yukarı bakış: boyun ve baş, yürüyüş pozunun üstüne (gardener.js, puppet.seated).
 let kaldir=0
 const yukari=({bones:b})=>{b.Neck.rotation.x-=.5*kaldir;b.Head.rotation.x-=.82*kaldir;b.Chest.rotation.x-=.12*kaldir}
 function*gecit(){
  const ustte=s.ustte=o.coming;o.uyut();sus()
  const slot=tavan.next(),lit=torch.on,sakin=()=>g.comfort()?.25:1,cx=slot.cx,cz=slot.cz,U=paths.tU,b=o.body()
  let gol=null,tamam=false
  torch.toggle(false);o.bound=true;kaldir=0
  try{
   // Oturur, ayaklarını sarkıtır, başını döşemenin altına indirir.
   const a=poz();sound.at('sakla-gir',[X,FLOOR,-5.7],{volume:.55,near:1})
   yield* kare(1.05,t=>git(a,{x:X,z:-5.72,yaw:0,pitch:-.95,low:-.5},ease(t)))
   const c1=poz();ses('surun-1','sakla-gir',null,{volume:.45})
   yield* kare(.95,t=>{git(c1,{x:X,z:-5.71,yaw:0,pitch:-.8,low:-1.17},ease(t));yan=.05*sin(t*PI)*sakin()})
   const c2=poz()
   yield* kare(.7,t=>git(c2,{x:X,z:-5.78,yaw:0,pitch:-.62,low:2.735-1.46-FLOOR},ease(t)))
   // Yüzü kirişe dönük, görüntü karadır: oda gider, boşluk gelir, göz karanlığa alışır.
   s.asagi=goz.altta=true;o.loft.root.visible=false;paths.setupTunnel();tavan.setCavities(false);paths.tunnel.visible=true
   for(const it of tavan.slots)if(it.broken)paths.openTunnelTile(it.ri)
   if(ustte)gol=run(ustKat)
   else{b.place(2.7,-8.05,-PI/2,0);b.lamp=1;b.pose({look:0,bend:0,prune:0});b.visible=true;b.seated=yukari}
   let z=-5.78,yaw=0,pitch=-.62,vur=1,n=0,catlak=0,bos=0,uyari=0,israr=0,kir=slot,t=0
   // O: masanın başından kalkar, menfezin önünden geçer, öbür odaya çıkar.
   const O={hal:ustte?'yok':'uzak',t:0,bak:0},yakin=()=>hypot(b.x-cx,b.z-z)<1.5
   const kipir=()=>keys.has('KeyW')||keys.has('ArrowUp')
   while(true){
    const d=o.dt,k=sakin();t+=d;U.dim.value=ease((t-.12)/1.6);U.b1Pow.value=g.power.at('B1')
    if(gol&&!gol())gol=null
    // Bakış dar yerde az döner, aşağıya serbesttir.
    const kalk=ease(t/1.1);if(t<1.1){pitch=lerp(-.62,-.3,kalk);yaw=0}else{yaw=T.MathUtils.clamp(P.yaw,-.7,.7);pitch=T.MathUtils.clamp(P.pitch,-1.3,.26)}
    const alt=O.hal==='gecer'||O.hal==='durur'
    // Bir sürünüş: dirsek ileri, gövde ardından gelir, durur. Menfezin üstünde sac esner, adım kısalır.
    if(vur>=1){
     if(kipir()&&t>1&&!(uyari>0&&israr<.4)){
      if(alt&&uyari>0&&yakin()){kir=tavan.earlyFor(z-.12);break}
      vur=0;n++;bos=0;ses('surun-'+(1+n%2),'sakla-gir',null,{volume:.42+.1*Math.random(),rate:.94+.12*Math.random()})
      if(alt&&yakin()){
       uyari=3.1;israr=0;const c=tavan.earlyFor(z-.12);citir(c,1,cx,z-.3)
      }
     }else bos+=d
    }else vur=min(1,vur+d/SURE)
    if(uyari>0){uyari-=d;if(vur>=1&&kipir())israr+=d;else if(!kipir())israr=0}
    const boy=abs(z-MENFEZ)<.5?ADIM*.72:z<-7.4?ADIM*1.12:ADIM;z-=boy*(span(.26,.82,vur)-span(.26,.82,max(0,vur-d/SURE)))
    const s1=sin(vur*PI),yon=n%2?1:-1
    yan=yon*.07*s1*k;yer(lerp(X,cx,kalk)+yon*.03*s1*k,lerp(2.735,GOZ,kalk)-.03*sin(vur*PI*2)*k,z,yaw,pitch)
    U.camZ.value=z

    if(alt||O.hal==='uzak'){
     O.t+=d;U.manX.value=b.x;U.manZ.value=b.z;U.manOn.value=1-span(1.9,3.1,hypot(b.x-cx,(b.z-z)*.6))
     if(!mir&&!O.sus&&t>.8)mir=ezgiler([b.x,1.6,b.z],0,1.5,.8)
     mir?.move?.([b.x,1.6,b.z])
     if(O.hal==='uzak'&&z<-6.02){O.hal='gecer';O.t=0;b.walk([[1.5,-7.55],[cx+.12,-7.42]],.92)}
     // Menfezin önünde hep bir an durur. Çıtırtıyı duyduysa başını kaldırır.
     if(O.hal==='gecer'&&(b.arrived||uyari>0)){O.hal='durur';O.t=0;O.sus=true;b.stop();sus();if(!uyari)sound.at('bahce-kokla-1',[b.x,1.7,b.z],{volume:.8,near:1.3,delay:.5})}
     if(O.hal==='durur'){
      if(uyari>0&&!O.duydu){O.duydu=true;O.t=0;b.turn(atan2(cx-b.x,z-.1-b.z));O.soz=1.15}
      if(O.soz>0&&(O.soz-=d)<=0)b.speak('bahce-ara-5')
      if(O.t>(O.duydu?3.3:1.9)&&uyari<=0){O.hal='gider';O.sus=false;b.walk([[-2.15,-7.5],[-2.2,-8.8],[-3.1,-8.9],[-5.2,-8.9],[-7.2,-9]],.95)}
     }
     kaldir=T.MathUtils.damp(kaldir,O.duydu&&O.hal==='durur'&&O.t>.25?1:0,4.2,d);U.manLook.value=kaldir
    }else if(O.hal==='gider'){
     kaldir=T.MathUtils.damp(kaldir,0,3,d);U.manX.value=b.x;U.manZ.value=b.z;U.manLook.value=kaldir;U.manOn.value=1-span(1.9,3.1,hypot(b.x-cx,(b.z-z)*.6))
     if(!mir&&b.x<cx-.4&&!O.son){O.son=true;mir=ezgiler([b.x,1.6,b.z],0,1.5,.8)}
     mir?.move?.([b.x,1.6,b.z]);if(b.arrived){O.hal='yok';b.visible=false;sus()}
    }

    // Son panel: ağırlık üstüne binince çatlar. Üstünde bekleyen de sonunda düşer.
    if(!catlak&&z<cz+.62&&vur>=1){catlak=1;bos=0;citir(slot,1,cx,cz)}
    else if(catlak===1&&(z<cz+.2&&vur>=1||bos>7))break
    s.hal=O.hal;yield 0
   }
   // Tuttuğu yer çöker: gözü paneldedir, iki elinin arasında ışık açılır.
   const erken=kir!==slot,bas={z,yaw:P.yaw,pitch:P.pitch,yan,y:o.low+1.46+FLOOR}
   s.kirik=erken;citir(kir,2,cx,kir.cz)
   // Tepesindeki tavan çatlayınca geri çekilir: düşenle arasında kaçacak yer kalır.
   if(erken)b.walk([g.gardener.nav.near(cx+1.95,kir.cz-.5,1.2)??[cx+1.95,kir.cz-.4]],2.2)
   const kal=kaldir
   yield* kare(erken?.55:.78,t=>{const e=ease(t);yan=lerp(bas.yan,-.07*sakin(),e);yer(cx,bas.y-.05*e-.02*span(.5,.62,t)-.02*span(.8,.9,t),lerp(bas.z,kir.cz+.03,e),wrap(bas.yaw)*(1-e),lerp(bas.pitch,-.92,e));U.dim.value=1;kaldir=kal*(1-min(1,t*3))})
   yield* dus(kir,erken,lit)
   tamam=true
  }finally{
   sus();torch.toggle(lit);kaldir=0;if(g.gardener.state==='tutsak')b.seated=null
   paths.tunnel.visible=goz.altta=false;o.loft.root.visible=true;tavan.setCavities(true)
   yan=0;s.asagi=s.fener=false
   if(!tamam){o.low=0;o.bound=false;sound.veil(0)}
  }
 }
 function citir(slot,k,x,z){
  tavan.crack(slot,k);paths.crack(slot,k);sars=k===1?.45:.9
  ses('tavan-citir',k===1?'bahce-tahta-2':'bahce-tahta-4',[x,2.66,z],{volume:k===1?.75:1,near:1.2,rate:k===1?1.08:.94})
 }
 // Yukarı çıkarken inene yetişemedi: kapı ve ayak sesleri başının üstündedir.
 function*ustKat(){
  const y=FLOOR+.05;yield 1.6;sound.at('bahce-kilit',[-2.54,FLOOR+1,-5],{volume:.9,muffle:700});yield 1.1
  sound.at('kapi-ahsap',[-2.84,FLOOR+1,-5],{volume:.7,near:1.6,muffle:900});yield .8
  for(const [x,z] of [[-2.7,-5.3],[-2.5,-5.8],[-2.2,-6.1],[-1.9,-6.1]]){sound.at('bahce-adim-'+(1+Math.floor(4*Math.random())),[x,y,z],{volume:1,near:1.5,muffle:850});yield .68}
  yield .7;sound.voice('bahce-kayip-3',{pos:[-1.75,FLOOR+.7,-5.9],near:1.4,volume:1,muffle:1500,ad:'Bahçıvan',satir:'Nereye gideceksin ki?'})
 }

 // ── Düşüş ───────────────────────────────────────────────────────────────────────
 // on: erken kırıldıysa onun yeri; aşağıda bekliyordur.
 function*dus(slot,on,lit){
  const {cx,cz}=slot,yum=g.comfort(),k=yum?.25:1,yaw0=wrap(P.yaw),p0=P.pitch,r0=yan
  let y=o.low+1.46+FLOOR,v=.4,adam=null
  if(on)adam=[0,0]
  else if(!s.ustte){o.body().visible=false;sus()}
  paths.openTunnelTile(slot.ri);tavan.breakPanel(slot,{cavity:false})
  ses('tavan-kir','cokus',[cx,2.6,cz],{volume:1,near:2.6});sound.duck(2.2,.1);sars=1
  // Serbest düşüş: önce baş öne gider, zemin gelirken omuz döner.
  while(y>.2){
   v+=9.4*o.dt;y=max(.2,y-v*o.dt);const u=min(1,(GOZ-y)/2.72)
   yan=lerp(r0,.42*k,u*u);yer(cx+.03*u,y,cz+.03-.08*u,yaw0*(1-u),lerp(p0,yum?-.7:-1.1,ease(u*2.2))+.62*k*u**5)
   if(paths.tunnel.visible&&y<2.2){paths.tunnel.visible=goz.altta=false;tavan.setCavities(true)}
   yield 0
  }
  paths.tunnel.visible=goz.altta=false;tavan.setCavities(true)
  ses('fall','carpma',null,{volume:1.15,rate:.92});sound.at('carpma',null,{volume:.55,rate:.8});sound.veil(520);sars=1.5
  // Yerde: yanağı halıda, kırıklar gözünün önünde, toz iniyor.
  const p1=P.pitch,yer0=[cx+.03,cz-.05]
  yield* kare(.34,t=>{const e=1-(1-t)**3;yan=lerp(.42,.98,e)*k;yer(yer0[0],.2+.045*sin(t*PI)*k,yer0[1],0,lerp(p1,.03,e))})
  sound.at('yara-nefes-1',null,{volume:.8,delay:.45})
  yield* kare(.95,t=>{yan=(.98+.012*sin(t*5))*k;yer(yer0[0],.2+.006*sin(t*4),yer0[1],.02*t,.03+.03*ease(t))})
  sound.veil(2400);tavan.dustAt(slot,26)
  if(adam){
   const b=o.body();b.stop();b.turn(atan2(yer0[0]-b.x,yer0[1]-b.z));adam=[b.x,b.z]
   // Başını çevirince ayaklarının dibindedir.
   const a=atan2(-(adam[0]-yer0[0]),-(adam[1]-yer0[1]))
   b.speak('bahce-gordu-1')
   yield* kare(.75,t=>{const e=ease(t);yan=lerp(.98,.2,e)*k;yer(yer0[0],lerp(.2,.32,e),yer0[1],wrap(a)*e,lerp(.06,.52,e))})
   yield* kare(.5,()=>{});sound.veil(0);const q=poz(),bas=yan
   yield* kare(.95,t=>{const e=ease(t);yan=lerp(bas,0,e);yer(q.x,lerp(.32,1.46,e),q.z,q.yaw,lerp(q.pitch,.02,e)-.16*sin(t*PI))})
   s.fener=true;if(lit)torch.toggle(true)
   s.bitti={at:adam,yaw:atan2(cx-adam[0],cz-adam[1]),pay:1.2}
  }else{
   // Sırtüstü döner: geldiği delik tepesinde.
   yield* kare(1.05,t=>{const e=ease(t);yan=lerp(.98,.07,e)*k;yer(yer0[0],lerp(.2,.27,e),lerp(yer0[1],yer0[1]+.2,e),.02,lerp(.06,1.42,e))})
   ses('tavan-citir',null,[cx,2.6,cz],{volume:.35,near:1.4,rate:1.2})
   yield* kare(.85,t=>{yan=.07*k;yer(yer0[0],.27+.005*sin(t*5),yer0[1]+.2,0,1.42+.015*sin(t*3))});sound.veil(0)
   // Dirseğine, dizine, ayağa.
   ses('surun-2','sakla-cik',null,{volume:.5})
   yield* kare(1,t=>{const e=ease(t);yan=lerp(.07,-.13,sin(e*PI*.5))*k;yer(yer0[0],lerp(.27,.74,e),yer0[1]+.2,-.35*e,lerp(1.42,-.3,e))})
   s.fener=true;if(lit)torch.toggle(true)
   yield* kare(.95,t=>{const e=ease(t);yan=-.13*(1-e)*k;yer(yer0[0],lerp(.74,1.46,e),yer0[1]+.2,lerp(-.35,-1.1,e),lerp(-.3,0,e))})
   s.bitti={ses:any(4,6),nerede:[cx,cz],ustte:!!s.ustte}
  }
  yan=0
 }
 const any=(a,b)=>a+(b-a)*Math.random()

 // ── Her kare ────────────────────────────────────────────────────────────────────
 const yakin=(x,z)=>hypot(P.x-x,P.z-z)
 function tick(dt){
  if(is&&!is())is=null
  const uzak=hypot(P.x-(X+.1),P.z-(Z-.2)),ayakta=o.free()
  paths.tickDraft(dt,!s.asagi)
  if(!s.asagi){
   if(!is)s.gurultu=max(0,s.gurultu-GURULTU.iner*dt)
   // Yere bakan, işin başındayken kendiliğinden çömelir.
   if(ayakta&&!is){
    const is_=s.hamle<2?yakin(WEDGE[0],WEDGE[2]):yakin(X,-5.75),k=span(.42,.85,-P.pitch)*span(1.35,.85,is_)*(s.tahta?0:1)
    egik=T.MathUtils.damp(egik,k,6,dt);o.low=-.82*egik
   }else egik=ayakta?egik:0
   // Mırıltı yalnız sandığın başında duyulur. Susması dinlediğindendir.
   if(!sustu&&s.gurultu>GURULTU.susar){sustu=true;sus()}else if(sustu&&s.gurultu<.42){sustu=false;ara=1.2}
   if(mir?.done){mir=null;ara=2.5+4*Math.random()}
   if(uzak>2.3||o.coming||!ayakta&&!is)sus()
   else if(!mir&&!sustu&&uzak<1.7&&(ara-=dt)<=0)mir=ezgiler([X+.2,FLOOR-1.15,Z-.25],s.tahta?1500:640,s.tahta?.75:.42)
   esinti??=sound.loop('uhultu',[X+.34,FLOOR+.06,Z-.28],{near:.32,roll:2});esinti.volume(uzak<2.6?s.tahta?1:.62:0)
   if(s.gurultu>=GURULTU.dolu&&!is&&!o.coming&&(ayakta||o.otur)){s.gurultu=0;sustu=false;sus();o.cagir()}
  }else esinti?.volume(0)
 }
 // Kameraya son dokunuş: yatış ve kısa sarsıntı.
 function kamera(dt){
  if(sars>.004){sarsT+=dt;sars*=exp(-dt*4.6)}else sars=0
  if(!yan&&!sars)return
  const k=g.comfort()?.2:1,b=.011*sars*k
  cam.rotation.z+=yan+b*sin(sarsT*61);cam.rotation.x+=b*sin(sarsT*83+1);cam.position.y+=.006*sars*k*sin(sarsT*71);cam.updateMatrixWorld()
 }
 function kapat(){
  is?.stop();is=null;sus();esinti?.stop();esinti=null;sustu=false;ara=egik=yan=sars=0
  if(s.asagi||s.bitti)sound.veil(0)
  alet(false);s=taze()
 }
 // İşin ortasında yakalandı: yarım kalan parça son oturduğu yere döner.
 function birak(){
  if(!is)return
  is.stop();is=null;o.low=0;yan=0;paths.chest.rotation.set(0,0,0);paths.setBoard(s.tahta,s.tahta)
  if(!s.takoz){paths.wedge.position.set(...T0);paths.wedge.rotation.set(0,0,0)}
  s.civi.forEach((v,i)=>{if(!v)paths.setNail(i,0)})
 }
 // Geliştirme: işi bitmiş sayar, delik açıktır.
 function hazir(){
  Object.assign(s,{kerpeten:true,takoz:1,hamle:2,kay:YOL[1],civi:[1,1],tahta:1,gurultu:0});paths.pliers.visible=paths.wedge.visible=false;paths.nails.forEach(n=>n.group.visible=false)
  paths.chest.position.x=X-YOL[1];paths.setBoard(1,1);g.dirty()
 }
 // Açık deliğin içine yürünmez.
 const delik=(x,z)=>!!s.tahta&&x>X-.42&&x<X+.42&&z>-6.12
 return {tick,kamera,kapat,birak,hazir,gurultu:duy,gecit,delik,get kay(){return s.kay},get mesgul(){return !!is},get asagi(){return s.asagi},get sahne(){return s.asagi||!!s.bitti},get karanlik(){return s.asagi&&!s.fener},get bitti(){return s.bitti},get durum(){const {kerpeten,takoz,hamle,kay,civi,tahta,gurultu,asagi,kirik}=s;return {kerpeten,takoz,hamle,kay,civi:civi.slice(),tahta,gurultu:+gurultu.toFixed(2),asagi,kirik,hal:s.hal,mir:!!mir,is:!!is}}}
}
