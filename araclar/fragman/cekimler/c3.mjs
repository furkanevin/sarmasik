export default async function(c){
 const g=c.g
 await g.js(()=>{const m=G.parts.drawer[1].userData.motion;if(!m.open)m.toggle();G.torch.toggle(false);G.power.fade('A',.8,.01);G.at(1.5,.6,-1.9,-.25);
  window.tut=(o,e,d)=>G.held.pick(o,{base:new G.T.Quaternion().setFromEuler(new G.T.Euler(...e)),distance:d})});await g.run(1)
 await g.shot('06-foto',7,(a,k)=>t=>{k.gaze(-1.9+.02*t,-.25);k.at(.05,()=>tut(G.parts.photo,[Math.PI/2,0,0],.2));k.fov(k.mix(56,30,k.ease(t/7)))
   if(t>.6)G.held.rotate(1.3*Math.sin(t*.8),.5*Math.cos(t*.7))})
 await g.js(()=>G.held.drop());await g.run(.8)
 await g.js(()=>{const p=oyun.toy.horse.position;G.torch.toggle(true);G.power.fade('B4',.3,.01);G.at(p.x-1.05,p.z-.4,0,0);G.look(p.x,p.y,p.z)});await g.run(1)
 await g.shot('08-at',9,(a,k)=>{const p=oyun.toy.horse.position.clone();return t=>{k.look(t<1?[[0,p.x,p.y+.05,p.z,6]]:[[0,p.x,p.y+.35,p.z,3]]);k.fov(t<1?50:k.mix(50,34,k.ease((t-3)/4)))
   k.at(.9,()=>tut(oyun.toy.horse,[.2,Math.PI-.4,0],.32));if(t>2.6&&t<3.6)G.held.rotate(0,-10.2*k.ease((t-2.6)/.3)*k.ease((3.6-t)/.3)*1.25);else if(t>1.6)G.held.rotate(.7*Math.sin(t),0)}})
 await g.js(()=>G.held.drop());await g.run(.8)
 await g.js(()=>{const n=oyun.yedinci.note.position;G.power.fade('B6',.25,.01);const r=1.15;for(let i=0;i<24;i++){const u=n.x+r*Math.cos(i*.2618),v=n.z+r*Math.sin(i*.2618);if(G.clear(u,v)){G.at(u,v,0,0);break}}G.look(n.x,n.y,n.z)});await g.run(1)
 await g.shot('09-not',5,(a,k)=>{const n=oyun.yedinci.note.position.clone();return t=>{k.look(t<.8?[[0,n.x,n.y,n.z,6]]:[[0,n.x,n.y+.3,n.z,3]]);k.fov(k.mix(52,34,k.ease(t/5)));k.at(.7,()=>tut(oyun.yedinci.note,[Math.PI/2,0,0],.24));if(t>1.3)G.held.rotate(.5*Math.sin(t*1.3),.3)}})
 await g.js(()=>G.held.drop());await g.run(.8)
}
