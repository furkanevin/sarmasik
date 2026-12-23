export default async function(c){
 const g=c.g
 await g.js(()=>{B.git();oyun.wound.reset();G.power.fade('D',.6,.01);G.torch.toggle(false);sahne([6.5,1.0,Math.PI],[7.4,-4.2,0],'dur');oyun.hide.enter(oyun.hide.spots[0])});await g.run(1.2)
 await g.shot('23-yatak',9,(a,k)=>t=>{k.at(.05,()=>{B.koy(8.2,-3.6,0,'dur');B.go(6.6,1.0,1.15)});B.mind.grace=9;B.mind.meter=0;k.at(5.4,()=>{B.stop();B.me.turn=0});if(t>6)B.me.bow=1,B.me.bend=Math.min(1,(t-6)*1.3);k.gaze(G.pos.yaw*0+Math.atan2(-(B.me.x-6.42),-(B.me.z-2.28))*.8,.06,3);k.fov(62)})
 await g.js(()=>{B.git();oyun.hide.leave({silent:true});oyun.wound.reset();G.torch.toggle(false);for(const r of ['B4','B5','B6'])G.power.fade(r,1,.01);G.at(8.3,-23.66,Math.PI/2,0)});await g.run(2)
 await g.shot('24-karartma',7,(a,k)=>t=>{k.at(.3,()=>G.events.fire('karartma'));k.look([[0,-7,1.5,-23.66,4]]);k.walk([[0,8.3,-23.66],[2,7.6,-23.66],[7,7.2,-23.66]]);k.fov(k.mix(62,44,k.ease(t/4)))})
 await g.js(()=>{G.events.fire('nefes');for(const r of ['A','B1'])G.power.fade(r,1,.01);G.puzzle.state.turned=true;G.puzzle.state.pins=2;if(G.glassDoor.open)G.glassDoor.toggle();G.at(.1,-1.0,0,.05);G.torch.toggle(true)});await g.run(2.5)
 await g.shot('25-cam',11,(a,k)=>t=>{k.at(.05,()=>G.events.finale());k.walk([[0,.1,-.6],[11,.02,-2.5]]);k.look([[0,0,1.5,-4.9,4]]);k.fov(k.mix(66,48,k.ease(t/10)))})
 return await g.js(()=>[B.durum.bend,G.glass.fig.map(f=>f.w)])
}
