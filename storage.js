import * as T from 'three'
import {upholstery} from './upholstery.js'

// Plak sandığı ve evrak dolabının sac gövdesi.
const pi=Math.PI,{sin,cos}=Math
export function recordCrate(k,images){
 const {add,box,mat,art,texture,wood,ivory,accent,dark,steel}=k,{soft}=upholstery(k)
 const pine=wood.clone();pine.onBeforeCompile=wood.onBeforeCompile;pine.customProgramCacheKey=wood.customProgramCacheKey;pine.color.setRGB(1.35,.93,.55)
 const W=.44,D=.46,H=.262,Y=.045
 const nail=(x,y,z,rx,rz)=>add(new T.CylinderGeometry(.0036,.0036,.0016,10),steel,x,y,z,rx,0,rz)
 // Baş tahtaları: tutamak oyuğu gerçekten açık
 for(const s of [-1,1]){
  const p=new T.Shape();p.moveTo(-D/2,0);p.lineTo(D/2,0);p.lineTo(D/2,H);p.lineTo(-D/2,H);p.lineTo(-D/2,0)
  const o=new T.Path();o.moveTo(-.05,H-.075);o.lineTo(.05,H-.075);o.absarc(.05,H-.058,.017,-pi/2,pi/2,false);o.lineTo(-.05,H-.041);o.absarc(-.05,H-.058,.017,pi/2,pi*1.5,false);p.holes.push(o)
  const g=new T.ExtrudeGeometry(p,{depth:.012,bevelThickness:.0025,bevelSize:.0025,bevelOffset:-.0025,bevelSegments:2}),uv=g.attributes.uv,q=g.attributes.position
  for(let i=0;i<uv.count;i++)uv.setXY(i,(q.getY(i)+q.getZ(i))/.9+s*.23,q.getX(i)/.9+s*.4)
  add(g.translate(0,0,-.006).rotateY(pi/2),pine,s*(W/2-.012),Y,0)
  // Önde ve arkada dörder çıta, köşelerde üçgen takoz
  for(const [i,h] of [.054,.05,.056,.046].entries()){
   const y=Y+.031+i*.0645,z=s*(D/2+.0062)
   soft(pine,[.0015*sin(i*4+s),y,z,0,0,.004*sin(i*3+s*2)],W,h,.0115,{r:.0028,grain:'x',tile:.9,cell:.12,seed:i*1.7+s})
   for(const e of [-1,1])for(const u of [-.013,.014])nail(e*(W/2-.013+.002*sin(i*5+u*90)),y+u,z+s*.006,s*pi/2,0)
  }
  for(const e of [-1,1])soft(pine,[e*(W/2-.034),Y+H/2,s*(D/2-.016)],.026,H-.012,.026,{r:.004,tile:.9,cell:.1,seed:e+s*3})
 }
 for(let i=0;i<5;i++)soft(pine,[0,Y+.008,-D/2+.05+i*.09],W-.03,.012,.078,{r:.003,grain:'x',tile:.9,cell:.14,seed:i*2.1})
 for(const s of [-1,1])soft(pine,[0,Y-.022,s*.15],W-.02,.044,.036,{r:.004,grain:'x',tile:.9,cell:.14,seed:s*3})
 // Şablon damgası
 const stamp=mat(0xffffff,.95,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,map:texture(512,96,c=>{
  c.clearRect(0,0,512,96);c.fillStyle='#2b140cd8';c.font='bold 78px Arial';c.textAlign='center';c.fillText('PLAK  33⅓',256,76)
  c.globalCompositeOperation='destination-out';for(let i=0;i<260;i++){c.beginPath();c.arc(i*97%512,i*57%96,.6+i%4,0,7);c.fill()}
 })})
 add(new T.PlaneGeometry(.23,.043),stamp,0,Y+.161,D/2+.0123)
 // Kapaklar: her birinin sırtı, ağzı ve ön yüzü ayrı; kimi kapaktan plağın kenarı taşar
 const covers=[['#1f4d57','#e8c274'],['#c9672a','#2a1710'],['#d9c79a','#7a2416'],['#5c1f2b','#e6cf9e'],['#38452b','#dcb15e']].map(([a,b],i)=>art(texture(256,256,c=>{
  c.fillStyle=a;c.fillRect(0,0,256,256);c.strokeStyle=c.fillStyle=b
  for(let j=0;j<7;j++){c.lineWidth=5;c.beginPath();i%2?c.arc(128,150,14+j*15,0,7):c.rect(28+j*13,60+j*13,200-j*26,170-j*26);c.stroke()}
  c.font='bold 30px Georgia';c.textAlign='center';c.fillText(['Boğaz','Dönüş','Akşam','Hasret','Yol'][i],128,40)
  for(let j=0;j<300;j++){c.fillStyle=j%2?'#00000018':'#ffffff14';c.fillRect(j*61%256,j*37%256,3,2)}
 }),.08))
 const tones=[ivory,accent,mat(0x274a50,.8),mat(0x7a5430,.8),mat(0xb7a27a,.85),mat(0x34231c,.8)],vinyl=mat(0x0c0b0c,.3,{envMap:k.patina.envMap,envMapIntensity:.4}),S=.315,N=17
 for(let i=0;i<N;i++){
  const z=-D/2+.055+i*.0212,lean=i<N-2?-.17+.013*i:.03,x=.012*sin(i*2.3),y=Y+.016,turn=.02*sin(i*1.7)
  k.place(x,z,turn,()=>{
   const up=S/2+.002*sin(i*5),c=cos(lean),s=sin(lean),at=(u,v,w)=>[u,y+v*c-w*s,v*s+w*c]
   const slab=new T.BoxGeometry(S,S,.0042+.0012*(i%3),1,1,1);add(slab,tones[(i*5+2)%6],...at(0,up,0),lean)
   if(i%4===1)add(new T.CylinderGeometry(.151,.151,.0018,56).rotateX(pi/2),vinyl,...at(.004,up+.031,0),lean)
   if(i%4===1)for(const e of [-1,1])add(new T.BoxGeometry(S,S,.0012),tones[(i*5+2)%6],...at(0,up,e*.0029),lean)
   add(new T.PlaneGeometry(S-.004,S-.004),i===N-1?art(images.album):i===N-3?art(images.back):covers[i%5],...at(0,up,.0042),lean)
  })
  // Harf ayraçları
  if(i===4||i===10)k.place(0,z+.0105,0,()=>{
   add(new T.BoxGeometry(S+.004,.31,.0016),mat(0xa98d5c,.95),0,Y+.17,0,-.1)
   const tab=mat(0xd9c69a,.9,{map:texture(128,64,c=>{c.fillStyle='#e4d3a8';c.fillRect(0,0,128,64);c.fillStyle='#6c1f12';c.font='bold 44px Georgia';c.textAlign='center';c.fillText(i===4?'A – G':'H – R',64,48)})})
   add(new T.BoxGeometry(.07,.034,.0018),tab,i===4?-.09:.07,Y+.336,-.0165,-.1)
  })
 }
 for(const s of [-1,1])for(const e of [-1,1])add(new T.CylinderGeometry(.014,.016,.005,16),dark,s*.17,.0025,e*.15)
 // Eski sandığın doku payı
 for(let i=0;i<15;i++)k.rnd()
}

