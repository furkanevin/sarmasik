import * as T from 'three'
import {salonKit} from './salon-kit.js'
import {furnishSalon} from './salon-furniture.js'

const pi=Math.PI

// Kadran, saatin oyun mantığıyla aynı saati gösterir.
export function clockFace(c,hour){
 c.translate(256,256)
 const rim=c.createRadialGradient(4,9,75,0,0,255)
 for(const [stop,color] of [[0,'#ebd6a7'],[.75,'#dbc79d'],[.92,'#ad8858'],[1,'#372114']])rim.addColorStop(stop,color)
 c.fillStyle=rim;c.fillRect(-256,-256,512,512)
 for(let i=1;i<1600;i++){
  const r=246*Math.sqrt((i*197%1601)/1601)
  c.fillStyle=i%2?'#6e391429':'#f6f2cf22'
  c.beginPath();c.arc(Math.sin(i)*r,Math.cos(i)*r,1+i%3,0,2*pi);c.fill()
 }
 c.strokeStyle='#563620';c.lineWidth=2
 for(const r of [233,191,186,119]){c.beginPath();c.arc(0,0,r,0,2*pi);c.stroke()}
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#291915'
 for(let j=0;j<60;j++){
  const a=j*pi/30
  c.save();c.rotate(a)
  if(j%5===0)c.fillRect(-5,-229,10,32)
  else c.fillRect(-1,-228,2,14)
  c.restore()
  if(j%5===0){
   c.font='bold 52px Georgia';c.fillText(j/5||12,153*Math.sin(a),-153*Math.cos(a))
  }
 }
 c.font='16px Georgia';c.fillText('İSTANBUL',0,78)
 for(const [a,len,w] of [[hour*pi/6,129,11],[0,194,7]]){
  c.save();c.rotate(a)
  c.beginPath();c.moveTo(0,-len);c.lineTo(-w*1.38,-len*.63);c.lineTo(-w,0);c.lineTo(-w*.55,37);c.lineTo(w*.55,37);c.lineTo(w,0);c.lineTo(w*1.38,-len*.63);c.fill();c.restore()
 }
 c.beginPath();c.arc(0,0,16,0,2*pi);c.fill()
}

