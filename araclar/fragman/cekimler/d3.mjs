export default async function(c){
 const g=c.g
 await g.js(async()=>{Object.assign(G.puzzle.state,{pressure:0,feed:false,drain:true});const {samples}=await import('/graft.js');for(const s of samples)G.puzzle.lock.collect(s);G.at(1.11,-17.26);G.look(2.2,1.0,-18.7)});await g.run(1)
 await g.shot('16-kok',6,(a,k)=>t=>{k.look([[0,2.2,1.0,-18.7,7],[2.9,2.2,.7,-18.7,5]]);k.fov(t<2.6?k.mix(66,56,t/2.6):k.mix(56,46,k.ease((t-2.6)/2)));k.at(.3,()=>tus('KeyE',1));k.at(2.6,()=>tus('KeyE',0));if(t>.4&&t<2.5)k.shake(2.6);else k.shake(1)})
 await g.js(()=>{G.at(1.11,-17.26);G.look(2.2,.62,-18.7)});await g.run(2.5)
 await g.js(()=>G.puzzle.lock.show());await g.p.addStyleTag({content:'#graft footer,#hint,#act,#aim,#logged{display:none!important}#graft{padding-bottom:0!important}#graft .dial{width:92vh!important}'})
 await g.shot('17-kilit',3.4,(a,k)=>{const L='DDDSDDDDSAAASAAA';return t=>{const n=Math.floor((t-.2)/.18);for(let i=0;i<L.length;i++)k.at(.2+i*.18,()=>{tus('Key'+L[i],1);tus('Key'+L[i],0)})}},null,{dom:true})
 await g.js(()=>{tus('Space',1);tus('Space',0)})
 await g.shot('18-anahtar',3.5,(a,k)=>t=>{k.look([[0,2.2,.5,-18.7,6]]);k.fov(k.mix(44,26,k.ease(t/3)))})
 return await g.js(()=>[G.puzzle.state.root,G.puzzle.state.unlocked])
}
