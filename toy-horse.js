import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as sound from './sound.js'

// B4'teki bavulların üstünde duran tekerlekli tahta at. Radyodaki haberde o gece evde olmayan
// çocuğun oyuncağı. Eline alan oyuncu onu hatırlar: çocuğun kendisidir, ama bunu kimse söylemez.
// Ölçüler santimetreyle çizilir, sonda metreye iner. At +x'e bakar; sol arka tekeri yoktur.
const PI=Math.PI,CM=.01,MID=.075 // elde dönerken ekseni gövdenin ortası
const random=seed=>()=>(seed=seed*16807%2147483647)/2147483647
const painted=(w,h,draw,color=true)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
// Çam: ince, dalgalı damar
function grain(x,w,h,r,base='#b98f5c'){
 x.fillStyle=base;x.fillRect(0,0,w,h)
 for(let i=0;i<h/3;i++){
  const y=r()*h,a=2+r()*5;x.strokeStyle=r()<.5?'#6f451f26':'#e2bd8630';x.lineWidth=.6+r()*2
  x.beginPath();for(let u=0;u<=w;u+=24)x.lineTo(u,y+a*Math.sin(u*.006+i));x.stroke()
 }
}
// Dökülen boya: kenarlarda ve elde tutulan yerlerde alttaki tahta görünür.
function chips(x,w,h,r,n,at){
 for(let i=0;i<n;i++){
  const [u,v]=at(),s=2+r()**3*22;x.fillStyle=['#a87d4c','#8a6238','#b98f5c'][i%3]
  x.beginPath();for(let k=0;k<9;k++){const a=k/9*2*PI,q=s*(.55+r()*.7);x.lineTo(u+Math.cos(a)*q*1.4,v+Math.sin(a)*q)}x.fill()
  x.strokeStyle='#2c1b0e55';x.lineWidth=1;x.stroke()
 }
}
function grime(x,w,h,r,n=500){
 for(let i=0;i<n;i++){x.fillStyle=i%3?'#24150a12':'#fff2d20c';x.beginPath();x.arc(r()*w,r()*h,1+r()**3*16,0,7);x.fill()}
}

