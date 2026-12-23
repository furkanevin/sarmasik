export default async function(c){
 await c.g?.close();const g=c.g=await c.game('#isikli')
 await g.js(()=>{G.events.enabled=false;window.B=oyun.bahce;B.enabled=false;G.clock(271)
  window.tus=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}))
  window.sahne=(p,b,s)=>{if(oyun.hide.active)oyun.hide.leave({silent:true});oyun.wound.reset();G.at(...p);B.koy(...b,s);B.mind.heard.length=0;B.mind.calm=1e9;B.mind.beam=1e9}
  window.hepsi=v=>{for(const r of ['A','B1','B2','B3','B4','B5','B6','C','D','E','F'])G.power.fade(r,v,.01)}
  window.flas=null;G.scene.traverse(o=>{if(o.isPointLight&&o.color.getHex()===0xa9c8e6)window.flas=o})})
 return await g.js(()=>!!flas)
}
