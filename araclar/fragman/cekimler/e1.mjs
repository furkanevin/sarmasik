export default async function(c){
 const g=c.g
 await g.js(()=>{window.B=oyun.bahce;B.git();G.puzzle.state.root=false;window.sahne=(p,b,s)=>{if(oyun.hide.active)oyun.hide.leave({silent:true});oyun.wound.reset();G.at(...p);B.koy(...b,s);B.mind.heard.length=0;B.mind.calm=1e9;B.mind.beam=1e9}
  G.power.fade('C',.12,.01);G.power.fade('B1',1,.01);G.torch.toggle(false);sahne([7.9,-9.0,1.57],[-.6,-8.86,Math.PI/2],'dur');G.look(3.7,1.4,-8.86)});await g.run(1.2)
 await g.shot('20-esik',7,(a,k)=>t=>{k.at(.1,()=>B.go(6.4,-8.86,1.25));B.mind.grace=9;B.mind.meter=0;k.walk([[0,7.6,-9.0],[7,8.6,-9.05]]);k.look([[0,3.6,1.45,-8.86,4]]);k.fov(k.mix(56,40,k.ease(t/6)));k.at(4.2,()=>{G.torch.toggle(true);G.sound.at('fener-ac',null,{volume:.8})})})
 await g.js(()=>{for(const r of ['C','B2','B1'])G.power.fade(r,.55,.01);sahne([6.4,-8.9,1.57],[9.8,-9.6,-1.57],'dur')});await g.run(.8)
 await g.shot('21-kovala',5,(a,k)=>t=>{k.at(.03,()=>{B.me.fast=true;B.go(-6.5,-8.86,3.5)});B.mind.grace=9;B.me.fast=true
   k.walk([[0,6.4,-8.9],[.5,5.2,-8.86],[2.6,-2.6,-8.86],[3.6,-6.2,-8.9],[4.4,-7.4,-10.4],[5,-7.4,-12.4]]);k.look(t<1.0?[[0,0,1.3,-8.86,8]]:t<2.0?[[0,B.me.x,1.5,B.me.z,13]]:t<3.3?[[0,-9,1.3,-8.9,11]]:[[0,-7.4,1.2,-16,9]]);k.fov(82);k.shake(4)})
 await g.js(()=>{G.power.fade('F',.8,.01);G.torch.toggle(true);sahne([7.4,-13.9,0],[7.5,-18.6,0],'dur')});await g.run(.8)
 await g.shot('22-vurus',4.5,(a,k)=>t=>{k.at(.05,()=>{B.mind.grace=0;B.mind.meter=1;B.mind.last=[7.4,-13.9];B.mind.sees=true;B.koy(7.5,-18.6,0,'kovalama')});k.walk([[0,7.4,-14.6],[4,7.4,-13.7]]);k.look([[0,B.me.x,1.5,B.me.z,7]]);k.fov(74);k.shake(2)})
 return await g.js(()=>B.durum)
}
