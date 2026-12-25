import * as T from 'three'
import {createBasibos} from './basibos.js'
import {distanceToStrike} from './basibos-gait.js'
import {eldiven,toka,hide,parmaklar,DURUS} from './uzuvlar.js'

// Bahçıvan'ın gövdesi oyunun içinde. Model ve yürüyüş basibos.js'ten gelir; burada evin
// ışığına uydurulur (kendi kendine parlayan hiçbir yeri kalmaz), üstüne eğilme, budama ve
// kapıda kancayı toplama için küçük kemik payları eklenir, ayak temasları bildirilir.
const {sin,cos,max,min,abs}=Math,smooth=T.MathUtils.smoothstep
const SCALE=.00185
export const REACH=distanceToStrike(0)
// Darbede gövdenin geri gidişi (m): çabuk başlar, son adımda biter. Yeri gardener.js yürütür, tabanlar buna göre çakılı kalır.
export const knocked=(t,len)=>len*(1-(1-min(1,t/.72))**2.3)

// Tek geometri, taze kesitte açık odun ve ince bir kabuk halkası. Yan sürgünde iki kıvrık yaprak.
export function cutting(){
 const points=[],colors=[],indices=[],up=new T.Vector3(0,1,0)
 function vertex(p,color){
  points.push(...p.toArray());colors.push(...new T.Color(color).toArray());return points.length/3-1
 }
 const strip=(a,b,c,d)=>indices.push(a,b,c,b,d,c)
 function stem(path,r){
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  for(let i=0;i<=12;i++){
   const u=i/12,p=curve.getPoint(u),axis=curve.getTangent(u)
   const x=new T.Vector3().crossVectors(axis,up).normalize(),y=new T.Vector3().crossVectors(x,axis)
   const base=points.length/3,radius=r*(1-u*.67+.16*Math.sin(u*9)**8)
   for(let j=0;j<10;j++){
    const a=j*Math.PI/5,edge=p.clone().addScaledVector(x,cos(a)*radius).addScaledVector(y,sin(a)*radius)
    if(!i)edge.addScaledVector(axis,sin(a)*r*.62)
    const n=vertex(edge,[0x573f26,0x705634,0x49341b,0x694b28,0x775832][j%5])
    if(i){const b=base+(j+1)%10;strip(n-10,b-10,n,b)}
   }
   if(!i){
    const c=vertex(p,0xffdf94)
    for(let j=0;j<10;j++)vertex(new T.Vector3().fromArray(points,(base+j)*3).lerp(p,.13),0xe5bd79)
    for(let j=0;j<10;j++){
     const b=(j+1)%10
     strip(base+j,base+b,c+1+j,c+1+b);indices.push(c,c+1+j,c+1+b)
    }
   }
  }
 }
 stem([[-.151,.016,-.018],[-.081,.011,.006],[.004,.012,0],[.09,.02,.026],[.161,.008,.023]],.011)
 stem([[-.041,.012,.004],[.006,.015,-.031],[.047,.022,-.074]],.005)
 function leaf(x,y,z,a,len){
  for(let i=0;i<=10;i++){
   const t=i/10,h=sin(t*Math.PI),l=t*len
   for(const side of [-1,-.038,.038,1]){
    const d=side*h*len*(i%2?.283:.256)
    const n=vertex(new T.Vector3(x+cos(a)*l-sin(a)*d,y+.016*h-.009*t-.19*abs(d),z+sin(a)*l+cos(a)*d),
     abs(side)<1?0x9b9951:side>0?0x456124:0x637635)
    if(i&&side!==-1)strip(n-5,n-4,n-1,n)
   }
  }
 }
 leaf(.034,.021,-.062,-.47,.105);leaf(.022,.02,-.048,-1.81,.078)
 leaf(.085,.019,.022,.94,.083)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.63,side:T.DoubleSide}))
 mesh.name='Kesilmiş dal';mesh.receiveShadow=true
 return mesh
}

