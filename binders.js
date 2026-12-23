import * as T from 'three'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'

// Masadaki klasörler: mermer desenli mukavva, sırtta etiket cebi ve parmak deliği, altta sac
// köşebent. Üstten bakınca içindeki kâğıtlar ve mekanizmanın kolları görünür.
const {sin,cos,abs,min,max,PI}=Math
const H=.318,D=.272,WALL=.0026

// [etiket, alt satır, kalınlık, sırt rengi, doluluk, dışarı çekilmişlik, yana yatma, etiket tonu]
const ROW=[
 ['SERA','sulama · gübre',.074,'#26282a',.92,.004,0,'#e6dcc0'],
 ['BAKIM','2009 – 2011',.074,'#26282a',.74,.018,0,'#ddd0ac'],
 ['FATURALAR','elektrik · su',.050,'#5a1e1c',.85,-.002,0,'#e4d8ba'],
 ['KAMERA','kayıt çizelgesi',.074,'#1f3a34',.60,.010,0,'#efe7d2'],
 ['TAPU','sigorta',.050,'#26282a',.80,.002,-.115,'#d8c9a2']
]
export function binders(k,x0,y,z){
 const {add,contact,steel,mat,texture}=k
 let seed=5501
 const r=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 // Tek atlas: her klasöre sırt ve yan yüz. Sırt solda, yan yüz sağda.
 const CW=1536,CH=2048,rowH=CH/ROW.length
 const map=texture(CW,CH,c=>{
  ROW.forEach(([name,sub,w,ink,,,,tone],n)=>{
   c.save();c.translate(0,n*rowH);c.beginPath();c.rect(0,0,CW,rowH);c.clip()
   // Yatık çizilir: boy yatayda, en düşeyde.
   c.fillStyle='#3b3e40';c.fillRect(0,0,CW,rowH)
   for(let i=0;i<1700;i++){
    // Bulut desenli karton
    const x=r()*CW,y=170+r()*(rowH-170),s=3+r()**2*26;c.fillStyle=['#54585a30','#23262852','#6d716f2a','#16181950'][i%4];c.beginPath();c.ellipse(x,y,s*(1+r()),s*(.4+r()*.6),r()*3,0,7);c.fill()
   }
   if(ink!=='#26282a'){c.globalCompositeOperation='color';c.globalAlpha=.62;c.fillStyle=ink;c.fillRect(0,170,CW,rowH);c.globalAlpha=1;c.globalCompositeOperation='source-over'}
   // Sırt şeridi 0..160 piksel: bez kaplı
   c.fillStyle=ink;c.fillRect(0,0,CW,160)
   for(let i=0;i<900;i++){c.fillStyle=i%2?'#ffffff0c':'#0000001c';c.fillRect(r()*CW,r()*160,2+r()*14,1)}
   // Aşınmış uçlar
   for(let i=0;i<260;i++){const e=r()<.5?r()**3*60:CW-r()**3*60;c.fillStyle='#a79a8238';c.fillRect(e,r()*rowH,1+r()*9,1+r()*2)}
   for(let i=0;i<120;i++){c.fillStyle='#b5a88f30';c.fillRect(r()*CW,(r()<.5?0:156)+r()*5,3+r()*26,1.4)}
   // Etiket: saydam cepte sararmış karton. Yazı sırt boyunca okunur.
   const a=560,b=1360
   c.fillStyle='#00000055';c.fillRect(a-5,14,b-a+12,138)
   c.fillStyle=tone;c.fillRect(a,18,b-a,126)
   for(let i=0;i<260;i++){c.fillStyle=i%2?'#7a551f14':'#ffffff18';c.beginPath();c.arc(a+r()*(b-a),18+r()*126,1+r()**4*22,0,7);c.fill()}
   c.fillStyle=ink==='#26282a'?'#6f2a22':ink;c.fillRect(a,18,20,126)
   c.strokeStyle='#5b4a3260';c.lineWidth=1.5;c.beginPath();c.moveTo(a+44,104);c.lineTo(b-24,104);c.stroke()
   c.fillStyle='#20242c';c.font=`bold ${name.length>7?66:74}px "Segoe Print","Bradley Hand",Georgia`;c.fillText(name,a+48,92,500)
   c.fillStyle='#39404c';c.font='34px "Segoe Print","Bradley Hand",Georgia';c.fillText(sub,a+50,136,560)
   // Cebin parlaması
   const g=c.createLinearGradient(a,18,b,144);g.addColorStop(0,'#ffffff26');g.addColorStop(.3,'#ffffff05');g.addColorStop(.62,'#ffffff1c');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(a,18,b-a,126)
   c.restore()
  })
 })
 map.anisotropy=8
 const board=mat(0xffffff,.84,{map}),paper=mat(0xe9e0ca,.95,{map:texture(128,256,(c,w,h)=>{
  c.fillStyle='#d9ceb0';c.fillRect(0,0,w,h)
  for(let x=0;x<w;){const s=1+r()*2.4,v=r();c.fillStyle=v<.4?`rgba(70,56,36,${.12+r()*.3})`:v<.47?['#7f9db0a0','#c9a24aa0','#b9685ca0'][Math.floor(r()*3)]:`rgba(255,250,236,${r()*.4})`;c.fillRect(x,0,s,h);x+=s+r()}
 })}),inside=mat(0x2c2a27,.95)
 // Atlasta bir bölge: a,b boy boyunca; v0,v1 satır içinde piksel
 const patch=(g,n,at)=>{
  const p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++){const [u,v]=at(p.getX(i),p.getY(i),p.getZ(i));uv.setXY(i,u,1-(n*rowH+v)/CH)}
  return g
 }
 // Köşesi yumuşak mukavva levha
 function card(w,h,d,e=.0011){
  const s=new T.Shape(),a=w/2-e,b=h/2-e;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.lineTo(-a,-b)
  return new T.ExtrudeGeometry(s,{depth:d-2*e,bevelSize:e,bevelThickness:e,bevelSegments:2}).translate(0,0,-d/2+e)
 }
 let x=x0
 ROW.forEach(([,,w,,full,out,lean],n)=>{
  // Yatan klasör alt köşesinin üstünde döner, üst köşesiyle komşusuna yaslanır.
  const tilt=lean?H*sin(-lean):0;x+=tilt
  const cx=x+w/2;x+=w+.0012
  contact(cx,z+out,w+.05,D+.07,y+.0012)
  const parts=[],keep=(g,m,a=0,b=0,c=0)=>{g.translate(a,b,c);parts.push([g,m])}
  const half=w/2-WALL/2,top=(yy)=>(yy+H/2)/H
  for(const s of [-1,1]){
   const g=patch(card(WALL,H,D-.004),n,(px,py,pz)=>[.02+.96*top(py),172+(rowH-176)*(.5-s*pz/D)])
   // Kapak uzun yıllar ayakta: orta yeri hafif şişmiş
   const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+s*.0006)
   keep(g,board,s*half,H/2,-.002)
  }
  keep(patch(card(w-.001,H,WALL),n,(px,py)=>[top(py),80+px/w*156]),board,0,H/2,D/2-WALL/2)
  // Parmak deliği: madeni bilezik, içi karanlık
  const hole=.070
  keep(new T.TorusGeometry(.0125,.0019,8,32),steel,0,hole,D/2+.0004);keep(new T.CircleGeometry(.0116,28),inside,0,hole,D/2+.0006)
  // Alt köşebentler ve cebin dikişi
  for(const s of [-1,1]){
   keep(new T.BoxGeometry(.0012,.0085,D-.012),steel,s*(w/2+.0002),.0043,0)
   keep(new T.BoxGeometry(.0085,.0012,.012),steel,s*(w/2-.0042),.0006,D/2-.006)
  }
  // Kâğıt tomarı: üstü düz değil, birkaç ayraç dışarı taşar.
  const sheets=(w-2*WALL-.004)*full,ph=.292,left=-w/2+WALL+.001
  {
   const g=new T.BoxGeometry(sheets,ph,D-.044,26,1,10),p=g.attributes.position,uv=g.attributes.uv,q=n*7.3
   for(let i=0;i<p.count;i++){
    const u=p.getX(i)/sheets+.5,t=p.getZ(i)
    if(p.getY(i)>0)p.setY(i,p.getY(i)+.0005*sin(u*37+q)+.0004*sin(u*83+t*30)+.0005*sin(t*60+q))
    if(abs(t)>D/2-.03)p.setZ(i,t+.0006*sin(u*51+q)*Math.sign(t))
    uv.setXY(i,u,.5+t)
   }
   g.computeVertexNormals();keep(g,paper,left+sheets/2,ph/2+.004,-.006)
  }
  for(let i=0;i<4;i++){
   const g=new T.BoxGeometry(.0007,.011+r()*.006,.030),u=(i+.6+r()*.5)/5
   keep(g,[paper,inside,paper,steel][i],left+sheets*u,ph+.007,D/2-.075-i*.046)
  }
  // Kollu mekanizma: iki kemer, baskı çubuğu ve kol
  for(const s of [-.04,.04]){
   const arc=new T.CatmullRomCurve3([[left+.004,ph-.03,s],[left+.004,ph+.004,s],[left+sheets*.3,ph+.0125,s],[left+sheets*.72,ph+.0110,s],[left+sheets*.9,ph-.004,s]].map(q=>new T.Vector3(...q)))
   keep(new T.TubeGeometry(arc,22,.0016,7),steel)
  }
  keep(new T.BoxGeometry(max(.02,sheets*.7),.0012,.0065),steel,left+sheets*.5,ph+.0032,-.058)
  for(const [g,m] of parts){
   if(m!==board&&!g.attributes.normal)g.computeVertexNormals()
   g.rotateZ(-lean).translate(0,0,out)
   // Kendi tabanına oturt
   add(m===board?toCreasedNormals(g,.5):g,m,cx+(lean?-w/2*(1-cos(lean)):0),y+(lean?w/2*sin(-lean):0),z)
  }
 })
 return x
}
