import * as T from 'three'

// Durmuş duvar saatleri (1. bulmaca). Kadran kâğıdı kasanın dibinde, kollar onun önünde ayrı
// parçalardır; üstlerinde bombeli cam. Her on yılın kasası alet kutusundaki kadranla aynı malzeme.
// Yerel eksen: duvar z=0, saat odaya (+z) bakar.
const pi=Math.PI,{sin,cos,hypot}=Math

// Keskin kenarda ayrı, yuvarlak yerde ortak normal. Profil: [yarıçap, z], arkadan öne.
function turned(profile,n=72){
 const pos=[],nor=[],uv=[],ix=[],edge=profile.slice(1).map((b,i)=>{const a=profile[i],l=hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[1]-a[1])/l,(a[0]-b[0])/l]})
 const join=(a,b)=>a&&b&&a[0]*b[0]+a[1]*b[1]>.72
 edge.forEach((e,i)=>{
  const base=pos.length/3
  for(const j of [0,1]){
   const o=edge[i+(j?1:-1)],m=join(e,o)?[e[0]+o[0],e[1]+o[1]]:e,l=hypot(...m)||1,[r,z]=profile[i+j]
   for(let s=0;s<=n;s++){const a=s/n*2*pi;pos.push(r*cos(a),r*sin(a),z);nor.push(m[0]/l*cos(a),m[0]/l*sin(a),m[1]/l);uv.push(s/n*4,(r+z)*3)}
  }
  for(let s=0;s<n;s++){const a=base+s,b=a+n+1;ix.push(a,a+1,b+1,a,b+1,b)}
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
 return g
}
const round=(cx,cz,r,from,to,n=8)=>Array.from({length:n+1},(_,i)=>{const a=from+(to-from)*i/n;return [cx+r*cos(a),cz+r*sin(a)]})
// Saat 12 yönünde çizilen ince kol; turn saat yönünde.
function hand(points,z,turn,depth=.0022){
 const s=new T.Shape();points.forEach(([x,y,...c],i)=>i?c.length?s.quadraticCurveTo(x,y,...c):s.lineTo(x,y):s.moveTo(x,y))
 return new T.ExtrudeGeometry(s,{depth,bevelThickness:.0006,bevelSize:.0006,bevelSegments:1,curveSegments:8}).rotateZ(-turn).translate(0,0,z)
}
const mirror=p=>[...p,...p.slice().reverse().map(([x,y])=>[-x,y])]
const bar=(w,a,b,t=w)=>[[-w/2,a],[w/2,a],[t/2,b],[-t/2,b]]
const dome=(r,z,h)=>turned(Array.from({length:10},(_,i)=>{const t=1-i/9;return [Math.max(r*t,1e-4),z+h*(1-t*t)]}),56)

function dial(era,make){
 return make(768,768,c=>{
  const [ground,edge,ink]={1950:['#e6d3a6','#9c7541','#2a1a12'],1970:['#f3cf8c','#c98a45','#4c1c0b'],1990:['#dde2da','#a9b8b6','#182226'],2010:['#f4f3ec','#dad8d0','#1b1d1e']}[era]
  c.translate(384,384)
  const g=c.createRadialGradient(-30,-40,60,0,0,384);g.addColorStop(0,ground);g.addColorStop(.8,ground);g.addColorStop(1,edge)
  c.fillStyle=g;c.fillRect(-384,-384,768,768)
  // Yılların lekesi: camın altına sızmış nem ve toz
  let n=era;const r=()=>(n=Math.imul(n,48271)>>>0)/4294967296
  for(let i=0;i<(era===2010?500:2200);i++){const a=r()*7,q=370*Math.sqrt(r());c.fillStyle=i%3?'#5a34140f':'#ffffff18';c.beginPath();c.arc(cos(a)*q,sin(a)*q,1+r()*4,0,7);c.fill()}
  if(era<1980)for(let i=0;i<5;i++){const a=.6+r()*2,q=250+r()*90,s=30+r()*70,h=c.createRadialGradient(cos(a)*q,sin(a)*q,s*.5,cos(a)*q,sin(a)*q,s);h.addColorStop(0,'#6b431a10');h.addColorStop(.85,'#6b431a30');h.addColorStop(1,'#6b431a00');c.fillStyle=h;c.fillRect(-384,-384,768,768)}
  c.fillStyle=c.strokeStyle=ink;c.textAlign='center';c.textBaseline='middle'
  if(era===1950){c.lineWidth=2.5;for(const q of [350,322]){c.beginPath();c.arc(0,0,q,0,7);c.stroke()}c.lineWidth=1.5;c.beginPath();c.arc(0,0,170,0,7);c.stroke()}
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*pi/30);const five=i%5===0
   if(era===1950)five?c.fillRect(-4,-350,8,28):c.fillRect(-1.2,-350,2.4,28)
   else if(era===1970)five||(c.beginPath(),c.arc(0,-345,3.4,0,7),c.fill())
   else five&&era===2010||c.fillRect(five?-4:-1.4,-352,five?8:2.8,five?36:20)
   c.restore()
  }
  c.font={1950:'bold 74px Georgia',1970:'bold 66px Georgia',1990:'bold 66px Arial',2010:'300 70px Arial'}[era]
  for(let i=1;i<=12;i++){if(era===2010&&i%3)continue;const a=i*pi/6,q=era===2010?252:262;c.fillText(i,sin(a)*q,-cos(a)*q+3)}
  c.font=era===1950?'italic 27px Georgia':'24px Arial';c.fillText({1950:'İstanbul',1970:'GÜNEŞ',1990:'QUARTZ',2010:''}[era],0,era===1950?118:112)
 })
}

