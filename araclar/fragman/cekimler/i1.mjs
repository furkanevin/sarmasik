export default async function(c){
 await c.g.close();const g=c.g=await c.game('#isikli');const M=[3.1,1.12,-10.56]
 await g.js(()=>{G.events.enabled=false;window.B=oyun.bahce;B.enabled=false;G.clock(41);window.hepsi=v=>{for(const r of ['A','B1','B2','B3','B4','B5','B6','C','D','E','F'])G.power.fade(r,v,.01)};window.tus=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}))
  G.at(.1,-8.6,-.9,-.1);G.torch.toggle(false);for(const r of ['B1','B2','C'])G.power.fade(r,r==='B1'?.4:.05,.01)});await g.run(1.2)
 await g.shot('01-telefon',11.5,([M],k)=>{const C=G.cctv,u=C.uniforms
  const jolt=t0=>{const d=k.t-t0;if(d>=0&&d<.4)u.glitch.value=Math.sin(Math.PI*d/.4);else if(d>=.4&&d<.5)u.glitch.value=0}
  return t=>{k.walk([[0,.1,-8.6],[2.6,1.5,-10.2],[4,1.7,-10.55],[11.5,2.0,-10.6]]);k.look([[0,2.9,.9,-11.3],[4.3,...M,4]]);k.fov(t<4.2?66:k.mix(66,26,k.ease((t-4.2)/3.2)))
   k.at(4.3,()=>{G.sound.at('monitor',[3.1,1.15,-10.85],{volume:.6});C.on()});jolt(4.3)
   const put=(d,s,tone,b=1)=>{const at=C.beside(G.P,d,s);C.them.put(2,b,at[0],at[1],C.cam.position,tone);G.sound.at('monitor',[3.1,1.15,-10.85],{volume:.5})}
   k.at(7.2,()=>put(-.15,1.6,.13));jolt(7.2);k.at(8.5,()=>put(.2,.98,.2));jolt(8.5);k.at(9.7,()=>put(.95,.34,.5,0));jolt(9.7)}},[M])
 await g.js(()=>{G.cctv.off();G.clock(1127);G.at(1.98,-10.6);window.__fov=26;G.cctv.on()});await g.js(M=>G.look(...M),M);await g.run(1)
 await g.shot('31-son',6,([M],k)=>{const W=['dede','abla','amca','anne','oğlan','kız'],S=[[.35,-9.7],[.95,-9.25],[1.75,-9.05],[.45,-10.7],[1.15,-10.2],[1.7,-9.8]],u=G.cctv.uniforms,jolt=t0=>{const d=k.t-t0;if(d>=0&&d<.4)u.glitch.value=Math.sin(Math.PI*d/.4);else if(d>=.4&&d<.5)u.glitch.value=0}
  const put=f=>W.forEach((w,i)=>{const h=G.layout.apparitions.get(w),[x,z]=S[i],to=f?G.cctv.cam.position:G.cam.position;h.pose('dur');h.place(x,z,Math.atan2(to.x-x,to.z-z));h.look(to.clone());h.show(1)})
  return t=>{k.look([[0,...M,4]]);k.fov(k.mix(26,21,k.ease(t/5)));k.at(.9,()=>{put(0);G.sound.at('monitor',[3.1,1.15,-10.85],{volume:.5})});jolt(.9);k.at(3.0,()=>{put(1);G.sound.at('monitor',[3.1,1.15,-10.85],{volume:.5})});jolt(3.0);if(t>5.2)u.lost.value=Math.min(1,(t-5.2)*2)}},[M])
 await g.js(()=>{for(const w of ['dede','abla','amca','anne','oğlan','kız'])G.layout.apparitions.get(w).hide();G.cctv.off()})
}
