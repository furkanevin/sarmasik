import {ac} from './y0.mjs'
// Bahçıvan: eşik, kovalama, tabanca, şişe, yatağın altı, kanca
export default async function(c){
 const g=await ac(c,'#isikli')
 await g.js(()=>{G.clock(1630);oyun.captive.count=1;hepsi(1);G.power.fade('C',.1,.01);G.torch.toggle(false);sahne([7.9,-9.0,1.57],[-.6,-8.86,Math.PI/2],'dur');G.look(3.7,1.4,-8.86)});await g.run(1.2)
 await g.shot('20-esik',6.6,(a,k)=>t=>{k.at(.05,()=>B.go(6.3,-8.86,1.3));B.mind.grace=9;B.mind.meter=0;k.walk([[0,7.6,-9.0],[6.6,8.5,-9.05]]);k.look([[0,3.6,1.5,-8.86,4]]);k.fov(k.mix(54,38,k.ease(t/6)));k.at(4.2,()=>{G.torch.toggle(true);G.sound.at('fener-ac',null,{volume:.8})})})
 await g.js(()=>{for(const r of ['B4','B5','B6'])G.power.fade(r,.6,.01);G.torch.toggle(true);sahne([6.0,-23.66,1.57],[8.7,-23.66,-1.57],'dur')});await g.run(.8)
 await g.shot('21-kovala',4.4,(a,k)=>t=>{k.at(.03,()=>B.go(-7.4,-23.66,3.7));if(B.state!=='dur')B.koy(B.me.x,B.me.z,B.me.yaw,'dur');B.mind.grace=9;B.mind.meter=0;B.me.fast=true
   k.walk([[0,6.0,-23.66],[.3,5.2,-23.66],[3.3,-6.0,-23.66],[4.6,-7.4,-20.9]]);k.look(t<.75?[[0,0,1.35,-23.66,9]]:t<1.75?[[0,B.me.x,1.55,B.me.z,15]]:t<3.2?[[0,-11,1.3,-23.66,12]]:[[0,-7.4,1.2,-16,9]]);k.fov(80);k.shake(4)})
 // Tabanca: karanlık atölyede üstüne gelir.
 await g.js(()=>{hepsi(.35);G.torch.toggle(true);sahne([7.4,-6.7,0],[7.4,-11.6,0],'kovalama');B.mind.grace=9;oyun.arms.give('tabanca')});await g.run(.7)
 await g.shot('33-silah',2.8,(a,k)=>t=>{B.mind.grace=t<.9?9:0;k.look([[0,B.me.x,1.32,B.me.z,11]]);k.fov(k.mix(64,52,k.ease(t/.8)));k.shake(t<.8?1.4:2.4);k.walk([[0,7.4,-6.9],[2.8,7.4,-6.5]]);k.at(.8,()=>tik())})
 await g.js(()=>{B.git();oyun.wound.reset();oyun.arms.drop();G.at(-7.4,-14.3,0);oyun.arms.give('sise');for(const r of ['B3'])G.power.fade(r,.5,.01);sahne([-7.4,-13.9,0],[-7.4,-17.9,0],'kovalama');B.mind.grace=9});await g.run(.8)
 await g.shot('34-sise',2.4,(a,k)=>t=>{B.mind.grace=9;k.look([[0,B.me.x,1.4,B.me.z,11]]);k.fov(66);k.shake(2);k.at(.25,()=>tik())})
 // Yatağın altı
 await g.js(()=>{B.git();oyun.wound.reset();hepsi(1);G.torch.toggle(false);sahne([6.5,1.0,Math.PI],[7.4,-4.2,0],'dur');oyun.hide.enter(oyun.hide.spots.find(s=>s.id==='D'));window.__poz=2.6});await g.run(1.2)
 await g.shot('23-yatak',7.6,(a,k)=>t=>{k.at(.05,()=>{B.koy(7.6,-2.4,0,'dur');B.go(6.55,1.05,1.15)});B.mind.grace=9;B.mind.meter=0;k.at(4.3,()=>{B.stop();B.me.turn=0});if(t>5.2)B.me.bow=1,B.me.bend=Math.min(1,(t-5.2)*1.3);k.gaze(Math.atan2(-(B.me.x-6.42),-(B.me.z-2.28))*.8,.03,3);k.fov(k.mix(56,42,k.ease(t/5)))})
 await g.js(()=>{window.__poz=undefined;B.git();oyun.hide.leave({silent:true});oyun.wound.reset();G.power.fade('F',.8,.01);G.torch.toggle(true);sahne([7.4,-13.9,0],[7.5,-18.6,0],'dur')});await g.run(.8)
 await g.shot('22-vurus',4.5,(a,k)=>t=>{k.at(.05,()=>{B.koy(7.5,-18.6,0,'kovalama');B.mind.grace=0;B.mind.meter=1;B.mind.last=[7.4,-13.9];B.mind.sees=true});k.walk([[0,7.4,-14.6],[4,7.4,-13.7]]);k.look([[0,B.me.x,1.5,B.me.z,7]]);k.fov(74);k.shake(2)})
 return await g.js(()=>B.durum)
}
