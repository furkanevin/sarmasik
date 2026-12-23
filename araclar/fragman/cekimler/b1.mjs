export default async function(c){
 const g=c.g
 await g.js(()=>{G.at(.1,-8.6,-.9,-.1);G.torch.toggle(false);for(const r of ['B1','B2','C'])G.power.fade(r,r==='B1'?.4:.05,.01)});await g.run(1.2)
 await g.shot('01-telefon',12,(a,k)=>{const C=G.cctv,u=C.uniforms
  const jolt=t0=>{const d=k.t-t0;if(d>=0&&d<.4)u.glitch.value=Math.sin(Math.PI*d/.4);else if(d>=.4&&d<.5)u.glitch.value=0}
  return t=>{
   k.walk([[0,.1,-8.6],[2.6,1.55,-10.35],[4,1.75,-10.72],[12,1.95,-10.84]])
   k.look([[0,2.9,.9,-11.3],[4.5,3.1,1.12,-10.85,4]]);k.fov(t<4.4?66:k.mix(66,33,k.ease((t-4.4)/3)))
   k.at(4.3,()=>{G.sound.at('monitor',[3.1,1.15,-10.85],{volume:.6});C.on()});jolt(4.3)
   const put=(d,s,tone,b=1)=>{const at=C.beside(G.P,d,s);C.them.put(2,b,at[0],at[1],C.cam.position,tone);G.sound.at('monitor',[3.1,1.15,-10.85],{volume:.5})}
   k.at(7.2,()=>put(-.15,1.6,.13));jolt(7.2);k.at(8.5,()=>put(.2,.98,.2));jolt(8.5);k.at(9.7,()=>put(.95,.34,.5,0));jolt(9.7)
  }})
 await g.js(()=>{G.cctv.off();for(const r of ['B1','B2','C'])G.power.fade(r,1,.01);G.power.fade('B4',.55,.01);G.at(-7.6,-24.3,0,-.1)});await g.run(1.5)
 await g.shot('03-radyo',7,(a,k)=>t=>{k.walk([[0,-7.75,-24.2],[7,-7.12,-25.5]]);k.look([[0,-7.07,1.08,-26.7]]);k.fov(k.mix(58,36,k.ease(t/7)))})
 await g.js(()=>{G.at(-8.0,-22.6,0,-.3)});await g.run(1)
 await g.shot('04-cay',7,(a,k)=>t=>{k.walk([[0,-7.9,-22.5],[7,-8.25,-23.35]]);k.look([[0,-9.0,.55,-23.6,3]]);k.fov(k.mix(62,42,k.ease(t/7)))})
 await g.js(()=>{G.torch.toggle(true);G.power.fade('A',.12,.01);G.at(.9,-.6,Math.PI,0)});await g.run(1.5)
 await g.shot('05-kapi',6,(a,k)=>{const key=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}))
  return t=>{k.walk([[0,.7,.2],[2.6,.38,3.1],[3.2,.35,3.45],[6,.35,3.45]]);k.look([[0,0,1.75,4.95]]);k.fov(66);k.at(3.7,()=>key('KeyE',1));k.at(3.8,()=>key('KeyE',0));if(t>3.7&&t<4.4)k.shake(3);else k.shake(1)}})
}