// Gövdenin yandan kesimi: marangoz testeresinden çıkmış tek parça tahta.
function outline(){
 const s=new T.Shape();s.moveTo(-5.7,0);s.lineTo(-4,0)
 s.bezierCurveTo(-4.1,1.6,-4.2,2.4,-3.7,3.2);s.bezierCurveTo(-3.3,4.1,-2.6,4.5,-1.4,4.4)
 s.bezierCurveTo(.2,4.2,1.6,4.2,2.4,3.9);s.bezierCurveTo(3,3.2,2.9,1.6,2.8,0);s.lineTo(4.5,0)
 s.bezierCurveTo(4.3,1.6,4.3,2.9,4.6,4);s.bezierCurveTo(5.1,5.2,5.1,6.4,5.3,7.5)
 s.bezierCurveTo(5.4,8.2,5.8,8.6,6.3,8.4);s.bezierCurveTo(7,8.1,7.3,7.5,8,7.5);s.bezierCurveTo(8.8,7.5,9,8.3,8.6,8.9)
 s.bezierCurveTo(8,9.8,7.4,10.6,6.8,11.3);s.lineTo(6.7,12.7);s.bezierCurveTo(6.2,12.5,5.9,12.1,5.7,11.6)
 s.bezierCurveTo(4.3,11.4,3.3,10.4,2.7,9.2);s.bezierCurveTo(2.2,8.2,1.5,7.7,.4,7.4);s.bezierCurveTo(-1,7,-2.4,7.2,-3.6,7.7)
 s.bezierCurveTo(-5,8.1,-6.2,7.3,-6.3,6);s.bezierCurveTo(-6.4,4.7,-5.7,4,-5.9,2.9);s.bezierCurveTo(-6.1,1.9,-5.8,.9,-5.7,0)
 return s
}
const X0=-7,Y0=-.6,SPAN=17,TALL=14
function coat(){
 const r=random(1957),S=64,w=SPAN*S,h=TALL*S,px=x=>(x-X0)*S,py=y=>h-(y-Y0)*S
 return painted(w,h,x=>{
  grain(x,w,h,r)
  x.globalAlpha=.93;x.fillStyle='#cfc4a6';x.fillRect(0,0,w,h);x.globalAlpha=1
  // Bakla kırı: sağrıda sık, boyunda seyrek
  for(let i=0;i<120;i++){const u=-6+r()*11,v=4+r()*6;x.fillStyle='#7b766a38';x.beginPath();x.ellipse(px(u),py(v),8+r()*17,7+r()*13,r()*3,0,7);x.fill()}
  x.fillStyle='#2d2620';x.fillRect(0,py(.95),w,h)
  // Eyer ve kolan
  x.fillStyle='#8e2a20';x.beginPath();x.moveTo(px(-2.7),py(8));x.quadraticCurveTo(px(-2.7),py(5.3),px(-.6),py(5.2));x.quadraticCurveTo(px(1.5),py(5.3),px(1.6),py(8.4));x.fill()
  x.strokeStyle='#d0a13c';x.lineWidth=9;x.stroke();x.strokeStyle='#5b2419';x.lineWidth=20;x.beginPath();x.moveTo(px(-.6),py(5.2));x.lineTo(px(-.6),py(3.6));x.stroke()
  // Yular
  x.strokeStyle='#8e2a20';x.lineWidth=13;x.lineCap='round'
  for(const l of [[[6.9,11],[6.2,8.3]],[[8.2,9.5],[7.2,7.7]],[[6.6,9.4],[7.8,8.7]],[[6.3,8.6],[3.6,8],[1.5,7.9]]]){x.beginPath();l.forEach(([a,b])=>x.lineTo(px(a),py(b)));x.stroke()}
  x.fillStyle='#d0a13c';for(const [a,b] of [[6.6,9.4],[7.8,8.7]]){x.beginPath();x.arc(px(a),py(b),10,0,7);x.fill()}
  // Göz, burun, ağız
  x.fillStyle='#f0e8d2';x.beginPath();x.ellipse(px(6.95),py(10.1),19,14,.5,0,7);x.fill();x.fillStyle='#17110d';x.beginPath();x.arc(px(7),py(10.08),11,0,7);x.fill()
  x.fillStyle='#fff';x.beginPath();x.arc(px(7.06),py(10.16),3,0,7);x.fill();x.fillStyle='#4a2f28';x.beginPath();x.ellipse(px(8.45),py(8.65),8,5,-.6,0,7);x.fill()
  x.strokeStyle='#4a2f28';x.lineWidth=4;x.beginPath();x.moveTo(px(8.65),py(8.05));x.quadraticCurveTo(px(8.2),py(8.1),px(7.9),py(7.95));x.stroke()
  // Boya sırtta, burunda ve ayaklarda tutulmaktan gitmiş.
  const worn=[[-3.6,7.6],[.5,7.3],[8.6,8.6],[6.6,12.2],[-5.8,3],[4.5,2.4],[-5,.4],[3.6,.4],[3.2,10.2],[-6.2,6]]
  chips(x,w,h,r,150,()=>{const [a,b]=worn[Math.floor(r()*worn.length)];return [px(a+(r()-.5)*1.5),py(b+(r()-.5)*1.3)]})
  chips(x,w,h,r,45,()=>[r()*w,r()*h]);grime(x,w,h,r,900)
  x.strokeStyle='#3b271855';x.lineWidth=1.5;for(let i=0;i<34;i++){const a=r()*w,b=r()*h;x.beginPath();x.moveTo(a,b);x.lineTo(a+(r()-.5)*90,b+(r()-.5)*30);x.stroke()}
 })
}
// Çocuk eli: harfler tek tek, titreyen çizgilerle. Atın altındaki yazı ile 1994'teki not aynı eldendir.
const GLYPH={B:[56,[[0,0],[0,100]],[[0,0],[44,8],[46,38],[4,48]],[[4,48],[56,58],[54,92],[0,100]]],E:[52,[[50,2],[0,0],[2,100],[54,98]],[[0,50],[40,48]]],N:[52,[[0,100],[4,0],[52,100],[54,0]]],
 'İ':[4,[[4,0],[2,100]],[[3,-20],[5,-18]]],M:[72,[[0,100],[6,0],[36,58],[64,0],[72,100]]],Y:[56,[[0,0],[28,46],[56,-2]],[[28,46],[24,100]]],G:[56,[[54,10],[24,-2],[0,30],[2,74],[28,102],[54,86],[54,56],[32,54]]],L:[48,[[2,0],[0,100],[48,98]]],D:[56,[[0,0],[2,100]],[[0,0],[46,16],[56,54],[40,90],[2,100]]],' ':[24]}
