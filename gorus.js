import * as T from 'three'
import {ROOTS} from './layout.js'

// Oyuncunun gözünden bir noktaya engelsiz çizgi var mı? Olaylar "gördü" demeden önce buraya sorar (events.js).
// Duvar, kolon, cam dikmesi ve eşya gerçek üçgenleriyle, oda kapıları o anki açılarıyla (interact.js, hides);
// dolap kapağı ve seradaki üç kök burada yoklanır. Cam örtmez.
const {sin,cos,hypot}=Math
const HINGE=[8.785,0],LEAF=1,TOP=2.07 // revirdeki dolap kapağı: menteşe, en, üst kenar
// Ayakta duran birinin yoklanan yerleri: [omuz genişliğindeki yeri, boydaki yeri, ağırlık]. Yüz en ağırı.
const BODY=[[-.34,.93,1],[0,.93,2],[.34,.93,1],[-1,.78,1],[1,.78,1],[0,.72,1],[0,.55,1]]

// Sırayla dener: yeterince açık olan ilki, yoksa en açığı.
export function best(list,open,need){
 let top=null,most=-1
 for(const q of list){const v=open(q);if(v>=need)return q;if(v>most){most=v;top=q}}
 return top
}

export function sightline({P,act,layout,puzzle}){
 const eye=new T.Vector3(),to=new T.Vector3()
 const look=()=>eye.set(P.x,1.46+P.h,P.z)
 // angle verilirse kapak o açıda duruyormuş gibi bakılır.
 function flap(x,y,z,angle=layout.cabinet.rotation.y){
  const dx=x-P.x,dz=z-P.z,hx=-sin(angle)*LEAF,hz=-cos(angle)*LEAF,k=dx*hz-dz*hx
  if(Math.abs(k)<1e-6)return false
  const ax=HINGE[0]-P.x,az=HINGE[1]-P.z,t=(ax*hz-az*hx)/k,u=(ax*dz-az*dx)/k
  return t>0&&t<1&&u>0&&u<1&&1.46+P.h+(y-1.46-P.h)*t<TOP
 }
 function trunk(x,y,z){
  const dx=x-P.x,dz=z-P.z,l=dx*dx+dz*dz||1
  return ROOTS.some(([a,b],i)=>{
   const t=T.MathUtils.clamp(((a-P.x)*dx+(b-P.z)*dz)/l,0,1),h=1.46+P.h+(y-1.46-P.h)*t
   return !(i===1&&puzzle.state.root&&h>.5)&&hypot(P.x+dx*t-a,P.z+dz*t-b)<.606-.068*h
  })
 }
 const api={
  flap,
  open(x,y,z,angle){
   if(flap(x,y,z,angle)||trunk(x,y,z))return false
   return !act.hides(look(),to.set(x,y,z))
  },
  // x,z'de duran birinin görünen payı, 0-1. h boyu, wide omzunun yarı genişliği.
  share(x,z,{h=1.68,wide=.22,angle}={}){
   const d=hypot(x-P.x,z-P.z)||1,u=(z-P.z)/d*wide,v=-(x-P.x)/d*wide;let n=0,all=0
   for(const [s,y,w] of BODY){all+=w;if(api.open(x+u*s,h*y,z+v*s,angle))n+=w}
   return n/all
  }
 }
 return api
}
