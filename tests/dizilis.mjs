// Kasetin son sahnesi ve arkadaki altı kişi (events.js, 'kaset-son'): node tests/dizilis.mjs [bölüm]
// Ekranda kaç kişi belirdiyse o an arkada da o kadar kişi vardır; bakışın içinde kimse belirmez.
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'
const re=new RegExp(process.argv[2]??'.'),WHO=['dede','abla','amca','anne','oğlan','kız'],TV=[-8.6,-8.7,Math.PI/2]
const g=await open({hash:'#isikli',width:1280,height:720,dir:'tmp/dizilis'}),{js,run,shot}=g
const S=()=>js(who=>{const k=G.extras.kaset,P=G.pos,on=who.filter(w=>G.layout.apparitions.get(w).opacity>0)
 return {s:k.playing?+k.state.s.toFixed(1):null,event:G.events.active,on,ac:on.map(w=>{const p=G.layout.apparitions.get(w).group.position,a=Math.atan2(-(p.x-P.x),-(p.z-P.z))-P.yaw;return Math.round(Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))*180/Math.PI)})}},WHO)
const basla=async()=>{await g.p.reload({timeout:90000});await g.p.waitForFunction(()=>!!window.G,null,{timeout:90000,polling:300});await g.p.addStyleTag({content:'#panel{display:none!important}'})
 await js(tv=>{G.start();oyun.bahce.enabled=false;G.events.enabled=true;for(const n of G.events.names)if(n!=='kaset-son')G.events.done.add(n);G.torch.toggle(true);G.at(...tv)},TV);await run(1);await js(()=>G.extras.kaset.seek(9,2.6));await run(.1)}
const don=yaw=>js(y=>G.at(G.pos.x,G.pos.z,y,-.05),yaw)
const kadar=async(s)=>{for(let i=0;i<200&&(await S()).s<s&&(await S()).s!==null;i++)await run(.1)}
const PARTS={
 // İzleyen: ekranla aynı anda 1, 2, 4, 6 kişi. Dönünce hepsi oradadır, sonra ışık çekilir ve giderler.
 async birlikte(){
  await basla();const say=[]
  for(const [s,n] of [[4.2,0],[5.2,1],[7.7,2],[10.1,4],[12.5,6]]){await kadar(s);const d=await S();say.push(d.on.length);assert.equal(d.on.length,n,s+'. saniyede '+d.on);assert.ok(d.ac.every(a=>a>58),'Gözünün önünde belirdi '+d.ac)}
  assert.equal((await S()).event,'kaset-son');await don(TV[2]+Math.PI);await run(.5,{draw:true});await shot('donunce');assert.equal((await S()).on.length,6);assert.ok(await js(()=>G.extras.kaset.playing),'Kaset bitmeden görülmedi')
  await run(4);assert.equal((await S()).on.length,0,'Gitmediler');await run(6);assert.equal((await S()).event,null);assert.ok(await js(()=>G.sound.heard.includes('olay-yedi')));console.log('birlikte: ekranla aynı anda',say.join(', '))
 },
 // Erken dönen gelenleri bir an görür, çekilirler; sonraki kararmada yine arkasındadırlar.
 async erken(){
  await basla();await kadar(8);await don(TV[2]+Math.PI);await run(.16,{draw:true});assert.equal((await S()).on.length,2,'Erken dönen kimseyi görmedi');await shot('erken');await run(.4);assert.equal((await S()).on.length,0,'Erken dönüşte kaldılar');await don(TV[2]);await kadar(12.6);const d=await S();assert.equal(d.on.length,6);assert.ok(d.ac.every(a=>a>58));console.log('erken: çekildiler, sonra altısı da geldi')
 },
 // Hiç dönmeyen: kaset bitince de oradadırlar.
 async donmeyen(){
  await basla();await kadar(18.8);await run(1.5);const d=await S();assert.equal(d.s,null);assert.equal(d.on.length,6,'Kaset bitince gittiler');await don(TV[2]+Math.PI);await run(4);assert.equal((await S()).on.length,0);console.log('dönmeyen: kaset bittikten sonra da bekliyorlar')
 },
 // Yarıda çıkan ya da kapatan: kimse kalmaz, sahne sonraki izleyişte yeniden kurulur.
 async yarida(){
  await basla();await kadar(8);await js(()=>G.extras.kaset.toggle());await run(.5);let d=await S();assert.deepEqual([d.on.length,d.event],[0,null]);await js(()=>G.extras.kaset.seek(9,2.6));await kadar(12.5);assert.equal((await S()).on.length,6,'İkinci izleyişte gelmediler');console.log('yarıda: kapatınca gittiler, yeniden izleyince geldiler')
 }
}
try{for(const [ad,f] of Object.entries(PARTS))if(re.test(ad))await f();assert.deepEqual(g.errors,[]);console.log('diziliş tamam')}finally{await g.close()}
