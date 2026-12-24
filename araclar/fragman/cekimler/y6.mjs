import {ac} from './y0.mjs'
// Sayım: her sayıda bir flaş, bir yüz. Sonra isim ve son çağrı.
export default async function(c){
 const g=await ac(c,'#isikli')
 await g.js(()=>{G.clock(2400);hepsi(0);G.torch.toggle(false);flas.color.setHex(0xfff0dc);flas.distance=16;flas.decay=1.6;window.__poz=1.15})
 // kişi, duruş, oyuncunun yeri, kişinin yeri, yüz yüksekliği, açı
 const L=[['dede','egik',[2.7,-15.1],[-.2,-13.6],1.62,50],['abla','otur',[6.7,-1.1],[6.78,2.18],1.2,44],['amca','dur',[-6.7,-14.3],[-9.0,-14.7],1.62,40],['anne','dur',[-6.6,-24.6],[-8.6,-24.6],1.45,36],['oğlan','dur',[-.7,2.7],[-2.3,2.45],1.2,33],['kız','dur',[.1,-7.2],[0,-8.5],1.02,30]]
 for(const [i,a] of L.entries()){if(c.yalniz&&c.yalniz!==i+1)continue
  await g.js(([who,poz,p,q,y,f])=>{const h=G.layout.apparitions.get(who);h.pose(poz);h.place(...q,poz==='otur'?Math.PI:Math.atan2(p[0]-q[0],p[1]-q[1]));G.at(...p);window.__fov=f;G.look(q[0],y,q[1]);h.look(new G.T.Vector3(p[0],1.46,p[1]));h.show(1)},a);await g.run(.6)
  await g.shot('30-say'+(i+1),1.4,(a,k)=>{const f=window.__fov,y0=G.pos;return t=>{k.fov(f);k.gaze(y0.yaw,y0.pitch);k.shake(.7);const m=G.cam.matrixWorld.elements;flas.position.set(m[12]+m[0]*.25+m[4]*.22,m[13]+m[5]*.22,m[14]+m[2]*.25+m[6]*.22)
   const u=t-.1;flas.intensity=u<0?0:u<.05?46:26*Math.exp(-(u-.05)*3.1)}},[a])
  await g.js(w=>{G.layout.apparitions.get(w).hide();flas.intensity=0},a[0])
 }
 if(c.yalniz)return
 const M=[3.1,1.12,-10.56]
 await g.js(()=>{window.__poz=undefined;hepsi(1);G.torch.toggle(false);G.clock(3127);for(const r of ['B1','B2','C'])G.power.fade(r,r==='B1'?.4:.05,.01);G.at(1.98,-10.6);window.__fov=26;G.cctv.on()});await g.js(M=>G.look(...M),M);await g.run(1)
 await g.shot('31-son',6,([M],k)=>{const W=['dede','abla','amca','anne','oğlan','kız'],S=[[.35,-9.7],[.95,-9.25],[1.75,-9.05],[.45,-10.7],[1.15,-10.2],[1.7,-9.8]],u=G.cctv.uniforms,jolt=t0=>{const d=k.t-t0;if(d>=0&&d<.4)u.glitch.value=Math.sin(Math.PI*d/.4);else if(d>=.4&&d<.5)u.glitch.value=0}
  const put=f=>W.forEach((w,i)=>{const h=G.layout.apparitions.get(w),[x,z]=S[i],to=f?G.cctv.cam.position:G.cam.position;h.pose('dur');h.place(x,z,Math.atan2(to.x-x,to.z-z));h.look(to.clone());h.show(1)})
  return t=>{k.look([[0,...M,4]]);k.fov(k.mix(26,21,k.ease(t/5)));k.at(.9,()=>{put(0);G.sound.at('monitor',[3.1,1.15,-10.85],{volume:.5})});jolt(.9);k.at(3.0,()=>{put(1);G.sound.at('monitor',[3.1,1.15,-10.85],{volume:.5})});jolt(3.0);if(t>5.2)u.lost.value=Math.min(1,(t-5.2)*2)}},[M])
 await c.draw('isim','araclar/fragman/isim.html',7.4)
}