// Çerçeve renkleri layout.js'teki CLOCKS'tan gelir. Dönen liste: [geometri, malzeme].
export function wallClock(era,{hour,rim,rough,metal},{solid,canvasMap}){
 const paper=dial(era,(w,h,d)=>canvasMap(w,h,d,false))
 const shell=solid(rim,rough,{metalness:metal}),face=solid(0xffffff,.72,{map:paper,emissive:0xffffff,emissiveMap:paper,emissiveIntensity:.05})
 const brass=solid(0xc79a4e,.38,{metalness:.15}),steel=solid(0xa9adab,.35,{metalness:.2}),black=solid(0x15130f,.42),red=solid(0x9c2416,.45),wood=solid(0x5b2c17,.5),pale=solid(0xdfe3d6,.5)
 // Yalnız yansımayı ekler: cam görünmez, üstündeki ışık görünür.
 const glass=solid(0x000000,.035,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const list=[],put=(m,...gs)=>{for(const g of gs)list.push([g,m])},t=hour*pi/6
 const plate=(r,z)=>new T.CircleGeometry(r,64).translate(0,0,z),hub=(m,r,z,h)=>put(m,turned([[r,z],[r,z+h*.6],[r*.7,z+h],[1e-4,z+h*1.08]],24))
 if(era===1950){
  // Bakalit: iki kademeli, tornadan çıkmış gibi yumuşak dönen kasa
  put(shell,turned([[.186,0],[.2,.004],...round(.192,.021,.0165,-.5,1.3),[.186,.041],[.186,.045],...round(.176,.05,.0115,-.2,1.9),[.1655,.055],[.1655,.03]]))
  put(brass,turned([[.1662,.05],[.1662,.0585],...round(.1632,.0588,.003,0,pi),[.1602,.04]]));put(face,plate(.166,.034))
  const spade=(l,w)=>mirror([[w*.45,-l*.2],[w*.3,-l*.06],[w*.55,0],[w*.32,l*.1],[w*.3,l*.55],[w*1.5,l*.68],[w*.5,l*.8],[w*.12,l]])
  put(black,hand(spade(.096,.0105),.041,t),hand(spade(.142,.0085),.0455,0));hub(brass,.0085,.036,.018);put(glass,dome(.161,.0565,.017))
 }else if(era===1970){
  // Turuncu kalıp plastik; çevresinde pirinç çubuklu, ahşap toplu ışınlar
  for(let i=0;i<24;i++){
   const long=i%2===0,a=i*pi/12,l=long?.288:.246
   put(brass,new T.CylinderGeometry(long?.0042:.0032,.0062,l-.17,10).translate(0,(l+.17)/2,0).rotateZ(-a).translate(0,0,.018))
   put(long?wood:brass,new T.SphereGeometry(long?.0165:.0085,18,12).scale(1,1,.82).translate(sin(a)*l,cos(a)*l,.018))
  }
  put(shell,turned([[.18,0],[.192,.004],...round(.178,.03,.0245,-.75,1.75,14),[.168,.05],[.168,.026]]))
  put(brass,turned([[.169,.045],[.1705,.054],...round(.1665,.054,.0035,0,pi),[.163,.036]]));put(face,plate(.168,.031))
  for(let i=0;i<12;i++)put(brass,new T.BoxGeometry(i%3?.0045:.0085,.014,.004).translate(0,.1505,.033).rotateZ(-i*pi/6))
  const leaf=(l,w)=>mirror([[w*.4,-l*.18],[w*.45,0],[w,l*.55],[w*.25,l]])
  put(wood,hand(leaf(.092,.0085),.039,t),hand(leaf(.138,.0068),.0435,0));hub(brass,.0105,.034,.018);put(glass,dome(.1635,.053,.016))
 }else if(era===1990){
  // Ofis saati: gri plastik, kademeli çıta, düz cam
  put(shell,turned([[.196,0],[.2035,.003],[.2045,.03],...round(.1985,.0365,.006,0,1.45,5),[.187,.044],[.186,.0405],[.1795,.0395],[.176,.036],[.1735,.0355],[.1715,.018]]))
  put(face,plate(.172,.02));put(steel,turned([[.1745,.0355],[.174,.0385],[.1705,.0385],[.17,.03]]))
  put(black,hand(bar(.0125,-.024,.092,.009),.0245,t),hand(bar(.0095,-.03,.14,.0065),.028,0))
  put(pale,hand(bar(.0045,.03,.085),.0266,t,.0012),hand(bar(.0034,.03,.132),.0301,0,.0012))
  put(red,hand(bar(.0022,-.042,.15,.0014),.0325,0,.0012));hub(red,.0075,.02,.016);put(glass,new T.CircleGeometry(.171,48).translate(0,0,.0365))
 }else{
  // 2010'lar: ince dudaklı derin beyaz tas, kadran dipte kalır
  put(shell,turned([[.188,0],[.2,.004],[.2045,.05],...round(.2005,.0535,.0042,0,pi,8),[.1955,.05],[.1905,.0165]]));put(face,plate(.191,.018))
  for(let i=0;i<12;i++)put(black,new T.BoxGeometry(i%3?.005:.0075,i%3?.02:.03,.0028).translate(0,i%3?.165:.16,.0194).rotateZ(-i*pi/6))
  put(black,hand(bar(.011,-.022,.095),.0225,t),hand(bar(.0085,-.028,.148),.0262,0));put(red,hand(bar(.0022,-.045,.156,.0014),.0302,0,.0012));hub(red,.0072,.018,.0165)
  put(glass,new T.CircleGeometry(.1945,48).translate(0,0,.0475))
 }
 return list
}
