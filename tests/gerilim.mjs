// Gerilim sürümünün sınaması: node tests/gerilim.mjs [bölüm süzgeci]
// Bölümler: karanlik, oyun, tempo, su, kapilar, gunluk, haber, yedinci, olaylar-1, olaylar-2, makine, yonetmen
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'
let tempoLog=null
const re=new RegExp(process.argv[2]??'.')
const near=(a,b,e=.01)=>Math.abs(a-b)<e
const calm=()=>({hidden:['dede','abla','amca','anne','oğlan','kız'].every(w=>!G.layout.apparitions.get(w).group.visible),
 light:['A','B1','B2','B3','B4','B5','B6','C','D','E','F'].map(z=>+G.power.at(z).toFixed(3)),cctv:G.cctv.live,fig:G.glass.fig.every(f=>f.w===0),
 shade:G.props.shade.mesh.visible,halls:['B3','B5'].map(h=>[G.layout.halls[h].flicker,G.layout.halls[h].dim??1]),active:G.events.active,guest:G.props.guests.some(q=>q.mesh.visible)})
function clean(s,name){
 assert.ok(s.hidden,name+': görünme kalmış');assert.ok(s.light.every(v=>v===1),name+': ışık dönmemiş '+s.light)
 assert.deepEqual([s.cctv,s.fig,s.shade,s.active,s.guest],[false,true,false,null,false],name+' temizlenmedi')
 assert.ok(s.halls.every(([f,d])=>f===0&&d===1),name+': salon ışığı')
}
const tools=g=>{
 const label=()=>g.js(()=>G.act.current?.label()??null)
 const aim=async(x,z,a,b,c)=>{for(let i=0;i<40&&await g.js(()=>oyun.bakis.etkin);i++)await g.run(.25);await g.js(([x,z,a,b,c])=>{G.at(x,z);G.look(a,b,c)},[x,z,a,b,c]);await g.run(.1);await g.js(([a,b,c])=>G.look(a,b,c),[a,b,c]);await g.run(.1);return label()}
 const use=async(pose,want,hold=0)=>{const got=await aim(...pose);assert.equal(got,want,'Hedef '+pose);await g.key('KeyE',hold);await g.run(.1)}
 const state=()=>g.js(()=>({...G.puzzle.state}))
 // Oyuncunun durduğu yerden yürüyerek varılabilen kareler
 const reach=(list)=>g.js(list=>{
  const p=G.pos,q=[[Math.round(p.x*8),Math.round(p.z*8)]],seen=new Set([q[0].join()])
  for(const [i,j] of q)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const k=(i+a)+','+(j+b);if(seen.has(k)||!G.clear((i+a)/8,(j+b)/8))continue
   seen.add(k);q.push([i+a,j+b])
  }
  return list.map(([x,z])=>{for(let a=-2;a<3;a++)for(let b=-2;b<3;b++)if(seen.has((Math.round(x*8)+a)+','+(Math.round(z*8)+b)))return true;return false})
 },list)
 return {label,aim,use,state,reach}
}
const PANO=[-1.05,-2.9]
const PARTS={
 async karanlik(){
  const g=await open(),{aim,use,label,state}=tools(g)
  try{
   await g.js(()=>G.start());await g.run(2)
   assert.ok((await g.js(calm)).light.every(v=>v===0),'Kayıt karanlık başlar')
   assert.ok(await g.js(()=>G.torch.on),'Fener kendiliğinden yanar')
   await g.key('KeyL');assert.equal(await g.js(()=>G.layout.labels.visible),false,'Ders etiketleri oyunda açıldı')
   await g.run(.6);assert.equal(await g.js(()=>G.torch.raised),1,'Fener yanınca el kadraja girer')
   await g.key('KeyF');await g.run(.4);assert.equal(await g.js(()=>G.torch.level),0);assert.equal(await g.js(()=>G.torch.raised),0,'Sönünce el iner');await g.key('KeyF')
   // Cam kapı elektrikli kilitte
   await use([.6,-3.4,.6,1.5,-4.88],'Aç');assert.match(await g.js(()=>G.hint),/elektrikli/i);assert.equal(await g.js(()=>G.glassDoor.open),false)
   // Aletler ölü, telefon hattı canlı
   assert.ok(await aim(1.95,-10.75,3.1,1.16,-10.85));await g.key('KeyE');assert.match(await g.js(()=>G.hint),/Elektrik yok/)
   assert.ok(await g.js(()=>G.scene.children.filter(o=>o.isLight&&!o.isHemisphereLight&&!/^Fener/.test(o.name)&&o.intensity>.01).length<=4),'Yalnız ay ışığı kalır')
   await g.js(()=>G.at(0,2,0));await g.run(26);assert.ok(await g.js(()=>G.sound.heard.includes('phone')),'Karanlıkta telefon uzaktan çalar')
   await use([1.95,-11.2,2.888,.8,-11.472],'Telefona cevap ver');assert.ok(await g.js(()=>G.extras.calls.active));await g.key('KeyE');await g.run(.2)
   // Pano: kapak, basılı tutulan şalter
   const box=await g.js(()=>G.layout.breaker.box),mid=[(box[0]+box[1])/2,(box[2]+box[3])/2,(box[4]+box[5])/2]
   const pose=[...await g.js(()=>G.layout.breaker.stand),...mid]
   await use(pose,'Panoyu aç');await g.run(1.2);assert.equal(await label(),'Ana şalteri kaldır')
   await g.key('KeyE',.5);await g.run(.6);assert.equal((await state()).power,false,'Erken bırakılan şalter düşer')
   await g.run(8);await aim(...pose);await g.key('KeyE',1.4);assert.equal((await state()).power,true)
   await g.js(()=>G.at(-.2,-1.6,0));await g.run(2.6,{draw:true});await g.shot('siluet')
   assert.ok(await g.js(()=>G.glass.fig[0].w>.5&&G.power.at('B1')>.3),'Camın ardında biri')
   assert.ok(await g.js(()=>G.power.at('A')>=G.power.at('B6')),'Işıklar içeri doğru yanar')
   await g.run(16);clean(await g.js(calm),'siluet')
   await use([.6,-3.4,.6,1.5,-4.88],'Aç');await g.run(2);assert.equal(await g.js(()=>G.glassDoor.t),1)
   assert.deepEqual(g.errors,[]);console.log('karanlık açılış tamam')
  }finally{await g.close()}
 },
 async oyun(){
  const g=await open(),{aim,use,state,reach,label}=tools(g)
  try{
   // Işınlanan oyuncu ilk avdan kaçamaz; av kendi sınamasında (bahcivan.mjs, av ve ilkav).
   await g.js(()=>{G.start();oyun.captive.count=1});await g.run(1)
   const heard=()=>g.js(()=>G.events.log.map(l=>l[0]))
   const box=await g.js(()=>G.layout.breaker.box),pano=[...PANO,(box[0]+box[1])/2,(box[2]+box[3])/2,(box[4]+box[5])/2]
   await use(pano,'Panoyu aç');await g.run(1);await aim(...pano);await g.key('KeyE',1.4);assert.ok((await state()).power)
   await g.run(12)
   // Kapılar oyuncunun eliyle açılır; o zaman bütün ev tek parça yürünür.
   await use([.6,-3.4,.6,1.5,-4.88],'Aç');await g.run(2)
   for(const [id,pose] of [['A-D',[2.5,1.5,3.98,1.2,1.5]],['F-C',[7.4,-11.1,7.4,1.2,-12.56]],['F-E',[5.2,-16.26,3.7,1.2,-16.26]]]){
    if(!await g.js(id=>G.doors[id].open,id))await use(pose,'Aç');await g.run(1.6);assert.equal(await g.js(id=>G.doors[id].t,id),1,id)}
   await g.js(()=>G.at(0,2,0));await g.run(.1)
   assert.deepEqual(await reach([[7.4,-8],[5.6,-2],[-7.4,-9.5],[-8,-16.4],[-7.4,-20.8],[1.5,-23.6],[7,-23],[8.4,-18],[2.9,-15],[2.57,-1.49]]),Array(10).fill(true),'Ev yürünemiyor')
   // Kartlar
   await use([2.57,-1.49,3.02,.74,-1.49],'Aç');await g.run(.8);await use([2.57,-1.49,2.912,.702,-1.49],'Aşı kartını al')
   // Aile fotoğrafı: alınır, ilk E arkasını çevirir, ikincisi cebe koyar; finaldeki çerçeve onu ister.
   await use([2.57,-.51,3.02,.74,-.51],'Aç');await g.run(.9);await use([2.57,-.51,2.9,.65,-.51],'Fotoğrafı al');await g.run(1.2);await g.key('KeyE');await g.run(1.3);await g.key('KeyE');await g.run(1);assert.ok(await g.js(()=>oyun.izler.photo.owned))
   await use([8.23,-.46,9.93,1.32,-.46],'Aç');await g.run(1.2);await use([8.23,-.46,9.93,1.32,-.46],'Aşı kartını al')
   await use([-8.28,-25.48,-8.28,1.67,-26.75],'Aşı kartını al');await use([9.49,-9.67,10.32,.908,-9.67],'Aşı kartını al')
   assert.equal(await g.js(()=>G.puzzle.lock.count),4)
   // Alet kutusu ve makas
   await use([9.42,-8.9,10.128,1,-8.9],'Kilidi incele');await g.run(.6);for(const n of [7,2,9,3]){for(let j=0;j<n;j++)await g.key('KeyW');await g.key('KeyD')}await g.run(.8)
   await g.run(1.2);await use([9.58,-8.9,10.45,.97,-8.9],'Al');assert.equal((await state()).pins,1)
   // Su
   const feed=[9.6,-11.5,10.9,1.4,-11.5],valve=[9.2,-18.55,9.2,1.5,-19.8]
   await use(feed,'Kes',.95);await use(feed,'Beslemeyi kapat');await use(valve,'Tahliyeyi aç');await g.run(15);assert.equal((await state()).pins,2)
   // Dış kapı kök kesilmeden sarmaşıkla bağlı
   await use([.35,3.5,.35,1.45,4.95],'Dalları çek');assert.match(await g.js(()=>G.hint),/Sarmaşık/)
   const root=[1.11,-17.26,2.2,.84,-18.7],tin=[1.11,-17.26,2.2,.62,-18.7]
   await use(root,'Kes',2.2);assert.ok((await state()).root)
   await g.run(3);assert.ok(await g.js(()=>G.puzzle.vines.at>.3&&G.puzzle.vines.at<.5),'Dallar uzaktan yalnız gevşer')
   await use(tin,'Aşı kilidini incele');assert.ok(await g.js(()=>G.puzzle.lock.active))
   for(const c of 'DDDSDDDDSAAASAAA'){await g.key('Key'+c);await g.run(.1)}
   await g.key('Space');await g.run(1.2);assert.ok((await state()).unlocked,'Yıl sırası kutuyu açar')
   // Anahtar başka bir olay sürerken alınsa da son yürüyüş hemen başlar.
   await g.js(()=>G.events.fire('nefes'))
   await use(tin,'Anahtarı al');assert.ok((await state()).key)
   // Işınlanan oyuncu merdivenden inenle burun buruna gelmesin: Bahçıvan çıkar, son için geri gelir.
   // Yürüyen ve ondan kaçan oyuncunun sonu tests/bahcivan.mjs oyun bölümünde.
   await g.js(()=>oyun.bahce.git())
   // Son yürüyüş: arkada kalan oda söner
   await g.js(()=>{G.at(5.4,-16.26,-1.5)});await g.run(2);assert.ok(await g.js(()=>G.events.ending&&G.power.at('E')<.05),'Arkadaki oda söner')
   await g.js(()=>G.at(.2,-2.6,3.14));await g.run(1);await g.js(()=>G.at(.4,1.8,3.14));await g.run(8.5)
   assert.equal(await g.js(()=>G.puzzle.vines.at),1,'Dallar oyuncunun gözü önünde bırakır')
   await use([1.32,3.5,1.32,1.45,4.9],'Anahtarı tak');assert.ok((await state()).turned)
   await g.js(()=>G.at(.6,-1.2,0));await g.run(8,{draw:false});await g.run(.2,{draw:true});await g.shot('son-cam')
   assert.ok(await g.js(()=>G.glass.fig.every(f=>f.w>.8)&&G.glass.palm[0].w>.5&&!G.glassDoor.open),'Aile camın ardında '+await g.js(()=>JSON.stringify([G.glass.fig.map(f=>+f.w.toFixed(2)),G.glassDoor.open,oyun.bahce.durum])))
   // Kapı seçimsiz açılmaz. Kız sorar, dört resim gelir; biri çerçeveye konunca çıkış açılır (ayrıntısı hikaye.mjs'te).
   for(let i=0;i<140&&await g.js(()=>oyun.secim.dealt<4||oyun.bakis.etkin);i++)await g.run(.5);await g.run(1);await use([.35,3.5,.35,1.45,4.95],'Aç');assert.equal(await g.js(()=>G.pos.ended),false,'Kapı seçimsiz açıldı');await use([1.95,3.75,2.03,1.49,4.98],'Fotoğrafı yerleştir');for(let i=0;i<40&&await g.js(()=>oyun.secim.dealt)<4;i++)await g.run(.5);await g.run(1.2)
   assert.ok(await g.js(()=>G.sound.heard.includes('olay-kim')),'Kız sormadı');const at=await g.js(()=>oyun.secim.cards[0].group.position.toArray());await use([at[0],at[2]+.95,...at],'Resmi al');await g.run(1.5);await g.key('KeyE');await g.run(1);await use([1.95,3.75,2.03,1.49,4.98],'Resmi yerleştir')
   await use([.35,3.5,.35,1.45,4.95],'Aç');assert.ok(await g.js(()=>G.pos.ended),'Çıkış');for(let i=0;i<80&&await g.js(()=>oyun.closing.scene)!=='anlatı 1';i++)await g.run(.5);assert.ok(await g.js(()=>G.sound.heard.includes('olay-mesaj-son')),'Son söz')
   await g.run(1);console.log('olaylar',(await heard()).join(', '))
   assert.deepEqual(g.errors,[]);console.log('oyun baştan sona tamam')
  }finally{await g.close()}
 },
 async su(){
  const g=await open({hash:'#isikli'}),{use,state}=tools(g)
  try{
   await g.js(()=>{G.start();G.events.enabled=false;G.at(7.4,-13.6,0)});await g.run(3)
   const wet=await g.js(()=>{const w=G.puzzle.water;return [w.depth(w.land.x,w.land.z),w.running]})
   assert.ok(wet[0]>.6&&!wet[1],'Sızıntı vanaya dokunmadan yeri ıslatır '+wet)
   await g.js(()=>{G.puzzle.state.shears=true;G.puzzle.state.vine=true})
   const measure=async()=>{const seen=[];for(let i=0;i<60;i++){await g.run(.5);const s=await g.js(()=>[G.puzzle.state.pressure,G.puzzle.water.running,G.puzzle.water.strength]);seen.push(s);if(!s[0])break}return seen}
   // Doğru sıra: ibre sıfırlanana dek su hep akar, basınçla zayıflar.
   await use([9.6,-11.5,10.9,1.4,-11.5],'Beslemeyi kapat');await use([9.2,-18.55,9.2,1.5,-19.8],'Tahliyeyi aç');await g.run(1,{draw:true});await g.shot('bosalma')
   const a=await measure(),sec=a.length*.5+1
   console.log('Boşalma',sec,'sn, güç',a.filter((_,i)=>i%5===0).map(s=>s[2].toFixed(2)).join(' '))
   assert.ok(sec>=12&&sec<=15.5);assert.ok(a.slice(0,-1).every(s=>s[1]&&s[2]>.15),'Su kesildi');assert.ok(a[1][2]>a.at(-2)[2]*1.8)
   // Ters sıra: önce tahliye, sonra besleme kapanır; sessizce durmaz.
   await g.js(()=>{Object.assign(G.puzzle.state,{pressure:1,feed:true,drain:true,sprayed:true,pins:1})})
   await g.run(1.5);assert.ok(await g.js(()=>G.puzzle.water.strength>.8&&G.puzzle.state.pressure===1),'Besleme açıkken püskürür')
   await g.js(()=>{G.puzzle.state.feed=false});const b=await measure();assert.ok(b.length>22&&b.length<30&&b.at(-1)[0]===0)
   assert.equal((await state()).pins,2);assert.deepEqual(g.errors,[]);console.log('su tamam')
  }finally{await g.close()}
 },
 async kapilar(){
  const g=await open({hash:'#isikli'}),{use,reach,aim,label}=tools(g)
  try{
   await g.js(()=>{G.start();G.events.enabled=false})
   const sides={'A-D':[[2.4,1.5],[4.95,1.5]],'F-C':[[7.4,-11],[7.4,-14.3]],'F-E':[[5.4,-16.26],[2.9,-16.26]]}
   for(const [id,[a,b]] of Object.entries(sides)){
    const mid=await g.js(id=>G.doors[id].mid,id)
    const cross=async()=>{await g.js(([x,z])=>G.at(x,z),a);await g.js(([x,,z])=>G.look(x,1.46,z),mid);await g.js(()=>G.keys.add('KeyW'));await g.run(2.6);await g.js(()=>G.keys.clear());const p=await g.js(()=>G.pos);return (p.x-mid[0])*(b[0]-a[0])+(p.z-mid[2])*(b[1]-a[1])>0}
    assert.equal(await cross(),false,id+' kapalıyken geçiliyor')
    await use([a[0],a[1],mid[0],1.2,mid[2]],'Aç');await g.run(1.7);assert.equal(await g.js(id=>G.doors[id].t,id),1)
    assert.equal(await cross(),true,id+' açıkken geçilmiyor')
    // Kanat hiçbir yanda oyuncuyu hapsetmez, iki yandan da kapanır.
    await g.js(([x,z])=>G.at(x,z),b);await g.run(.1);assert.deepEqual(await reach([a]),[true],id)
    const e=await g.js(id=>{const o=G.doors[id];G.at(o.mid[0],o.mid[2]);return new Promise(r=>r(1))},id);await g.run(.1)
    assert.equal(await g.js(id=>{const d=G.doors[id];const r=d.toggle();return [r,d.open]},id).then(String),'false,true',id+' eşikteki oyuncuya kapanmaz')
    await g.js(([x,z])=>G.at(x,z),a);await g.js(id=>G.doors[id].toggle(),id);await g.run(1.7);assert.equal(await g.js(id=>G.doors[id].t,id),0)
   }
   // Kapalı kapının ardındaki hedefe E uzanmaz.
   await g.js(()=>G.at(4.2,-16.26));assert.equal(await aim(4.35,-16.26,3.7,1.2,-16.26),'Aç')
   // Servis kapısı: kol gözle görülür oynar.
   await use([9.7,-17.1,11,1.1,-17.1],'Aç');let most=0
   const h=await g.js(()=>{const f=G.layout.serviceDoor.press;window.pressed=0;G.layout.serviceDoor.press=e=>{pressed=Math.max(pressed,e);f(e)};return 1})
   await g.key('KeyE');await g.run(.8);await use([9.7,-17.1,11,1.1,-17.1],'Aç');await g.run(1.2);assert.ok(await g.js(()=>pressed>.8),'Servis kolu oynamıyor')
   assert.deepEqual(g.errors,[]);console.log('kapılar tamam')
  }finally{await g.close()}
 },
 async gunluk(){
  const g=await open({hash:'#isikli'}),{use}=tools(g)
  try{
   await g.js(()=>{G.start();G.events.enabled=false});await g.run(.3)
   const read=()=>g.js(()=>({cards:document.querySelectorAll('#notes .cards canvas').length,empty:document.querySelectorAll('#notes .cards .bos').length,
    clocks:document.querySelector('#notes .clocks').hidden?0:document.querySelectorAll('#notes .clocks figure').length,lines:[...document.querySelectorAll('#notes li')].map(l=>l.dataset.id),open:G.notes.open}))
   await g.key('KeyJ');assert.deepEqual(await read(),{cards:0,empty:4,clocks:0,lines:[],open:true});const text=()=>g.js(()=>document.querySelector('#notes').innerText.trim()),toast=()=>g.js(()=>!document.querySelector('#logged').hidden);assert.equal(await text(),'Henüz kayıt yok.','Boş günlük')
   // Gözle görülen engeller günlüğe düşmez, haberi de verilmez.
   await g.js(()=>{for(const id of ['pano','bag','cekmece'])G.notes.know(id)});assert.deepEqual([await text(),await toast()],['Henüz kayıt yok.',false]);await g.key('KeyJ')
   await use([2.57,-1.49,3.02,.74,-1.49],'Aç');await g.run(.8);await use([2.57,-1.49,2.912,.702,-1.49],'Aşı kartını al')
   const c=await g.js(()=>G.layout.clocks[0]);await use([...c.stand,c.at[0],2,c.at[1]],'İncele')
   const q=await g.js(()=>G.layout.paintings[1]);await use([...q.stand,q.at[0],1.45,q.at[1]],'İncele')
   await g.key('KeyJ');let r=await read();assert.deepEqual([r.cards,r.empty,r.clocks,r.lines.join()],[1,3,1,'fidan'])
   assert.ok(await g.js(()=>{const c=document.querySelector('#notes .cards canvas'),d=c.getContext('2d').getImageData(200,60,120,120).data;let dark=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200&&d[i]<110)dark++;return dark>600}),'Kartın resmi boş')
   await g.run(.1,{draw:true});await g.shot('gunluk')
   // Çözülen bulmacanın bilgisi kalkar; kilit açıkken günlük kadranın yanında okunur.
   await g.js(()=>{Object.assign(G.puzzle.state,{pins:1,root:true});G.puzzle.lock.show();G.notes.toggle(true)});await g.run(.1);r=await read();assert.deepEqual([r.clocks,r.lines.join(),r.open],[0,'',true])
   const box=await g.js(()=>{const a=document.querySelector('#notes').getBoundingClientRect(),b=document.querySelector('#graft .dial').getBoundingClientRect();return [a.right,b.left,b.right,innerWidth]})
   assert.ok(box[0]<=box[1]+1&&box[2]<=box[3],'Günlük kadranı örtüyor '+box)
   await g.key('KeyD');await g.run(.3);assert.ok((await read()).open,'Halka çevrilince günlük açık kalır');await g.shot('gunluk-kilit')
   await g.key('KeyE');assert.equal((await read()).open,false);assert.ok(await g.js(()=>G.puzzle.lock.active));await g.key('KeyE');assert.equal(await g.js(()=>G.puzzle.lock.active),false)
   assert.deepEqual(g.errors,[]);console.log('günlük tamam')
  }finally{await g.close()}
 },
 // Radyodaki haber ve haberdeki çocuğun oyuncağı
 async haber(){
  const g=await open({hash:'#isikli'}),{aim,use,reach}=tools(g)
  try{
   await g.js(()=>{G.start();G.events.enabled=false;oyun.bahce.enabled=false;G.at(-9,-22.4,2)});await g.run(.5)
   const lines=async(sec,stop)=>{const seen=[];for(let t=0;t<sec;t+=.5){await g.run(.5);const h=await g.js(()=>document.querySelector('#call').textContent);if(h&&h!==seen.at(-1))seen.push(h);if(stop?.(seen)||!await g.js(()=>G.events.active))break}return seen}
   await g.js(()=>G.events.fire('radyo'));let seen=await lines(60)
   assert.equal(seen.length,7,'Haber eksik: '+seen.join(' | '));assert.match(seen[0],/şehir radyosu/);assert.match(seen[4],/bahçıvanı/);assert.equal(seen[6],'Radyo  ·  Bir çocuk o gece evde değildi.')
   // Yan odada sürer; uzaklaşınca ve düğmeye dokununca kesilir.
   await g.js(()=>G.events.fire('radyo'));await lines(20,s=>s.length===2);await g.js(()=>G.at(-2,-23.7));await g.run(.5);assert.equal(await g.js(()=>G.events.active),'radyo','Yan odada haber kesildi');await g.js(()=>G.at(0,-9));await g.run(.5);assert.equal(await g.js(()=>G.events.active),null,'Uzakta haber sürüyor')
   await g.js(()=>G.at(-9,-22.4,2));await g.run(7);await g.js(()=>G.events.fire('radyo'));await lines(20,s=>s.length===2)
   await use([-7.07,-25.4,-7.07,1.15,-26.77],'Frekansı ayarla');await g.run(.3);assert.equal(await g.js(()=>G.events.active),null,'Düğme haberi kesmedi')
   // At: alınır, hatırlanır, altı çevrilince çizim tanınır, yerine döner.
   const [x,y,z]=await g.js(()=>oyun.toy.horse.position.toArray()),toy=()=>g.js(()=>[oyun.toy.out,oyun.toy.known,oyun.toy.read,G.held.holding])
   await g.run(6)
   // Yürünebilen her yakın noktadan alınabilmeli.
   const spots=[[-1,-.5],[-1.1,-.2],[-1.1,.1]].map(([a,b])=>[x+a,z+b]);assert.ok((await reach(spots)).every(Boolean),'Oyuncağa varılmıyor')
   for(const [a,b] of spots)assert.equal(await aim(a,b,x,y,z),'Oyuncağı al')
   await use([...spots[0],x,y,z],'Oyuncağı al');await g.run(1.6);assert.equal(await g.js(()=>G.hint),'Bunu… bir yerden hatırlıyorum.');assert.ok(await g.js(()=>G.sound.heard.includes('olay-oyuncak')))
   await g.js(()=>G.pause());await g.run(6);assert.deepEqual(await toy(),[true,false,false,true],'Duraklatılınca söz ilerledi');await g.js(()=>G.start())
   await g.run(4.4);assert.match(await g.js(()=>G.hint),/tekeri yok/);await g.run(4.4);await g.js(()=>G.held.rotate(0,-300));await g.run(.4,{draw:true})
   assert.match(await g.js(()=>G.hint),/kendimi/);await g.shot('oyuncak-alti');await g.key('KeyE');await g.run(1)
   assert.deepEqual(await toy(),[false,true,true,false]);const home=await g.js(()=>oyun.toy.horse.position.toArray());assert.ok(near(home[0],x)&&near(home[1],y)&&near(home[2],z),'At yerine dönmedi')
   assert.deepEqual(g.errors,[]);console.log('haber ve oyuncak tamam')
  }finally{await g.close()}
 },
 // Yedinci kişinin izleri: mektup, 1994 notu, Bahçıvan'ın tanıması, son fotoğraf
 async yedinci(){
  const g=await open({hash:'#isikli'}),{use}=tools(g),hint=()=>g.js(()=>G.hint),call=()=>g.js(()=>document.querySelector('#call').textContent)
  const collect=async(sec,read=hint)=>{const seen=[];for(let t=0;t<sec;t+=.5){await g.run(.5);const h=await read();if(h&&h!==seen.at(-1))seen.push(h)}return seen}
  try{
   await g.js(()=>{G.start();G.events.enabled=false;oyun.bahce.enabled=false});await g.run(.5)
   const [x,y,z]=await g.js(()=>oyun.yedinci.table),spot=(x,y,z)=>g.js(([x,y,z])=>{for(const r of [1,1.2,1.4])for(let i=0;i<24;i++){const u=x+r*Math.cos(i*.2618),v=z+r*Math.sin(i*.2618);if(!G.clear(u,v))continue;G.at(u,v);G.look(x,y,z);G.cam.updateMatrixWorld();__loop();G.look(x,y,z);__loop();if(/(Mektubu|Notu) oku/.test(G.act.current?.label()??''))return [u,v]}},[x,y,z])
   const a=await spot(x,y,z);assert.ok(a,'Mektuba erişilmiyor');await use([...a,x,y,z],'Mektubu oku');let seen=await collect(24,call)
   assert.equal(seen.length,4,seen.join(' | '));assert.match(seen[2],/Annem halamla konuştu/);assert.match(seen[3],/Bu yaz eve gel/);assert.ok(await g.js(()=>['olay-mektup','olay-mektup-2'].every(n=>G.sound.heard.includes(n))));assert.ok(await g.js(()=>G.held.holding),'Mektup elde değil');await g.key('KeyE');await g.run(1)
   // Uzaklaşınca mektup susar.
   await use([...a,x,y,z],'Mektubu oku');await g.run(1);await g.key('KeyE');await g.run(1);await g.js(()=>G.at(0,-23.7));await g.run(.3);assert.equal(await g.js(()=>oyun.yedinci.reading),false)
   // Not: at tanınmadan el yazısı da tanınmaz.
   const n=await g.js(()=>oyun.yedinci.note.position.toArray()),b=await spot(...n);assert.ok(b,'Nota erişilmiyor');await g.run(5)
   await use([...b,...n],'Notu oku');seen=await collect(5);assert.equal(seen.length,0,seen.join(' | '));await g.key('KeyE');await g.run(1);assert.ok(await g.js(()=>!G.held.holding))
   // Bahçıvan at tanınmadan bu sözleri söylemez.
   const walk=()=>g.js(()=>{oyun.hide.active||G.at(-9.9,-25.6,0);oyun.bahce.koy(-4.6,-21.2,0,'devriye')}),lines=async()=>{const got=[];for(let i=0;i<24;i++){if(i%6===0)await walk();await g.run(.5);const h=await call();if(/Altısını|Yine geldin/.test(h)&&!got.includes(h))got.push(h)}return got}
   assert.deepEqual(await lines(),[])
   await g.js(()=>{oyun.bahce.git()});const t=await g.js(()=>oyun.toy.horse.position.toArray());await g.run(4);await use([t[0]-1,t[2]-.5,...t],'Oyuncağı al');await g.run(7);await g.key('KeyE');await g.run(1);assert.ok(await g.js(()=>oyun.toy.known))
   assert.equal((await lines()).length,1);assert.ok(await g.js(()=>G.sound.heard.includes('bahce-yedi-1')));await g.js(()=>{oyun.bahce.git();oyun.wound.reset()});await g.run(4)
   await use([...b,...n],'Notu oku');seen=await collect(5);assert.match(seen.at(-1)??'',/Benim/);await g.run(.1,{draw:true});await g.shot('not-1994');await g.key('KeyE');await g.run(1)
   assert.deepEqual(g.errors,[]);console.log('yedinci tamam')
  }finally{await g.close()}
 },
 'olaylar-1':()=>events(['ust-adim','mirilti','siluet','monitor','cam-kosu','cam-yakin','kaset-son','radyo','cam-tik','saatler','kapi-carpma','borular','karyola']),
 'olaylar-2':()=>events(['dolap','kol','saklambac','makine','agaclar','su-adim','servis','cekmece','top','ust-kapi','misafir','nefes','karartma']),
 // Körüklü makine: kendiliğinden, yalnız makineyi görmüş ve sırtını dönmüş oyuncuya, bir kez.
 async makine(){
  const g=await open({hash:'#isikli'}),M=[.12,-15.4],look=async(x,z,a,b)=>{for(let i=0;i<2;i++){await g.js(([x,z,a,b])=>{G.at(x,z);G.look(a,1.4,b)},[x,z,a,b]);await g.run(.1)}}
  const now=()=>g.js(()=>{const s=G.scene.getObjectByName('Makinenin başındaki gölge');return {active:G.events.active,done:G.events.done.has('makine'),gölge:s.visible,koyu:+s.material.opacity.toFixed(2),yer:s.position.toArray().map(v=>+v.toFixed(2)),ışık:+oyun.izler.stage.face.intensity.toFixed(1),hint:G.hint}})
  try{
   await g.js(()=>{G.start();oyun.bahce.enabled=false;for(const n of G.events.names)if(n!=='makine')G.events.done.add(n)})
   // Görmeden sırtı dönük durana bir şey olmaz; bakarken de olmaz.
   await look(-.1,-14,-1.85,-12.66);await g.run(14);assert.equal((await now()).done,false,'Makineyi görmeden başladı')
   await look(-.1,-14,...M);await g.run(3);assert.equal((await now()).done,false,'Makineye bakarken başladı')
   await g.js(()=>{G.sound.heard.length=0});await look(-.1,-14,-1.85,-12.66);let t=0;for(;t<3&&!(await now()).active;t+=1/30)await g.run(1/30);assert.equal((await now()).active,'makine','Sırtını dönünce başlamadı')
   let top={koyu:0,ışık:0};for(let i=0;i<8;i++){await g.run(1/30);const s=await now();if(s.koyu>top.koyu)top=s}
   assert.ok(top.gölge&&top.koyu>.8&&top.ışık>100,'Parlama yok '+JSON.stringify(top));assert.deepEqual(top.yer,[-1.85,0,-12.66],'Gölge baktığı duvarda değil');assert.equal(top.hint,'')
   // Duraklayınca ışık olduğu yerde kalır.
   await g.js(()=>G.pause());const a=await now();await g.run(2);assert.deepEqual(await now(),a,'Duraklatınca ilerledi');await g.js(()=>G.start())
   await g.run(1.6);const b=await now();assert.deepEqual([b.gölge,b.ışık],[false,0],'İkinci bakışta gölge duruyor');await g.run(6.5);assert.equal((await now()).active,null)
   const heard=await g.js(()=>G.sound.heard);assert.ok(heard.includes('deklansor')&&!heard.some(n=>/^vurus|^muzik|^sessizlik/.test(n)),'Ses '+heard)
   assert.deepEqual(await g.js(()=>{const f=oyun.izler.stage.face;return [f.color.getHex(),f.distance]}),[0xa9c8e6,4.2],'Ortak ışık eski hâline dönmedi')
   await look(-.1,-14,...M);await g.run(2);await look(-.1,-14,-1.85,-12.66);await g.run(20);assert.equal(await g.js(()=>G.events.log.length),1,'İkinci kez oldu')
   // Konfor kipinde ışık sönük, doğuşu ağır.
   await g.js(()=>{G.comfort(true);G.events.fire('makine')});let peak=0,first=0;for(let i=0;i<40;i++){await g.run(1/30);const v=(await now()).ışık;if(i===3)first=v;peak=Math.max(peak,v)}
   assert.ok(peak<top.ışık*.45&&first<peak*.35,`Konforda parlama sert ${first} ${peak} ${top.ışık}`)
   // Olay ortasında yankıya geçilirse ardında ışık kalmaz.
   await g.js(()=>G.events.fire('makine'));await g.run(.2);await g.js(()=>G.echo.enter({x:0,z:-14,yaw:0,pitch:0}));await g.run(.2);const c=await now();assert.deepEqual([c.active,c.gölge,c.ışık],[null,false,0])
   assert.deepEqual(g.errors,[]);console.log('makine tamam, en parlak',top.ışık,'konforda',peak)
  }finally{await g.close()}
 },
 // Makul bir oyuncunun baştan sona turu: yürür, odalara bakınır, bulmacaları sırayla çözer.
 // Hangi olayın ne zaman geldiği yazılır; ölü ara ve üst üste binme burada yakalanır.
 async tempo(){
  const g=await open(),{aim,use}=tools(g),dt=1/15
  const DOOR={'A-B1':[0,-5.16],'D-C':[8.7,-5.16],'B1-C':[3.7,-8.86],'B1-B2':[-3.7,-8.86],'B2-B3':[-7.4,-12.56],'B3-B4':[-7.4,-19.96],'B4-B5':[-3.7,-23.66],'B5-B6':[3.7,-23.66],'B6-F':[7.4,-19.96],'F-C':[7.4,-12.56],'F-E':[3.7,-16.26],'E-B1':[0,-12.56]}
  // Yolu yürüme hızında geçer, bakışı gittiği yöndedir.
  const walk=points=>g.js(async([points,dt])=>{
   window.__dt=dt;window.__draw=false;let n=0
   for(const [a,b] of points)for(;;){
    const p=G.pos,d=Math.hypot(a-p.x,b-p.z);if(d<.12)break
    const s=Math.min(d,1.7*dt),yaw=Math.atan2(-(a-p.x),-(b-p.z));G.at(p.x+(a-p.x)/d*s,p.z+(b-p.z)/d*s,yaw+.25*Math.sin(n*.05),0)
    __loop();if(++n%120===0)await new Promise(r=>setTimeout(r))
   }
   window.__dt=0
  },[points,dt])
  // Odada bakınma: ağır ağır, arada arkasını da yoklayarak.
  const look=(sec,at)=>g.js(async([sec,at,dt])=>{
   window.__dt=dt;window.__draw=false;const p=G.pos,base=at?Math.atan2(-(at[0]-p.x),-(at[1]-p.z)):p.yaw,turns=[0,.7,-.6,1.5,0,-1.4,2.8,.3,-2.6]
   let yaw=p.yaw;for(let t=0,i=0;t<sec;t+=dt,i++){
    const goal=base+turns[Math.floor(t/2.6)%turns.length],d=Math.atan2(Math.sin(goal-yaw),Math.cos(goal-yaw))
    yaw+=Math.max(-2.2*dt,Math.min(2.2*dt,d));G.at(p.x,p.z,yaw,.02*Math.sin(t*.7));__loop();if(i%120===0)await new Promise(r=>setTimeout(r))}
   window.__dt=0
  },[sec,at,dt])
  const marks=[],mark=async name=>marks.push([name,await g.js(()=>G.events.time)])
  const portrait=[3.75,-1.05],open_=async(id,pose)=>{if(!await g.js(id=>G.doors[id].open,id)){await use(pose,'Aç');await look(2)}}
  try{
   // Burada yalnız olayların temposu ölçülür: gezen bot kaçmaz. Bahçıvan'lı oyun bahcivan.mjs'tedir.
   await g.js(()=>{oyun.bahce.enabled=false;G.start()});await look(22);await walk([[1.4,1.2],[1.6,-.9]]);await look(14,portrait);await walk([[.4,.8],[-.7,-1],[-1.05,-2.9]])
   const box=await g.js(()=>G.layout.breaker.box),pano=[-1.05,-2.9,(box[0]+box[1])/2,(box[2]+box[3])/2,(box[4]+box[5])/2]
   await use(pano,'Panoyu aç');await look(7,[-1.8,-2.9]);await aim(...pano);await g.key('KeyE',1.4);await mark('şalter');await look(13,[.4,-5])
   await walk([[1.9,-1.05]]);await look(12,portrait);await use([2.57,-1.49,3.02,.74,-1.49],'Aç');await look(2,[3,-1.5]);await use([2.57,-1.49,2.912,.702,-1.49],'Aşı kartını al')
   await walk([[.35,2.4],[.35,3.4]]);await use([.35,3.5,.35,1.45,4.95],'Dalları çek');await look(6);await walk([[1,0],[1.9,-1.05]]);await look(9,portrait)
   await use([.6,-3.4,.6,1.5,-4.88],'Aç');await look(2,[0,-6]);await mark('B1');await walk([[0,-4.6],[0,-6.4],[1.6,-9.4],[1.95,-10.7]]);await look(16,[3.1,-10.8])
   await use([1.95,-11.2,2.888,.8,-11.472],'Telefona cevap ver');for(let i=0;i<60&&await g.js(()=>G.extras.calls.active);i++){await look(1.5,[3,-11]);await g.p.waitForTimeout(900)}
   await walk([[1.6,-9.4],[2.6,-8.86],DOOR['B1-C'],[5,-8.86]]);await mark('C');await look(18,[10.4,-9]);await walk([[9.3,-8.9]]);await look(10,[10.4,-9]);await use([9.49,-9.67,10.32,.908,-9.67],'Aşı kartını al');await look(12)
   await walk([[8.7,-6],DOOR['D-C'],[8.7,-3.8]]);await mark('D');await look(14,[6.8,2]);await walk([[8.23,-.9]]);await use([8.23,-.46,9.93,1.32,-.46],'Aç');await look(2,[9.9,-.46]);await use([8.23,-.46,9.93,1.32,-.46],'Aşı kartını al');await look(20,[9.9,-.46])
   await walk([[8.7,-3.8],DOOR['D-C'],[8,-7],[5,-8.86],DOOR['B1-C'],[1.5,-8.6],[-2,-8.6],DOOR['B1-B2'],[-5.6,-8.86]]);await mark('B2');await look(16,[-10.4,-8.6]);await walk([[-8.85,-8.66]]);await look(3,[-10.4,-8.6])
   assert.equal(await aim(-8.85,-8.66,-10.32,1,-8.62),'Kaseti oynat');await g.key('KeyE');await mark('kaset başı')
   for(let i=0;i<200&&await g.js(()=>G.extras.kaset.playing);i++)await g.js(dt=>{window.__dt=dt;window.__draw=false;for(let k=0;k<15;k++)__loop();window.__dt=0},dt)
   await mark('kaset sonu');await look(16,[-10.4,-8.6]);await walk([[-7.4,-10.6],DOOR['B2-B3'],[-7.4,-14]]);await mark('B3');await look(30,[-11,-16.3]);await walk([[-7.2,-18.2],DOOR['B3-B4'],[-7.4,-21.2]])
   await mark('B4');await look(24,[-10.9,-23.6]);await walk([[-8.28,-25.3]]);await use([-8.28,-25.48,-8.28,1.67,-26.75],'Aşı kartını al');await look(22,[-9,-27])
   await walk([[-6.4,-23.66],DOOR['B4-B5'],[-2,-23.66]]);await mark('B5');await look(26,[0,-27.3]);await walk([[2,-23.66],DOOR['B5-B6'],[5.6,-23.66]]);await mark('B6');await look(24,[3.7,-23.66])
   await walk([[7.2,-22.4],DOOR['B6-F'],[7.4,-18.8]]);await mark('F');await look(26,[9,-19.8]);await walk([[7.4,-14.2]]);await open_('F-C',[7.4,-13.8,7.4,1.2,-12.56]);await walk([DOOR['F-C'],[7.4,-10.6],[9.3,-8.9]]);await mark('C kutu')
   await use([9.42,-8.9,10.128,1,-8.9],'Kilidi incele');await g.run(.6);for(const n of [7,2,9,3]){for(let j=0;j<n;j++)await g.key('KeyW');await g.key('KeyD')}await g.run(.8)
   await look(5,[10.4,-9]);await use([9.58,-8.9,10.45,.97,-8.9],'Al');await mark('makas');await look(8);const feed=[9.6,-11.5,10.9,1.4,-11.5]
   await use(feed,'Kes',.95);await use(feed,'Beslemeyi kapat');await look(8);await walk([[7.4,-11]]);await open_('F-C',[7.4,-11.1,7.4,1.2,-12.56]);await walk([DOOR['F-C'],[7.4,-14.5],[8.4,-17.6]])
   await use([9.2,-18.55,9.2,1.5,-19.8],'Tahliyeyi aç');await mark('tahliye');await look(30,[9.2,-19.6]);await walk([[5.4,-15.6],[4.9,-16.26]]);await open_('F-E',[5,-16.26,3.7,1.2,-16.26])
   await walk([DOOR['F-E'],[2.8,-16.26]]);await mark('E');await look(26,[-1.3,-14.4]);await walk([[2.6,-15.2],[2.8,-16.6],[1.11,-17.26]])
   await use([1.11,-17.26,2.2,.84,-18.7],'Kes',2.2);await mark('kök');await look(8,[2.2,-18.7]);const tin=[1.11,-17.26,2.2,.62,-18.7];await use(tin,'Aşı kilidini incele')
   for(const c of 'DDDSDDDDSAAASAAA'){await g.key('Key'+c);await g.run(1.6,{dt})}await g.key('Space');await g.run(1.2);await look(18,[2.2,-18.7]);await use(tin,'Anahtarı al');await mark('anahtar');await look(4)
   await walk([[2.8,-16.6],[2.6,-15.2],[.2,-14.2]]);for(let i=0;i<2;i++){await aim(0,-13.9,0,1.2,-12.56);await g.key('KeyE',1.3);await g.run(1.6)}
   await walk([DOOR['E-B1'],[0,-9],[0,-6.2],[0,-4.4],[0,-1],[.4,2]]);await mark('antre');await look(12,[0,5]);await use([1.32,3.5,1.32,1.45,4.9],'Anahtarı tak');await look(12,[0,-5]);await g.js(()=>oyun.secim.sec('hala'));await use([.35,3.5,.35,1.45,4.95],'Aç');await mark('çıkış')
   assert.deepEqual(g.errors,[])
  }finally{
   const log=await g.js(()=>G.events.log.map(l=>[...l])),end=await g.js(()=>G.events.time)
   const list=[...log.map(l=>[l[1],l[0]+(l[2]?' ★':'')]),...marks.map(([n,t])=>[t,'· '+n])].sort((a,b)=>a[0]-b[0])
   console.log(list.map(([t,n])=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')} ${n}`).join(' | '));console.log('toplam',(end/60).toFixed(1),'dk,',log.length,'olay')
   await g.close();tempoLog={log,marks}
  }
  const {log,marks:m}=tempoLog,at=n=>m.find(q=>q[0]===n)[1]
  const stops=[0,...log.map(l=>l[1]),at('kaset başı'),at('kaset sonu'),at('antre')].sort((a,b)=>a-b)
  const dead=stops.slice(1).map((t,i)=>[t-stops[i],stops[i]]).filter(([,from])=>from!==at('kaset başı'))
  assert.ok(Math.max(...dead.map(d=>d[0]))<=150,'Ölü ara: '+dead.filter(d=>d[0]>150))
  // Siluetin anını oyuncu şalterle seçer; ötekilerin arası yönetmenindir.
  assert.ok(log.slice(1).every((l,i)=>l[0]==='siluet'||l[1]-log[i][1]>=7),'Üst üste olay');const big=log.filter(l=>l[2]).map(l=>l[1])
  assert.ok(big.slice(1).every((t,i)=>t-big[i]>=20),'Büyük olaylar sıkışık')
 },
 async yonetmen(){
  const g=await open({hash:'#isikli'}),{}=tools(g)
  try{
   // İlk avda Bahçıvan evden çıkmaz, o evdeyken yeni olay başlamaz: yönetmen ilk yakalanıştan sonrasıyla sınanır.
   await g.js(()=>{G.start();oyun.captive.count=1});await g.run(.5)
   // Okurken yeni olay başlamaz.
   await g.js(()=>{G.at(-8.2,-16.4,1.57);G.notes.toggle(true)});await g.run(14);assert.deepEqual(await g.js(()=>G.events.log),[])
   await g.js(()=>G.notes.toggle(false));await g.run(1);assert.equal(await g.js(()=>G.events.active),'cam-kosu')
   // Duraklatma: hiçbir şey ilerlemez.
   const snap=()=>g.js(()=>JSON.stringify([G.events.active,G.P.time,G.layout.apparitions.get('abla').group.position.toArray(),G.power.at('B3')]))
   await g.js(()=>G.pause());const before=await snap();await g.run(3);assert.equal(await snap(),before);await g.js(()=>G.start())
   await g.run(8);clean(await g.js(calm),'cam-kosu')
   // Evde altı dakikalık dolaşma: olaylar ayrı ayrı, aralarında soluk payıyla gelir; hiçbiri iki kez olmaz.
   await g.js(()=>{Object.assign(G.puzzle.state,{shears:true,vine:true,pins:1});G.cabinet.toggle();G.doors['F-C'].set(true)})
   const tour=[[-7.4,-20.9,0],[-8.2,-22.6,-1],[1.5,-23.6,.3],[5,-23.6,1.57],[7.2,-22.4,1.6],[7.4,-14.5,0],[7.4,-9.5,.4],[8.2,-1,2.7],[0,2,1.2],[1.9,-10.7,-1.6],[-8.8,-8.7,1.5],[2.8,-16.2,1.5],[7.4,-14.5,2.8]]
   let last='',starts=[]
   for(let i=0;i<36;i++){const [x,z,y]=tour[i%tour.length];await g.js(([x,z,y])=>G.at(x,z,y),[x,z,y]);for(let k=0;k<4;k++){await g.run(1.25);await g.js(k=>G.at(G.pos.x,G.pos.z,G.pos.yaw+(k%2?-1:1)*1.3),k);await g.run(1.25)}}
   const log=await g.js(()=>G.events.log);console.log(log.map(l=>l.slice(0,2).join(' ')).join(' | '))
   assert.ok(log.length>=9,'Az olay');assert.equal(new Set(log.map(l=>l[0])).size,log.length)
   assert.ok(log.slice(1).every((l,i)=>l[1]-log[i][1]>8),'Olaylar üst üste')
   // Yankı salonuna geçiş yürüyen olayı temizler.
   await g.js(()=>{G.at(-8.2,-16.4,1.57);G.events.fire('cam-kosu')});await g.run(1);await g.js(()=>G.echo.enter({x:-7,z:-16,yaw:0,pitch:0}));await g.run(.2)
   assert.ok(await g.js(()=>!G.events.active&&!G.layout.apparitions.get('abla').group.visible))
   assert.deepEqual(g.errors,[]);console.log('yönetmen tamam')
  }finally{await g.close()}
 }
}

// Her olay adıyla başlatılır; oyuncunun yapması gerekenler sahnede verilir. see: görünmesi gereken kişi.
const SCENE={
 'ust-adim':{at:[-1.05,-2.9,1.57]},mirilti:{at:[0,1,0]},siluet:{at:[0,-2,0],check:()=>G.glass.fig[0].w>.5},
 monitor:{at:[1.95,-10.75],look:[3.1,1.16,-10.85],check:()=>G.cctv.live&&G.cctv.them.mesh.visible},
 'cam-kosu':{at:[-8.2,-16.4,1.57],see:'abla'},'cam-yakin':{at:[.3,-24.6,0],see:'anne',check:()=>{const p=G.layout.apparitions.get('anne').group.position,x=G.pos.x+(p.x-G.pos.x)*(G.pos.z+27.31)/(G.pos.z-p.z);return p.z>-28.2&&Math.abs((x+3.6)%1.2-.6)<.12},after:()=>G.props.palms.some(p=>p.visible)},
 'kaset-son':{at:[-8.85,-8.66,1.57],turn:[2.2,-1.45],see:'kız'},radyo:{at:[-9,-22.4,2]},
 'cam-tik':{at:[-8.4,-23.2],look:[-10.9,1.6,-23.5],check:()=>G.props.shade.mesh.visible},saatler:{at:[-7.4,-20.9,0]},
 'kapi-carpma':{at:[7.4,-8.6,0],before:()=>G.doors['F-C'].set(true),turnTo:0,after:()=>!G.doors['F-C'].open},borular:{at:[7.4,-8.8,0]},
 karyola:{at:[8.2,-.5,-1.57],turn:[3,2.62],before:()=>{if(!G.cabinet.open)G.cabinet.toggle()},see:'abla',check:()=>G.layout.cabinet.rotation.y>1.8&&G.events.gorus.share(6.78,2.18,{h:1.22})>.6,after:()=>G.cabinet.open&&Math.abs(G.layout.cabinet.rotation.y-1.66)<.01},dolap:{at:[6.6,-.6,1.57],before:()=>{if(!G.cabinet.open)G.cabinet.toggle()},after:()=>G.cabinet.open},
 kol:{at:[2,1.5,-1.57]},saklambac:{at:[2.4,-14.6,1.57],see:'kız'},agaclar:{at:[1,-17.2,-2],face:'dede',see:'dede'},
 'su-adim':{at:[7.4,-15.4,0],after:()=>G.props.feet.filter(f=>f.visible).length>=4},
 servis:{at:[8.6,-17,-1.57]},cekmece:{at:[0,1,1.57],after:()=>G.parts.drawer.every(d=>d.userData.motion.open)},
 top:{at:[.9,3.2,.9],after:()=>G.props.ball.visible&&Math.abs(G.props.ball.position.y-.105)<.01},
 'ust-kapi':{at:[-1.2,3.2,0],turn:[2,0],move:[2,-2.8,-1.7],check:()=>G.upper.ajar,after:()=>!G.upper.ajar&&G.parts.upper.door.rotation.y===0},
 misafir:{at:[-7.4,-9,3.1],before:()=>{G.parts.portrait.jump(3);G.parts.portrait.now.gone=1},guest:true,check:()=>G.props.guests.some(q=>q.mesh.visible),after:()=>!G.parts.portrait.gone&&G.props.feet.some(f=>f.visible)},
 makine:{at:[-.1,-14,2.5],check:()=>G.scene.getObjectByName('Makinenin başındaki gölge').visible,after:()=>!G.scene.getObjectByName('Makinenin başındaki gölge').visible&&!G.scene.getObjectByName('Magnezyum dumanı').visible&&G.sound.heard.includes('deklansor')},
 nefes:{at:[0,1,0]},karartma:{at:[7,-23.6,1.57],see:'amca'}
}
async function events(names){
 const g=await open({hash:'#isikli'})
 try{
  // Olaylar tek tek sınanır; saat dolup Bahçıvan araya girmesin.
  await g.js(()=>{G.start();G.events.enabled=false;oyun.bahce.enabled=false});await g.run(.5)
  for(const soft of [false,true]){
   await g.js(v=>G.comfort(v),soft)
   for(const name of names){
    const s=SCENE[name];await g.js(([x,z,y])=>G.at(x,z,y??0),s.at);if(s.look){await g.run(.1);await g.js(p=>G.look(...p),s.look)}
    if(s.before)await g.js(`(${s.before})()`);await g.run(s.before?2:.4)
    assert.ok(await g.js(n=>G.events.fire(n),name),name);let seen=false,checked=!s.check,t=0
    for(;t<60;t+=.25){
     if(s.turn&&Math.abs(t-s.turn[0])<.13)await g.js(y=>G.at(G.pos.x,G.pos.z,y),s.turn[1])
     if(s.move&&Math.abs(t-s.move[0])<.13)await g.js(([,x,z])=>G.at(x,z,0,.2),s.move)
     if(s.face&&t>.5&&t<4)await g.js(w=>{const p=G.layout.apparitions.get(w).group.position;G.look(p.x,1.3,p.z)},s.face)
     if(s.guest&&t===1)await g.js(()=>{const q=G.props.guests.find(q=>q.key==='B2');G.at(q.stand[0],q.stand[1]);G.look(q.at[0],1.45,q.at[1])})
     if(s.guest&&t===6)await g.js(()=>G.at(G.pos.x,G.pos.z,3.1))
     await g.run(.25)
     if(s.see&&!seen&&await g.js(w=>{const a=G.layout.apparitions.get(w);return a.group.visible&&a.opacity>.5&&a.mesh.material.colorWrite},s.see)){seen=true;if(!soft){await g.run(.4,{draw:true});await g.shot('olay-'+name)}}
     if(!checked&&await g.js(`(${s.check})()`)){checked=true;if(!soft){await g.run(.3,{draw:true});await g.shot('olay-'+name)}}
     if(!await g.js(()=>G.events.active))break
    }
    assert.ok(t<60,name+' bitmiyor');assert.ok(!s.see||seen,name+': kimse görünmedi');assert.ok(checked,name+': beklenen an gelmedi')
    if(s.after)assert.ok(await g.js(`(${s.after})()`),name+' sonrası')
    await g.run(2.5);clean(await g.js(calm),name);assert.deepEqual(g.errors,[],name)
    console.log((soft?'konfor ':'')+name,t.toFixed(1)+' sn')
   }
  }
 }finally{await g.close()}
}
for(const [name,part] of Object.entries(PARTS))if(re.test(name)){const t=Date.now();await part();console.log(name,((Date.now()-t)/1000).toFixed(0)+' sn')}
