// Her odanın kendi ses yatağı (ortam.js): node tests/ortam.mjs
// Sınar: tüm odaların yatağı, elektrik kesikken floresanın susması, su basıncı,
// 2 saniyelik oda geçişi, duraklatınca durması, Bahçıvan evdeyken tekil sesin susması.
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'

// Her oda için yürünür iç nokta [x,z] (layout.js ROOMS merkezleri)
const SPOTS=[
 ['A',0,2],
 ['B1',0,-8.86],
 ['B2',-7.4,-8.86],
 ['B3',-7.4,-16.26],
 ['B4',-7.4,-23.66],
 ['B5',0,-23.66],
 ['B6',7.4,-23.66],
 ['C',7.4,-8.86],
 ['D',7,-1],
 ['E',0,-16.26],
 ['F',7.4,-16.26]
]

const g=await open({hash:'#isikli',dir:'tmp/ortam',width:1280,height:720}),{js,run}=g
const read=()=>js(()=>window.ortam?.state??null)
const active=()=>js(()=>window.ortam?.active??null)

try{
 await js(()=>{G.start();G.events.enabled=false;oyun.bahce.enabled=false;oyun.captive.count=1})
 await run(2.2)

 // 1) Tüm zemin odaları (A, B1-B6, C, D, E, F): her odada yalnız kendi yatağı açık,
 // sabit odada yatak kazançları dalgalanmaz (nefes/kabarıp inme yok).
 for(const [id,x,z] of SPOTS){
  await js(([x,z])=>G.at(x,z),[x,z])
  await run(2.2)
  const s=await read(),a=await active()
  assert.ok(s,'ortam kurulmadı')
  assert.equal(s.room,id,'Oda algılanmadı: '+id)
  assert.deepEqual(Object.keys(a),[id],'Yalnız aktif oda açık olmalı ('+id+'): '+JSON.stringify(a))
  assert.ok(s.beds[id].mix>.99&&s.beds[id].gain>0,id+' ana yatağı açılmadı')
  assert.ok(s.beds[id].extraGain>0,id+' ikincil katmanı ('+s.beds[id].extra+') açılmadı')
  // Sabit odada 2.5 sn beklerken kazanç oynamaz (LFO/nefes yasak).
  const g0=s.beds[id].gain,e0=s.beds[id].extraGain
  await run(2.5)
  const s2=await read()
  assert.equal(s2.beds[id].gain,g0,id+' yatağı dalgalanıyor')
  assert.equal(s2.beds[id].extraGain,e0,id+' ikincil katmanı dalgalanıyor')
 }
 console.log('  11 oda yatağı ve sabitlik tamam')

 // 2) Üst kat (U): çatı ve fener
 await js(()=>oyun.captive.begin())
 await run(2.2)
 {
  const s=await read(),a=await active()
  assert.equal(s.room,'U','Üst kat algılanmadı')
  assert.deepEqual(Object.keys(a),['U'],'Üst katta yalnız U açık olmalı: '+JSON.stringify(a))
  assert.ok(s.beds.U.gain>0&&s.beds.U.extraGain>0,'Üst kat çatı/fener yatağı açık değil')
 }
 await js(()=>{oyun.captive.birak();oyun.bahce.git()})
 console.log('  üst kat (U) yatağı tamam')

 // 3) Elektrik kesikken floresan (B1, B2, B6) susar, elektrik gelince geri gelir.
 for(const [id,x,z] of [['B1',0,-8.86],['B2',-7.4,-8.86],['B6',7.4,-23.66]]){
  await js(([x,z])=>{G.power.full();G.at(x,z)},[x,z])
  await run(2.2)
  const lit=await read()
  assert.ok(lit.beds[id].extraGain>0,id+' elektrik varken floresan açık olmalı')
  await js(()=>G.power.cut())
  await run(.6)
  const dark=await read()
  assert.equal(dark.beds[id].extraGain,0,id+' elektrik kesikken floresan susmadı')
  assert.ok(dark.beds[id].gain>0,id+' oda tabanı kalmalı')
 }
 await js(()=>G.power.full())
 await run(.6)
 console.log('  floresan elektrik kesintisi (B1/B2/B6) tamam')

 // 4) F pompa ve E sera: su basıncı sıfırlanınca boru/keseler susar.
 await js(()=>G.at(7.4,-16.26))
 await run(2.2)
 assert.ok((await read()).beds.F.extraGain>0,'F basınç varken boru suyu açık olmalı')
 await js(()=>{G.puzzle.state.pressure=0})
 await run(.8)
 {
  const f=await read()
  assert.equal(f.beds.F.extraGain,0,'F basınç 0 iken boru suyu susmadı')
  assert.ok(f.beds.F.gain>0,'F boşluk yatağı kalmalı')
 }
 await js(()=>G.at(0,-16.26))
 await run(2.2)
 {
  const e=await read()
  assert.equal(e.beds.E.extraGain,0,'E basınç 0 iken keselerin hattı susmadı')
  assert.ok(e.beds.E.gain>0,'E cam ardı rüzgârı kalmalı')
 }
 await js(()=>{G.puzzle.state.pressure=1})
 await run(.8)
 assert.ok((await read()).beds.E.extraGain>0,'E basınç dönünce keselerin hattı açılmadı')
 console.log('  F/E basınç katmanları tamam')

 // 5) Oda değişince iki saniyede yumuşak geçiş (B1 -> B3).
 await js(()=>G.at(0,-8.86))
 await run(2.2)
 assert.equal((await read()).beds.B1.mix,1)
 await js(()=>G.at(-7.4,-16.26))
 await run(1.0)
 {
  const mid=await read()
  assert.ok(mid.beds.B1.mix>.2&&mid.beds.B1.mix<.8,'1 sn sonunda eski oda (B1) ara değerde olmalı: '+mid.beds.B1.mix)
  assert.ok(mid.beds.B3.mix>.2&&mid.beds.B3.mix<.8,'1 sn sonunda yeni oda (B3) ara değerde olmalı: '+mid.beds.B3.mix)
 }
 await run(1.1)
 {
  const end=await read()
  assert.equal(end.beds.B1.mix,0,'2 sn sonunda eski oda (B1) susmalı')
  assert.equal(end.beds.B1.gain,0,'2 sn sonunda eski oda kazancı 0 olmalı')
  assert.equal(end.beds.B3.mix,1,'2 sn sonunda yeni oda (B3) tam açılmalı')
 }
 console.log('  2 saniyelik oda geçişi tamam')

 // 6) Bahçıvan evdeyken tekil sesler susar; gidince 25-70 sn aralığında çalar.
 await js(()=>{G.at(7,-1);oyun.bahce.koy(7.4,-8.86,0,'dur')})
 await run(2.2)
 const c0=await js(()=>window.ortam.count),n0=await js(()=>window.ortam.next)
 await run(10)
 assert.equal(await js(()=>window.ortam.count),c0,'Bahçıvan evdeyken tekil ses çaldı')
 assert.equal(await js(()=>window.ortam.next),n0,'Bahçıvan evdeyken tekil sayaç ilerledi')
 await js(()=>oyun.bahce.git())
 await run(n0+.25)
 const c1=await js(()=>window.ortam.count),last=await js(()=>window.ortam.last)
 assert.ok(c1>c0,'Bahçıvan gidince tekil ses çalmadı')
 assert.equal(last.room,'D','Tekil ses aktif odadan gelmedi')
 assert.ok(last.gap>=25&&last.gap<=70,'Tekil ses aralığı 25-70 sn dışında: '+last.gap)
 console.log('  tekil ses ve Bahçıvan susması tamam ('+last.kind+')')

 // 7) Duraklatınca durur (oyun saati, geçiş ve AudioContext).
 await js(()=>G.at(0,-8.86))
 await run(.8)
 await js(()=>G.pause())
 await g.p.waitForTimeout(80)
 const p0=await read(),ctxPaused=await js(()=>G.sound.context()?.ctx.state)
 assert.equal(ctxPaused,'suspended','Duraklatınca AudioContext askıya alınmadı: '+ctxPaused)
 await run(3.0)
 const p1=await read()
 assert.equal(p1.time,p0.time,'Duraklatınca ortam saati ilerledi')
 assert.equal(p1.next,p0.next,'Duraklatınca tekil sayaç ilerledi')
 assert.equal(p1.beds.B1.mix,p0.beds.B1.mix,'Duraklatınca oda geçişi ilerledi')
 await js(()=>G.start())
 await g.p.waitForTimeout(80)
 await run(1.5)
 const p2=await read(),ctxRun=await js(()=>G.sound.context()?.ctx.state)
 assert.equal(ctxRun,'running','Devam edince AudioContext açılmadı: '+ctxRun)
 assert.ok(p2.time>p1.time,'Devam edince ortam saati ilerlemedi')
 assert.equal(p2.beds.B1.mix,1,'Devam edince oda geçişi tamamlanmadı')
 console.log('  duraklatma ve devam tamam')

 assert.deepEqual(g.errors,[],'Tarayıcı hatası: '+g.errors.join(' | '))
 console.log('ortam sınaması TAMAM')
}finally{
 await g.close()
}
