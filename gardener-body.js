import * as T from 'three'
import {createBasibos} from './basibos.js'
import {distanceToStrike} from './basibos-gait.js'

// Bahçıvan'ın gövdesi oyunun içinde. Model ve yürüyüş basibos.js'ten gelir; burada evin
// ışığına uydurulur (kendi kendine parlayan hiçbir yeri kalmaz), üstüne eğilme, budama ve
// kapıda kancayı toplama için küçük kemik payları eklenir, ayak temasları bildirilir.
const {sin,cos,max,min}=Math,smooth=T.MathUtils.smoothstep
const SCALE=.00185
export const REACH=distanceToStrike(0)
// Darbede gövdenin geri gidişi (m): çabuk başlar, son adımda biter. Yeri gardener.js yürütür, tabanlar buna göre çakılı kalır.
export const knocked=(t,len)=>len*(1-(1-min(1,t/.72))**2.3)

export async function gardenerBody(scene){
 const actor=await createBasibos(),group=new T.Group(),root=actor.root
 group.name='Bahçıvan';group.visible=false;group.add(root);scene.add(group)
 const lamp={value:1},bones={}
 // Kurşun yarası: kumaşta ağır ağır büyüyen koyu leke. xyz bağlanma duruşunda (basibos.js), w yarıçap.
 const stains={value:[new T.Vector4(-104,800,46,0),new T.Vector4(56,352,54,0)]}
 root.traverse(o=>{
  if(o.isBone)bones[o.name]=o
  if(o.isLight||!o.material)return
  for(const m of [o.material].flat())tune(m,o)
 })
 // Parlaklık: çelik ve pirinç yalnız fener vurunca parlar, dolgu ışığı odanın elektriğine bağlıdır.
 function tune(m,o){
  if(m.userData.house)return
  m.userData.house=true
  if(m.isLineBasicMaterial){m.color.setHex(0x060302);m.opacity=.5;return}
  m.emissive?.setHex(0)
  m.color?.multiplyScalar(.84)
  if(m.metalness>.3){m.metalness=min(.42,m.metalness);m.roughness=max(.46,m.roughness);m.color.multiplyScalar(.62)}
  const base=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.onBeforeCompile=(sh,r)=>{
   base?.call(m,sh,r);sh.uniforms.lamp=lamp
   if(o.isSkinnedMesh){
    sh.uniforms.stains=stains
    sh.vertexShader='varying vec3 vBind;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBind=position;')
    sh.fragmentShader='varying vec3 vBind;uniform vec4 stains[2];\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     float wet=0.;for(int i=0;i<2;i++)if(stains[i].w>.5){vec3 d=vBind-stains[i].xyz;d.y+=.35*max(0.,-d.y);float n=sin(vBind.x*.31+vBind.y*.13)*sin(vBind.y*.37-vBind.z*.21)+.5*sin(vBind.x*.83+vBind.z*.5)*sin(vBind.y*.71);wet=max(wet,1.-smoothstep(stains[i].w*.5,stains[i].w,length(d)+n*stains[i].w*.16));}
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.036,.0052,.0034),wet*.93);`)
   }
   // Üst kattayken (loft.js) B1'in antre spotu döşemenin altındadır; gölge kamerası tavanı kaçırıyor.
   const spots=T.ShaderChunk.lights_fragment_begin.replace('getSpotLightInfo( spotLight, geometryPosition, directLight );','getSpotLightInfo( spotLight, geometryPosition, directLight );if(cameraPosition.y-(vViewPosition*mat3(viewMatrix)).y>2.8&&abs(spotLight.decay-1.55)<.005){directLight.color=vec3(0.);directLight.visible=false;}')
   sh.fragmentShader='uniform float lamp;\n'+sh.fragmentShader.replace('#include <lights_fragment_begin>',spots).replace('#include <opaque_fragment>',`
    outgoingLight+=(outgoingLight-reflectedLight.directDiffuse-reflectedLight.directSpecular)*(lamp-1.)-reflectedLight.directSpecular*.55;
    #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=>key+'|bahce'+(o.isSkinnedMesh?'-govde':'')
 }
 // Kendi elemesi var (gardener.js): görünmezken tek bir çizim çağrısı bile üretmez.
 // Lambaların gölgesine girmez; gölgesini fener verir, tabanındaki teması bu iki leke taşır.
 const pads=actor.feet.map(()=>{
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,uniforms:{strength:{value:0}},
   vertexShader:'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 p;uniform float strength;void main(){gl_FragColor=vec4(0.,0.,0.,strength*(exp(-dot(p,p)*26.)-.0015));}'})
  const o=new T.Mesh(new T.PlaneGeometry(.52,.66).rotateX(-Math.PI/2),m);o.name='Taban gölgesi';group.add(o);return o
 })

 const q=new T.Quaternion(),e=new T.Euler(),rest=new Map(),all=Object.values(bones)
 const add=(name,x,y=0,z=0)=>{const b=bones[name];if(b)b.quaternion.multiply(q.setFromEuler(e.set(x,y,z)))}
 let ground=[true,true],mix=1
 const steps=[]
 // Tabanlar yerinde kalır, dizler kırılır: yürüyüşün bacak çözümü alçalan kalçayla yeniden.
 const down=new T.Vector3(0,-1,0),leg=new T.Vector3(),inv=new T.Quaternion(),X=new T.Vector3(1,0,0)
 function squat(drop){
  const h=bones.Pelvis;h.position.y-=drop;h.position.z-=drop*.24;legs()
 }
 function legs(apron=false){
  const h=bones.Pelvis;inv.copy(h.quaternion).invert()
  for(const [i,s] of ['R','L'].entries()){
   const thigh=bones['Thigh.'+s],shin=bones['Shin.'+s],foot=bones['Foot.'+s]
   leg.copy(actor.feet[i].position).sub(h.position).applyQuaternion(inv).sub(thigh.position)
   const d=leg.length(),knee=Math.acos(T.MathUtils.clamp((d*d-227**2-230**2)/(2*227*230),-1,1)),a=Math.atan2(230*sin(knee),227+230*cos(knee))
   thigh.quaternion.setFromUnitVectors(down,leg.normalize()).multiply(q.setFromAxisAngle(X,-a));shin.rotation.x=knee
   foot.quaternion.copy(h.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert().multiply(q.setFromAxisAngle(X,actor.feet[i].pitch))
   // Önlük öne çıkan uyluğun üstünden sarkar.
   if(apron){bones['Apron'+(i?1:-1)].rotation.x=-.06-max(0,-thigh.rotation.x)*.78;bones['Toe.'+s].rotation.x=-max(0,actor.feet[i].pitch)*(1-smooth(actor.feet[i].air,0,50))}
  }
 }
 // Tek dizinin üstüne çöker: sağ diz yerde, baldır arkaya yatık; sol taban önde. Eldeki pay k ile karışır.
 const at=new T.Vector3(),to=new T.Vector3(),el=new T.Vector3(),mid=new T.Vector3(),ax=new T.Vector3(),ay=new T.Vector3(),az=new T.Vector3(),m4=new T.Matrix4(),pq=new T.Quaternion(),wq=new T.Quaternion()
 const ease=(b,x,y,z,k)=>bones[b].quaternion.slerp(q.setFromEuler(e.set(x,y,z)),k)
 function kneel(k){
  const h=bones.Pelvis;h.position.y=T.MathUtils.lerp(h.position.y,262,k);h.position.z+=24*k;h.quaternion.slerp(q.setFromEuler(e.set(.10,.16,.02)),k)
  ease('Thigh.R',.20,0,.05,k);ease('Shin.R',1.34,0,0,k);ease('Foot.R',1.08,0,0,k);ease('Toe.R',.1,0,0,k)
  inv.copy(h.quaternion).invert();leg.set(74,74,150).sub(h.position).applyQuaternion(inv).sub(bones['Thigh.L'].position)
  const d=min(452,leg.length()),knee=Math.acos(T.MathUtils.clamp((d*d-227**2-230**2)/(2*227*230),-1,1)),a=Math.atan2(230*sin(knee),227+230*cos(knee))
  bones['Thigh.L'].quaternion.slerp(pq.setFromUnitVectors(down,leg.normalize()).multiply(q.setFromAxisAngle(X,-a)),k);bones['Shin.L'].quaternion.slerp(q.setFromAxisAngle(X,knee),k)
  wq.copy(h.quaternion).multiply(bones['Thigh.L'].quaternion).multiply(bones['Shin.L'].quaternion).invert();bones['Foot.L'].quaternion.slerp(wq,k)
  // Önlük öndeki uyluğun üstünden sarkar.
  if(bones['Apron1'])bones['Apron1'].rotation.x=T.MathUtils.lerp(bones['Apron1'].rotation.x,-1.0,k)
 }
 // Sol eli gövdedeki bir noktaya götürür (omuz ve dirsek, iki kemikli çözüm).
 function reachTo(target,k,palm){
  const arm=bones['Arm.L'],fore=bones['Forearm.L'],hand=bones['Hand.L'];root.updateWorldMatrix(true,false);bones.Pelvis.updateWorldMatrix(true,true)
  target(to);const turn=k
  // Yüze ya da göğse giden el yayı başının üstünden değil, düz çizer.
  if(palm){to.lerpVectors(hand.getWorldPosition(mid),to,k);k=min(1,k*2.5)}
  arm.getWorldPosition(at);const s=root.getWorldScale(ax).x*rigScale,A=157*s,B=150*s
  el.copy(to).sub(at);const d=T.MathUtils.clamp(el.length(),Math.abs(A-B)+.002,(A+B)*.995);el.normalize()
  // Dirsek dışarı ve aşağı bakar.
  mid.set(1,-.75,-.15).applyQuaternion(root.getWorldQuaternion(wq));mid.addScaledVector(el,-mid.dot(el)).normalize()
  const c=(A*A+d*d-B*B)/(2*A*d),n=Math.sqrt(max(0,1-c*c)),upper=ay.copy(el).multiplyScalar(c).addScaledVector(mid,n).normalize(),lower=az.copy(at).addScaledVector(el,d).sub(at).addScaledVector(upper,-A).normalize()
  const bend=Math.acos(T.MathUtils.clamp(upper.dot(lower),-1,1));lower.addScaledVector(upper,-lower.dot(upper)).normalize();upper.negate()
  m4.makeBasis(ax.crossVectors(upper,lower),upper,lower);wq.setFromRotationMatrix(m4);arm.parent.getWorldQuaternion(pq).invert().multiply(wq)
  arm.quaternion.slerp(pq,k);fore.quaternion.slerp(q.setFromAxisAngle(X,-bend),k)
  if(!palm){hand.quaternion.slerp(q.setFromEuler(e.set(-.35,-.5,.1)),k);return}
  // Parmakların ve avucun baktığı yön, değdiği kemiğe göre.
  const [bone,f,p]=PALM[palm];ay.set(...f).normalize().negate();ax.set(...p).addScaledVector(ay,-ay.dot(ax.set(...p))).normalize().negate();az.crossVectors(ax,ay)
  bones[bone].getWorldQuaternion(wq).multiply(pq.setFromRotationMatrix(m4.makeBasis(ax,ay,az)));arm.updateWorldMatrix(false,true);fore.getWorldQuaternion(pq).invert().multiply(wq)
  hand.quaternion.slerp(pq,turn)
 }
 const PALM={govde:['Chest',[-.95,.28,-.05],[0,-.1,-1]],bas:['Head',[-.34,.94,-.06],[-.1,0,-1]]}
 const rigScale=SCALE
 const SPOT={
  // Kanca tutan sağ omzun önü; sol uyluğun önü, dizin üstü
  omuz:v=>{bones['Arm.R'].getWorldPosition(v);return v.add(az.set(46*SCALE,2*SCALE,66*SCALE).applyQuaternion(bones.Chest.getWorldQuaternion(wq)))},
  diz:v=>bones['Thigh.L'].localToWorld(v.set(14,-150,82)),
  // Şişe: göğüs kemiği ve yüz
  govde:v=>bones.Chest.localToWorld(v.set(52,40,104)),
  bas:v=>bones.Head.localToWorld(v.set(30,-13,90))
 }
 // ── Darbe ───────────────────────────────────────────────────────────────────────
 // İsabet anındaki duruştan başlar. Tabanlar bastıkları yerde kalır, birer birer geri basar; gövde önce
 // savrulur, sonra acının üstüne kapanır. x,z: darbenin gövdeye göre yönü, len: gerideki yer (m),
 // part: bas, govde (şişe), omuz, diz (kurşun), side: değdiği yan (-1 sağ, 1 sol), down: diz çöktüğü süre,
 // lean: savruluşun payı (arkası duvarsa başı duvara girmez).
 let hit=null
 const LEG=/^(Pelvis|Thigh|Shin|Foot|Toe)/,both=[0,1]
 function stagger({x,z,len,part,side=0,down=0,lean=1,legs:free=true}){
  const L=len/SCALE,brace=T.MathUtils.clamp(len/.3,.4,1),from=both.map(i=>{const f=actor.feet[i];return {x:f.position.x,z:f.position.z-74*sin(f.pitch)-f.pivot*(1-cos(f.pitch)),pitch:f.pitch,air:f.air,steps:[]}})
  const step=(i,a,b,sx,sz,h=46)=>from[i].steps.push({a,b,x:x*L+sx,z:z*L+sz,h})
  if(down){
   // Sağ ayak geri kaçar, sol önde kalır: diz çöküşün duruşu. Kalkarken ikisi de altına gelir.
   step(0,.03,.27,-78,-310,44);step(1,.25,.44,74,150,24);step(0,down-.75,down-.42,-84,0);step(1,down-.4,down-.1,84,0,34)
  }else{
   // Yandan gelende gittiği yandaki ayak, önden ya da arkadan gelende geride kalan ayak önce basar.
   const wide=Math.abs(x)>.6,back=i=>from[i].x*x+from[i].z*z-(from[i].air>6?400:0),a=wide?x>0?1:0:back(0)<back(1)?0:1,b=1-a,rest=i=>i?84:-84
   if(wide){step(a,.04,.27,rest(a)+x*70*brace,z*70*brace);step(b,.31,.54,rest(b),0)}
   else{step(a,.04,.26,rest(a)*1.1-x*L*.4,(-.4*L+58*brace)*z,52);step(b,.29,.53,rest(b)*1.16+x*96*brace,z*96*brace,58)}
   step(a,.78,1.06,rest(a),0,30);step(b,1.34,1.62,rest(b),0,26)
  }
  hit={x,z,len,part,side,down,lean,free,from,hips:[bones.Pelvis.position.clone(),bones.Pelvis.quaternion.clone()],rest:all.filter(b=>!LEG.test(b.name)).map(b=>[b,b.quaternion.clone()])};mix=1
 }
 const pulse=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d))
 function footing(t){
  const {x,z,len,part,down,from,lean:back}=hit,S=knocked(t,len)/SCALE,h=bones.Pelvis,snap=pulse(t,0,.07,.17,.64),low=part==='diz'
  let lean=0
  for(const i of both){
   const o=from[i],f=actor.feet[i];let fx=o.x,fz=o.z,air=o.air*max(0,1-t/.07),pitch=T.MathUtils.lerp(o.pitch,-.2*snap,smooth(t,0,.09)),up=air>1
   for(const s of o.steps){
    if(t<=s.a)break
    const u=min(1,(t-s.a)/(s.b-s.a)),k=u*u*(3-2*u),tip=down&&!i&&s.z<-200,land=tip?.9:s.z<fz?.32:-.13
    // Dizin üstüne inecek ayak parmak ucunda kalır: diz yere varırken arkaya sürünmesin.
    pitch=u<1?T.MathUtils.lerp(pitch,land,k)+.3*sin(Math.PI*u):tip?land:land*(1-smooth(t,s.b,s.b+.15))
    fx=T.MathUtils.lerp(fx,s.x,k);fz=T.MathUtils.lerp(fz,s.z,k);if(u<1){air=max(air*(1-k),s.h*sin(Math.PI*u));up=true;lean+=(i?-1:1)*sin(Math.PI*u)}
   }
   const pivot=pitch>0?66:-36.98,c=cos(pitch),n=sin(pitch);fx-=x*S;fz-=z*S
   f.position.set(fx,74*c+pivot*n+air,fz+74*n+pivot*(1-c));f.pitch=pitch;f.pivot=pivot;f.air=air;f.grounded=!up;f.shadowZ=fz+32
  }
  // Kalça basan ayağın üstüne kayar, son geri adımda çöker.
  const sink=(down?0:34*pulse(t,.36,.56,.8,1.5)+20*pulse(t,.4,.8,1.7,2.3))+(low?64*pulse(t,0,.12,.4,.8):0)
  h.position.x+=15*lean;h.position.y-=sink;h.position.z-=sink*.2;h.position.x-=x*22*snap*back;h.position.z-=z*22*snap*back
  h.quaternion.multiply(q.setFromEuler(e.set(.13*z*snap*back+.12*sink/50,.12*hit.side*snap,-.15*x*snap*back-(low?.16*snap:0))))
  const k=1-smooth(t,0,.12);h.position.lerp(hit.hips[0],k);h.quaternion.slerp(hit.hips[1],k)
  // Bacak yetişmiyorsa kalça alçalır.
  for(const i of both){
   const p=actor.feet[i].position;leg.set(i?55:-55,0,0).applyQuaternion(h.quaternion)
   h.position.y=min(h.position.y,p.y-leg.y-3+Math.sqrt(max(0,452**2-(p.x-h.position.x-leg.x)**2-(p.z-h.position.z-leg.z)**2)))
  }
  legs(true)
 }
 const keyring=root.getObjectByName('Keys')
 function whip(t,tuck){
  const {part,side,lean}=hit,x=hit.x*lean,z=hit.z*lean,snap=pulse(t,0,.06,.16,.64),late=pulse(t,.07,.18,.27,.76),chin=pulse(t,0,.05,.06,.16),fold=pulse(t,.36,.74,1.7,2.35),out=1-.7*tuck
  keyring.rotation.x+=.9*z*snap;keyring.rotation.z+=.5*late
  if(part==='bas'){
   // Kafa önce gider, omuzlar arkasından; sonra yüzünü avucuna gömer.
   const s=side||1;add('Neck',.34*z*snap,.2*s*snap,-.2*x*snap);add('Head',.6*z*snap,.44*s*snap,(-.3*x+.2*s)*snap)
   add('Spine',.26*z*late,.14*s*late,-.26*x*late);add('Chest',.24*z*late,.26*s*late,-.12*x*late)
   add('Spine',.05*fold,0,.07*fold);add('Chest',.08*fold,-.1*fold,0);add('Head',-.02*fold,(.07*sin(t*8.4)*(1-smooth(t,.9,1.9))-.12)*fold,.13*fold)
   add('Arm.R',-.06*late-.14*fold,0,(-.72*late-.14*fold)*out);add('Forearm.R',-.36*late-.2*fold,0,0)
   add('Arm.L',-.12*snap,0,.3*snap)
  }else if(part==='govde'){
   // Göğüs çöker, çene bir an öne düşer, baş geri gider; sonra acının üstüne kapanır.
   add('Spine',.32*z*snap,.2*side*snap,-.3*x*snap);add('Chest',.36*z*snap,.4*side*snap,-.16*x*snap);add('Neck',-.3*z*chin+.24*z*late,0,-.1*x*late);add('Head',-.34*z*chin+.42*z*late,-.3*side*snap,-.2*x*late)
   add('Spine',.2*fold,-.06*fold,0);add('Chest',.17*fold,-.1*fold,.05*fold);add('Neck',-.12*fold,0,0);add('Head',-.2*fold,0,0)
   add('Arm.R',-.08*snap-.3*fold,0,(-.82*snap-.16*fold)*out);add('Forearm.R',-.4*snap-.3*fold,0,0)
   add('Arm.L',-.12*snap,0,.6*snap);add('Forearm.L',-.35*snap,0,0)
  }else if(part==='omuz'){
   // Kurşun sağ omzu arkaya koparır, baş geride kalır.
   add('Spine',.2*z*snap,-.46*snap,-.2*x*snap);add('Chest',.3*z*snap,-.66*snap,-.12*snap);add('Neck',.14*z*late,.2*snap,0);add('Head',-.2*z*chin+.4*z*late,.5*snap,.12*late)
   add('Arm.R',.55*snap,0,-.55*snap*out);add('Forearm.R',-.5*snap,0,0);add('Arm.L',.3*snap,0,.75*snap);add('Forearm.L',-.2*snap,0,0)
  }else{
   // Bacağı altından çekilir: gövde vurulan yana, öne kapanır.
   add('Spine',.5*snap,.16*snap,-.24*snap);add('Chest',.3*snap,.1*snap,-.1*snap);add('Neck',.2*chin-.2*late,0,0);add('Head',.24*chin-.34*late,0,.12*late)
   add('Arm.R',-.5*snap,0,-.75*snap*out);add('Forearm.R',-.5*snap,0,0);add('Arm.L',-.35*snap,0,.6*snap)
  }
  if(SPOT[part]&&!hit.down){const k=pulse(t,.13,.40,1.85,2.38);if(k>0)reachTo(SPOT[part],k,part)}
 }
 // Bir durumdan ötekine (yürüyüşten hamleye) kemikleri sıçratmadan geç.
 function hold(){for(const b of all)rest.set(b,[b.position.clone(),b.quaternion.clone()]);mix=0}
 function settle(dt,len){
  if(mix>=1)return
  mix=min(1,mix+dt/len);const k=1-mix*mix*(3-2*mix)
  for(const [b,[p,r]] of rest){b.position.lerp(p,k);b.quaternion.slerp(r,k)}
 }
 function contact(){
  for(const [i,f] of actor.feet.entries()){
   if(f.grounded&&!ground[i])steps.push(i)
   ground[i]=f.grounded
   pads[i].position.set(f.position.x*SCALE,.006,f.shadowZ*SCALE)
   pads[i].material.uniforms.strength.value=.62*Math.exp(-f.air*.025)
  }
 }
 let clock=0,lurch=0
 // Yürüyüş bu kemiklerin yalnız x eksenini yazar; bizim eklediğimiz pay birikmesin.
 const zero=()=>{for(const n of ['Neck','Forearm.R','Forearm.L'])bones[n].rotation.set(0,0,0);for(const n of ['Shin.R','Shin.L','Toe.R','Toe.L']){bones[n].rotation.y=0;bones[n].rotation.z=0}}
 return {group,root,bones,lamp,feet:actor.feet,
  // Bu karede yere basan ayaklar (0 sağ, 1 sol)
  steps(){const s=steps.splice(0);return s},
  reset(){actor.reset(0);ground=[true,true];steps.length=0;mix=1;hit=null},
  blend:hold,stagger,
  // speed m/sn; look: başın dönüşü (rad); bend: yatağın altına eğilme; prune: dal budama;
  // tuck: dar geçitte kancayı gövdeye çekme; lunge: kapıya omuz atma; daze: sersemleme. Hepsi 0-1.
  // Kurşundan sonra hurt: {part: omuz|diz, kneel, hold: eli yaranın üstünde, limp}
  // reel: darbeden beri geçen süre (stagger); -1 ise darbe yok.
  step(dt,{speed=0,reach=0,look=0,bend=0,prune=0,tuck=0,nod=0,lunge=0,daze=0,sniff=0,hurt=null,reel=-1}={}){
   clock+=dt;zero()
   actor.update(dt,speed,max(reach,prune*(.62+.1*sin(clock*1.7))))
   if(tuck>0){
    // Kol gövdeye yapışır: kancanın ucu 61 cm yerine 44 cm açılır, 1,2 m'lik geçide sığar.
    add('Arm.R',0,0,.22*tuck)
   }
   if(prune>0){
    const cut=max(0,sin(clock*2.1))**6
    add('Arm.R',-1.15*prune,.2*prune,.2*prune);add('Forearm.R',(-.55-.5*cut)*prune,0,0);add('Hand.R',(-.3+.7*cut)*prune,0,0)
    add('Head',-.16*prune,0,.05*sin(clock*.7)*prune)
   }
   if(bend>0){
    // Çömelir, gövdesini yere yaklaştırır, başını kaldırıp içeri bakar.
    const s=bend*bend*(3-2*bend)
    squat(255*s)
    add('Spine',.5*s,0,0);add('Chest',.44*s,.1*s,0);add('Neck',-.1*s,0,0);add('Head',-.42*s,0,.24*s)
    add('Arm.L',-.75*s,0,.12*s);add('Arm.R',-.5*s,0,-.06*s)
   }
   if(lunge>0){add('Spine',.24*lunge,-.34*lunge,0);add('Chest',.16*lunge,-.3*lunge,.05*lunge);add('Head',-.2*lunge,.3*lunge,0)}
   if(reel<0)hit=null
   if(hit){if(hit.free)footing(reel);daze*=smooth(reel,.3,.8)*(1-.4*pulse(reel,0,.1,1.7,2.35))}
   if(daze>0){
    // Başı düşer, gövdesi ağır ağır savrulur.
    const a=sin(clock*2.1),b=sin(clock*1.33+1)
    add('Spine',(.2+.05*b)*daze,0,.13*a*daze);add('Chest',.12*daze,.1*b*daze,.07*a*daze);add('Neck',.24*daze,0,0);add('Head',(.3+.08*a)*daze,.12*b*daze,.16*b*daze)
   }
   if(hurt){
    const {part,kneel:kn=0,hold=0,limp=0}=hurt,high=part==='omuz',a=sin(clock*1.9),b=sin(clock*3.1)
    if(kn>0){
     // Soluğu omuzlarından okunur; kancaya dayanıp ayakta kalmaya çalışır.
     const s=kn*kn*(3-2*kn);kneel(s);add('Spine',(high?.30:.46)*s+.025*a*s,.06*s,-.05*s);add('Chest',(.20+.05*a)*s,(high?.20:-.10)*s,(high?-.12:.06)*s);add('Neck',.12*s,0,0);add('Head',(.22+.05*b)*s,(high?-.22:.12)*s,.08*a*s)
     if(high)ease('Arm.R',-.10,0,-.10,.8*s),ease('Forearm.R',-.12,0,0,.8*s);else ease('Arm.R',-.62,-.1,-.34,.85*s),ease('Forearm.R',-.30,0,0,.85*s)
    }
    // Sekme: basan sol bacakta gövde çöker, öteki adım kısa ve sert gelir.
    lurch=T.MathUtils.damp(lurch,ground[1]&&!ground[0]?1:0,9,dt)
    if(limp>0){const l=lurch*limp;add('Spine',(.13+.12*l)*limp,0,(high?-.05:-.03)-.17*l);add('Chest',.08*limp,(high?.24:0)*limp,.07*l);add('Head',.10*l,0,.10*l);if(high)ease('Arm.R',.05,0,-.12,.7*limp)}
    if(hold>0)reachTo(SPOT[part],hold*hold*(3-2*hold))
   }
   if(hit)whip(reel,tuck)
   // Koklama: çenesi kalkar, göğsü iki kısa solukla dolar.
   if(sniff>0){const p=max(0,sin(clock*7.5))**2;add('Chest',(-.05-.05*p)*sniff,0,0);add('Neck',-.10*sniff,0,0);add('Head',(-.24-.07*p)*sniff,0,.05*sin(clock*1.7)*sniff)}
   if(look||nod){
    // Boyun 1,2 radyana kadar döner; omzunun üstünden bakarken gerisini gövde tamamlar.
    const near=T.MathUtils.clamp(look,-1.2,1.2),far=look-near
    if(far)add('Spine',0,far*.5,0)
    add('Chest',0,near*.16+far*.5,0);add('Neck',0,near*.34,0);add('Head',nod,near*.5,0)
   }
   settle(dt,.26)
   // İsabet anındaki duruştan savruluşa: sıçramadan ama çok çabuk.
   if(hit&&reel<.09){const k=1-smooth(reel,0,.09);for(const [b,r] of hit.rest)b.quaternion.slerp(r,k)}
   contact()
  },
  // Hamle: t 0-2 sn. Ötelemeyi çağıran yapar (distanceToStrike).
  strike(t,dt){zero();actor.attack(t);settle(dt,.2);contact()},
  // Yaranın lekesi: 0-1 büyür, bir daha küçülmez.
  stain(part,v){const w=stains.value[part==='omuz'?0:1],r=v*(part==='omuz'?54:50);if(r>w.w)w.w=r},clean(){for(const w of stains.value)w.w=0},
  bladeTip(v){return root.getObjectByName('Billhook').localToWorld(v.set(219,-74,1))}
 }
}
export {distanceToStrike}
