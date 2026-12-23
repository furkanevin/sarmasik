// Telefon: ahize her kalktığında başka görüşme, evin hâline uyan sözler. node tests/telefon.mjs [secim|oyun|sahne]
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {TALKS,choose,recording} from '../conversations.js'
import {open} from './ortak.mjs'
const part=process.argv[2]??'.'
const re=new RegExp(part)
if(re.test('secim')){
 for(const t of TALKS)t.lines.forEach((l,i)=>assert.ok(existsSync(`voices/${recording(t,i)}.mp3`),'Kayıt yok: '+recording(t,i)))
 const base={dark:false,tries:0,escaped:false,shears:false,dry:false,key:false,met:false}
 const calls=(place,c,n,heard=new Map())=>{const here=new Set(),out=[];for(let i=0;i<n;i++){const t=choose(place,c,heard,here);here.add(t.id);heard.set(t.id,Math.max(0,...heard.values())+1);out.push(t.id)}return out}
 for(let k=0;k<200;k++){
  const a=calls('ev',base,11);assert.equal(a[0],'ev');assert.equal(new Set(a).size,11,'Hepsi duyulmadan tekrar etti: '+a)
  const long=calls('salon',base,40);assert.ok(long.every((t,i)=>!i||t!==long[i-1]),'Aynı görüşme üst üste')
  // Yeniden açılan oyunda önceki oyunda duyulanlar sona kalır.
  const heard=new Map();const first=calls('ev',base,4,heard),again=calls('ev',base,4,heard)
  assert.ok(!again.some(t=>first.includes(t)),'Yeni oyun başa döndü: '+first+' / '+again)
 }
 assert.equal(calls('ev',{...base,dark:true},2)[1],'karanlik')
 assert.deepEqual(calls('salon',{...base,tries:1},2),['salon','takildin'])
 assert.deepEqual(calls('salon',{...base,tries:1,escaped:true},1),['donus'])
 assert.ok(calls('ev',{...base,shears:true,met:true},3).includes('tahta'))
 const all=calls('ev',base,40);for(const id of ['karanlik','takildin','makas','tahta','anahtar','yine','donus','salon'])assert.ok(!all.includes(id),id+' zamansız çıktı')
 console.log('görüşme seçimi tamam:',TALKS.length,'görüşme')
}
if(re.test('oyun')){
 const g=await open({hash:'#isikli',width:640,height:400,dir:'tmp/telefon'})
 try{
  await g.js(()=>{G.start();G.events.enabled=false});await g.run(.3)
  const seen=[]
  for(let i=0;i<9;i++){
   for(let k=0;k<2;k++){await g.js(k=>{if(!k)G.at(-7.84,-16.25);G.look(-8.69,.58,-16.17)},k);await g.run(.15)}
   assert.equal(await g.js(()=>G.act.current?.label()),'Ahizeyi kaldır')
   await g.key('KeyE');await g.run(.1)
   seen.push(await g.js(()=>G.extras.calls.talk));assert.ok(await g.js(()=>!document.querySelector('#call').hidden))
   await g.key('KeyE');await g.run(.1);assert.equal(await g.js(()=>G.extras.calls.active),false)
  }
  console.log(seen.join(' → '));assert.equal(new Set(seen).size,9,'Ahize aynı şeyi söyledi')
  assert.deepEqual(g.errors,[]);console.log('ahize tamam')
 }finally{await g.close()}
}
if(re.test('sahne')){
 const g=await open({hash:'#isikli',width:640,height:400,dir:'tmp/telefon'})
 try{
  await g.js(()=>{G.start();G.events.enabled=false});await g.run(.3)
  const enter=()=>g.js(()=>G.echo.enter({x:-5.5,z:-16.4,yaw:0,pitch:0},{cine:true}))
  const pos=()=>g.js(()=>({...G.pos,cine:!!G.echo.cine,near:G.echo.family.near}))
  await enter();await g.key('KeyW',2)
  let p=await pos();assert.ok(p.cine&&Math.abs(p.z+48)<.01,'Sahne sürerken oyuncu yürüyemez')
  await g.run(9);p=await pos();assert.ok(!p.cine,'Sahne bitmedi');assert.ok(Math.abs(p.yaw)<.05,'Kamera kaçış yönüne dönmedi');assert.ok(p.near>4,'Kaçış payı yok '+p.near)
  const z=p.z;await g.key('KeyW',1);p=await pos();assert.ok(p.z<z-1.2,'Denetim geri gelmedi')
  // Kımıldamayan yakalanır, sonraki açılış kısadır ve E ile geçilir.
  let t=0;while(await g.js(()=>G.echo.active)&&t<30){await g.run(1);t++}
  assert.ok(t>3&&t<30,'Bekleyen yakalanmalı '+t)
  await enter();await g.run(4);assert.equal((await pos()).cine,false,'Tekrar sahnesi uzun')
  assert.deepEqual(g.errors,[]);console.log('açılış sahnesi tamam; bekleyen',t,'saniyede yakalandı')
 }finally{await g.close()}
}
