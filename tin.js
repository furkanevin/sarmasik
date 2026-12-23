import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {brassKey} from './lock-plate.js'
import {samples} from './graft.js'

// Kilit ve anahtar, kesilince açığa çıkan kütüğün üstünde kalır.
export function makeTin(parent,face,mesh,mat,motion,moving,kit){
 const tin=new T.Group()
 tin.position.set(0,.504,0);tin.rotation.y=-.58;tin.visible=false;parent.add(tin)
 const brass=mat(0xb5823f,.44,{metalness:.42,emissive:0x2e1d09,...kit.patina,normalScale:new T.Vector2(.14,.14)})
 const steel=mat(0xa3aa9c,.6,{metalness:.2,map:kit.enamel.map,bumpMap:kit.enamel.map,bumpScale:.006}),lining=mat(0x301917)
 const box=(w,h,d,m,x,y,z,p=tin)=>mesh(new RoundedBoxGeometry(w,h,d,1,Math.min(.004,Math.min(w,h,d)*.4)),m,x,y,z,p)
 const pin=(r,h,m,x,y,z,p,axis)=>{const g=new T.CylinderGeometry(r,r,h,14);if(axis==='x')g.rotateZ(Math.PI/2);if(axis==='z')g.rotateX(Math.PI/2);return mesh(g,m,x,y,z,p)}
 box(.5,.04,.5,steel,0,.02,0)
 box(.48,.065,.48,lining,0,.065,0)
 for(const k of [-1,1]){
  box(.5,.12,.016,steel,0,.07,.245*k)
  box(.016,.12,.5,steel,.245*k,.07,0)
 }
 box(.514,.012,.514,brass,0,.022,0)
 for(const k of [-1,1]){
  box(.514,.012,.022,brass,0,.127,.246*k)
  box(.022,.012,.48,brass,.246*k,.127,0)
 }
 const lid=new T.Group()
 lid.position.set(0,.135,-.25);tin.add(lid)
 box(.52,.032,.52,steel,0,.016,.25,lid)
 // Menteşe boruları, sarkan mandal ve kutudaki halkası.
 for(const x of [-.16,.16]){pin(.009,.07,brass,x,0,-.006,lid,'x');box(.07,.004,.05,brass,x,.034,.022,lid)}
 box(.07,.085,.006,brass,0,-.012,.514,lid);pin(.010,.05,brass,0,.030,.514,lid,'x')
 for(const x of [-.022,.022])pin(.0045,.006,steel,x,.012,.518,lid,'z')
 mesh(new T.TorusGeometry(.014,.0035,8,18),brass,0,.098,.262,tin)
 const map=new T.CanvasTexture(face)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 mesh(new T.PlaneGeometry(.51,.51).rotateX(-Math.PI/2),mat(0xffffff,.6,{map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.38}),0,.033,.25,lid)
 const hinge=motion({speed:1.35,move:e=>{lid.rotation.x=-1.93*e}})
 moving.push(hinge)
 const key=new T.Group();tin.add(key)
 key.position.y=.12;key.rotation.y=.52
 brassKey(kit,key)
 return {tin,key,hinge,map}
}

