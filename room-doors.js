import * as T from 'three'

// Üç eşiğin kapısı. Yerel eksen: menteşe başlangıçta, kanat +x yönünde, açıldığı yüz +z.
// Kanat açılınca o odanın boş duvarına yaslanır; geçidi ve eşyayı kapatmaz.
//  A–D  boyalı ahşap, telli camlı yuvarlak göz, emaye tekmelik; revire açılır
//  F–C  kuşaklı sac kapı; atölyeye açılır
//  F–E  demir doğramalı, kirli camlı sera kapısı; pompa odasına açılır
const pi=Math.PI,Z=[0,0,1],Y=[0,1,0],back=[0,0,-1],W=1.156,H=2.165
export function roomDoors(scene,k){
 const {fit,start,flush,texture}=k,{S,lathe,bolt,screw,rivet,block,plate,ring}=fit
 const PLACE={
  // hinge: menteşe ekseni, yaw: kapalıyken dönüş, turn: açılma yönü ve açısı, flip: yüzler yer değiştirir
  'A-D':{hinge:[4.108,.921],yaw:-pi/2,turn:2.86,flip:true,blocker:[4.06,4.46,-.26,.93],build:ward,hole:[1.33,1.76,1.28,1.72]},
  'F-C':{hinge:[6.821,-12.405],yaw:0,turn:-2.84,blocker:[5.66,6.83,-12.46,-12.04],build:steel},
  'F-E':{hinge:[3.855,-15.681],yaw:pi/2,turn:-2.84,blocker:[3.8,4.24,-15.69,-14.5],build:glazed}
 }
 // Telli cam: buzlu, içinde kare tel örgü. Arkadakinin yalnız karaltısı geçer.
 const wired=new T.MeshStandardMaterial({roughness:.32,metalness:0,transparent:true,depthWrite:false,side:T.DoubleSide,envMap:k.patina.envMap,envMapIntensity:.5,map:texture(512,512,(c,w,h)=>{
  c.clearRect(0,0,w,h);c.fillStyle='rgba(150,172,160,.62)';c.fillRect(0,0,w,h)
  let n=5;const r=()=>(n=Math.imul(n,48271)>>>0)/4294967296
  for(let i=0;i<90;i++){const x=r()*w,y=r()*h,q=20+r()*80,g=c.createRadialGradient(x,y,0,x,y,q);g.addColorStop(0,i%2?'rgba(70,74,58,.3)':'rgba(190,206,192,.2)');g.addColorStop(1,'rgba(90,90,70,0)');c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)}
  c.strokeStyle='rgba(26,28,24,.85)';c.lineWidth=2.4
  for(let i=-16;i<34;i++){c.beginPath();c.moveTo(i*32,0);c.lineTo(i*32+512,512);c.moveTo(i*32,0);c.lineTo(i*32-512,512);c.stroke()}
 })})
 const grimy=new T.MeshStandardMaterial({roughness:.22,transparent:true,depthWrite:false,side:T.DoubleSide,envMap:k.patina.envMap,envMapIntensity:.45,emissive:0x2c4a34,emissiveIntensity:.16,map:texture(512,768,(c,w,h)=>{
  c.clearRect(0,0,w,h);c.fillStyle='rgba(112,134,104,.5)';c.fillRect(0,0,w,h)
  let n=19;const r=()=>(n=Math.imul(n,48271)>>>0)/4294967296
  for(let i=0;i<220;i++){const x=r()*w,y=r()*h,q=8+r()*70,g=c.createRadialGradient(x,y,0,x,y,q);g.addColorStop(0,i%3?'rgba(92,104,62,.24)':'rgba(34,40,24,.3)');g.addColorStop(1,'rgba(60,70,40,0)');c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)}
  for(let i=0;i<120;i++){c.fillStyle=`rgba(${i%2?'150,160,128':'38,44,28'},${.08+r()*.2})`;c.fillRect(r()*w,r()*h,1+r()*3,60+r()*260)}
  // Alt kenarda yosun
  const g=c.createLinearGradient(0,h*.6,0,h);g.addColorStop(0,'rgba(44,58,24,0)');g.addColorStop(1,'rgba(40,52,22,.75)');c.fillStyle=g;c.fillRect(0,0,w,h)
 })})
 for(const m of [wired,grimy])k.noShadow.add(m)
 const out={}
 for(const [id,p] of Object.entries(PLACE)){
  const leaf=new T.Group(),handle=new T.Group();leaf.name=id+' kapısı';handle.name=id+' kolu'
  leaf.position.set(p.hinge[0],0,p.hinge[1]);leaf.rotation.y=p.yaw;scene.add(leaf);leaf.add(handle)
  p.build(leaf,handle)
  // Sera kapısının camı arkasını gösterir; ötekiler kapalıyken görüş biter (visibility.js).
  if(id!=='F-E')leaf.userData.portal={id,closed:()=>Math.abs(leaf.rotation.y-p.yaw)<.0075,hole:p.hole}
  if(p.flip)leaf.traverse(o=>{
   if(!o.isMesh||o.userData.keep)return
   o.geometry.scale(1,1,-1);const a=o.geometry.index.array
   for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t}
  })
  out[id]={id,leaf,handle,swing:p.turn,blocker:p.blocker,t:0,
   open(e){this.t=e;leaf.rotation.y=p.yaw+p.turn*e;return this},
   // Kol: 1 dibe basılı. Hafif dayanma payı kanada da geçer.
   press(e){handle.rotation.z=.62*e;return this},
   // Kilitli ya da öbür taraftan zorlanan kanat (-1..1, birkaç mm)
   strain(v){leaf.rotation.y=p.yaw+p.turn*this.t+Math.sign(p.turn)*.0045*v;return this}
  }
 }
 return out

 function knuckles(m,ys,z=.004){
  for(const y of ys)for(let i=0;i<5;i++)lathe(i%2?S.steel:m,[0,y-.05+i*.0202,z],Y,[[0,0],[.0072,0],[.008,.001],[.008,.0182],[.0072,.0192],[0,.0192]],14)
 }

 function ward(leaf,handle){
  const w=k.ward,{slab,turn,rod:pipe,bend,disk,screw:vis,settle,brass,steel:nickel,rustRun}=w
  // Kat kat yağlı boya: el değen yerde altındaki koyu ahşap çıkmış.
  const joinery=fit.skin(0x737b6c,{rust:.3,under:0x33241a,rough:.46,metal:.02,env:.3,size:1.05,photo:.12,vertexColors:true})
  const white=fit.skin(0x868a7e,{rust:.4,under:0x4a2814,rough:.34,metal:.1,env:.45,size:.5,vertexColors:true})
  const t=.044,zc=-t/2,hx=W-.062,hy=1.03,stile=.125
  start(()=>{
   const x0=.003,cx=x0+W/2-.0015,face=(x,y,a,b,d=t,m=joinery)=>slab(m,x,y,zc,a,b,d,.0035)
   for(const x of [x0+stile/2,x0+W-.003-stile/2])face(x,.008+H/2,stile,H)
   const inner=W-.003-2*stile
   for(const [a,b] of [[.008,.25],[.93,1.09],[H-.12,H+.008]])face(cx,(a+b)/2,inner+.004,b-a)
   // Üst göbek: yuvarlak gözü olan tek levha
   const y0=1.09,y1=H-.12,r=.172,cy=1.545,s=new T.Shape();s.moveTo(-inner/2-.004,y0-cy-.004);s.lineTo(inner/2+.004,y0-cy-.004);s.lineTo(inner/2+.004,y1-cy+.004);s.lineTo(-inner/2-.004,y1-cy+.004);s.closePath()
   s.holes.push(new T.Path().absarc(0,0,r-.004,0,2*pi,true))
   const g=new T.ExtrudeGeometry(s,{depth:.026,bevelEnabled:false,curveSegments:44}),uv=g.attributes.uv,q=g.attributes.position
   for(let i=0;i<uv.count;i++)uv.setXY(i,q.getX(i)/.7,q.getY(i)/.7)
   g.translate(0,0,-.013);w.put(g,joinery,cx,cy,zc)
   // Alt iki göbek ve orta kayıt
   face(cx,.59,.1,.68)
   for(const e of [-1,1]){
    const px=cx+e*(inner+.1)/4,pw=(inner-.1)/2
    slab(joinery,px,.59,zc,pw+.004,.684,.018,.001)
    for(const f of [-1,1])for(const [o,d,b] of [[.007,.0155,.014],[.018,.0115,.01]]){
     for(const u of [-1,1]){slab(joinery,px+u*(pw/2-o),.59,zc+f*d,b,.68-2*o+b,b,.003);slab(joinery,px,.59+u*(.34-o),zc+f*d,pw-2*o+b,b,b,.003)}
     slab(joinery,px,.59,zc+f*.0105,pw-.1,.58,.006,.0028)
    }
   }
   for(const f of [-1,1]){
    const zf=f>0?0:-t
    // Göz bileziği: tornalı çelik halka, sekiz vida
    turn(nickel,cx,cy,zc+f*.013,[[r-.014,0],[r-.014,.006],[r-.006,.012],[r+.018,.012],[r+.026,.007],[r+.027,0]],f*pi/2,0,56)
    for(let i=0;i<8;i++){const a=i*pi/4+.2;vis(nickel,cx+(r+.008)*Math.cos(a),cy+(r+.008)*Math.sin(a),zc+f*.0245,.0052,f>0?'z':'-z')}
    // Emaye tekmelik ve itme levhası
    slab(white,cx,.14,zf+f*.0018,W-.05,.235,.0035,.0015)
    for(const e of [-1,0,1])for(const u of [-1,1])vis(nickel,cx+e*(W/2-.045),.14+u*.1,zf+f*.0035,.0048,f>0?'z':'-z')
    slab(nickel,hx,hy-.035,zf+f*.0025,.052,.235,.005,.002)
    for(const u of [-1,1])vis(nickel,hx,hy-.035+u*.104,zf+f*.005,.0045,f>0?'z':'-z')
    disk(w.rubber,hx,hy-.098,zf+f*.0052,.0065,.0006,pi/2);slab(w.rubber,hx,hy-.111,zf+f*.0052,.0045,.018,.0006,.0002)
    rustRun(cx+.1,1.19,zf+(f>0?.0008:-.0008),.34,.42)
   }
   // Kilit ağzı ve dili
   slab(nickel,W-.0015,hy-.03,zc,.0025,.17,.022,.0005);slab(brass,W+.003,hy,zc,.011,.02,.012,.002)
   for(const y of [.24,1.08,1.92]){for(const e of [-1,1])slab(nickel,.0025+e*.0,y,zc,.0022,.1,t-.004,.0005);for(let i=0;i<5;i++)turn(nickel,0,y-.05+i*.0202,.003,[[0,0],[.0072,0],[.008,.001],[.008,.0182],[.0072,.0192],[0,.0192]],0,0,14)}
   settle({cell:.012,reach:.1,low:.34,floor:-1})
   k.add(new T.CircleGeometry(r-.008,48),wired,cx,cy,zc)
  })
  flush('Revir kapısı',leaf)
  handle.position.set(hx,hy,zc)
  start(()=>{
   for(const f of [-1,1]){
    turn(nickel,0,0,f*(t/2+.004),[[.0195,0],[.0195,.003],[.014,.007],[.0105,.012],[.0105,.04],[0,.041]],f*pi/2,0,26)
    pipe(nickel,bend([[0,0,f*(t/2+.03)],[0,0,f*(t/2+.047)],[-.05,.001,f*(t/2+.05)],[-.112,-.004,f*(t/2+.045)],[-.118,-.004,f*(t/2+.028)]],.02,6),q=>.0088-.0018*q,12)
   }
   w.made.length=0
  })
  flush('Revir kolu',handle)
  // Emaye REVİR levhası antreye bakar; yazısı aynalanmasın diye çevrilmeden eklenir.
  const sign=new T.Group();sign.position.set(W/2,1.875,t);leaf.add(sign)
  start(()=>{block(S.steel,0,0,.002,.36,.112,.004,.001);k.sign('REVİR',0,0,.0046,.348,.1,'#8f1d16','#d9d4c2')})
  flush('Revir levhası',sign)
  for(const o of sign.children)o.userData.keep=true
 }

 function steel(leaf,handle){
  const t=.05,zc=-t/2,hx=W-.085,hy=1.06,cx=W/2+.001,y=H/2+.008
  const paint=fit.skin(0x55635a,{rust:.5,rough:.5,metal:.28,env:.34,size:.95,photo:.25}),frame=fit.skin(0x3c463f,{rust:.52,rough:.55,metal:.35,env:.35,size:.6})
  start(()=>{
   block(paint,cx,y,zc,W-.004,H,t-.012,.002)
   for(const f of [-1,1]){
    const zf=f>0?-.006:-t+.006,n=f>0?Z:back,z=d=>zf+f*d
    // Köşebent çerçeve, üç kuşak, çapraz lama
    for(const s of [-1,1]){block(frame,cx+s*(W/2-.032),y,z(.003),.06,H-.002,.006,.0015);block(frame,cx,y+s*(H/2-.031),z(.003),W-.124,.06,.006,.0015)}
    for(const u of [.78,1.42])block(frame,cx,u,z(.0035),W-.124,.07,.007,.0015)
    block(frame,cx,.41,z(.0025),1.19,.055,.005,.001,{rz:f*.565})
    for(const s of [-1,1])for(let i=0;i<13;i++)rivet(S.stud,[cx+s*(W/2-.032),.1+i*.166,z(.006)],n,.0085)
    for(const u of [.78,1.42,.04,H-.025])for(let i=0;i<6;i++)rivet(S.stud,[cx-.42+i*.168,u,z(u===.78||u===1.42?.007:.006)],n,.0085)
    // Kol yatağı
    block(S.steel,hx,hy-.01,z(.004),.062,.21,.008,.002);for(const s of [-1,1])screw([hx,hy-.01+s*.09,z(.008)],n,.006)
    lathe(S.dark,[hx,hy-.075,z(.0082)],n,[[.0065,0],[0,.0004]],14);block(S.dark,hx,hy-.089,z(.0082),.0048,.02,.0008,0)
   }
   // Gözetleme sürgüsü (atölye yüzü)
   block(S.dark,cx,1.62,-.0045,.24,.07,.003,0);for(const s of [-1,1])block(S.steel,cx,1.62+s*.044,-.001,.34,.014,.01,.002)
   block(paint,cx+.035,1.62,-.0008,.21,.074,.005,.001);k.tube(S.steel,[[cx+.1,1.605,.002],[cx+.1,1.605,.014],[cx+.1,1.635,.014],[cx+.1,1.635,.002]],.0032,10)
   stencil(cx,1.18,.0012,.62,.2,'POMPA',Z)
   block(S.bright,W+.004,hy,zc,.014,.03,.014,.002)
   // Ağır menteşeler
   for(const u of [.3,1.1,1.9]){
    for(let i=0;i<3;i++)lathe(i%2?S.cast:S.steel,[0,u-.066+i*.044,.006],Y,[[0,0],[.0125,0],[.0135,.0015],[.0135,.0425],[.0125,.044],[0,.044]],18)
    const s=new T.Shape();s.moveTo(0,-.04);s.lineTo(.2,-.026);s.quadraticCurveTo(.23,0,.2,.026);s.lineTo(0,.04);s.closePath()
    plate(S.cast,s,.007,[.006,u,.0045],{bevel:.0015});for(const a of [.05,.11,.18])bolt([a,u,.008],Z,.0085,S.bolt,.007)
   }
  })
  flush('Pompa kapısı',leaf)
  handle.position.set(hx,hy,zc)
  start(()=>{
   for(const f of [-1,1]){
    const n=f>0?Z:back,z=f*(t/2+.001)
    lathe(S.cast,[0,0,z],n,[[.02,0],[.02,.01],[.015,.014],[.0135,.04],[.0165,.043],[.0165,.056],[0,.057]],20)
    const s=new T.Shape();s.moveTo(.014,-.013);s.lineTo(-.15,-.0085);s.quadraticCurveTo(-.172,0,-.15,.0085);s.lineTo(.014,.013);s.closePath()
    plate(S.bright,s,.011,[0,0,z+f*.05],{bevel:.003});bolt([0,0,z+f*.056],n,.007)
   }
  })
  flush('Pompa kolu',handle)
 }
 function stencil(x,y,z,w,h,text){
  const map=texture(512,160,(c,a,b)=>{
   c.fillStyle='#c9bf9c';c.font='bold 120px Arial';c.textAlign='center';c.fillText(text,a/2,122)
   c.globalCompositeOperation='destination-out';for(let i=0;i<7;i++)c.fillRect(74+i*62,0,5,b)
   for(let i=0;i<900;i++){c.beginPath();c.arc(i*97%a,i*57%b,.5+(i*i%23)/6,0,7);c.fill()}
  })
  k.add(new T.PlaneGeometry(w,h),k.mat(0xffffff,.85,{map,transparent:true,depthWrite:false}),x,y,z)
 }

 function glazed(leaf,handle){
  const t=.04,zc=-t/2,hx=W-.045,hy=1.04,cx=W/2+.001,y=H/2+.008
  const iron=fit.skin(0x3d5145,{rust:.55,rough:.55,metal:.3,env:.32,size:.5}),b=.052
  start(()=>{
   for(const s of [-1,1])block(iron,cx+s*(W/2-b/2-.002),y,zc,b,H,t,.003)
   for(const [u,h] of [[.008+.045,.09],[.78,.07],[H-.022,.06]])block(iron,cx,u,zc,W-2*b,h,t,.003)
   // Alt sac göbek, iki yüzde çapraz pres izi
   const pw=W-2*b,ph=.655,py=.42;block(iron,cx,py,zc,pw,ph,.006,0)
   for(const f of [-1,1]){for(const e of [-1,1])block(iron,cx,py,zc+f*.005,Math.hypot(pw,ph)-.03,.02,.005,.002,{rz:e*Math.atan2(ph,pw)})
    lathe(S.cast,[cx,py,zc+f*.006],f>0?Z:back,[[.034,0],[.034,.004],[.02,.01],[0,.012]],22)}
   // Cam kayıtları: 3 × 3
   const g0=.815,g1=H-.052,gh=(g1-g0)/3,gw=(pw)/3
   for(const i of [1,2])block(iron,cx-pw/2+i*gw,(g0+g1)/2,zc,.02,g1-g0,.03,.002)
   for(const j of [1,2])block(iron,cx,g0+j*gh,zc,pw,.02,.03,.002)
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    // Biri kırık: köşesinden sarmaşık girmiş.
    const x=cx-pw/2+(i+.5)*gw,v=g0+(j+.5)*gh
    if(i===2&&j===2){
     const s=new T.Shape();s.moveTo(-gw/2,-gh/2);s.lineTo(gw/2,-gh/2);s.lineTo(gw/2,-gh*.12);s.lineTo(gw*.2,-gh*.02);s.lineTo(gw*.24,gh*.16);s.lineTo(-gw*.06,gh*.1);s.lineTo(-gw*.18,gh/2);s.lineTo(-gw/2,gh/2);s.closePath()
     const q=new T.ShapeGeometry(s),uv=q.attributes.uv;for(let e=0;e<uv.count;e++)uv.setXY(e,.5+uv.getX(e)/gw,.5+uv.getY(e)/gh);k.add(q,grimy,x,v,zc);continue
    }
    const q=new T.PlaneGeometry(gw-.018,gh-.018),uv=q.attributes.uv;for(let e=0;e<4;e++)uv.setXY(e,(uv.getX(e)+i)/3+.013*j,(uv.getY(e)+j)/3)
    k.add(q,grimy,x,v,zc)
   }
   for(const f of [-1,1]){const n=f>0?Z:back,zf=f>0?0:-t
    block(S.steel,hx,hy-.02,zf+f*.003,.04,.19,.006,.002);for(const s of [-1,1])screw([hx,hy-.02+s*.082,zf+f*.006],n,.005)
    for(const u of [.05,.78,H-.022])for(let i=0;i<5;i++)rivet(S.stud,[cx-.42+i*.21,u,zf],n,.007)}
   knuckles(S.cast,[.22,1.06,1.92],.006)
   for(const u of [.22,1.06,1.92]){block(S.cast,.05,u,.0025,.1,.07,.005,.0015);for(const a of [.035,.078])bolt([a,u,.005],Z,.0068,S.bolt,.006)}
   block(S.bright,W+.003,hy,zc,.012,.024,.012,.002)
   k.vine(W-.02,2.02,-.05,-.42,-.86,.02,.007);k.vine(W-.05,1.98,.012,-.24,-.6,.03,.005)
  })
  flush('Sera kapısı',leaf)
  handle.position.set(hx,hy,zc)
  start(()=>{
   for(const f of [-1,1]){
    const n=f>0?Z:back,z=f*(t/2+.004)
    lathe(S.cast,[0,0,z],n,[[.017,0],[.017,.005],[.0115,.009],[.0105,.036],[0,.037]],20)
    k.tube(S.steel,[[0,0,z+f*.028],[-.03,.002,z+f*.042],[-.08,-.002,z+f*.044],[-.118,-.012,z+f*.04],[-.132,-.004,z+f*.036],[-.124,.008,z+f*.036]],.0072,26)
   }
  })
  flush('Sera kolu',handle)
 }
}
