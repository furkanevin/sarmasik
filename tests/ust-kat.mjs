// Yakalanınca ne olur: node tests/ust-kat.mjs [bölüm süzgeci]
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'
const re=new RegExp(process.argv[2]??'.')
export async function start(o={}){
 const g=await open({hash:'#isikli',dir:'tmp/ust-kat',width:960,height:600,...o})
 await g.js(()=>{
  G.start();G.events.enabled=false;window.B=oyun.bahce;B.enabled=false
  window.sahne=(p,b,s='devriye')=>{if(oyun.hide.active)oyun.hide.leave({silent:true});oyun.wound.reset();G.keys.clear();G.at(...p);B.koy(...b,s);B.mind.heard.length=0;B.mind.calm=0;B.mind.beam=9}
 });await g.run(.5)
 return {...g,S:()=>g.js(()=>B.durum)}
}
const PARTS={
 async kural(){
  const g=await start(),{js,run,S}=g
  try{
   // İlk darbe öldürmez: ekran kararır, oyuncu yaralı uyanır, ilerlemesi durur.
   await js(()=>{Object.assign(G.puzzle.state,{shears:true,vine:true});sahne([7.4,-6.4,0],[7.4,-8.2,0],'kovalama')})
   for(let i=0;i<80&&!await js(()=>oyun.wound.down);i++)await run(.1)
   assert.ok(await js(()=>oyun.wound.down&&!G.pos.ended));await run(3.4)
   let d=await S();assert.deepEqual([d.hurt,await js(()=>oyun.wound.down),await js(()=>G.pos.ended)],[1,false,false]);assert.ok(await js(()=>G.puzzle.state.shears&&G.puzzle.state.vine))
   // Yaralıyken yakalanınca oyun biter, ekran kara kalır.
   await js(()=>{sahne([7.4,-6.4,0],[7.4,-8.2,0],'kovalama');oyun.wound.hit(0)});await run(.2)
   for(let i=0;i<80&&!await js(()=>oyun.wound.down);i++)await run(.1)
   await run(4);assert.ok(await js(()=>G.pos.ended));assert.equal(await js(()=>document.querySelector('#yara b').style.opacity),'1');assert.match(await js(()=>document.querySelector('#yara b').textContent),/Yaralıyken tekrar yakalandın/)
   assert.deepEqual(g.errors,[]);console.log('ilk ve ikinci yakalanış tamam')
  }finally{await g.close()}
 }
}
for(const [name,part] of Object.entries(PARTS))if(re.test(name)){const t=Date.now();await part();console.log(name,((Date.now()-t)/1000).toFixed(0)+' sn')}
