export default async function(c){
 const g=c.g
 await g.js(()=>{hepsi(1);G.power.fade('E',.5,.01);G.torch.toggle(true);G.at(2.9,-15.9,1.3,0);G.look(-1.35,1.1,-14)});await g.run(1)
 await g.shot('28-saklambac',4.5,(a,k)=>t=>{k.at(.03,()=>G.events.fire('saklambac'));k.walk([[0,2.9,-15.6],[4.5,1.6,-14.9]]);k.look([[0,-1.4,1.05,-14.3,4]]);k.fov(k.mix(60,40,k.ease(t/4)))})
 await g.js(()=>{G.events.fire('nefes');G.at(.2,-24.3,0,0);G.torch.toggle(false);G.power.fade('B5',.35,.01)});await g.run(1)
 await g.shot('29-camel',9,(a,k)=>t=>{k.at(.03,()=>G.events.fire('cam-yakin'));k.walk([[0,.2,-24.6],[7,.25,-25.75]]);k.look([[0,.35,1.45,-28,4]]);k.fov(k.mix(66,54,k.ease(t/6)))})
 return await g.js(()=>[G.events.active,G.pos])
}
