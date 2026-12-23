export default async function(c){
 const g=c.g
 await g.js(()=>{B.git();oyun.wound.reset();G.puzzle.state.turned=false;for(const r of Object.keys({B4:1,B5:1,B6:1}))G.power.fade(r,.6,.01);G.torch.toggle(true);sahne([6.0,-23.66,1.57],[8.6,-23.66,-1.57],'dur')});await g.run(1)
 await g.shot('21-kovala',4.6,(a,k)=>t=>{k.at(.03,()=>B.go(-7.4,-23.66,3.7));B.mind.grace=9;B.mind.meter=0;B.me.fast=true
   k.walk([[0,6.0,-23.66],[.3,5.2,-23.66],[3.3,-6.0,-23.66],[4.6,-7.4,-20.9]]);k.look(t<.75?[[0,0,1.35,-23.66,9]]:t<1.75?[[0,B.me.x,1.55,B.me.z,15]]:t<3.2?[[0,-11,1.3,-23.66,12]]:[[0,-7.4,1.2,-16,9]]);k.fov(80);k.shake(4)
   if(t>1.75&&t<2.4)G.power.fade('B5',Math.random()<.5?.1:.7,.03)})
 await g.js(()=>{B.git();oyun.wound.reset();G.at(0,-23,0);G.energy(5)});await g.run(.5)
 await g.js(()=>{G.echo.enter({x:0,z:-23,yaw:0,pitch:0},{cine:true,comfort:false})})
 await g.shot('26-yanki',10.7,(a,k)=>t=>{window.__git=null})
 await g.shot('27-kosu',6,(a,k)=>{const z0=G.pos.z;return t=>{k.walk([[0,G.pos.x*0,z0],[2.4,-.1,z0-8.6],[6,-.3,z0-20]]);k.look(t<1.6?[[0,0,1.35,z0-30,8]]:t<2.7?[[0,G.echo.chaser.position.x,1.45,G.echo.chaser.position.z,14]]:[[0,0,1.35,z0-40,12]]);k.fov(80);k.shake(3.5)}})
 return await g.js(()=>[G.echo.active,G.pos])
}
