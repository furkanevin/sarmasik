export default async function(c){
 const g=c.g,key=`(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}))`
 await g.js(()=>{oyun.bahce.git();G.events.fire('nefes');G.torch.toggle(false);G.power.fade('B3',.12,.01);G.power.fade('E',1,.01);G.at(-6.2,-15.3,-1.5,0)});await g.run(4)
 await g.shot('07-bahcivan',11,(a,k)=>t=>{k.at(.05,()=>G.events.fire('bahce-cam'));k.walk([[0,-6.2,-15.4],[4.5,-5.15,-15.55],[11,-5.1,-15.6]])
   G.torch.sag(0);k.look([[0,-1.12,1.45,-16.2]]);k.fov(k.mix(64,30,k.ease(t/7)))})
 await g.js(()=>{G.torch.toggle(true);G.power.fade('A',.5,.01);G.at(2.45,-.45,-1.4,-.9)});await g.run(.8)
 await g.shot('06-foto',7,([p],k)=>{const key=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}))
  return t=>{k.look([[0,...p,6]]);k.fov(t<1?56:k.mix(56,19,k.ease((t-1)/6)));k.at(.1,()=>key('KeyE',1));k.at(.2,()=>key('KeyE',0));if(t>1)G.held.rotate(.8*Math.sin(t*.9),.3*Math.cos(t*.7))}},[[2.88,.643,-.51]])
 await g.key('KeyE');await g.run(.8)
}
