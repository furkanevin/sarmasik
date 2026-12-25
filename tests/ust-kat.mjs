// Yakalanınca ne olur, üst kattaki oda ve kaçış: node tests/ust-kat.mjs [bölüm süzgeci]
// Bölümler: kural (sarılı ilk yakalanış, yaralı ikinci, ölüm; iğne), ip, sifre, kontrol, kacis, uyuyan, baca (giriş, gürültü, yol, düşüş, erken kırılma, yarıda kesilme), son, kapali (antre kapandıktan sonra yakalanan oyunu bitirir), gorunmez. Tek açılışta bölümler sırayla.
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'
const re=new RegExp(process.argv[2]??'.')
export async function start(o={}){
 const g=await open({hash:'#isikli',dir:'tmp/ust-kat',width:1280,height:720,...o})
 await g.js(()=>{
  G.start();G.events.enabled=false;window.B=oyun.bahce;window.C=oyun.captive;B.enabled=false;C.kacis='dolap'
  window.sahne=(p,b,s='devriye')=>{if(oyun.hide.active)oyun.hide.leave({silent:true});oyun.wound.reset();G.keys.clear();G.at(...p);B.koy(...b,s);B.mind.heard.length=0;B.mind.calm=0;B.mind.beam=9}
  // Uyan: Bahçıvan'ı evde bir yere koyup doğrudan odaya geçir.
  window.tutsak=()=>{sahne([7.4,-6.4,0],[7.4,-8.2,0]);C.begin()}
  // İpi çöz: göz üstündeyken dur, değilken sürt.
  window.surt=on=>{const d=C.durum;on&&d.pose==='bagli'&&d.rope<1&&!d.watched&&!d.tight?G.keys.add('KeyE'):G.keys.delete('KeyE');return d}
 });await g.run(.5)
 const h={...g,S:()=>g.js(()=>B.durum),D:()=>g.js(()=>C.durum),
  async until(f,limit=30,step=.1){let t=0;for(;t<limit;t+=step){if(await g.js(f))return t;await g.run(step,{dt:1/20})}throw Error('Olmadı: '+f)},
  async free(){let t=0;while((await g.js(()=>surt(true))).rope<1&&t<90){await g.run(.1,{dt:1/20});t+=.1}await g.js(()=>G.keys.delete('KeyE'));await g.run(.1);const u=await h.until(()=>C.durum.gone,40);await g.key('KeyE',.1);await h.until(()=>C.durum.pose==='ayak'&&!C.bound,4);return [t,t+u]},
  // Bakıp E'ye basmak: hedefin ekrandaki adı da doğrulanır.
  async use(x,z,to,label){await g.js(([x,z])=>G.at(x,z),[x,z]);await g.run(.7);await g.js(to=>G.look(...to),to);await g.run(.1);await g.run(.1);assert.equal(await g.js(()=>G.act.current?.label()),label);await g.key('KeyE');await g.run(.1)},
  // Yakın planı açar, rakamları klavyeyle dizer; doğru dizide ekran kendiliğinden kapanır.
  async dial(code){for(let i=0;i<4;i++){const at=(await h.D()).dials[i];for(let k=0;k<(code[i]-at+10)%10;k++)await g.key('KeyW');if(i<3)await g.key('KeyD')}},
  async solve(){const code=(await h.D()).code;await h.use(-1.72,-5.95,[-1.72,4.074,-5.4],'Kilidi incele');await g.run(.6);await h.dial(code);await g.run(1.8);await h.use(-1.72,-5.95,[-1.77,2.827+1.47,-5.33],'Anahtarı al')}
 }
 return h
}
const DOOR=[-2.84,3.87,-5.1]
const PARTS={
 async kural(g){
  const {js,run,S,D}=g
  // İlk darbe öldürmez: ekran kararır, oyuncu üst katta bağlı uyanır, ilerlemesi durur.
  await js(()=>{Object.assign(G.puzzle.state,{shears:true,vine:true});G.torch.toggle(true);sahne([7.4,-6.4,0],[7.4,-8.2,0],'kovalama')})
  for(let i=0;i<240&&!await js(()=>oyun.wound.down);i++)await run(.1)
  assert.ok(await js(()=>oyun.wound.down&&!G.pos.ended));await run(3.4)
  // Zorla yaşatılan ilk yakalanış bedelsizdir: kolu sarılı uyanır, yaralı değildir, iğne harcanmaz.
  let d=await S(),c=await D();assert.deepEqual([d.hurt,d.state,await js(()=>oyun.wound.down),await js(()=>G.pos.ended),await js(()=>G.pos.room)],[0,'tutsak',false,false,'U']);assert.equal(await js(()=>oyun.wound.healed),false);assert.equal(await js(()=>C.loft.sargi),true)
  assert.equal(await js(()=>oyun.wound.asleep),true,'Kapaklar kapalı değil');assert.equal(await js(()=>document.querySelector('#tutsak').textContent),'','Karanlıkta istem çıktı');assert.ok(await js(()=>['kalp','snip'].every(n=>G.sound.heard.includes(n))),'Karanlıkta kalp ve makas duyulmuyor')
  // İlk söz kapaklar açılınca söylenir (uyanis.js, awake).
  for(let i=0;i<160&&await js(()=>oyun.wound.asleep);i++){assert.ok(!await js(()=>G.sound.heard.includes('bahce-sardim-1')),'Söz kapalı gözde harcandı');await run(.1)}
  await run(.3);assert.ok(await js(()=>G.sound.heard.includes('bahce-sardim-1')&&!G.sound.heard.includes('bahce-vurdu-1')),'Sargı sözü');await run(5);assert.ok(!/sarg|sarıl/i.test(await js(()=>G.hint)),'Görülen sargı yazıyla yineleniyor');assert.ok(await js(()=>G.puzzle.state.shears&&G.puzzle.state.vine))
  assert.deepEqual([c.phase,c.pose,c.bound,c.up,c.times],['bagli','bagli',true,true,1]);const from=await js(()=>G.pos);await js(()=>G.keys.add('KeyW'));await run(1);await js(()=>G.keys.delete('KeyW'));assert.ok(Math.abs((await js(()=>G.pos)).x-from.x)<.001,'Bağlıyken yürünüyor')
  await js(()=>G.at(G.pos.x,G.pos.z,-1.5,1.3));await run(.2);const p=await js(()=>G.pos);assert.ok(Math.abs(Math.atan2(Math.sin(p.yaw-Math.PI/2),Math.cos(p.yaw-Math.PI/2)))<1.21&&p.pitch<.56,'Bakış sınırı '+p.yaw)
  // İkinci yakalanış: yaralı uyanır, uyarı bu seferdedir; şifre değişir.
  await js(()=>{B.git();C.birak();G.puzzle.state.root=false;sahne([7.4,-6.4,0],[7.4,-8.2,0],'kovalama')});for(let i=0;i<240&&!await js(()=>oyun.wound.down);i++)await run(.1);await run(3.4);assert.deepEqual(await js(()=>[B.durum.hurt,B.state,G.pos.ended,C.loft.sargi]),[1,'tutsak',false,true],'İkinci yakalanışta yaralı uyanmadı')
  await g.until(()=>G.sound.heard.includes('bahce-vurdu-1'),16);await g.until(()=>/Bir daha yakalanırsam bağlamaz/.test(G.hint),20)
  // Nefes ilk yarım dakikadan sonra susar, sönük halka kalır.
  const puff=()=>js(()=>G.sound.heard.filter(n=>n.startsWith('yara-nefes')).length),ring=()=>js(()=>+document.querySelector('#yara svg').style.opacity);assert.ok(await puff()>0,'Yaralı nefesi yok');await run(29);await js(()=>{G.sound.heard.length=0});await run(16);assert.equal(await puff(),0,'Nefes susmadı');assert.equal(await ring(),.62,'Yara halkası kalmadı')
  // İğne iyileştirirse sonraki yakalanış yine buraya getirir.
  await js(()=>oyun.wound.heal());assert.deepEqual(await js(()=>[oyun.wound.hurt,oyun.wound.healed]),[0,true]);await run(.1);assert.equal(await ring(),0);const e=await D();assert.equal(e.times,2);assert.notDeepEqual(e.code,c.code);assert.ok(e.code.every(n=>n>0&&n<10));assert.deepEqual([e.seen,e.key,e.moved,e.dials.join()],[0,false,false,'0,0,0,0'])
  // Yaralıyken yakalanınca oyun biter, ekran kara kalır.
  await js(()=>{B.git();C.birak();sahne([7.4,-6.4,0],[7.4,-8.2,0],'kovalama');oyun.wound.hit(0)});await run(.2);assert.equal((await D()).up,false)
  for(let i=0;i<240&&!await js(()=>oyun.wound.down);i++)await run(.1)
  await run(4);assert.ok(await js(()=>G.pos.ended));assert.equal(await js(()=>document.querySelector('#yara b').style.opacity),'1');assert.match(await js(()=>document.querySelector('#yara b').textContent),/Yaralıyken tekrar yakalandın/)
  console.log('  iki yakalanış, iğne, yeni şifre tamam')
 },
 async ip(g){
  const {js,run,D,until}=g
  await js(()=>tutsak());await run(4)
  // Bakarken durana bir şey olmaz.
  await js(()=>surt(true));await run(2);await until(()=>{surt(true);return C.durum.watched},25);const a=(await D()).rope;assert.ok(a>.1,'İp ilerlemiyor '+a);await until(()=>!C.durum.watched,5);assert.ok(Math.abs((await D()).rope-a)<.03);assert.equal((await D()).tight,false)
  // Bakarken sürten yakalanır: ip sıkılır, ilerlemenin bir kısmı gider.
  await js(()=>{B.git();C.birak();tutsak()});await until(()=>{surt(true);return C.durum.watched},25);const b=(await D()).rope;await js(()=>G.keys.add('KeyE'));await until(()=>C.durum.tight,2);await js(()=>G.keys.delete('KeyE'));assert.match(await js(()=>document.querySelector('#call').textContent),/Kıpırdama/);await until(()=>!C.durum.tight,8);const c=(await D()).rope;assert.ok(c<b-.15&&c>=0,`İp sıkılmadı ${b} → ${c}`)
  // Baştan, dikkatli oyuncu
  await js(()=>{B.git();C.birak();tutsak();G.sound.heard.length=0;window.yazilar=new Set();new MutationObserver(()=>yazilar.add(G.hint)).observe(document.querySelector('#hint'),{childList:true,characterData:true,subtree:true})});const [t,u]=await g.free();assert.deepEqual(await js(()=>[...yazilar].filter(Boolean)),[],'Bağlıyken altta yazı çıktı');assert.ok(await js(()=>['bahce-makas-','bahce-tahta-','tear'].every(n=>G.sound.heard.some(h=>h.startsWith(n)))),'Makasın susması ve ipin kopması duyulmuyor');console.log('  ip çözülene kadar',t.toFixed(1),'sn, ayağa kalkana kadar',u.toFixed(1),'sn');assert.ok(t>13&&t<36,'İp süresi '+t)
  assert.deepEqual([(await D()).phase,await js(()=>B.durum.visible)],['oda',false])
 },
 async sifre(g){
  const {js,run,D,key,use}=g
  if((await D()).phase!=='oda'){await js(()=>tutsak());await g.free()}
  const code=(await D()).code
  // Kapı anahtarsız açılmaz.
  await use(-2.7,-6.0,DOOR,'Aç');assert.match(await js(()=>G.hint),/Dışarıdan kilitlemiş/)
  // Dört levha da E ile ele alınır; biri sayfanın altında.
  const pick=async(x,z,to,label)=>{await use(x,z,to,label);assert.ok(await js(()=>G.held.holding));await run(.9);await key('KeyE');await run(.9);assert.equal(await js(()=>G.held.holding),false)}
  await pick(-2.75,-6.75,[-3.79,4.27,-6.73],'Levhayı incele')
  await js(()=>{G.at(-2.7,-7.6);G.look(-3.36,3.7,-7.62)});await run(.1);await run(.1);assert.equal(await js(()=>G.act.current?.label()),'Kâğıdı kaldır');await pick(-2.7,-7.6,[-3.36,3.7,-7.58],'Kâğıdı kaldır');assert.ok((await D()).moved)
  await pick(-2.7,-7.6,[-3.36,3.69,-7.62],'Levhayı incele');await pick(-.45,-7.75,[.18,4.18,-7.78],'Levhayı incele');await pick(-1.3,-7.75,[-1.28,2.84,-8.24],'Levhayı incele');assert.equal((await D()).seen,4)
  // Her rakam levhadan okunuyor: çizilen solgun kesik yüzleri sayılır.
  await js(()=>{window.kesik=s=>{
   const c=document.createElement('canvas');c.width=s.map.image.width;c.height=s.map.image.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(s.map.image,0,0);const d=x.getImageData(0,0,c.width,c.height),W=c.width,H=c.height,on=new Uint8Array(W*H)
   for(let i=0;i<W*H;i++){const [r,g,b]=[d.data[i*4],d.data[i*4+1],d.data[i*4+2]];on[i]=Math.abs(r-241)<9&&Math.abs(g-227)<9&&Math.abs(b-182)<12?1:0}
   let n=0;for(let i=0;i<W*H;i++)if(on[i]===1){let size=0;const q=[i];on[i]=2;while(q.length){const k=q.pop();size++;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const m=k+a+b*W;if(on[m]===1){on[m]=2;q.push(m)}}}if(size>90)n++}
   return n}});const read=await js(()=>C.loft.sheets.map(kesik))
  assert.deepEqual(read,code,'Levhadaki kesikler rakamı vermiyor')
  // 1'den 9'a her rakam, dört bitkinin hepsinde aynı yolla okunur.
  const all=await js(code=>{const bad=[];for(let i=0;i<4;i++){for(let n=1;n<10;n++){C.loft.draw(i,n,n*3+i);const k=kesik(C.loft.sheets[i]);if(k!==n)bad.push([i,n,k])}C.loft.draw(i,code[i],4+i)}return bad},code);assert.deepEqual(all,[])
  // Yanlış dizide açılmaz.
  await use(-1.72,-5.95,[-1.72,4.35,-5.33],'Kilidi incele');assert.match(await js(()=>G.hint),/dört damga/);assert.equal(await js(()=>C.cab.open),false)
  // Üç rakamla da açılmaz; dördüncü oturunca ekran kendiliğinden kapanır, kapak aralanır.
  await run(.5);assert.ok(await js(()=>G.puzzle.lock.active),'Yakın plan açılmadı');await g.dial([...code.slice(0,3),code[3]===9?1:code[3]+1]);await run(1.2);assert.deepEqual(await js(()=>[C.cab.open,G.puzzle.lock.active]),[false,true],'Yanlış dizide açıldı')
  await key('KeyE');await run(.7);assert.equal(await js(()=>G.puzzle.lock.active),false);assert.deepEqual((await D()).dials.slice(0,3),code.slice(0,3),'Tamburlar başa döndü')
  await use(-1.72,-5.95,[-1.72,4.074,-5.4],'Kilidi incele');await run(.5);await g.dial(code);await run(1.8);assert.equal(await js(()=>G.puzzle.lock.active),false,'Kilit düşünce ekran kapanmadı')
  assert.ok(await js(()=>C.cab.open&&C.cab.wide));await run(.4,{draw:true});await g.shot('dolap-acik');await use(-1.72,-5.95,[-1.77,4.3,-5.33],'Anahtarı al');assert.ok((await D()).key)
  // Anahtarı alan oyuncuya artık denetleme gelmez.
  await run(92,{dt:1/15});assert.equal((await D()).visited,false);assert.equal((await D()).hinted,0,'Bulmaca çözüldükten sonra ipucu geldi')
  console.log('  şifre',code.join(''),'levhalardan okundu, yanlışta kapalı kaldı')
 },
 async kontrol(g){
  const {js,run,D,until,use,key}=g
  const come=async()=>{await js(()=>{B.git();C.birak();tutsak()});await g.free();const t=await until(()=>C.durum.coming,100,.25);assert.ok(t>=76,'Denetleme erken geldi '+t);assert.ok((await D()).hinted>=1,'Uzun beklemede ipucu yok');await js(()=>{G.sound.heard.length=0});await run(1.5);assert.ok(await js(()=>G.sound.heard.some(n=>n.startsWith('bahce-tahta-'))),'Merdiven gıcırdamadı');return t}
  // Oturan oyuncu: bakar, gider.
  let t=await come();console.log('  denetleme',t.toFixed(0),'sn sonra');await use(-1.6,-6.9,[-.85,3.5,-7],'Bağlıymış gibi otur');let u=await until(()=>C.durum.door>.3,12);assert.ok(u>4,'Ses kapıdan önce duyulmalı '+u);await run(3.2);await run(.4,{draw:true});await g.shot('kontrol-otur');await until(()=>!C.durum.coming,30)
  let d=await D();assert.deepEqual([d.pose,d.phase,d.visited,d.door],['otur','oda',true,0]);await key('KeyE',.1);await run(1.2);assert.equal((await D()).pose,'ayak')
  // Yatağın altındaki: boş sandalyeyi görür, aşağı koşar.
  t=await come();await use(-1.7,-7.6,[-1.6,3.2,-8.36],'Yatağın altına saklan');await run(1.2);d=await D();assert.ok(d.pose==='yatak'&&d.low<-1.2);await until(()=>C.durum.door>.3,12);await run(2);await run(.4,{draw:true});await g.shot('kontrol-yatak');await until(()=>!C.durum.coming,30);d=await D();assert.deepEqual([d.pose,d.phase],['yatak','oda']);await key('KeyE',.1);await run(1.2);assert.equal((await D()).bound,false)
  // Ayakta: öldürmez, yeniden bağlar. Bulunan levha ve çevrilen tamburlar kalır, ip daha kısa sürer.
  t=await come();const code=(await D()).code;// Kilide dalmışken gelirse ekran ayak sesiyle kapanır; oyuncu yeniden açabilir, kapı açılınca yine kapanır.
  await use(-1.72,-5.95,[-1.72,4.074,-5.4],'Kilidi incele');await run(.4);await key('KeyW');assert.ok(await js(()=>G.puzzle.lock.active));await until(()=>!G.puzzle.lock.active,12);assert.ok((await D()).coming);await js(()=>G.at(-1.6,-6.2,2,0));await until(()=>C.durum.pose==='bagli',25);await run(1.6);d=await D();assert.deepEqual([d.phase,d.code.join(),d.dials[0],await js(()=>G.pos.ended),await js(()=>oyun.wound.hurt)],['bagli',code.join(),1,false,await js(()=>B.durum.hurt)])
  const [w]=await g.free();console.log('  yeniden bağlanınca ip',w.toFixed(1),'sn');assert.ok(w<26);await run(95,{dt:1/15});assert.equal((await D()).coming,false,'İkinci kez denetlemeye geldi')
 },
 async kacis(g){
  const {js,run,D,S,use,until}=g
  await js(()=>{B.git();C.birak();Object.assign(G.puzzle.state,{shears:true});oyun.wound.reset();tutsak()});await g.free();await g.solve()
  await use(-2.7,-6.0,DOOR,'Aç');await until(()=>C.durum.phase==='cikis',3);let s=await S();assert.deepEqual([s.home,s.room,s.state],[true,'A','devriye']);await run(1.3)
  // Sahanlığa kesintisiz yürünür; yükseklik sıçramaz.
  await js(()=>{G.at(-2.84,-5.7,Math.PI,-.2);G.keys.add('KeyW')});let y=await js(()=>G.cam.position.y),seen=0,z=-9
  for(let i=0;i<120;i++){await run(.05);const q=await js(()=>({y:G.cam.position.y,z:G.pos.z,s:B.mind.sees,m:B.mind.meter,up:C.up,st:B.durum.state}));if(q.z<-3.2)assert.ok(Math.abs(q.y-y)<.06,`Yükseklik sıçradı ${y} → ${q.y} z ${q.z}`);y=q.y;z=q.z;seen=Math.max(seen,q.m);assert.equal(q.st,'devriye','Arkasından inen görüldü z '+z);if(z>-.4)break}
  assert.ok(z>-.8,'Merdiven inilemedi '+z);assert.ok(seen<.3,'Fark edilme '+seen);await js(()=>G.keys.clear());await until(()=>C.durum.phase==='yok',4);let d=await D();assert.deepEqual([d.up,d.bound,await js(()=>C.loft.root.visible),await js(()=>G.upper.busy),await js(()=>G.clear(-2.84,-4.9)),await js(()=>G.parts.upper.door.rotation.y),await js(()=>G.parts.upper.back.visible)],[false,false,false,false,false,0,true])
  // Eski davranış: kapı kilitli.
  await js(()=>{B.git();G.at(-2.72,-4.2,.06,-.42)});await run(.6);await run(.1);assert.equal(await js(()=>G.act.current?.label()),'Aç');await g.key('KeyE');await run(.2);assert.match(await js(()=>G.hint),/Kilitli/);await run(8)
  // Sahanlıkta bekleyen oyuncu görülmez; Bahçıvan B1'den geçip gider.
  await js(()=>{tutsak()});await g.free();await g.solve();await use(-2.7,-6.0,DOOR,'Aç');await until(()=>C.durum.phase==='cikis',3);await run(1.2);await js(()=>G.at(-2.7,-4,Math.PI-.8,-.4));let left=null
  for(let i=0;i<60;i++){await run(.5);const q=await S();assert.equal(q.state,'devriye');assert.equal(q.sees,false);if(left===null&&q.room!=='A')left=i*.5;if(i===3){await run(.3,{draw:true});await g.shot('sahanliktan-antre')}if(q.room!=='A'&&q.room!=='B1')break}
  console.log('  Bahçıvan antreyi',left,'sn içinde boşalttı');assert.ok(left!==null&&left<12)
  // Merdivende kovalanan oyuncu odaya sığınamaz.
  await js(()=>{G.at(-2.7,-2.6,Math.PI,0);B.koy(-1,-1,0,'kovalama');B.mind.last=[-2.7,-2.6]});await until(()=>C.durum.phase==='yok',4);await js(()=>B.git())
 },
 async uyuyan(g){
  const {js,run,until,D}=g,coz=async()=>{await until(()=>!oyun.wound.asleep,25);await run(.4);await g.key('KeyE',1.8);for(let i=0;i<8&&await js(()=>C.bound);i++){await run(.4);await g.key('KeyE',.1)}await run(1.4);assert.ok(await js(()=>C.durum.pose==='ayak'&&!C.bound))}
  await js(()=>{B.git();C.birak();C.count=1;C.kacis='uyuyan';tutsak()})
  await coz()
  const inhale=async()=>{await until(()=>C.durum.soluk==='ver',5);await until(()=>C.durum.soluk==='al',5)}
  await inhale();await g.key('KeyW',.18);assert.equal((await D()).soluk,'tut')
  await until(()=>C.durum.soluk==='ver',3);assert.equal((await D()).pose,'ayak')
  await inhale();await g.key('KeyW',.72);await until(()=>C.durum.pose==='bagli',3)
  assert.deepEqual(await js(()=>[C.count,G.pos.ended,C.durum.key]),[2,false,false])
  await coz();await until(()=>C.durum.soluk==='ver',5)
  await g.use(-1.615,-6.32,[-1.615,3.518,-6.078],'Anahtarı al')
  assert.ok((await D()).key)
  await g.use(-2.7,-6,DOOR,'Aç');await run(2)
  assert.ok(await js(()=>G.sound.heard.includes('bahce-kayip-2')))
  await js(()=>{G.at(-2.84,-5.7,Math.PI,-.2);G.keys.add('KeyW')})
  await until(()=>C.durum.phase==='yok',8);await js(()=>{G.keys.clear();C.kacis='dolap'})
  assert.deepEqual(await js(()=>[C.up,C.bound,G.upper.busy,B.state]),[false,false,false,'devriye'])
 },
 // Servis bacası: girişin sırası, gürültüye çıkan Bahçıvan, sürünme, gerçek düşüş, kalan delik, yarıda kesilme.
 async baca(g){
  const {js,run,until,D,key}=g,B=async()=>(await D()).baca
  // Bakış eğildikçe hedef kayar: nişan birkaç kez tazelenir.
  const bak=async(x,z,to)=>{await js(([x,z])=>G.at(x,z),[x,z]);for(let i=0;i<8;i++){await js(to=>G.look(...to),to);await run(.15)}await run(.05);return js(()=>G.act.current?.label())}
  const is=async(x,z,to,ad)=>{assert.equal(await bak(x,z,to),ad);await key('KeyE');await run(.1);await until(()=>!C.durum.baca.is,12)}
  const basla=async hazir=>{await js(()=>{B.git();C.birak();C.count=1;C.kacis='baca';tutsak()});await run(.2);await js(h=>C.ayakta(h),hazir);await run(.2)}
  const T=[-1.44,2.85,-5.97]
  await js(()=>C.tavan.reset());await basla(false)
  // Uzaktan etiket yok, sandık itilmez; takoz elle çıkmaz.
  assert.equal(await bak(-1.7,-7,[-1.75,3.1,-5.95]),undefined,'Sandık baştan itiliyor');assert.equal(await bak(-1.6,-6.9,T),undefined,'Takoz uzaktan seçiliyor')
  await is(-1.5,-6.5,T,'Çek');assert.equal((await B()).takoz,0,'Takoz elle çıktı')
  assert.equal(await bak(-2.7,-6.9,[-3.33,3.69,-6.98]),'Al');await key('KeyE');await run(.1);assert.ok((await B()).kerpeten)
  await is(-1.5,-6.5,T,'Çek');assert.equal((await B()).takoz,1);await run(6)
  await is(-1.2,-6.5,[-1.7,3.1,-5.7],'İt');assert.equal((await B()).kay,.36);await run(8);await is(-1.5,-6.5,[-2.1,3.1,-5.7],'İt');assert.equal((await B()).kay,1.6);await run(14)
  assert.equal(await bak(-1.75,-6.4,[-1.75,2.83,-5.68]),undefined,'Çivili tahta kalkıyor')
  await is(-1.9,-6.4,[-1.99,2.835,-5.68],'Çek');await run(5);await is(-1.6,-6.4,[-1.51,2.835,-5.68],'Çek');await run(6);await is(-1.75,-6.4,[-1.75,2.83,-5.68],'Kaldır')
  let b=await B();assert.deepEqual([b.civi.join(),b.tahta,(await D()).coming,await js(()=>G.clear(-1.75,-5.8))],['1,1',1,false,false],'Sabırlı oyuncunun yanına çıktı ya da deliğin üstünde yürünüyor')
  // Aceleciye çıkar: oturan görülmez, ayaktaki yeniden bağlanır, bulduğu iş kalır.
  await js(()=>{C.yol.gurultu(1.1)});await until(()=>C.durum.coming,2);await g.use(-1.6,-6.9,[-.85,3.5,-7],'Bağlıymış gibi otur');await until(()=>C.durum.door>.3,14);await until(()=>!C.durum.coming,30);let d=await D();assert.deepEqual([d.pose,d.phase,d.baca.tahta],['otur','oda',1]);await key('KeyE',.1);await run(1.2)
  await js(()=>{C.yol.gurultu(1.1)});await until(()=>C.durum.coming,2);await js(()=>G.at(-1.6,-6.6,2,0));await until(()=>C.durum.pose==='bagli',25);await run(1.6);assert.equal((await B()).tahta,1);await g.free()
  // İniş, sürünme. O altındayken duran oyuncu geçer.
  const in_=async()=>{assert.equal(await bak(-1.7,-6.42,[-1.75,2.8,-5.75]),'İn');await key('KeyE');await run(.2);await until(()=>C.durum.baca.asagi,5)}
  // Göz her karede bir öncekine yakın olmalı: ışınlanma yok.
  const yuru=async(dur,bitti,sinir=60)=>{let y=null,en=0;for(let t=0;t<sinir;t+=.05){const q=await js(dur=>{const h=C.durum.baca?.hal,x=C.durum.body?.x;(dur&&(h==='durur'||h==='gecer'&&x<-.4)?G.keys.delete('KeyW'):G.keys.add('KeyW'));return {y:G.cam.position.y,x:G.cam.position.x,z:G.cam.position.z,f:C.durum.phase}},dur);if(y)en=Math.max(en,Math.hypot(q.x-y.x,q.y-y.y,q.z-y.z));y=q;if(await js(bitti))break;await run(.05,{dt:1/40})}await js(()=>G.keys.clear());return en}
  await in_();await run(1.2);let en=await yuru(true,()=>C.durum.phase==='yok');assert.ok(en<.45,'Göz sıçradı '+en.toFixed(2));b=await js(()=>({p:G.pos,y:G.cam.position.y,k:C.tavan.broken,up:C.up,b:C.bound,s:B.state,root:C.loft.root.visible,t:C.loft.paths.tunnel.visible,busy:G.upper.busy,d:Math.hypot(B.x-G.pos.x,B.z-G.pos.z)}))
  assert.deepEqual([b.p.room,b.k.join(),b.up,b.b,b.s,b.root,b.t,b.busy],['B1','b1-a',false,false,'devriye',false,false,false]);assert.ok(Math.abs(b.y-1.46)<.05&&b.d>4,'Yanı başına indi '+b.d)
  await run(3.4);assert.equal(await js(()=>B.state),'devriye','Hemen geldi');await until(()=>B.state==='suphe',4);const gor=3.4+await until(()=>B.durum.sees,20);assert.ok(gor>6,'Kaçacak zaman yok '+gor);console.log('  düştü, göz en çok',en.toFixed(2),'m oynadı; Bahçıvan',b.d.toFixed(1),'m ötedeydi, yerinden kıpırdamayanı',gor.toFixed(1),'sn sonra gördü')
  // İkinci gelişte başka panel; bu kez gözünün önünde kıpırdar.
  await basla(true);await in_();await yuru(false,()=>C.durum.baca?.kirik);await until(()=>C.durum.phase==='yok',8);b=await js(()=>({k:C.tavan.broken,d:Math.hypot(B.x-G.pos.x,B.z-G.pos.z),c:G.clear(G.pos.x,G.pos.z),e:G.pos.ended,s:B.state}));assert.ok(b.k.length===2&&b.d>1.5&&b.d<3&&b.c&&!b.e,'Erken düşüş '+JSON.stringify(b));await js(()=>B.git())
  await basla(true);await in_();await yuru(true,()=>C.durum.phase==='yok');assert.ok((await js(()=>C.tavan.broken)).includes('b1-b'),'Aynı panel kırıldı')
  // Yukarı çıkarken deliğe giren kaçar.
  await basla(true);await js(()=>C.yol.gurultu(1.1));await until(()=>C.durum.coming,2);await in_();await yuru(true,()=>C.durum.phase==='yok');assert.equal(await js(()=>B.state),'devriye');await js(()=>B.git())
  // Yolun ortasında ya da düşerken kesilirse hiçbir şey asılı kalmaz.
  for(const nerede of [()=>G.pos.z<-7,()=>C.durum.phase==='baca'&&G.cam.position.y<1.5&&G.pos.z<-9]){
   await basla(true);await in_();await yuru(true,nerede);await js(()=>{C.stop()});await run(.3);b=await js(()=>({y:G.cam.position.y,z:G.cam.rotation.z,p:G.pos,t:C.loft.paths.tunnel.visible,r:C.loft.root.visible,b:C.bound,f:C.durum.phase,c:G.clear(G.pos.x,G.pos.z)}))
   assert.deepEqual([b.t,b.r,b.b,b.f,b.c],[false,false,false,'yok',true]);assert.ok(Math.abs(b.y-4.287)<.1&&Math.abs(b.z)<.05,'Yarıda kesilince göz yerine dönmedi '+JSON.stringify(b));await js(()=>B.git())
  }
  // Konfor kipinde baş yatmaz.
  await js(()=>{C.tavan.reset();G.comfort(true)});await basla(true);await in_();let yat=0;await yuru(true,()=>{window.yat=Math.max(window.yat??0,Math.abs(G.cam.rotation.z));return C.durum.phase==='yok'});yat=await js(()=>yat);assert.ok(yat<.3,'Konforda baş yattı '+yat);await js(()=>{G.comfort(false);B.git();C.birak();C.kacis='dolap'})
 },
 async son(g){
  const {js,run,S,use,until,D}=g
  // Son evre: kök kesilmiş, anahtar elde. Bahçıvan antreden çıkmadan antre kapanmaz.
  await js(()=>{B.git();C.birak();Object.assign(G.puzzle.state,{shears:true,vine:true,feed:false,drain:true,pressure:0,root:true,unlocked:true,key:true,pins:2});G.events.enabled=true;G.at(-1,-14,0);B.koy(0,-9,0);C.begin()});await run(3);await js(()=>{oyun.wound.reset()})
  await g.free();await g.solve();assert.equal((await S()).sealed,false);await use(-2.7,-6.0,DOOR,'Aç');await until(()=>C.durum.phase==='cikis',3);await run(.6);let s=await S();assert.deepEqual([s.home,s.sealed,s.room],[true,false,'A'])
  await run(1);s=await S();assert.equal(s.sealed,false,'Antre bedavaya kapandı');await js(()=>G.at(-2.7,-4,Math.PI,0));await until(()=>B.durum.room!=='A',14);await run(.5);assert.equal((await S()).sealed,false,'Sahanlıktan kapandı')
  await js(()=>{G.keys.add('KeyW')});await until(()=>G.pos.z>-.5,8);await js(()=>G.keys.clear());await run(2);s=await S();assert.equal(s.sealed,true);assert.equal(await js(()=>C.durum.phase),'yok');await run(4);console.log('  son evrede kaçış, finale',await js(()=>G.events.ending))
  assert.ok(await js(()=>G.events.ending));await js(()=>{G.events.enabled=false})
 },
 // Antre kapandıktan sonra çıkıp yakalanan oyuncu: denetlemede yeniden bağlansa da kaçar, kilidi çevirir, seçer, kapıdan çıkar.
 async kapali(g){
  const {js,run,S,D,use,until,key}=g
  await js(()=>{B.git();C.birak();oyun.wound.reset();G.events.enabled=true;for(const n of G.events.names)G.events.done.add(n);Object.assign(G.puzzle.state,{shears:true,vine:true,feed:false,drain:true,pressure:0,root:true,unlocked:true,key:true,pins:2});G.puzzle.vines.goal=1;if(!G.glassDoor.open)G.glassDoor.toggle();G.at(.4,3,Math.PI);B.koy(1.4,-9,0,'devriye')});await run(4)
  assert.deepEqual([(await S()).sealed,await js(()=>G.glassDoor.open)],[true,false],'Antre kapanmadı')
  await js(()=>G.glassDoor.toggle());await run(2);await js(()=>{sahne([0,-8.4,0],[1.2,-9.8,0],'kovalama');B.mind.last=[0,-8.4]});await until(()=>oyun.wound.down,24);await run(3.4);assert.deepEqual([(await D()).phase,(await S()).sealed],['bagli',true])
  await g.free();await until(()=>C.durum.coming,100,.25);await js(()=>G.at(-1.6,-6.2,2,0));await until(()=>C.durum.pose==='bagli',25);await run(1.6);await g.free();await g.solve();await use(-2.7,-6.0,DOOR,'Aç');await until(()=>C.durum.phase==='cikis',3);await run(1.3)
  await js(()=>{G.at(-2.84,-5.7,Math.PI,-.2);G.keys.add('KeyW')});await until(()=>G.pos.z>-.5,12);await js(()=>G.keys.clear());await until(()=>C.durum.phase==='yok',5)
  for(let i=0;i<20;i++){await run(1);assert.ok(await js(()=>!B.inHall&&B.home&&!oyun.wound.down),'Kapanan antrenin içinde kaldı '+JSON.stringify(await S()))}
  await use(1.32,3.5,[1.32,1.45,4.9],'Anahtarı tak');assert.equal(await js(()=>G.puzzle.state.turned),true,'Anahtar dönmedi: '+await js(()=>G.hint))
  // Fotoğraf çekmeceden, resim yerden; ikisi de çerçeveye.
  await use(2.57,-.51,[3.02,.74,-.51],'Aç');await run(.9);await use(2.57,-.51,[2.9,.65,-.51],'Fotoğrafı al');await run(1.2);await key('KeyE');await run(1.3);await key('KeyE');await run(1);await until(()=>!oyun.bakis.etkin&&oyun.secim.dealt===4,70);await use(1.95,3.75,[2.03,1.49,4.98],'Fotoğrafı yerleştir')
  await until(()=>oyun.secim.cards.every(c=>c.state==='yerde'),60);const p=await js(()=>oyun.secim.cards.find(c=>c.who==='amca').group.position.toArray());await use(p[0],p[2]+.95,p,'Resmi al');await run(1.5);await key('KeyE');await run(1);await use(1.95,3.75,[2.03,1.49,4.98],'Resmi yerleştir');await run(.3)
  await use(.35,3.5,[.35,1.45,4.95],'Aç');assert.equal(await js(()=>G.pos.ended),true,'Dış kapı oyunu bitirmedi: '+await js(()=>G.hint));await until(()=>oyun.closing.done,90);console.log('  kapanan antreden sonra yakalandı, yeniden bağlandı, oyunu bitirdi:',await js(()=>oyun.closing.scene))
 },
 async gorunmez(g){
  const {js,run}=g
  // Soluk ve gövde payı kareyi oynatır: sayım konforlu kamerayla yapılır.
  await js(()=>{B.git();C.birak();G.torch.toggle(false);G.comfort(true)})
  // Kapalıyken: aynı kare, oda sahnedeyken ve sahneden çıkarılmışken aynı çizim sayısı. Oda hiçbir hücreden görünmez.
  const views=[[0,-7,0,.9],[-2.8,-4,0,0],[-2.7,.5,0,.8],[1.5,2,1,.6],[-3,-8,.4,1.2]]
  const cost=await js(async views=>{const r=G.renderer,out=[];r.info.autoReset=false
   const frame=async v=>{G.at(v[0],v[1],v[2],v[3]);window.__dt=1/30;window.__draw=false;for(let i=0;i<45;i++)__loop();window.__draw=true;let n=1e9;for(let i=0;i<8;i++){r.info.reset();__loop();n=Math.min(n,r.info.render.calls);await new Promise(q=>setTimeout(q,20))}window.__dt=0;return [n]}
   for(const v of views){const a=await frame(v),root=C.loft.root,p=root.parent;p.remove(root);const b=await frame(v);p.add(root);out.push([a[0],b[0]])}
   r.info.autoReset=true;return out},views)
  console.log('  çizim çağrısı (odayla / odasız)',cost.map(c=>c.join('/')).join('  '));for(const [a,b] of cost)assert.ok(a<=b+1,'Kapalı oda çiziliyor '+a+' '+b)
  await js(()=>G.comfort(false))
  // Tutsakken kapı kapalı (kanadın iç yüzü sayılmaz): alttan bakan kamera odayı çizmez, odadaki kamera da evi çizmez.
  await js(()=>tutsak());await run(1)
  const drawn=await js(()=>{const out={}
   const count=(x,y,z,yaw,pitch)=>{const c=G.cam.clone();c.position.set(x,y,z);c.rotation.set(pitch,yaw,0,'YXZ');c.updateMatrixWorld();G.scene.onBeforeRender(G.renderer,G.scene,c);let u=0,e=0;G.scene.traverse(o=>{if(!o.isMesh||!o.layers.isEnabled(0)||o.isSkinnedMesh||!o.userData.cell&&!o.geometry.boundingBox)return;let v=true;for(let p=o;p;p=p.parent)v&&=p.visible&&p!==C.loft.door;if(!v)return;o.userData.cell==='U'?u++:o.castShadow&&e++});return [u,e]}
   out.merdiven=count(-2.8,2.5,.5,0,.6)[0];out.B1=count(0,1.46,-7,0,1.2)[0];out.sahanlik=count(-2.8,4.29,-3.9,0,0)[0];out.icerden=count(-1,3.9,-7,Math.PI/2,0);return out})
  console.log('  kapalı kapı',JSON.stringify(drawn));assert.deepEqual([drawn.merdiven,drawn.B1,drawn.sahanlik],[0,0,0]);assert.ok(drawn.icerden[0]>20)
  // Kare süresi: odanın içi ile B1 yan yana.
  const time=await js(async()=>{const gl=G.renderer.getContext(),px=new Uint8Array(4),ms=async(f)=>{f();window.__draw=true;window.__dt=1/60;for(let i=0;i<8;i++)__loop();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const t=performance.now();for(let i=0;i<40;i++){f();__loop();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}window.__dt=0;return +((performance.now()-t)/40).toFixed(2)}
   const oda=await ms(()=>G.look(-3.4,3.8,-7));C.birak();B.git();const b1=await ms(()=>G.at(0,-5.8,0,0)),antre=await ms(()=>G.at(.4,3.8,0,0));return {oda,b1,antre}})
  console.log('  kare süresi (ms, 1280×720)',JSON.stringify(time));assert.ok(time.oda<Math.max(time.b1,time.antre)*1.35,'Oda evin kalanından ağır')
 }
}
let g=null
const names=Object.keys(PARTS).filter(n=>re.test(n))
for(const name of names){
 const t=Date.now()
 try{
  g??=await start();await PARTS[name](g);assert.deepEqual(g.errors,[]);console.log(name,'tamam',((Date.now()-t)/1000).toFixed(0)+' sn')
 }catch(e){console.log(name,'KALDI',e.message.slice(0,600));process.exitCode=1;await g?.shot('hata-'+name).catch(()=>{});console.log(await g?.D().then(JSON.stringify).catch(()=>''))}
 // Ölümle ya da antrenin kapanmasıyla biten bölümden sonra sayfa yenilenmeli: antre bir kez kapanır.
 if(['kural','son','kapali'].includes(name)||process.exitCode){await g?.close();g=null}
}
await g?.close()
