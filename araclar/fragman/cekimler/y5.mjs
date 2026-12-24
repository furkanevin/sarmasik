import {ac} from './y0.mjs'
// Kısa anlar: kilit, makara, kaset, kök; karanlık koridor, yankı, camdaki eller, arkadaki altı kişi
export default async function(c){
 const g=await ac(c,'#isikli')
 await g.js(()=>{G.clock(840);hepsi(.4);G.torch.toggle(true);G.at(9.42,-8.9);G.look(10.128,1,-8.9)});await g.run(1);await g.js(()=>G.look(10.128,1,-8.9));await g.run(.3);await g.key('KeyE',.1);await g.run(1.2)
 await g.shot('40-kilit',2.4,(a,k)=>t=>{for(let i=0;i<4;i++){k.at(.1+i*.14,()=>{tus('KeyW',1);tus('KeyW',0)})}k.at(.8,()=>{tus('KeyD',1);tus('KeyD',0)});for(let i=0;i<6;i++)k.at(1.0+i*.14,()=>{tus('KeyS',1);tus('KeyS',0)})})
 await g.key('KeyE',.1);await g.run(1.2)
 await g.js(()=>{hepsi(.25);G.at(-1.24,-9.6);G.look(-1.24,1,-8.37)});await g.run(.8)
 await g.shot('41-makara',2,(a,k)=>t=>{k.at(.02,()=>{tus('KeyE',1);tus('KeyE',0)});k.look([[0,-1.24,1.0,-8.37,6]]);k.fov(k.mix(44,28,k.ease(t/2)))})
 await g.js(()=>{hepsi(.12);G.torch.toggle(false);G.at(-8.6,-8.7,Math.PI/2,-.1);G.extras.kaset.seek(6,3.2)});await g.run(1)
 await g.shot('42-kaset',2.4,(a,k)=>t=>{k.look([[0,-10.4,1.02,-8.62,5]]);k.fov(k.mix(40,28,k.ease(t/2.4)))})
 await g.js(()=>{G.extras.kaset.seek(9,12.4);G.events.fire('kaset-son')});await g.run(.8)
 await g.shot('43-arkanda',3.6,(a,k)=>t=>{k.look(t<1?[[0,-10.4,1.02,-8.62,5]]:[[0,-6,1.45,-8.75,8.5]]);k.fov(t<1?k.mix(44,38,t):k.mix(66,58,k.ease((t-1)/1.5)));k.shake(1.6)})
 await g.js(()=>{G.events.fire('nefes');if(G.extras.kaset.playing)G.extras.kaset.toggle();hepsi(1);G.torch.toggle(false);G.at(8.3,-23.66,Math.PI/2,0)});await g.run(4)
 await g.shot('24-karartma',5,(a,k)=>t=>{k.at(.1,()=>G.events.fire('karartma'));k.look([[0,-7,1.5,-23.66,4]]);k.walk([[0,8.3,-23.66],[2,7.6,-23.66],[5,7.2,-23.66]]);k.fov(k.mix(60,42,k.ease(t/4)))})
 await g.js(()=>{G.events.fire('nefes');for(const r of ['A','B1'])G.power.fade(r,1,.01);G.puzzle.state.turned=true;G.puzzle.state.pins=2;if(G.glassDoor.open)G.glassDoor.toggle();G.at(.1,-1.0,0,.05);G.torch.toggle(true)});await g.run(3)
 await g.shot('25-cam',7.5,(a,k)=>t=>{k.at(.05,()=>G.events.finale());k.walk([[0,.1,-.6],[7.5,.02,-2.4]]);k.look([[0,0,1.5,-4.9,4]]);k.fov(k.mix(64,48,k.ease(t/7)))})
 await g.js(()=>{G.puzzle.state.turned=false;G.at(0,-23,0);G.energy(5)});await g.run(.5)
 await g.js(()=>{G.echo.enter({x:0,z:-23,yaw:0,pitch:0},{cine:true,comfort:false})})
 await g.shot('26-yanki',9.6,(a,k)=>t=>{window.__git=null})
 return await g.js(()=>G.echo.active)
}
