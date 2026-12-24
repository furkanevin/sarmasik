import {ac} from './y0.mjs'
// Karanlık ev: santral, şalter, halanın mesajı
export default async function(c){
 let g=await ac(c,'#isikli');const M=[3.1,1.12,-10.56]
 await g.js(()=>{G.clock(41);G.at(.1,-8.6,-.9,-.1);G.torch.toggle(false);for(const r of ['B1','B2','C'])G.power.fade(r,r==='B1'?.4:.05,.01)});await g.run(1.2)
 await g.shot('01-telefon',9.6,([M],k)=>{const C=G.cctv,u=C.uniforms
  const jolt=t0=>{const d=k.t-t0;if(d>=0&&d<.4)u.glitch.value=Math.sin(Math.PI*d/.4);else if(d>=.4&&d<.5)u.glitch.value=0}
  return t=>{k.walk([[0,.3,-8.9],[2.2,1.5,-10.2],[3.2,1.7,-10.55],[9.6,2.0,-10.6]]);k.look([[0,2.9,.9,-11.3],[3.0,...M,4.5]]);k.fov(t<3?66:k.mix(66,26,k.ease((t-3)/3)))
   k.at(3.2,()=>{G.sound.at('monitor',[3.1,1.15,-10.85],{volume:.6});C.on()});jolt(3.2)
   const put=(d,s,tone,b=1)=>{const at=C.beside(G.P,d,s);C.them.put(2,b,at[0],at[1],C.cam.position,tone);G.sound.at('monitor',[3.1,1.15,-10.85],{volume:.5})}
   k.at(5.9,()=>put(-.15,1.6,.13));jolt(5.9);k.at(6.95,()=>put(.2,.98,.2));jolt(6.95);k.at(8.2,()=>put(.95,.34,.5,0));jolt(8.2)}},[M])
 g=await ac(c,'')
 await g.js(()=>{G.clock(12);G.at(.9,-.6,Math.PI,0);G.torch.toggle(true)});await g.run(1.5)
 // Halanın mesajı: antre karanlık, kapı sarmaşık içinde.
 await g.shot('05-kapi',6.5,(a,k)=>t=>{k.walk([[0,.9,-.9],[2.8,.42,2.6],[3.8,.35,3.4],[6.5,.35,3.45]]);k.look([[0,.4,1.5,3.2],[1.2,0,1.6,4.95]]);k.fov(k.mix(72,58,k.ease(t/5)));k.at(4.1,()=>tus('KeyE',1));k.at(4.2,()=>tus('KeyE',0));if(t>4.1&&t<4.9)k.shake(3.4);else k.shake(1)})
 await g.js(()=>{G.clock(96);G.at(.5,.6,.6,-.1)});await g.run(.8)
 await g.shot('02-salter',15,(a,k)=>{const b=G.breakerBox.box.box,m=[(b[0]+b[1])/2,(b[2]+b[3])/2,(b[4]+b[5])/2]
  return t=>{k.walk([[0,.3,-.6],[1.6,-.8,-2.3],[2.4,-1.02,-2.86],[7.4,-1.02,-2.86],[9.4,-.2,-1.9],[15,.1,-2.1]]);k.look([[0,...m],[7.6,.25,1.5,-4.95,4.5]]);k.fov(t<2.2?79:t<7.1?k.mix(79,56,k.ease((t-2.2)/2)):k.mix(56,48,k.ease((t-8.6)/5)))
   k.at(2.6,()=>tus('KeyE',1));k.at(2.8,()=>tus('KeyE',0));k.at(5.2,()=>tus('KeyE',1));k.at(7.2,()=>tus('KeyE',0))}})
 return await g.js(()=>[G.puzzle.state.power,G.hint])
}
