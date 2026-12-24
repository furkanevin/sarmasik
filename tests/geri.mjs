// Yaralıyken yakalanınca bandın geri sarılması (geri-sar.js) ve ipuçlarının sırası: node tests/geri.mjs
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'
const g=await open({hash:'#isikli',width:960,height:600,dir:'tmp/geri'}),{js,run,key,shot}=g
try{
 await js(()=>{G.start();G.events.enabled=false;oyun.captive.count=1;oyun.bahce.enabled=true;Object.assign(G.puzzle.state,{shears:true});G.at(9.4,-9,1);G.torch.toggle(true)})
 for(let i=0;i<8;i++){await js(i=>G.at([9.4,7.4,7.4,7.4,7.4,4,2,0][i],[-9,-9,-12,-14,-17,-16,-16,-14][i],i),i);await run(3,{draw:true,dt:1/10})}
 const spot=await js(()=>oyun.geri.spot);assert.ok(Math.hypot(spot.x-9.4,spot.z+9)<.3,'Dönüş noktası makasın yeri değil '+JSON.stringify(spot))
 // Gerçek ölüm yolu: yaralı oyuncu vurulur.
 await js(()=>{oyun.wound.reset();oyun.wound.rewind();G.at(7.4,-6.4,0);oyun.bahce.koy(7.4,-8.4,0,'devriye')})
 let t=0;for(;t<14&&!await js(()=>G.pos.ended);t+=.25)await run(.25);assert.ok(t<14,'Yaralı yakalanış oyunu bitirmedi');await run(3)
 assert.equal(await js(()=>document.querySelector('#yara b').textContent),'Yaralıyken tekrar yakalandın')
 await js(()=>{document.exitPointerLock=()=>{};});await g.p.waitForTimeout(2800)
 assert.deepEqual(await js(()=>[document.querySelector('#menu nav button').textContent,document.querySelector('#bastan').hidden]),['Kaydı geri sar',false])
 // Fare kilidi yerine: aynı yol, düğmenin sonrası.
 await js(()=>{oyun.geri.start(oyun.revive)});await run(1.2);await run(.05,{draw:true});await shot('geri-sarma');assert.ok(await js(()=>oyun.geri.active));await run(2.6)
 const s=await js(()=>({p:G.pos,h:oyun.wound.hurt,down:oyun.wound.down,b:oyun.bahce.durum,sh:G.puzzle.state.shears,act:oyun.geri.active,dark:document.querySelector('#yara b').style.opacity}));console.log(JSON.stringify(s.p),s.h,s.down,s.b.state,s.b.left)
 assert.ok(!s.p.ended&&!s.act&&s.h===1&&!s.down&&s.sh,'Oyun kaldığı yerden sürmüyor');assert.ok(Math.hypot(s.p.x-spot.x,s.p.z-spot.z)<.1);assert.equal(s.b.state,'yok');assert.ok(s.b.left>60)
 await js(()=>G.keys.add('KeyW'));await run(1);await js(()=>G.keys.clear());const q=await js(()=>G.pos);assert.ok(Math.hypot(q.x-spot.x,q.z-spot.z)>.3,'Geri sarınca yürünemiyor');await run(.1,{draw:true});await shot('geri-sonra')
 // İpuçları: sırayla, tekrarsız; kaset sürerken susar.
 await js(()=>{oyun.bahce.git();oyun.bahce.enabled=false;Object.assign(G.puzzle.state,{shears:false});G.puzzle.state.idle=0});const seen=[]
 for(let i=0;i<8;i++){const a=await js(()=>G.puzzle.state.idle);await run(51,{dt:1/10});const h=await js(()=>G.hint);if(h&&h!==seen.at(-1))seen.push(h)}
 console.log(seen);assert.equal(new Set(seen).size,seen.length,'İpucu tekrarladı');assert.ok(seen.length>=2)
 assert.deepEqual(g.errors,[]);console.log('geri sarma ve ipuçları tamam')
}finally{await g.close()}
