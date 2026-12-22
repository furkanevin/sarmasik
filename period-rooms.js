import * as T from 'three'
import {atlas} from './salon-kit.js'
import {furnish} from './period-furniture.js'

const pi=Math.PI
const twins={1970:['B3','B5'],1990:['B2','B6'],2010:['B1']}

// Aynı negatife her defasında başka bir makas izi düşüyor. B4'te dördüncü kişi eksik.
function print(k,cut){
 const photo=k.texture(720,540)
 k.portrait.then(original=>{
  const c=photo.image.getContext('2d')
  c.drawImage(original,0,0)
  const [x,y,w]=[[97,62,72],[211,87,57],[327,59,62],null,[552,112,57],[648,148,56]][cut]
  c.fillStyle='#c5ad87';c.strokeStyle='#efdeba';c.lineWidth=3
  c.beginPath()
  for(const [a,b] of [[-.96,540],[-1,344],[-1.03,y+100],[-.5,y+67],[-.54,y+29],[-.25,y],[.28,y-1],[.53,y+24],[.48,y+69],[1,y+101],[.96,366],[1,540]]){
   c.lineTo(x+a*w,b)
  }
  c.closePath();c.fill();c.stroke()
  c.strokeStyle='#d5c29e';c.lineWidth=22;c.strokeRect(0,0,720,540)
  photo.needsUpdate=true
 })
 return photo
}

// Televizyon, pencere ve masa lambalarından gelen dolgu ışığı her odanın kendi
// koordinatlarında hesaplanır. Işık duvarın arkasındaki diğer salonlara geçmez.
function palette(k,era,surfaces,maps){
 const vintage=era===1970,nineties=era===1990
 const [paper,flooring,upholstery]=maps.slice((era-1970)/20*3)
 const glow=vintage?
  [[2.8,1.95,-.9,.16,.42,.39],[-2.853,1.64,.741,.8,.34,.1]]:
  nineties?[[-2.8,1.06,.25,.16,.36,.62],[1.88,1.38,2.75,1.2,.49,.2],[2.53,2.1,1.88,.33,.32,.29]]:
  [[2.7,1.28,-1.83,.12,.36,.48],[-2.76,1.5,1.78,.54,.24,.058],[2.37,1.88,1.88,.35,.42,.38]]
 const lights=glow.map(row=>new T.Vector3(...row.slice(0,3)))
 const colors=glow.map(row=>new T.Vector3(...row.slice(3)))
 if(glow.length<3){lights.push(new T.Vector3(0,2,0));colors.push(new T.Vector3())}
 function surface(m,tile){
  if(tile)k.tiles.set(m,tile)
  m.customProgramCacheKey=()=>"period-interior"
  m.onBeforeCompile=sh=>{
   sh.uniforms.bouncePos={value:lights}
   sh.uniforms.bounceColor={value:colors}
   // Antre spotu, kapıdaki yeşil ışığın kaynağı. Yakın salon yüzeylerinde
   // noktasal kaynağın aşırı parlak konisini bastır.
   const direct=T.ShaderChunk.lights_fragment_begin.replace('getSpotLightInfo( spotLight, geometryPosition, directLight );',
    'getSpotLightInfo( spotLight, geometryPosition, directLight ); directLight.color*=.038;')
   const extra='varying vec3 localP,localN;\n'
   sh.vertexShader=extra+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position; localN=normal;')
   sh.fragmentShader=extra+'uniform vec3 bouncePos[3],bounceColor[3];\n'+sh.fragmentShader.replace('#include <lights_fragment_begin>',direct).replace('#include <opaque_fragment>',`
    vec3 d,fill=vec3(0.);
    for(int j=0;j<3;j++){
     d=bouncePos[j]-localP;
     fill+=bounceColor[j]*(.14+.86*max(dot(normalize(d),normalize(localN)),0.))/(.38+dot(d,d));
    }
    float top=smoothstep(2.39,2.57,localP.y);
    outgoingLight/=1.+top*2.8*max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);

    outgoingLight+=fill*diffuseColor.rgb;
    vec2 sides=abs(localP.xz);
    float corner=smoothstep(2.65,3.63,min(sides.x,sides.y));
    float edge=smoothstep(3.15,3.64,max(sides.x,sides.y));
    float seam=1.-smoothstep(.0,.31,min(localP.y,2.65-localP.y));
    outgoingLight*=(1.-.54*corner)*(1.-.55*edge*seam);
    #include <opaque_fragment>`)
  }
  return m
 }
 const mat=(c,r=.76,extra={},tile)=>surface(k.mat(c,r,extra),tile)
 const worn={normalMap:surfaces.wall.normalMap,normalScale:new T.Vector2(.28,.28)}
 const wood=surface(surfaces.oak.clone(),1.16);wood.color.setHex(vintage?0xc89364:0xb5896b)
 const trim=surface(surfaces.trim.clone(),1.38);trim.color.setHex(0x94745c)
 const cloth=(map,c=0xffffff)=>mat(c,.96,{map,bumpMap:map,bumpScale:.004})
 const wall=mat(vintage?0xedd1a3:0xece0b0,.92,{...worn,map:paper},vintage?1.34:1.68)
 if(!vintage)paper.wrapS=paper.wrapT=T.MirroredRepeatWrapping
 const floor=nineties?surface(surfaces.floor.clone(),3.2):mat(vintage?0xb9885b:0xb5ac86,vintage?.95:.48,
  {map:flooring,bumpMap:flooring,bumpScale:.006,...(!vintage?{roughnessMap:flooring}:{})},vintage?.92:2.4)
 flooring.wrapS=flooring.wrapT=T.MirroredRepeatWrapping
 const fabric=era===2010?surface(surfaces.leather.clone()):cloth(upholstery)
 if(era===2010){
  fabric.color.setHex(0xd0c7ac)
  fabric.envMap=k.patina.envMap;fabric.envMapIntensity=.45
 }
 const paint=mat(nineties?0x879283:0xa59877,.8,{...worn,map:surfaces.ceil.map},1.8)
 const ceiling=mat(0xd6cdb7,.9,{...worn,map:vintage?surfaces.ceil.map:maps[8]},vintage?3.7:2.4)
 const enamel=(color,metalness=0,roughness=.46)=>mat(color,roughness,{...k.patina,envMapIntensity:.38,normalScale:new T.Vector2(.09,.09),metalness})
 const dark=enamel(0x191714),steel=enamel(0x99948a,.65),brass=enamel(0xc99444,.66)
 const ivory=enamel(0xd4c1a2),accent=enamel(vintage?0xb4310d:nineties?0x31515a:0x485657)
 const lit=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)})
 const art=(map,strength=.13)=>mat(0xdcd4c5,.78,{...worn,map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:strength})
 return {...k,mat,era,vintage,nineties,wall,wood,trim,cloth,floor,rug:cloth(flooring),fabric,paint,ceiling,
  enamel,dark,steel,brass,ivory,accent,lit,art,glow:colors[0]}
}