// Taze kesit. Dört koyu halka dört kaydın yılı: özde 1957, kabuğa yakın 2011.
export function growth(c,w,h){
 const k=w/512;c.fillStyle='#8d6339';c.fillRect(0,0,w,h)
 let n=1957;const r=()=>(n=n*16807%2147483647)/2147483647
 const wave=(a,q)=>1+.03*Math.sin(a*5+1)+.025*Math.cos(a*3)+.006*Math.sin(a*11+q*.05)
 const ring=q=>{c.beginPath();for(let j=0;j<=160;j++){const a=j*Math.PI/80;c.lineTo(q*wave(a,q)*Math.cos(a),q*wave(a,q)*Math.sin(a))}}
 c.translate(w*.5,h*.5);c.scale(k,k);c.rotate(.58)
 // Koyu öz, açık dış odun, kabuğun dibinde yaş ve kararmış kuşak
 const tone=c.createRadialGradient(0,0,4,0,0,262)
 for(const [t,x] of [[0,'#3f2110'],[.1,'#6d4020'],[.42,'#85552c'],[.6,'#a5743f'],[.88,'#b08350'],[.95,'#7c5a2c'],[1,'#3a2412']])tone.addColorStop(t,x)
 c.fillStyle=tone;c.fillRect(-380,-380,760,760)
 // Dar ve geniş yıllar: her halkanın dışı koyu, içi açık
 for(let q=5;q<268;q+=2.1+r()*2.9){ring(q);c.strokeStyle=r()>.3?'#3e1f0e78':'#3e1f0ea0';c.lineWidth=.6+r()*1.1;c.stroke();ring(q+1.4);c.strokeStyle='#e0b27a30';c.lineWidth=1.2;c.stroke()}
 // Özışınları, testere izi ve reçine lekesi
 for(let i=0;i<520;i++){const a=r()*6.283,q=20+r()*210,l=8+r()*34;c.strokeStyle=i%3?'#e6bd8622':'#2c150a30';c.lineWidth=.5+r();c.beginPath();c.moveTo(q*Math.cos(a),q*Math.sin(a));c.lineTo((q+l)*Math.cos(a+.01),(q+l)*Math.sin(a+.01));c.stroke()}
 for(let i=-40;i<41;i++){c.strokeStyle=i%2?'#1f0f0716':'#f3d2a014';c.lineWidth=1+r()*2;c.beginPath();c.moveTo(-300,i*8);c.quadraticCurveTo(0,i*8+14+r()*4,300,i*8);c.stroke()}
 for(let i=0;i<9;i++){const a=r()*6.283,q=90+r()*150,s=10+r()*26,g=c.createRadialGradient(q*Math.cos(a),q*Math.sin(a),1,q*Math.cos(a),q*Math.sin(a),s);g.addColorStop(0,'#2a10066e');g.addColorStop(1,'#2a100600');c.fillStyle=g;c.fillRect(q*Math.cos(a)-s,q*Math.sin(a)-s,2*s,2*s)}
 samples.forEach(({year},i)=>{
  const q=46+i*57
  ring(q);c.strokeStyle='#1f0c05';c.lineWidth=5.5;c.stroke();ring(q+4.5);c.strokeStyle='#e6b97c70';c.lineWidth=1.6;c.stroke()
  // Yıl, halkanın üstüne kızgın demirle yazılmış. Kutunun kapamadığı kenarlarda da tekrar eder.
  for(const a of [Math.PI/2,-Math.PI/2,0,Math.PI]){
   if(!i&&a!==Math.PI/2)continue
   c.save();c.rotate(a-Math.PI/2);c.translate(0,q)
   const g=c.createRadialGradient(0,0,8,0,0,42);g.addColorStop(0,'#c0935c');g.addColorStop(.7,'#b5874fe0');g.addColorStop(1,'#b5874f00');c.scale(1,.5);c.fillStyle=g;c.beginPath();c.arc(0,0,42,0,7);c.fill();c.scale(1,2)
   c.textAlign='center';c.textBaseline='middle';c.font='bold 27px Georgia';c.shadowColor='#4a1c08';c.shadowBlur=5*k;c.fillStyle='#1f0b04';c.fillText(year,0,1);c.shadowBlur=0;c.restore()
  }
 })
}

// Dalgalı lifler ve kabuk çatlakları. Aynı kabuk üç ağacı da sarar.
export function bark(c,w,h){
 c.fillStyle='#71513a';c.fillRect(0,0,w,h)
 let seed=1957
 const random=()=>(seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<1900;i++){
  const x=random()*w,y=random()*(h+180)-180,len=20+random()*190
  c.strokeStyle=['#2d1c1688','#c5976338','#47261970','#cfad7626'][i%4]
  c.lineWidth=.8+random()**3*11;c.beginPath()
  for(let j=0;j<=len;j+=6){
   const b=y+j
   c.lineTo(x+9*Math.sin(b/57+x/76)+4*Math.sin(b/24)+random()*3,b)
  }
  c.stroke()
 }
}
