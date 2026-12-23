export default async function(c){
 await c.g?.close();const g=c.g=await c.game('')
 await g.js(()=>{G.events.enabled=false;oyun.bahce.enabled=false;G.clock(41)})
 // 1 · Karanlıkta telefon. Ekran kendiliğinden açılır, arkasında biri vardır.
 await g.js(()=>{G.at(.1,-8.6,-.9,-.1);G.power.fade('B1',.05,.01)});await g.run(1.2)
 await g.shot('01-telefon',12,(a,k)=>{const who=['dede','abla','amca','anne','oğlan','kız'],C=G.cctv,u=C.uniforms
  const jolt=t0=>{const d=k.t-t0;if(d>=0&&d<.4)u.glitch.value=Math.sin(Math.PI*d/.4);else if(d>=.4&&d<.5)u.glitch.value=0}
  return t=>{
   k.walk([[0,.1,-8.6],[2.6,1.55,-10.35],[4,1.72,-10.72],[12,1.8,-10.8]])
   k.look([[0,2.9,.9,-11.4],[4.6,3.1,1.08,-10.95,4],[7,3.1,1.12,-10.87,3]]);k.fov(t<4.4?70:k.mix(70,40,k.ease((t-4.4)/4)))
   k.at(4.3,()=>{G.sound.at('monitor',[3.1,1.15,-10.85],{volume:.6});C.on()});jolt(4.3)
   const put=(d,s,tone)=>{const at=C.beside(G.P,d,s);C.them.put(2,1,at[0],at[1],C.cam.position,tone)}
   k.at(7.2,()=>{G.sound.at('monitor',[3.1,1.15,-10.85],{volume:.5});put(-.15,1.6,.13)});jolt(7.2)
   k.at(8.5,()=>{G.sound.at('monitor',[3.1,1.15,-10.85],{volume:.5});put(.2,.98,.2)});jolt(8.5)
   k.at(9.7,()=>{G.sound.at('monitor',[3.1,1.15,-10.85],{volume:.5});const [x,z]=C.beside(G.P,.95,.34);C.them.put(2,0,x,z,C.cam.position,.5)});jolt(9.7)
  }})
 await g.js(()=>{G.cctv.off();G.power.fade('B1',0,.01)})
 // 2 · Pano ve şalter, camın ardındaki
 await g.js(()=>{const p=G.breakerBox.box.stand;G.at(.5,.6,.6,-.1)});await g.run(.6)
 await g.shot('02-salter',17,(a,k)=>{const b=G.breakerBox.box.box,m=[(b[0]+b[1])/2,(b[2]+b[3])/2,(b[4]+b[5])/2]
  const key=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}))
  return t=>{
   k.walk([[0,.5,.6],[2.4,-.75,-2.2],[3.2,-1.02,-2.86],[8.3,-1.02,-2.86],[10.3,-.2,-1.9],[17,.1,-2.1]])
   k.look([[0,m[0],m[1],m[2]],[8.6,.25,1.5,-4.95,4.5]]);k.fov(t<3?79:t<8?k.mix(79,58,k.ease((t-3)/2)):k.mix(58,50,k.ease((t-9.5)/5)))
   k.at(3.4,()=>key('KeyE',1));k.at(3.6,()=>key('KeyE',0))
   k.at(6.2,()=>key('KeyE',1));k.at(8,()=>key('KeyE',0))
  }})
 return await g.js(()=>[G.puzzle.state.power,G.act.current?.label?.(),G.hint])
}
