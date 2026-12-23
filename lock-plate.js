import * as T from 'three'

// Dış kapının bakım kilidi ve ağır pirinç anahtarı. Levha delinmiş pirinçtir: pim yuvaları ile
// anahtar deliğinin arkasında gerçek bir boşluk var. Aynı anahtar hem kutuda hem kilitte durur.
const pi=Math.PI,X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
export const PIN={low:.034,high:.104}

// Anahtar +x boyunca uzanır, dili +z yönüne bakar; boyu ölçek 1'de 23 cm.
export function brassKey(k,parent,{at=[0,0,0],yaw=0,scale=1}={}){
 const {S,lathe,plate,put}=k.fit,m=k.fit.skin(0xb58a45,{rust:.06,under:0x4b3a1b,rough:.3,metal:.78,env:.95,size:.31,bump:.12})
 k.start(()=>k.place(at[0],at[2],yaw,()=>{
  // Yonca başlık: üç halka, aralarında küçük topuzlar
  for(const [x,z] of [[-.104,0],[-.077,.0235],[-.077,-.0235]]){
   k.add(new T.TorusGeometry(.0185,.0047,12,36).scale(1,1,.86),m,x,0,z,pi/2)
  }
  for(const [x,z,r] of [[-.084,0,.0085],[-.0605,0,.0072],[-.125,0,.0046],[-.0705,.0445,.0046],[-.0705,-.0445,.0046]])k.add(new T.SphereGeometry(r,16,12).scale(1,.72,1),m,x,0,z)
  // Boğumlu gövde: iki bilezik, uca doğru incelen mil, başında topuz
  lathe(m,[-.06,0,0],X,[[.0055,0],[.0105,.003],[.0105,.007],[.0072,.01],[.0068,.014],[.0125,.018],[.0135,.021],[.0125,.024],[.0068,.028],[.0072,.033],[.0095,.036],[.0072,.039],[.0066,.045],[.0062,.1],[.0058,.158],[.0076,.16],[.0076,.164],[.005,.168],[0,.169]],30)
  // Dil: gediği ve iç yivi kesilmiş yassı döküm
  const s=new T.Shape()
  ;[[.068,.004],[.068,.043],[.0735,.043],[.0735,.031],[.0785,.031],[.0785,.043],[.0865,.043],[.0865,.036],[.0915,.036],[.0915,.043],[.098,.043],[.098,.004],[.0905,.004],[.0905,.0175],[.0868,.0175],[.0868,.004]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y))
  const hole=new T.Path();hole.absellipse(.0785,.021,.0032,.0044,0,2*pi);s.holes.push(hole)
  plate(m,s,.0072,[0,0,0],{rx:pi/2,bevel:.0009})
 },at[1],scale))
 k.flush('Pirinç anahtar',parent)
}

// lock: kapının yanındaki grup, +z odaya bakar. Dönen: pim grupları ve delikteki anahtar.
export function lockPlate(k,lock){
 const {S,lathe,screw,rivet,block,plate}=k.fit
 const brass=k.fit.skin(0xa07a3c,{rust:.2,under:0x3f3a22,rough:.42,metal:.7,env:.75,size:.33,bump:.6})
 const slot=x=>{const p=new T.Path(),w=.0125;p.moveTo(x-w,.008);p.lineTo(x-w,.128);p.absarc(x,.128,w,pi,0,true);p.lineTo(x+w,.008);p.absarc(x,.008,w,0,-pi,true);return p}
 k.start(()=>{
  // Döküm yuva, içi karanlık; önünde delinmiş levha
  block(S.cast,0,0,-.0075,.268,.348,.025,.005);block(S.dark,0,.01,.0052,.2,.3,.002,0)
  const s=new T.Shape(),w=.124,h=.164,r=.014
  s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h)
  s.holes.push(slot(-.036),slot(.036))
  const key=new T.Path();key.moveTo(-.0048,-.0665);key.lineTo(-.0075,-.093);key.lineTo(.0075,-.093);key.lineTo(.0048,-.0665);key.absarc(0,-.06,.0088,-.82,pi+.82,false);s.holes.push(key)
  plate(brass,s,.009,[0,0,.0112],{bevel:.0016})
  // Kabartma çerçeve ve yuvaların dudakları
  for(const e of [-1,1]){block(brass,e*.111,0,.0172,.007,.302,.005,.0018);block(brass,0,e*.151,.0172,.229,.007,.005,.0018)}
  for(const e of [-1,1]){
   const line=[];for(let i=0;i<=12;i++){const a=pi*i/12;line.push(new T.Vector3(e*.036+.0152*Math.cos(a),.128+.0152*Math.sin(a),.0158))}
   for(let i=0;i<=12;i++){const a=pi+pi*i/12;line.push(new T.Vector3(e*.036+.0152*Math.cos(a),.008+.0152*Math.sin(a),.0158))}
   k.add(new T.TubeGeometry(new T.CatmullRomCurve3(line,true,'catmullrom',.1),90,.0025,7,true),brass)
   for(const u of [-1,1])screw([e*.0975,u*.1375,.0157],Z,.0078,S.brass)
  }
  // Anahtar deliğinin yalağı: yılların anahtarı kenarını parlatmış
  lathe(S.brass,[0,-.068,.0155],Z,[[.0335,0],[.0325,.0035],[.0295,.005],[.0265,.004],[.0245,.0006]],40)
  // Emaye künye
  const tag=k.mat(0xd9d2ba,.38,{map:k.texture(512,128,c=>{
   c.fillStyle='#e6dcc0';c.fillRect(0,0,512,128);c.strokeStyle='#5b1d12';c.lineWidth=6;c.strokeRect(12,12,488,104);c.fillStyle='#4a1810';c.font='bold 74px Georgia';c.textAlign='center';c.fillText('B A K I M',256,90)
   for(let i=0;i<260;i++){c.fillStyle=i%5?'#5a3a1a1c':'#2b140a60';c.beginPath();c.ellipse(i*131%512,i*71%128,1+i%5,1+i%3,i,0,7);c.fill()}
   c.fillStyle='#23120b';for(const [x,y,r] of [[8,10,18],[500,118,24],[250,126,10]]){c.beginPath();c.arc(x,y,r,0,7);c.fill()}
  }),envMap:k.patina.envMap,envMapIntensity:.3})
  block(S.dark,0,-.128,.0165,.112,.0285,.0025,.0008);k.add(new T.PlaneGeometry(.109,.0262),tag,0,-.128,.0179)
  for(const e of [-1,1])rivet(S.brass,[e*.05,-.128,.0179],Z,.0026)
 })
 k.flush('Bakım kilidi',lock)
 const pins=[-.036,.036].map(x=>{
  const pin=new T.Group();pin.position.set(x,PIN.low,.011);lock.add(pin)
  k.start(()=>{
   lathe(S.bright,[0,-.024,-.001],Y,[[0,0],[.0078,0],[.009,.0015],[.009,.0465],[.0078,.048],[0,.048]],22)
   for(const y of [-.013,-.008,.011,.016])lathe(S.steel,[0,y,-.001],Y,[[.009,0],[.0095,.0005],[.0095,.0018],[.009,.0023]],22)
   lathe(S.bright,[0,.001,.006],Z,[[.0042,0],[.0042,.006],[.0068,.008],[.0068,.0115],[.0052,.0132],[0,.0136]],18)
  })
  k.flush('Pim',pin);return pin
 })
 const key=new T.Group();key.position.set(0,-.06,.05);key.rotation.z=-pi/2;key.visible=false;lock.add(key)
 brassKey(k,key,{yaw:pi/2,scale:.62})
 return {pins,key}
}
