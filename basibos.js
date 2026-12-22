import {locomotion} from './basibos-gait.js'
import * as T from 'three'

const {sin,cos,PI,abs,max,min,sqrt}=Math
const clamp=t=>min(1,max(0,t))
const smooth=t=>T.MathUtils.smoothstep(t,0,1)
const V=(...a)=>new T.Vector3(...a)

// Karo bazlı hedef pürüzlülük ve mikro-kabartma şiddeti:
// 0:kot ceket, 1:pantolon, 2:ıslak çizme, 3:önkol cildi, 4:yüz/el cildi,
// 5:deri eldiven, 6:deri önlük, 7:çelik, 8:ahşap.
const TILE_SURF=[
 [.88,.14],[.88,.15],[.33,.28],
 [.60,.16],[.58,.14],[.48,.22],
 [.56,.20],[.26,.18],[.68,.16]
]

// Kalıp koordinatları doku sayfasında piksel, dünya koordinatları metre.
// +Z ileri. Karakterin dünyadaki ötelemesini çağıran oyun yönetir.
export async function createBasibos(){
 const loader=new T.TextureLoader()
 const materials=await Promise.all(['govde','yuz'].map(async name=>{
  const file='basibos-'+name+'.jpg'
  const map=await loader.loadAsync(window.embedded?.[file]||'/'+file)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return new T.MeshStandardMaterial({map,roughness:name==='yuz'?.58:.82,side:T.DoubleSide})
 }))
 const atlasFile='basibos-malzeme.jpg'
 const atlas=await loader.loadAsync(window.embedded?.[atlasFile]||'/'+atlasFile)
 atlas.colorSpace=T.SRGBColorSpace
 atlas.anisotropy=8
 // Silindirik malzeme katmanı, malzeme bazlı pürüzlülük ve hafif mikro-kabartma.
 const details=[],tints=[],surfs=[]
 for(const [matIdx,material] of materials.entries()){
  material.onBeforeCompile=shader=>{
   shader.uniforms.fabric={value:atlas}
   shader.uniforms.maskPhoto={value:matIdx===0?1:0}
   shader.vertexShader='attribute vec3 detail, tint; attribute vec2 surf; varying vec3 vDetail, vTint; varying vec2 vSurf;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n vDetail=detail; vTint=tint; vSurf=surf;')
   shader.fragmentShader='uniform sampler2D fabric; uniform float maskPhoto; varying vec3 vDetail, vTint; varying vec2 vSurf;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',
     '#include <map_fragment>\n #ifdef USE_MAP\n if(maskPhoto>.5){\n  float px=vMapUv.x*1536.,py=(1.-vMapUv.y)*1024.;\n  float m=smoothstep(451.,456.,px)*(1.-smoothstep(505.,510.,px))*smoothstep(224.,229.,py)*(1.-smoothstep(269.,274.,py));\n  if(m>0.){\n   vec2 pUv=vec2((514.+(px-455.)*.38)/1536.,vMapUv.y);\n   vec3 cloth=texture2D(map,pUv).rgb*(.86+.14*smoothstep(270.,240.,py));\n   diffuseColor.rgb=mix(diffuseColor.rgb,cloth,m);\n  }\n }\n #endif\n vec3 fabSample=texture2D(fabric,vDetail.xy).rgb;\n diffuseColor.rgb=mix(diffuseColor.rgb,fabSample*vTint,vDetail.z);')
    .replace('#include <roughnessmap_fragment>',
     '#include <roughnessmap_fragment>\n float fabLum=dot(fabSample,vec3(.299,.587,.114));\n roughnessFactor=clamp(vSurf.x+(.42-fabLum)*vSurf.y,.20,.96);')
    .replace('#include <normal_fragment_maps>',
     '#include <normal_fragment_maps>\n {float hV=dot(diffuseColor.rgb,vec3(.299,.587,.114));\n vec3 dPx=dFdx(vViewPosition),dPy=dFdy(vViewPosition);\n vec3 r1=cross(dPy,normal),r2=cross(normal,dPx);\n float fD=dot(dPx,r1);\n float iD=abs(fD)>1e-6?sign(fD)/max(abs(fD),1e-5):0.;\n vec3 bN=(r1*dFdx(hV)+r2*dFdy(hV))*iD;\n float bL=length(bN);if(bL>.30)bN*=.30/bL;\n normal=normalize(normal-bN*(vSurf.y*.52));}')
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
 const clavicles=[-1,1].map(s=>joint(chest,'Clavicle.'+(s<0?'R':'L'),34*s,194,4))
 const pos=[],uv=[],indices=[],skin=[],weights=[],geometry=new T.BufferGeometry()
 // İki yarım yüzeyin UV sınırında normalleri birleştir.
 const seams=[]
 let layer=null
 function surface(n,m,fn,material=0){
  const start=indices.length,base=pos.length/3
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const [x,y,z,u,v,a,b=a,w=0,c=a,q=0]=fn(i/n,j/m)
   const [tile=0,amount=0,texY=0,tint=[1,1,1],texX=i/n,surf]=layer?.(x,y,z,i/n,j/m)||[]
   const [rough,bump]=surf||TILE_SURF[tile]||[.82,.14]
   details.push((tile%3+.035+.93*clamp(texX))/3,1-(Math.floor(tile/3)+.035+.93*clamp(texY))/3,clamp(amount))
   tints.push(...tint)
   surfs.push(rough,bump)
   pos.push(x,1010-y,z)
   uv.push(u/(material?1254:1536),1-v/(material?1254:1024))
   skin.push(a.userData.index,b.userData.index,c.userData.index,0)
   weights.push(1-w-q,w,q,0)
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
 const torso=(y,x=0)=>{
  if(y<274){
   if(y>152&&y<254&&abs(x)>56){
    const wC=smooth((abs(x)-56)/62)*smooth((254-y)/46)*smooth((y-150)/34)*.42
    const wN=smooth((183-y)/52)*(1-wC)
    return [chest,clavicles[x<0?0:1],wC,neck,wN]
   }
   return [chest,neck,smooth((183-y)/52)]
  }
  return y<378?[chest,spine,smooth((y-274)/88)]:[spine,hips,smooth((y-378)/80)]
 }
 shell([[92,2,3,0,20],[110,35,40,0,16],[134,40,46,0,14],[143,39,45,0,12],[151,48,49,0,6],
  [167,97,66,0,3],[188,124,71,0,0],[217,127,79,0,3],[252,117,84,0,6],
  [288,106,80,0,6],[312,103,77,0,6],[347,108,84,0,5],[359,104,83,0,3],
  [375,96,74,0,1],[381,97,76,0,1],[401,96,76,0,1],[406,94,73,0,1],
  [429,99,72,0,-3],[480,107,75,0,-7],[507,103,71,0,-7],[527,78,57,0,0],
  [533,1,1,0,0]],(x,y,z,h,c,r,dir)=>{
   const u=dir>0?413:1119
   const fold=sin(y*.15+5*h)*sin(y*.025)*1.8
   return [x,y,z+fold*c,u+dir*h*(r*.94),dir>0?max(160+(y-151)*.48,y):min(495,y),...torso(y,x)]
 },40,3,false,(x,y,z,c)=>{
  if(y<149)return [4,1,(y-95)/64,tone(.52,.44,.39),undefined,[.60,.14]]
  const edge=max(sideFade(c),smooth((abs(x)-27)/20)*smooth((196-y)/33))
  const bib=c>.2&&y>212&&y<410&&abs(x)<86?smooth((c-.2)/.28)*smooth((86-abs(x))/18):0
  const surf=bib>0?[T.MathUtils.lerp(.88,.57,bib),T.MathUtils.lerp(.14,.20,bib)]:[.88,.14]
  return [0,max(edge,smooth((y-488)/17)),(y-150)/365,tone(1.45,1.13,.97),undefined,surf]
 })
 // Boyundan ayrık, önde gevşek V açılan kalın iş ceketi yakası.
 shell([[128,52,53,0,8],[131,59,59,0,7],[142,65,63,0,6],[156,74,65,0,5],[166,80,67,0,4]],
  (x,y,z,h,c,r,dir)=>{
   const front=max(0,c)
   const v=y+front*front*50
   const flare=smooth((156-y)/28)*front
   const ox=x*(1+.13*flare*(1-.35*front))
   const oz=z-front**2.5*15+flare*7*(1-front)
   return [ox,v,oz,dir>0?413+x:1119-x,dir>0?v:y,...torso(v,x)]
  },40,3,false,(x,y,z,c,t)=>[0,.94,t,tone(1.15,.95,.85),undefined,[.88,.15]])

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
 // Arka kafatasında scalp maskesini kesintisiz koru; keskin açık yama oluşmasın.
 shell(skull,(x,y,z,h,c,r,dir)=>{
  if(dir<0)return [x,y,z,1119-x*.97,min(125,y+1),head]
  return [x,y,z+relief(x,y)*smooth(c*2),627+x*7.35,13+(y-9)*8.03,head]
 },80,8,true,(x,y,z,c,t)=>{
  const scalp=smooth((98-y)/26)*smooth((.45-c)/.5)
  const crown=smooth((30-y)/22)*smooth((-c-.35)/.55)*smooth((24-abs(x))/24)
  const beard=smooth((y-93)/24)
  const value=.76-.62*scalp+.14*crown-.48*beard
  const backCover=c<0?smooth((-c-.04)/.38)*(.92-.08*smooth((y-74)/32)):0
  const amount=c<0?max(sideFade(c),smooth((y-103)/21),backCover):sideFade(c)
  const hairRough=T.MathUtils.lerp(.58,.86,scalp*amount)
  return [4,amount,t,tone(value,value*.86,value*.75),undefined,[hairRough,.14]]
 })
 for(const s of [-1,1]){
  shell([[66,1,1,49,17],[69,10,6,53,18],[76,12,8,53,19],[89,11,8,51,19],
   [102,5,5,47,20],[105,1,1,46,20]],(x,y,z,h,c,r,dir)=>dir>0?
    [s*x,y,z,627+s*(x*7.05+7),475+(y-66)*7.45,head]:
    [s*x,y,z,1119-s*x*.9,y,head],20,3,true,(x,y,z,c,t)=>[4,1-smooth(c/.55),t,tone(.65,.52,.47),undefined,[.60,.14]])
 }

 const limbs=[]
 for(const [idx,s] of [-1,1].entries()){
  const side=s<0?'R':'L'
  const clavicle=clavicles[idx]
  const thigh=joint(hips,'Thigh.'+side,55*s,479),shin=joint(thigh,'Shin.'+side,55*s,706,0)
  const ankle=joint(shin,'Foot.'+side,55*s,936)
  // Parmak boğumu tam taban hizasında (y=1010, z=58); parmak ucu itişinde taban bükülür.
  const toe=joint(ankle,'Toe.'+side,55*s,1010,58)
  const arm=joint(clavicle,'Arm.'+side,119*s,211),elbow=joint(arm,'Forearm.'+side,119*s,368)
  const hand=joint(elbow,'Hand.'+side,119*s,512)
  limbs.push({s,clavicle,thigh,shin,ankle,toe,arm,elbow,hand})
  shell([[430,8,10],[453,45,57],[487,55,66],[523,56,66],[590,54,64],
   [630,49,55],[667,47,51],[690,51,56],[702,49,55],[714,45,48],
   [731,50,52],[739,45,47],[755,51,54],[765,52,52],[778,46,46],[786,32,37],[793,1,2]],
   (x,y,z,h,c,r,dir)=>{
    const center=56+clamp((y-507)/280)*31
    const crease=sin(y*.17+h*4)*smooth((y-514)/120)*2.7
    return [s*55+x+h*crease,y,z+c*crease,(dir>0?413:1119)+dir*(s*center+h*min(34,r*.72)),dir>0?max(619,y):max(516,y),thigh,shin,smooth((y-659)/86)]
   },32,3,false,(x,y,z,c,t)=>[1,max(sideFade(c),1-smooth((y-565)/116)),(y-430)/370,tone(.82,1.04,1.28)])
  // Daha orantılı, ıslak-çamurlu çizme kesiti (d=74, r=36) ve ön taban parmak bükülmesi.
  shell([[777,34,37,0,0],[781,40,43,0,0],[788,39,41,0,0],[826,36,40,0,-2],
   [877,31,36,0,-2],[894,28,33,0,-1],[906,32,36,0,0],[914,27,33,0,0],
   [926,30,36,0,3],[941,30,44,0,8],[958,32,59,0,21],[971,34,68,0,30],
   [985,35,72,0,32],[994,35,73,0,32],[996,36,74,0,32],[1007,36,74,0,32],
   [1010,33,72,0,32],[1010,1,1,0,32]],(x,y,z,h,c,r,dir)=>{
    const center=87+clamp((y-783)/206)*(dir>0?18:12)
    const wAnkle=smooth((y-904)/54)
    const wToe=smooth((z-42)/16)*smooth((y-946)/36)
    return [s*55+x,y,z,(dir>0?413:1119)+dir*(s*center+h*r*.73),max(784,min(1005,y)),shin,ankle,wAnkle*(1-wToe),toe,wAnkle*wToe]
   },32,3,false,(x,y,z,c,t)=>[2,max(sideFade(c),.33),t,tone(.84)])
  // Kollar aşağıda bağlanır; köprücük geçişi ve dirsek üstü manşet hacmini korur.
  shell([[176,0,0],[178,16,19],[184,27,31],[199,39,44],[224,42,50],[255,38,45],[282,36,40],
   [298,39,43],[308,37,41],[314,34,35],[318,38,40],[323,41,42],[345,40,41],
   [349,36,37],[351,26,28],[372,28,31],[400,30,33],[428,27,29],[457,21,24],
   [489,17,19],[511,16,17],[521,11,13]],(x,y,z,h,c,r,dir)=>{
    const d=y-211
    const v=207+d*.818-s*h*r*.41
    const center=v<330?106+(v-207)*.59:179+(v-330)*.64
    const u=(dir>0?413:1119)+dir*s*(center+s*h*r*.66)
    let bind
    if(y<252){
     const wClav=smooth((y-164)/38)
     const wArm=smooth((y-188)/56)*wClav
     bind=[chest,clavicle,wClav-wArm,arm,wArm]
    }else if(y<462){
     bind=[arm,elbow,smooth((y-350)/48)]
    }else{
     bind=[elbow,hand,smooth((y-487)/32)]
    }
    const cuff=y>316&&y<350
    return [119*s+x-8*s*(1-smooth((y-171)/49)),y,z,cuff?588+24*h:u,cuff?343-h*15-(y-333)*.44:v,...bind]
   },32,3,false,(x,y,z,c,t,u,dir)=>{
    if(y>316&&y<350)return [6,.62,(y-316)/34,tone(1.3,1.75,2.4),undefined,[.86,.14]]
    if(y<=316)return [0,max(sideFade(c),.36),(y-170)/180,tone(1.37,1.04,.87)]
    return [3,1,(y-349)/172,tone(.86,.8,.72),.5*u+(s===dir?0:.5)]
   })
  if(s<0)shell([[474,22,24],[476,24,26],[480,24,26],[482,22,24],[500,21,22],[508,19,21],[514,18,19]],
    (x,y,z)=>[119*s+x,y,z,153,445,elbow,hand,smooth((y-487)/32)],
    28,2,false,(x,y,z,c,t)=>[5,1,t,tone(1.25)])
  shell([[494,14,16],[506,18,19],[523,22,26],[546,20,27],[557,15,23],[561,4,8]],
   (x,y,z,h,c,r,dir)=>[119*s+x,y,z,(s>0?665:155)+s*(y-510)*.23+h*r*.56,449+(y-510)*.70,hand],24,3,false,(x,y,z,c,t)=>[s>0?4:5,1,t,s>0?tone(.82,.72,.66):tone(1.2)])
 }

 // Önlük eteği: üst kalça kapakları + alt etek sarkma kemiği (3 kemik/vertex sınırı korunur).
 const flaps=limbs.map(({s})=>joint(hips,'Apron'+s,s*55,470,26))
 const hem=joint(hips,'ApronHem',0,534,64)
 const keyMount=joint(hips,'KeyMount',98,412,72)
 function cloth(h,t){
  const r=smooth(.5+h*.86)
  if(t<=.50){
   const swing=smooth(t/.50)
   return [hips,flaps[0],swing*(1-r),flaps[1],swing*r]
  }
  const drape=smooth((t-.50)/.48)*.64
  return [flaps[0],flaps[1],r*(1-drape),hem,drape]
 }
 function apron(h,t){
  const wrap=smooth(t/.44)
  // Belde (t=0) gövde kesitine sıfır oturur, aşağıda doğal döküm kazanır.
  const width=96+27*wrap+10*t
  const z=(77+21*wrap+17*t)*sqrt(max(0,1-h*h))+
    t*(4.5*sin(h*16)+3.5*cos(21*h))-wrap*abs(h)**10*36
  return [width*h,z]
 }
 layer=(x,y,z,u,t)=>[6,.24+.65*smooth((abs(u-.5)-.33)/.17),t,tone(.55,.65,.75),u]
 surface(80,32,(u,t)=>{
  const h=2*u-1,y=399+t*194+t**10*(sin(71*h)*4+cos(31*h)*3)
  const [x,z]=apron(h,t)
  return [x,y,z,413+h*(92+t*34),y,...cloth(h,t)]
 })
 // Önlüğün alt ve yan kenarlarında deri kalınlığı şeridi (karton levha hissini kırar).
 surface(64,2,(u,v)=>{
  const h=2*u-1,t=1,y=399+t*194+(sin(71*h)*4+cos(31*h)*3)
  const [x,z]=apron(h,t)
  const thick=3.6
  return [x,y+(v===1?1.2:0),z-v*thick,413+h*126,593,...cloth(h,t)]
 })
 for(const side of [-1,1]){
  surface(2,24,(v,t)=>{
   const h=side,y=399+t*194+t**10*(sin(71*h)*4+cos(31*h)*3)
   const [x,z]=apron(h,t)
   return [x-side*v*2.2,y,z-v*3.4,413+side*(92+t*34),y,...cloth(h,t)]
  })
 }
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
 geometry.setAttribute('detail',new T.Float32BufferAttribute(details,3))
 geometry.setAttribute('tint',new T.Float32BufferAttribute(tints,3))
 geometry.setAttribute('surf',new T.Float32BufferAttribute(surfs,2))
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
 const leather=swatch(5,0xffffff,0,.48),skinMat=swatch(4,0xe6d9d0,0,.60),wood=swatch(8,0xffffff,0,.68)
 const apronLeather=swatch(6,0xb39a82,0,.56)
 const steel=swatch(7,0xe4ecee,.76,.28),edgeSteel=mat(0xf2f7f8,.92,.14),brass=mat(0xc28a46,.76,.32)
 const nail=mat(0x986547,.04,.48)
 function piece(parent,geo,material,x=0,y=0,z=0){
  const obj=new T.Mesh(geo,material)
  parent.add(obj);obj.position.set(x,y,z);obj.castShadow=true
  return obj
 }

 // Göğüs cebinden hafif açılı ve kıvrık çıkan 3B aile fotoğrafı kartı + cep ağzı dudağı.
 const photoGeo=new T.PlaneGeometry(46,44,6,6)
 const pPos=photoGeo.attributes.position,pUv=photoGeo.attributes.uv
 for(let i=0;i<pPos.count;i++){
  const px=pPos.getX(i),py=pPos.getY(i)
  const nx=px/23,ny=py/22
  const curl=2.8*(ny+.35)**2+1.6*nx*nx*(ny+1)
  pPos.setZ(i,curl)
  pUv.setXY(i,(458+(px+23)*(46/46))/1536,1-(231+(22-py)*(45/44))/1024)
 }
 photoGeo.computeVertexNormals()
 const photoMat=new T.MeshStandardMaterial({map:materials[0].map,roughness:.76,metalness:0,side:T.DoubleSide})
 const photo=piece(chest,photoGeo,photoMat,63,37,82)
 photo.name='AileFotografi'
 photo.rotation.set(.14,.32,-.07)
 const pocketGeo=new T.BoxGeometry(58,8,5)
 const pocketLip=piece(chest,pocketGeo,apronLeather,62,19,84)
 pocketLip.rotation.set(.05,.32,-.03)

 // Dört parmağın boğumları, daralan uçlar ve tırnak yatağı.
 // Sol el parmakları kök eklem pivotlarına bağlanır ki yürüyüş/hamlede canlansın.
 const leftFingers=[]
 function digit(hand,points,r,glove,animated=false){
  let parent=hand,pts=points
  if(animated){
   const pivot=new T.Group()
   const origin=points[0]
   pivot.position.set(...origin)
   hand.add(pivot)
   parent=pivot
   pts=points.map(p=>[p[0]-origin[0],p[1]-origin[1],p[2]-origin[2]])
   leftFingers.push(pivot)
  }
  const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)))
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
  piece(parent,geo,glove?leather:skinMat)
  if(!glove){
   curve.getPointAt(.84,point)
   const tangent=curve.getTangentAt(.84)
   n.crossVectors(tangent,V(0,0,-1)).normalize()
   const plate=piece(parent,new T.SphereGeometry(1,12,8),nail,...point.addScaledVector(n,r*.69).toArray())
   plate.quaternion.setFromUnitVectors(V(0,1,0),tangent)
   plate.scale.set(1,r*.83,r*.57)
  }
 }
 for(const {s,hand} of limbs){
  const glove=s<0
  for(let i=0;i<4;i++){
   const z=19-i*12.6,l=[43,48,43,34][i],spread=(1.4-i)*6
   digit(hand,glove?[[-9,-29,z],[-14,-49,z],[-8,-62,z],[8,-64,z],[19,-55,z],[19,-43,z]]:
    [[6,-28,z],[9,-43,z],[8,-36-l*.54,z+spread*.6],
     [3,-36-l*.82,z+spread],[-6,-34-l,z+spread*1.14]],7.3-i*.36,glove,!glove)
  }
  digit(hand,glove?[[1,-9,10],[15,-21,22],[20,-38,20],[18,-46,9]]:
   [[1,-9,11],[-8,-19,23],[-17,-29,31],[-22,-44,33],[-26,-51,30]],9,glove,!glove)
 }

 const weapon=new T.Group()
 limbs[0].hand.add(weapon)
 weapon.position.set(3,-48,0);weapon.rotation.z=.78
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
 // Bıçağın keskin iç kavisinde ışık yakalayan parlak bilenmiş ağız şeridi.
 const innerEdge=new T.CubicBezierCurve3(V(81,-10,1),V(125,4,1),V(190,-4,1),V(219,-74,1))
 const edgeStrip=piece(hook,new T.TubeGeometry(innerEdge,28,1.55,8,false),edgeSteel,0,0,0)
 edgeStrip.scale.set(1,1,.75)

 // Anahtarlık ve kayışı KeyMount kemiği üzerinden önlük dışında konumlanır.
 const keys=new T.Group()
 keys.name='Anahtarlik'
 keyMount.add(keys);keys.position.set(8,-2,9)
 const strap=new T.CatmullRomCurve3([V(-12,14,-16),V(-4,12,-2),V(3,7,8),V(8,4,8)])
 piece(keyMount,new T.TubeGeometry(strap,12,4,10),leather)
 piece(keys,new T.TorusGeometry(15,2.2,8,24),brass)
 for(let i=-1;i<=1;i++){
  const key=new T.Group()
  keys.add(key);key.rotation.z=i*.42
  piece(key,new T.TorusGeometry(7,2,6,16),brass,0,-20)
  piece(key,new T.BoxGeometry(4,31,4),brass,0,-41)
  piece(key,new T.BoxGeometry(9,8,3),brass,4,-52)
 }

 // Kafatası yüzeyi yardımcısı: saç şeritleri ve tellerinin tam arka kafayı da örtmesi için.
 function skullPoint(y,angle,extra){
  const clampedY=min(158,max(10,y))
  const k=max(1,skull.findIndex(row=>row[0]>=clampedY))
  const [,r,d,,center]=section(skull,(k-1+(clampedY-skull[k-1][0])/(skull[k][0]-skull[k-1][0]))/(skull.length-1))
  return [(r+extra)*sin(angle),118-clampedY,center-28+(d+extra)*cos(angle)]
 }
 // Hacimli ince saç şeritleri (özellikle yan ve tam arka kafatasını kesintisiz kapatır).
 const hairPos=[],hairIdx=[]
 for(let i=0;i<118;i++){
  const side=i%2===0?1:-1
  let az,startY,endY,width
  if(i<24){
   // Referanstaki alın/tepe dağınık ince tutamları.
   az=.18+1.15*((i/24)**1.1)
   startY=11+4*(i%3)
   endY=54+28*sin(i*17)**2
   width=.35
  }else if(i<68){
   // Şakaklar ve yan saçlar.
   const u=(i-24)/44
   az=1.18+u*.92+.08*sin(i*31)
   startY=18+16*(i%4)/3
   endY=86+22*sin(i*47)**2
   width=3.6
  }else{
   // Tam arka kafatası (|angle| 2.05 .. PI merkezine kadar kesintisiz örtü).
   const u=(i-68)/50
   az=2.02+u*(PI-2.02)+.06*sin(i*23)
   startY=14+14*((i*7)%5)/4
   endY=96+18*sin(i*53)**2
   width=4.4
  }
  const base=hairPos.length/3,segs=14
  for(let j=0;j<=segs;j++){
   const t=j/segs,y=startY+(endY-startY)*t
   const sway=.14*sin(4.5*t+i)+(.12*(1-t)*sin(i*19))
   const angle=side*(az+sway)
   const extra=i<24?.24+.85*sin(t*PI)*(1+.25*sin(i*11)):.45+1.8*sin(t*PI)*(1+.32*sin(i*11))
   const p=skullPoint(y,angle,extra)
   const taper=i<24?(1-t)*(1-.35*t):1-.65*t*t
   const w=width*sin(clamp(t*4.5))*taper
   const tx=cos(angle)*w,tz=-sin(angle)*w
   hairPos.push(p[0]-tx,p[1],p[2]-tz,p[0]+tx,p[1],p[2]+tz)
   if(j){
    const k=base+j*2
    hairIdx.push(k-2,k-1,k,k-1,k+1,k)
   }
  }
 }
 const hairCardGeo=new T.BufferGeometry()
 hairCardGeo.setAttribute('position',new T.Float32BufferAttribute(hairPos,3))
 hairCardGeo.setIndex(hairIdx)
 hairCardGeo.computeVertexNormals()
 const hairCardMat=new T.MeshStandardMaterial({color:0x231610,roughness:.88,metalness:0,side:T.DoubleSide})
 const hairCards=new T.Mesh(hairCardGeo,hairCardMat)
 hairCards.name='SacSeritleri'
 head.add(hairCards)

 // İnce saç telleri kafatası yüzeyini önden tam arkaya (PI'ye) kadar izler.
 const strands=[]
 for(let i=0;i<560;i++){
  const side=i%2===0?1:-1
  let az,end
  if(i<170){
   az=.20+1.65*sin(i*52)**2
   end=24+56*smooth((az-.20)/1.25)+6*sin(i*73)
  }else if(i<340){
   az=1.45+.58*sin(i*43)**2
   end=78+26*sin(i*61)**2
  }else{
   az=1.95+(PI-1.95)*((i-340)/220)
   end=90+22*sin(i*37)**2
  }
  let last
  for(let j=0;j<=24;j++){
   const t=j/24,y=10+(end-10)*t
   const angle=i>=170?side*(az+.08*cos(5*t)+.22*(1-t)*sin(i*29)):
    side*az*(.48+.52*t)+(.30+.34*sin(i*43))*(1-t)+.17*sin(6*t)
   const extra=.24+1.55*sin(t*PI)*(1+.45*sin(i))
   const point=skullPoint(y,angle,extra)
   if(last)strands.push(...last,...point)
   last=point
  }
 }
 const hair=new T.BufferGeometry()
 hair.setAttribute('position',new T.Float32BufferAttribute(strands,3))
 head.add(new T.LineSegments(hair,new T.LineBasicMaterial({color:0x1d120c,transparent:true,opacity:.58})))

 const gait=locomotion({hips,spine,chest,neck,head,limbs,flaps,hem,keyMount,keys,leftFingers})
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
