export default async function(c){
 const g=c.g
 await g.js(()=>{hepsi(0);G.torch.toggle(false);window.__poz=1.15;const h=G.layout.apparitions.get('oğlan'),p=[-.7,2.7],q=[-2.3,2.45];h.pose('dur');h.place(...q,Math.atan2(p[0]-q[0],p[1]-q[1]));G.at(...p);window.__fov=33;G.look(q[0],1.2,q[1]);h.look(new G.T.Vector3(p[0],1.46,p[1]));h.show(1)});await g.run(.6)
 await g.shot('30-say5',1.4,(a,k)=>{const y0=G.pos;return t=>{k.fov(33);k.gaze(y0.yaw,y0.pitch);k.shake(.7);const m=G.cam.matrixWorld.elements;flas.position.set(m[12]+m[0]*.25,m[13]+.22,m[14]+m[2]*.25);const u=t-.1;flas.intensity=u<0?0:u<.05?46:26*Math.exp(-(u-.05)*3.1)}})
 await g.js(()=>{G.layout.apparitions.get('oğlan').hide();flas.intensity=0;window.__poz=undefined;hepsi(1)
  G.torch.toggle(true);for(const r of ['B4','B5','B6'])G.power.fade(r,.6,.01);sahne([6.0,-23.66,1.57],[8.7,-23.66,-1.57],'dur')});await g.run(.8)
 await g.shot('21-kovala',4.4,(a,k)=>t=>{k.at(.03,()=>B.go(-7.4,-23.66,3.7));if(B.state!=='dur')B.koy(B.me.x,B.me.z,B.me.yaw,'dur');B.mind.grace=9;B.mind.meter=0;B.me.fast=true
   k.walk([[0,6.0,-23.66],[.3,5.2,-23.66],[3.3,-6.0,-23.66],[4.6,-7.4,-20.9]]);k.look(t<.75?[[0,0,1.35,-23.66,9]]:t<1.75?[[0,B.me.x,1.55,B.me.z,15]]:t<3.2?[[0,-11,1.3,-23.66,12]]:[[0,-7.4,1.2,-16,9]]);k.fov(80);k.shake(4)})
 await g.js(()=>{B.git();oyun.wound.reset();G.power.fade('D',1,.01);G.power.fade('C',1,.01);G.torch.toggle(false);sahne([6.5,1.0,Math.PI],[7.4,-4.2,0],'dur');oyun.hide.enter(oyun.hide.spots[0]);window.__poz=2.6});await g.run(1.2)
 await g.shot('23-yatak',7.5,(a,k)=>t=>{k.at(.05,()=>{B.koy(7.6,-2.4,0,'dur');B.go(6.55,1.05,1.15)});B.mind.grace=9;B.mind.meter=0;k.at(4.3,()=>{B.stop();B.me.turn=0});if(t>5.2)B.me.bow=1,B.me.bend=Math.min(1,(t-5.2)*1.3);k.gaze(Math.atan2(-(B.me.x-6.42),-(B.me.z-2.28))*.8,.03,3);k.fov(k.mix(56,42,k.ease(t/5)))})
 await g.js(()=>{window.__poz=undefined;B.git();oyun.hide.leave({silent:true});oyun.wound.reset()})
}
