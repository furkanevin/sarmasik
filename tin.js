import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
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
 mesh(new T.TorusGeometry(.06,.014,10,32).rotateX(Math.PI/2),brass,-.119,0,0,key)
 pin(.0115,.25,brass,.06,0,0,key,'x')
 for(const [x,r] of [[-.052,.019],[-.036,.0155],[.182,.0135]])pin(r,.009,brass,x,0,0,key,'x')
 // Dişli dil: iki diş, arası yivli.
 box(.05,.011,.05,brass,.148,0,.032,key);for(const x of [.128,.168])box(.012,.014,.022,brass,x,0,.064,key)
 return {tin,key,hinge,map}
}

// Taze kesit. Dört koyu halka dört kaydın yılı: özde 1957, kabuğa yakın 2011.
export function growth(c,w,h){
 c.fillStyle='#bf925b';c.fillRect(0,0,w,h)
 const wave=a=>1+.03*Math.sin(a*5+1)+.025*Math.cos(a*3)
 const ring=r=>{c.beginPath();for(let j=0;j<=128;j++){const a=j*Math.PI/64;c.lineTo(r*wave(a)*Math.cos(a),r*wave(a)*Math.sin(a))}}
 c.translate(w*.5,h*.5);c.rotate(.58)
 for(let i=1;i<53;i++){ring(5*i+Math.sin(i*2));c.strokeStyle=i%4?'#502c1990':'#edd09e99';c.lineWidth=i%4?1:3;c.stroke()}
 samples.forEach(({year},i)=>{
  const r=46+i*57
  ring(r);c.strokeStyle='#2a1409';c.lineWidth=7;c.stroke();ring(r+5);c.strokeStyle='#e8c48b66';c.lineWidth=2;c.stroke()
  // Yıl, halkanın üstüne kızgın demirle yazılmış. Kutunun kapamadığı kenarlarda da tekrar eder.
  for(const a of [Math.PI/2,-Math.PI/2,0,Math.PI]){
   if(!i&&a!==Math.PI/2)continue
   c.save();c.rotate(a-Math.PI/2);c.translate(0,r);c.fillStyle='#c79a62';c.fillRect(-36,-14,72,28)
   c.fillStyle='#260f06';c.textAlign='center';c.textBaseline='middle';c.font='bold 27px Georgia';c.fillText(year,0,1);c.restore()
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
