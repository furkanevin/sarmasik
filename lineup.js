// Kasetten sonra arkada duran altı kişi. Oyuncu odanın neresinde olursa olsun, görmediği yanda,
// yüzleri birbirini örtmeyecek açılarla ve rahatsız edecek kadar yakına dizilirler.
// Sıra yan yana değildir: aralıklar ve uzaklıklar eşit olsaydı vitrin gibi dururdu.
const RAD=Math.PI/180
const ANGLES=[-37,-23,-9,7,21,36],DEPTH=[1.62,1.3,1.95,1.45,1.24,1.5]
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// area: odanın sınırı [x0,x1,z0,z1]. Eşyaya ve duvara oyuncudan daha çok sokulabilirler.
export function lineup({x,z,yaw,area:[x0,x1,z0,z1],obstacles,pillars}){
 const free=(a,b)=>a>x0+.2&&a<x1-.2&&b>z0+.2&&b<z1-.2&&pillars.every(([p,q])=>Math.abs(a-p)>.5||Math.abs(b-q)>.5)&&
  !obstacles.some(([p,q,s,t])=>a>p-.13&&a<q+.13&&b>s-.13&&b<t+.13)
 // Kolon ne kişinin üstüne ne de önüne gelir.
 const seen=(a,b)=>pillars.every(([p,q])=>{
  const dx=a-x,dz=b-z,l=dx*dx+dz*dz,t=Math.min(1,Math.max(0,((p-x)*dx+(q-z)*dz)/l))
  return Math.hypot(x+dx*t-p,z+dz*t-q)>.47
 })
 let best=null
 // Tam arkadan başlar; duvar varsa boş olan yana kayar. Bakışın içinde hiç belirmez.
 for(const turn of [180,165,-165,150,-150,135,-135,120,-120,108,-108])for(const wide of [1,.86,.72,.58,.46]){
  const spots=[];let cost=(180-Math.abs(turn))/60+(1-wide)*5
  for(let i=0;i<6;i++){
   const a=yaw+(turn+ANGLES[i]*wide)*RAD
   if(Math.abs(wrap(a-yaw))<58*RAD){cost+=9;continue}
   let put=null
   for(const d of [0,.18,-.16,.35,-.3,.5,.7,.95,1.2,1.5,1.9,2.4]){
    const r=Math.max(.92,DEPTH[i]/Math.sqrt(wide)+d),u=x-Math.sin(a)*r,w=z-Math.cos(a)*r
    if(!free(u,w)||!seen(u,w)||spots.some(s=>Math.hypot(s.x-u,s.z-w)<.36))continue
    put={x:u,z:w,r,a};cost+=Math.abs(d)*.5;break
   }
   if(put)spots.push(put);else cost+=9
  }
  if(!best||cost<best.cost)best={cost,spots,turn,wide,base:yaw+turn*RAD}
 }
 if(best.spots.length===6)return best
 // Köşede: görülmeyen dilimdeki boş yerlerden, başları ayrı duracak altı nokta seç.
 const spots=[],all=[]
 for(let o=60;o<=300;o+=4)for(let q=.95;q<3.4;q+=.2){
  const a=yaw+o*RAD,u=x-Math.sin(a)*q,w=z-Math.cos(a)*q
  if(free(u,w)&&seen(u,w))all.push({x:u,z:w,r:q,a,c:Math.abs(q-1.5)+Math.abs(o-180)/240+.25*Math.abs(Math.sin(o*7.3))})
 }
 all.sort((a,b)=>a.c-b.c)
 for(const s of all){
  if(spots.length<6&&spots.every(t=>Math.abs(wrap(t.a-s.a))>11*RAD&&Math.hypot(t.x-s.x,t.z-s.z)>.34))spots.push(s)
 }
 if(spots.length<6)return best
 let sx=0,cx=0;for(const s of spots){sx+=Math.sin(s.a);cx+=Math.cos(s.a)}
 return {cost:99,spots,turn:'köşe',wide:0,base:Math.atan2(sx,cx)}
}
