import * as T from 'three'

const pi=Math.PI
export function greenhouse(k,roots){
 const {start,flush,place,box,add,tube,round,cyl,torus,ball,block,lathe,contact,pipe,feet,shade,poster,jar,vine,point,rnd,
  iron,nickel,gold,ivory,dark,wood,trim,enamel,copper,warm}=k
 const earth=k.surface(7,0xb4a980,.96,.81),clay=k.steel(0xaa5231,.87,0)
 const sky=k.mat(0x375557,.8,{map:k.night,emissiveMap:k.night,emissive:0x7fa7ac,emissiveIntensity:1.17,side:T.DoubleSide})
 const leafInk=k.texture(128,256,c=>{
  const g=c.createLinearGradient(0,0,128,0)
  for(const [p,col] of [[0,'#688035'],[.46,'#334921'],[.5,'#b7af61'],[.53,'#53672b'],[1,'#87944a']])g.addColorStop(p,col)
  c.fillStyle=g;c.fillRect(0,0,128,256)
  c.strokeStyle='#c7d3807c';c.lineWidth=1.5
  for(let i=0;i<22;i++){
   c.beginPath();c.moveTo(0,i*13-39);c.lineTo(64,i*13);c.lineTo(128,i*13-39);c.stroke()
  }
 })
 const leaves=[0xd5ee94,0x9cb575,0x7aab77].map(color=>k.mat(color,.74,{map:leafInk,side:T.DoubleSide}))
 function rosette(x,y,z,h,count=19){
  for(let n=0;n<count;n++){
   const a=n*2.4,reach=h*(.24+.59*rnd()),rise=h*(.47+.72*rnd())
   const g=new T.PlaneGeometry(1,1,4,13),p=g.attributes.position
   for(let i=0;i<p.count;i++){
    const t=p.getY(i)+.5,u=p.getX(i)
    const w=h*.163*Math.sin(t*pi)**.64
    p.setXYZ(i,u*w*1.81,rise*Math.sin(t*(1.39+reach/h))-.067*h*Math.abs(u)+.013*Math.sin(16*t),reach*t**1.63+h*.073*(1-Math.abs(u*2))*Math.sin(pi*t))
   }
   g.computeVertexNormals()
   add(g,leaves[n%3],x,y,z,0,a)
  }
 }
 function pot(x,y,z,r,h,green=true){
  contact(x,z,r*3.44,r*3.44,y+.003)
  lathe(clay,x,y,z,[[r*.66,0],[r*.71,.06*h],[r*.93,h*.76],[r,h*.77],[r,h*.97],[r*.96,h],[r*.855,h],[r*.84,h*.76]])
  cyl(earth,x,y+h*.912,z,r*.852,.019)
  torus(trim,x,y+h*.783,z,r,.006)
  if(green)rosette(x,y+h*.91,z,3.18*r,13)
 }
 start(()=>{
  // Çatıdaki gökyüzü ve buzlu cam, dökme demir kafesin gerisinde.
  add(new T.PlaneGeometry(7.33,7.33),sky,0,4.256,-16.26,pi/2)
  for(let j=-3;j<=3;j++){
   const a=j*1.2
   box(iron,a,4.135,-16.26,.062,.147,7.27)
   box(iron,0,4.079,-16.26+a,7.24,.079,.062)
   if(j%2===0){
    box(copper,0,3.321,-16.26+a,7.211,.091,.078)
    for(const s of [-1,1]){
     tube(iron,[[3.57*s,2.37,-16.26+a],[3.377*s,3.053,-16.26+a],[2.71*s,3.56,-16.26+a],[0,4.102,-16.26+a]],.051,24)
     for(let i=1;i<6;i++)cyl(copper,s*i*.514,3.691-i*.046,-16.26+a,.013,.763-i*.097)
    }
   }
  }
  for(let i=-2;i<=2;i++){
   const u=i*1.2
   box(copper,u,3.302,-19.818,.049,1.51,.064)
   box(copper,-3.558,3.302,-16.26+u,.064,1.51,.049)
   if(i!==0)vine(u,4.095,-19.691,.392,-1.2-rnd()*.9,.143,.019)
  }
  for(const side of [-1,1]){
   for(const z of [-18.66,-13.86])cyl(iron,3.525*side,1.788,z,.063,3.576)
   place(0,-12.66,pi,()=>{vine(side*1.15,3.249,.178,side*1.8,-2.447,.135,.023)})
  }
  for(let i=0;i<13;i++){
   const x=rnd()*5.94-2.97,z=-19.34+6.1*rnd()
   vine(x,4.11,z,.543-rnd(),-1.02*rnd()-.42,rnd()*.39,.017)
  }
  place(3.6,-18.42,-pi/2,()=>poster(0,.02,1.857,.981,1.28))
  place(0,-12.66,pi,()=>poster(3,-2.57,1.786,1.06,.89))
  for(const [x,z] of roots){
   contact(x,z,2.953,2.849)
   for(let i=0;i<9;i++){
    const a=i*2.399,r=.656+rnd()*.261
    ball(earth,x+r*Math.cos(a),.003,z+r*Math.sin(a),.255,.026,.194)
    if(i%2)rosette(x+r*Math.cos(a),.026,z+r*Math.sin(a),.186+.154*rnd(),9)
   }
  }
  for(const [x,z,r] of [[-3.01,-19.33,.236],[-3.11,-18.652,.267],[3.09,-13.36,.231],[2.52,-13.21,.166],[-2.98,-13.279,.188]]){
   pot(x,0,z,r,r*1.48);block(x,z,r*1.87,r*1.87)
  }
  for(let j=0;j<9;j++){
   const x=-3.29+6.58*rnd(),z=-19.44+6.46*rnd()
   vine(x,.008,z,.56,.001,.348,.008,0,true)
  }
  for(const z of [-19.57,-12.952])pipe(copper,-.02,3.128,z,7.02,.046,'x')
  place(1,-16.3,0,()=>{
   block(0,0,2.8,1)
   feet(0,0,2.8,1,.86,iron)
   for(let j=-3;j<=3;j++)box(wood,0,.864,j*.142,2.8,.072,.139)
   for(const s of [-1,1]){
    box(enamel,0,.762,s*.417,2.702,.122,.063)
    box(iron,0,.233,s*.412,2.666,.078,.054)
    for(let j=-4;j<=4;j++)ball(gold,j*.304,.762,s*.448,.011)
   }
   for(let i=0;i<7;i++)box(trim,0,.211,.111*i-.333,2.646,.036,.106)
   for(let i=0;i<5;i++)pot(-.85+i*.394,.233,0,.174,.278,false)
   pot(.621,.901,-.23,.132,.155)
   pot(.672,.901,.176,.092,.118)
   for(let i=0;i<3;i++)jar(-1.165+.135*i,.901,-.28,1.06+.25*i,i?trim:copper)
   // Boş saksıların yanında fideler, toprak ve el küreği.
   box(trim,-.651,.959,.101,.859,.114,.505)
   box(earth,-.651,1.022,.101,.818,.025,.464)
   for(let j=0;j<6;j++)rosette(-.962+j%3*.306,1.036,.024+.181*Math.floor(j/3),.102+rnd()*.123,7)
   place(.118,.088,-.518,()=>{
    round(wood,0,.932,-.128,.056,.053,.212,.018)
    cyl(nickel,0,.927,0,.013,.114,pi/2)
    ball(iron,0,.925,.142,.075,.022,.122)
    tube(nickel,[[0,.948,.004],[0,.954,.085],[0,.946,.182]],.005)
   })
   shade(-.88,2.393,-.264,.264,copper,4.2)
   shade(.814,2.393,-.264,.264,copper)
  })
  point(0x86c4d9,8.44,-1.597,2.756,-15.949,4.98)
  point(0xffd496,3.96,1.416,1.774,-17.317,3.32)
 })
 flush('Sera')
}