export function scrawl(x,text,a,b,size,r,width){
 const k=size/100;x.lineCap=x.lineJoin='round';x.lineWidth=width
 for(const ch of text){const [w,...lines]=GLYPH[ch],dy=(r()-.5)*.12*size;for(const l of lines){x.beginPath();for(const [u,v] of l)x.lineTo(a+u*k+(r()-.5)*.045*size,b+dy+v*k+(r()-.5)*.045*size);x.stroke()}a+=(w+42)*k}
 return a
}
// Tahtanın altı: çocuğun kalemiyle altı kişi, yanlarında atını çeken yedinci. Üstünde tek sözcük.
function underside(){
 const r=random(77)
 return painted(1280,512,(x,w,h)=>{
  grain(x,w,h,r,'#b48a58');grime(x,w,h,r,420)
  // Çizim iki çıtanın arasında kalır ve at öne doğru çevrilince düz okunur.
  x.translate(w/2,h/2);x.rotate(PI);x.scale(.68,.8);x.translate(-635,-h/2)
  x.strokeStyle=x.fillStyle='#29211dd8';x.lineCap=x.lineJoin='round'
  const line=(pts,t=6)=>{x.lineWidth=t;x.beginPath();pts.forEach(([a,b])=>x.lineTo(a+(r()-.5)*5,b+(r()-.5)*5));x.stroke()}
  scrawl(x,'BENİM',150,62,115,r,9)
  const man=(a,b,s,skirt)=>{
   x.lineWidth=5;x.beginPath();x.ellipse(a,b-s*.82,s*.15,s*.16,0,0,7);x.stroke()
   if(skirt)line([[a,b-s*.66],[a-s*.22,b-s*.25],[a+s*.22,b-s*.25],[a,b-s*.66]],5);else line([[a,b-s*.66],[a,b-s*.28]],5)
   line([[a-s*.26,b-s*.44],[a,b-s*.56],[a+s*.26,b-s*.46]],5);line([[a-s*.15,b],[a-(skirt?.1:0)*s,b-s*.27]],5);line([[a+s*.15,b],[a+(skirt?.1:0)*s,b-s*.27]],5)
  }
  const y=452;[[150,196,0],[256,178,1],[362,192,0],[468,172,1],[566,146,0],[654,122,1]].forEach(([a,s,k])=>man(a,y,s,k))
  // Biraz ötede, elinde ipiyle
  man(880,y,112,0);line([[909,y-50],[960,y-34],[1008,y-40]],3)
  line([[1006,y-8],[1006,y-38],[1016,y-62],[1034,y-60],[1024,y-44],[1080,y-42],[1080,y-8]],5);line([[1080,y-42],[1096,y-22]],4)
  for(const a of [1012,1076]){x.lineWidth=4;x.beginPath();x.arc(a,y-1,8,0,7);x.stroke()}
 })
}

