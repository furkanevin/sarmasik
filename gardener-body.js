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
 let clock=0
 // Yürüyüş bu kemiklerin yalnız x eksenini yazar; bizim eklediğimiz pay birikmesin.
 const zero=()=>{for(const n of ['Neck','Forearm.R','Forearm.L'])bones[n].rotation.set(0,0,0)}
 return {group,root,bones,lamp,feet:actor.feet,
  // Bu karede yere basan ayaklar (0 sağ, 1 sol)
  steps(){const s=steps.splice(0);return s},
  reset(){actor.reset(0);ground=[true,true];steps.length=0;mix=1},
  blend:hold,
  // speed m/sn; look: başın dönüşü (rad); bend: yatağın altına eğilme; prune: dal budama;
  // tuck: dar geçitte kancayı gövdeye çekme; lunge: kapıya omuz atma; daze: sersemleme. Hepsi 0-1.
  step(dt,{speed=0,reach=0,look=0,bend=0,prune=0,tuck=0,nod=0,lunge=0,daze=0}={}){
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
  bladeTip(v){return root.getObjectByName('Billhook').localToWorld(v.set(219,-74,1))}
 }
}
export {distanceToStrike}
