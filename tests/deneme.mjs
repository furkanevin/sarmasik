// Deneme menüsü (#dene): her sahne kurulur, beklenen an gerçekten gelir. node tests/deneme.mjs [sahne]
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'
const re=new RegExp('^('+(process.argv[2]??'.*')+')$'),g=await open({hash:'#dene',dir:'tmp/deneme',width:960,height:540}),{js,run,p}=g
// [en çok kaç saniyede, hangi koşul, koşuldan sonra kareye kadar]
const ne={
 on:[9,()=>oyun.bahce.caught,1.4],arka:[9,()=>oyun.bahce.caught,1.7],yatak:[9,()=>oyun.bahce.durum.caught==='sakli',1],cekip:[6,()=>oyun.bahce.durum.caught==='cekip',1.6],bayil:[32,()=>oyun.wound.down,.2],gec:[20,()=>__yakala.ara.s?.son?.ad==='oda'&&__yakala.ara.s.perde===0,1.4],
 soluk:[14,()=>G.sound.heard.some(n=>/^bahce-(soluk|kokla|tut)/.test(n)),.3],paravan:[16,()=>oyun.hide.settled&&oyun.bahce.near<2.6,.2],'paravan-bak':[1,()=>G.act.current?.label()==='Paravanın arkasına saklan',.3],adim:[1,()=>G.pos.room==='B1',.2],
 uyuyan:[14,()=>oyun.captive.up&&!oyun.wound.asleep&&oyun.captive.durum.kacis==='uyuyan',4],baca:[14,()=>oyun.captive.up&&!oyun.wound.asleep&&oyun.captive.durum.kacis==='baca',4],'baca-yol':[4,()=>G.act.current?.label()==='İn',.3],dolap:[14,()=>oyun.captive.up&&!oyun.wound.asleep&&oyun.captive.durum.kacis==='dolap',4],duvar:[14,()=>oyun.captive.up&&!oyun.wound.asleep&&oyun.captive.loft.print.visible&&oyun.captive.count===3,4],
 kadin:[4,()=>oyun.events.active==='cam-yakin',2.4],camda:[4,()=>oyun.events.active==='bahce-cam',2.4],monitor:[4,()=>oyun.events.active==='monitor',2],karyola:[4,()=>oyun.events.active==='karyola',3],karartma:[4,()=>oyun.events.active==='karartma',2.2],kosan:[4,()=>oyun.events.active==='cam-kosu',.6],
 'sera-1':[1,()=>true,.4],'sera-2':[1,()=>true,.4],'revir-levha':[1,()=>true,.4],vurulma:[2,()=>oyun.arms.held==='tabanca',.8],
 yara:[4,()=>oyun.wound.hurt===1,3],stamina:[1,()=>G.pos.room==='A',.2],donen:[2,()=>G.pos.room==='B2'&&oyun.donen.durum.esyalar.some(e=>e.id==='sandalye-b2'&&e.uyanik&&e.goruldu),.3],son:[30,()=>oyun.soz.speaking==='olay-neden',1]}
const kalan=[]
try{
 await js(()=>{document.querySelector('#dene').hidden=true;G.start()});await run(.5)
 const hepsi=await js(()=>deneme.sahneler);assert.deepEqual(hepsi.filter(s=>!ne[s]),[],'Sınanmayan sahne')
 for(const s of [...hepsi.filter(s=>s!=='son'),'son'].filter(s=>re.test(s))){
  const [en,kosul,sonra]=ne[s];await js(s=>{G.sound.heard.length=0;deneme.kur(s)},s);let t=0,oldu=false
  for(;t<=en&&!oldu;t+=.2){await run(.2);oldu=await js(kosul)}
  await run(sonra);await p.screenshot({path:'tmp/deneme/'+s+'.png'});console.log(s,oldu?'tamam '+t.toFixed(1)+' sn':'KALDI',oldu?'':JSON.stringify(await js(()=>[G.pos,oyun.events.active,oyun.bahce.state,oyun.bahce.near,G.hint,G.act.current?.label()])).slice(0,300));if(!oldu)kalan.push(s)
 }
 await js(()=>{G.pause();document.querySelector('#dene').hidden=false;deneme.sec('sozler')});await p.waitForTimeout(300);await p.screenshot({path:'tmp/deneme/menu.png'})
 assert.deepEqual(kalan,[]);assert.deepEqual(g.errors,[])
}finally{await g.close()}