const R=1.55,RIM=[[0,-.45],[1.3,-.45],[1.48,-.38],[R,-.22],[R,.22],[1.48,.38],[1.3,.45],[.62,.45],[.56,.36],[0,.36]].map(q=>new T.Vector2(...q))
const paint=(seed,color,n=60)=>painted(512,256,(x,w,h)=>{const q=random(seed);grain(x,w,h,q);x.globalAlpha=.94;x.fillStyle=color;x.fillRect(0,0,w,h);x.globalAlpha=1
 chips(x,w,h,q,n,()=>q()<.6?[q()*w,q()<.5?q()*26:h-q()*26]:[q()*w,q()*h]);grime(x,w,h,q)})
// Atın eksik sol arka tekeri: Bahçıvan'ın duvarında, yedinci kişinin boş yerinde asılı durur.
// Metre; ekseni z, yüzü +z. Göbeğindeki delikten iğneye geçer.
export function looseWheel(){
 const g=new T.Group(),mat=o=>new T.MeshStandardMaterial({roughness:.62,...o})
 g.add(new T.Mesh(new T.LatheGeometry(RIM,30).rotateX(PI/2),mat({map:paint(6,'#93301f',36)})),
  new T.Mesh(new T.RingGeometry(.14,.6,20).translate(0,0,.47),mat({map:paint(8,'#c4963a',18)})),
  new T.Mesh(new T.CircleGeometry(.15,14).translate(0,0,.468),mat({color:0x0b0806,roughness:1})))
 g.children.forEach(o=>o.geometry.scale(CM,CM,CM));g.name='Eksik teker';return g
}
// Son fotoğraf için atın yandan görünüşü: x,y tabanın ortası, cm başına s piksel.
export function sketchHorse(x,px,py,s){
 const tones={body:'#bda784',dark:'#33271b',base:'#8a7654',wheel:'#7d6a4c'}
 x.save();x.translate(px,py);x.scale(s,-s)
 x.fillStyle=tones.base;x.fillRect(-8.2,R+.6,16.4,1)
 x.fillStyle=tones.wheel;for(const u of [-5.4,5.4]){if(u<0)continue;x.beginPath();x.arc(u,R,R,0,7);x.fill()}
 x.fillStyle=tones.body;x.beginPath();outline().getPoints(10).forEach(p=>x.lineTo(p.x,p.y+R+1.55));x.fill()
 // Işık soldan gelir; karnın ve bacakların altı koyu
 x.save();x.clip();const g=x.createLinearGradient(0,16,0,3);g.addColorStop(0,'#c9b48e55');g.addColorStop(.45,'#0000');g.addColorStop(1,'#1d140c90');x.fillStyle=g;x.fillRect(-9,0,20,18);x.restore()
 x.fillStyle=tones.dark;x.beginPath();x.moveTo(-2.7,10.9);x.quadraticCurveTo(-.6,6.2,1.6,11.2);x.quadraticCurveTo(-.6,9.6,-2.7,10.9);x.fill()
 x.strokeStyle=tones.dark;x.lineWidth=.9;x.beginPath();x.moveTo(5.9,14.8);x.quadraticCurveTo(3.6,14,2.1,11.4);x.stroke()
 x.lineWidth=.8;x.beginPath();x.moveTo(-6.1,9.8);x.quadraticCurveTo(-7.8,8.8,-7.5,5.6);x.stroke()
 x.fillStyle='#1d140c';x.beginPath();x.arc(7,13.2,.35,0,7);x.fill();x.restore()
}

