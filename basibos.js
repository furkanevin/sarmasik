import {locomotion} from './basibos-gait.js'
import * as T from 'three'

const {sin,cos,PI,abs,max,min,sqrt}=Math
const clamp=t=>min(1,max(0,t))
const smooth=t=>T.MathUtils.smoothstep(t,0,1)
const V=(...a)=>new T.Vector3(...a)

// Kalıp koordinatları doku sayfasında piksel, dünya koordinatları metre.
// +Z ileri. Karakterin dünyadaki ötelemesini çağıran oyun yönetir.
export async function createBasibos(){
 const loader=new T.TextureLoader()
 const materials=await Promise.all(['govde','yuz'].map(async name=>{
  const file='basibos-'+name+'.jpg'
  const map=await loader.loadAsync(window.embedded?.[file]||'/'+file)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return new T.MeshStandardMaterial({map,roughness:name==='yuz'?.62:.82,side:T.DoubleSide})
 }))
 const atlasFile='basibos-malzeme.jpg'
 const atlas=await loader.loadAsync(window.embedded?.[atlasFile]||'/'+atlasFile)
 atlas.colorSpace=T.SRGBColorSpace
 atlas.anisotropy=8
 // Silindirik malzeme katmanı, ön/arka izdüşümün yanlarda uzamasını önler.
 const details=[],tints=[],finish=[]
 let shirt=false
 for(const material of materials){
  material.onBeforeCompile=shader=>{
   shader.uniforms.fabric={value:atlas}
   shader.vertexShader='attribute vec3 detail, tint; attribute float grain; varying float surfaceGrain; varying vec3 vDetail, vTint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n vDetail=detail; vTint=tint;surfaceGrain=grain;')
   shader.fragmentShader='uniform sampler2D fabric; varying float surfaceGrain; varying vec3 vDetail, vTint;\n'+shader.fragmentShader.replace('#include <map_fragment>',
    '#include <map_fragment>\n if(surfaceGrain>1.5 && vMapUv.x>455./1536. && vMapUv.x<506./1536. && vMapUv.y<1.-228./1024. && vMapUv.y>1.-270./1024.) diffuseColor.rgb=texture2D(map,vec2(826./1536.-vMapUv.x,vMapUv.y)).rgb; diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(fabric,vDetail.xy).rgb*vTint,vDetail.z);')
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=fract(surfaceGrain)>.81 ? .9 : clamp(fract(surfaceGrain)+(0.11-diffuseColor.g)*.24,.26,.94);`)
  }
 }
 const root=new T.Group(), rig=new T.Group(), bones=[]
 root.name='Başıboş'
 root.add(rig)
 rig.scale.setScalar(.00185)
 function joint(parent,name,x,y,z=0){
  const b=new T.Bone()
  b.name=name
  b.userData.index=bones.length
  b.userData.bind=V(x,1010-y,z)
  b.position.copy(b.userData.bind)
  if(parent.isBone)b.position.sub(parent.userData.bind)
  bones.push(b);parent.add(b)
  return b
 }
 const hips=joint(rig,'Pelvis',0,479),spine=joint(hips,'Spine',0,390),
 chest=joint(spine,'Chest',0,284),neck=joint(chest,'Neck',0,169,12),
 head=joint(neck,'Head',0,118,28)
 const pos=[],uv=[],indices=[],skin=[],weights=[],geometry=new T.BufferGeometry()
 // İki yarım yüzeyin UV sınırında normalleri birleştir.
 const seams=[]
 let layer=null
 function surface(n,m,fn,material=0){
  const start=indices.length,base=pos.length/3
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const [x,y,z,u,v,a,b=a,w=0,c=a,q=0,d=a,l=0]=fn(i/n,j/m)
   const [tile=0,amount=0,texY=0,tint=[1,1,1],texX=i/n]=layer?.(x,y,z,i/n,j/m)||[]
   details.push((tile%3+.035+.93*clamp(texX))/3,1-(Math.floor(tile/3)+.035+.93*clamp(texY))/3,clamp(amount))
   finish.push(shirt?1.85:material===1?.61:[.88,.9,.36,.62,.63,.54,.57][tile]??.78)
   tints.push(...tint)
   pos.push(x,1010-y,z)
   uv.push(u/(material?1254:1536),1-v/(material?1254:1024))
   skin.push(a.userData.index,b.userData.index,c.userData.index,d.userData.index)
   weights.push(1-w-q-l,w,q,l)
   const k=base+j*(n+1)+i
   if(i&&j)indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
  }
  geometry.addGroup(start,indices.length-start,material)
  return base
 }
 function section(rows,t){
  const f=t*(rows.length-1),i=min(rows.length-2,Math.floor(f))
  return rows[i].map((a,k)=>T.MathUtils.lerp(a,rows[i+1][k],f-i))
 }
 function shell(rows,fn,n=24,steps=2,face=false,paint){
  const previous=layer
  let dirSign=1
  if(paint)layer=(x,y,z,s,t)=>{
   const angle=(s-.5)*PI
   const facing=cos(angle)*dirSign
   const sample=paint(x,y,z,facing,t,s,dirSign)
   // Kat izi arka eksende kalsın.
   sample[4]??=.5+dirSign*.47*(.54*sin(angle)+.46*(2*s-1))
   return sample
  }
  const m=(rows.length-1)*steps
  const halves=[1,-1].map(dir=>surface(n,m,(s,t)=>{
   const angle=(s-.5)*PI
   dirSign=dir
   const [y,r,d,x=0,z=0]=section(rows,t)
   const h=sin(angle)*dir,c=cos(angle)*dir
   return fn(x+h*r,y,z+c*d,h,c,r,dir)
  },face&&dir===1?1:0))
  layer=previous
  for(let j=0;j<=m;j++)for(const i of [0,n])
   seams.push([halves[0]+j*(n+1)+i,halves[1]+j*(n+1)+n-i])
 }
 const sideFade=c=>1-smooth((abs(c)-.12)/.55)
 const tone=(r,g=r,b=r)=>[r,g,b]
 const torso=y=>y<274?[chest,neck,smooth((183-y)/52)]:y<378?
  [chest,spine,smooth((y-274)/88)]:[spine,hips,smooth((y-378)/80)]
 shirt=true
 shell([[92,2,3,0,20],[110,35,40,0,16],[134,40,46,0,14],[143,39,45,0,12],[151,48,49,0,6],
  [167,97,66,0,3],[188,124,71,0,0],[217,127,79,0,3],[252,117,84,0,6],
  [288,106,80,0,6],[312,103,77,0,6],[347,108,84,0,5],[359,104,83,0,3],
  [375,96,74,0,1],[381,97,76,0,1],[401,96,76,0,1],[406,94,73,0,1],
  [429,99,72,0,-3],[480,107,75,0,-7],[507,103,71,0,-7],[527,78,57,0,0],
  [533,1,1,0,0]],(x,y,z,h,c,r,dir)=>{
   const u=dir>0?413:1119
   const fold=sin(y*.15+5*h)*sin(y*.025)*1.8
   return [x,y,z+fold*c,u+dir*h*(r*.94),dir>0?max(160+(y-151)*.48,y):min(495,y),...torso(y)]
 },40,3,false,(x,y,z,c)=>{
  if(y<149)return [4,1,(y-95)/64,tone(.52,.44,.39)]
  const edge=max(sideFade(c),smooth((abs(x)-27)/20)*smooth((196-y)/33))
  return [0,max(edge,smooth((y-488)/17)),(y-150)/365,tone(1.23,.96,.82)]
 })
 shirt=false
 // Kalın, kalkık iş ceketi yakası.
 shell([[123,42,48,0,10],[125,48,53,0,10],[137,51,55,0,9],[154,62,58,0,6],[163,69,62,0,6]],
  (x,y,z,h,c,r,dir)=>{
   const v=y+max(0,c)**2*49
   return [x*1.09,v,z-max(c,0)**3*17,dir>0?413+x:1119-x,dir>0?v:y,...torso(v)]
  },40,3,false,(x,y,z,c,t)=>[0,.94,t,tone(1.15,.95,.85)])

 // Yakanın öne katlanan iki kanadı.
 for(const side of [-1,1]){
  layer=(x,y,z,u,t)=>[0,.67,t,tone(1.32,1.1,.97),u]
  surface(12,14,(u,t)=>{
   const w=side===1?u:1-u
   const y=149+t*(38+15*w)
   const x=side*(33+19*w+t*(1+21*w))
   const z=46+30*t-15*w+7*sin(PI*w)+5*sin(PI*t)
   return [x,y,z,413+x,153+43*t,...torso(y)]
  })
  layer=null
 }
 // Fotoğraf üst kenarı göğüsten ayrılır, alt kenar cebin altında biter.
 surface(14,10,(u,t)=>{
  const x=40+58*u-2*t,y=224+41*t+4*u
  const z=6+84*sqrt(1-(x/118)**2)+7*(1-t)+1.6*sin(PI*u)+.5
  return [x,y,z,457+47*u,230+36*t+3*u,chest]
 })
 // Yüz kesitleri ve kaş, göz çukuru, elmacık, burun, dudak kabartıları.
 const skull=[[9,.2,1,0,20],[12,20,24,0,20],[18,33,40,0,18],[27,42,53,0,18],
  [39,48,61,0,17],[55,51,65,0,17],[69,50,66,0,17],[80,48,65,0,17],
  [90,47,61,0,19],[101,46,58,0,22],[110,43,54,0,26],[121,41,48,0,32],
  [134,36,39,0,40],[145,30,31,0,48],[154,21,22,0,55],[159,11,12,0,58],[161,.2,1,0,59]]
 function relief(x,y){
  const bump=(a,b,w,h)=>Math.exp(-(((abs(x)-a)/w)**2+((y-b)/h)**2))
  return 8*bump(21,72,18,6)-7*bump(22,81,12,7)+6*bump(29,94,12,10)
    +11*bump(0,95,7,17)+12*bump(0,105,10,8)+9*bump(10,105,5,5)
    +8*bump(0,120,21,8)-3*bump(0,126,15,2)+5*bump(0,132,15,4)+7*bump(0,146,18,8)
 }
 shell(skull,(x,y,z,h,c,r,dir)=>{
  if(dir<0)return [x,y,z,1119-x*.97,min(125,y+1),head]
  return [x,y,z+relief(x,y)*smooth(c*2),627+x*7.35,13+(y-9)*8.03,head]
 },80,8,true,(x,y,z,c,t)=>{
  const scalp=max(smooth((46-y)/20),smooth((111-y)/28)*smooth((.72-c)/.52))
  const beard=smooth((y-93)/24)
  const value=(.76-.48*beard)*(1-.91*scalp)
  return [4,c<0?1:max(sideFade(c),scalp),t,tone(value,value*.86,value*.75)]
 })
 for(const s of [-1,1]){
  shell([[66,1,1,49,17],[69,10,6,53,18],[76,12,8,53,19],[89,11,8,51,19],
   [102,5,5,47,20],[105,1,1,46,20]],(x,y,z,h,c,r,dir)=>dir>0?
    [s*x,y,z,627+s*(x*7.05+7),475+(y-66)*7.45,head]:
    [s*x,y,z,1119-s*x*.9,y,head],20,3,true,(x,y,z,c,t)=>[4,1-smooth(c/.55),t,tone(.65,.52,.47)])
 }

 const limbs=[]
 for(const s of [-1,1]){
  const side=s<0?'R':'L'
  const thigh=joint(hips,'Thigh.'+side,55*s,479),shin=joint(thigh,'Shin.'+side,55*s,706,0)
  const ankle=joint(shin,'Foot.'+side,55*s,936)
  const toe=joint(ankle,'Toe.'+side,55*s,1010,66)
  const clavicle=joint(chest,'Clavicle.'+side,49*s,191)
  const arm=joint(clavicle,'Arm.'+side,119*s,211),elbow=joint(arm,'Forearm.'+side,119*s,368)
  const hand=joint(elbow,'Hand.'+side,119*s,512)
  limbs.push({s,thigh,shin,ankle,toe,clavicle,arm,elbow,hand})
  shell([[430,8,10],[453,45,57],[487,55,66],[523,56,66],[590,54,64],
   [630,49,55],[667,47,51],[690,51,56],[702,49,55],[714,45,48],
   [731,50,52],[739,45,47],[755,51,54],[765,52,52],[778,46,46],[786,32,37],[793,1,2]],
   (x,y,z,h,c,r,dir)=>{
    const center=56+clamp((y-507)/280)*31
    const crease=sin(y*.17+h*4)*smooth((y-514)/120)*2.7
    return [s*55+x+h*crease,y,z+c*crease, (dir>0?413:1119)+dir*(s*center+h*min(34,r*.72)),dir>0?max(619,y):max(516,y),thigh,shin,smooth((y-659)/86)]
   },32,3,false,(x,y,z,c,t)=>[1,max(sideFade(c),1-smooth((y-565)/116)),(y-430)/370,tone(.82,1.04,1.28)])
  shell([[777,35,38,0,0],[781,42,45,0,0],[788,41,43,0,0],[826,38,42,0,-2],
   [877,32,37,0,-2],[894,29,34,0,-1],[906,33,38,0,0],[914,28,34,0,0],
   [926,32,39,0,4],[941,32,49,0,10],[958,34,68,0,26],[971,37,79,0,37],
   [985,38,83,0,39],[994,38,83,0,39],[996,40,85,0,39],[1007,40,85,0,39],
   [1010,37,82,0,39],[1010,1,1,0,39]],(x,y,z,h,c,r,dir)=>{
    const center=87+clamp((y-783)/206)*(dir>0?18:12)
    const shrink=smooth((y-910)/74)
    const depth=z*(1-.14*shrink)
    const tip=depth>66?toe:ankle
    return [s*55+x*(1-.1*shrink),y,depth,(dir>0?413:1119)+dir*(s*center+h*r*.73),max(784,min(1005,y)),shin,tip,smooth((y-904)/54)]
   },32,3,false,(x,y,z,c,t)=>[2,max(sideFade(c),.33),t,tone(.8)])
  // Kollar aşağıda bağlanır, atlas üzerindeki A duruşuna geri yansıtılır.
  shell([[176,0,0],[178,16,19],[184,27,31],[199,39,44],[224,42,50],[255,38,45],[282,36,40],
   [300,39,43],[310,37,41],[325,34,34],[330,38,39],[334,41,42],[357,40,41],
   [361,36,37],[362,26,28],[378,28,31],[403,30,33],[429,27,29],[457,21,24],
   [489,17,19],[511,16,17],[521,11,13]],(x,y,z,h,c,r,dir)=>{
    const d=y-211
    const v=207+d*.818-s*h*r*.41
    const center=v<330?106+(v-207)*.59:179+(v-330)*.64
    const u=(dir>0?413:1119)+dir*s*(center+s*h*r*.66)
    return [119*s+x-8*s*(1-smooth((y-171)/49)),y-9*smooth((y-310)/20)*(1-smooth((y-361)/26)),z,y>328&&y<362?588+24*h:u,y>328&&y<362?343-h*15-(y-346)*.44:v,...(y<250?[clavicle,arm,smooth((y-184)/62)]:
     y<462?[arm,elbow,smooth((y-357)/38)]:[elbow,hand,smooth((y-487)/32)])]
   },32,3,false,(x,y,z,c,t,u,dir)=>{
    if(y>328&&y<362)return [6,.62,(y-328)/34,tone(1.3,1.75,2.4)]
    if(y<=328)return [0,max(sideFade(c),.36),(y-170)/190,tone(1.16,.88,.74)]
    return [3,1,(y-361)/160,tone(.86,.8,.72),.5*u+(s===dir?0:.5)]
   })
  if(s<0)shell([[474,22,24],[476,24,26],[480,24,26],[482,22,24],[500,21,22],[508,19,21],[514,18,19]],
    (x,y,z)=>[119*s+x,y,z,153,445,elbow,hand,smooth((y-487)/32)],
    28,2,false,(x,y,z,c,t)=>[5,1,t,tone(1.25)])
  shell([[494,14,16],[506,18,19],[523,22,26],[546,20,27],[557,15,23],[561,4,8]],
   (x,y,z,h,c,r,dir)=>[119*s+x,y,z,(s>0?665:155)+s*(y-510)*.23+h*r*.56,449+(y-510)*.70,hand],24,3,false,(x,y,z,c,t)=>[s>0?4:5,1,t,s>0?tone(.82,.72,.66):tone(1.2)])
 }


 const flaps=limbs.map(({s})=>joint(hips,'Apron'+s,s*55,470,25))
 const hems=flaps.map((p,i)=>joint(p,'Hem.'+i,i?55:-55,512,99))
 function cloth(h,t){
  const swing=smooth(t/.52),right=smooth(.5+h*.7)
  const fold=smooth((t-.53)/.36)
  if(fold>0)return [flaps[0],flaps[1],right*(1-fold),hems[0],(1-right)*fold,hems[1],right*fold]
  return [hips,flaps[0],swing*(1-right),flaps[1],swing*right]
 }
 function apron(h,t){
  const wrap=smooth(t/.41)
  const width=99+33*wrap+12*t
  const z=(81+25*wrap+21*t)*sqrt(max(0,1-h*h))+
    t*(7*sin(h*16+t)+5*cos(21*h)+3*cos(36*h+t))-wrap*abs(h)**12*35
  return [width*h,z]
 }
 layer=(x,y,z,u,t)=>[6,.24+.65*smooth((abs(u-.5)-.33)/.17),t,tone(.55,.65,.75),u]
 surface(80,32,(u,t)=>{
  const h=2*u-1,y=399+t*194+t**10*(sin(71*h)*4+cos(31*h)*3)
  const [x,z]=apron(h,t)
  return [x,y,z,413+h*(92+t*34),y,...cloth(h,t)]
 })
 layer=null
 // Önlüğün çapraz ipleri kumaşla aynı kemiklere bağlıdır.
 for(let i=0;i<12;i++){
  const cx=-43+i*7,cy=423+i*4
  for(const sign of [-1,1])surface(6,5,(s,t)=>{
   const x=cx+sign*(t-.5)*8+cos(s*2*PI),y=cy+(t-.5)*12
   const f=(y-399)/194,h=x/apron(1,f)[0]
   const z=apron(h,f)[1]+sin(s*2*PI)+2
   return [x,y,z,462+s*3,237+t*12,...cloth(h,f)]
  })
 }
 geometry.setAttribute('grain',new T.Float32BufferAttribute(finish,1))
 geometry.setAttribute('detail',new T.Float32BufferAttribute(details,3))
 geometry.setAttribute('tint',new T.Float32BufferAttribute(tints,3))
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4))
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 const normal=geometry.attributes.normal
 for(const [a,b] of seams){
  const v=V().fromBufferAttribute(normal,a).add(V().fromBufferAttribute(normal,b)).normalize()
  for(const k of [a,b])normal.setXYZ(k,v.x,v.y,v.z)
 }
 // Aynı malzemeli parçaları tek çizim çağrısında topla.
 const sorted=[]
 const groups=geometry.groups
 geometry.clearGroups()
 for(let m=0;m<2;m++){
  const start=sorted.length
  for(const g of groups)if(g.materialIndex===m)
   for(let i=g.start;i<g.start+g.count;i++)sorted.push(indices[i])
  geometry.addGroup(start,sorted.length-start,m)
 }
 geometry.setIndex(sorted)
 const body=new T.SkinnedMesh(geometry,materials)
 body.name='Bahçıvan'
 rig.add(body)
 rig.updateMatrixWorld(true)
 body.bind(new T.Skeleton(bones))
 body.boundingSphere=new T.Sphere(V(0,480,0),760)
 body.castShadow=body.receiveShadow=true

 const mat=(color,metalness=0,roughness=.7)=>new T.MeshStandardMaterial({color,metalness,roughness})
 function swatch(tile,tint,metalness=0,roughness=.72){
  const map=atlas.clone()
  map.repeat.set(.306,.306)
  map.offset.set(tile%3/3+.013,(2-Math.floor(tile/3))/3+.013)
  map.needsUpdate=true
  return new T.MeshStandardMaterial({map,color:tint,metalness,roughness})
 }
 const leather=swatch(5,0xffffff),skinMat=swatch(4,0xe6d9d0),wood=swatch(8,0xffffff)
 const steel=swatch(7,0xf6f5ed,.58,.33),brass=mat(0xb07a3d,.63,.39)
 const nail=mat(0x986547,.03,.53)
 function piece(parent,geo,material,x=0,y=0,z=0){
  const obj=new T.Mesh(geo,material)
  parent.add(obj);obj.position.set(x,y,z);obj.castShadow=true
  return obj
 }
 // Dört parmağın boğumları, daralan uçlar ve tırnak yatağı.
 function digit(hand,points,r,glove){
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)))
  const geo=new T.TubeGeometry(curve,24,r,12)
  const normal=geo.attributes.normal,position=geo.attributes.position
  const point=V(),n=V()
  for(let j=0;j<=24;j++){
   const t=j/24
   curve.getPointAt(t,point)
   const radius=r*(1-.26*t+.09*cos(5*PI*t))*sqrt(max(0,1-smooth((t-.87)/.13)**2))
   for(let k=0;k<=12;k++){
    const i=j*13+k
    n.fromBufferAttribute(normal,i).multiplyScalar(radius).add(point)
    position.setXYZ(i,n.x,n.y,n.z)
   }
  }
  geo.computeVertexNormals()
  piece(hand,geo,glove?leather:skinMat)
  if(!glove){
   curve.getPointAt(.84,point)
   const tangent=curve.getTangentAt(.84)
   n.crossVectors(tangent,V(0,0,-1)).normalize()
   const plate=piece(hand,new T.SphereGeometry(1,12,8),nail,...point.addScaledVector(n,r*.69).toArray())
   plate.quaternion.setFromUnitVectors(V(0,1,0),tangent)
   plate.scale.set(1,r*.83,r*.57)
  }
 }
 for(const limb of limbs){
  const {s,hand}=limb
  limb.digits=[]
  const glove=s<0
  for(let i=0;i<4;i++){
   const z=19-i*12.6,l=[43,48,43,34][i],spread=(1.4-i)*6
   const knuckle=new T.Group()
   knuckle.position.set(glove?-9:6,-29,z)
   hand.add(knuckle)
   limb.digits.push(knuckle)
   const mount=new T.Group()
   mount.position.copy(knuckle.position).negate()
   knuckle.add(mount)
   digit(mount,glove?[[-9,-29,z],[-14,-49,z],[-8,-62,z],[8,-64,z],[19,-55,z],[19,-43,z]]:
    [[6,-28,z],[9,-43,z],[8,-36-l*.54,z+spread*.6],
     [3,-36-l*.82,z+spread],[-6,-34-l,z+spread*1.14]],7.3-i*.36,glove)
  }
  digit(hand,glove?[[1,-9,10],[15,-21,22],[20,-38,20],[18,-46,9]]:
   [[1,-9,11],[-8,-19,23],[-17,-29,31],[-22,-44,33],[-26,-51,30]],9,glove)
 }
 const weapon=new T.Group()
 limbs[0].hand.add(weapon)
 weapon.position.set(3,-48,0);weapon.rotation.z=-.78
 piece(weapon,new T.CylinderGeometry(10,9,111,16),wood).rotation.x=PI/2
 for(const z of [-54,53])piece(weapon,new T.CylinderGeometry(13,13,12,16),steel,0,0,z).rotation.x=PI/2
 const profile=new T.Shape()
 profile.moveTo(55,-9);profile.lineTo(81,-10)
 profile.bezierCurveTo(125,4,190,-4,219,-74)
 profile.bezierCurveTo(216,3,157,39,90,19)
 profile.lineTo(55,9);profile.closePath()
 const blade=new T.ExtrudeGeometry(profile,{depth:2,bevelSize:1.4,bevelThickness:1.2,bevelSegments:3})
 const bladeUV=blade.attributes.uv
 for(let i=0;i<bladeUV.count;i++)bladeUV.setXY(i,(blade.attributes.position.getX(i)-50)/175,(blade.attributes.position.getY(i)+79)/109)
 const hook=piece(weapon,blade,steel,1)
 hook.name='Billhook'
 hook.rotation.y=-PI/2
 // Bileme izi, ana çelik yüzeyden daha dar ve parlaktır.
 const bevel=new T.Shape()
 bevel.moveTo(81,-10)
 bevel.bezierCurveTo(125,4,190,-4,219,-74)
 bevel.bezierCurveTo(191,2,125,9,81,-7)
 const bevelGeo=new T.ShapeGeometry(bevel,30)
 const groundSteel=mat(0xc1cdd0,.58,.23)
 groundSteel.side=T.DoubleSide
 groundSteel.emissive.setHex(0x292b2b)
 for(const z of [-1.24,3.24])piece(hook,bevelGeo,groundSteel,0,0,z)
 const keys=new T.Group()
 hips.add(keys);keys.name="Keys";keys.position.set(111,80,68)
 const strap=new T.CatmullRomCurve3([V(68,92,52),V(92,94,64),V(108,89,75),V(111,80,65)])
 piece(hips,new T.TubeGeometry(strap,12,4,10),leather)
 piece(keys,new T.TorusGeometry(15,2,8,24),brass)
 for(let i=-1;i<=1;i++){
  const key=new T.Group()
  keys.add(key);key.rotation.z=i*.42
  piece(key,new T.TorusGeometry(7,2,6,16),brass,0,-20)
  piece(key,new T.BoxGeometry(4,31,4),brass,0,-41)
  piece(key,new T.BoxGeometry(9,8,3),brass,4,-52)
 }
 // İnce saç tutamları kafatası yüzeyini izler.
 const strands=[]
 for(let i=0;i<1080;i++){
  const side=i%2===0?1:-1
  const az=i>=460?1.5+1.65*((i*.618034)%1):i<174?.22+1.76*sin(i*52)**2:1.48+.36*sin(i*43)
  const end=i>=460?88+20*(-cos(az))+9*sin(i*73):22+56*smooth((az-.22)/1.25)+6*sin(i*73)
  let last
  for(let j=0;j<=27;j++){
   const t=j/27,y=10+(end-10)*t
   const k=skull.findIndex(row=>row[0]>=y)
   const [,r,d,,center]=section(skull,(k-1+(y-skull[k-1][0])/(skull[k][0]-skull[k-1][0]))/(skull.length-1))
   const angle=i>=460?side*(az+.11*sin(t*5+i*.03)+.38*(1-t)):i>=174?side*(az+.1*cos(5*t)+.47*(1-t)):side*az*(.48+.52*t)+(.34+.37*sin(i*43))*(1-t)+.19*sin(6*t)
   const extra=.22+1.48*sin(t*PI)*(1+.54*sin(i))
   const point=[(r+extra)*sin(angle),118-y,center-28+(d+extra)*cos(angle)]
   if(last)strands.push(...last,...point)
   last=point
  }
 }
 // Tepeyi tek noktada toplanmayan, şakaktan şakağa taranan tellerle kapat.
 for(let i=0;i<315;i++){
  const rand=sin(i*17.312)*.5+.5
  const arc=-.7+1.3*((i*.61803399)%1)
  let last
  for(let j=0;j<=42;j++){
   const t=j/42
   const a=.91+.32*rand-t*(2.27+.29*rand+.13*cos(i))
   const b=arc+.16*sin(PI*t)+.042*cos(8*t+i*.7)
   const y=9+58*(1-cos(a)*cos(b))
   const k=max(1,skull.findIndex(row=>row[0]>=y))
   const [,r,d,,center]=section(skull,(k-1+(y-skull[k-1][0])/(skull[k][0]-skull[k-1][0]))/(skull.length-1))
   const angle= Math.atan2(sin(a),cos(a)*sin(b))
   const lift=sin(PI*t)*(.8+1.25*rand)
   const point=[(r+lift)*sin(angle),118-y+lift,center-28+(d+lift)*cos(angle)]
   if(last)strands.push(...last,...point)
   last=point
  }
 }
 const hair=new T.BufferGeometry()
 hair.setAttribute('position',new T.Float32BufferAttribute(strands,3))
 head.add(new T.LineSegments(hair,new T.LineBasicMaterial({color:0x20130d,transparent:true,opacity:.54})))

 const gait=locomotion({hips,spine,chest,neck,head,limbs,flaps,hems,keys,weapon})
 function dispose(){
  const resources=new Set([body.skeleton,atlas])
  rig.traverse(obj=>{
   if(!obj.geometry)return
   resources.add(obj.geometry)
   for(const m of [obj.material].flat()){resources.add(m);if(m.map)resources.add(m.map)}
  })
  for(const resource of resources)resource.dispose()
  root.removeFromParent()
 }
 return {root,...gait,dispose}
}
