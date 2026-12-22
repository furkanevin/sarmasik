import * as T from 'three'

const pi=Math.PI

// Üç gövdeli dracaena. Yaprak rozetleri gövdelerin ucundan çıkar, alttakiler sarkıp kurur.
export function dracaena(k,x,z,h,seed=1){
 const {add,lathe,tube,ball,block,contact}=k
 let n=seed*7919
 const r=()=>(n=Math.imul(n,48271)>>>0)/4294967296
 block(x,z,.4,.4);contact(x,z,.8,.78)
 k.leaf??=k.mat(0xb3b09a,.58,{side:T.DoubleSide,vertexColors:true,envMap:k.patina.envMap,envMapIntensity:.14,map:k.texture(128,512,(c,w,q)=>{
  c.fillStyle='#a3b87b';c.fillRect(0,0,w,q)
  for(let i=0;i<w;i+=2){c.fillStyle=i%6?'#5d773f55':'#dbe3ac3c';c.fillRect(i,0,1.3,q)}
  for(const u of [0,w-15]){c.fillStyle='#d9d59a77';c.fillRect(u,0,15,q)}
  const mid=c.createLinearGradient(w/2-12,0,w/2+12,0)
  mid.addColorStop(0,'#4b632c00');mid.addColorStop(.4,'#435c2899');mid.addColorStop(.5,'#e3e6b1aa');mid.addColorStop(.6,'#435c2899');mid.addColorStop(1,'#4b632c00')
  c.fillStyle=mid;c.fillRect(0,0,w,q)
  for(let i=0;i<260;i++){c.fillStyle='#594d2430';c.beginPath();c.arc(i*47%w,i*131%q,.7+i%3,0,7);c.fill()}
 })})
 const cane=k.cane??=k.mat(0xffffff,.92,{map:k.texture(64,512,(c,w,q)=>{
  c.fillStyle='#8b7654';c.fillRect(0,0,w,q)
  for(let y=0;y<q;y+=13){c.fillStyle='#4a3a26aa';c.fillRect(0,y+3*Math.sin(y),w,2.5);c.fillStyle='#b8a27a66';c.fillRect(0,y+4+3*Math.sin(y),w,2)}
 })})
 const pot=k.pot??=k.mat(k.vintage?0xa5441f:k.nineties?0x47656b:0x7d7a6d,.82,{map:k.plaster.map,bumpMap:k.plaster.map,bumpScale:.012})
 const soil=k.soil??=k.mat(0x3a2b1f,1,{map:k.plaster.map,bumpMap:k.plaster.map,bumpScale:.03})
 // Dökme saksı, tabak ve kenarda biraz aşağıda kalan toprak.
 lathe(pot,x,0,z,[[0,.003],[.158,.003],[.176,.022],[.181,.03],[.176,.032],[.156,.012],[0,.011]],0,48)
 lathe(pot,x,.012,z,[[0,0],[.113,0],[.119,.006],[.126,.05],[.168,.262],[.171,.266],[.187,.268],[.192,.274],[.194,.318],[.19,.326],[.18,.327],[.174,.32],[.168,.28]],0,56)
 lathe(soil,x,0,z,[[.171,.29],[.12,.302],[.05,.309],[0,.306]],0,32)
 for(let i=0;i<26;i++){
  const a=r()*2*pi,d=.03+r()*.125
  ball(soil,x+d*Math.sin(a),.304,z+d*Math.cos(a),.006+.009*r(),.006,.007+.006*r())
 }
 function strap(o,a,up,len,w,droop,tint){
  const g=new T.PlaneGeometry(1,1,4,12),p=g.attributes.position,col=[]
  const s=Math.sin(a),c=Math.cos(a),bend=(r()-.5)*.16
  for(let i=0;i<p.count;i++){
   const t=p.getY(i)+.5,u=p.getX(i)*2
   const half=w*Math.pow(Math.sin(pi*Math.min(1,.13+t*.87)),.62)*(t>.985?.03:1)
   const out=len*(Math.cos(up)*t+.1*droop*t*t),rise=len*(Math.sin(up)*t-droop*t*t)
   const side=u*half+bend*len*t*t
   p.setXYZ(i,o[0]+s*out+c*side,o[1]+rise+Math.abs(u)*half*.42,o[2]+c*out-s*side)
   const q=(.62+.38*t)*(tint[3]&&t>.72?1.15:1)
   const dry=tint[3]?Math.max(0,t*1.7-.55):Math.max(0,t*7-6.4)
   col.push(q*(tint[0]+(.62-tint[0])*Math.min(1,dry)),q*(tint[1]+(.4-tint[1])*Math.min(1,dry)),q*(tint[2]+(.2-tint[2])*Math.min(1,dry)))
  }
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.computeVertexNormals();add(g,k.leaf)
 }
 for(const [i,f] of [.33,.54,.75].entries()){
  const a=seed+i*2.2,d=.055,top=h*f,lean=.05+.035*i
  const bx=x+d*Math.sin(a),bz=z+d*Math.cos(a),tx=bx+lean*Math.sin(a),tz=bz+lean*Math.cos(a)
  tube(cane,[[bx,.28,bz],[bx+lean*.1,.3+(top-.3)*.45,bz],[tx,top,tz]],.019-.003*i,14)
  const leaves=26
  for(let j=0;j<leaves;j++){
   const old=j/leaves,dry=j>leaves-4
   const g=.5+.26*r()
   strap([tx,top+.03-old*.11,tz],j*2.4+r()*.4,1.42-1.18*old+.12*r(),(.24+.2*Math.sin(pi*(.2+old*.75))+.05*r())*(h/2),.019+.007*r(),
    .16+.66*old+.1*r(),dry?[.62,.49,.23,1]:[g*.62,g,g*.4,0])
  }
 }
}