function model(env){
 const r=random(41),group=new T.Group(),bins=new Map()
 const mat=(o)=>new T.MeshStandardMaterial({roughness:.62,envMap:env,envMapIntensity:.35,...o})
 const wood=painted(512,256,(x,w,h)=>{const q=random(9);grain(x,w,h,q,'#8f6a40');grime(x,w,h,q)})
 const hide=mat({map:coat(),color:0xab9e86}),deck=mat({map:paint(5,'#3f5a45')}),wheel=mat({map:paint(6,'#93301f',36)}),hub=mat({map:paint(8,'#c4963a',18)})
 const raw=mat({map:wood,roughness:.9}),under=mat({map:underside(),color:0xc9b18d,roughness:.86}),iron=mat({color:0x4d443b,roughness:.55,metalness:.7}),yarn=mat({color:0x4a3a2c,roughness:1,envMapIntensity:.1}),string=mat({color:0xa08a62,roughness:1,envMapIntensity:.1})
 const add=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
  g=g.index?g.toNonIndexed():g;g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
  if(!bins.has(m))bins.set(m,[]);bins.get(m).push(g)
 }
 const tube=(m,pts,radius,n=16,sides=6)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,radius,sides),m)
 const TOP=R+.62+.9 // tekerleğin merkezi R, tablanın üstü TOP
 // Gövde
 const body=new T.ExtrudeGeometry(outline(),{depth:1.3,bevelThickness:.38,bevelSize:.3,bevelOffset:-.3,bevelSegments:5,curveSegments:14}).translate(0,0,-.65)
 const p=body.attributes.position,uv=body.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-X0)/SPAN,(p.getY(i)-Y0)/TALL)
 add(body,hide,0,TOP-.05,0)
 // Taban, altındaki çizim ve dübel başları
 add(new RoundedBoxGeometry(16.4,.9,6,4,.2),deck,0,TOP-.45,0)
 add(new T.PlaneGeometry(15.7,5.4),under,0,TOP-.905,0,PI/2)
 for(const x of [-5.4,5.4])add(new RoundedBoxGeometry(1.1,.9,5.6,3,.12),raw,x,R+.1,0)
 // Tekerlekler; sol arka (−x, −z) yok, çivisi eğri kalmış
 for(const x of [-5.4,5.4])for(const z of [-1,1]){
  if(x<0&&z<0){tube(iron,[[x,R,-2.8],[x,R,-3.3],[x-.12,R-.14,-3.62],[x-.34,R-.42,-3.82]],.11,10);continue}
  const turn=r()*6
  add(new T.LatheGeometry(RIM,30).rotateY(turn),wheel,x,R,z*3.4,z*PI/2)
  add(new T.CylinderGeometry(.6,.66,.2,20),hub,x,R,z*3.86,z*PI/2);add(new T.SphereGeometry(.24,12,8).scale(1,1,.5),iron,x,R,z*4)
 }
 // Yün yele ve kuyruk
 for(let i=0;i<64;i++){
  const t=i/63+(r()-.5)*.02,x=T.MathUtils.lerp(5.9,1.9,t),y=TOP+T.MathUtils.lerp(11.6,8.2,t)+.75*Math.sin(t*PI),s=i%2?1:-1,l=1.2+r()*1.7
  tube(yarn,[[x,y-.25,0],[x-.1,y+.16,s*.4],[x-.25-r()*.3,y-.5,s*1.12],[x-.1-r()*1.1,y-l,s*(1.08+r()*.2)]],.1+r()*.05,10,5)
 }
 for(let i=0;i<13;i++){const a=i/13*2*PI,q=.2+.35*r();tube(yarn,[[-6,TOP+6.7,0],[-6.8,TOP+6.8,Math.sin(a)*.2],[-7.5-q*.5,TOP+5,Math.sin(a)*.5],[-7.3+Math.cos(a)*q,TOP+2.4+r()*.8,Math.sin(a)*q*1.5]],.12,14,5)}
 // Önde halkadan sarkan çekme ipi
 add(new T.TorusGeometry(.36,.07,8,18),iron,8.45,TOP-.45,0,0,PI/2)
 tube(string,[[8.5,TOP-.75,0],[9,1.5,.4],[9.8,.25,1.3],[11.2,.12,2.6],[11.4,.12,4.6],[9.6,.12,5.6],[8,.12,5],[8.4,.3,3.9],[10,.3,3.5]],.1,70)
 for(const [m,list] of bins){const o=new T.Mesh(mergeGeometries(list),m);o.castShadow=o.receiveShadow=true;group.add(o);list.length=0}
 group.scale.setScalar(CM)
 // Eksik tekerin köşesine çöker. Duruşu taban çizgisinden döner.
 const rest=new T.Group();rest.add(group);group.position.y=-MID
 return rest
}

