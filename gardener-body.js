import * as T from 'three'
import {createBasibos} from './basibos.js'
import {distanceToStrike} from './basibos-gait.js'

// Bahçıvan'ın gövdesi oyunun içinde. Model ve yürüyüş basibos.js'ten gelir; burada evin
// ışığına uydurulur (kendi kendine parlayan hiçbir yeri kalmaz), üstüne eğilme, budama ve
// kapıda kancayı toplama için küçük kemik payları eklenir, ayak temasları bildirilir.
const {sin,cos,max,min}=Math,smooth=T.MathUtils.smoothstep
const SCALE=.00185
export const REACH=distanceToStrike(0)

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
  const h=bones.Pelvis;h.position.y-=drop;h.position.z-=drop*.24;inv.copy(h.quaternion).invert()
  for(const [i,s] of ['R','L'].entries()){
   const thigh=bones['Thigh.'+s],shin=bones['Shin.'+s],foot=bones['Foot.'+s]
   leg.copy(actor.feet[i].position).sub(h.position).applyQuaternion(inv).sub(thigh.position)
   const d=leg.length(),knee=Math.acos(T.MathUtils.clamp((d*d-227**2-230**2)/(2*227*230),-1,1)),a=Math.atan2(230*sin(knee),227+230*cos(knee))
   thigh.quaternion.setFromUnitVectors(down,leg.normalize()).multiply(q.setFromAxisAngle(X,-a));shin.rotation.x=knee
   foot.quaternion.copy(h.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert().multiply(q.setFromAxisAngle(X,actor.feet[i].pitch))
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
 function reachTo(target,k){
  const arm=bones['Arm.L'],fore=bones['Forearm.L'],hand=bones['Hand.L'];root.updateWorldMatrix(true,false);bones.Pelvis.updateWorldMatrix(true,true)
  target(to);arm.getWorldPosition(at);const s=root.getWorldScale(ax).x*rigScale,A=157*s,B=150*s
  el.copy(to).sub(at);const d=T.MathUtils.clamp(el.length(),Math.abs(A-B)+.002,(A+B)*.995);el.normalize()
  // Dirsek dışarı ve aşağı bakar.
  mid.set(1,-.75,-.15).applyQuaternion(root.getWorldQuaternion(wq));mid.addScaledVector(el,-mid.dot(el)).normalize()
  const c=(A*A+d*d-B*B)/(2*A*d),n=Math.sqrt(max(0,1-c*c)),upper=ay.copy(el).multiplyScalar(c).addScaledVector(mid,n).normalize(),lower=az.copy(at).addScaledVector(el,d).sub(at).addScaledVector(upper,-A).normalize()
  const bend=Math.acos(T.MathUtils.clamp(upper.dot(lower),-1,1));lower.addScaledVector(upper,-lower.dot(upper)).normalize();upper.negate()
  m4.makeBasis(ax.crossVectors(upper,lower),upper,lower);wq.setFromRotationMatrix(m4);arm.parent.getWorldQuaternion(pq).invert().multiply(wq)
  arm.quaternion.slerp(pq,k);fore.quaternion.slerp(q.setFromAxisAngle(X,-bend),k);hand.quaternion.slerp(q.setFromEuler(e.set(-.35,-.5,.1)),k)
 }
 const rigScale=SCALE
 const SPOT={
  // Kanca tutan sağ omzun önü; sol uyluğun önü, dizin üstü
  omuz:v=>{bones['Arm.R'].getWorldPosition(v);return v.add(az.set(62*SCALE,-4*SCALE,58*SCALE).applyQuaternion(bones.Chest.getWorldQuaternion(wq)))},
  diz:v=>bones['Thigh.L'].localToWorld(v.set(14,-150,82))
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
  reset(){actor.reset(0);ground=[true,true];steps.length=0;mix=1},
  blend:hold,
  // speed m/sn; look: başın dönüşü (rad); bend: yatağın altına eğilme; prune: dal budama;
  // tuck: dar geçitte kancayı gövdeye çekme; lunge: kapıya omuz atma; daze: sersemleme. Hepsi 0-1.
  // Kurşundan sonra hurt: {part: omuz|diz, kneel, hold: eli yaranın üstünde, limp, jolt: vuruluş anı, stain}
  step(dt,{speed=0,reach=0,look=0,bend=0,prune=0,tuck=0,nod=0,lunge=0,daze=0,sniff=0,hurt=null}={}){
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
   if(daze>0){
    // Başı düşer, gövdesi ağır ağır savrulur.
    const a=sin(clock*2.1),b=sin(clock*1.33+1)
    add('Spine',(.2+.05*b)*daze,0,.13*a*daze);add('Chest',.12*daze,.1*b*daze,.07*a*daze);add('Neck',.24*daze,0,0);add('Head',(.3+.08*a)*daze,.12*b*daze,.16*b*daze)
   }
   if(hurt){
    const {part,kneel:kn=0,hold=0,limp=0,jolt=0}=hurt,high=part==='omuz',a=sin(clock*1.9),b=sin(clock*3.1)
    if(kn>0){
     // Soluğu omuzlarından okunur; kancaya dayanıp ayakta kalmaya çalışır.
     const s=kn*kn*(3-2*kn);kneel(s);add('Spine',(high?.30:.46)*s+.025*a*s,.06*s,-.05*s);add('Chest',(.20+.05*a)*s,(high?.20:-.10)*s,(high?-.12:.06)*s);add('Neck',.12*s,0,0);add('Head',(.22+.05*b)*s,(high?-.22:.12)*s,.08*a*s)
     if(high)ease('Arm.R',-.10,0,-.10,.8*s),ease('Forearm.R',-.12,0,0,.8*s);else ease('Arm.R',-.62,-.1,-.34,.85*s),ease('Forearm.R',-.30,0,0,.85*s)
    }
    // Sekme: basan sol bacakta gövde çöker, öteki adım kısa ve sert gelir.
    lurch=T.MathUtils.damp(lurch,ground[1]&&!ground[0]?1:0,9,dt)
    if(limp>0){const l=lurch*limp;add('Spine',(.13+.12*l)*limp,0,(high?-.05:-.03)-.17*l);add('Chest',.08*limp,(high?.24:0)*limp,.07*l);add('Head',.10*l,0,.10*l);if(high)ease('Arm.R',.05,0,-.12,.7*limp)}
    if(jolt>0){const j=jolt*jolt;if(high){add('Spine',-.16*j,-.42*j,.06*j);add('Chest',-.18*j,-.55*j,-.10*j);add('Head',.12*j,.42*j,0);add('Arm.R',.5*j,0,-.35*j)}else{add('Spine',.42*j,.12*j,.10*j);add('Chest',.24*j,0,0);add('Head',-.24*j,0,0);add('Arm.L',.3*j,0,.5*j)}}
    if(hold>0)reachTo(SPOT[part],hold*hold*(3-2*hold))
   }
   // Koklama: çenesi kalkar, göğsü iki kısa solukla dolar.
   if(sniff>0){const p=max(0,sin(clock*7.5))**2;add('Chest',(-.05-.05*p)*sniff,0,0);add('Neck',-.10*sniff,0,0);add('Head',(-.24-.07*p)*sniff,0,.05*sin(clock*1.7)*sniff)}
   if(look||nod){
    // Boyun 1,2 radyana kadar döner; omzunun üstünden bakarken gerisini gövde tamamlar.
    const near=T.MathUtils.clamp(look,-1.2,1.2),far=look-near
    if(far)add('Spine',0,far*.5,0)
    add('Chest',0,near*.16+far*.5,0);add('Neck',0,near*.34,0);add('Head',nod,near*.5,0)
   }
   settle(dt,.26);contact()
  },
  // Hamle: t 0-2 sn. Ötelemeyi çağıran yapar (distanceToStrike).
  strike(t,dt){zero();actor.attack(t);settle(dt,.2);contact()},
  // Yaranın lekesi: 0-1 büyür, bir daha küçülmez.
  stain(part,v){const w=stains.value[part==='omuz'?0:1],r=v*(part==='omuz'?54:50);if(r>w.w)w.w=r},clean(){for(const w of stains.value)w.w=0},
  bladeTip(v){return root.getObjectByName('Billhook').localToWorld(v.set(219,-74,1))}
 }
}
export {distanceToStrike}
