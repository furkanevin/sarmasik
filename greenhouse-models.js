import * as T from 'three'
import {forms} from './forms.js'

const pi=Math.PI,CX=0,CZ=-16.26

// Sera ile üç kök aynı malzemeleri paylaşır.
export function garden(kit){
 if(!kit.garden){
  const shapes=forms(kit)
  kit.garden={...shapes,...tools(shapes)}
 }
 return kit.garden
}

function tools(k){
 const {mat,tiled,patina,surfaces,texture,rnd,add,put,place,contact,slab,plate,rod,bend,smooth,sweep,turn,disk,ring,bolt,screw,knob,wire,fabric,warm}=k
 const vc={vertexColors:true}
 const own=(source,color,size)=>{const m=source.clone();m.color.set(color);m.vertexColors=true;return tiled(m,size)}
 const metal=(color,r,metalness,env)=>tiled(mat(color,r,{...patina,...vc,metalness,envMapIntensity:env,normalScale:new T.Vector2(.14,.14)}),.6)
 const iron=metal(0x34322d,.6,.42,.3),zinc=metal(0x545b59,.56,.5,.4),rusty=own(k.enamel,0xb98a6c,.5),steel=metal(0x5b5f5c,.5,.6,.4),brass=metal(0xb08238,.4,.55,.62)
 const verdigris=own(k.copper,0xb6a184,.86),paint=own(k.enamel,0x9aa392,1.1)
 const wood=own(surfaces.oak,0xa8795a,.92),grey=own(surfaces.oak,0x7d6f60,.92),grip=own(surfaces.trim,0x8d5f40,.6)
 const clay=tiled(mat(0xa2543a,.9,{...vc,map:surfaces.ceil.map,normalMap:surfaces.ceil.normalMap,normalScale:new T.Vector2(.2,.2)}),.7)
 const soil=own(k.surface(7,0xb4a980,.96,.81),0x9a8f6c,.5)
 const cord=mat(0x8f7449,.95,vc)

 function roof(){
  const sky=new T.MeshBasicMaterial({map:k.night,color:new T.Color(.25,.44,.49),side:T.DoubleSide})
  k.noShadow.add(sky)
  // Resmin ek yeri görünmesin: komşu kareler birbirinin aynası.
  const g=new T.PlaneGeometry(21,21,3,3),uv=g.attributes.uv
  for(let i=0;i<16;i++)uv.setXY(i,i%2,Math.floor(i/4)%2)
  add(g,sky,CX,7.1,CZ,pi/2)
  // Yosunlu camlar tek tek oturur. Ağaçların çıktığı yerlerde kırılmış.
  const grime=mat(0x8fa39a,.24,{envMap:patina.envMap,envMapIntensity:.5,transparent:true,depthWrite:false,side:T.DoubleSide,map:texture(1024,1024,(c,w,h)=>{
   c.fillStyle='#7d9189';c.globalAlpha=.13;c.fillRect(0,0,w,h);c.globalAlpha=1
   for(let i=0;i<220;i++){
    const x=rnd()*w,y=rnd()*h,r=14+rnd()*95,q=c.createRadialGradient(x,y,0,x,y,r),tone=i%3?'#4b5a3e':'#8b9a8c'
    q.addColorStop(0,tone+'3c');q.addColorStop(1,tone+'00');c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r)
   }
   for(let i=0;i<210;i++){
    // Camın üstünde birikmiş yapraklar alttan koyu leke gibi görünür.
    c.save();c.translate(rnd()*w,rnd()*h);c.rotate(rnd()*6);c.fillStyle=['#0c120bd8','#1c1509d0','#171d10c8'][i%3]
    const s=5+rnd()*13;c.beginPath();c.moveTo(-s*1.6,0);c.quadraticCurveTo(0,-s,s*1.6,0);c.quadraticCurveTo(0,s,-s*1.6,0);c.fill();c.restore()
   }
  })})
  const gone=new Set(['1,1','5,1','0,4','3,3'])
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){
   const x=(i-2.5)*1.2,z=CZ+(j-2.5)*1.2,o=rnd(),q=rnd()
   if(!gone.has(i+','+j)){
    const p=new T.PlaneGeometry(1.17,1.17),a=p.attributes.uv
    for(let e=0;e<4;e++)a.setXY(e,a.getX(e)*.6+o,a.getY(e)*.6+q)
    add(p,grime,x,4.172,z,pi/2,0,0);continue
   }
   for(let e=0;e<9;e++){
    // Kasada kalmış sivri parçalar.
    const side=e%4,t=(rnd()-.5)*.95,l=.12+rnd()*.34,w=.08+rnd()*.2,shape=new T.BufferGeometry()
    const at=(u,v)=>side===0?[u,0,-.585+v]:side===1?[.585-v,0,u]:side===2?[u,0,.585-v]:[-.585+v,0,u]
    shape.setAttribute('position',new T.Float32BufferAttribute([...at(t-w,0),...at(t+w,0),...at(t+w*(rnd()-.5),l)],3))
    shape.setAttribute('normal',new T.Float32BufferAttribute([0,-1,0,0,-1,0,0,-1,0],3))
    shape.setAttribute('uv',new T.Float32BufferAttribute([o,q,o+w,q,o,q+l],2))
    shape.setIndex([0,1,2]);add(shape,grime,x,4.172,z)
   }
  }
  // T kesitli cam çıtaları ve onları taşıyan aşıklar.
  for(let j=-3;j<=3;j++){
   const a=j*1.2,u=Math.max(-3.575,Math.min(3.575,a))
   slab(iron,u,4.112,CZ,.012,.105,7.2,.002);slab(iron,u,4.160,CZ,.058,.010,7.2,.002)
   slab(iron,0,4.062,CZ+a*.996,7.2,.066,.010,.002);slab(iron,0,4.034,CZ+a*.996+.026,7.2,.009,.06,.002)
  }
  for(const j of [-2,0,2])truss(CZ+j*1.2,j)
 }

 // Kavisli I kiriş, çift köşebent gergi, askı çubukları ve bağlantı levhaları.
 function truss(z,j){
  const curve=smooth([[3.535,2.36,z],[3.39,3.02,z],[2.72,3.55,z],[1.4,3.86,z],[0,3.985,z]],22)
  for(const s of [-1,1]){
   const path=curve.map(p=>new T.Vector3(p.x*s,p.y,z)),nor=path.map((p,i)=>{
    const d=path[Math.min(22,i+1)].clone().sub(path[Math.max(0,i-1)]).normalize();return new T.Vector3(-d.y,d.x,0)
   })
   const off=q=>path.map((p,i)=>p.clone().addScaledVector(nor[i],q))
   rod(iron,off(.040),.0045,8,{flat:7.5});rod(iron,off(-.040),.0045,8,{flat:7.5});rod(iron,path,.040,8,{flat:.1})
   // Duvardaki pabuç, cıvataları ve kolonun başlığı.
   slab(iron,s*3.588,2.46,z,.022,.36,.17,.004)
   for(const e of [-1,1])for(const y of [2.33,2.59])bolt(steel,s*3.576,y,z+e*.058,.011,s>0?'-x':'x')
   if(j||s<0)column(s*3.52,z)
   for(let i=1;i<7;i++){
    const x=i*.5,y=curve.reduce((a,p)=>Math.abs(p.x-x)<Math.abs(a.x-x)?p:a).y-.04
    rod(verdigris,[[s*x,3.30,z],[s*x,y,z]],.0085,8,{cap:false})
    disk(iron,s*x,y-.006,z,.017,.012,0,0,10)
    for(const e of [-1,1])bolt(iron,s*x,3.318,z+e*.0185,.0085,e<0?'-z':'z')
   }
  }
  for(const e of [-1,1]){
   slab(verdigris,0,3.318,z+e*.014,7.16,.066,.007,.0015);slab(verdigris,0,3.288,z+e*.032,7.16,.007,.042,.0015)
   slab(iron,0,3.955,z+e*.0125,.36,.17,.007,.002);slab(iron,0,3.318,z+e*.0195,.30,.055,.006,.002)
   for(const x of [-.12,.12]){bolt(steel,x,3.985,z+e*.016,.0095,e<0?'-z':'z');bolt(steel,x,3.925,z+e*.016,.0095,e<0?'-z':'z');bolt(steel,x,3.318,z+e*.0225,.0085,e<0?'-z':'z')}
  }
 }
 function column(x,z){
  contact(x,z,.42,.42)
  slab(iron,x,.010,z,.17,.02,.17,.004)
  for(const a of [-1,1])for(const b of [-1,1])bolt(steel,x+a*.062,.02,z+b*.062,.009,'y')
  turn(paint,x,0,z,[[.072,.02],[.072,.05],[.060,.066],[.052,.10],[.056,.115],[.056,.135],[.046,.15],[.042,2.12],[.050,2.135],[.050,2.16],[.043,2.175],[.050,2.215],[.070,2.25],[.074,2.262],[.074,2.285],[0,2.285]],0,0,22)
 }

 // Boyuna tahtalar köşebent ayaklarda; alt rafı ızgara çıta.
 function bench(){
  contact(0,0,3.9,1.75);contact(0,0,2.9,1.02,.005)
  for(let j=-3;j<=3;j++)slab(wood,.006*Math.sin(j*5),.882+.0012*Math.sin(j*3),j*.1425,2.8+.012*Math.sin(j*7),.036,.139,.005)
  for(const s of [-1,1]){
   slab(grey,s*1.12,.853,0,.075,.024,.93,.004);slab(grey,s*.38,.853,0,.075,.024,.93,.004)
   slab(wood,0,.795,s*.405,2.62,.10,.026,.004)
   for(let j=-3;j<=3;j++)screw(iron,j*.41,.795+(j%2?.02:-.02),s*.4185,.0085,s<0?'-z':'z')
   for(const v of [-1,1]){
    const x=s*1.31,z=v*.43
    slab(paint,x,.42,z,.046,.84,.006,.0015);slab(paint,x+s*.020,.42,z-v*.022,.006,.84,.046,.0015)
    slab(iron,x+s*.004,.004,z-v*.012,.085,.008,.085,.002)
    rod(paint,[[x-s*.02,.56,z],[x-s*.27,.80,z-v*.012]],.0035,8,{flat:4.2});bolt(iron,x-s*.016,.565,z+v*.004,.008,v<0?'-z':'z')
    for(const y of [.215,.795])bolt(iron,x-s*.008,y,z+v*.004,.0085,v<0?'-z':'z')
   }
   slab(paint,s*1.31,.200,0,.006,.045,.86,.0015);slab(paint,0,.200,s*.425,2.62,.045,.006,.0015)
   slab(paint,s*.44,.196,0,.04,.006,.84,.0015)
  }
  for(let i=0;i<7;i++)slab(grey,.004*Math.sin(i*4),.2275,.121*i-.363,2.63,.022,.094,.004)
 }

 // Kalın ağızlı toprak saksı. Boşken içi ve dibi görünür.
 function terracotta(x,y,z,r,h,filled){
  const g=turn(clay,x,y,z,[[0,.004],[r*.6,.004],[r*.635,0],[r*.665,.008],[r*.9,h*.735],[r*.985,h*.75],[r,h*.765],[r*1.01,h*.965],[r*.985,h],[r*.885,h],[r*.86,h*.965],[r*.8,h*.7],[r*.57,.022],[0,.020]],0,0,30)
  const p=g.attributes.position,c=g.attributes.color,o=rnd()*9
  for(let i=0;i<p.count;i++){
   // Kireçlenme ve nemli dip.
   const a=Math.sin(p.getX(i)*43+o)*Math.sin(p.getZ(i)*37+p.getY(i)*23),v=Math.max(0,a)
   c.setXYZ(i,1+.16*v,1+.42*v,1+.62*v)
  }
  if(filled)put(new T.LatheGeometry([[r*.85,h*.86],[r*.6,h*.9],[r*.25,h*.915],[0,h*.92]].map(q=>new T.Vector2(...q)),18),soil,x,y,z)
 }
 function seedbed(x,y,z,plant){
  const w=.86,d=.5,h=.105
  contact(x,z,w*1.2,d*1.35,y+.0012)
  for(const s of [-1,1]){
   plate(grey,x,y+h/2+.002,z+s*(d/2-.009),w,h,.018);plate(grey,x+s*(w/2-.009),y+h/2-.001,z,.018,h-.006,d-.036)
   for(const e of [-1,1])for(const v of [.03,.08])knob(iron,x+s*(w/2-.010),y+v,z+e*(d/2+.0002),.0032)
  }
  const high=(u,v)=>.074+.007*Math.sin(u*31+v*11)*Math.sin(v*27)+.004*Math.sin(u*67+v*53)-.010*Math.max(0,Math.max(Math.abs(u)-.36,Math.abs(v)-.18))*20
  fabric(soil,34,20,w-.036,d-.036,(i,j)=>{const u=(i/33-.5)*(w-.036),v=(j/19-.5)*(d-.036);return [x+u,y+high(u,v),z+v]},.02)
  for(let i=0;i<6;i++){
   const u=(i%3-1)*.29+.02*Math.sin(i*5),v=(Math.floor(i/3)-.5)*.21
   if(i===4){for(let e=0;e<3;e++)knob(soil,x+u+.03*e-.03,y+high(u,v)+.002,z+v+.02*Math.sin(e*4),.014);continue}
   plant(x+u,y+high(u,v)-.006,z+v)
   slab(wood,x+u+.055,y+high(u,v)+.028,z+v+.045,.017,.085,.0022,.0006,-.62,.3*Math.sin(i*7),.09*Math.sin(i*3))
  }
 }
 function trowel(x,y,z,angle){
  contact(x,z+.09,.17,.40,y+.0012)
  place(x,z,angle,()=>{
   turn(grip,0,y+.021,-.115,[[0,-.066],[.011,-.065],[.0165,-.05],[.0145,-.01],[.0175,.03],[.013,.058],[0,.058]],pi/2,0,16)
   turn(steel,0,y+.021,-.115,[[.0136,.050],[.0142,.052],[.0125,.078],[.0045,.084]],pi/2,0,16)
   rod(steel,[[0,y+.021,-.035],[0,y+.026,.0],[0,y+.013,.035]],.0044,8)
   // Sırtı kavisli, ucu sivrilen dövme sac.
   fabric(iron,9,14,.08,.17,(i,j)=>{
    const u=i/8*2-1,t=j/13,w=.036*Math.min(1,.55+t*2.2)*Math.sqrt(Math.max(.0,1-Math.max(0,(t-.45)/.55)**2.2))+.0006
    return [u*w,y+.0035+.010*u*u*(1-t*.5)+.010*Math.exp(-t*7)*(1-u*u),.028+t*.17]
   },.0016)
  })
 }
 function wateringCan(x,y,z,angle){
  contact(x,z,.36,.32,y+.0012)
  place(x,z,angle,()=>{
   turn(zinc,0,y,0,[[0,.004],[.082,.004],[.086,0],[.089,.006],[.086,.012],[.086,.055],[.0885,.058],[.086,.062],[.084,.150],[.078,.168],[.056,.180],[.058,.184],[.054,.186],[.050,.178]],0,0,34)
   rod(zinc,smooth([[.07,y+.035,0],[.13,y+.075,0],[.19,y+.150,0],[.235,y+.205,0]],14),t=>.0165-.007*t,12)
   rod(zinc,[[.075,y+.145,0],[.178,y+.140,0]],.0035,7)
   put(new T.CylinderGeometry(.033,.0105,.05,20,1,true),zinc,.250,y+.224,0,0,0,-.75)
   put(new T.SphereGeometry(.0335,18,5,0,2*pi,0,.55*pi).scale(1,.24,1),verdigris,.267,y+.2425,0,0,0,-.75)
   wire(zinc,[[-.078,y+.055,0],[-.135,y+.075,0],[-.150,y+.14,0],[-.115,y+.205,0],[-.03,y+.235,0],[.035,y+.215,0],[.055,y+.182,0]],.0062,26,8)
  })
 }
 function twine(x,y,z){
  contact(x,z,.13,.13,y+.0012)
  knob(cord,x,y+.034,z,.032)
  for(let i=0;i<22;i++){
   const g=sweep(Array.from({length:22},(_,j)=>new T.Vector3(.0335*Math.cos(j/22*2*pi),.0335*Math.sin(j/22*2*pi),0)),.0017,5,{closed:true})
   put(g,cord,x,y+.034,z,i*1.3,i*2.1,i*.7)
  }
  wire(cord,[[x+.03,y+.02,z],[x+.06,y+.002,z+.01],[x+.10,y+.002,z-.03],[x+.15,y+.002,z-.01],[x+.19,y+.002,z-.04]],.0016,18,5)
 }

 const reflect=new T.MeshBasicMaterial({side:T.DoubleSide,map:texture(8,128,c=>{
  const g=c.createLinearGradient(0,0,0,128);g.addColorStop(0,'#ffe2ae');g.addColorStop(.5,'#d99b52');g.addColorStop(1,'#a56a30')
  c.fillStyle=g;c.fillRect(0,0,8,128)
 })})
 k.noShadow.add(reflect)
 // Emaye başlık, porselen duy ve çıplak ampul; kablo makasa kelepçeli.
 function pendant(x,y,z,r,top){
  rod(k.dark2,[[x,y+.15,z],[x,top,z]],.0042,7,{cap:false})
  slab(iron,x,top+.004,z,.05,.012,.095,.003);disk(iron,x,top-.012,z,.016,.026,0,0,14)
  turn(paint,x,y,z,[[r,-.071],[r*1.012,-.066],[r*.985,-.045],[r*.56,.018],[r*.33,.075],[.052,.098],[.050,.150],[.030,.166],[.012,.170],[0,.170]],0,0,40)
  const g=new T.LatheGeometry([[r*.985,-.069],[r*.95,-.048],[r*.54,.010],[r*.3,.066],[.03,.075]].map(p=>new T.Vector2(...p)),40)
  add(g,reflect,x,y,z)
  ring(iron,x,y-.0695,z,r*1.002,.0042,pi/2,44)
  turn(steel,x,y,z,[[0,.03],[.021,.03],[.021,.070],[0,.070]],0,0,16)
  add(new T.SphereGeometry(.041,18,14).scale(1,1.14,1),warm,x,y-.012,z);add(new T.CylinderGeometry(.018,.033,.034,16,1,true),warm,x,y+.024,z)
 }
 k.dark2=mat(0x14120f,.8,vc)

 // Yutulmuş nesnenin çevresinde kabuğun kalınlaşan dudağı.
 const lip=(bark,pts,r)=>add(sweep(smooth(pts,30),t=>r*(.35+.65*Math.sin(Math.min(1,Math.max(0,t))*pi))*(1+.16*Math.sin(t*37)),8,{cap:false,tile:.6}),bark)

 // Kök 1 · Bankın bir ucu gövdeden dışarıda: döküm kol, ayak, oturak ve sırt tahtaları.
 function benchEnd(bark){
  const X=.985,cast=(pts,r=.0135,n=26,flat=1.55)=>rod(rusty,smooth(pts.map(([z,y])=>[X,y,z]),n),r,9,{flat})
  cast([[-.115,0],[-.075,.05],[-.055,.21],[-.035,.40],[-.075,.62],[-.125,.80],[-.155,.955]],.0155,30)
  cast([[.41,0],[.365,.04],[.345,.17],[.385,.30],[.350,.41]],.0155)
  cast([[-.04,.412],[.15,.402],[.36,.415]],.0125,14)
  // Kol önde aşağı kıvrılıp salyangoz yapar.
  const scroll=Array.from({length:24},(_,i)=>{const t=i/23,a=pi*.5-t*8.4,r=.074*(1-t*.83);return [.345+Math.cos(a)*r,.622+Math.sin(a)*r]})
  cast([[-.085,.665],[-.02,.700],[.12,.707],[.25,.700],...scroll],t=>.0165-.006*t,70)
  cast([[.355,.415],[.372,.47],[.335,.515],[.352,.553]],.0115)
  // Ayakların arasındaki süs kıvrımları.
  for(const s of [-1,1]){
   const c=.155+s*.075
   cast(Array.from({length:22},(_,i)=>{const t=i/21,a=(s>0?0:pi)+s*(t*6.6-1.2),r=.062*(1-t*.72);return [c+Math.cos(a)*r,.29+Math.sin(a)*r]}),t=>.0095-.003*t,40)
  }
  cast([[-.055,.19],[.155,.215],[.348,.19]],.009,16)
  for(const z of [-.115,.41])disk(rusty,X,.008,z,.034,.016,0,0,14)
  // Çürük oturak tahtaları, uçları kırık.
  for(let i=0;i<4;i++){
   const z=.015+i*.108,l=[.70,.655,.71,.63][i]
   slab(grey,.33+l/2,.438-.003*i,z,l,.024,.092,.005,.02,0,.012*Math.sin(i*3))
   screw(iron,X,.4515-.003*i,z,.0095,'y')
   for(let e=0;e<3;e++)slab(grey,.33+l+.012,.438-.003*i,z-.03+e*.028,.03+.03*Math.abs(Math.sin(i*5+e*3)),.016,.017,.003)
  }
  for(const [y,z,l] of [[.60,-.057,.70],[.775,-.104,.665]]){slab(grey,.33+l/2,y,z,l,.082,.022,.005,-.25);screw(iron,X,y,z+.012,.0095)}
  // Kabuk tahtaları alttan ve üstten sarmış.
  lip(bark,[[.50,.47,-.10],[.60,.475,.02],[.615,.47,.20],[.55,.465,.40]],.045)
  lip(bark,[[.50,.40,-.10],[.62,.395,.05],[.63,.39,.22],[.55,.395,.42]],.05)
  lip(bark,[[.47,.86,-.16],[.55,.84,-.07],[.57,.70,-.02],[.56,.56,-.0]],.04)
 }
 // Fidanın dikildiği saksı: toprağa gömülü pirinç halka ve çepeçevre kırıkları.
 function sunkenPot(){
  turn(brass,0,.118,0,[[.664,0],[.671,.002],[.673,.012],[.673,.030],[.671,.040],[.664,.042],[.661,.030],[.661,.012],[.664,0]],0,0,72)
  place(0,0,-.35,()=>{slab(brass,.6745,.139,0,.004,.035,.085,.0015);for(const e of [-1,1])for(const y of [.130,.148])knob(brass,.6765,y,e*.028,.0045)})
  for(let j=0;j<4;j++){
   const theta=j*1.64,g=new T.LatheGeometry([[.585,0],[.63,.15],[.648,.15],[.606,0],[.585,0]].map(p=>new T.Vector2(...p)),12,theta,.47),p=g.attributes.position
   for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getX(i),p.getZ(i)),y=p.getY(i)
    if(y>.1)p.setY(i,y-.055*Math.abs(Math.sin(a*11+j*2)))
   }
   g.computeVertexNormals();put(g,clay)
  }
  for(const [x,z,r] of [[.93,-.30,.5],[.86,-.42,2.1]])put(new T.LatheGeometry([[.16,0],[.175,.11],[.188,.11],[.174,0],[.16,0]].map(p=>new T.Vector2(...p)),8,r,.9),clay,x-.12,.012,z,.9,r,.2)
 }
 // Kök 0 · Galvaniz kova. Yarısı gövdenin içinde, sapı dışarıda kalmış.
 function bucket(bark){
  const x=.515,y=.90,tilt=-.10,h=.235
  const at=(u,v,w)=>[x+u*Math.cos(tilt)-v*Math.sin(tilt),y+u*Math.sin(tilt)+v*Math.cos(tilt),w]
  const pail=turn(zinc,x,y,0,[[0,.012],[.108,.012],[.113,0],[.118,.004],[.1185,.022],[.126,.075],[.1295,.078],[.128,.084],[.143,.175],[.1465,.178],[.145,.184],[.150,h-.008],[.156,h-.006],[.157,h+.002],[.151,h+.004],[.146,h-.004],[.116,.022],[0,.020]],0,tilt,40)
  // Dikişten ve kenardan akan pas.
  const p=pail.attributes.position,c=pail.attributes.color
  for(let i=0;i<p.count;i++){
   const v=Math.max(0,Math.sin(p.getZ(i)*61)*Math.sin(p.getZ(i)*23+2))*Math.min(1,.35+Math.max(0,1.12-p.getY(i))*3)
   c.setXYZ(i,1-.12*v,1-.45*v,1-.62*v)
  }
  for(const s of [-1,1]){
   const [a,b]=at(0,h-.035,0)
   slab(zinc,a,b,s*.1525,.05,.055,.006,.002,0,0,tilt)
   for(const e of [-1,1])screw(steel,a+e*.013,b-.012,s*.1555,.006,s<0?'-z':'z')
   ring(steel,a,b+.032,s*.158,.0115,.003,0,14)
  }
  const [a,b]=at(0,h,0)
  const arc=Array.from({length:25},(_,i)=>{const t=i/24*pi;return [a+.085*Math.sin(t),b+.178*Math.sin(t)**.9,.163*Math.cos(t)]})
  rod(steel,smooth(arc,40),.0037,8)
  turn(grip,a+.085,b+.178,0,[[0,-.052],[.009,-.052],[.0125,-.046],[.0145,0],[.0125,.046],[.009,.052],[0,.052]],pi/2,0,16)
  lip(bark,[[.50,.86,-.17],[.555,.98,-.185],[.545,1.12,-.175],[.47,1.24,-.12]],.045)
  lip(bark,[[.50,.86,.17],[.56,.98,.185],[.55,1.12,.175],[.47,1.24,.12]],.047)
  lip(bark,[[.52,.88,-.16],[.60,.855,-.07],[.605,.85,.07],[.52,.88,.16]],.045)
 }
 // Kök 2 · Sulama kabının ağzı: konik boru, süzgeç başlığı ve destek çubuğu.
 function canRose(bark){
  const o=[.40,.805,0],tilt=-1.04,local=g=>put(g,iron,...o,0,0,tilt)
  turn(verdigris,...o,[[.043,0],[.030,.30],[.029,.40],[.034,.402],[.034,.414],[.028,.416],[.026,.455],[.031,.457],[.031,.476],[.026,.478]],0,tilt,26)
  turn(brass,...o,[[.027,.470],[.030,.484],[.052,.520],[.080,.548],[.087,.551],[.0875,.562],[.083,.566]],0,tilt,34)
  turn(zinc,...o,[[.083,.562],[.060,.570],[.030,.575],[0,.577]],0,tilt,34)
  for(let n=0;n<31;n++){
   const t=2.4*n,r=.0135*Math.sqrt(n),g=new T.CircleGeometry(.0032,7).rotateX(-pi/2)
   g.translate(r*Math.cos(t),.5775-(r/.083)**2*.0135+.0006,r*Math.sin(t));local(g)
  }
  rod(iron,smooth([[.44,1.115,.0],[.60,1.085,.0],[.735,1.020,.0]],10),.006,8)
  lip(bark,[[.52,.99,-.05],[.60,.955,-.065],[.605,.88,-.055],[.555,.83,0],[.605,.88,.055],[.60,.955,.065],[.52,.99,.05]],.040)
 }
 return {roof,bench,terracotta,seedbed,trowel,wateringCan,twine,pendant,benchEnd,sunkenPot,bucket,canRose}
}