// Raya halkayla asılan, kenarda kordonla toplanan tül. Kordon kanadı gerçekten sarar.
export function sheers(k,half){
 const {add,tube,ball,torus,lathe}=k
 const rod=2.5,depth=.158
 const brass=k.brass,cord=k.mat(0xa5662b,.86)
 const cloth=k.mat(0xd9c49b,.93,{transparent:true,vertexColors:true,side:T.DoubleSide,depthWrite:false,map:k.texture(1024,512,(c,w,h)=>{
  c.clearRect(0,0,w,h)
  c.fillStyle='#dccaa4b8';c.fillRect(0,0,w,h)
  // Örgünün delikleri ve etekteki dolu çiçek şeridi.
  c.globalCompositeOperation='destination-out'
  c.fillStyle='#00000066'
  for(let y=0;y<h*.86;y+=6)for(let x=y/6%2*3;x<w;x+=6)c.fillRect(x,y,3.2,3.2)
  c.globalCompositeOperation='source-over'
  c.fillStyle='#ead9b3f2';c.fillRect(0,h*.86,w,3);c.fillRect(0,h-11,w,11)
  for(let x=20;x<w;x+=41)for(let j=0;j<6;j++){
   c.beginPath();c.ellipse(x+9*Math.cos(j*1.047),h*.925+9*Math.sin(j*1.047),6.5,3.4,j*1.047,0,7);c.fill()
  }
 })})
 add(new T.CylinderGeometry(.011,.011,2*half-.12,14),brass,0,rod,depth,0,0,pi/2)
 const knob=[[.011,-.004],[.02,0],[.02,.006],[.013,.01],[.022,.02],[.024,.03],[.016,.043],[0,.049]].map(p=>new T.Vector2(...p))
 for(const s of [-1,1])add(new T.LatheGeometry(knob,20),brass,s*(half-.062),rod,depth,0,0,-s*pi/2)
 for(const u of [-half+.09,-1.2,1.2,half-.09]){
  tube(brass,[[u,rod-.05,.03],[u,rod-.034,.09],[u,rod-.014,depth]],.006,10)
  ball(brass,u,rod-.05,.034,.02,.02,.008)
 }
 const tie=1.14,outer=half-.1,waist=.125
 // Satırlar kordonun çevresinde sıklaşır, boğum köşeli durmaz.
 const knot=(rod-.03-tie)/(rod-.06)
 const row=t=>t<.5?knot*(1-(1-2*t)**1.8):knot+(1-knot)*(2*t-1)**1.8
 const deep=depth+.035,mid=outer-.03-waist/2,rx=waist/2+.0035,rz=.0265
 for(const s of [-1,1]){
  const at=(q,t)=>{
   const y=rod-.03-t*(rod-.06),d=y-tie,near=Math.exp(-d*d/.0011)
   // Kordon kumaşı boğar, kumaş hemen altında ve üstünde şişer.
   const swell=.075*(1-near),wide=waist+swell+(d>0?.84*(1-Math.exp(-d*d/.24)):.2*-d)
   const pull=Math.exp(-d*d/(d>0?.2:1.1)),wave=q*2*pi*11+.5*Math.sin(3*t)*(1-near)
   const oval=Math.sqrt(Math.max(0,1-(2*q-1)**2)),amp=.024+.014*(1-pull)+.012*Math.exp(-((Math.abs(d)-.06)**2)/.0016)
   const x=outer-.03*pull-wide*q+.5*swell*pull
   return [s*x,y,depth+.035*pull+amp*(oval*pull+1-pull)*Math.sin(wave)+.009*Math.sin(2.1*wave)*(1-pull),.5+.5*Math.sin(wave)]
  }
  const g=new T.PlaneGeometry(1,1,132,56),p=g.attributes.position,uv=g.attributes.uv,tone=[]
  for(let i=0;i<p.count;i++){
   const q=p.getX(i)+.5,t=row(.5-p.getY(i)),[a,b,c,open]=at(q,t),f=.5+.5*open
   p.setXYZ(i,a,b,c);uv.setXY(i,q*1.9,1-t)
   // Kıvrım dipleri gölgede kalır. Toplandığı yerde kumaş kat kat biner,
   // ışığı daha az geçirir.
   tone.push(f,f*.97,f*.92,.56+.44*Math.exp(-((p.getY(i)-tie)**2)/.05))
  }
  g.setAttribute('color',new T.Float32BufferAttribute(tone,4))
  // Saydam kıvrımlar sütun sütun çizilir. Satır sırası, kumaşta yatay izler bırakıyordu.
  const order=[]
  for(let i=0;i<132;i++)for(let j=0;j<56;j++){
   const n=j*133+i
   order.push(n,n+133,n+1,n+133,n+134,n+1)
  }
  g.setIndex(order)
  g.computeVertexNormals();add(g,cloth)
  for(let i=0;i<9;i++){
   const [x]=at((i+.25)/9,0)
   torus(brass,x,rod-.004,depth,.0165,.0018,0)
  }
  // Boğumun ölçüsünde üç sarım. Uçları yan duvardaki kancaya takılır.
  for(let j=-1;j<=1;j++){
   const ring=Array.from({length:24},(_,i)=>{const a=i*pi/12;return new T.Vector3(s*mid+rx*Math.cos(a),tie+j*.0102+.0025*Math.sin(a+j),deep+rz*Math.sin(a))})
   add(new T.TubeGeometry(new T.CatmullRomCurve3(ring,true),48,.0056,8,true),cord)
  }
  const hx=s*3.6,hy=tie+.034
  add(new T.LatheGeometry([[0,0],[.021,0],[.021,.003],[.015,.006],[.007,.008],[.006,.036],[.012,.039],[.013,.044],[.009,.049],[0,.05]].map(p=>new T.Vector2(...p)),20),brass,hx,hy,deep,0,0,s*pi/2)
  for(const f of [-1,1])tube(cord,[[s*(mid+rx*.72),tie+.004,deep+f*rz*.7],[s*(mid+rx+.02),tie+.012,deep+f*.016],[s*3.545,hy-.003,deep+f*.009],[s*3.572,hy+.004,deep+f*.0085],[s*3.5745,hy+.0105,deep]],.0048,20)
  // Önde düğüm ve püskül.
  const tx=s*(mid-.012),tz=deep+rz+.007
  ball(cord,tx,tie-.002,tz,.0125,.0145,.009)
  tube(cord,[[tx,tie-.008,tz],[tx+s*.004,tie-.05,tz+.006],[tx+s*.002,tie-.1,tz+.006]],.0042,10)
  lathe(cord,tx+s*.002,tie-.1,tz+.006,[[.005,.004],[.013,-.002],[.015,-.013],[.011,-.024],[.008,-.027]],0,16)
  for(let j=0;j<16;j++){
   const e=j*pi/8,c=tx+s*.002,z=tz+.006
   tube(cord,[[c+.007*Math.sin(e),tie-.125,z+.007*Math.cos(e)],[c+.014*Math.sin(e),tie-.162,z+.014*Math.cos(e)],[c+.015*Math.sin(e),tie-.218,z+.015*Math.cos(e)]],.0025,4)
  }
 }
}

