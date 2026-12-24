// Hikâyenin sınaması: node tests/hikaye.mjs [bölüm süzgeci]
// Bölümler: kagitlar, fincan, mesaj, gunluk, ustkat, secim, hala, atla, teyze, amca, bahcivan, unutma, kenar
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {open} from './ortak.mjs'
const re=new RegExp(process.argv[2]??'.'),DIR='tmp/hikaye'
const start=async(o={})=>{
 const g=await open({hash:'#isikli',dir:DIR,...o})
 // Aynı yere iki kez bakılır: ilk karede kamera yeni yerine yürür.
 const aim=async(x,z,a,b,c)=>{for(let i=0;i<2;i++){await g.js(([x,z,a,b,c])=>{G.at(x,z);G.look(a,b,c)},[x,z,a,b,c]);await g.run(.1)}
  // Aşağı bakan öne eğilir: göz yerine oturunca bakış yeniden hedefe çevrilir.
  const label=()=>g.js(()=>G.act.current?.label()??null);for(let i=0;i<3&&await label()===null;i++){await g.run(.3);await g.js(([a,b,c])=>G.look(a,b,c),[a,b,c]);await g.run(.05)}
  return label()}
 const use=async(pose,want)=>{assert.equal(await aim(...pose),want,'Hedef '+pose);await g.key('KeyE');await g.run(.1)}
 return {...g,aim,use,hint:()=>g.js(()=>G.hint),papers:()=>g.js(()=>G.notes.papers),heard:n=>g.js(n=>G.sound.heard.includes(n),n)}
}
const calm=g=>g.js(()=>{G.start();G.events.enabled=false;oyun.bahce.enabled=false})
const YEARS=[1957,1974,1994,2013]
// Eşyanın yanındaki yürünebilir yerlerden, bakışla alınabildiği ilk nokta. Hiçbir ışınlanma ya da kestirme yok.
const reach=(g,id,label)=>g.js(([id,label])=>{
 const p=oyun.izler.items[id].paper.group.getWorldPosition(new G.T.Vector3()),y=p.y+.004;window.__dt=0;window.__draw=false
 for(const r of [.75,.95,1.15,1.35,1.55])for(let i=0;i<32;i++){
  const x=p.x+r*Math.cos(i*Math.PI/16),z=p.z+r*Math.sin(i*Math.PI/16);if(!G.clear(x,z))continue
  G.at(x,z);for(let k=0;k<2;k++){G.look(p.x,y,p.z);__loop()}
  if(G.act.current?.label()===label)return [x,z,p.x,y,p.z]
 }return null
},[id,label])
// Kâğıdı alır, elde okur, bırakır; günlüğe düştüğünü ve yerine döndüğünü doğrular.
async function read(g,id,label,{shot=true,entry=id}={}){
 await g.run(.2);const pose=await reach(g,id,label);assert.ok(pose,id+': yürünen hiçbir yerden alınamıyor');await g.use(pose,label);await g.run(1.6)
 assert.ok(await g.js(id=>G.held.settled&&G.held.object===oyun.izler.items[id].paper.group,id),id+' ele gelmedi');assert.ok((await g.papers()).includes(entry),id+' günlüğe düşmedi')
 // Kâğıt bütünüyle karenin içinde: köşeleri ekranın dışına taşmaz.
 const box=await g.js(id=>{const o=oyun.izler.items[id].paper,b=[];o.group.updateWorldMatrix(true,true);G.cam.updateMatrixWorld();for(const s of [-1,1])for(const t of [-1,1]){const v=new G.T.Vector3(s*o.w/2,t*o.h/2,0).applyMatrix4(o.group.matrixWorld).project(G.cam);b.push(Math.abs(v.x),Math.abs(v.y))}return Math.max(...b)},id)
 assert.ok(box<.99,id+' kareden taşıyor '+box.toFixed(2));if(shot){await g.run(.1,{draw:true});await g.shot(id)}
 if(await g.js(()=>G.held.back)){const q=await g.js(id=>oyun.izler.items[id].paper.group.quaternion.toArray(),id);await g.key('Space');await g.run(1.2);const d=await g.js(([id,q])=>Math.abs(oyun.izler.items[id].paper.group.quaternion.dot(new G.T.Quaternion(...q))),[id,q]);assert.ok(d<.1,id+' arkası çevrilmedi '+d);if(shot){await g.run(.1,{draw:true});await g.shot(id+'-arka')}}
 await g.key('KeyE');await g.run(1);assert.equal(await g.js(()=>G.held.holding),false)
 return pose
}
// Bulmacalar çözülmüş, anahtar elde: oyuncu antrede, Bahçıvan evin öbür yanında.
async function finale(g,{photo=true}={}){
 await g.js(p=>{G.start();oyun.bahce.enabled=false;for(const n of G.events.names)G.events.done.add(n);oyun.izler.photo.owned=p;Object.assign(G.puzzle.state,{shears:true,vine:true,feed:false,pressure:0,root:true,unlocked:true,pins:2,key:true});G.puzzle.vines.goal=1;G.puzzle.vines.at=.99;oyun.bahce.enabled=true;G.torch.toggle(true);G.at(-1,-8.8)},photo);await g.run(.5)
 await g.js(()=>G.at(.2,-2.6,3.14));await g.run(1);await g.js(()=>G.at(.4,1.8,3.14));await g.run(9)
 await g.use([1.32,3.5,1.32,1.45,4.9],'Anahtarı tak');assert.ok(await g.js(()=>G.puzzle.state.turned))
}
const DOOR=[.35,3.5,.35,1.45,4.95],FRAME=[1.95,3.75,2.03,1.49,4.98]
async function deal(g){await g.js(()=>G.at(.2,-1.7,0,-.2));let t=0;for(;t<26&&await g.js(()=>oyun.secim.dealt)<4;t+=.5)await g.run(.5);await g.run(1.2);assert.equal(await g.js(()=>oyun.secim.dealt),4,'Dört resim gelmedi');assert.ok(await g.heard('olay-kim'));return t}
async function take(g,who){
 const p=await g.js(w=>oyun.secim.cards.find(c=>c.who===w).group.position.toArray(),who);let pose=null
 for(const [a,b] of [[0,.95],[.35,.95],[-.35,.95],[.7,.7],[-.7,.7]]){if(!await g.js(([x,z])=>G.clear(x,z),[p[0]+a,p[2]+b]))continue;if(await g.aim(p[0]+a,p[2]+b,...p)==='Resmi al'){pose=[p[0]+a,p[2]+b,...p];break}}
 assert.ok(pose,who+' resmi alınamıyor');await g.key('KeyE');await g.run(1.5);assert.ok(await g.js(()=>G.held.settled));await g.key('KeyE');await g.run(1);assert.equal(await g.js(()=>oyun.secim.carrying),who)
}
async function place(g,who){await g.use(FRAME,'Resmi yerleştir');await g.run(.2);assert.deepEqual(await g.js(()=>[oyun.secim.chosen,oyun.secim.carrying]),[who,null])}
// Anahtar dönüşünden son kareye: sahneler sırayla geçer, düğme oyunu baştan başlatır.
async function ending(g,who,{skip=false,shots=true}={}){
 await finale(g);await g.use(FRAME,'Fotoğrafı yerleştir');await deal(g);await take(g,who);await place(g,who)
 // Seçim sürerken Bahçıvan camın ardında durur, saldırmaz; cam kapı oradan açılmaz.
 const b=await g.js(()=>({...oyun.bahce.durum,fig:G.glass.fig[6].w,open:G.glassDoor.open,hurt:oyun.wound.hurt}));assert.ok(b.z<-5.2&&!b.open&&!b.hurt&&b.fig>.8,'Bahçıvan camın ardında değil '+JSON.stringify(b))
 assert.equal(await g.aim(0,-3.2,.55,1.5,-4.9),null,'Seçim sürerken cam kapı açılabiliyor')
 // Banda birkaç gerçek kare girsin.
 await g.js(()=>G.at(.4,2.4,.4));await g.run(6,{draw:true});await g.use(DOOR,'Aç');assert.ok(await g.js(()=>G.pos.ended));assert.equal(await g.js(()=>document.querySelector('#hint').textContent.includes('sandım')),false)
 const seen=[];let t=0
 // Oyunun saati kayıtlardan hızlı aktığı için her söz burada en uzun payını bekler.
 for(;t<340&&!await g.js(()=>oyun.closing.done);t+=.25){
  await g.run(.25);const s=await g.js(()=>oyun.closing.scene);if(s===seen.at(-1))continue
  seen.push(s);if(skip&&s==='anlatı 3'){await g.key('KeyE');continue}
  if(shots){await g.run(1.7);t+=1.7;await g.p.waitForTimeout(1250);await g.run(.05,{draw:true});await g.shot('son-'+who.replace('ı','i').replace('ç','c')+(skip?'-atla':'')+'-'+s.replaceAll(' ','_').replaceAll('·',''))}
 }
 assert.ok(t<340,'Son bitmiyor: '+seen);return {seen,t,lines:await g.js(()=>oyun.closing.lines)}
}
async function finished(g){
 assert.equal(await g.js(()=>document.querySelector('#fade').classList.contains('bitti')),true);assert.match(await g.js(()=>document.querySelector('#fade p').textContent),/Kayıt süresi \d+:\d\d/)
 // Düğme bugünkü gibi sayfayı yeniler: oyun baştan başlar.
 const nav=g.p.waitForNavigation({timeout:60000});await g.js(()=>document.querySelector('#panel button').onclick());await nav
}
const TALE=['O yaz sen bendeydin','Sonra ablandan mektup','On bir ağustosta','Hepsini serada','Bahçıvan arkamda','Gece döndüğümde','Büyüdün','Bir kere o eve','Keşke sormasaydın','Ben senden hiçbir şey','Hepimiz buradayız']
const wrong=(who,line,save)=>async()=>{
 const g=await start()
 try{
  const {seen,t,lines}=await ending(g,who);assert.deepEqual(seen,['kapı','geri sarma','ses','kesik','kesik · son'],'Sıra '+seen);assert.equal(lines.length,1,'Fazla söz: '+lines);assert.match(lines[0],line);assert.ok(!/yanlış|hala/i.test(lines.join()),'Yanlış son cevabı ele veriyor')
  assert.ok(await g.js(()=>oyun.kayit.frames.length>1&&oyun.kayit.frames.some(f=>{const d=f.c.getContext('2d').getImageData(0,0,f.c.width,f.c.height).data;let s=0;for(let i=0;i<d.length;i+=40)s+=d[i];return s>2000})),'Bantta görüntü yok')
  const store=await g.js(()=>JSON.parse(localStorage.getItem('sarmasik-yanlis')));assert.equal(store.length,1);assert.equal(store[0].text,save);assert.match(store[0].day,/^\d+ \S+ \d\d$/)
  assert.deepEqual(g.errors,[]);await finished(g);console.log(who,'sonu tamam,',t.toFixed(0),'sn')
 }finally{await g.close()}
}
const PARTS={
 // Her ipucu kendi yerinden, yürünen bir noktadan bakışla alınır.
 async kagitlar(){
  const g=await start()
  try{
   await calm(g);await g.run(.4);assert.deepEqual(await g.papers(),[])
   // Sol çekmece: kartı alan adresi de görmüş olur.
   await g.use([2.57,-1.49,3.02,.74,-1.49],'Aç');await g.run(.8);await g.run(.1,{draw:true});await g.aim(2.57,-1.49,2.95,.68,-1.49);await g.shot('cekmece');await g.use([2.57,-1.49,2.912,.702,-1.49],'Aşı kartını al');await g.run(.2);assert.deepEqual(await g.papers(),['zarflar']);await read(g,'zarflar','Mektuplara bak')
   // Sağ çekmece: fotoğraf bir kez alınır, oyuncuda kalır; bulmacanın iki bilgisi eskisi gibi öğrenilir.
   await g.use([2.57,-.51,3.02,.74,-.51],'Aç');await g.run(.9);await g.use([2.57,-.51,2.9,.65,-.51],'Fotoğrafı al');await g.run(1.4);assert.ok(await g.js(()=>G.notes.has('fidan')&&G.notes.has('kural')));await g.run(.1,{draw:true});await g.shot('foto');await g.key('Space');await g.run(1.2,{draw:true});await g.shot('foto-arka');await g.key('KeyE');await g.run(1)
   assert.deepEqual(await g.js(()=>[oyun.izler.photo.owned,G.parts.photo.visible]),[true,false]);assert.equal(await g.aim(2.57,-.51,2.9,.65,-.51),'Kapat')
   // B2: baskı yalnız albüm açıkken görünür.
   assert.equal(await g.js(()=>oyun.izler.items.iskele.paper.group.visible),false);await g.use([-6.93,-8.35,-6.927,.5,-7.386],'Albümü aç');await g.run(1.4);await read(g,'iskele','Fotoğrafı al')
   await read(g,'amca','Mektubu oku');assert.equal(await g.aim(-7.84,-16.25,-8.69,.58,-16.17),'Ahizeyi kaldır','Mektup telefonun önünü kesiyor')
   for(const year of YEARS)await read(g,'bakim'+year,'Bakım fişini oku')
   assert.equal(await g.aim(-7.01,-25.67,-7.068,1.12,-26.77),'Frekansı ayarla')
   assert.equal(await g.aim(-8.85,-26.33,-8.85,2,-27.16),'İncele','Saatin önü kapalı')
   assert.equal(await g.aim(-8.85,-8.66,-10.32,1,-8.62),'Kaseti oynat')
   assert.equal(await g.aim(-1.91,-10.69,-2.85,1.38,-10.7),'Sera fişini oku')
   assert.equal(await g.aim(-5.49,-16.36,-4.22,.924,-16.36),'Plağın B yüzünü çal')
   // İğne takılıp başa sararsa not çıkmaz. Camlı kapıdan kurtulunca iki kutuda da görünür.
   const slips=()=>g.js(()=>['ninni','ninni5'].map(id=>oyun.izler.items[id].paper.group.visible))
   assert.deepEqual(await slips(),[false,false])
   await g.js(()=>{G.echo.enter(G.pos);for(let i=0;i<760&&G.echo.active;i++)G.echo.update(.02,0,-48,0,true)})
   await g.run(.2);assert.deepEqual(await g.js(()=>[G.echo.active,G.echo.escaped]),[false,false]);assert.deepEqual(await slips(),[false,false])
   assert.equal(await g.aim(-7.23,-17.24,-6.292,.421,-17.21),'Plakları karıştır')
   await g.js(()=>{G.echo.enter(G.pos);G.echo.update(.02,-3.6,-84.85,0,true)});await g.run(.3)
   assert.ok(await g.js(()=>G.echo.escaped));assert.deepEqual(await slips(),[true,true])
   await read(g,'ninni','Plaktaki notu oku');await read(g,'ninni5','Plaktaki notu oku',{entry:'ninni'})
   assert.equal(await g.aim(-7.23,-17.24,-6.292,.421,-17.21),'Plakları karıştır','Not kutunun önünü kapatıyor')
   await read(g,'zarf7','Zarfa bak');await read(g,'mektup','Mektubu oku');await g.js(()=>G.at(0,-23.7));await g.run(.4);await read(g,'not94','Notu oku')
   // C: iş emri makasın altındadır; makas durdukça okunmaz.
   assert.equal(await reach(g,'emir','Kâğıdı oku'),null,'Makas dururken kâğıt alınıyor');await solve(g);await g.use([9.58,-8.9,10.45,.97,-8.9],'Al');await g.run(.2);assert.ok((await g.papers()).includes('emir'),'Makası alan kâğıdı görmüş olmalı');await read(g,'emir','Kâğıdı oku')
   // D
   assert.equal(await reach(g,'teyze','Notu oku'),null,'Kapalı dolaptan kâğıt alınıyor');await g.use([8.23,-.46,9.93,1.32,-.46],'Aç');await g.run(1.4);await read(g,'teyze','Notu oku');assert.equal(await g.aim(8.23,-.46,9.93,1.32,-.46),'Aşı kartını al');await read(g,'doktor','Hasta kâğıdını oku')
   // E: makine kimsenin yolunu kesmez; not ancak çekmece açılınca görünür.
   assert.equal(await g.aim(.05,-14.6,.12,1.25,-15.4),'İncele');await g.key('KeyE');assert.match(await g.hint(),/Zaman ayarı yok/)
   assert.ok(await g.js(()=>{const q=[[2.9,-14.6]],seen=new Set(['29,-146']);for(const [x,z] of q)for(const [a,b] of [[.1,0],[-.1,0],[0,.1],[0,-.1]]){const u=+(x+a).toFixed(1),v=+(z+b).toFixed(1),k=Math.round(u*10)+','+Math.round(v*10);if(seen.has(k)||!G.clear(u,v)||Math.abs(u)>3.4||v<-19.6||v>-12.8)continue;seen.add(k);q.push([u,v])}return [[-1.35,-14],[1.1,-17.3],[-1.9,-16.1],[2.9,-17.2],[0,-13.2]].every(([x,z])=>[-1,0,1].some(i=>[-1,0,1].some(j=>seen.has((Math.round(x*10)+i)+','+(Math.round(z*10)+j)))))}),'Makine serada yolu kesiyor')
   const [far,direct]=await g.js(()=>[oyun.bahce.nav.reach(-1.35,-14,1.1,-17.3,40),Math.hypot(2.45,3.3)]);assert.ok(far<direct*2.2,'Bahçıvan serada dolanıyor '+far)
   assert.equal(await reach(g,'fisek','Notu oku'),null,'Kapalı çekmeceden kâğıt alınıyor')
   await g.js(()=>{Object.assign(G.puzzle.state,{pressure:.001,feed:false,drain:true})});await g.run(2);const front=await g.aim(2.6,-14.86,3.3,.76,-14.86);if(front){await g.key('KeyE');await g.run(1)}await read(g,'fisek','Notu oku')
   const papers=await g.papers();assert.equal(papers.length,16,papers.join(', '));assert.equal(new Set(papers).size,16,'Günlükte yinelenen kâğıt');assert.deepEqual(g.errors,[]);console.log('kâğıtlar tamam:',papers.join(', '))
  }finally{await g.close()}
 },
 async fincan(){
  const g=await start(),spot=[-8.1,-23.66],away=()=>g.aim(...spot,-7,1.4,-23.66)
  const visible=()=>g.js(()=>G.scene.getObjectByName('Yedinci fincan').visible)
  const age=()=>g.js(()=>G.scene.getObjectByName('Çay buharı').material.uniforms.age.value)
  try{
   await g.js(()=>{G.start();oyun.bahce.enabled=false;for(const n of G.events.names)if(n!=='fincan')G.events.done.add(n)})
   assert.ok(await g.js(([x,z])=>G.clear(x,z),spot))
   const cup=[...spot,-9.104,.52,-23.722],letter=[...spot,...await g.js(()=>oyun.izler.table)]
   await away();await g.run(1);assert.equal(await visible(),false)
   await g.use(letter,'Mektubu oku');await away();await g.run(23);assert.equal(await visible(),false,'Kâğıt hâlâ elde')
   await g.aim(...letter);await g.key('KeyE');await g.run(1)
   assert.notEqual(await g.aim(...cup),'Fincana bak');assert.equal(await visible(),false,'Sehpaya bakarken belirdi')
   const shot=async name=>{await g.js(()=>G.zoom(true));await g.aim(...cup);await g.run(.7);await g.shot(name);await g.js(()=>G.zoom(false))}
   await shot('fincan-once')
   await g.key('KeyJ');await away();assert.equal(await visible(),false,'Günlük açıkken belirdi')
   await g.js(()=>G.extras.calls.answer('salon'));await g.key('KeyJ');await g.run(.5);assert.equal(await visible(),false,'Görüşme sırasında belirdi')
   await g.js(()=>G.extras.calls.stop());await g.run(1);assert.ok(await visible());assert.ok(await g.heard('fincan'))
   await shot('fincan-sonra');await g.use(cup,'Fincana bak');assert.equal(await g.hint(),'Hâlâ sıcak.')
   const t=await age();assert.ok(t>0&&t<10);await g.js(()=>G.pause());await g.run(5);assert.equal(await age(),t,'Duraklatınca çay soğudu')
   await g.js(()=>G.start());await away();await g.run(38)
   assert.ok(await visible());assert.equal(await g.js(()=>G.scene.getObjectByName('Çay buharı').visible),false)
   assert.equal(await g.aim(...cup),'Fincana bak');assert.equal(await g.aim(...letter),'Mektubu oku')
   assert.deepEqual(await g.js(()=>[G.events.log.map(e=>e[0]),G.sound.heard.filter(n=>n==='fincan').length]),[['fincan'],1])
   assert.deepEqual(g.errors,[]);console.log('yedinci fincan tamam')
  }finally{await g.close()}
 },
 // Açılıştaki sesli mesaj ve sonradan bir kez kendiliğinden çalan telefon
 async mesaj(){
  const g=await start({hash:''}),call=()=>g.js(()=>{const c=document.querySelector('#call');return c.hidden?'':c.textContent})
  try{
   await g.js(()=>{G.start();oyun.bahce.enabled=false});const seen=[],from=await g.js(()=>G.pos);await g.js(()=>G.keys.add('KeyW'));let moved=0
   for(let t=0;t<17;t+=.5){await g.run(.5);const c=await call();if(c&&c!==seen.at(-1))seen.push(c);if(t===5){const p=await g.js(()=>G.pos);moved=Math.hypot(p.x-from.x,p.z-from.z);await g.js(()=>G.keys.clear())}}
   assert.equal(seen.length,6,'Mesaj eksik: '+seen);assert.ok(seen.every(s=>s.startsWith('Sesli mesaj')));assert.match(seen[0],/Filizim, benim/);assert.match(seen[2],/sağ çekmecesinde/);assert.ok(!/hala/i.test(seen.join()),'Ses kendini tanıtıyor');assert.ok(await g.heard('olay-mesaj'));assert.ok(moved>.8,'Mesaj sürerken yürünemiyor')
   assert.equal(await call(),'');assert.ok(!await g.heard('phone'),'Mesajın üstüne telefon çaldı');await g.run(20);assert.equal(await g.js(()=>oyun.extras.incoming),'bekliyor','Fotoğraf alınmadan aradı')
   // Fotoğraf elde, elektrik geldi: bir kez kendiliğinden çalar.
   await g.js(()=>{G.events.enabled=false;G.power.full();oyun.breakerBox.skip();oyun.izler.photo.owned=true});let t=0;for(;t<14&&await g.js(()=>oyun.extras.incoming)!=='caliyor';t+=.5)await g.run(.5);assert.ok(t<14,'Telefon çalmadı')
   await g.use([1.95,-11.2,2.888,.8,-11.472],'Telefona cevap ver');assert.equal(await g.js(()=>G.extras.calls.talk),'bakar');const talk=[];for(let i=0;i<60&&await g.js(()=>G.extras.calls.active);i++){const c=await call();if(c!==talk.at(-1))talk.push(c);await g.run(.5);await g.p.waitForTimeout(260)}
   assert.equal(talk.length,3,talk.join(' / '));assert.match(talk[2],/O sana bakar/);assert.equal(await g.js(()=>oyun.extras.incoming),'duyuldu');await g.run(60);assert.equal(await g.js(()=>oyun.extras.incoming),'duyuldu','Telefon bir daha çaldı')
   // Sonraki kaldırışlarda telefonun kendi sırası sürer.
   await g.use([1.95,-11.2,2.888,.8,-11.472],'Telefona cevap ver');assert.equal(await g.js(()=>G.extras.calls.talk),'ev');await g.key('KeyE')
   assert.deepEqual(g.errors,[]);console.log('mesaj ve telefon tamam')
  }finally{await g.close()}
 },
 // Kâğıtlar bölümü: gezinme, sabitleme, yan yana okuma; hepsi klavyeyle.
 async gunluk(){
  const g=await start(),now=()=>g.js(()=>G.notes.reading),big=()=>g.js(()=>[...document.querySelectorAll('#oku main canvas')].map(c=>{const r=c.getBoundingClientRect(),q=document.querySelector('#oku').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height),r.left>=q.left&&r.right<=q.right+1&&r.top>=q.top&&r.bottom<=q.bottom]}))
  try{
   await calm(g);await g.run(.3);await g.key('KeyJ');await g.key('ArrowRight');assert.equal(await now(),null,'Kâğıt yokken okuma açıldı');assert.ok(await g.js(()=>document.querySelector('.kagitlar').hidden));await g.key('KeyJ')
   await g.js(years=>{for(const id of ['zarflar','emir','mektup','ip',...years.map(y=>'bakim'+y),'ninni','ninni5'])oyun.izler.items[id].log();G.notes.paper({id:'foto',title:'Fotoğraf',pages:oyun.izler.photo.pages})},YEARS);await g.key('KeyJ');assert.equal(await g.js(()=>document.querySelectorAll('.kagitlar canvas').length),10);await g.p.waitForTimeout(150);await g.shot('gunluk')
   // En son bulunan kâğıttan başlar; fotoğrafın iki yüzü yan yana durur.
   await g.key('ArrowRight');assert.deepEqual(await now(),{at:'Fotoğraf',pin:null});await g.key('ArrowRight');assert.equal((await now()).at,'Fotoğraf · arkası');await g.key('ArrowDown');for(let i=0;i<9&&(await now()).at!=='Alet kutusundaki kâğıt';i++)await g.key('ArrowRight')
   assert.deepEqual(await now(),{at:'Alet kutusundaki kâğıt',pin:'Fotoğraf · arkası'});await g.p.waitForTimeout(200);const b=await big();assert.equal(b.length,2);assert.ok(b.every(([w,h,inside])=>w>380&&h>170&&inside),'Yan yana kâğıtlar küçük ya da taşıyor '+JSON.stringify(b));await g.shot('gunluk-yan-yana')
   // Sabitlenen ikinci kez karşısına gelmez; bırakılınca tek kâğıt kalır.
   const titles=[]
   for(let i=0;i<11;i++){await g.key('ArrowLeft');const {at,pin}=await now();assert.notEqual(at,pin);titles.push(at)}
   for(const title of [...YEARS.map(y=>'Bakım fişi · '+y),'Plak kabındaki not'])assert.ok(titles.includes(title),title)
   await g.key('ArrowUp');assert.equal(await now(),null);assert.equal(await g.js(()=>G.notes.open),true);await g.key('ArrowLeft');assert.ok(await now());await g.key('KeyJ');assert.deepEqual([await now(),await g.js(()=>G.notes.open)],[null,false]);await g.key('ArrowLeft');assert.equal(await now(),null,'Kapalı günlük yön tuşuna cevap verdi')
   // Kilit ekranının yanında yalnız kartlar durur, yön tuşları kilidindir.
   await g.js(()=>{G.puzzle.state.root=true;G.puzzle.lock.show();G.notes.toggle(true)});await g.run(.1);await g.key('ArrowRight');assert.equal(await now(),null);assert.equal(await g.js(()=>getComputedStyle(document.querySelector('.kagitlar')).display),'none')
   assert.deepEqual(g.errors,[]);console.log('günlük kâğıtları tamam')
  }finally{await g.close()}
 },
 // Üst kattaki notlar ele alınmaz: yalnız ayaktayken, yakından bir an bakınca günlüğe sessizce geçer.
 async ustkat(){
  const g=await start()
  try{
   await g.js(()=>{G.start();G.events.enabled=false;oyun.bahce.enabled=false;oyun.bahce.koy(7.4,-8.2,0);oyun.captive.begin()});await g.run(4.5);await g.js(()=>G.look(-3.786,4.302,-6.03));await g.run(1.6);assert.ok(!(await g.papers()).includes('ip'),'Bağlıyken günlüğe geçti')
   for(let t=0;t<95;t+=.1){const d=await g.js(()=>{const d=oyun.captive.durum;d.pose==='bagli'&&d.rope<1&&!d.watched&&!d.tight?G.keys.add('KeyE'):G.keys.delete('KeyE');return d});await g.run(.1,{dt:1/20});if(d.rope>=1)break}
   await g.js(()=>G.keys.delete('KeyE'));for(let i=0;i<400&&!await g.js(()=>oyun.captive.durum.gone);i++)await g.run(.1);await g.key('KeyE',.1);await g.run(1.6)
   const at=[-3.786,4.302,-6.03],home=await g.js(()=>oyun.izler.items.ip.paper.group.position.toArray()),look=async(x,z,sec,to=at)=>{await g.js(([x,z,to])=>{G.at(x,z);G.look(...to)},[x,z,to]);await g.run(.6);await g.js(to=>G.look(...to),to);await g.run(sec);return (await g.papers()).includes('ip')}
   await g.js(()=>{document.querySelector('#logged').hidden=true});assert.equal(await look(-.4,-6.2,2),false,'Odanın öbür ucundan okundu');assert.equal(await look(-2.75,-6.05,2,[-2.84,3.9,-5.1]),false,'Bakmadan okundu')
   assert.equal(await look(-2.75,-6.05,.2),false,'Göz ucuyla okundu');assert.equal(await g.aim(-2.75,-6.05,...at),null,'Notlar hâlâ ele alınıyor');await g.key('KeyE');assert.equal(await g.js(()=>G.held.holding),false)
   assert.equal(await look(-2.75,-6.05,1.4),true,'Bakınca günlüğe geçmedi');assert.deepEqual([await g.hint(),await g.js(()=>document.querySelector('#logged').hidden),await g.js(()=>oyun.izler.items.ip.paper.group.position.toArray())],['',true,home],'Yazı çıktı ya da notlar yerinden oynadı')
   await g.run(.3,{draw:true});await g.shot('ip');console.log('üst kat tamam');assert.deepEqual(g.errors,[])
  }finally{await g.close()}
 },
 // Çerçeve, fotoğrafı unutmuş oyuncu, resim değiştirme
 async secim(){
  const g=await start()
  try{
   await g.js(()=>{G.start();oyun.bahce.enabled=false;G.events.enabled=false});assert.equal(await g.aim(...FRAME),'İncele');await g.key('KeyE');await g.run(.1);assert.match(await g.hint(),/Boş bir çerçeve/);await g.js(()=>{G.events.enabled=true})
   await finale(g,{photo:false});await g.use(DOOR,'Aç');assert.equal(await g.js(()=>G.pos.ended),false,'Kapı seçimsiz açıldı');await deal(g);await g.run(.1,{draw:true});await g.shot('resimler')
   // Çerçevenin lambası yanar; ilk hatırlatma on dördüncü saniyede gelir, duraklatınca saymaz.
   await g.run(1.6);assert.ok(await g.js(()=>oyun.izler.stage.face.intensity>.3&&oyun.izler.stage.face.position.distanceTo(oyun.secim.box.position)<.3),'Çerçeve karanlıkta');await g.run(8);assert.equal(await g.hint(),'');await g.js(()=>G.pause());await g.run(6);assert.equal(await g.hint(),'','Duraklatınca hatırlatma ilerledi');await g.js(()=>G.start());await g.run(4);assert.match(await g.hint(),/Yerdeki resimlere/);await g.run(4)
   // Fotoğraf çekmecede kaldı: çerçeve tek cümleyle söyler.
   await g.use(FRAME,'İncele');assert.match(await g.hint(),/Konsolun sağ çekmecesindeki fotoğraf/);await g.run(4);await take(g,'amca');await g.use(FRAME,'İncele');assert.equal(await g.js(()=>oyun.secim.chosen),null)
   await g.use([2.57,-.51,3.02,.74,-.51],'Aç');await g.run(.9);await g.use([2.57,-.51,2.9,.65,-.51],'Fotoğrafı al');await g.run(1.2);await g.key('KeyE');await g.run(1.3);await g.key('KeyE');await g.run(1)
   await g.use(FRAME,'Fotoğrafı yerleştir');await g.run(.1);await g.use(DOOR,'Aç');assert.match(await g.hint(),/bir resimlik yer/);assert.equal(await g.js(()=>G.pos.ended),false);await place(g,'amca');await g.run(.4,{draw:true});await g.shot('cerceve')
   // Fikrini değiştirir: öbürü yerine geçer, ilki yere döner ve yeniden alınabilir.
   await take(g,'bahçıvan');await place(g,'bahçıvan');assert.equal(await g.js(()=>oyun.secim.cards.find(c=>c.who==='amca').state),'yerde');await take(g,'amca');await take(g,'hala');assert.equal(await g.js(()=>oyun.secim.cards.find(c=>c.who==='amca').state),'yerde','Elindeki resim kayboldu');await place(g,'hala')
   assert.equal(await g.aim(...FRAME.slice(0,2),1.918,1.49,4.98),'Resmi çıkar');await g.key('KeyE');await g.run(1.5);await g.key('KeyE');await g.run(1);assert.deepEqual(await g.js(()=>[oyun.secim.chosen,oyun.secim.carrying]),[null,'hala']);await g.use(DOOR,'Aç');assert.equal(await g.js(()=>G.pos.ended),false,'Boşalan çerçeveyle kapı açıldı')
   assert.equal(await g.js(()=>localStorage.getItem('sarmasik-yanlis')),null,'Seçim kesinleşmeden yazıldı');assert.deepEqual(g.errors,[]);console.log('seçim tamam')
  }finally{await g.close()}
 },
 async hala(){
  const g=await start()
  try{
   const {seen,t,lines}=await ending(g,'hala');assert.deepEqual(seen,['veda','telefon',...TALE.map((_,i)=>'anlatı '+(i+1)),'ters','sekiz','sekiz · son'],'Sıra '+seen)
   assert.deepEqual(lines.map(l=>l.replace(/[“”]/g,'').slice(0,18)),['Fotoğrafı buldun mu, filizim?',...TALE,'Sekiz.'].map((l,i)=>lines[i].replace(/[“”]/g,'').slice(0,18)));for(const [i,s] of TALE.entries())assert.ok(lines[i+1].includes(s),'Satır '+(i+1)+': '+lines[i+1])
   assert.ok(await g.js(()=>G.glass.fig.slice(0,6).every(f=>f.w<.01)&&G.glass.kanca.value===1),'Camın ardı boşalmadı');assert.ok(await g.js(()=>G.parts.front.rotation.y<-1),'Dış kapı açılmadı')
   for(const n of ['olay-mesaj-son','olay-son-1','olay-son-11','olay-sekiz','deklansor'])assert.ok(await g.heard(n),n+' çağrılmadı');assert.equal((await g.js(()=>G.sound.heard.filter(n=>n==='snip').length))>=6,true,'Altı kesik duyulmadı')
   assert.deepEqual(await g.js(()=>oyun.closing.ready),[true,existsSync('public/ters-fotograf.jpg')]);assert.equal(await g.js(()=>localStorage.getItem('sarmasik-yanlis')),null);assert.deepEqual(g.errors,[]);await finished(g);console.log('gerçek son tamam,',t.toFixed(0),'sn')
  }finally{await g.close()}
 },
 // Anlatı E ile atlanır: doğrudan son söz ve son kare gelir.
 async atla(){
  const g=await start()
  try{
   const {seen,lines}=await ending(g,'hala',{skip:true,shots:false});assert.deepEqual(seen,['veda','telefon','anlatı 1','anlatı 2','anlatı 3','anlatı 11','ters','sekiz','sekiz · son'],'Sıra '+seen);assert.match(lines.at(-2),/Hepimiz buradayız/);assert.equal(lines.at(-1),'“Sekiz.”');assert.equal(await g.js(()=>document.querySelector('#skip').hidden),true);assert.deepEqual(g.errors,[]);console.log('atlanan son tamam')
  }finally{await g.close()}
 },
 teyze:wrong('teyze',/trendeydim/,'Teyzem sandım. Değilmiş.'),
 amca:wrong('amca',/Ben de buradaydım/,'Amcam sandım. Değilmiş.'),
 bahcivan:wrong('bahçıvan',/Ben yalnız keserim/,'Bahçıvan sandım. Değilmiş.'),
 // Ev hatırlar: önceki oyunda yanlış seçen, notun altında kendi satırını bulur. Depolama yoksa sessiz geçilir.
 async unutma(){
  const g=await start(),ink=()=>g.js(()=>{const s=oyun.izler.items.not94.paper.pages[0],c=document.createElement('canvas');c.width=s.width;c.height=s.height;const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(s,0,0);const d=q.getImageData(90,Math.round(c.height*.72),520,Math.round(c.height*.24)).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200&&d[i]+d[i+1]+d[i+2]<270)n++;return n})
  const again=async()=>{await g.p.reload();for(let i=0;i<300&&!await g.p.evaluate(()=>!!window.G);i++)await g.p.waitForTimeout(300);await g.p.addStyleTag({content:'#panel{display:none!important}'});await calm(g);await g.run(.4)}
  try{
   const first=[await ink(),await g.js(()=>oyun.izler.items.not94.paper.h)];await g.js(()=>{oyun.secim.wrong('teyze');oyun.secim.wrong('bahçıvan')});await again();const later=[await ink(),await g.js(()=>oyun.izler.items.not94.paper.h)];assert.ok(later[1]>first[1]+.02,'Not büyümedi');assert.ok(await g.js(()=>{const s=oyun.izler.items.not94.paper.pages[0],c=document.createElement('canvas');c.width=s.width;c.height=s.height;const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(s,0,0);const d=q.getImageData(90,c.height-22,520,14).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]<250)n++;return n<12}),'Son satır kâğıttan taşıyor');assert.ok(later[0]>400,'Satırlar yazılmadı '+later)
   await read(g,'not94','Notu oku');await g.js(()=>localStorage.setItem('sarmasik-yanlis','{bozuk'));await again();assert.equal(await g.js(()=>oyun.izler.items.not94.paper.h),first[1])
   await g.p.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new DOMException('engelli','SecurityError')}})});await again();assert.equal(await g.js(()=>{try{localStorage;return 'var'}catch{return 'yok'}}),'yok');await g.js(()=>oyun.secim.wrong('amca'))
   assert.deepEqual(g.errors,[]);console.log('ev hatırlıyor')
  }finally{await g.close()}
 },
 // Girişlerin birbirine karıştığı yerler: hepsi bağımsız incelemede bulundu.
 async kenar(){
  const d=await start({hash:''})
  try{
   // Elektrik gelmeden revirden geçilip Bahçıvan atlatılamaz.
   await d.js(()=>{G.start();G.events.enabled=false});await d.run(3);await d.use([2.5,1.5,3.98,1.2,1.5],'Aç');await d.run(1.5);assert.equal(await d.js(()=>G.doors['A-D'].open),false);assert.match(await d.hint(),/Kolu öbür yandan/)
   assert.deepEqual(d.errors,[])
  }finally{await d.close()}
  const g=await start()
  try{
   await calm(g);await g.use([2.5,1.5,3.98,1.2,1.5],'Aç');await g.run(1.5);assert.ok(await g.js(()=>G.doors['A-D'].open),'Işık gelince revir açılmıyor');await g.js(()=>G.doors['A-D'].set(false))
   // Fotoğrafın arkası görülmeden cebe girmez.
   await g.use([2.57,-.51,3.02,.74,-.51],'Aç');await g.run(.9);await g.use([2.57,-.51,2.9,.65,-.51],'Fotoğrafı al');await g.run(1.4);assert.equal(await g.js(()=>G.held.verb),'Arkasını çevir');await g.key('KeyE');await g.run(1.3)
   assert.deepEqual(await g.js(()=>[G.held.holding,G.held.verb,oyun.izler.photo.owned]),[true,'Cebine koy',false]);await g.key('KeyE');await g.run(1);assert.equal(await g.js(()=>oyun.izler.photo.owned),true)
   // Saklanırken günlüğü kapatan E dışarı çıkarmaz.
   await g.js(()=>oyun.hide.enter(oyun.hide.spots[0]));await g.run(1.5);await g.key('KeyJ');await g.run(.2);await g.key('KeyE');await g.run(1.2);assert.deepEqual(await g.js(()=>[G.notes.open,oyun.hide.active]),[false,true]);await g.key('KeyE');await g.run(1.2);assert.equal(await g.js(()=>oyun.hide.active),false)
   // Doğru dizide yarım bırakılan kilit, yeniden bakınca açılır.
   await g.use([9.42,-8.9,10.2,1.02,-8.9],'Kilidi incele');await g.run(.8);for(const n of [7,2,9,3]){for(let j=0;j<n;j++)await g.key('KeyW');await g.key('KeyD')}await g.key('KeyE');await g.run(1.5);assert.equal(await g.js(()=>G.puzzle.state.pins),0)
   await g.use([9.42,-8.9,10.2,1.02,-8.9],'Kilidi incele');await g.run(2.5);assert.equal(await g.js(()=>G.puzzle.state.pins),1,'Doğru dizi tanınmadı')
   // Bahçıvan antredeyken anahtar dönmez.
   await g.js(()=>{Object.assign(G.puzzle.state,{shears:true,vine:true,feed:false,pressure:0,root:true,unlocked:true,pins:2,key:true});oyun.bahce.enabled=true;G.at(1.32,3.4,3.14);oyun.bahce.koy(-.4,-2.6,0,'dur');oyun.bahce.stun(30,{kneel:true})});await g.run(.2)
   await g.use([1.32,3.5,1.32,1.45,4.9],'Anahtarı tak');assert.deepEqual(await g.js(()=>[G.puzzle.state.turned,oyun.bahce.inHall]),[false,true]);assert.match(await g.hint(),/O buradayken olmaz/)
   // Diz çökmüşken değen şişe onu kaldırmaz.
   await g.js(()=>oyun.bahce.stun(2.5,{slow:6}));await g.run(4);assert.equal(await g.js(()=>oyun.bahce.state),'sersem')
   assert.deepEqual(g.errors,[]);console.log('kenar durumlar tamam')
  }finally{await g.close()}
 }
}
// Alet kutusunu tam ekran kilitle açar (tambur.js).
async function solve(g){await g.use([9.42,-8.9,10.2,1.02,-8.9],'Kilidi incele');await g.run(.8);for(const n of [7,2,9,3]){for(let j=0;j<n;j++)await g.key('KeyW');await g.key('KeyD')}await g.run(3);assert.ok(await g.js(()=>!G.puzzle.lock.active&&G.puzzle.state.pins),'Kutu açılmadı')}
for(const [name,part] of Object.entries(PARTS))if(re.test(name)){const t=Date.now();await part();console.log(name,((Date.now()-t)/1000).toFixed(0)+' sn')}