// surfaces: eldivenin derisi (room.js). Verilmezse modelin kendi deri dokusu kullanılır.
export async function gardenerBody(scene,surfaces){
 const actor=await createBasibos(),group=new T.Group(),root=actor.root
 group.name='Bahçıvan';group.visible=false;group.add(root);scene.add(group)
 const lamp={value:1},close={value:0},bones={}
 // Kurşun yarası: kumaşta ağır ağır büyüyen koyu leke. xyz bağlanma duruşunda (basibos.js), w yarıçap.
 const stains={value:[new T.Vector4(-104,800,46,0),new T.Vector4(56,352,54,0)]}
 root.traverse(o=>{
  if(o.isBone)bones[o.name]=o
  if(o.isLight||!o.material)return
  for(const m of [o.material].flat())tune(m,o)
 })
 const eller=eldivenler()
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
   base?.call(m,sh,r);sh.uniforms.lamp=lamp;sh.uniforms.closeUp=close
   if(o.isSkinnedMesh){
    sh.uniforms.stains=stains
    sh.vertexShader='varying vec3 vBind;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBind=position;')
    sh.fragmentShader='varying vec3 vBind;uniform vec4 stains[2];\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     float wet=0.;for(int i=0;i<2;i++)if(stains[i].w>.5){vec3 d=vBind-stains[i].xyz;d.y+=.35*max(0.,-d.y);float n=sin(vBind.x*.31+vBind.y*.13)*sin(vBind.y*.37-vBind.z*.21)+.5*sin(vBind.x*.83+vBind.z*.5)*sin(vBind.y*.71);wet=max(wet,1.-smoothstep(stains[i].w*.5,stains[i].w,length(d)+n*stains[i].w*.16));}
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.036,.0052,.0034),wet*.93);`)
   }
   // Üst kattayken (loft.js) B1'in antre spotu döşemenin altındadır; gölge kamerası tavanı kaçırıyor.
   const spots=T.ShaderChunk.lights_fragment_begin.replace('getSpotLightInfo( spotLight, geometryPosition, directLight );','getSpotLightInfo( spotLight, geometryPosition, directLight );if(cameraPosition.y-(vViewPosition*mat3(viewMatrix)).y>2.8&&abs(spotLight.decay-1.55)<.005){directLight.color=vec3(0.);directLight.visible=false;}')
   sh.fragmentShader='uniform float lamp,closeUp;\n'+sh.fragmentShader.replace('#include <lights_fragment_begin>',spots).replace('#include <opaque_fragment>',`
    outgoingLight+=(outgoingLight-reflectedLight.directDiffuse-reflectedLight.directSpecular)*(lamp-1.)-reflectedLight.directSpecular*.55;
    if(closeUp>0.){
     float edge=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),4.)*max(.12,normal.y-normal.x*.34);
     outgoingLight=mix(outgoingLight,outgoingLight*.78+vec3(.026,.021,.015)*edge,closeUp);
     ${o.isSkinnedMesh?`if(vBind.z>50.){
      vec2 eye=vec2(abs(vBind.x-1.)-20.,vBind.y-930.);
      outgoingLight+=vec3(.15,.16,.14)*exp(-dot(eye,eye)*3.8)*closeUp;
     }`:''}
    }
    #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=>key+'|bahce'+(o.isSkinnedMesh?'-govde':'')
 }
 // ── Eller ───────────────────────────────────────────────────────────────────────
 // İki elinde de aynı koyu deri eldiven vardır; modelin kendi elleri ve sağ koncu örgüden çıkar. Eldiven ön kol ile
 // el kemiğine birlikte bağlıdır: bilek bükülünce de dönünce de ek yeri açılmaz. Parmaklar DURUS'tan karışır.
 function eldivenler(){
  const skin=root.getObjectByProperty('isSkinnedMesh',true),geo=skin.geometry,at=n=>skin.skeleton.bones.indexOf(bones[n]),si=geo.attributes.skinIndex,de=geo.attributes.detail,H=[at('Hand.R'),at('Hand.L')],F=at('Forearm.R')
  const own=v=>H.includes(si.getX(v))&&si.getX(v)===si.getY(v)||si.getX(v)===F&&de.getX(v)>.6667&&de.getZ(v)>.99,kept=[],groups=geo.groups.map(g=>({...g}));geo.clearGroups()
  for(const g of groups){const a=kept.length;for(let i=g.start;i<g.start+g.count;i+=3){const t=[0,1,2].map(k=>geo.index.getX(i+k));if(!t.every(own))kept.push(...t)}geo.addGroup(a,kept.length-a,g.materialIndex)}
  geo.setIndex(kept)
  let deri=null;for(const s of ['R','L'])for(const o of bones['Hand.'+s].children){if(o.getObjectByName('Billhook'))continue;o.visible=false;deri??=o.material}
  const {g,Z}=eldiven(),m=hide(surfaces??{leather:{map:deri.map},ceil:{map:deri.map}},{color:0x54361f,rough:.70}),brass=new T.MeshStandardMaterial({color:0x8a6a3a,metalness:.4,roughness:.5});tune(m,{});tune(brass,{})
  // Sağ el aynalanır: köşeler ters döner, kemikler de.
  const ayna=g.clone();for(const n of ['position','normal']){const a=ayna.attributes[n];for(let i=0;i<a.count;i++)a.setX(i,-a.getX(i))}
  {const a=ayna.index.array;for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t}}
  const V=T.Vector3,one=new V(1,1,1),halka=toka(),out={}
  for(const side of ['L','R']){
   const s=side==='L'?1:-1,Mg=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new V(0,0,s),new V(s,0,0),new V(0,1,0))),hand=bones['Hand.'+side],fore=bones['Forearm.'+side]
   const h0=new V(106*s,498,0),f0=new V(106*s,642,0),el=new T.Matrix4().compose(h0,Mg,one),flip=q=>s>0?q:q.set(q.x,-q.y,-q.z,q.w)
   const list=[fore,hand],inv=[new T.Matrix4().makeTranslation(...f0).invert(),new T.Matrix4().makeTranslation(...h0).invert()],fingers=[]
   Z.forEach((c,j)=>{
    let parent=hand;const chain=[]
    for(let i=0;i<3;i++){
     const b=new T.Bone(),p=c[i].at.clone().divideScalar(SCALE);p.x*=s;const world=new T.Matrix4().compose(p,flip(c[i].q.clone()),one).premultiply(el)
     b.name='Parmak.'+side+j+i;parent.add(b)
     if(i)b.position.set(0,0,-c[i].at.distanceTo(c[i-1].at)/SCALE);else b.position.copy(p).applyQuaternion(Mg)
     list.push(b);inv.push(world.invert());chain.push(b);parent=b
    }
    // Kökün sabit dönüşü: başparmağın ekseni.
    chain.taban=Mg.clone().multiply(flip(c[0].q.clone().multiply(parmaklar(new T.Quaternion(),DURUS.dokum,j,0).invert())));fingers.push(chain)
   })
   const o=new T.SkinnedMesh(s>0?g:ayna,m);o.name='Eldiven '+side;o.frustumCulled=false;o.castShadow=o.receiveShadow=true;group.add(o)
   o.bind(new T.Skeleton(list,inv),el.clone().scale(new V(1,1,1).divideScalar(SCALE)))
   const t=new T.Mesh(halka,brass);t.castShadow=true;hand.add(t);t.scale.setScalar(1/SCALE);t.position.set(s*.0128,.0345,.0235).divideScalar(SCALE).applyQuaternion(Mg);t.quaternion.copy(Mg).multiply(new T.Quaternion().setFromEuler(new T.Euler(0,0,-s*.36)))
   out[side]={mesh:o,Mg,Mi:Mg.clone().invert(),fingers,s,q:new T.Quaternion(),r:new T.Quaternion()}
  }
  // Kancanın sapı yumruğun içinden geçer.
  const w=root.getObjectByName('Billhook').parent;w.position.set(14,-49,0)
  return out
 }
 // Parmakların duruşu: a'dan b'ye k kadar. sik: ek kapanış (derece).
 const ara={p:[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],y:0,b:[0,0,0,0]}
 function parmak(side,a,b=a,k=0,sik=0){
  const h=eller[side],A=DURUS[a],B=DURUS[b],mix=(x,y)=>x+(y-x)*k
  for(let j=0;j<4;j++)for(let i=0;i<3;i++)ara.p[j][i]=mix(A.p[j][i],B.p[j][i])+sik*(i===1?1:.6)
  ara.y=mix(A.y,B.y);for(let i=0;i<4;i++)ara.b[i]=mix(A.b[i],B.b[i])+(i?sik*.6:0)
  h.fingers.forEach((c,j)=>c.forEach((b,i)=>{parmaklar(b.quaternion,ara,j,i);if(h.s<0){b.quaternion.y*=-1;b.quaternion.z*=-1}if(!i)b.quaternion.premultiply(c.taban)}))
 }
 parmak('L','rahat');parmak('R','kanca')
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
 // Eli hedefe götürür (omuz ve dirsek, iki kemikli çözüm).
 function reachTo(target,k,palm,brace=0){
  const sfx=brace<0?'.R':'.L'
  const arm=bones['Arm'+sfx],fore=bones['Forearm'+sfx],hand=bones['Hand'+sfx];root.updateWorldMatrix(true,false);bones.Pelvis.updateWorldMatrix(true,true)
  target(to);const turn=k
  // Yüze ya da göğse giden el yayı başının üstünden değil, düz çizer.
  if(palm){to.lerpVectors(hand.getWorldPosition(mid),to,k);k=min(1,k*2.5)}
  arm.getWorldPosition(at);const s=root.getWorldScale(ax).x*rigScale,A=157*s,B=150*s
  el.copy(to).sub(at);const d=T.MathUtils.clamp(el.length(),Math.abs(A-B)+.002,(A+B)*.995);el.normalize()
  // Yere dayanırken dirsek yukarıda ve geride kalır.
  if(brace)mid.set(brace*.73,.6,-1)
  else mid.set(1,-.75,-.15)
  mid.applyQuaternion(root.getWorldQuaternion(wq));mid.addScaledVector(el,-mid.dot(el)).normalize()
  const c=(A*A+d*d-B*B)/(2*A*d),n=Math.sqrt(max(0,1-c*c)),upper=ay.copy(el).multiplyScalar(c).addScaledVector(mid,n).normalize(),lower=az.copy(at).addScaledVector(el,d).sub(at).addScaledVector(upper,-A).normalize()
  const bend=Math.acos(T.MathUtils.clamp(upper.dot(lower),-1,1));lower.addScaledVector(upper,-lower.dot(upper)).normalize();upper.negate()
  m4.makeBasis(ax.crossVectors(upper,lower),upper,lower);wq.setFromRotationMatrix(m4);arm.parent.getWorldQuaternion(pq).invert().multiply(wq)
  arm.quaternion.slerp(pq,k);fore.quaternion.slerp(q.setFromAxisAngle(X,-bend),k)
  if(!palm){hand.quaternion.slerp(q.setFromEuler(e.set(-.35,-.5,.1)),k);return}
  // Parmakların ve avucun baktığı yön, değdiği kemiğe göre.
  if(palm.isQuaternion){
   fore.getWorldQuaternion(pq).invert().multiply(palm)
   hand.quaternion.slerp(pq,turn)
   return
  }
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
   step(0,.03,.25,-78,-190,40);step(1,.25,.44,74,150,24);step(0,down-.75,down-.42,-84,0);step(1,down-.4,down-.1,84,0,34)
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
    const u=min(1,(t-s.a)/(s.b-s.a)),k=u*u*(3-2*u),land=s.z<fz?.32:-.13
    pitch=u<1?T.MathUtils.lerp(pitch,land,k)+.3*sin(Math.PI*u):land*(1-smooth(t,s.b,s.b+.15))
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
 // Kancayı tepede tutar. Elin hedefi merceğin kenarında, dirsek omzun dışında kalır.
 const wrist=new T.Quaternion(),fingers=bones['Hand.L'].children.filter(o=>o.isGroup)
 const eye=v=>bones.Head.localToWorld(v.set(0,36,44))
 function grip(cam,k,back){
  if(!k)return
  const side=back?-1:1
  ay.set(back?-.44:.63,back?-.2:-.69,back?1:-.36).normalize()
  ax.set(side,.1,back?0:-.55);ax.addScaledVector(ay,-ax.dot(ay)).normalize()
  az.crossVectors(ax,ay)
  wrist.setFromRotationMatrix(m4.makeBasis(ax,ay,az)).premultiply(cam.quaternion)
  reachTo(v=>cam.localToWorld(v.set(side*(back?.116:.17),back?-.079:-.148,back?-.022:-.15)),k,wrist)
  for(const [i,f] of fingers.entries())f.rotation.z-=(.24+.07*i)*smooth(k,.6,1)
 }
 // Alt açıklıklarda bir dizi yere iner, göğüs uyluğun yanına düşer. Beklerken saat de durur.
 function seize(dt,{low=0,lean=0,tilt=0,sniff=0,back=false}){
  zero()
  if(low){
   actor.update(0,0)
   const k=min(1,low*1.5),fold=low*1.6
   kneel(k);bones.Pelvis.position.y-=66*smooth(low,.65,1.35)
   ease('Pelvis',.12+.55*low,.06,0,1)
   ease('Spine',.09+fold*.51,0,.05*low,1)
   ease('Chest',.08+fold*.38,0,-.1*low,1)
   ease('Neck',-.05-.83*low,0,0,1)
   ease('Head',-.07-1.1*low,-.08*low,.36*low,1)
   // Bir avuç döşemede, öteki elde kanca yere paralel ve dışarıda.
   for(const side of [-1,1]){
    const left=side>0,h=left?.049:.17
    if(left)wrist.setFromRotationMatrix(m4.makeBasis(ax.set(0,1,0),ay.set(0,0,-1),az.set(-1,0,0)))
    else wrist.setFromEuler(e.set(.24,Math.PI,0))
    wrist.premultiply(group.quaternion)
    reachTo(v=>group.localToWorld(v.set(side*.34,h+(left?.84:.75)*(1-smooth(low,.16,1.04)),left?.62:.51)),1,wrist,side)
   }
  }else{
   actor.attack(.645)
   ease('Pelvis',0,0,0,1)
   ease('Spine',.12+.13*lean,0,0,1)
   ease('Chest',.1+.12*lean-.035*sniff,0,0,1)
   ease('Neck',-.05-.13*lean,0,0,1)
   ease('Head',-.02-.095*lean-.09*sniff,.08*tilt,-.28*tilt,1)
   ease('Arm.R',back?.13:-1.2,-.18,back?-.44:-1.38,1)
   ease('Forearm.R',back?-.25:-1.49,0,0,1)
  }
  settle(dt,.38);contact();steps.length=0
 }
 let clock=0,lurch=0
 // Yürüyüş bu kemiklerin yalnız x eksenini yazar; bizim eklediğimiz pay birikmesin.
 const zero=()=>{for(const n of ['Neck','Forearm.R','Forearm.L'])bones[n].rotation.set(0,0,0);for(const n of ['Shin.R','Shin.L','Toe.R','Toe.L']){bones[n].rotation.y=0;bones[n].rotation.z=0}}
 // ── Yakalanış (yakala.js) ────────────────────────────────────────────────────────
 // Sahne gövdeyi bütünüyle verir; ölçüler metre, eksenler onun gövdesine göre: x solu, y yukarı, z önü.
 //  yer [x,y,z] ve yon: tabanın dünyadaki yeri ve yönü. kalca [x,y,z]: leğenin tabana göre yeri (ayakta y .955).
 //  don/bel/gogus [öne, sola, yana]: leğen, bel ve göğüs. omuz {L:[ileri, yukarı],R}. ayak: [sağ, sol] {x,y,z,yaw,pitch,air} dünyada.
 const LEG_MAX=455,yaw0=new T.Quaternion(),Y=new T.Vector3(0,1,0),kanca=root.getObjectByName('Billhook').parent
 let sahnede=false
 function poz({yer,yon,kalca,don=[0,0,0],bel=[0,0,0],gogus=[0,0,0],omuz={},ayak}){
  sahnede=true;zero();actor.update(0,0);group.position.set(...yer);group.rotation.y=yon;group.visible=true
  const h=bones.Pelvis;h.position.set(kalca[0]/SCALE,kalca[1]/SCALE,kalca[2]/SCALE);h.quaternion.setFromEuler(e.set(...don,'YXZ'))
  bones.Spine.quaternion.setFromEuler(e.set(...bel,'YXZ'));bones.Chest.quaternion.setFromEuler(e.set(...gogus,'YXZ'))
  for(const s of ['L','R']){const [on=0,ust=0]=omuz[s]??[],k=s==='L'?1:-1;bones['Clavicle.'+s].rotation.set(0,-k*on,k*ust)}
  const c=cos(yon),n=sin(yon);e.set(0,0,0,'XYZ')
  for(const i of both){
   const a=ayak[i],f=actor.feet[i],dx=a.x-yer[0],dz=a.z-yer[2],pitch=a.pitch??0,pivot=pitch>0?66:-36.98,y=(a.yaw??yon)-yon,lift=74*sin(pitch)+pivot*(1-cos(pitch)),air=(a.air??0)/SCALE
   f.position.set((dx*c-dz*n)/SCALE+lift*sin(y),74*cos(pitch)+pivot*sin(pitch)+air+((a.y??yer[1])-yer[1])/SCALE,(dx*n+dz*c)/SCALE+lift*cos(y));f.pitch=pitch;f.pivot=pivot;f.air=air;f.grounded=air<1;f.shadowZ=f.position.z;f.yaw=y
  }
  // Bacak yetişmiyorsa leğen alçalır; köşesi yuvarlaktır ki dizler birden kilitlenmesin.
  for(const i of both){
   const p=actor.feet[i].position;leg.set(i?55:-55,0,0).applyQuaternion(h.quaternion);const top=p.y-leg.y+Math.sqrt(max(0,LEG_MAX**2-(p.x-h.position.x-leg.x)**2-(p.z-h.position.z-leg.z)**2)),o=max(0,16-abs(top-h.position.y))
   h.position.y=min(h.position.y,top)-o*o/64
  }
  inv.copy(h.quaternion).invert()
  for(const [i,s] of ['R','L'].entries()){
   const f=actor.feet[i],thigh=bones['Thigh.'+s],shin=bones['Shin.'+s],foot=bones['Foot.'+s];leg.copy(f.position).sub(h.position).applyQuaternion(inv).sub(thigh.position)
   const d=leg.length(),knee=Math.acos(T.MathUtils.clamp((d*d-227**2-230**2)/(2*227*230),-1,1)),a=Math.atan2(230*sin(knee),227+230*cos(knee)),ileri=Math.atan2(leg.z,-leg.y)+a
   thigh.quaternion.setFromUnitVectors(down,leg.normalize()).multiply(q.setFromAxisAngle(Y,.7*f.yaw+(i?.10:-.10))).multiply(pq.setFromAxisAngle(X,-a));shin.quaternion.setFromAxisAngle(X,knee)
   foot.quaternion.copy(h.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert().multiply(q.setFromAxisAngle(Y,f.yaw)).multiply(pq.setFromAxisAngle(X,f.pitch))
   bones['Toe.'+s].rotation.x=-max(0,f.pitch)*(1-smooth(f.air,0,50));bones['Apron'+(i?1:-1)].rotation.x=-.06-max(0,min(1.75,ileri))*.78;bones['Hem.'+i].rotation.set(.08+.22*max(0,ileri),0,0)
  }
  keyring.rotation.set(-.21-.5*max(0,don[0]+.2),.24,.28)
  group.updateMatrixWorld(true)
 }
 // Baş bir noktaya bakar; boyun ve baş dönüşü paylaşır. yat: yana yatış, pay: ne kadar baktığı.
 const goz2=new T.Vector3(),SON=[0,0]
 function bak(p,{yat=0,pay=1,pitch=0,yaw=0,geri=1}={}){
  bones.Head.getWorldPosition(goz2);goz2.subVectors(p,goz2).applyQuaternion(bones.Chest.getWorldQuaternion(wq).invert())
  const y=T.MathUtils.clamp(Math.atan2(goz2.x,goz2.z),-1.15,1.15)*pay+yaw,x=T.MathUtils.clamp(-Math.atan2(goz2.y-.05,Math.hypot(goz2.x,goz2.z)),-geri,.85)*pay+pitch
  bones.Neck.quaternion.setFromEuler(e.set(.40*x,.40*y,.35*yat,'YXZ'));bones.Head.quaternion.setFromEuler(e.set(.60*x,.60*y,.65*yat,'YXZ'));e.set(0,0,0,'XYZ');bones.Chest.updateMatrixWorld(true)
 }
 // İki kemikli kol. bilek: dünyadaki yeri, dirsek: dirseğin açıldığı yön (dünya), sirt: elin sırtının baktığı yön (dünya).
 // El ön kolun uzantısıdır; buk avuca, yan başparmağa doğru kırılış. q verilirse elin yönü odur. Dönüşün yarısını ön kol üstlenir.
 const KA=157*SCALE,KB=144*SCALE,wrist2=new T.Vector3(),fore2=new T.Vector3(),q2=new T.Quaternion(),q3=new T.Quaternion(),SONUC={L:{},R:{}}
 function uzat(side,bilek,dirsek,sirt,{buk=0,yan=0,q:hedef=null}={}){
  const arm=bones['Arm.'+side],fore=bones['Forearm.'+side],hand=bones['Hand.'+side],h=eller[side],out=SONUC[side];arm.parent.updateWorldMatrix(true,false);arm.getWorldPosition(to)
  el.copy(bilek).sub(to);out.uzak=el.length();const d=T.MathUtils.clamp(out.uzak,.075,(KA+KB)*.992);el.normalize()
  mid.copy(dirsek).addScaledVector(el,-dirsek.dot(el)).normalize()
  const c=(KA*KA+d*d-KB*KB)/(2*KA*d),n=Math.sqrt(max(0,1-c*c)),upper=ay.copy(el).multiplyScalar(c).addScaledVector(mid,n).normalize(),lower=az.copy(el).multiplyScalar(d).addScaledVector(upper,-KA).normalize()
  wrist2.copy(to).addScaledVector(el,d);fore2.copy(lower).negate()
  const bend=Math.acos(T.MathUtils.clamp(upper.dot(lower),-1,1));lower.copy(mid).addScaledVector(upper,-mid.dot(upper)).normalize().negate();upper.negate()
  m4.makeBasis(ax.crossVectors(upper,lower),upper,lower);wq.setFromRotationMatrix(m4);arm.quaternion.copy(arm.parent.getWorldQuaternion(pq).invert().multiply(wq))
  // Ön kolun yönü ve eldivenin istenen yönü
  q2.copy(wq).multiply(q.setFromAxisAngle(X,-bend))
  if(hedef)q3.copy(hedef);else{z2.copy(fore2);y2.copy(sirt).addScaledVector(z2,-sirt.dot(z2)).normalize();q3.setFromRotationMatrix(m4.makeBasis(x2.crossVectors(y2,z2),y2,z2));if(buk)q3.multiply(q.setFromAxisAngle(X,-buk));if(yan)q3.multiply(q.setFromAxisAngle(Y,-yan*h.s))}
  q3.multiply(h.Mi);pq.copy(q2).invert().multiply(q3);const tw=2*Math.atan2(pq.y,pq.w),don=T.MathUtils.clamp(Math.atan2(sin(tw),cos(tw)),-1.9,1.9)
  fore.quaternion.setFromAxisAngle(X,-bend).multiply(q.setFromAxisAngle(Y,.62*don));q2.multiply(q);hand.quaternion.copy(q2.invert().multiply(q3))
  arm.updateMatrixWorld(true);out.don=don;out.dirsek=bend;out.bilek=2*Math.acos(min(1,Math.hypot(hand.quaternion.w,hand.quaternion.y)));return {wrist:wrist2,fore:fore2,...out}
 }
 const x2=new T.Vector3(),y2=new T.Vector3(),z2=new T.Vector3()
 // Kanca belindeki halkaya asılır (k 1) ya da eldedir (0). Arası, el oradayken geçer.
 const KEMER=new T.Matrix4().makeBasis(new T.Vector3(1,0,0),new T.Vector3(0,.12,.99).normalize(),new T.Vector3(0,-.99,.12).normalize()).setPosition(-121,54,-14),SAP=new T.Matrix4().compose(new T.Vector3(14,-49,0),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-.78),new T.Vector3(1,1,1)),p2=new T.Vector3(),s2=new T.Vector3(),mA=new T.Matrix4(),mB=new T.Matrix4()
 function kancaKemerde(k){
  const hand=bones['Hand.R'];mA.copy(SAP).decompose(kanca.position,kanca.quaternion,s2)
  if(k<=0)return
  mA.copy(hand.matrixWorld).invert().multiply(mB.multiplyMatrices(bones.Pelvis.matrixWorld,KEMER)).decompose(p2,q,s2);kanca.position.lerp(p2,k);kanca.quaternion.slerp(q,k);kanca.updateMatrixWorld(true)
 }
 // Kancanın kemerdeki sapı: elin gideceği yer.
 const kemer=v=>bones.Pelvis.localToWorld(v.set(-121,62,-14))
 const omuzYeri=(side,v)=>{bones['Arm.'+side].parent.updateWorldMatrix(true,false);return bones['Arm.'+side].getWorldPosition(v)}
 // Sahne bitti: el kendi duruşuna, kanca ele döner.
 function birak(){sahnede=false;kancaKemerde(0);parmak('L','rahat');parmak('R','kanca')}
 // Omuz başı kolun yarısı kadar döner. Kol yukarı ya da çapraz gidince en kısa yol taraf değiştirip kumaşı sıçratıyordu:
 // yön ve kendi ekseni ayrı ayrı yarılanır.
 for(const s of ['L','R']){
  const half=bones['Deltoid.'+s],arm=bones['Arm.'+s],eski=half.updateMatrixWorld,dir=new T.Vector3(),sw=new T.Quaternion(),tw=new T.Quaternion(),one=new T.Quaternion()
  half.updateMatrixWorld=function(force){
   if(!sahnede)return eski.call(this,force)
   dir.copy(down).applyQuaternion(arm.quaternion);sw.setFromUnitVectors(down,dir);tw.copy(sw).invert().multiply(arm.quaternion);const a=2*Math.atan2(tw.y,tw.w);this.quaternion.copy(one).slerp(sw,.5).multiply(tw.setFromAxisAngle(Y,.5*Math.atan2(sin(a),cos(a))));T.Bone.prototype.updateMatrixWorld.call(this,force)
  }
 }
 return {poz,bak,uzat,parmak,eller,kancaKemerde,kemer,omuzYeri,birak,otur(dt,m=.38){settle(dt,m);contact();steps.length=0},group,root,bones,lamp,feet:actor.feet,eye,seize,grip,close,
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
