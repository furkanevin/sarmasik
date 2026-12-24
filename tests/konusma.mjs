// Aynı anda tek söz: node tests/konusma.mjs [bölüm süzgeci]
// Kayıtlar gerçek saatle değil oyunun saatiyle çalınır (sanal ses saati). Oyunun her adımında çalan sözler
// sayılır, altyazının duyulan söze ait olduğu bakılır. İki söz birden duyulursa ya da biri ötekinin yazısını ezerse düşer.
// Bölümler: mektup, telefon, kaset, mesaj, at, mirilti, gec, ustkat, saklambac, soru, dusunce, durak
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {open} from './ortak.mjs'
const re=new RegExp(process.argv[2]??'.')
// Aynı uzunlukta kayıtlar vardır, sonları da dolgudur: ortasına bakılır.
const mark=b=>b.length+':'+b.substr(b.length>>1,60)
const names=Object.fromEntries(readdirSync('voices').filter(f=>f.endsWith('.mp3')).map(f=>[mark(readFileSync('voices/'+f).toString('base64')),f.slice(0,-4)]))
assert.equal(Object.keys(names).length,readdirSync('voices').filter(f=>f.endsWith('.mp3')).length)
const g=await open({hash:'#isikli',width:960,height:540,dir:'tmp/konusma'}),{js,run}=g
// Ses saati: play, pause, currentTime, ended ve duration oyunun saatini izler.
await js(names=>{
 const P=HTMLMediaElement.prototype,own=Object.fromEntries(['currentTime','ended','paused','duration'].map(k=>[k,Object.getOwnPropertyDescriptor(P,k)])),play=P.play,pause=P.pause
 const now=()=>window.__t??0,sesler=window.SESLER=[]
 const v=e=>{if(e.v===undefined){const b=e.src.split('base64,')[1]??'',n=names[b.length+':'+b.substr(b.length>>1,60)];e.v=n?{n,pos:0,on:false,from:0}:null;if(n)sesler.push(e)}return e.v}
 const at=e=>Math.min(e.v.pos+(e.v.on?now()-e.v.from:0),own.duration.get.call(e)||60)
 P.play=function(){const x=v(this);if(!x)return play.call(this);if(!x.on){x.on=true;x.from=now()}return Promise.resolve()}
 P.pause=function(){const x=v(this);if(!x)return pause.call(this);x.pos=at(this);x.on=false}
 Object.defineProperty(P,'currentTime',{get(){return v(this)?at(this):own.currentTime.get.call(this)},set(t){const x=v(this);if(x){x.pos=t;x.from=now()}else own.currentTime.set.call(this,t)}})
 Object.defineProperty(P,'ended',{get(){return v(this)?at(this)>=(own.duration.get.call(this)||60):own.ended.get.call(this)}})
 Object.defineProperty(P,'paused',{get(){return v(this)?!this.v.on||this.ended:own.paused.get.call(this)}})
 // Sözsüz mırıltı sayılmaz.
 const SOZSUZ=['bahce-mirilti']
 // Arkaya geçen yayın çalmayı sürdürür ama duyulmaz (muted).
 window.calan=()=>sesler.filter(e=>!e.paused&&!e.muted).map(e=>e.v.n)
 const KIMIN=[[/^olay-radyo/,'Radyo'],[/^olay-mektup/,'Mektup'],[/^kaset-/,'Kaset'],[/^olay-mesaj$/,'Sesli mesaj'],[/^olay-(say|kim)/,'Kız'],[/^olay-(yedi|arkani)/,'Fısıltı'],[/^bahce-/,'(Bahçıvan|Ses)']]
 window.kayitlar=[];window.ihlal=new Set();window.gecmis=[]
 // Her adımın denetimi
 window.bak=()=>{
  const c=calan().filter(n=>!SOZSUZ.includes(n)),call=document.querySelector('#call'),yazi=call.hidden?'':call.textContent
  if(c.length>1)ihlal.add('İKİ SES '+c.sort().join(' + '))
  if(calan().includes('bahce-mirilti')&&c.some(n=>/^bahce-/.test(n))&&(window.agiz=(window.agiz??0)+1)>6)ihlal.add('Bahçıvan konuşurken mırıldanıyor '+c);else if(!c.length)window.agiz=0
  if(c.length===1&&yazi){const k=KIMIN.find(([r])=>r.test(c[0]));if(k&&!new RegExp('^'+k[1]+'  ·  ').test(yazi))ihlal.add('YAZI '+c[0]+' duyulurken: '+yazi)}
  if(c[0]&&gecmis.at(-1)!==c[0])gecmis.push(c[0])
 }
 window.ses=n=>sesler.findLast(e=>e.v.n===n)
 G.start();G.events.enabled=false;oyun.bahce.enabled=false
},names)
const step=(sec,stop)=>js(async([sec,stop])=>{
 const f=stop&&eval(stop);window.__dt=1/30;let t=0
 for(let i=0;i<sec*30;i++){window.__draw=false;__loop();bak();t+=1/30;if(i%60===0)await new Promise(r=>setTimeout(r));if(f?.())break}
 window.__dt=0;return t
},[sec,stop&&`(${stop})`])
const call=()=>js(()=>{const c=document.querySelector('#call');return c.hidden?'':c.textContent}),hint=()=>js(()=>document.querySelector('#hint').textContent)
const yer=n=>js(n=>ses(n)?.currentTime??null,n),past=()=>js(()=>gecmis.splice(0)),now=()=>js(()=>calan())
// Bahçıvan'ı oyuncunun yanına koyar ve kendi ağzından konuşturur.
const bahce=(...a)=>js(([x,z])=>{window.adam=oyun.bahce.custody();adam.place(x,z,0,0);adam.visible=true},a)
const desin=n=>js(n=>adam.speak(n),n)
const temiz=async(soz=true)=>{await js(()=>{if(G.held.holding)G.held.drop();G.extras.calls.stop();if(G.extras.kaset.playing)G.extras.kaset.toggle();oyun.captive.birak();oyun.bahce.git();oyun.soz.hush();if(G.events.active)G.events.fire('nefes')});await step(7);await js(()=>{gecmis.length=0;agiz=0});if(soz)assert.deepEqual(await now(),[],'Susmadı')}
const haber=[.9,7.2,12.7,19.4,26.1,29.6,34.9]
// Radyo başkası konuşurken duyulmaz oldu, yayın yürüdü; ortalık boşalınca SIRADAKİ cümlesinin başında döndü (ya da haber bitti).
async function donus(was,label){
 const t=await step(60,()=>calan()[0]==='olay-radyo'||G.events.active!=='radyo'),at=await yer('olay-radyo');if(!(await now()).includes('olay-radyo')){assert.ok(was>14,label+': radyo dönmedi');return}
 assert.ok(t<60,label+': radyo dönmedi');assert.ok(at>was&&haber.some(s=>at>=s-.1&&at<s+.25),`${label}: ${was.toFixed(1)}. saniyede bölündü, ${at.toFixed(1)}. saniyeden sürdü`)
}
const PARTS={
 // B4: 38 saniyelik haber sürerken ablanın mektubu
 async mektup(){
  await js(()=>{G.at(-7.4,-22.4);G.events.fire('radyo')});await step(13);const was=await yer('olay-radyo');assert.ok(was>7.2)
  await js(()=>{const [x,,z]=oyun.yedinci.table;G.at(x+1,z);oyun.izler.items.mektup.read()});await step(1);assert.deepEqual(await now(),['olay-mektup']);assert.match(await call(),/^Mektup  ·  Sevgili/)
  await step(9.2);assert.deepEqual(await now(),['olay-mektup-2']);assert.match(await call(),/Annem halamla/);assert.equal(await js(()=>G.events.active),'radyo')
  await donus(was,'mektup');await step(.2)
  // Altyazı kaydın saniyesini izler, duraklama onu kaydırmaz.
  const kayma=await js(async bas=>{let kotu=0;const satir=[/şehir radyosu/,/altı kişiden/,/Aile en son/,/Ertesi sabah/,/bahçıvanı/,/aramalardan/,/Bir çocuk/];window.__dt=1/30;for(let i=0;i<30*24;i++){__loop();bak();const e=ses('olay-radyo'),k=bas.findLastIndex(s=>s<=e.currentTime-.05);if(calan()[0]==='olay-radyo'&&k>=0&&bas[k+1]-e.currentTime>.05&&!satir[k].test(document.querySelector('#call').textContent))kotu++}window.__dt=0;return kotu},haber)
  assert.equal(kayma,0,'Altyazı kaydı izlemedi: '+kayma+' adım')
 },
 // B3'te ahize kaldırılınca radyo bekler, hat kapanınca sürer.
 async telefon(){
  await js(()=>{G.at(-7.4,-17.5);G.events.fire('radyo')});await step(16);const was=await yer('olay-radyo');await js(()=>G.extras.calls.play('dede'));await step(1)
  assert.match((await now())[0],/^tel-dede/);assert.match(await call(),/^Dede  ·  /)
  await step(40,()=>!G.extras.calls.active);assert.deepEqual((await past()).filter(n=>/^tel/.test(n)),['tel-dede-1','tel-dede-2','tel-dede-3']);await donus(was,'telefon')
 },
 // Kaset anlatırken Bahçıvan konuşur: anlatıcı duyulmaz olur, bant yürür, yarım cümle geri dönmez; sonraki cümle duyulur.
 async kaset(){
  await js(()=>{G.at(-8.9,-8.62,Math.PI/2);G.extras.kaset.seek(1,0)});await bahce(-6,-8.9);await step(3);assert.deepEqual(await now(),['kaset-1'])
  await desin('bahce-ara-1');await step(1);assert.deepEqual(await now(),['bahce-ara-1']);const s=await js(()=>G.extras.kaset.state.s);await step(.5);assert.ok(await js(()=>G.extras.kaset.state.s)>s+.4,'Bant durdu')
  await past();await step(14,()=>calan()[0]==='kaset-2');const p=await past();assert.ok(!p.includes('kaset-1'),'Yarım cümle geri döndü');assert.ok((await now())[0]==='kaset-2'||p.includes('kaset-2'),'Sonraki cümle duyulmadı '+p)
  await js(()=>G.extras.kaset.seek(1,0));await step(1.4)
  // Odadan çıkınca susar, dönünce yine baştan.
  await step(1);await js(()=>G.at(-7.4,-16));await step(1);assert.deepEqual(await now(),[]);await js(()=>G.at(-8.9,-8.62,Math.PI/2));await step(1.5);assert.deepEqual(await now(),['kaset-1'])
 },
 // Açılış mesajı sürerken ahize kalkar: mesaj biter, geri gelmez.
 async mesaj(){
  await js(()=>{G.at(1.95,-11.2);oyun.mesaj.start()});await step(4);assert.deepEqual(await now(),['olay-mesaj']);assert.match(await call(),/^Sesli mesaj/);await js(()=>G.extras.calls.play('santral'));await step(1.5)
  assert.match((await now())[0],/^tel-santral/);assert.equal(await js(()=>oyun.mesaj.active),false);await step(45,()=>!G.extras.calls.active);await step(3);assert.deepEqual(await now(),[]);assert.ok(!(await past()).slice(1).includes('olay-mesaj'))
 },
 // B4: haber sürerken tahta at ele alınır.
 async at(){
  await js(()=>{G.events.fire('radyo');const p=oyun.toy.horse.position;G.at(p.x-1,p.z-.5)});await step(11);const was=await yer('olay-radyo')
  for(let i=0;i<2;i++){await js(()=>{const p=oyun.toy.horse.position;G.look(p.x,p.y,p.z)});await step(.1)}
  assert.equal(await js(()=>G.act.current?.label()),'Oyuncağı al');await js(()=>G.act.use());await step(1.8);assert.deepEqual(await now(),['olay-oyuncak']);assert.equal(await hint(),'Bunu… bir yerden hatırlıyorum.');assert.equal(await call(),'')
  await donus(was,'at')
 },
 // Bahçıvan'ın bir ağzı var: mırıltı söze karışmaz, tehlike sözü gündelik sözü keser.
 async mirilti(){
  await js(()=>G.at(0,-9));await bahce(1.5,-9);await step(.2);await js(()=>adam.hum());await step(1);assert.deepEqual(await now(),['bahce-mirilti']);await desin('bahce-ara-1');await step(.6);assert.deepEqual(await now(),['bahce-ara-1'],'Mırıltı susmadı')
  await js(()=>{G.sound.voice('bahce-yedi-1',{ad:'Bahçıvan',satir:'Altısını buldum. Biri evde yoktu.'})});await step(.3);await desin('bahce-gordu-1');await step(.3);assert.deepEqual(await now(),['bahce-gordu-1']);assert.match(await call(),/Oradasın/)
  await step(6);assert.ok(!(await past()).includes('bahce-yedi-1'),'Geç kalmış söz söylendi')
 },
 // Telefon sürerken gündelik söz sırasını bekler, gelmeyince düşer. Tehlike sözü görüşmeyi bitirir: hat kapanır, geri gelmez.
 async gec(){
  await js(()=>{G.at(0,-9);G.extras.calls.play('santral')});await bahce(1.5,-9);await step(1);await desin('bahce-ara-1');await step(8);assert.ok(!(await past()).includes('bahce-ara-1'));const n=(await now())[0]??'tel-santral'
  assert.match(n,/^tel-santral/);await step(20,()=>/^tel/.test(calan()[0]??''));await step(.8);await past();await desin('bahce-gordu-1');await step(.5);assert.deepEqual(await now(),['bahce-gordu-1']);await past();assert.ok(!await js(()=>G.extras.calls.active),'Hat açık kaldı')
  await step(8);assert.ok(!(await past()).some(n=>/^tel/.test(n)),'Kesilen görüşme geri geldi')
 },
 // Yakalanınca: o an kim konuşuyorsa susar ve bir daha kaldığı yerden sürmez. Bahçıvan gerçekten kovalar ve vurur.
 async yakala(){
  const kur={yalin:()=>{},radyo:()=>G.events.fire('radyo'),kaset:()=>G.extras.kaset.seek(1,0),telefon:()=>G.extras.calls.play('dede')},yer={yalin:[0,-7.5],radyo:[-7.4,-22.4],kaset:[-8.9,-8.62],telefon:[1.95,-11.2]},don=[]
  for(const [ad,f] of Object.entries(kur)){
   await temiz();await js(([x,z])=>{oyun.captive.count=1;oyun.wound.reset();G.at(x,z,0);window.iz=[];window.eski={}},yer[ad]);await js(f);await step(ad==='radyo'?6:2.4)
   await js(([x,z])=>{oyun.bahce.enabled=true;const p=oyun.bahce.nav.near(x+2.6,z-1.2,2.5)??[x+2,z];oyun.bahce.koy(...p,0,'kovalama');oyun.bahce.mind.last=[x,z];oyun.bahce.mind.lost=0},yer[ad])
   // Her adımda: hangi söz hangi saniyede başladı ya da yeniden başladı
   const olan=await js(async()=>{window.__dt=1/30;window.__draw=false;let t=0,tutuldu=null;for(let i=0;i<30*42;i++){__loop();bak();t+=1/30;const c=calan().filter(n=>n!=='bahce-mirilti')[0]??null;if(c!==eski.c){if(c)iz.push([+t.toFixed(1),c,+ses(c).currentTime.toFixed(1)]);eski.c=c}if(tutuldu===null&&oyun.captive.up)tutuldu=+t.toFixed(1);if(i%90===0)await new Promise(r=>setTimeout(r))}window.__dt=0;return {tutuldu,iz}})
   const ilk=new Set();for(const [t,n,at] of olan.iz){if(ilk.has(n)&&!/^bahce/.test(n))don.push(ad+': '+n+' '+t+'. sn yeniden');ilk.add(n);if(at>.4&&t>.2)don.push(ad+': '+n+' '+at+'. saniyesinden')}
   console.log(' ',ad,'| yakalandı',olan.tutuldu,'|',olan.iz.map(a=>a.join(' ')).join(' → '));assert.ok(olan.tutuldu!==null,ad+': yakalanmadı')
   await js(()=>{oyun.captive.birak?.();oyun.captive.count=0;oyun.wound.reset();oyun.bahce.git();oyun.bahce.enabled=false})
  }
  assert.deepEqual(don,[],'Kesilen söz geri döndü');assert.equal(await js(()=>G.extras.kaset.playing),false)
 },
 // Üst katta uyanış: açık telefon susar, tezgâhtaki söz ve mırıltı birbirine karışmaz.
 async ustkat(){
  await js(()=>{G.at(1.95,-11.2);G.extras.calls.play('santral')});await step(2);await js(()=>oyun.captive.begin());await step(45);const p=await past();assert.ok(p.includes('bahce-sardim-1'),'Uyanış sözü yok: '+p);assert.ok(!p.slice(p.indexOf('bahce-sardim-1')).some(n=>/^tel/.test(n)))
 },
 // Kız sayarken Bahçıvan konuşur: sayım kesilir, olay kendini toplar.
 async saklambac(){
  await js(()=>{G.at(2.4,-14.6,1.57);G.events.fire('saklambac')});await bahce(1,-15.5);await step(2.8);assert.deepEqual(await now(),['olay-say']);assert.match(await call(),/^Kız  ·  /);await desin('bahce-gordu-2');await step(.6);assert.deepEqual(await now(),['bahce-gordu-2'])
  assert.ok(await step(20,()=>!G.events.active)<20,'Saklambaç bitmedi');const p=await past();assert.equal(p.filter(n=>n==='olay-say').length,1)
 },
 // Kızın son sorusunu hiçbir şey kesmez; ondan önce başlayan söz de bölünmez.
 async soru(){
  await js(()=>G.at(0,-9));await bahce(1.5,-9);await step(.2);await desin('bahce-cam-1');await step(.5);await js(()=>{window.soru=G.sound.voice('olay-kim',{ad:'Kız',satir:'Bizi ona kim verdi?'})});await step(.5);assert.deepEqual(await now(),['bahce-cam-1'])
  await step(4,()=>calan()[0]==='olay-kim');await step(.3);await desin('bahce-gordu-1');await step(.5);assert.deepEqual(await now(),['olay-kim']);await step(3);assert.equal(await js(()=>soru.done&&!soru.dropped),true);assert.ok(!(await past()).includes('bahce-gordu-1'))
 },
 // Duyulan söz ile düşünce yan yana okunur; biri ötekini silmez, kutuları çakışmaz.
 async dusunce(){
  await js(()=>{G.extras.calls.play('dede');G.at(-1.24,-9.6)});for(let i=0;i<2;i++){await js(()=>G.look(-1.24,1,-8.37));await step(.6)}
  assert.equal(await js(()=>G.act.current?.label()),'Makarayı dinle');await js(()=>G.act.use());await step(.3);const [a,b]=[await call(),await hint()];assert.match(a,/^Dede/);assert.match(b,/beş nota/)
  const gor=()=>js(()=>{const [a,b]=['#call','#hint'].map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(),c=getComputedStyle(e);return {t:r.top,b:r.bottom,h:r.height,f:c.fontFamily,z:c.fontSize,w:innerHeight}});return {a,b}})
  let r=await gor();assert.ok(r.a.h>10&&r.b.h>10,'Görünmüyor');assert.ok(r.a.b<=r.b.t,'Kutular çakışıyor');assert.deepEqual([r.a.f,r.a.z],[r.b.f,r.b.z],'İki ayrı yazı dili')
  for(const [w,h] of [[1920,1080],[1024,600],[700,900]]){await g.p.setViewportSize({width:w,height:h});r=await gor();assert.ok(r.a.b<=r.b.t&&r.b.b<=h,'Kutular çakışıyor '+w)}
  await g.p.setViewportSize({width:960,height:540})
  // Yeni söz başlasa da düşünce süresini doldurur.
  await step(2.8);assert.equal(await hint(),b,'Söz düşünceyi yuttu');assert.notEqual(await call(),'','Düşünce sözü yuttu');await step(2);assert.equal(await hint(),'')
 },
 // Duraklatınca hepsi susar, konum ilerlemez, dönünce aynı yerden sürer; sırasını bekleyen araya girmez.
 async durak(){
  await js(()=>{G.at(-7.4,-22.4);G.events.fire('radyo')});await step(8);await js(()=>G.extras.calls.play('dede'));await step(1.2);const n=(await now())[0],at=await yer(n);await js(()=>G.pause());assert.deepEqual(await now(),[],'Duraklatınca susmadı');await step(5);assert.deepEqual(await now(),[]);assert.equal(await yer(n),at)
  await js(()=>G.start());assert.deepEqual(await now(),[n]);await step(.3);assert.ok(await yer(n)>at)
 }
}
const kalan=[],t0=Date.now()
try{
 await step(1)
 for(const [name,part] of Object.entries(PARTS))if(re.test(name)){
  await temiz()
  try{await part();const kotu=await js(()=>[...ihlal]);assert.deepEqual(kotu,[]);console.log(name,'tamam')}
  catch(e){kalan.push(name);console.log(name,'DÜŞTÜ',e.message)}
  await js(()=>{ihlal.clear();G.start()})
 }
 assert.deepEqual(g.errors,[])
}finally{await g.close()}
console.log(((Date.now()-t0)/1000).toFixed(0)+' sn')
assert.deepEqual(kalan,[],'Düşen bölümler')