// Halının içine çekilen su: önce ıslak hale, ortada ince ve kırık yansımalı birikinti.
export function puddle(k,x,z,w,d,normalMap){
 const blob=(blur,grow,fill)=>k.texture(512,512,c=>{
  c.clearRect(0,0,512,512);c.filter='blur('+blur+'px)';c.fillStyle=fill
  c.beginPath()
  for(let i=0;i<=120;i++){
   const a=i*pi/60,r=(150+25*Math.sin(3*a+1)+17*Math.cos(5*a)+8*Math.sin(9*a+2)+4*Math.sin(17*a))*grow
   c.lineTo(256+r*Math.cos(a)*(1+.12*Math.sin(a)),256+r*Math.sin(a))
  }
  c.fill()
  for(const [u,v,r] of [[78,372,24],[420,112,19],[96,122,13],[437,396,28]]){c.beginPath();c.ellipse(u,v,r*grow,r*.8*grow,1,0,7);c.fill()}
  c.filter='none'
 })
 const damp=k.mat(0x100e07,1,{transparent:true,depthWrite:false,map:blob(20,1.2,'#ffffffb0')})
 const water=k.mat(0x20271f,.13,{transparent:true,depthWrite:false,opacity:.74,map:blob(5,.97,'#ffffff'),envMap:k.patina.envMap,envMapIntensity:.42,
  normalMap,normalScale:new T.Vector2(.16,.16)})
 for(const [m,y] of [[damp,.005],[water,.008]])k.add(new T.PlaneGeometry(w,d),m,x,y,z,-pi/2)
}
