// Fragmanın kameramanı: oyuncunun yerine yürür ve bakar. Yürüyüş, adım sesi, el, fener ve
// kamera salınımı oyunun kendisinindir; burada yalnız nereye gidileceği ve bakılacağı söylenir.
const PI=Math.PI,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),mix=(a,b,k)=>a+(b-a)*k,ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
let plan=null,t=0,s=null
const canvas=()=>G.renderer.domElement
function noise(t,k){return Math.sin(t*1.7+k)*.5+Math.sin(t*3.1+k*2.3)*.3+Math.sin(t*6.7+k*1.1)*.13}
const api={
 get t(){return t},ease,mix,wrap,
 // Zaman geçidi: f bir kez, tam anında
 at(sec,f){if(!s.done.has(sec+f)&&t>=sec){s.done.add(sec+f);f()}},
 // [[sn,x,y,z],…]: sırayla bakılan yerler. w: yay sertliği
 look(points,w=5){const k=points.findLast(p=>t>=p[0])??points[0];s.goal=k.slice(1,4);s.w=k[4]??w},
 gaze(yaw,pitch,w=5){s.goal=null;s.face=[yaw,pitch];s.w=w},
 // [[sn,x,z],…]: verilen anda orada olacak biçimde yürür
 walk(points){
  const i=points.findLastIndex(p=>t>=p[0]),a=points[Math.max(0,i)],b=points[i+1]
  if(i<0||!b){window.__git=[0,0];return}
  // Düzgün eğri: noktaların arasında hız kırılmaz.
  const p0=points[i-1]??a,p3=points[i+2]??b,at=u=>[1,2].map(j=>{const m0=(b[j]-p0[j])/Math.max(.01,b[0]-p0[0])*(b[0]-a[0]),m1=(p3[j]-a[j])/Math.max(.01,p3[0]-a[0])*(b[0]-a[0]),u2=u*u,u3=u2*u
   return (2*u3-3*u2+1)*a[j]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*b[j]+(u3-u2)*m1})
  const len=b[0]-a[0],q=at(Math.min(1,(t+1/30-a[0])/len)),p=G.pos
  let vx=(q[0]-p.x)*30,vz=(q[1]-p.z)*30;const v=Math.hypot(vx,vz),top=4.6;if(v>top){vx*=top/v;vz*=top/v}
  window.__git=[vx,vz]
 },
 shake(v){s.hand=v},fov(v){window.__fov=v}
}
window.cek={
 basla(src,arg){
  plan=(0,eval)('('+src+')')(arg??{},api)??(()=>{});t=0
  s={done:new Set(),goal:null,face:null,w:5,vy:0,vp:0,yaw:G.pos.yaw,pitch:G.pos.pitch,hand:1}
  window.__ses=[];s.t0=window.__t??0;window.__git=[0,0]
 },
 async adim(grab){
  plan(t)
  const p=G.pos,dt=1/30
  if(s.goal){const h=G.cam.position.y,dx=s.goal[0]-p.x,dz=s.goal[2]-p.z;s.face=[Math.atan2(-dx,-dz),Math.atan2(s.goal[1]-h,Math.hypot(dx,dz))]}
  if(s.face){
   for(let i=0;i<4;i++){const h=dt/4,w=s.w;s.vy+=(wrap(s.face[0]-s.yaw)*w*w-1.75*w*s.vy)*h;s.yaw+=s.vy*h;s.vp+=((s.face[1]-s.pitch)*w*w-1.75*w*s.vp)*h;s.pitch+=s.vp*h}
   G.view(s.yaw+.0075*s.hand*noise(t,1),s.pitch+.006*s.hand*noise(t*1.13,4))
  }
  window.__dt=dt;window.__draw=true;__loop();window.__dt=0;t+=dt
  if(grab)await this.kare(.96)
 },
 async kare(q,taze){if(taze){window.__dt=0;window.__draw=true;__loop()}const b=await new Promise(r=>canvas().toBlob(r,'image/jpeg',q));await fetch('/__kare',{method:'POST',body:b})},
 bitir(){const out=window.__ses.map(({m,...e})=>({...e,t:+(e.t-s.t0).toFixed(3),kam:[m[12],m[13],m[14]],sag:[m[0],m[1],m[2]]}));window.__ses=null;window.__git=null;window.__fov=undefined;plan=null;return out}
}
