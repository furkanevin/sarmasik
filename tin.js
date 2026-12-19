import * as T from 'three'
import {scar,specimen} from './graft.js'

// Kilit ve anahtar, kesilince açığa çıkan kütüğün üstünde kalır.
export function makeTin(parent,face,mesh,mat,motion,moving){
 const tin=new T.Group()
 tin.position.set(0,.504,0);tin.rotation.y=-.58;tin.visible=false;parent.add(tin)
 const brass=mat(0xc9954f,.44,{metalness:.38,emissive:0x69461a})
 const steel=mat(0x6f8179,.6,{metalness:.3}),lining=mat(0x301917)
 const box=(w,h,d,m,x,y,z,p=tin)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p)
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
 box(.09,.07,.016,brass,0,0,.515,lid)
 const map=new T.CanvasTexture(face)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 mesh(new T.PlaneGeometry(.51,.51).rotateX(-Math.PI/2),mat(0xffffff,.6,{map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.38}),0,.033,.25,lid)
 const hinge=motion({speed:1.35,move:e=>{lid.rotation.x=-1.93*e}})
 moving.push(hinge)
 const key=new T.Group();tin.add(key)
 key.position.y=.12;key.rotation.y=.52
 mesh(new T.TorusGeometry(.06,.014,10,32).rotateX(Math.PI/2),brass,-.119,0,0,key)
 box(.25,.026,.028,brass,.06,0,0,key)
 for(const x of [-.046,-.025,.116,.17])box(.012,.032,.044,brass,x,0,0,key)
 for(const x of [.13,.17])box(.024,.024,.063,brass,x,0,.033,key)
 return {tin,key,hinge,map}
}

export function growth(c,w,h){
 c.fillStyle='#bf925b';c.fillRect(0,0,w,h)
 c.save();c.translate(w*.49,h*.48)
 for(let i=1;i<53;i++){
  c.beginPath()
  for(let j=0;j<=128;j++){
   const a=j*Math.PI/64,r=(5*i+Math.sin(i*2))*(1+.03*Math.sin(a*5+i*.09)+.025*Math.cos(a*3))
   c.lineTo(r*Math.cos(a),r*Math.sin(a))
  }
  c.strokeStyle=i%4?'#502c1990':'#edd09e99';c.lineWidth=i%4?1:3;c.stroke()
 }
 c.restore()
 c.translate(w/2,h/2);c.rotate(.58)
 scar.forEach((mark,i)=>specimen(c,mark,100*i-50,185,74,'#351b0f','#dba969'))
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
