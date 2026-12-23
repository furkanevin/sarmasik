import * as T from 'three'
import {mergeGeometries} from './batches.js'
import {material} from './held-torch.js'

// Elle alınanlar: evde kalmış şişeler ve seranın bakım çekmecesindeki bayıltıcı ok cihazı.
// Aynı örgü hem odada hem elde kullanılır. Eldekinin malzemesi fener eliyle aynı kurala uyar:
// duvara girmez, kendi hüzmesiyle yanmaz. Yerel eksen elde: gövde z boyunca, ağzı -z'ye.
const pi=Math.PI,X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
// Şişeler: [x,y,z] taban ortası, dönüş. Yükseklikler eşyanın üstünden ölçüldü.
export const BOTTLES=[
 {room:'A',at:[2.86,.764,2.62],yaw:.4},{room:'D',at:[9.62,0,-4.62],yaw:2.1},{room:'C',at:[10.5,.9,-10.12],yaw:1.2},
 {room:'B4',at:[-9.18,.474,-23.2],yaw:-.5},{room:'F',at:[8.42,0,-12.98],yaw:.9},{room:'B6',at:[7.98,.452,-25.26],yaw:2.7}]
export const DRAWER=[3.6,.76,-14.86]

export function arsenal(k,scene){
 const {start,flush,place,fit}=k,{S,turned,lathe,rod,screw,rivet,block,run,rosette,clamp}=fit,env=k.patina.envMap
 const white=g=>{g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3));return g}
 // Tornadan çıkan parça +Y boyuncadır; elde z eksenine yatar.
 const along=(profile,seg=28)=>white(turned(profile.map(([r,z])=>[r,z]),seg).rotateX(pi/2))
 const box=(w,h,d,x,y,z)=>white(new T.BoxGeometry(w,h,d).translate(x,y,z))
 // Şişe: taban -.235, ağız +.052. Boynu elin tam kavradığı yerde.
 const bottle={
  cam:along([[0,-.231],[.026,-.232],[.0335,-.235],[.0362,-.231],[.0368,-.224],[.0368,-.112],[.0352,-.098],[.028,-.078],[.0195,-.062],[.0162,-.048],[.0155,-.03],[.0155,.032],[.0185,.034],[.0188,.044],[.0172,.0465],[.0128,.0465],[.0124,.03]],32),
  kagit:along([[.03705,-.206],[.03735,-.2055],[.03735,-.1325],[.03705,-.132]],32)
 }
 const label=k.texture(512,160,(c,w,h)=>{
  c.fillStyle='#bfae84';c.fillRect(0,0,w,h);c.fillStyle='#5a2415';c.fillRect(0,0,w,16);c.fillRect(0,h-16,w,16);c.textAlign='center'
  for(const x of [128,384]){c.font='bold 40px Georgia';c.fillText('GAZOZ',x,76);c.font='italic 20px Georgia';c.fillText('Bahçe Sokağı 7',x,110)}
  for(let i=0;i<120;i++){c.fillStyle=i%3?'#3a230f22':'#1c140c44';c.beginPath();c.ellipse(i*137%w,i*61%h,3+i%11,2+i%7,i,0,7);c.fill()}
 })
 {const g=bottle.kagit,uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,(uv.getY(i)+.206)/.074)}
 const brown={color:0x2c1406,roughness:.13},shown={
  cam:new T.MeshStandardMaterial({...brown,transparent:true,opacity:.8,envMap:env,envMapIntensity:.95}),
  kagit:k.mat(0xb9ac90,.92,{map:label})}
 const inHand={cam:Object.assign(material('sise',{...brown,env}),{transparent:true,opacity:.84}),kagit:material('kagit',{color:0xb9ac90,roughness:.92})}
 inHand.kagit.map=label
 const build=(geo,mats,held)=>{
  const g=new T.Group();for(const [slot,q] of Object.entries(geo)){const o=new T.Mesh(q,mats[slot]);o.name=(held?'Elde / ':'')+slot;o.castShadow=!held&&slot!=='cam';o.receiveShadow=true;if(held)o.frustumCulled=false;g.add(o)}
  return g
 }
 // Yerde ya da rafta dik durur: grup tabanda, içindeki örgü kaldırılmıştır.
 const target=(parent,w,h,d,y)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());o.visible=false;o.position.y=y;parent.add(o);return o}
 const bottles=BOTTLES.map(({room,at,yaw})=>{
  const group=new T.Group(),model=build(bottle,shown);group.name='Şişe '+room
  model.rotation.x=-pi/2;model.position.y=.235;group.add(model);group.position.set(...at);group.rotation.y=yaw;scene.add(group)
  return {room,group,model,hit:target(group,.17,.36,.17,.16)}
 })

 // Bayıltıcı: pirinç namlu, ahşap kabza, arkada basınç tüpü, üstte mandal.
 const merged=l=>l.length>1?mergeGeometries(l):l[0]
 const gun={
  pirinc:merged([along([[.0058,-.3],[.0098,-.3],[.0104,-.297],[.0104,-.288],[.0092,-.284],[.0092,-.075],[.0128,-.072],[.0128,-.05],[.0162,-.047]],26),
   along([[.0205,.084],[.0212,.087],[.0212,.1],[.0202,.102],[.0202,.128],[.0212,.13],[.0212,.144],[.017,.153],[.008,.158],[.006,.166],[0,.166]],30),box(.0024,.010,.0032,0,.0135,-.287)]),
  celik:merged([along([[.0168,-.0475],[.0182,-.046],[.0182,-.038],[.0168,-.0365]],26),along([[.0168,.07],[.0205,.072],[.0205,.083],[.0212,.084]],26),box(.008,.006,.052,0,.0205,-.02),box(.012,.0035,.018,0,.0245,-.036),
   along([[.0125,-.205],[.0125,-.196]],22),along([[.0125,-.13],[.0125,-.121]],22)]),
  agac:along([[.0166,-.037],[.0174,-.034],[.0176,.02],[.0174,.066],[.0168,.07]],28),
  ok:merged([along([[0,-.3315],[.0011,-.322],[.0011,-.3],[.0048,-.298],[.0052,-.27]],12),along([[.0053,-.297],[.0053,-.29]],12)])
 }
 const gunShown={pirinc:S.brass,celik:S.steel,agac:k.wood,ok:S.red}
 const gunHand={pirinc:material('pirinc',{color:0x5e4521,roughness:.52,metalness:.6,env}),celik:material('celik',{color:0x7d7e79,roughness:.42,metalness:.75,env}),agac:material('agac',{color:0x4a2c18,roughness:.62}),ok:material('ok',{color:0x8e2015,roughness:.5})}

 // Bakım çekmecesi: seranın doğu duvarında, sulama hattına bakır boruyla bağlı sac kutu.
 const [dx,dy,dz]=DRAWER,sheet=fit.skin(0x55695c,{rust:.5,rough:.5,metal:.26,env:.32,size:.7,photo:.25}),dark=fit.skin(0x2a2f2b,{rust:.3,rough:.8,metal:.1,env:.1})
 const W=.54,H=.25,D=.27
 start(()=>place(dx,dz,-pi/2,()=>{
  for(const s of [-1,1]){block(sheet,s*(W/2-.006),dy,D/2,.012,H,D,.0015);block(sheet,0,dy+s*(H/2-.006),D/2,W,.012,D,.0015)}
  block(dark,0,dy,.006,W-.02,H-.02,.01,0)
  for(const s of [-1,1]){block(S.cast,s*(W/2-.07),dy-H/2-.06,.012,.034,.14,.02,.002);k.tube(S.cast,[[s*(W/2-.07),dy-H/2-.115,.02],[s*(W/2-.07),dy-H/2-.04,.075],[s*(W/2-.07),dy-H/2-.004,.17]],.007,12);screw([s*(W/2-.07),dy-H/2-.1,.0225],Z,.006)}
  // Basınç kilidi: borudan gelen su sürgüyü iter
  run(S.copper,[[.17,dy+H/2+.004,.12],[.17,2.18,.12],[.17,2.18,.012]],.013,{fit:null,R:.05,seg:14});rosette([.17,2.18,.004],Z,.016)
  lathe(S.brass,[.17,dy+H/2,.12],Y,[[.026,0],[.026,.012],[.019,.016],[.019,.034],[.0135,.04]],22);clamp([.17,1.72,.12],Y,neg(Z),.013,.115)
 }))
 flush('Bakım çekmecesi kutusu')
 const slide=new T.Group();slide.name='Bakım çekmecesi';slide.position.set(dx,dy,dz);slide.rotation.y=-pi/2;scene.add(slide)
 start(()=>{
  const w=W-.034,h=H-.034
  block(sheet,0,0,D+.002,W-.006,H-.006,.012,.002);block(dark,0,-h/2,D/2,w,.006,D-.02,0)
  for(const s of [-1,1])block(sheet,s*(w/2),-.03,D/2,.005,h-.06,D-.02,.001)
  block(sheet,0,-.03,.016,w,h-.06,.005,.001)
  for(const x of [-.13,.05])block(k.wood,x,-h/2+.034,D/2,.022,.062,D-.05,.002)
  for(const s of [-1,1])for(const u of [-1,1])rivet(S.stud,[s*(W/2-.024),u*(H/2-.024),D+.008],Z,.006)
  k.tube(S.bright,[[-.06,-.055,D+.006],[-.06,-.055,D+.04],[-.045,-.055,D+.048],[.045,-.055,D+.048],[.06,-.055,D+.04],[.06,-.055,D+.006]],.0055,20)
  lathe(S.brass,[.17,.03,D+.008],Z,[[.017,0],[.017,.006],[.013,.009],[0,.0095]],22)
  k.sign('BAKIM',-.05,.04,D+.0092,.2,.05,'#d9cfae','#33241a')
 })
 flush('Bakım çekmecesi',slide)
 const gunModel=build(gun,gunShown);gunModel.name='Bayıltıcı';gunModel.rotation.y=-pi/2;gunModel.position.set(-.055,.035,D/2);slide.add(gunModel)
 const front=target(slide,W,H,.05,0);front.position.z=D
 const gunHit=target(slide,.5,.12,.24,.0);gunHit.position.z=D/2

 // Kırık cam: sekizer parçalık altı kırılmaya yeter.
 const chip=new T.BufferGeometry();chip.setAttribute('position',new T.Float32BufferAttribute([-.5,0,-.3,.55,.02,-.2,.05,.0,.6,.1,.16,.05],3));chip.setIndex([0,2,1,0,1,3,1,2,3,2,0,3])
 const g=chip.toNonIndexed();g.computeVertexNormals()
 const shards=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0x5a3214,roughness:.2,envMap:env,envMapIntensity:.7}),60);shards.name='Cam kırıkları';shards.frustumCulled=false;shards.visible=false;shards.castShadow=false
 {const m=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<60;i++)shards.setMatrixAt(i,m)}
 scene.add(shards)
 return {bottles,shards,slide,front,gun:{model:gunModel,hit:gunHit},
  // Eldeki örnekler
  held:{sise:build(bottle,inHand,true),ok:build(gun,gunHand,true)},dart:new T.Mesh(gun.ok,S.red)}
}
const neg=a=>a.map(v=>-v)