// Kesimden sonra gövdeyle beraber kaybolan ayrıntılar yerel koordinatlarda tutulur.
export function trunkShape(seed){
 const g=new T.CylinderGeometry(.32,.606,4.2,56,34),p=g.attributes.position
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),z=p.getZ(j),h=p.getY(j)+2.1,a=Math.atan2(z,x)
  const r=1+.067*Math.cos(a*7+h*1.63)+.049*Math.sin(a*13-h*2.56)+.13*Math.exp(-h*2)*Math.sin(a*5+seed)
  const lean=Math.max(h-1.17,0)
  p.setXYZ(j,x*r+.162*lean*Math.sin(seed*2+h*1.6),h-2.1,z*r+.122*lean*Math.sin(seed+h*1.84))
 }
 g.computeVertexNormals()
 return g
}
export function rootDetail(k,parent,i,bark,angle){
 const {start,place,flush,tube,box,ball,torus,add,cyl,iron,trim,copper,nickel,gold,vine}=k
 const detail=new T.Group()
 parent.add(detail)
 start(()=>{
  for(let j=0;j<7;j++){
   const t=j*.898+i
   place(0,0,t,()=>{
    const pts=[[.36,1.277,.102],[.491,.754,.129],[.578,.341,-.042],[.691,.135,.017],[.92,.026,.094],[1.143,-.048,.104]]
    const path=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)))
    const geo=new T.TubeGeometry(path,26,.119,11),p=geo.attributes.position
    for(let n=0;n<p.count;n++){
     const u=Math.floor(n/12)/26,center=path.getPointAt(u)
     const v=new T.Vector3().fromBufferAttribute(p,n).lerp(center,.81*u**2.68)
     p.setXYZ(n,...v.toArray())
    }
    geo.computeVertexNormals();add(geo,bark)
    tube(bark,[[.46,.624,.074],[.581,.351,.035],[.665,.201,-.106],[.85,.091,-.266],[1.111,-.018,-.291]],.034,19)
    if(j%2===0)vine(.446,2.592,0,.074,-1.48,.148,.013)
   })
  }
  place(0,0,-angle,()=>{
   if(i===1)place(0,0,.71,()=>{
    // Bankın patinalı döküm kolu, demir kıvrım ve gövdeye gömülmüş çıtalar.
    for(const z of [-.083,.036,.155,.274]){
     box(trim,.793,.422,z,.623,.043,.107,.031,0,.024)
     ball(gold,.796,.444,z,.009,.004,.009)
    }
    const curve=Array.from({length:37},(_,j)=>{
     const t=j/36,a=2.18-t*7.72,r=.149-.122*t
     return [.812+Math.cos(a)*r,.647+Math.sin(a)*r,0]
    })
    tube(iron,[[.312,.68,0],[.528,.734,0],...curve],.022,53)
    tube(iron,[[.877,.591,0],[.824,.391,0],[.849,.193,0],[.925,.047,0]],.028)
    tube(iron,[[.837,.514,0],[.734,.458,0],[.676,.224,0],[.528,.142,0]],.012)
    tube(iron,[[.517,.633,0],[.728,.665,0],[.731,.511,0],[.604,.563,0]],.014)
    ball(copper,.904,.061,0,.069,.033,.059)
    for(let j=0;j<4;j++){
     const theta=j*1.64
     add(new T.CylinderGeometry(.634,.58,.182,18,1,true,theta,.47),k.steel(0xab5227,.79,0),0,.098,0,.063)
    }
    torus(gold,0,.166,0,.667,.021)
   })
   if(i===0){
    const hoop=Array.from({length:30},(_,j)=>[.556+.13*Math.sin(j*pi/29),1.054+.286*Math.sin(j*pi/29),.21*Math.cos(j*pi/29)])
    tube(nickel,hoop,.013,38)
    tube(trim,hoop.slice(10,20),.026,16)
    add(new T.CylinderGeometry(.208,.176,.159,48,1,true),copper,.421,1.01,0)
    torus(nickel,.421,1.089,0,.21,.009)
    for(const s of [-1,1])ball(iron,.556,1.058,s*.198,.021)
   }
   if(i===2)place(0,0,-.66,()=>{
    const tilt=-1.04
    add(new T.CylinderGeometry(.038,.074,.494,32),copper,.617,.931,0,0,0,tilt)
    for(const r of [.082,.089])add(new T.TorusGeometry(r,.006,8,36),gold,.862,1.073,0,pi/2,0,tilt)
    cyl(nickel,.849,1.065,0,.083,.053,0,tilt,.049)
    for(let n=0;n<18;n++){
     const t=2.4*n,r=.015*Math.sqrt(n)
     ball(iron,.874+.506*r*Math.cos(t),1.08-.862*r*Math.cos(t),r*Math.sin(t),.005)
    }
   })
  })
 })
 flush('Kök',detail)
 return detail
}
