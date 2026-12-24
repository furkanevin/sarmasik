// Ortak kurulum: her oyun açılışında bir kez.
export const kur=`
 window.B=oyun.bahce;B.enabled=false;G.events.enabled=false
 window.tus=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}))
 window.tik=()=>window.dispatchEvent(new MouseEvent('mousedown',{button:0}))
 window.hepsi=v=>{for(const r of ['A','B1','B2','B3','B4','B5','B6','C','D','E','F'])G.power.fade(r,v,.01)}
 window.sahne=(p,b,s)=>{if(oyun.hide.active)oyun.hide.leave({silent:true});oyun.wound.reset();G.at(...p);B.koy(...b,s);B.mind.heard.length=0;B.mind.calm=1e9;B.mind.beam=1e9}
 window.tut=(o,e,d)=>G.held.pick(o,{base:new G.T.Quaternion().setFromEuler(new G.T.Euler(...e)),distance:d})
 window.flas=null;G.scene.traverse(o=>{if(o.isPointLight&&o.color.getHex()===0xa9c8e6)window.flas=o})`
export const ac=async(c,hash)=>{await c.g?.close();const g=c.g=await c.game(hash);await g.js(k=>{(0,eval)(k)},kur);return g}
export default async()=>{}