// at: dünya konumu, bavulun üstü. Elde: base ile okunur yöne gelir.
export function toyHorse({scene,act,held,moving,proxy,say,sfx,dirty,cam,P,env,at,yaw}){
 const horse=model(env)
 horse.name='Tahta at';horse.position.set(at[0],at[1]+MID-.003,at[2])
 // Sol arka köşe eksik tekerin payı kadar alçalır.
 horse.quaternion.setFromEuler(new T.Euler(0,yaw,0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.115,0,.075)))
 scene.add(horse);horse.updateMatrixWorld(true)
 const s=.11,target=proxy(scene,[at[0]-s,at[0]+s,at[1],at[1]+.17,at[2]-s,at[2]+s])
 const shade=new T.Mesh(new T.PlaneGeometry(.27,.15),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:painted(128,64,(x,w,h)=>{
  x.scale(1,.5);const g=x.createRadialGradient(64,64,6,64,64,64);g.addColorStop(0,'#000000a8');g.addColorStop(.55,'#00000060');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(0,0,w,h*2)})}))
 shade.rotation.set(-PI/2,0,yaw);shade.position.set(at[0],at[1]+.0015,at[2]);scene.add(shade)
 // Okunur duruş: eksik tekerin olduğu sol yanı kameraya dönük, hafif yukarıdan.
 const base=new T.Quaternion().setFromEuler(new T.Euler(.2,PI-.4,0))
 const up=new T.Vector3(),toCam=new T.Vector3(),q=new T.Quaternion(),lift=held.pick
 let time=0,last=0,step=0,known=false,read=false,out=false
 const cast=v=>{horse.traverse(o=>{if(o.isMesh)o.castShadow=v});shade.visible=v;dirty()}
 act.add({targets:[target],enabled:()=>!out,label:()=>'Oyuncağı al',use(){
  lift(horse,{base,distance:.32,
   onStart(){out=true;time=step=0;last=P.time;sfx('pick');cast(false);if(known)say('Sol arka tekeri yok. Merdivenden düşürmüştüm.',3400)},
   onEnd(){out=false;sfx('button');cast(true)}})
 }})
 // Sözler oyunun saatiyle gelir: duraklatılınca bekler.
 moving.push({tick(){
  if(!out)return false
  time+=Math.max(0,Math.min(.1,P.time-last));last=P.time
  if(!known&&step===0&&time>1.1){step=1;sound.voice('olay-oyuncak',{volume:.7});say('Bunu… bir yerden hatırlıyorum.',3600)}
  if(!known&&step===1&&time>5.2){step=2;known=true;say('Sol arka tekeri yok. Merdivenden düşürmüştüm.',3800)}
  // Altını çevirip bakınca kendi yazısını tanır.
  if(!read&&held.settled&&(known||step>1)&&time>(step?9.2:3.6)){
   up.set(0,1,0).applyQuaternion(horse.getWorldQuaternion(q));toCam.copy(cam.position).sub(horse.position).normalize()
   if(up.dot(toCam)<-.72){read=true;say('Altı kişi çizmişim. Bir de kendimi.',4200)}
  }
  return false
 }})
 return {horse,shade,target,get known(){return known},get read(){return read},get out(){return out}}
}
