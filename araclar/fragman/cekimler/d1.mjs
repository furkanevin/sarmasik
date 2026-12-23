export default async function(c){
 const g=c.g
 await g.js(()=>{for(const r of ['B1','B2','B3','B4','B5','B6','C','D','E','F','A'])G.power.fade(r,.7,.01);
  G.puzzle.state.code=[6,1,8,2];const d=[];G.scene.traverse(o=>{if(o.isMesh&&Math.abs(o.position.x+.262)<.001&&Math.abs(o.position.y-.1)<.001)d.push(o)});d.sort((a,b)=>a.position.z-b.position.z);window.drums=d;d.forEach((o,i)=>o.userData.turn=G.puzzle.state.code[i])})
 for(const [i,k] of ['B4','B3','B2','B1'].entries()){
  await g.js(k=>{const c=G.layout.clocks.find(q=>q.key===k);G.at(...c.stand);window.__fov=60;G.look(c.at[0],2,c.at[1])},k);await g.run(.7)
  await g.shot('10-saat'+i,1.6,([key,i],k)=>{const c=G.layout.clocks.find(q=>q.key===key);return t=>{k.look([[0,c.at[0],2,c.at[1],9]]);k.fov(k.mix(56,26,Math.min(1,t/1.6)**.6));k.shake(1.6)}},[k,i])
 }
 await g.js(()=>{G.at(9.42,-8.9);G.look(10.128,1,-8.9)});await g.run(2)
 for(let i=0;i<4;i++){
  await g.js(i=>{const z=-9.08+i*.12;window.__fov=30;G.at(9.45,z);G.look(10.128,1,z)},i);await g.run(.6)
  await g.shot('11-kadran'+i,i<3?1.5:6,([i],k)=>{const z=-9.08+i*.12,key=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}))
   return t=>{k.shake(.8);k.at(.4,()=>key('KeyE',1));k.at(.5,()=>key('KeyE',0));if(i<3||t<1.1){k.look([[0,10.128,1,z,9]]);k.fov(k.mix(27,22,t/1.5))}
    else{k.walk([[0,9.45,z],[1.1,9.45,z],[2.6,9.58,-8.9]]);k.look([[0,10.45,.97,-8.9,5]]);k.fov(k.mix(24,44,k.ease((t-1.1)/1.2)));k.at(4.3,()=>key('KeyE',1));k.at(4.4,()=>key('KeyE',0))}}},[i])
 }
 return await g.js(()=>[G.puzzle.state.code,G.puzzle.state.shears,G.puzzle.state.pins])
}
