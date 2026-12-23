export default async function(c){
 const g=c.g
 await g.js(()=>{window.tus=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}));G.at(9.6,-11.5);G.look(10.9,1.4,-11.5)});await g.run(.8)
 await g.shot('12-bag',4,(a,k)=>t=>{k.look([[0,10.75,1.42,-11.5,8]]);k.fov(k.mix(50,38,k.ease(t/3)));k.at(.3,()=>tus('KeyE',1));k.at(1.4,()=>tus('KeyE',0));k.at(2.0,()=>tus('KeyE',1));k.at(2.1,()=>tus('KeyE',0))})
 await g.js(()=>{G.at(8.9,-18.0);G.look(9.2,1.3,-19.8)});await g.run(.8)
 await g.shot('13-tahliye',4.5,(a,k)=>t=>{k.walk([[0,8.7,-17.5],[1.2,9.15,-18.3]]);k.look([[0,9.2,1.45,-19.8,8],[1.5,9.2,.95,-19.7,5]]);k.fov(t<1.5?52:60);k.at(1.0,()=>{G.look(9.2,1.5,-19.8);tus('KeyE',1)});k.at(1.1,()=>tus('KeyE',0))})
 await g.js(()=>{G.at(8.28,-18.9);G.look(8.2,1.55,-19.82)});await g.run(.6)
 await g.shot('14-ibre',3,(a,k)=>{return t=>{k.look([[0,8.2,1.55,-19.82,8]]);k.fov(k.mix(34,24,t/3));k.shake(1.8);G.puzzle.state.pressure=Math.max(.02,.92*(1-k.ease(t/2.4)))}})
 const s=await g.js(()=>({...G.puzzle.state}))
 await g.js(()=>{G.puzzle.state.pressure=1;G.puzzle.state.drain=false;G.puzzle.state.feed=true;G.at(2.9,-15.0);G.look(-1.2,1.7,-18)});await g.run(.8)
 await g.shot('15-sera',6,(a,k)=>t=>{k.walk([[0,3.0,-15.4],[6,1.0,-15.1]]);k.look([[0,1.4,2.4,-18.7,3],[1.8,-1.2,1.7,-18.4,2.2]]);k.fov(76)})
 return s
}
