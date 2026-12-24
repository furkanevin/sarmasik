import {ac} from './y0.mjs'
// 1957: radyo, sera, fotoğraf, çaylar, camın ardındaki bahçıvan, tahta at
export default async function(c){
 const g=await ac(c,'#isikli')
 await g.js(()=>{G.clock(612);G.torch.toggle(false);G.power.fade('B4',.55,.01);G.at(-7.6,-24.3,0,-.1)});await g.run(1.5)
 await g.shot('03-radyo',3.6,(a,k)=>t=>{k.walk([[0,-7.5,-24.6],[3.6,-7.12,-25.5]]);k.look([[0,-7.07,1.08,-26.7]]);k.fov(k.mix(52,38,k.ease(t/3.6)))})
 await g.js(()=>{G.at(-8.0,-22.6,0,-.3)});await g.run(1)
 await g.shot('04-cay',3.6,(a,k)=>t=>{k.walk([[0,-7.95,-22.6],[3.6,-8.25,-23.2]]);k.look([[0,-9.0,.55,-23.6,3]]);k.fov(k.mix(58,44,k.ease(t/3.6)))})
 await g.js(()=>{G.torch.toggle(true);G.power.fade('E',.45,.01);G.at(2.9,-15.0);G.look(-1.2,1.7,-18)});await g.run(1)
 await g.shot('15-sera',4,(a,k)=>t=>{k.walk([[0,3.0,-15.4],[4,1.5,-15.1]]);k.look([[0,1.0,2.3,-18.7,3],[1.0,-1.2,1.7,-18.4,2.4]]);k.fov(76)})
 await g.js(()=>{const m=G.parts.drawer[1].userData.motion;if(!m.open)m.toggle();G.torch.toggle(false);G.power.fade('A',.8,.01);G.at(1.5,.6,-1.9,-.25)});await g.run(1)
 await g.shot('06-foto',5,(a,k)=>t=>{k.gaze(-1.9+.02*t,-.25);k.at(.05,()=>tut(G.parts.photo,[Math.PI/2,0,0],.2));k.fov(k.mix(52,30,k.ease(t/5)));if(t>.6)G.held.rotate(1.3*Math.sin(t*.8),.5*Math.cos(t*.7))})
 await g.js(()=>G.held.drop());await g.run(.8)
 await g.js(()=>{G.power.fade('B3',.12,.01);G.power.fade('E',1,.01);G.at(-6.2,-15.3,-1.5,0)});await g.run(1.5)
 await g.shot('07-bahcivan',9,(a,k)=>t=>{k.at(.05,()=>G.events.fire('bahce-cam'));k.walk([[0,-6.2,-15.4],[4.5,-5.15,-15.55],[9,-5.1,-15.6]]);G.torch.sag(0);k.look([[0,-1.12,1.45,-16.2]]);k.fov(k.mix(64,30,k.ease(t/7)))})
 await g.js(()=>{G.events.fire('nefes');const p=oyun.toy.horse.position;G.torch.toggle(true);G.power.fade('B4',.28,.01);G.at(p.x-1.05,p.z-.4,0,0);G.look(p.x,p.y,p.z)});await g.run(4)
 await g.shot('08-at',5,(a,k)=>{const p=oyun.toy.horse.position.clone();return t=>{k.look([[0,p.x,p.y+.05,p.z,5]]);k.fov(k.mix(46,26,k.ease(t/5)));k.shake(.8)}})
 return await g.js(()=>G.events.active)
}