// Çekmeceler period-furniture.js'te; burada bükme sac gövde, baza ve yanlardaki yılların izi var.
export function cabinetShell(k,u){
 const {add,dark,mat,texture}=k,{soft}=upholstery(k),paint=k.enamel(0x7d7b6e,.38,.52)
 soft(dark,[u,.024,.375],.6,.048,.54,{r:.003,cell:.3})
 soft(paint,[u,.81,.382],.631,1.53,.574,{r:.009,cell:.2})
 soft(paint,[u,1.5735,.386],.637,.014,.59,{r:.0055,cell:.3})
 for(const s of [-1,1]){
  // Presle bastırılmış pano ve arka kıvrım
  for(const [y,h] of [[.46,.62],[1.15,.62]])soft(paint,[u+s*.3155,y,.372],.006,h,.42,{r:.0028,cell:.3})
  add(new T.BoxGeometry(.003,1.5,.004),dark,u+s*.3158,.81,.112)
  const wear=mat(0xffffff,.92,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,map:texture(384,1024,c=>{
   c.clearRect(0,0,384,1024);let n=77+s;const r=()=>(n=Math.imul(n,48271)>>>0)/4294967296
   // Tabandan yükselen pas, kenardan sızan akıntı, taşınırken alınmış çizikler
   for(let i=0;i<420;i++){const y=1024-r()**2.4*300,x=r()*384;c.fillStyle=['#5e2c10','#7b3f17','#3a1c0c'][i%3]+(i%4?'38':'78');c.beginPath();c.ellipse(x,y,2+r()*13,2+r()*7,r()*3,0,7);c.fill()}
   for(let i=0;i<26;i++){const x=r()*384,y=r()*760,l=50+r()*220,g=c.createLinearGradient(0,y,0,y+l);g.addColorStop(0,'#6a351455');g.addColorStop(1,'#6a351400');c.fillStyle=g;c.fillRect(x,y,1.5+r()*5,l)}
   c.lineCap='round';for(let i=0;i<34;i++){const x=r()*384,y=r()*1024,a=(r()-.5)*1.1,l=20+r()*130;c.strokeStyle=i%3?'#c9c4b040':'#2a221a66';c.lineWidth=.7+r()*1.4;c.beginPath();c.moveTo(x,y);c.lineTo(x+cos(a)*l,y+sin(a)*l);c.stroke()}
   const g=c.createLinearGradient(0,0,0,1024);g.addColorStop(0,'#1a150e30');g.addColorStop(.12,'#1a150e00');g.addColorStop(.8,'#1a150e00');g.addColorStop(1,'#1a150e90');c.fillStyle=g;c.fillRect(0,0,384,1024)
  })})
  add(new T.PlaneGeometry(.56,1.5),wear,u+s*.3192,.81,.382,0,s*pi/2)
 }
}