function shell(k,columns){
 const {box,place,wall,wood,paint,ceiling,floor,trim,steel,brass,dark,contact,vintage,nineties}=k
 const H=2.65,base=vintage?wood:nineties?paint:wall,rail=vintage?brass:nineties?wood:steel
 box(floor,0,-.065,0,7.2,.13,7.2)
 box(ceiling,0,H+.045,0,7.2,.09,7.2)
 function panel(x,w){
  if(!vintage&&!nineties)box(wall,x,H/2,-.05,w,H,.1)
  else{
   box(wall,x,1.825,-.05,w,1.65,.1)
   box(base,x,.50,-.05,w,1,.1)
   box(trim,x,.99,.025,w,.063,.055)
   box(rail,x,1.028,.031,w,.014,.068)
   if(vintage){
    const n=Math.round(w/.14)
    for(let j=1;j<n;j++)box(trim,x-w/2+j*w/n,.5,.004,.01,.97,.012)
   }else box(k.border,x,1.093,.005,w,.112,.009)
  }
  box(trim,x,.06,.017,w,.12,.046)
  box(rail,x,.127,.021,w,.016,.052)
 }
 // Açıklıkların sırası yerel kuzey, doğu, güney ve batı.
 function side(j){
  if(vintage&&j%2===1){
   box(trim,0,.081,.02,7.2,.162,.138)
   box(wood,0,.966,.018,7.2,.054,.123)
   for(let i=-3;i<=3;i++)box(wood,i*1.2,1.32,.003,.053,2.64,.107)
   return
  }
  const gap=nineties?(j<2?.6:0):vintage?.6:[1,.6,1.1,.6][j]
  if(!gap)panel(0,7.2)
  else{
   const h=j===2&&gap>1?2.65:gap===1?2.25:2.2
   for(const s of [-1,1]){
    panel(s*(3.6+gap)/2,3.6-gap)
    box(trim,s*(gap+.061),h/2,.021,.106,h,.102)
    box(rail,s*(gap+.098),(h+.1)/2,.072,.017,h+.1,.02)
   }
   if(h<H){
    box(wall,0,(H+h)/2,-.05,gap*2,H-h,.1)
    box(trim,0,h+.062,.01,gap*2+.24,.124,.105)
    box(rail,0,h+.0915,.0725,gap*2+.213,.017,.02)
   }
  }
  box(trim,0,2.6,.033,7.2,.092,.081)
  box(rail,0,2.544,.042,7.2,.02,.104)
 }
 for(let i=0;i<4;i++)place(0,0,-i*pi/2,()=>place(0,-3.6,0,()=>side(i)))
 for(const [x,z] of columns){
  box(wall,x,H/2,z,.6,H,.6)
  if(vintage||nineties){
   box(base,x,.5,z,.614,1,.614)
   if(vintage)for(let j=-2;j<=2;j++)for(const s of [-1,1]){
    box(trim,x+j*.11,.5,z+s*.304,.012,1,.013)
    box(trim,x+s*.304,.5,z+j*.11,.013,1,.012)
   }
   for(const [m,y,h,w] of [[wood,.987,.075,.651],[rail,1.03,.016,.662]])box(m,x,y,z,w,h,w)
   if(nineties)box(k.border,x,1.094,z,.616,.11,.616)
  }
  for(const [m,y,h,w] of [[trim,.06,.12,.68],[rail,.127,.014,.686],[trim,2.594,.11,.671],[rail,2.523,.034,.703]])box(m,x,y,z,w,h,w)
  contact(x,z,1.47,1.47)
 }
}

