// Yaralıyken yakalanınca bandın başa sarması, oyunun sıfırdan başlaması (geri-sar.js) ve ipuçlarının sırası: node tests/geri.mjs
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'
const g=await open({hash:'#isikli',width:960,height:600,dir:'tmp/geri'}),{js,run,key,shot}=g
try{
 await js(()=>{G.start();G.events.enabled=false;oyun.captive.count=1;oyun.bahce.enabled=true;Object.assign(G.puzzle.state,{shears:true});G.torch.toggle(true)})
 for(let i=0;i<8;i++){await js(i=>G.at([9.4,7.4,7.4,7.4,7.4,4,2,0][i],[-9,-9,-12,-14,-17,-16,-16,-14][i],i),i);await run(3,{draw:true,dt:1/10})}
 // Gerçek ölüm yolu: yaralı oyuncu vurulur, söz okunur, bant ilk kareye sarar, sayfa yenilenir.
 await js(()=>{oyun.wound.reset();oyun.wound.hit(0);G.at(7.4,-6.4,0);oyun.bahce.koy(7.4,-8.4,0,'devriye')})
 let t=0;for(;t<14&&!await js(()=>G.pos.ended);t+=.25)await run(.25);assert.ok(t<14,'Yaralı yakalanış oyunu bitirmedi');await run(1.6)
 assert.equal(await js(()=>document.querySelector('#yara b').textContent),'Yaralıyken tekrar yakalandın');assert.equal(await js(()=>document.querySelector('#geri').style.display),'none','Söz okunmadan bant sardı')
 await run(2.4);await run(.05,{draw:true});await shot('geri-sarma');assert.equal(await js(()=>document.querySelector('#geri').style.display),'block');assert.equal(await js(()=>document.querySelector('#bastan')),null)
 const nav=g.p.waitForNavigation({timeout:60000});await run(3).catch(()=>{});await nav
 for(let i=0;i<200&&!await js(()=>!!window.G).catch(()=>false);i++)await g.p.waitForTimeout(300)
 const s=await js(()=>({p:G.pos,s:{...G.puzzle.state},hurt:oyun.wound.hurt,papers:G.notes.papers.length,btn:document.querySelector('#panel button').textContent}))
 assert.deepEqual([s.p.room,s.p.ended,!!s.s.shears,s.s.pins,s.hurt,s.papers],['A',false,false,0,0,0],'Oyun sıfırdan başlamadı '+JSON.stringify(s));console.log('ölüm: sıfırdan başladı')
 await js(()=>{G.start();G.events.enabled=false;G.torch.toggle(true)})
 // İpuçları: sırayla, tekrarsız; kaset sürerken susar.
 await js(()=>{oyun.bahce.git();oyun.bahce.enabled=false;Object.assign(G.puzzle.state,{shears:false});G.puzzle.state.idle=0});const seen=[]
 for(let i=0;i<8;i++){const a=await js(()=>G.puzzle.state.idle);await run(51,{dt:1/10});const h=await js(()=>G.hint);if(h&&h!==seen.at(-1))seen.push(h)}
 console.log(seen);assert.equal(new Set(seen).size,seen.length,'İpucu tekrarladı');assert.ok(seen.length>=2)
 assert.deepEqual(g.errors,[]);console.log('ölüm ve ipuçları tamam')
}finally{await g.close()}