// B4'ün orta noktası yerel (0,0). Duvarlar içeriden bakıldığında +Z yönüne bakar.
export function salon1950({scene,surfaces,local,room,doors,obstacles,pillars,half,pillar}){
 const [ox,oz]=local.at(0,0),origin=new T.Vector3(ox,0,oz)
 const kit=salonKit(scene,surfaces,origin,obstacles)
 const {add,box,ball,torus,lathe,point,place,vine,contact,finish,mat,noShadow,
  floor,plaster,cream,paper,trim,oak,aged,brass,iron,tree,city,family}=kit
 const H=room.h,span=2*half
 box(floor,0,-.065,0,span,.13,span)
 box(plaster,0,H+.04,0,span,.08,span)
 function rails(x,w,top=true){
  for(const [y,h,d,m] of [[.068,.136,.06,trim],[.15,.034,.071,cream],[.78,.085,.045,cream],[.85,.045,.065,cream],[.883,.018,.076,oak]]){
   box(m,x,y,d/2,w,h,d)
  }
  if(top)for(const [y,h,d,m] of [[H-.155,.048,.055,cream],[H-.113,.055,.086,cream],[H-.08,.021,.11,trim],[H-.034,.067,.157,cream]]){
   box(m,x,y,d/2,w,h,d)
  }
  const n=Math.max(1,Math.round(w/.68)),unit=w/n
  for(let j=0;j<n;j++){
   const a=x-w/2+unit*(j+.5)
   box(cream,a,.448,.012,unit-.065,.538,.031)
   for(const k of [-1,1]){
    box(cream,a+k*(unit/2-.068),.448,.031,.027,.487,.018)
    box(cream,a,.448+k*.23,.031,unit-.129,.028,.018)
   }
  }
 }
 function wall(door){
  const gap=door?.w/2||0
  const section=(x,w)=>{
   box(paper,x,(H+.82)/2,-.05,w,H-.82,.1)
   box(cream,x,.41,-.05,w,.82,.1);rails(x,w)
  }
  if(!door){section(0,span);return}
  const top=door.top
  for(const k of [-1,1]){
   section(k*(half+gap)/2,half-gap)
   box(oak,k*(gap+.066),top/2,.032,.131,top,.11)
   box(trim,k*(gap+.112),top/2,.095,.033,top,.035)
   box(aged,k*(gap+.031),top/2,.089,.007,top,.007)
   box(oak,k*(gap+.006),top/2,-.105,.015,top,.21)
   box(trim,k*(gap+.07),.142,.065,.154,.284,.082)
  }
  box(paper,0,(top+H)/2,-.05,door.w,H-top,.1)
  box(oak,0,top+.065,.022,door.w+.26,.13,.13)
  box(trim,0,top+.14,.052,door.w+.32,.041,.12)
  box(trim,0,top+.18,.041,door.w+.38,.037,.16)
  box(oak,0,top,-.1,door.w,.018,.21)
  box(trim,0,.009,-.095,door.w,.017,.24)
  box(cream,0,H-.055,.064,door.w,.11,.128)
 }
 place(0,-half,0,()=>wall())
 place(-half,0,pi/2,()=>wall())
 place(half,0,-pi/2,()=>wall(doors.find(d=>d.id==='B4-B5')))
 place(0,half,pi,()=>wall(doors.find(d=>d.id==='B3-B4')))
 for(const x of [-half/2,half/2])for(const z of [-half/2,half/2]){
  pillars.push(local.at(x,z))
  place(x,z,0,()=>{
   box(paper,0,H/2,0,pillar,H,pillar)
   box(cream,0,.411,0,pillar+.005,.822,pillar+.005)
   for(let j=0;j<4;j++)place(0,0,j*pi/2,()=>place(0,-pillar/2,pi,()=>rails(0,pillar,false)))
   for(const [y,h,d,m] of [[.085,.17,.704,trim],[.15,.032,.737,cream],[.84,.068,.704,cream],[.88,.019,.738,trim],[H-.225,.058,.67,cream],[H-.184,.025,.70,oak],[H-.126,.096,.756,cream],[H-.066,.036,.816,cream],[H-.023,.046,.88,trim]]){
    box(m,0,y,0,d,h,d)
   }
   contact(0,0,1.45,1.45)
  })
 }

 // Oyma çerçeve, pirinç şeritler ve içte derin bir görsel yuvası.
 function frame(x,y,w,h,map){
  const art=mat(0xffffff,.75,{map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.15,
   normalMap:surfaces.wall.normalMap,normalScale:new T.Vector2(.11,.11)})
  box(oak,x,y,.019,w,h,.044)
  add(new T.PlaneGeometry(w-.106,h-.106),art,x,y,.047)
  for(const k of [-1,1]){
   for(const [edge,d,b,m] of [[.031,.05,.056,trim],[.007,.066,.013,aged],[.022,.079,.013,brass],[.041,.082,.009,aged],[.055,.068,.012,brass]]){
    box(m,x+k*(w/2-edge),y,d,b,h-2*edge+b,.025)
    box(m,x,y+k*(h/2-edge),d,w-2*edge+b,b,.025)
   }
   for(const n of [-1,1])ball(brass,x+k*(w/2-.031),y+n*(h/2-.031),.087,.023,.023,.009)
  }
 }
 place(0,-half,0,()=>{
  frame(-2.65,1.45,.96,.75,tree)
  frame(.36,1.924,1.18,.902,city)
  frame(2.2,1.55,.752,.58,family)
  kit.accessories.sconce(1.37,1.65,2.05)
  torus(aged,-1.45,2,.073,.195,.006,0)
  torus(brass,-1.45,2,.073,.178,.003,0)
  ball(brass,-1.45,2,.074,.008,.008,.005)
  for(const [x,y,z,dx,dy,dz,r] of [
   [-.54,2.61,.33,-.19,-.88,.02,.016],[-.56,2.49,.38,-1.11,-.23,.08,.012],
   [-3.37,2.48,.11,.56,-.48,.04,.014],[-3.21,2.41,.116,-.07,-1.7,.035,.014],
   [3.4,2.58,.14,-1.55,-.49,.03,.025],[3.29,2.61,.13,-.56,-1.94,.01,.026],
   [3.19,2.15,.16,.09,-1.78,.09,.02],[3.38,2.51,.148,-.29,-1.42,.012,.018]
  ])vine(x,y,z,dx,dy,dz,r)
 })
 place(-1.8,-1.8,0,()=>{
  vine(.1,2.54,.376,.14,-1.54,.016,.021)
  vine(-.18,2.58,.39,.4,-.89,.008,.014)
 })
 place(1.8,1.8,pi/2,()=>vine(-.24,2.55,.38,.14,-2.08,.028,.022))
 place(0,half,pi,()=>{
  vine(1.01,2.59,.12,1.8,-.27,.04,.017)
  vine(.96,2.49,.16,.13,-1.67,.008,.014)
 })
 // Geçitlerin eksenini boş tutan oturma alanı.
 kit.windowCenter=origin.clone().add(new T.Vector3(-half+.1,1.68,0))
 furnishSalon(kit)
 const motes=windowBay(kit,scene,origin,half)
 // İnce pirinç askı, porselen duy, kıvrımlı cam reflektör ve görünür akkor ampul.
 const lightMat=new T.MeshBasicMaterial({color:new T.Color(3.2,1.96,.91)})
 // Ampulün birkaç cm uzağındaki süt camına noktasal ışık uygulamak yüzeyi patlatır.
 // Camdaki dağılımı reflektörün kendi UV koordinatlarında tut.
 const milk=new T.MeshBasicMaterial({side:T.DoubleSide,map:kit.texture(128,256,c=>{
  const ramp=c.createLinearGradient(0,256,0,0)
  for(const [t,col] of [[0,'#9b6236'],[.23,'#ffe5b7'],[.58,'#ffedcd'],[.87,'#e1ae73'],[1,'#ad733b']])ramp.addColorStop(t,col)
  c.fillStyle=ramp;c.fillRect(0,0,128,256)
 })})
 lathe(cream,0,H,0,[[0,-.055],[.102,-.055],[.136,-.035],[.21,-.029],[.25,-.008],[.32,-.022],[.38,0]])
 for(const r of [.19,.275,.325,.394])torus(cream,0,H-.012,0,r,.012)
 box(iron,0,2.403,0,.009,.39,.009)
 lathe(aged,0,2.19,0,[[0,0],[.055,0],[.064,.021],[.035,.048],[.025,.09],[0,.09]])
 lathe(milk,0,2.19,0,[[.045,0],[.092,-.003],[.15,-.031],[.197,-.064],[.262,-.086],[.275,-.102],[.276,-.116]])
 torus(aged,0,2.076,0,.276,.006)
 lathe(iron,0,2.19,0,[[.032,0],[.033,-.065],[.022,-.081]])
 ball(lightMat,0,2.065,0,.053,.072,.053)
 const lamp=point(0xffce8a,5.4,0,2,0,5.2)
 // Eski tesisatta hafif gerilim dalgası. Konfor modunda ışık sabit.
 finish()
 function update(t,comfort){
  const power=comfort?1:1+.024*Math.sin(5.3*t)-.11*Math.pow(.5+.5*Math.sin(2.52*t+.62*Math.cos(t*1.4)),12)
  lamp.intensity=5.4*power;milk.color.setScalar(.82*power)
  lightMat.color.setRGB(3.2*power,1.96*power,.91*power)
  motes.position.y=1.4+.05*Math.sin(.47*t)
 }
 return {kit,update,shelves:kit.shelves,stationery:kit.stationery,entry:local.at(0,half-.41),window:local.at(-half+.1,0),bulb:origin.clone().setY(2.065)}
}