function ceilingLights(k,shift){
 const {box,ball,lathe,torus,steel,brass,ivory,lit,vintage,dark}=k
 if(vintage){
  lathe(brass,0,2.642,0,[[.012,-.068],[.071,-.046],[.097,-.009],[.093,0]])
  box(dark,0,2.416,0,.009,.38,.009)
  lathe(brass,0,2.26,0,[[.082,-.036],[.09,-.018],[.05,.012],[.021,.035],[.015,.071]])
  const g=new T.SphereGeometry(.19,48,32),p=g.attributes.position,colors=[]
  for(let i=0;i<p.count;i++){
   const y=p.getY(i)/.19,a=Math.atan2(p.getX(i),p.getZ(i))
   const b=(1-.58*y*y)*(.95+.05*Math.sin(a*30))
   colors.push(1.7*b,.99*b,.435*b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  k.add(g,new T.MeshBasicMaterial({vertexColors:true}),0,2.06,0)
  torus(brass,0,2.06,0,.192,.004)
  ball(brass,0,1.868,0,.018,.012,.018)
  return
 }
 for(let j=-6;j<6;j++){
  const a=j*.60+shift
  box(steel,a,2.64,0,.021,.026,7.2)
  box(steel,0,2.642,a,7.2,.024,.021)
 }
 const tube=lit(...(k.nineties?[1.21,1.07,.82]:[.76,.96,.92]))
 const old=lit(.2,.205,.164)
 for(const [i,z] of [-2.4,0,2.4].entries()){
  const x=-.30+shift
  box(steel,x,2.608,z,.586,.048,1.19)
  box(dark,x,2.576,z,.536,.025,1.144)
  for(let n=-1;n<=1;n++){
   const u=x+n*.162
   box(ivory,u,2.562,z,.142,.012,1.102)
   k.add(new T.CylinderGeometry(.022,.022,1.051,14),i===2&&n!==1?old:tube,u,2.534,z,pi/2)
   for(const s of [-1,1])box(steel,u,2.54,z+s*.534,.081,.063,.039)
  }
  // Petek, armatürün içine oturan çerçeveye bağlı. Kanatlar açıkta bitmez.
  for(const s of [-1,1]){
   box(steel,x+s*.281,2.545,z,.012,.082,1.176)
   box(steel,x,2.545,z+s*.582,.574,.082,.012)
   box(steel,x+s*.081,2.514,z,.006,.02,1.154)
  }
  for(let n=-4;n<=4;n++)box(steel,x,2.512,z+n*.121,.55,.02,.006)
 }
}

// Çerçeve çıtaları köşede 45 derece birleşir. Kesit, dış kenardan içeri
// [kenardan uzaklık, duvardan yükseklik] çiftleriyle verilir.
function moulding(k,x,y,w,h,m,section){
 const pos=[],uv=[]
 const corner=([e,d],i)=>[(i===1||i===2?1:-1)*(w/2-e),(i<2?1:-1)*(h/2-e),d]
 let across=0
 for(let n=1;n<section.length;n++){
  const p=section[n-1],q=section[n],step=Math.hypot(q[0]-p[0],q[1]-p[1])
  for(let i=0;i<4;i++){
   const j=(i+1)%4,along=i%2?1:0
   const at=(s,c,v)=>{const a=corner(s,c);pos.push(...a);uv.push((across+v)*1.9+i*.21,a[along]*.86+i*.37)}
   at(p,i,0);at(q,i,step);at(q,j,step);at(p,i,0);at(q,j,step);at(p,j,0)
  }
  across+=step
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals();k.add(g,m,x,y,0)
}
function frame(k,x,y,w,h,map,mat){
 const {add,brass,ivory}=k
 moulding(k,x,y,w,h,mat,[[0,0],[0,.035],[.003,.041],[.01,.045],[.016,.045],[.019,.041],[.025,.04],[.032,.037],[.036,.031],[.037,.024]])
 moulding(k,x,y,w,h,brass,[[.036,.02],[.036,.034],[.0375,.037],[.0405,.038],[.0435,.036],[.0445,.03],[.0445,.02]])
 moulding(k,x,y,w,h,ivory,[[.044,.029],[.051,.027],[.053,.02]])
 add(new T.PlaneGeometry(w-.1,h-.1),map,x,y,.0215)
}

export function periods({scene,surfaces,salon,obstacles,rooms,local,posts}){
 const kit=salon.kit
 const maps=atlas('donem-dokular.jpg',416,416,null,3)
 const [seventy,ninety,ten,ferry]=atlas('donem-tablolar.jpg',720,540)
 const [album,back,snow,archive]=atlas('donem-baskilar.jpg',624,624)
 const floors={1950:surfaces.floor}
 for(const [index,year] of [1970,1990,2010].entries()){
  const k=palette(kit,year,surfaces,maps)
  const keys=twins[year]
  const {vintage,nineties,steel,wood,art,ivory,paint,box,place,add,torus,origin}=k
  floors[year]=k.floor
  k.border=k.mat(0xeee2bd,.85,{map:k.flowerMap},.28)
  k.frame=(...args)=>frame(k,...args)
  const photos=keys.map(id=>art(print(k,rooms[id].cut),.18))
  const casing=vintage?wood:nineties?steel:ivory
  const start=obstacles.length,bookStart=k.shelves.length
  // Tek yerel model, ikizinde paylaşılan tamponlar. Çarpışmalar ve kitaplar da döner.
  place(-origin.x,-origin.z,0,()=>{
   shell(k,posts[year])
   place(0,-3.6,0,()=>{
    frame(k,-2.65,1.45,.962,.751,art([seventy,ninety,ten][index],.26),casing)
    frame(k,2.2,1.55,.81,.629,photos[0],casing)
    if(vintage)for(let i=0;i<12;i++){
     const a=i*pi/6
     box(k.brass,-1.45+.238*Math.sin(a),2+.238*Math.cos(a),.031,.016,.106,.019,-a)
     k.ball(wood,-1.45+.289*Math.sin(a),2+.289*Math.cos(a),.031,.016)
    }
    torus(vintage?k.accent:casing,-1.45,2,.061,.193,.015,0)
    torus(vintage?k.brass:steel,-1.45,2,.078,.176,.003,0)
    k.ball(vintage?k.brass:steel,-1.45,2,.075,.009,.009,.005)
    k.vine(3.37,2.57,.138,-.46,-1.95,.026,.015)
    k.vine(-3.39,2.58,.123,.97,-.33,.04,.012)
   })
   if(vintage)ceilingLights(k,0)
   furnish(k,{album,back,snow,archive,ferry})
  })
  kit.reseed({1970:1474591889,1990:1318484853,2010:2618972490}[year])
  salon.devices??={}
  const batch=k.finish(),blocks=obstacles.splice(start),books=k.shelves.splice(bookStart)
  keys.forEach((id,i)=>{
   const devices=salon.devices[id]={archive,night:k.night,phone:k.phone,screen:k.screen,overlay:k.overlay,glow:k.glow}
   const r=rooms[id],L=local(r),[ox,oz]=L.at(0,0)
   const pose=new T.Matrix4().makeRotationY(r.rot).setPosition(ox,0,oz)
   for(const [x0,x1,z0,z1] of blocks){
    const [a,b]=L.at(x0,z0),[c,d]=L.at(x1,z1)
    obstacles.push([Math.min(a,c),Math.max(a,c),Math.min(b,d),Math.max(b,d)])
   }
   for(const book of books)k.shelves.push({matrix:pose.clone().multiply(book.matrix),width:book.width})
   let lights=[]
   if(!vintage){
    place(-origin.x,-origin.z,0,()=>ceilingLights(k,r.shift?.30:0))
    lights=k.finish()
   }
   for(const src of [...batch,...lights]){
    const obj=i&&batch.includes(src)?src.clone():src
    if(obj!==src)scene.add(obj)
    if(src.material===photos[0])obj.material=photos[i]
    if(src.material===k.tv){
     if(i)obj.material=src.material.clone()
     devices.tv=obj.material
    }
    if(lights.includes(src))obj.castShadow=false
    obj.position.set(ox,0,oz);obj.rotation.y=r.rot
    obj.name=id+' / '+obj.material.type
   }
   const [x,z]=L.at(0,id==='B1'?-.89:0)
   const bulb=new T.PointLight(vintage?0xffb973:nineties?0xffe1b9:0xcce7db,vintage?4.45:5.6,id==='B1'?4.3:5.05,2)
   bulb.position.set(x,vintage?2.045:2.32,z);scene.add(bulb)
  })
 }
 return floors
}