function windowBay(k,scene,origin,half){
 const {place,mat,add,box,ball,torus,tube,point,texture,rnd,night,cream,trim,brass,iron,velvet,vine}=k
 const glass=new T.MeshBasicMaterial({map:night,color:new T.Color(1.18,1.83,2.18)})
 const grime=mat(0x677576,1,{transparent:true,opacity:.25,map:k.plaster.map,depthWrite:false})
 place(-half,0,pi/2,()=>{
  add(new T.PlaneGeometry(2.85,1.63),glass,0,1.68,.091)
  add(new T.PlaneGeometry(2.85,1.63),grime,0,1.68,.097)
  for(const u of [-1.45,-.95,-.47,0,.47,.95,1.45]){
   box(cream,u,1.68,.128,u===0?.083:.039,1.65,.067)
   box(trim,u,1.68,.167,.013,1.65,.02)
  }
  for(const y of [.88,1.42,1.96,2.46])box(cream,0,y,.122,2.95,.047,.055)
  box(trim,0,.867,.164,3.09,.076,.27)
  box(cream,0,.917,.19,3.01,.042,.293)
  box(iron,0,2.471,.313,3.48,.026,.026)
  for(const side of [-1,1]){
   ball(brass,1.77*side,2.471,.313,.068,.047,.047)
   for(let i=0;i<=11;i++)torus(brass,side*(.61+i*.094),2.451,.313,.031,.004,0)
   const g=new T.PlaneGeometry(1,1,96,42),a=g.attributes.position
   for(let i=0;i<a.count;i++){
    const u=a.getX(i)+.5,v=.5-a.getY(i),fold=10*u*2*pi+.8*Math.sin(4*v+6*u)
    const gather=Math.exp(-((v-.61)**2)/.035)
    const x=.56+.58*Math.sin(2.94*v)+.2*gather+u*(1.11-.56*gather)
    const z=.32+.055*Math.sin(fold)+.021*Math.sin(2*fold)+.04*Math.sin(8*u+5*v)+.077*v
    a.setXYZ(i,side*x,2.424-v*(2.353+.037*Math.sin(fold)),z)
   }
   g.computeVertexNormals();add(g,velvet)
   for(let j=0;j<3;j++)tube(brass,[[1.24*side,1.045+j*.014,.296],[1.38*side,.983+j*.014,.467],[1.71*side,.975+j*.014,.456],[1.928*side,1.035+j*.014,.148]],.009)
   tube(brass,[[1.7*side,.97,.446],[1.665*side,.81,.485],[1.63*side,.71,.49]],.009)
   ball(brass,side*1.63,.66,.484,.035,.082,.034)
  }
  vine(1.52,2.61,.48,-1.35,-.39,.04,.016)
  vine(-1.61,2.59,.49,.48,-.7,.026,.018)
  point(0xa1cedd,2.3,0,1.63,.49,3.87)
 })
 // Işık maskesi pervazın karelerini halıya düşürür, koltuk ve kolonlar gerçek gölge keser.
 const spot=new T.SpotLight(0x98d7ff,94,8.4,.69,.34,1.65)
 spot.position.copy(origin).add(new T.Vector3(-3.33,2.01,-.26))
 spot.target.position.copy(origin).add(new T.Vector3(1.22,-.34,.43))
 spot.map=texture(512,512,c=>{
  c.fillStyle='#e1ecff';c.fillRect(0,0,512,512)
  c.filter='blur(3px)';c.fillStyle='#14202b'
  for(let j=0;j<=6;j++)c.fillRect(j*85-4,0,j===3?15:8,512)
  for(let j=0;j<=5;j++)c.fillRect(0,j*102-6,512,11)
 })
 spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.camera.near=.25
 spot.shadow.bias=-.00023;spot.shadow.normalBias=.015;spot.shadow.radius=2
 spot.shadow.autoUpdate=false;spot.shadow.needsUpdate=true
 scene.add(spot,spot.target)
 const dust=new T.BufferGeometry(),xyz=[]
 for(let i=0;i<260;i++)xyz.push(-3.23+rnd()*4,rnd()*2.3-1.23,rnd()*2.8-1.4)
 dust.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 const motes=new T.Points(dust,new T.PointsMaterial({color:0xe7d9b5,transparent:true,opacity:.1,size:.003,depthWrite:false,blending:T.AdditiveBlending}))
 motes.position.copy(origin);scene.add(motes)
 return motes
}
