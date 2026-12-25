// Bahçıvan'ın sınaması: node tests/bahcivan.mjs [bölüm süzgeci]
// Bölümler: saat, duyu, yol, kose, hiz, saklan, dolap, savunma, dusurme, esik, duraklat, arkasi, darbe, laf, seyir, yem, yonetmen, final, performans, av, ilkav [deneme sayısı], oyun [oyun sayısı], denge [deneme sayısı]
// Hepsi ilk yakalanıştan sonraki kurallarla koşar (captive.count=1); av ve ilkav hiç yakalanmamış oyuncunun avıdır.
// hiz, saklan, dolap, savunma, arkasi ve darbe aynı tarayıcıyı sırayla kullanır: 'hiz|saklan|dolap' tek açılıştır.
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'
const re=new RegExp(process.argv[2]??'.')
const ONLY=process.argv[3]?+process.argv[3]:0
// Tek Chrome: sonraki bölüm aynı pencerede sayfayı yeniler.
let box=null,common=null
async function start({width=960,height=600}={}){
 common=null
 if(!box)box=await open({hash:'#isikli',dir:'tmp/bahcivan',width,height})
 else{
  box.errors.length=0;await box.p.setViewportSize({width,height});await box.p.reload({timeout:90000});await box.p.waitForFunction(()=>!!window.G,null,{timeout:90000,polling:300})
  await box.p.addStyleTag({content:'#panel{display:none!important}'})
 }
 const g={...box,close:async()=>{}}
 await g.js(()=>{
  G.start();G.events.enabled=false;window.B=oyun.bahce;oyun.captive.count=1
  // Oyuncuyu gözden uzak, sessiz bir yere koyar; adamı verilen yere.
  window.sahne=(p,b,s='devriye')=>{if(oyun.hide.active)oyun.hide.leave({silent:true});oyun.wound.reset();G.keys.clear();G.at(...p);B.koy(...b,s);B.mind.heard.length=0;B.mind.calm=0;B.mind.beam=9}
 });await g.run(.5)
 const S=()=>g.js(()=>B.durum),heard=n=>g.js(n=>G.sound.heard.includes(n),n)
 const wait=async(f,limit=60,step=.25)=>{for(let t=0;t<limit;t+=step){if(await g.js(f))return t;await g.run(step)}return null}
 return {...g,S,heard,wait}
}
const shared=async()=>{common??=await start();await common.js(()=>{B.git();B.enabled=false;G.keys.clear();G.torch.toggle(true)});await common.run(.1);return common}
const PARTS={
 async saat(){
  const g=await start(),{js,run,S,wait}=g
  try{
   // Elektrik yokken hiç gelmez.
   await js(()=>{G.at(0,2,0);G.puzzle.state.power=false});await run(20);assert.deepEqual([(await S()).state,(await S()).stage],['yok',0])
   await js(()=>{G.puzzle.state.power=true});await run(1);let d=await S();assert.equal(d.stage,1);assert.ok(d.left>230&&d.left<=240,'1. sayaç '+d.left)
   // Günlük açıkken, kilit ekranında, yankı salonunda ve duraklatmada saat durur.
   const frozen=async(name,on,off)=>{await js(on);await run(.2);const a=(await S()).left;await run(5);assert.equal((await S()).left,a,name+' saati durdurmuyor');await js(off);await run(.3)}
   await frozen('Günlük',()=>G.notes.toggle(true),()=>G.notes.toggle(false))
   await frozen('Kilit',()=>G.puzzle.lock.show(),()=>G.puzzle.lock.close())
   await frozen('Duraklatma',()=>G.pause(),()=>G.start())
   await frozen('İnceleme',()=>{G.held.pick(G.parts.journal,{distance:.5})},()=>G.held.drop());await run(1.5)
   await frozen('Yankı',()=>G.echo.enter({x:0,z:2,yaw:0,pitch:0}),()=>{});
   await g.close()
  }catch(e){await g.close();throw e}
  const h=await start(),{js:j}=h
  try{
   const S=h.S,run=h.run
   // Uyarı: zil ve kısılan lamba, sonra yönlü anahtar sesi. Oyuncu antrede: pompa kapısı.
   await j(()=>{G.at(0,2,0)});await run(.3);await j(()=>{B.left=31});let low=1;for(let i=0;i<24;i++){await run(1);low=Math.min(low,await j(()=>G.power.at('F')))}
   assert.equal((await S()).state,'uyari');assert.ok(await h.heard('bahce-zil'),'zil');assert.ok(low<.4,'Lamba kısılmıyor '+low);assert.ok(!await h.heard('bahce-kilit'))
   await run(1.6);assert.ok(await h.heard('bahce-kilit'));assert.match(await j(()=>G.hint),/Pompa tarafında anahtar sesi/)
   await run(6.2);let d=await S();assert.deepEqual([d.home,d.entry,d.state],[true,'F','giris']);await run(2);assert.equal(await j(()=>G.power.at('F')),1)
   // Pompadaki ya da bitişiğindeki oyuncuya merdivenden gelir; kimsenin gözü önünde belirmez.
   for(const [p,want] of [[[7.4,-15],'A'],[[7.4,-9],'A'],[[2.8,-14.6],'A'],[[7,-22.6],'A'],[[0,-9],'F'],[[6.6,-.4],'F'],[[-9.8,-18.9],'F'],[[-7.4,-23.6],'F']]){
    await j(p=>{B.git();G.at(...p,0);B.cagir()},p);const t=await h.wait(()=>B.home,20,.1);d=await S();assert.equal(d.entry,want,'Giriş '+p)
    assert.ok(t>5.5&&t<7,'Anahtar sesinden 6 sn sonra '+t);assert.equal(await j(()=>B.nav.sight(G.P.x,G.P.z,B.me.x,B.me.z,true)),0,'Göz önünde belirdi '+p)
   }
   // Son anda pompaya geçilirse kapı değişir ve altı saniye daha bekler.
   await j(()=>{B.git();G.at(0,2,0);B.cagir()});await run(4);await j(()=>G.at(7.4,-15,0));await run(3);assert.equal(await j(()=>B.home),false);await run(6);assert.equal((await S()).entry,'A')
   // Makas ikinci sayacı kurar; basınç sıfırlanınca beklemez, kök kesilince altı saniyede gelir ve gitmez.
   await j(()=>{B.git();G.at(-7.4,-16,0);G.puzzle.state.shears=true});await run(.2);d=await S();assert.equal(d.stage,2);assert.ok(d.left>299)
   await j(()=>{G.puzzle.state.pressure=0});await run(.2);assert.equal((await S()).stage,4);await run(4)
   await j(()=>{G.puzzle.state.root=true});const t=await h.wait(()=>B.home,20,.1);assert.ok(t<7,'Kökten sonra '+t);await run(4);assert.ok(await h.heard('bahce-kok-1')||(await S()).near>13)
   await j(()=>{oyun.hide.enter(oyun.hide.spots[0])});await run(125,{dt:1/20});d=await S();assert.ok(d.home,'Son evrede gitmez')
   assert.deepEqual(h.errors,[]);console.log('saat ve giriş tamam')
  }finally{await h.close()}
  // Son evre dışında ziyaret biter, kapıdan çıkar, 150-210 sn sonra döner.
  const k=await start()
  try{
   await k.js(()=>{G.at(-7.4,-23.6,0);oyun.hide.enter(oyun.hide.spots[0]);B.left=.1});await k.run(1);await k.wait(()=>B.home,15);const t=await k.wait(()=>!B.home,190,.5);const d=await k.S()
   assert.ok(t>95&&t<165,'Ziyaret süresi '+t);assert.ok(d.left>145&&d.left<=210,'Dönüş '+d.left);assert.ok(await k.js(()=>G.layout.serviceDoor.leaf.rotation.y>=0));await k.run(2);assert.equal(await k.js(()=>G.layout.serviceDoor.leaf.rotation.y),0,'Servis kapısı açık kaldı')
   assert.deepEqual(k.errors,[]);console.log('ziyaret',t.toFixed(0),'sn, dönüş',d.left,'sn sonra')
  }finally{await k.close()}
 },
 async duyu(){
  const g=await start(),{js,run,S}=g
  try{
   // Kulak: aynı uzaklıkta yalnız zemin ve hız değişir.
   const step=async(p,b,to,run_)=>{
    await js(([p,b])=>{sahne([...p,0],b);G.torch.toggle(false);B.me.want=0},[p,b]);await run(.1)
    return js(async([to,r,b])=>{
     window.__draw=false;window.__dt=1/30;const near=[]
     for(let i=0;i<54;i++){B.koy(...b,'devriye');B.mind.dwell=9;B.mind.beam=9;B.mind.meter=0
      const p=G.P,a=Math.atan2(-(to[0]-p.x),-(to[1]-p.z)),d=Math.hypot(to[0]-p.x,to[1]-p.z);if(d<.2)break
      G.keys.clear();G.look(p.x-Math.sin(a)*5,1.4,p.z-Math.cos(a)*5);G.keys.add('KeyW');if(r)G.keys.add('ShiftLeft')
      const n=B.mind.heard.length;__loop();if(B.mind.heard.length>n)near.push(B.nav.reach(b[0],b[1],G.P.x,G.P.z,30))}
     G.keys.clear();window.__dt=0;return near.length?Math.max(...near):0
    },[to,run_,b])
   }
   // Antrede (tahta) adam camın dibinde, oyuncu uzaklaşıyor: sırtı dönük durur.
   const A=[[0,1.2],[0,-3.6,Math.PI],[0,4]],C=[[-8.6,-8.8],[-4.6,-8.9,1.57],[-10,-8.8]]
   const wood={kos:await step([0,-.6],[0,-3.6,Math.PI],[0,4.2],true),yuru:await step([0,-1.2],[0,-3.6,Math.PI],[0,1.6],false),uzak:await step([0,1.6],[0,-3.6,Math.PI],[0,4],false)}
   const rug={kos:await step([-7.6,-8.9],[-4.6,-8.9,1.57],[-9.6,-8.9],true),yuru:await step([-6.2,-8.9],[-4.6,-8.9,1.57],[-9,-8.9],false)}
   console.log('duyulan en uzak adım',{wood,rug})
   assert.ok(wood.kos>6&&wood.kos<=9,'Tahtada koşu');assert.ok(wood.yuru>2&&wood.yuru<=4,'Tahtada yürüyüş');assert.equal(wood.uzak,0,'Uzaktaki yürüyüş duyulmaz')
   assert.ok(rug.kos>2.5&&rug.kos<=4.5,'Halıda koşu');assert.equal(rug.yuru,0,'Halıda yürüyüş sessizdir')
   // Telefon 12 m'den duyulur, 14 m'den duyulmaz.
   await js(()=>{G.extras.calls.stop()})
   for(const [b,want] of [[[7.4,-8.9,1.57],true],[[-8.8,-16,3.1],false]]){
    await js(b=>{sahne([1.95,-11.2,0],b);G.torch.toggle(false);B.mind.dwell=60;B.mind.beam=60;G.extras.calls.stop();G.extras.calls.answer('ev')},b);await run(2.2)
    const d=await S(),far=await js(()=>B.nav.reach(B.me.x,B.me.z,2.888,-11.47,40));assert.equal(d.kind==='telefon',want,'Telefon '+far.toFixed(1));await js(()=>G.extras.calls.stop())}
   // Göz: hile yok, duvar ve kapalı kapı keser.
   const sees=async(p,b,o={})=>{
    // Karanlıkta kıpırdamadan durmuş oyuncu: adam ancak sonra gelir.
    if(o.dark){await js(([p,z])=>{sahne(p,[7.4,-16.3,0],'dur');G.torch.toggle(false);G.power.fade(z,0,.01)},[p,o.dark]);await run(1.2);await js(b=>B.koy(...b,'dur'),b);await run(o.sec??2.4);const d=await S();await js(z=>G.power.fade(z,1,.01),o.dark);await run(.1);return d.state!=='dur'||d.meter>.05}
    await js(([p,b,o])=>{sahne(p,b,'dur');G.torch.toggle(!!o.torch);},[p,b,o]);await run(o.sec??2.4);const d=await S();return d.state==='kovalama'||d.meter>.05||d.state==='vurus'||d.state==='toparlanma'}
   assert.ok(await sees([7.4,-7,0],[5,-11,-.0]),'Açıkta görür');assert.ok(!await sees([7.4,-10,0],[5,-6.4,0]),'Arkasını görmez')
   assert.ok(!await sees([7.4,-9,0],[2,-9.6,-1.57]),'Arkası dönük');assert.ok(!await sees([7.4,-6.6,0],[2.4,-11.4,.8]),'Duvarın ardı')
   await js(()=>{G.doors['F-C'].set(false)});assert.ok(!await sees([7.4,-11,0],[7.4,-14.5,0]),'Kapalı kapı keser')
   await js(()=>{G.doors['F-C'].set(true)});assert.ok(await sees([7.4,-10.6,0],[7.4,-14.5,0]),'Açık kapıdan görür');await js(()=>G.doors['F-C'].set(false))
   assert.ok(!await sees([-9.2,-24.6,0],[-9.2,-26.35,0].map((v,i)=>i===1?-22.9:v)&&[-9.2,-20.6,Math.PI]),'Kolonun ardı')
   // Fener görünme uzaklığını 9'dan 13 metreye çıkarır; karanlıkta kıpırdamayan 3,5 metreden seçilir.
   await js(()=>{if(!G.glassDoor.open)G.glassDoor.toggle()});await run(2)
   assert.ok(!await sees([0,3.6,0],[0,-7.6,0]),'11 m, fenersiz');assert.ok(await sees([0,3.6,0],[0,-7.6,0],{torch:true}),'11 m, fenerli')
   assert.ok(!await sees([-7.4,-21,0],[-7.4,-26.2,0],{dark:'B4'}),'Karanlıkta 5 m');assert.ok(await sees([-7.4,-22.6,0],[-7.4,-25.6,0],{dark:'B4',sec:4}),'Karanlıkta 3 m')
   // Fark etmek anlık değildir: yakında çabuk, uzakta geç.
   const time=async(p,b)=>{await js(([p,b])=>{sahne(p,b,'dur');G.torch.toggle(false)},[p,b]);for(let t=0;t<6;t+=.1){await run(.1);if((await S()).state!=='dur')return t}return 9}
   const near=await time([7.4,-9.4,0],[7.4,-11.6,0]),far=await time([4.4,-5.8,0],[9.6,-11.6,-.73]);console.log('fark etme',near.toFixed(1),far.toFixed(1),'sn');assert.ok(near<.9&&far>near+.5&&far<4)
   // Işığın vurduğu yere bakmaya gider, oyuncunun yerini bilmez.
   await js(()=>{sahne([1.6,-6,-Math.PI/2+.0],[2.6,-8.86,3.0]);G.at(-2.6,-6.2,-2.0);G.torch.toggle(true);B.koy(7.2,-7.2,-2.05,'devriye');B.mind.beam=0;B.mind.dwell=9;B.mind.calm=0;G.at(2.4,-8.9,-1.2)});await run(1)
   const light=await S();assert.ok(['isik','goz'].includes(light.kind)||light.state==='kovalama','Işık merakı '+light.kind)
   // Kapı arkasındaki oyuncuya hiçbir durumda doğrudan yürümez: 40 sn görülmeyen, sessiz oyuncu bulunmaz.
   await js(()=>{sahne([-10.2,-20.7,0],[7.4,-9,0]);G.torch.toggle(false)});let caught=0;for(let i=0;i<40;i++){await run(1);if((await S()).state==='kovalama')caught++}
   assert.equal(caught,0,'Görmeden kovaladı');assert.deepEqual(g.errors,[]);console.log('görüş ve kulak tamam')
  }finally{await g.close()}
 },
 async yol(){
  const g=await start(),{js,run}=g
  try{
   // Bütün odalar arasında yürür. Hiçbir karede duvara, eşyaya, kolona ya da kanada girmez.
   await js(()=>{G.at(-10.2,-20.7,0);G.torch.toggle(false);B.enabled=false})
   const tour=async(speed,shut)=>js(async([speed,shut])=>{
    const ids=Object.keys(B.nav.posts),pairs=[];for(const a of ids)for(const b of ids)if(a<b)pairs.push(Math.random()<.5?[a,b]:[b,a])
    const out={legs:0,frames:0,late:[],inside:[],slide:0,blade:0};window.__draw=false;window.__dt=1/30
    const L=G.layout,hits=(x,z)=>{for(const [i,[a,b,c,d]] of L.obstacles.entries())if(x>a-.2&&x<b+.2&&z>c-.2&&z<d+.2)return 'eşya '+i;for(const [a,b] of L.pillars)if(Math.abs(x-a)<.5&&Math.abs(z-b)<.5)return 'kolon'
     for(const [k,[a,b,c,d]] of G.blockers)if(x>a-.18&&x<b+.18&&z>c-.18&&z<d+.18)return 'kapı '+k;return null}
    for(const [a,b] of pairs){
     // Testin kapattığı kapının sesi, yeri yeniden verilmeden önce söner.
     if(shut)for(const d of Object.values(G.doors))d.set(false);__loop()
     const p=B.nav.posts[a][0],q=B.nav.posts[b][0];B.koy(...p,0,'dur');B.mind.grace=1e9;B.me.fast=speed>2.5;const path=B.go(...q,speed);out.legs++
     const need=path.len/speed*1.35+2.6*path.doors+4;let t=0
     while(B.me.path&&B.me.i<B.me.path.length&&t<need){B.mind.grace=1e9;__loop();t+=1/30;out.frames++;const h=hits(B.me.x,B.me.z);if(h&&out.inside.length<6)out.inside.push([a+b,h,+B.me.x.toFixed(2),+B.me.z.toFixed(2)])}
     if(Math.hypot(B.me.x-q[0],B.me.z-q[1])>.4)out.late.push([a+'-'+b,+t.toFixed(1),+B.me.x.toFixed(2),+B.me.z.toFixed(2),B.me.door?.f.id])
     if(out.legs%8===0)await new Promise(r=>setTimeout(r))
    }
    window.__dt=0;return out
   },[speed,shut])
   for(const [s,shut] of [[1.2,true],[2.9,true],[2.9,false]]){const o=await tour(s,shut);console.log('tur',s,'m/sn',o.legs,'yol',o.frames,'kare');assert.deepEqual([o.late,o.inside],[[],[]])}
   // Kovalarken kapalı kapı: durur, zorlar, omuz atar, açar. Devriyede yalnız açar.
   const doors={'A-D':[[2.4,1.5],[5.6,1.6]],'F-C':[[7.4,-10.4],[7.4,-14.6]],'F-E':[[5.8,-16.26],[2.4,-16.2]],'A-B1':[[0,-7.4],[0,-3]]},gaps={}
   await js(()=>{G.at(-10.2,-20.7,0)})
   for(const fast of [true,false])for(const [id,[p,q]] of Object.entries(doors))for(const [a,b,way] of [[p,q,'→'],[q,p,'←']]){
    gaps[(fast?'kovalama ':'devriye ')+id+way]=await js(async([id,a,b,fast])=>{
     const door=id==='A-B1'?G.glassDoor:null,at=id==='A-B1'?-5.16:({'A-D':3.98,'F-C':-12.56,'F-E':3.7})[id],x=id==='A-D'||id==='F-E'
     window.__draw=false;window.__dt=1/60;B.git();if(door){if(door.open)door.toggle();for(let i=0;i<140;i++)__loop()}else G.doors[id].set(false);__loop()
     B.koy(...a,Math.atan2(b[0]-a[0],b[1]-a[1]),'dur');B.me.fast=fast;B.go(...b,fast?2.7:1.2);const u=()=>(x?B.me.x:B.me.z)-at,side=Math.sign(u())
     let t=0,reach=null,lunge=0;while(t<12&&Math.sign(u())===side){B.mind.grace=1e9;__loop();t+=1/60;if(B.me.door&&reach===null)reach=t;lunge=Math.max(lunge,B.me.lunge)}
     window.__dt=0;return [+(t-reach).toFixed(2),+lunge.toFixed(1)]
    },[id,a,b,fast])
   }
   console.log('kapıya varış → geçiş (sn), omuz',gaps)
   for(const [k,[v,l]] of Object.entries(gaps))assert.ok(/kov/.test(k)?v>=2.5&&v<=3.35&&l>.8:v>1.2&&v<(/A-B1/.test(k)?3:2.45)&&!l,'Kapı gecikmesi '+k+' '+v)
   // Ayakları kaymaz: basan tabanın dünyadaki yeri, düz yürüyüşte oynamaz.
   const slip=await js(async()=>{
    const out={};window.__draw=false;window.__dt=1/60
    for(const v of [1.2,1.7,2.9]){
     B.koy(-7.4,-26,0,'dur');B.mind.grace=1e9;B.go(-7.4,-20.8,v);const b=B.body(),last=[null,null];let worst=0,n=0
     while(B.me.path&&B.me.i<B.me.path.length&&n<400){B.mind.grace=1e9;__loop();n++
      if(n<40)continue
      b.feet.forEach((f,i)=>{const z=B.me.z+(f.position.z-74*Math.sin(f.pitch)-f.pivot*(1-Math.cos(f.pitch)))*.00185;if(f.grounded&&last[i]!==null&&B.me.z< -21.6)worst=Math.max(worst,Math.abs(z-last[i]));last[i]=f.grounded?z:null})}
     out[v]=+worst.toFixed(4)}
    window.__dt=0;return out
   });console.log('kare başına taban kayması (m)',slip);assert.ok(Object.values(slip).every(v=>v<.004),'Ayak kayıyor')
   // Perde kesilince kestirmeyi o da kullanır.
   const cut=await js(()=>{const a=B.nav.path(0,-9,0,-14.4).len;G.walk.open.add('curtain');const b=B.nav.path(0,-9,0,-14.4).len;G.walk.open.delete('curtain');return [a,b]});assert.ok(cut[0]>14&&cut[1]<6.5,'Kestirme '+cut)
   // Kancası kapı kasasına girmez: geçitte ucu ortadan en çok 57 cm açılır.
   const reach=await js(async()=>{const out={};window.__draw=false;window.__dt=1/30;const v=new G.T.Vector3()
    for(const [id,a,b,axis,c] of [['B1-C',[2.2,-8.86],[5.4,-8.86],'z',-8.86],['B2-B3',[-7.4,-10.8],[-7.4,-14.4],'x',-7.4],['D-C',[8.7,-3.6],[8.7,-6.8],'x',8.7]]){
     let far=0;B.koy(...a,Math.atan2(b[0]-a[0],b[1]-a[1]),'dur');B.go(...b,1.2);while(B.me.i<(B.me.path?.length??0)){B.mind.grace=1e9;__loop();G.scene.updateMatrixWorld();B.body().bladeTip(v);const w=axis==='z'?B.me.x-(id==='B1-C'?3.7:0):B.me.z-(id==='B2-B3'?-12.56:-5.16);if(Math.abs(w)<.35)far=Math.max(far,Math.abs(v[axis]-c))}
     out[id]=+far.toFixed(2)}window.__dt=0;return out});console.log('kancanın geçitteki açıklığı',reach);assert.ok(Object.values(reach).every(v=>v<.58))
   assert.deepEqual(g.errors,[]);console.log('yol ve kapılar tamam')
  }finally{await g.close()}
 },
 // Oyuncunun girebildiği hiçbir köşe dokunulmaz değildir; ilk kovalama donmaz.
 async kose(){
  const g=await start({width:320,height:200}),{js,run}=g
  try{
   await js(()=>{B.enabled=false;if(!G.glassDoor.open)G.glassDoor.toggle();for(const d of Object.values(G.doors))d.set(true)});await run(2)
   await js(()=>{sahne([1,-9,0],[1,-11.5,0],'kovalama');B.mind.last=[1,-9]});await run(3);assert.ok(await js(()=>B.caught||B.hurt===1),'İlk kovalamada dondu');for(let i=0;i<70&&await js(()=>B.hurt)!==1;i++)await run(.4);assert.equal(await js(()=>B.hurt),1,'Yakaladı ama yaralamadı');await js(()=>{oyun.captive.birak();B.git()});await run(.2)
   const r=await js(async()=>{
    const {roomAt}=await import('/gardener-nav.js'),N=B.nav,ok=new Set(['14,-80']),todo=[[14,-80]]
    while(todo.length){const [i,j]=todo.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,v=j+b,k=u+','+v;if(!ok.has(k)&&G.clear(u/10,v/10)&&G.clear(i/10+a/20,j/10+b/20)){ok.add(k);todo.push([u,v])}}}
    const bad=[];let n=0,worst=0;for(const k of ok){const [i,j]=k.split(',').map(Number),x=i/10,z=j/10,r=roomAt(x,z);if(!r||x<-2.15&&z>-4.6||!N.fits(x,z))continue
     n++;const p=N.path(1.4,-8,x,z,{reach:2.4}),e=p?.pts.at(-1),d=e?Math.hypot(e[0]-x,e[1]-z):9;worst=Math.max(worst,d);if(d>1.1)bad.push([r,x,z,+d.toFixed(2)])}
    return {n,worst,bad}
   });assert.deepEqual(r.bad.slice(0,8),[],'Ulaşamadığı köşe');assert.ok(r.n>400,'Köşeler taranmadı '+r.n);console.log('köşeler tamam',r.n,'nokta, en uzak',r.worst.toFixed(2),'m')
   for(const p of [[-10.2,-26.4],[-5.1,-26.4],[-4.8,-14.4],[4.5,-4.5]]){
    // Onu gören biri olarak en yakın bağlı yere konur: köşeye girip vurmalı.
    await js(p=>{const q=B.nav.near(p[0]+(p[0]<-8?1.6:p[0]>0?1:-1.6),p[1]+1.6,2);B.git();sahne([...p,0],[...q,0],'kovalama');B.mind.last=[...p];B.mind.lost=0;B.mind.plan=0;B.mind.meter=1},p)
    const t=await g.wait(()=>B.hurt>0,24,.25);assert.ok(t!==null,'Köşede dokunulmaz: '+p+' '+JSON.stringify(await g.S()))
   }
   assert.deepEqual(g.errors,[]);console.log('köşeler tamam')
  }finally{await g.close()}
 },
 async hiz(){
  const g=await shared(),{js,run,S}=g
  // Nefes: 7 sn koşar, tükenince 1,5 dolana dek yürür. Yürürken 0,6, dururken 1,2 dolar.
  const dash=(run_,sec)=>js(async([run_,sec])=>{
   window.__draw=false;window.__dt=1/60;const out=[];G.at(-9.3,-20.6,-Math.PI/2);G.keys.add('KeyW');if(run_)G.keys.add('ShiftLeft')
   for(let i=0;i<sec*60;i++){const x=G.pos.x;__loop();out.push((G.pos.x-x)*60);if(G.pos.x>-6.6)G.at(-9.3,G.pos.z,-Math.PI/2)}
   G.keys.clear();window.__dt=0;return out
  },[run_,sec])
  await run(8);const v=await dash(true,12),top=i=>Math.max(...v.slice(i,i+24)),first=v.findIndex((q,i)=>top(i)<2.4)/60,again=v.findIndex((q,i)=>i>first*60&&q>3)/60
  console.log('koşu',Math.max(...v).toFixed(2),'m/sn, nefes',first.toFixed(1),'sn, yeniden',(again-first).toFixed(1),'sn sonra');assert.ok(first>6.8&&first<7.4,'Nefes '+first);assert.ok(again-first>2.2&&again-first<3,'Toparlanma '+(again-first))
  // Kovalama hızı: gerçek yer değiştirme. Arayı koşan açar, yürüyen kapatır.
  const pace=visits=>js(visits=>{window.__draw=false;window.__dt=1/60;B.git();sahne([-7.4,-26.3,0],[-7.4,-20.8,Math.PI],'devriye');B.visits=visits;B.mind.meter=1;let top=0;for(let i=0;i<70;i++){const x=B.me.x,z=B.me.z;__loop();top=Math.max(top,Math.hypot(B.me.x-x,B.me.z-z)*60)}window.__dt=0;return +top.toFixed(2)},visits)
  const slow=await pace(1),late=await pace(9);console.log('kovalama',slow,'m/sn, dokuzuncu ziyarette',late);assert.ok(slow>2.6&&slow<2.76&&late<=2.92)
  // Açık alanda kovalanan oyuncu dört saniyeden kısa sürede arayı dört metre açar.
  await js(()=>{B.git();G.keys.clear()});await run(8);const lead=await js(async()=>{
   window.__draw=false;window.__dt=1/30;const way=[[-7.4,-23.6],[-3.7,-23.66],[0,-21.4],[3.7,-23.66],[7.4,-22]];sahne([-5.6,-23.7,0],[-8,-23.7,Math.PI/2],'devriye');B.mind.meter=1;B.mind.grace=0;__loop();B.mind.grace=9
   const path=[[-5.6,-23.7],[-3.7,-23.66],[3.7,-23.66],[8.6,-23.6],[9.6,-22.4],[9.6,-21]];let k=1;const d0=B.nav.reach(B.me.x,B.me.z,G.pos.x,G.pos.z,60)
   for(let i=0;i<108;i++){const [a,b]=path[Math.min(k,path.length-1)],p=G.pos;if(Math.hypot(a-p.x,b-p.z)<.25)k++;G.look(a,1.4,b);G.keys.add('KeyW');G.keys.add('ShiftLeft');__loop()}
   G.keys.clear();window.__dt=0;return [d0,B.nav.reach(B.me.x,B.me.z,G.pos.x,G.pos.z,60),B.state]});console.log('3,6 saniyede ara',lead);assert.ok(lead[1]-lead[0]>3.8)
  assert.deepEqual(g.errors,[]);console.log('hız ve nefes tamam')
 },
 async saklan(){
  const g=await shared(),{js,run,key,S}=g
  // Her yer: E ile girilir, fener söner, yürünmez, bakış dardır; E ile çıkılır, fener geri gelir.
  const aims={A:[2.1,-1,3,.35,-1],D:[6.6,.1,6.6,.3,1.75],B1:[1.9,-11.05,3,.4,-11.1],F:[10.4,-16,10.6,.7,-14.8],E:[-3,-15.8,-3.3,.7,-14.2]}
  const spots=await js(()=>oyun.hide.spots.map(s=>({id:s.id,room:s.room,out:s.out,stand:s.stand,box:s.box,door:s.door,yaw:s.yaw,wide:s.wide,y:s.at[1],low:B.nav.fits(...s.stand)&&G.clear(...s.out)})))
  assert.deepEqual(['A','B1','B2','B3','B4','B5','B6','C','D','E','F'].filter(r=>!spots.some(s=>s.room===r)),[],'Saklanacak yeri olmayan oda')
  for(const [i,s] of spots.entries()){
   assert.ok(s.low,s.id+' çıkışı ya da duruşu yürünmez');const b=s.box,a=aims[s.id]??[...s.stand,(b[0]+b[1])/2,s.door===undefined?(b[2]+b[3])/2:1.2,(b[4]+b[5])/2]
   await js(a=>{G.at(a[0],a[1]);G.look(...a.slice(2))},a);await run(.1)
   // Aşağı bakan öne eğilir: göz kayarken bakış yeniden hedefe çevrilir.
   for(let i=0;i<3;i++){await run(.3);await js(a=>G.look(...a.slice(2)),a)}await run(.1)
   assert.match(await js(()=>G.act.current?.label()??''),/saklan/i,s.id);await key('KeyE');await run(1.3)
   assert.equal(await js(()=>oyun.hide.spot?.id),s.id);assert.ok(await js(y=>oyun.hide.settled&&!G.torch.on&&Math.abs(G.cam.position.y-y)<.05,s.y),s.id+' yerine oturmadı');await run(.05,{draw:true});await g.shot('sakli-'+s.id)
   await js(()=>{G.keys.add('KeyW')});const p=await js(()=>G.pos);await run(.6);await js(()=>{G.keys.clear();G.at(G.pos.x,G.pos.z,G.pos.yaw+2,1)});await run(.1)
   const q=await js(()=>G.pos);assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.01,'Saklanırken yürüdü');assert.ok(Math.abs(Math.atan2(Math.sin(q.yaw-s.yaw),Math.cos(q.yaw-s.yaw)))<=s.wide+.01&&q.pitch<.45,'Bakış serbest kaldı')
   await key('KeyF');await run(.1);assert.equal(await js(()=>G.torch.on),false);assert.match(await js(()=>document.querySelector('#act').textContent),/Çık/);await key('KeyE');await run(1.6)
   assert.ok(await js(()=>!oyun.hide.active&&G.torch.on&&G.clear(G.pos.x,G.pos.z)),s.id+' çıkışı');assert.ok((await js(()=>G.cam.position.y))>1.3)
   if(s.door!==undefined)assert.ok(await js(()=>G.layout.lockers.doors.every(d=>d.motion.t===0)),'Kapak açık kaldı')
  }
  console.log('giriş ve çıkış:',spots.map(s=>s.id).join(' '))
  // Görmediyse çekmez: tekil yerlerin hepsinde, dibinde arama yaparken; üçer kez, arama bitene dek.
  const singles=spots.filter(s=>s.door===undefined).map(s=>s.id),r=await js(async singles=>{
   window.__draw=false;window.__dt=1/30;const out={}
   for(const id of singles){let near=9,bad=0,checked=0
    for(let k=0;k<3;k++){
     const s=oyun.hide.spots.find(s=>s.id===id);B.git();sahne([...s.out,0],[-7.4,-9,0],'dur');G.torch.toggle(false);oyun.hide.enter(s);for(let i=0;i<40;i++)__loop()
     const from=B.nav.near(s.stand[0]+(k-1)*.8,s.stand[1]+.6,2);B.koy(...from,0,'kovalama');B.visits=5;B.mind.last=[...s.stand];B.mind.lost=2;B.mind.guess=true
     for(let i=0;i<30*17;i++){__loop();near=Math.min(near,B.durum.near);if(B.state==='toparlanma'||B.hurt)bad++;if(B.mind.check===s)checked++}
     await new Promise(r=>setTimeout(r));if(!oyun.hide.active)bad++}
    out[id]=[+near.toFixed(2),bad,checked]}
   window.__dt=0;return out},singles);console.log('görmediyse: en yakın, çekme, eğilme',r)
  for(const [id,[near,bad,checked]] of Object.entries(r)){assert.deepEqual([bad,checked],[0,0],id+': görmeden buldu');assert.ok(near<2.6,id+': yakınından geçmedi '+near)}
  // Az önce görmüş olmak yetmez: arkasını döndükten hemen sonra girilen yeri bilmez.
  await js(()=>{B.git();sahne([6.5,1.2,Math.PI],[7.4,-3.4,Math.PI],'kovalama');B.mind.last=[6.5,1];B.mind.lost=.2;B.mind.sees=false;B.mind.meter=1;oyun.hide.enter(oyun.hide.spots.find(s=>s.id==='D'))});await run(.2);assert.equal(await js(()=>B.mind.spot),null,'Görmeden bildi')
  // Girerken gerçekten gördüyse eğilir, kancayla çeker: tek darbe, dışarıda ve yürünür yerde.
  await js(()=>{B.git();sahne([6.5,1.0,Math.PI],[7.4,-3.4,0],'kovalama');B.mind.last=[6.5,1];B.mind.meter=1});await run(.15);assert.ok(await js(()=>B.mind.sees));await js(()=>oyun.hide.enter(oyun.hide.spots.find(s=>s.id==='D')));let bend=0,t=0
  for(;t<36&&!(await S()).hurt;t+=.25){await run(.25);bend=Math.max(bend,await js(()=>B.me.bend))}
  assert.ok(bend>.8,'Eğilmedi');assert.ok(await g.heard('bahce-sakli-1'));await run(.6);assert.ok(await js(()=>!oyun.hide.active&&G.clear(G.pos.x,G.pos.z)));assert.equal((await S()).state,'toparlanma');console.log('görerek yakaladı',t.toFixed(1),'sn')
  await js(()=>{oyun.wound.reset();B.git()})
  // İlk uyarı bir kez söylenir; saklanacak yerler günlüğe yazılmaz.
  await js(()=>{G.at(0,2,0);B.enabled=true;B.left=31});await run(2);assert.match(await js(()=>G.hint),/Biri geliyor/);assert.doesNotMatch(await js(()=>G.hint),/Günlük/);await js(()=>{B.enabled=false;G.notes.toggle(true)});await run(.1)
  assert.doesNotMatch(await js(()=>document.querySelector('#notes').textContent),/saklan/i);await js(()=>G.notes.toggle(false))
  assert.deepEqual(g.errors,[]);console.log('saklanma tamam')
 },
 // Atölyedeki beş dolap: iki tanesini rastgele açar.
 async dolap(){
  const g=await shared(),{js,run,key,S}=g
  const lost=(n,spot)=>js(async([n,spot])=>{
   window.__draw=false;window.__dt=1/30;const out=[]
   for(let k=0;k<n;k++){
    B.git();G.torch.toggle(false);const s=oyun.hide.spots.find(s=>s.id==='C'+(spot??1+k%5));sahne([...s.out,0],[-7.4,-9,0],'dur');oyun.hide.enter(s);for(let i=0;i<45;i++)__loop()
    // B1'den gelirken eşikte gözden kaybetti.
    B.koy(1.6,-8.86,Math.PI/2,'kovalama');B.mind.last=[4.6,-8.7];B.mind.lost=1;B.mind.guess=true;B.mind.way=[2,0]
    const opened=new Set();let hit=null,seq=null,t=0;for(;t<30&&hit===null;t+=1/30){__loop();if(B.mind.row&&!seq)seq=B.mind.row.map(s=>s.id);G.layout.lockers.doors.forEach((d,i)=>{if(d.open)opened.add('C'+(i+1))});if(B.hurt)hit=t;else if(opened.size&&B.state==='devriye')break}
    out.push({in:s.id,seq,opened:[...opened],hit:hit!==null,t:+t.toFixed(1),shut:G.layout.lockers.doors.every(d=>!d.open)});oyun.wound.reset();if(oyun.hide.active)oyun.hide.leave({silent:true});await new Promise(r=>setTimeout(r))
   }window.__dt=0;return out},[n,spot])
  const l=await lost(30);console.log('dolap',l.map(r=>r.in+(r.hit?'✗':'·')+r.opened.join('')).join(' '))
  assert.ok(l.every(r=>r.seq?.length===2&&r.seq[0]!==r.seq[1]),'İki dolap seçmedi');assert.ok(l.every(r=>r.hit===r.seq.includes(r.in)),'Denk gelen ile çekilen uyuşmuyor')
  assert.ok(l.filter(r=>!r.hit).every(r=>r.opened.length===2&&r.shut),'Kapakları açık bıraktı');assert.equal(new Set(l.flatMap(r=>r.seq)).size,5,'Rastgele değil');const rate=l.filter(r=>r.hit).length/l.length;console.log('yakalanma %',Math.round(rate*100));assert.ok(rate>.15&&rate<.68)
  // Başka dolaba bakarken çıkıp koşan kurtulur; kapak sesini duyar.
  await js(()=>{B.git();sahne([4.9,-5.7,0],[-7.4,-9,0],'dur');oyun.hide.enter(oyun.hide.spots.find(s=>s.id==='C1'))});await run(1.5)
  await js(()=>{const f=id=>oyun.hide.spots.find(s=>s.id===id);B.koy(5.6,-8,0,'arama');B.mind.points=[];B.mind.row=[f('C5'),f('C1')]});await g.wait(()=>B.mind.peek,12,.05);await run(.1,{draw:true});await g.shot('dolaba-bakis');await key('KeyE')
  const out=await js(async()=>{window.__draw=false;window.__dt=1/30;let k=1,path=null,heard=false,near=9;for(let i=0;i<30*7;i++){if(!oyun.hide.active){path??=B.nav.path(G.pos.x,G.pos.z,8.7,-2.5).pts;const [a,b]=path[Math.min(k,path.length-1)];if(Math.hypot(a-G.pos.x,b-G.pos.z)<.25)k++;G.look(a,1.4,b);G.keys.add('KeyW');G.keys.add('ShiftLeft')}__loop();heard||=B.mind.kind==='dolap'||B.state==='kovalama';near=Math.min(near,B.durum.near)}G.keys.clear();window.__dt=0;return {heard,hurt:B.hurt,near:+near.toFixed(2),room:G.pos.room,far:+B.durum.near.toFixed(1)}});console.log('bakarken kaçış',out);assert.ok(out.heard,'Kapağı duymadı');assert.equal(out.hurt,0,'Kaçarken yakalandı');assert.equal(out.room,'D')
  // Girerken açıkça gördüyse doğru dolabı açar.
  for(const id of ['C2','C5']){await js(id=>{B.git();const s=oyun.hide.spots.find(s=>s.id===id);sahne([...s.out,1.57],[8.6,-7.6,-1.4],'kovalama');B.mind.last=[...s.out];B.mind.meter=1},id);await run(.2);await js(id=>oyun.hide.enter(oyun.hide.spots.find(s=>s.id===id)),id);const t=await g.wait(()=>B.hurt>0,36,.1);assert.ok(t!==null,id+': gördüğü dolabı açmadı');assert.ok(await js(()=>oyun.hide.spot===null||!oyun.hide.settled));await run(.5);await js(()=>oyun.wound.reset())}
  await js(()=>B.git());await run(1);assert.deepEqual(g.errors,[]);console.log('dolap sırası tamam')
 },
 async savunma(){
  const g=await shared(),{js,run,key,S}=g,click=(b=0)=>js(b=>window.dispatchEvent(new MouseEvent('mousedown',{button:b})),b)
  const put=(p,look,b,s='dur')=>js(([p,look,b,s])=>{B.git();sahne([...p,0],b,s);G.look(...look)},[p,look,b,s])
  // Aşağı bakan öne eğilir, göz gövdenin önüne geçer: nişan gövdeden değil gözden alınır.
  const gaze=async p=>{for(let i=0;i<5;i++){await run(.3);await js(([x,y,z])=>G.look(x,y,z),p)}await run(.1)}
  // Yerden E ile alınır, elde görünür.
  for(const [r,x,z] of [['A',2.3,1.9],['D',9.2,-3.8],['C',9.6,-10],['B4',-8.2,-22.6],['F',8,-14],['B6',8.3,-24.1]]){
   const p=await js(r=>G.layout.arms.bottles.find(b=>b.room===r).group.position.toArray(),r);await js(([x,z,p])=>{G.at(x,z);G.look(p[0],p[1]+.14,p[2])},[x,z,p]);await run(.1);await js(p=>G.look(p[0],p[1]+.14,p[2]),p);await run(.1);assert.equal(await js(()=>G.act.current?.label()),'Şişeyi al',r)}
  await key('KeyE');await run(1);assert.deepEqual(await js(()=>[oyun.arms.held,oyun.arms.raised]),['sise',1]);assert.match(await js(()=>document.querySelector('#envanter').textContent),/Sol tık.*Fırlat/)
  // Meşgul eller atmaz: günlük, saklanma, kilit ekranı, düşüş.
  for(const [name,on,off] of [['günlük',()=>G.notes.toggle(true),()=>G.notes.toggle(false)],['kilit',()=>G.puzzle.lock.show(),()=>G.puzzle.lock.close()],['saklanma',()=>oyun.hide.enter(oyun.hide.spots[0]),()=>oyun.hide.leave({silent:true})],['duraklatma',()=>G.pause(),()=>G.start()]]){await js(on);await run(.1);await click();await run(.1);assert.equal(await js(()=>oyun.arms.held),'sise',name+' sırasında fırladı');await js(off);await run(.8)}
  // İsabet: sendeler, göremez, duyamaz; sonra altı saniye ağır yürür.
  await put([7.4,-7],[7.4,1.3,-10.6],[7.4,-10.6,0],'kovalama');await js(()=>{B.mind.last=[7.4,-7];B.mind.grace=9;oyun.arms.give('sise')});await run(.1);await click();const hit=await g.wait(()=>B.state==='sersem',2,.05);assert.ok(hit!==null,'Şişe değmedi');await run(.7,{draw:true});await g.shot('sise-isabet')
  const blind=await js(()=>{const n=B.mind.heard.length;B.noise(G.pos.x,G.pos.z,9,'kosu');return [B.mind.heard.length-n,B.mind.sees,B.state]});assert.deepEqual(blind,[0,false,'sersem'])
  let t=.7;while((await S()).state==='sersem'&&t<9){await run(.1);t+=.1}assert.ok(t>2.2&&t<2.9,'Sendeleme '+t);const slow=await js(async()=>{window.__draw=false;window.__dt=1/60;G.at(9.3,2.4,0);let top=0;B.go(7.4,-6,2.7);for(let i=0;i<50;i++){const z=B.me.z;__loop();top=Math.max(top,Math.abs(B.me.z-z)*60)}window.__dt=0;return [top,B.me.slow]});console.log('isabet',hit.toFixed(2),'sn, sendeleme',t.toFixed(1),'sn, sonra',slow[0].toFixed(2),'m/sn');assert.ok(slow[0]<1.8&&slow[1]>4)
  // Vuruş hazırlığında şişe yerse vuruş iptal olur.
  await put([7.4,-8],[7.4,1.3,-10],[7.4,-9.9,0],'dur');await js(()=>{oyun.arms.give('sise');B.mind.sees=true;B.strike()});await run(.15);await click();await run(1.6);assert.equal((await S()).hurt,0,'Sersemken vurdu')
  // Iska: kırıldığı yere bakmaya gider; kovalarken aldırmaz.
  await put([1.6,-6.2],[-2.6,.4,-11.2],[2.4,-11.6,2.6],'devriye');await js(()=>{B.mind.dwell=20;G.torch.toggle(false);oyun.arms.give('sise')});await run(.1);await click();await run(1.6);let d=await S();assert.equal(d.kind,'cam');const far=await js(()=>B.mind.at);await js(()=>G.at(-10.2,-20.7,0));await g.wait(()=>B.mind.dwell>.5,14,.2);d=await S();console.log('yem',far.map(v=>v.toFixed(1)),'vardığı',d.x.toFixed(1),d.z.toFixed(1));assert.ok(Math.hypot(d.x-far[0],d.z-far[1])<1)
  assert.ok(await js(()=>G.layout.arms.bottles.filter(b=>b.state==='kirik').length>=3&&G.layout.arms.shards.visible));await run(.1,{draw:true})
  // Duvarın içinden geçmez: kapalı kapıya atılan önünde kırılır.
  await js(()=>{B.git();G.doors['F-C'].set(false);G.at(7.4,-10.8,0);G.look(7.4,1.4,-13);oyun.arms.give('sise')});await run(.1);await click();await run(1);assert.ok(await js(()=>!oyun.arms.flying&&G.sound.heard.includes('sise-kir')))
  // İri parçalara ayrılır: boyun, taban ve gövde camları bulundukları yüzeye iner, durur; dördüncü şişede ilki solar.
  await run(3.5);const wrecks=await js(()=>G.layout.arms.wrecks.filter(w=>w.live).map(w=>({rest:w.rest,n:w.pieces.length,low:Math.min(...w.pieces.map(p=>p.pos.y)),wide:Math.max(...w.pieces.map(p=>Math.hypot(p.pos.x-w.pieces[0].pos.x,p.pos.z-w.pieces[0].pos.z))),behind:w.pieces.some(p=>!isFinite(p.pos.x+p.q.w))})))
  console.log('kırıklar',wrecks.map(w=>[w.n,w.low.toFixed(3),w.wide.toFixed(2)].join('/')).join(' '));assert.equal(wrecks.length,3,'Yerde üçten fazla ya da az kırık şişe var');for(const w of wrecks)assert.ok(w.rest&&w.n>=7&&w.n<=10&&w.low>-.01&&w.wide<3.5&&!w.behind,JSON.stringify(w))
  // Kapı kenarında dönerken şişe bir karede sıçramaz (duvara yaklaşma payı yumuşar).
  const jump=await js(()=>{oyun.arms.give('sise');G.at(7.4,-11.9,0,-.05);const o=G.layout.arms.held.sise,v=new G.T.Vector3();let was=null,most=0;window.__draw=false;for(let i=0;i<30;i++){window.__dt=1/30;__loop()}window.__dt=1/60;for(let i=0;i<300;i++){window.dispatchEvent(new MouseEvent('mousemove',{movementX:-10,movementY:0}));__loop();v.set(0,.037,-.17).applyMatrix4(o.matrixWorld).project(G.cam);const now=[v.x*640,v.y*400];if(was&&i>30)most=Math.max(most,Math.hypot(now[0]-was[0],now[1]-was[1]));was=now}window.__dt=0;return most});console.log('kapı kenarında şişe en çok',jump.toFixed(1),'px/kare');assert.ok(jump<20,'Şişe sıçradı '+jump)
  // Çekmece basınçla kilitli, sıfırlanınca açılır. Tabanca E ile alınır, üç fişeği var.
  const see=[2.75,-14.95,3.27,.75,-14.95],aim=async()=>{await js(a=>{G.at(a[0],a[1]);G.look(...a.slice(2))},see);await run(.1);await gaze(see.slice(2));return js(()=>G.act.current?.label())}
  assert.equal(await aim(),'Çekmeceyi çek');await key('KeyE');await run(.1);assert.match(await js(()=>G.hint),/basınç/);await js(()=>Object.assign(G.puzzle.state,{drain:true,feed:false,pressure:0,pins:2}));await run(1.2);assert.equal(await aim(),'Tabancayı al');await key('KeyE');await run(1.2);assert.deepEqual(await js(()=>[oyun.arms.held,oyun.arms.rounds,G.puzzle.state.dart]),['tabanca',3,true]);assert.match(await js(()=>G.hint),/Altı yuvalı, üç fişek/)
  // İlk kurşun 12, ikincisi 8 saniye diz çöktürür; kalkınca topallar. Öldürmez.
  const shoot=async(y,z)=>{await put([7.4,-6.6],[7.4,y,-10.4],[7.4,z??-10.4,0],'kovalama');await js(()=>{B.mind.last=[7.4,-6.6];B.mind.grace=9});await run(.4);await click();await run(.15)}
  for(const [y,part,want] of [[1.35,'omuz',12],[.5,'diz',8]]){
   await shoot(y);assert.equal((await S()).state,'sersem','Kurşun işlemedi');assert.equal(await js(()=>B.me.hurt.part),part);await run(1.6,{draw:true});await g.shot('kursun-'+part);assert.ok(await js(()=>B.me.hurt.kneel>.9&&B.me.hurt.hold>.8),'Diz çökmedi');assert.ok(await g.heard('bahce-vuruldu-2'))
   let z=1.75;while((await S()).state==='sersem'&&z<16){await run(.1);z+=.1}console.log('diz çöktü',part,z.toFixed(1),'sn');assert.ok(z>want-.4&&z<want+.5);await js(()=>{B.mind.grace=9});await run(.6);const l=await js(()=>[B.me.slow,B.me.hurt.limp]);assert.ok(l[0]>12&&l[1]>.6,'Topallamıyor '+l)}
  assert.ok(await g.heard('bahce-vuruldu-1'));assert.equal(await js(()=>oyun.arms.rounds),1)
  // Kapalı kapı keser: ardındaki vurulmaz, kurşun gider, ses onu getirir. Evdeki her yerden duyulur.
  await js(()=>{B.git();G.doors['F-C'].set(false);sahne([7.4,-10.8,0],[7.4,-15,Math.PI],'devriye');B.mind.dwell=9;G.look(7.4,1.3,-15)});await run(.5);await click();await run(.2);d=await S();assert.notEqual(d.state,'sersem','Kapalı kapının ardındaki vuruldu');assert.deepEqual([d.kind,await js(()=>oyun.arms.rounds)],['silah',0])
  // Boş: kuru tık, silah elde kalır.
  await js(()=>B.git());await run(1);await click();await run(.2);assert.ok(await g.heard('silah-bos'));assert.equal(await js(()=>oyun.arms.held),'tabanca')
  // Uzak odadaki patlama duyulur; evde değilse kısa sürede gelir.
  await js(()=>{oyun.arms.give('tabanca');sahne([7.4,-6.4,0],[-7.4,-24,0],'devriye');B.mind.dwell=9;G.look(4,1.4,-6.4)});await run(.1);await click();await run(.3);assert.equal((await S()).kind,'silah','Uzaktan duymadı');await js(()=>{B.git();B.enabled=true;B.left=200});await run(.6);await click();await run(.2);assert.ok(await js(()=>B.durum.left<=14),'Patlamaya gelmiyor');await js(()=>{B.enabled=false;B.git()})
  // Vuruş hazırlığında da işler; göğsün yanından geçen kurşun ıska sayılır.
  await js(()=>oyun.arms.give('tabanca'));await put([7.4,-8],[7.4,1.3,-10],[7.4,-9.9,0],'dur');await js(()=>{B.mind.sees=true;B.strike()});await run(.1);await click();await run(1.6);assert.equal((await S()).hurt,0,'Vurulmuşken vurdu')
  await put([7.4,-6.6],[8.2,1.3,-10.4],[7.4,-10.4,0],'dur');await run(.6);await click();await run(.2);assert.notEqual((await S()).state,'sersem','Yanından geçen kurşun değdi')
  // Envanter: 1 ve 2 ele alır, aynı tuş kılıfa koyar; ikisi birlikte taşınır, meşgulken tuşlar işlemez.
  await js(()=>{B.git();oyun.arms.give('tabanca');oyun.arms.give('sise');G.at(7.4,-6.4,0)});await run(.6);const hold=()=>js(()=>[oyun.arms.held,oyun.arms.kit.now,+oyun.arms.raised.toFixed(1)]);assert.deepEqual(await hold(),['sise','sise',1])
  await key('Digit1');await run(1);assert.deepEqual(await hold(),['tabanca','tabanca',1]);await key('Digit1');await run(1);assert.deepEqual(await hold(),[null,null,0]);await click();await run(.2);assert.equal(await js(()=>oyun.arms.rounds),3,'Kılıftaki tabanca ateş etti');await key('Digit2');await run(1);assert.deepEqual(await hold(),['sise','sise',1]);await key('Digit1');await run(1)
  assert.deepEqual(await js(()=>['silah-cek','silah-koy'].map(n=>G.sound.heard.includes(n))),[true,true]);assert.deepEqual(await js(()=>[...document.querySelectorAll('#envanter .yuva')].map(e=>e.className)),['yuva elde','yuva']);assert.equal(await js(()=>document.querySelectorAll('#envanter u.dolu').length),3);await run(6);assert.equal(await js(()=>document.querySelector('#envanter').style.opacity),'0','Gösterge solmadı')
  for(const [name,on,off] of [['günlük',()=>G.notes.toggle(true),()=>G.notes.toggle(false)],['kilit',()=>G.puzzle.lock.show(),()=>G.puzzle.lock.close()],['saklanma',()=>oyun.hide.enter(oyun.hide.spots[0]),()=>oyun.hide.leave({silent:true})],['inceleme',()=>G.held.pick(G.parts.journal,{distance:.5}),()=>G.held.drop()]]){await js(on);await run(.1);await key('Digit2');await run(.2);assert.equal(await js(()=>oyun.arms.held),'tabanca',name+' sırasında tuş işledi');await js(off);await run(1.2)}
  // Yalnız eldeki düşer: tabanca yerde, şişe çantada kalır; yerden fişekleriyle alınır.
  await js(()=>{G.at(7.4,-7,0);oyun.arms.pistol.rounds=2;oyun.wound.reset();oyun.wound.hit(0,{taken(){},dead(){}})});await run(.3);assert.deepEqual(await js(()=>[oyun.arms.held,oyun.arms.pistol.place]),[null,'yerde']);await js(()=>oyun.wound.reset());await run(.5);await key('Digit2');await run(1);assert.equal(await js(()=>oyun.arms.held),'sise');await js(()=>{const p=G.layout.arms.gun.model.position;G.at(7.4,-6.2);G.look(p.x,p.y,p.z)});await run(.1);await js(()=>{const p=G.layout.arms.gun.model.position;G.look(p.x,p.y,p.z)});await run(.1,{draw:true});await g.shot('tabanca-yerde');assert.equal(await js(()=>G.act.current?.label()),'Tabancayı al');await key('KeyE');await run(1.2);assert.deepEqual(await js(()=>[oyun.arms.held,oyun.arms.rounds]),['tabanca',2])
  // Kılıftaki tabanca yakalanınca kalır.
  await key('Digit1');await run(1);await js(()=>{oyun.wound.reset();oyun.wound.hit(0,{taken(){},dead(){}})});await run(.3);assert.equal(await js(()=>oyun.arms.pistol.place),'bende');await js(()=>oyun.wound.reset());await run(.5)
  // Şişe de yakalanınca elden düşer, yerden yine alınır.
  await js(()=>{B.git();G.at(7.4,-7,0);oyun.arms.give('sise');oyun.wound.reset();oyun.wound.hit(0,{taken(){},dead(){}})});await run(.3);assert.equal(await js(()=>oyun.arms.held),null);await js(()=>oyun.wound.reset());await run(.5);const lie=await js(()=>G.layout.arms.bottles.find(b=>b.state==='yerde'&&Math.hypot(b.group.position.x-7.4,b.group.position.z+7)<1)?.group.position.toArray());assert.ok(lie,'Şişe yere düşmedi');await js(p=>{G.at(7.4,-6.2);G.look(...p)},lie);await gaze(lie);assert.equal(await js(()=>G.act.current?.label()),'Şişeyi al')
  assert.deepEqual(g.errors,[]);console.log('savunma tamam')
 },
 // İlk av: hiç yakalanmamış oyuncunun Bahçıvan'ı. Güçlü ama belirtili; ilk yakalanışla bütünüyle biter.
 // Saklanırken çekilenin elindeki eşya önüne düşer, saklanma yerinin içinde kalmaz.
 async dusurme(){
  const g=await shared(),{js,run}=g
  await js(()=>{B.git();oyun.wound.reset()});await run(.2)
  // Gerçek çekiliş: üçüncü dolap, elde tabanca.
  await js(()=>{window.asil=oyun.captive.begin;oyun.captive.begin=()=>{B.git()};G.torch.toggle(false);oyun.arms.give('tabanca');const s=oyun.hide.spots.find(s=>s.id==='C3');G.at(...s.out,1.57);oyun.hide.enter(s)});await run(1.6)
  await js(()=>{const s=oyun.hide.spots.find(s=>s.id==='C3');B.koy(6.4,-8.6,-1.57,'arama');B.mind.points=[];B.mind.row=[s]});assert.ok(await g.wait(()=>oyun.wound.down,34,.1)!==null,'Dolaptan çekmedi');await run(3.4)
  const reach=id=>js(id=>{const s=oyun.hide.spots.find(s=>s.id===id),p=G.layout.arms.gun.floor.position,cam=G.cam,at=cam.position.clone(),q=cam.quaternion.clone();let ok=false
   for(let a=0;a<12&&!ok;a++){const x=p.x+.8*Math.sin(a*Math.PI/6),z=p.z+.8*Math.cos(a*Math.PI/6);if(!G.clear(x,z))continue;cam.position.set(x,1.46,z);cam.lookAt(p);cam.updateMatrixWorld();G.act.update(false,0,true);ok=G.act.current?.label()==='Tabancayı al'}
   cam.position.copy(at);cam.quaternion.copy(q);cam.updateMatrixWorld();return {yer:oyun.arms.pistol.place,ok,uzak:+Math.hypot(p.x-s.out[0],p.z-s.out[1]).toFixed(2)}},id)
  let r=await reach('C3');assert.ok(r.yer==='yerde'&&r.ok&&r.uzak<.5,'Dolaptan çekilince tabanca kayboldu '+JSON.stringify(r))
  // Öteki yerlerde aynı düşüş.
  for(const id of await js(()=>oyun.hide.spots.map(s=>s.id))){
   await js(id=>{oyun.wound.reset();const s=oyun.hide.spots.find(s=>s.id===id);oyun.arms.give('tabanca');G.at(...s.out,0);oyun.hide.enter(s)},id);await run(1.4);await js(()=>{oyun.hide.leave({to:oyun.hide.spot.out});oyun.wound.hit(0,{taken(){},dead(){}})});await run(3.2)
   r=await reach(id);assert.ok(r.yer==='yerde'&&r.ok&&r.uzak<.5,id+' yerinde tabanca alınamıyor '+JSON.stringify(r))}
  await js(()=>{oyun.captive.begin=asil;oyun.wound.reset()});assert.deepEqual(g.errors,[]);console.log('düşürme tamam')
 },
 // Girerken ve çıkarken yarıda kalan geçiş: Bahçıvan eşikte takılmaz, kanat açık kalmaz, şişe işler.
 async esik(){
  const g=await start(),{js}=g
  try{
   await js(()=>{
    G.torch.toggle(false);B.enabled=true
    window.oyna=(sec,f)=>{window.__draw=false;window.__dt=1/60;for(let i=0;i<sec*60;i++){if(f?.()===false)break;__loop()}window.__dt=0}
    window.kanat=id=>Math.abs(id==='F'?G.layout.serviceDoor.leaf.rotation.y:G.parts.upper.door.rotation.y)
    // Gelişi: oyuncunun olmadığı kapıdan.
    window.gel=id=>{B.git();oyun.wound.reset();if(oyun.hide.active)oyun.hide.leave({silent:true});oyna(3);G.at(...(id==='F'?[0,2,0]:[7.4,-15,0]));B.cagir();oyna(12,()=>!B.home);return B.durum.entry}})
   for(const id of ['F','A']){
    for(const when of [1.05,.3,1.4]){
     const r=await js(([id,when])=>{
      const entry=gel(id);oyna(4);G.at(-10.2,-20.7,0);B.rules.visit=0;let out=null,t=0;oyna(40,()=>{if(B.state==='cekilme'&&kanat(id)>.01){t+=1/60;if(t>when)return false}});B.rules.visit=100
      const p=id==='F'?[7.4,-14.6]:[-1.9,3.2];const from=[B.me.x,B.me.z],was=B.state;B.noise(...p,16,'kosu');const heard=B.state;let far=0;oyna(9,()=>{far=Math.max(far,Math.hypot(B.me.x-from[0],B.me.z-from[1]))})
      const res={entry,was,heard,far:+far.toFixed(2),push:B.me.push,door:+kanat(id).toFixed(3),home:B.home};res.sise=B.stun(1);return res},[id,when])
     console.log('çıkış',id,when,JSON.stringify(r));assert.deepEqual([r.entry,r.was,r.heard],[id,'cekilme','suphe']);assert.ok(r.far>1.5,'Eşikte takıldı');assert.ok(!r.push&&r.door===0,'Kanat açık kaldı ya da adımı bitmedi');assert.equal(r.sise,true,'Şişe işlemiyor')}
    // Girerken görür, oyuncu o anda saklanır.
    const r=await js(id=>{const entry=gel(id);oyna(.9);const s=oyun.hide.spots.find(s=>s.id===(id==='F'?'C3':'B1')),from=[B.me.x,B.me.z],was=B.state;G.at(...s.out,0);oyun.hide.enter(s);B.mind.sees=true;B.mind.meter=1;let far=0;oyna(2.6,()=>{far=Math.max(far,Math.hypot(B.me.x-from[0],B.me.z-from[1]))});return {entry,was,now:B.state,far:+far.toFixed(2),door:+kanat(id).toFixed(3)}},id)
    console.log('giriş',id,JSON.stringify(r));assert.deepEqual([r.entry,r.was,r.now],[id,'giris','kovalama']);assert.ok(r.far>1.5,'Girişte takıldı');assert.equal(r.door,0,'Girdiği kapı açık kaldı')}
   assert.deepEqual(g.errors,[]);console.log('eşik tamam')
  }finally{await g.close()}
 },
 // Duraklatınca kapılar ve eldeki eşya da durur; dönünce kaldığı yerden sürer.
 async duraklat(){
  const g=await shared(),{js,run,key}=g
  await js(()=>{B.git();G.at(7.4,-8,0);G.doors['F-C'].set(true);G.doors['F-C'].toggle();G.sound.heard.length=0});await run(.7)
  const now=()=>js(()=>[G.doors['F-C'].t,G.glassDoor.t,G.held.holding,G.held.object.position.toArray()]);await js(()=>{G.glassDoor.toggle();const o=oyun.izler.items.mektup;o.take()});await run(.2)
  await js(()=>G.pause());await run(.1);const a=await now();await run(4);const b=await now();assert.deepEqual(b.slice(0,3),a.slice(0,3),'Duraklatınca ilerledi');assert.ok(Math.hypot(...a[3].map((v,i)=>v-b[3][i]))<.01,'Eldeki kâğıt duraklatmada kalktı') // kamera soluk alır;assert.ok(a[0]>0&&a[0]<1&&a[1]>0&&a[1]<1,'Kapılar yolda değil '+a);assert.ok(!await js(()=>G.sound.heard.some(n=>/kapan$/.test(n))),'Duraklatınca kapı sesi çaldı')
  await js(()=>G.start());await run(3);assert.deepEqual(await js(()=>[G.doors['F-C'].t,[0,1].includes(G.glassDoor.t),G.held.settled]),[0,true,true]);await js(()=>G.held.drop());await run(1)
  // Ders görünümünde L etiketleri açar (oyunda açmadığı: gerilim.mjs, karanlik).
  await key('KeyL');assert.equal(await js(()=>G.layout.labels.visible),true);await key('KeyL');assert.equal(await js(()=>G.layout.labels.visible),false);assert.deepEqual(g.errors,[]);console.log('duraklatma tamam')
 },
 async av(){
  const g=await start(),{js,run,S,wait}=g
  try{
   const {RULES,HUNT}=await js(async()=>{const m=await import('/gardener.js');return JSON.parse(JSON.stringify({RULES:m.RULES,HUNT:{...m.HUNT,visit:1e9}}))})
   const now=()=>js(()=>JSON.parse(JSON.stringify({...B.now,visit:Math.min(1e9,B.now.visit)})))
   // Değerler: yakalanmadan HUNT, ilk yakalanıştan sonra her alan bugünküyle birebir aynı.
   await js(()=>{oyun.captive.count=0});await run(.1);let v=await now();for(const k in HUNT)assert.deepEqual(v[k],HUNT[k],k);assert.equal((await S()).fierce,true)
   await js(()=>{oyun.captive.count=1});await run(.1);assert.deepEqual(await now(),RULES,'İlk yakalanıştan sonra değer farklı');assert.equal((await S()).fierce,false)
   // Saat: elektrikten sonra daha erken, makastan sonra en geç bir dakika içinde evde. Suyu boşaltmak geciktirmez.
   await js(()=>{oyun.captive.count=0;B.git();G.at(0,2,0);G.puzzle.state.power=false;B.enabled=true});await run(.2);await js(()=>{G.puzzle.state.power=true});await run(.3);let d=await S();assert.ok(d.left>165&&d.left<=170,'İlk sayaç '+d.left)
   await js(()=>{G.at(9.42,-8.9);G.puzzle.state.shears=true});await run(.2);assert.ok((await S()).left<=45);await run(2);await js(()=>{G.puzzle.state.pressure=0});const t=await wait(()=>B.home,70,.25);console.log('makastan sonra evde',(t+2.2).toFixed(0),'sn');assert.ok(t!==null&&t<58,'Bir dakikayı geçti '+t);assert.ok(await g.heard('bahce-zil')&&await g.heard('bahce-kilit'),'Belirtisiz geldi')
   // Ziyaret yakalayana dek sürer: 140 saniye saklı kalan oyuncu için de gitmez.
   // (Bu arada yakalarsa üst kata çıkmaz: av bitmesin.)
   await js(()=>{window.asil=oyun.captive.begin;oyun.captive.begin=()=>oyun.wound.bind();B.enabled=false;G.puzzle.state.pressure=1;G.at(-10.2,-20.7,0);B.koy(7.4,-9,0,'devriye');G.torch.toggle(false)});await run(140,{dt:1/20});assert.ok((await S()).home,'İlk avda gitti');await js(()=>oyun.wound.reset())
   // Hız 3,4 ve yorulmaz.
   const pace=await js(()=>{window.__draw=false;window.__dt=1/60;B.git();sahne([-7.4,-26.3,0],[-7.4,-20.8,Math.PI],'devriye');B.mind.meter=1;let top=0;for(let i=0;i<70;i++){const x=B.me.x,z=B.me.z;__loop();top=Math.max(top,Math.hypot(B.me.x-x,B.me.z-z)*60)}window.__dt=0;return +top.toFixed(2)});console.log('ilk avda kovalama',pace,'m/sn');assert.ok(pace>3.25&&pace<3.5)
   // İz: gözden kaybedince durur, koklar (ses ve yazı), sonra oyuncunun bastığı yerden yürür. Işınlanmaz.
   const lay=(pts)=>js(async pts=>{window.__draw=false;window.__dt=1/30;G.at(...pts[0]);for(const [a,b] of pts.slice(1))for(let i=0;i<400&&Math.hypot(a-G.pos.x,b-G.pos.z)>.2;i++){G.look(a,1.4,b);G.keys.add('KeyW');__loop()}G.keys.clear();window.__dt=0},pts)
   await js(()=>{oyun.wound.reset();B.git();B.unut();G.torch.toggle(false)});await lay([[-5,-9],[-7.4,-9.6],[-7.4,-14.6],[-5.2,-15.6]]);await js(()=>{G.sound.heard.length=0;B.koy(-4.6,-9,-Math.PI/2,'kovalama');B.mind.last=[-5.2,-9];B.mind.lost=1.2;B.mind.guess=true;B.mind.sees=false})
   const s=await wait(()=>B.mind.trail,6,.05);assert.ok(s!==null,'İzi almadı');await run(.3);assert.ok(await js(()=>B.me.nose===1&&B.me.v<.4&&G.sound.heard.includes('nefes-ense')),'Koklamadan iz sürdü');await run(.2,{draw:true})
   const r=await js(()=>{window.__draw=false;window.__dt=1/30;let far=0,jump=0,near=99,top=0;for(let i=0;i<30*9&&B.state==='arama'&&B.mind.trail;i++){const x=B.me.x,z=B.me.z;__loop();const v=Math.hypot(B.me.x-x,B.me.z-z);jump=Math.max(jump,v);top=Math.max(top,v*30);far=Math.max(far,Math.min(...B.crumbs.map(c=>Math.hypot(c.x-B.me.x,c.z-B.me.z))));near=Math.min(near,B.durum.near)}window.__dt=0;return {far,jump,near,top,state:B.state}});console.log('iz sürme',r);assert.ok(r.far<1.3,'İzin dışında yürüdü '+r.far);assert.ok(r.jump<.13,'Sıçradı');assert.ok(r.near<4&&r.state!=='devriye','İz oyuncuya götürmedi')
   // İzi olmayan oyuncuyu bilmez: soğumuş izin sonunda devriyeye döner.
   await js(()=>{B.git();B.unut()});await js(()=>{G.at(-9.6,-22,0);B.koy(-5,-8.8,-1.57,'kovalama');B.mind.last=[-5.2,-8.8];B.mind.lost=2;B.mind.guess=true});const blind=await js(()=>{window.__draw=false;window.__dt=1/30;let n=0;for(let i=0;i<30*14;i++){__loop();if(B.mind.trail)n++}window.__dt=0;return n});assert.equal(blind,0,'İzsiz iz sürdü')
   // Saklanma: önünde durur, koklar, söyler, sonra çeker. İlkinde oyuncunun çıkıp koşacak zamanı var.
   const den=async(leave,k=0)=>{await js(()=>{oyun.wound.reset();G.keys.clear();if(oyun.hide.active)oyun.hide.leave({silent:true});B.git();if(!window.keep)B.unut();G.torch.toggle(false)});await lay([[-3.6,-23.6],[-6,-23.4],[-6.6,-24.6]]);await js(()=>{const s=oyun.hide.spots.find(s=>s.id==='B4');G.at(...s.out);oyun.hide.enter(s)});await run(1);await js(()=>{G.sound.heard.length=0;B.crumbs.push({x:oyun.hide.spot.out[0],z:oyun.hide.spot.out[1],t:1e9});B.koy(-5.4,-23.5,-1.5,'kovalama');B.mind.last=[-6,-23.6];B.mind.lost=2;B.mind.guess=true})
    const a=await wait(()=>B.mind.trail?.den?.step===1,14,.05);if(a===null)return {none:true,s:await S()};await js(()=>{B.mind.trail.den.sure=true});const from=await js(()=>B.durum.near);const line=await wait(()=>G.sound.heard.some(n=>/^bahce-sakli-/.test(n)),4,.05);if(leave){await run(.25);await js(()=>oyun.hide.leave())}
    const e=await js(async leave=>{window.__draw=false;window.__dt=1/30;let t=0,path=null,k=1;/* çekildiği an: sahnenin kendisi 9 sn sürer */for(;t<11&&!oyun.wound.down&&!B.caught;t+=1/30){if(leave&&!oyun.hide.active){path??=B.nav.path(G.pos.x,G.pos.z,-9.6,-16.4).pts;const [a,b]=path[Math.min(k,path.length-1)];if(Math.hypot(a-G.pos.x,b-G.pos.z)<.25)k++;G.look(a,1.4,b);G.keys.add('KeyW');if(t<7)G.keys.add('ShiftLeft')}__loop();if(leave&&t>3.4)break}G.keys.clear();window.__dt=0;return {t:+t.toFixed(1),down:oyun.wound.down||B.caught,near:+B.durum.near.toFixed(1)}},leave);return {from:+from.toFixed(1),line,...e}}
   const pull=await den(false);console.log('saklanınca',pull);assert.ok(pull.from>1.9,'Dibine sokuldu');assert.ok(pull.line!==null&&pull.line<2,'Söylemeden çekti');assert.ok(pull.down&&pull.t>2.4,'Çıkmaya zaman kalmadı '+pull.t)
   const flee=await den(true);console.log('söze çıkıp koşunca',flee);assert.equal(flee.down,false,'İlk saklanışta kaçılamıyor')
   // Tabanca ve şişe işe yarar, yalnız geciktirir.
   await js(()=>{oyun.wound.reset();B.git();B.unut();G.doors['F-C'].set(false);oyun.arms.give('tabanca');sahne([7.4,-6.6,0],[7.4,-10.4,0],'kovalama');B.mind.last=[7.4,-6.6];B.mind.grace=3;G.look(7.4,1.3,-10.4)});await run(.3);await js(()=>window.dispatchEvent(new MouseEvent('mousedown',{button:0})));await run(.2);assert.equal((await S()).state,'sersem');await run(12.6);d=await S();assert.ok(d.home&&d.state!=='sersem');console.log('kurşundan sonra',d.state,d.trail)
   // İlk yakalanış: üst kat, yaralı değil; sonra RULES.
   await js(()=>{oyun.captive.begin=asil;oyun.wound.reset();sahne([7.4,-6.4,0],[7.4,-8.2,0],'kovalama');oyun.captive.count=0});for(let i=0;i<260&&!await js(()=>oyun.wound.down);i++)await run(.1);await run(3.4);d=await S();assert.deepEqual([d.state,d.hurt,d.fierce,await js(()=>oyun.captive.count),await js(()=>oyun.wound.healed)],['tutsak',0,false,1,false]);assert.deepEqual(await now(),RULES)
   // Antre kapanıp anahtar dönünce hiç yakalanmamış oyuncu için de av biter.
   await js(()=>{oyun.captive.birak();B.git();oyun.captive.count=0;G.events.enabled=false;if(!G.glassDoor.open)G.glassDoor.toggle();Object.assign(G.puzzle.state,{shears:true,vine:true,feed:false,drain:true,pressure:0,pins:2,root:true,unlocked:true,key:true});G.at(.4,3,Math.PI);B.koy(1.4,-8,0,'devriye')});await run(1.5);d=await S();assert.deepEqual([d.sealed,d.fierce],[true,false]);await js(()=>{G.puzzle.state.turned=true});await run(20,{dt:1/20});assert.equal((await S()).hurt,0);assert.equal(await js(()=>oyun.wound.down),false,'Antrede yakaladı')
   assert.deepEqual(g.errors,[]);console.log('ilk av tamam')
  }finally{await g.close()}
 },
 // İlk avın ölçümü: üç tür oyuncu. acele: makastan çıkışa en kısa yol. gezen: kart ve saat arayan, odadan odaya
 // dolaşan. silahli: gezen gibi, ama üç fişekli tabancası ve bir şişesi var, yaklaşınca kullanıyor.
 async ilkav(){
  const n=ONLY||24,med=l=>l.length?l.slice().sort((a,b)=>a-b)[l.length>>1]:null
  for(const kind of ['acele','gezen','silahli']){
   const l=await hunts(kind,n),hit=l.filter(r=>r.caught),t=hit.map(r=>r.since)
   console.log('ilk av',{oyuncu:kind,deneme:n,'yakalanan %':Math.round(100*hit.length/n),'gelişinden yakalamaya sn (en az, ortanca, en çok)':[Math.min(...t),med(t),Math.max(...t)].map(v=>+(v??0).toFixed(0)),'0-30 / 30-60 / 60-120 / 120+ sn':[t.filter(v=>v<30).length,t.filter(v=>v>=30&&v<60).length,t.filter(v=>v>=60&&v<120).length,t.filter(v=>v>=120).length].join(' / '),'görülünce kaçış, ortalama':+(l.reduce((a,r)=>a+r.chases,0)/n).toFixed(1),koklama:+(l.reduce((a,r)=>a+r.sniffs,0)/n).toFixed(1),'saklanma / çekilen':l.reduce((a,r)=>a+r.hides,0)+' / '+l.filter(r=>r.pulled).length,...kind==='silahli'&&{'değen kurşun ve şişe, ortalama':+(l.reduce((a,r)=>a+r.shots,0)/n).toFixed(1)}})
   console.log(l.map(r=>(r.caught?'✗':'·')+r.since.toFixed(0)+(r.where?'@'+r.where:'')).join(' '))
   if(process.env.IZ)for(const r of l)console.log(r.caught?'yakalandı':'KURTULDU',r.log.join(' '))
   assert.ok(hit.length/n>=.8,'İlk av zayıf')
  }
 },
 // Devriyede omzunun üstünden bakış: önce belirtisi, sonra gerçekten arkası.
 async arkasi(){
  const g=await shared(),{js,run}=g
  const r=await js(async()=>{
   window.__draw=false;window.__dt=1/30;B.git();sahne([-10.2,-20.7,0],[7.4,-9,0],'devriye');G.torch.toggle(false);const l=[];let was=false,tell=null,walk=0
   for(let i=0;i<30*150;i++){__loop();if(B.state!=='devriye'){B.koy(B.me.x,B.me.z,B.me.yaw,'devriye')}const m=B.mind;if(B.me.path&&!m.dwell&&!m.tell)walk+=1/30;if(m.tell&&tell===null)tell={at:i/30,v:B.me.v};if(m.glance&&!was)l.push({at:i/30,lead:+(i/30-tell.at).toFixed(2),slow:+B.me.v.toFixed(2),max:0});if(m.glance)l.at(-1).max=Math.max(l.at(-1).max,Math.abs(B.me.look));was=m.glance;if(!m.tell)tell=null;if(i%300===0)await new Promise(r=>setTimeout(r))}
   // Ölçüm bakışın ortasında bittiyse o bakış yarımdır, sayılmaz.
   if(was)l.pop();window.__dt=0;return {l,walk}});console.log('bakış',r.l.length,'kez,',r.walk.toFixed(0),'sn yürüyüşte',r.l.slice(0,4))
  assert.ok(r.l.length>=4&&r.walk/r.l.length>5&&r.walk/r.l.length<16);assert.deepEqual(r.l.filter(q=>!(q.lead>=.4&&q.lead<=.7&&q.slow<.95&&q.max>1.9)),[],'Belirtisiz baktı')
  // Arkasından sessizce izlenir (halı); bakışta kıpırdamayan karanlıktaki oyuncu görülmez, yürüyen görülür.
  const follow=still=>js(async still=>{window.__draw=false;window.__dt=1/30;let n=0
   for(let k=0;k<8;k++){B.git();const s=k%2?1:-1;sahne([-7.4,-26.2,Math.PI],[-7.4,-22,0],'devriye');G.torch.toggle(false);B.koy(-7.4,-22.6,0,'devriye');B.go(-7.4,-20.8,1.2);B.mind.back=.55;B.mind.beam=9;for(let i=0;i<75;i++){if(!still){G.look(-7.4,1.4,-20);G.keys.add('KeyW')}__loop();G.keys.clear()}if(B.state!=='devriye')n++}
   window.__dt=0;return n},still),a=await follow(true),b=await follow(false);console.log('bakışta fark edilen: duran',a,'/8, yürüyen',b,'/8');assert.ok(a<=1&&b>=6)
  await js(()=>{B.git();sahne([-7.4,-25.4,Math.PI],[-7.4,-22.4,0],'devriye');G.torch.toggle(true);B.go(-7.4,-20.8,1.2);B.mind.back=.5});await run(1.15,{draw:true});await g.shot('arkasina-bakis')
  assert.deepEqual(g.errors,[]);console.log('arkasına bakma tamam')
 },
 async darbe(){
  const g=await shared(),{js,run,key,S}=g
  await js(()=>{oyun.wound.reset();window.uyanis=0;const f=oyun.captive.begin;oyun.captive.begin=()=>{uyanis++;f()}})
  // Hazırlık: isabetten önce en az 0,65 sn görünür hamle. Duran oyuncu vurulur, bir kez; ekran kararınca üst kata taşınır.
  await js(()=>sahne([7.4,-6.4,0],[7.4,-11,0],'devriye'));let begin=null,caught=null,hit=null,t=0
  for(;t<34&&hit===null;t+=1/30){await run(1/30);const d=await S();if(d.state==='vurus'&&begin===null)begin=t;if(d.caught&&caught===null)caught=t;if(d.hurt&&hit===null)hit=t}
  console.log('hazırlık',(caught-begin).toFixed(2),'sn, yakalanış',(hit-caught).toFixed(2),'sn');assert.ok(caught-begin>=.65&&caught-begin<1.1);// Yakalanışın ardından sürükleniş: ikinci yakalanışta iki bölüm.
  assert.ok(hit-caught>=12&&hit-caught<=20,'Yakalanış süresi '+(hit-caught));await run(.1);assert.ok(await js(()=>oyun.wound.down&&G.torch.light.intensity<200),'Işık çekilmedi')
  assert.equal(await js(()=>uyanis),0);await run(2.4);assert.deepEqual(await js(()=>[uyanis,G.pos.ended,oyun.wound.hurt]),[1,false,1],'İlk darbede tutsaklık başlamadı')
  await js(()=>{oyun.wound.reset()})
  // Hazırlıkta koşarak açılan oyuncuyu ıskalar.
  await js(()=>{B.git();sahne([7.4,-9.6,0],[7.4,-11.2,0],'dur');B.mind.grace=0;B.mind.sees=true;B.strike();G.keys.add('KeyW');G.keys.add('ShiftLeft')});await run(1);await js(()=>G.keys.clear());assert.equal((await S()).hurt,0,'Kaçana isabet etti')
  // İğne: yalnız yaralıyken, basılı tutunca, bir kez.
  const find=async()=>{for(let i=0;i<2;i++){await js(()=>{B.git();G.at(5.6,-3.2);G.look(5.6,.89,-4.19)});await run(.1)}return js(()=>G.act.current?.label())},wound=()=>js(()=>oyun.wound.hit(0))
  assert.equal(await find(),'Şırıngayı kontrol et');await key('KeyE',.1);assert.equal(await js(()=>oyun.wound.healed),false)
  await wound();await run(1);assert.equal(await find(),'İğneyi vur');await run(.05);await key('KeyE',1);await run(.1);assert.equal((await S()).hurt,1,'Yarıda bırakılan iğne tükendi');assert.equal(await find(),'İğneyi vur');await run(.05);await key('KeyE',2.7);await run(.1);assert.equal((await S()).hurt,0,'İğne iyileştirmedi');assert.ok(await g.heard('igne-vur'))
  await wound();await run(1);assert.equal(await find(),'Şırıngayı kontrol et','İkinci iğne yok')
  // Kilit ekranı: yaklaşınca kapanır, hemen vurulmaz.
  await js(()=>{oyun.wound.reset();B.git();sahne([1.11,-17.26,-.8],[2.6,-13.6,3.14],'devriye');G.puzzle.lock.show()});await g.wait(()=>!G.puzzle.lock.active,8,.05);assert.equal(await js(()=>G.puzzle.lock.active),false,'Kilit açık kaldı');await run(1);assert.equal((await S()).hurt,0,'Ekran kapanır kapanmaz vurdu')
  // Yaralıyken ikinci darbe kaydı bitirir. Oyunu kapattığı için en sonda.
  await js(()=>{B.git();sahne([7.4,-6.4,0],[7.4,-9,0],'devriye');oyun.wound.hit(0)});await g.wait(()=>oyun.wound.down,9,.1);await run(1.4);assert.match(await js(()=>document.querySelector('#yara b').textContent),/Yaralıyken tekrar yakalandın/);await run(1.4);assert.deepEqual(await js(()=>[uyanis,G.pos.ended]),[1,true],'İkinci darbe oyunu bitirmedi')
  assert.deepEqual(g.errors,[]);console.log('darbe ve iğne tamam')
 },
 // Görünce söyledikleri: art arda on iki görülüşte aynı söz yinelenmez, duruma uyar.
 async laf(){
  const g=await start(),{js,run,wait}=g,all=[]
  try{
   await js(()=>{G.torch.toggle(true)})
   const see=async(ad,how)=>{
    await js(()=>{B.git();G.keys.clear();G.sound.heard.length=0});await run(9,{dt:1/15})
    // uzak: karşısında durur, yakin: dibinde donup kalır, kos: çoktan koşuyordur
    if(how==='kos'){await js(()=>{G.at(-1.6,-6.2,-Math.PI/2);G.keys.add('KeyW');G.keys.add('ShiftLeft')});await run(.5);await js(()=>{B.koy(G.pos.x+.3,-11.6,0,'devriye');B.mind.heard.length=0;B.mind.calm=0})}
    else await js(z=>sahne([0,-6.4,Math.PI],[0,z,0]),how==='yakin'?-9.6:-12.2)
    // Koşan duvara varınca geri döner.
    const t=await wait(()=>{if(G.keys.has('ShiftLeft')&&Math.abs(G.pos.x)>1.7)G.at(G.pos.x,G.pos.z,G.pos.x>0?Math.PI/2:-Math.PI/2);return G.sound.heard.some(n=>/^bahce-gordu-/.test(n))},12,.05);assert.ok(t!==null,ad+': görünce konuşmadı');const n=await js(()=>G.sound.heard.find(n=>/^bahce-gordu-/.test(n)));all.push([ad,n]);await js(()=>{G.keys.clear();oyun.wound.reset()});return n
   }
   for(let i=0;i<7;i++)await see('uzakta','uzak');for(let i=0;i<3;i++)await see('dibinde','yakin');for(let i=0;i<4;i++)await see('koşarken','kos')
   const kind=ad=>all.filter(a=>a[0]===ad).map(a=>+a[1].slice(12));assert.ok(kind('dibinde').every(n=>[2,12,13].includes(n)),'Dibinde '+kind('dibinde'));assert.ok(kind('koşarken').filter(n=>[3,9,10,11].includes(n)).length>=2,'Koşarken '+kind('koşarken'))
   const say=all.map(a=>a[1]);for(let i=1;i<say.length;i++)assert.notEqual(say[i],say[i-1],'Aynı sözü üst üste söyledi '+say[i])
   assert.ok(new Set(say).size>=10,'Çeşit az: '+[...new Set(say)].join(' '));assert.ok(say.filter(n=>n==='bahce-gordu-1').length<=2,'Hâlâ hep Oradasın')
   console.log('laf:',say.map(n=>n.slice(12)).join(' '),'|',new Set(say).size,'ayrı söz')
   assert.deepEqual(g.errors,[]);console.log('laf tamam')
  }finally{await g.close()}
 },
 // İlk izleyiş: kaset bir kez sonuna kadar izlenir; kovalanan, uzaklaşan ya da ikinci kez izleyen korunmaz.
 async seyir(){
  const g=await start(),{js,run,S,wait}=g,TV=[-8.6,-8.7,1.57],play=()=>js(()=>{if(!G.extras.kaset.playing)G.extras.kaset.toggle()})
  // Kaset sayfa başına bir kez ilk kez izlenir: her deneme sayfayı yeniler.
  const fresh=async(fierce)=>{await start();await js(f=>{oyun.captive.count=f?0:1;G.events.enabled=true;for(const n of G.events.names)if(n!=='kaset-son')G.events.done.add(n);B.unut();G.torch.toggle(true)},fierce)}
  try{
   // İlk avdaki, kapıda olan ve evde gezen Bahçıvan; hepsinde kaset bitmeli, oyuncu yakalanmamalı.
   for(const [ad,fierce,yer] of [['kapıda',true,null],['yan odada',false,[-7.4,-17.5]],['ilk avda, iz sürerken',true,[7,-23.5]]]){
    await fresh(fierce);await js(([tv,yer])=>{G.at(...tv);if(yer)B.koy(...yer,0,'devriye');else{B.enabled=true;B.left=4}},[TV,yer]);await run(.3);await play()
    let near=99,end=null;for(let t=0;t<150;t+=1){await run(1,{dt:1/15});await js(tv=>G.at(...tv),TV);const d=await S();if(d.home)near=Math.min(near,d.near);assert.equal(d.hurt,0,ad+': izlerken vuruldu '+t);assert.ok(d.state!=='kovalama',ad+': izlerken kovaladı '+t);if(await js(()=>G.extras.kaset.finished)){end=t;break}}
    assert.ok(end!==null,ad+': kaset bitmedi');const c=await wait(()=>B.home,90,.5);console.log('ilk izleyiş,',ad+': kaset',end,'sn, en yakını',near===99?'evde değil':near.toFixed(1)+' m','| bitince',c,'sn sonra geldi');assert.ok(c!==null&&c>=12,ad+': dönüş '+c)
   }
   // İkinci izleyiş yemdir: evdeyse gelir, kapatır.
   await js(tv=>{G.events.enabled=false;B.git();G.at(-10.2,-20.7,0);B.koy(1.6,-8.2,-1.5,'devriye');G.at(tv[0],tv[1],0)},TV);await play();const again=await wait(()=>B.durum.kind==='yem'||B.durum.state==='kovalama',30);assert.ok(again!==null,'İkinci kasette de gelmiyor')
   // Kovalanırken açılan ilk kaset kurtarmaz.
   await fresh(false);await js(()=>{sahne([-8.6,-8.7,1.57],[-5.2,-9,-1.57],'kovalama');B.mind.last=[-8.6,-8.7];B.mind.lost=0});await play();await run(1.5);assert.ok((await S()).home,'Kovalarken televizyon kurtardı')
   // Oyuncu odadan çıkınca koruma biter: açık televizyon yine yemdir.
   await fresh(false);await js(tv=>G.at(...tv),TV);await play();await run(2);await js(()=>{G.at(-10.2,-20.7,0);B.koy(1.6,-8.2,-1.5,'devriye')});assert.ok(await wait(()=>!G.extras.kaset.playing,40)!==null,'Boş odadaki televizyonu kapatmadı')
   assert.deepEqual(g.errors,[]);console.log('seyir tamam')
  }finally{await g.close()}
 },
 async yem(){
  const g=await start(),{js,run,S}=g
  try{
   await js(()=>{G.torch.toggle(false)})
   // Kaset açık bırakıldı, oyuncu gitti: başına gidip kapatır.
   await js(()=>{sahne([-8.8,-8.7,1.57],[2,-8,0]);G.extras.kaset.toggle()});await run(.5);await js(()=>{G.at(-10.2,-20.7,0);B.koy(1.6,-8.2,-1.5,'devriye')});const a=await g.wait(()=>!G.extras.kaset.playing,40);assert.ok(a!==null,'Kaseti kapatmadı');let d=await S()
   assert.equal(d.room,'B2');assert.equal(d.kind,'yem');console.log('kaset',a,'sn')
   // Radyo: odasındaki radyoya döner.
   await js(()=>{G.at(-8.2,-25.6);G.look(-7.07,1.15,-26.77)});await run(.1);await js(()=>G.look(-7.07,1.15,-26.77));await run(.1);assert.equal(await js(()=>G.act.current?.label()),'Frekansı ayarla');await js(()=>G.act.use());assert.ok(await js(()=>G.extras.tuned))
   await js(()=>{G.at(5.6,-9,0);B.koy(-2,-23.7,1.2,'devriye')});const b=await g.wait(()=>!G.extras.tuned,40);assert.ok(b!==null,'Radyoyu kapatmadı');d=await S();assert.equal(d.room,'B4');assert.ok(await g.heard('radyo-ara'));console.log('radyo',b,'sn')
   // Kuş uçuşu yakın, yolu uzak yem: yolu her karede aranmaz.
   const ask=await js(()=>{sahne([7.4,-6.4,0],[0,-16.6,0],'devriye');const eski=Object.getOwnPropertyDescriptor(G.extras,'tuned');Object.defineProperty(G.extras,'tuned',{get:()=>true,configurable:true});const own=B.nav.reach;let n=0;B.nav.reach=(...a)=>{n++;return own(...a)};window.__draw=false;window.__dt=1/60;for(let i=0;i<120;i++){B.mind.dwell=9;__loop()}window.__dt=0;B.nav.reach=own;Object.defineProperty(G.extras,'tuned',eski);return [n,B.state]});console.log('uzak yem, iki saniyede yol araması',ask[0]);assert.equal(ask[1],'devriye');assert.ok(ask[0]>0&&ask[0]<=12,'Yol sürekli aranıyor '+ask[0]);assert.equal(await js(()=>G.extras.tuned),false)
   // Kovalarken yeme dönmez.
   await js(()=>{G.at(-8.8,-8.7,1.57);G.extras.kaset.toggle();sahne([-5,-9,0],[-7.4,-9,1.57],'kovalama');B.mind.last=[-5,-9]});await run(.6);assert.notEqual((await S()).kind+(await S()).state,'yemsuphe')
   assert.deepEqual(g.errors,[]);console.log('yem tamam')
  }finally{await g.close()}
 },
 async yonetmen(){
  const g=await start(),{js,run,S}=g
  try{
   // Camın ardındaki budama: bir kez, B3'te sera camına bakınca. Yaklaşınca döner, gider.
   await js(()=>{G.events.enabled=true;G.torch.toggle(true);G.at(-6.6,-16.4,-1.57)});await g.wait(()=>G.events.active==='bahce-cam',40,.25);assert.equal(await js(()=>G.events.active),'bahce-cam','Budama olayı başlamadı')
   await run(2);assert.ok(await js(()=>B.durum.visible&&B.me.prune===1&&!B.home));assert.ok(await js(()=>G.events.gorus.share(B.me.x,B.me.z,{h:1.78})>.8),'İlk görülüşte önü kapalı');await js(()=>G.at(-5.1,-16.4,-1.57));let look=0;for(let i=0;i<14;i++){await run(.25);look=Math.max(look,Math.abs((await S()).look))}
   assert.ok(look>1,'Başını çevirmedi');await g.wait(()=>!G.events.active,20);assert.ok(await js(()=>!B.durum.visible&&B.met&&!B.home&&G.events.done.has('bahce-cam')));assert.equal(await js(()=>G.torch.light.intensity>50),true)
   // Sahne yarıda kesilirse de toplanır.
   await js(()=>{G.at(-6.6,-16.4,-1.57);G.events.fire('bahce-cam')});await run(1);await js(()=>G.echo.enter({x:-7,z:-16,yaw:0,pitch:0}));await run(.3);assert.deepEqual(await js(()=>[G.events.active,B.durum.visible]),[null,false]);
   await g.close()
  }catch(e){await g.close();throw e}
  const h=await start()
  try{
   const {js,run,S}=h
   // Evdeyken yeni olay başlamaz; sahne sözleşmesi doğru okunur.
   await js(()=>{G.events.enabled=true;G.torch.toggle(false);B.koy(7.4,-9,0,'devriye');G.at(-8.2,-16.4,1.57)});const n=await js(()=>G.events.log.length);await run(30);assert.equal(await js(()=>G.events.log.length),n,'O evdeyken olay başladı')
   assert.deepEqual(await js(()=>[typeof B.state,typeof B.met,typeof B.near,B.hurt===oyun.wound.hurt]),['string','boolean','number',true])
   // Büyük olay sürerken kapıya dayanmaz.
   await js(()=>{B.git();G.at(-6.4,-24,0);G.events.fire('misafir');B.left=7});await run(12);assert.equal(await js(()=>B.home),false,'Büyük olayın ortasında girdi')
   // Yankı salonunda bütünüyle donar.
   await js(()=>{B.koy(-7.4,-14,3,'kovalama');B.mind.last=[-7.4,-16];G.echo.enter({x:-7,z:-16,yaw:0,pitch:0})});const a=await S();await run(4);const b=await S();assert.deepEqual([a.x,a.z,a.state,a.t],[b.x,b.z,b.state,b.t],'Yankıda donmadı')
   assert.deepEqual(h.errors,[]);console.log('yönetmenle uyum tamam')
  }finally{await h.close()}
 },
 // Oyunun sonu onunla: kökten çıkışa. Oyuncu E'den A'ya yürür, saklanmaz, yalnız ondan kaçınır.
 async final(){
  const g=await start(),{js,run,S,key}=g
  try{
   const ready=()=>js(()=>{Object.assign(G.puzzle.state,{shears:true,vine:true,feed:false,drain:true,pressure:0,pins:2,root:true,unlocked:true,key:true});G.puzzle.vines.goal=1})
   // O antredeyken kapı kapanmaz.
   await js(()=>{G.events.enabled=true;if(!G.glassDoor.open)G.glassDoor.toggle()});await run(2);await js(()=>{G.at(.4,3,Math.PI);B.koy(-1.2,-2.5,Math.PI,'dur');B.mind.grace=1e9});await ready();await run(3);assert.ok(await js(()=>B.inHall&&G.glassDoor.open&&!B.sealed),'O içerideyken kapı kapandı')
   // Dışarı çıkınca kapanır; kovalasa da eşikte kalır.
   await js(()=>{B.koy(1.4,-8,0,'devriye')});await run(1);assert.ok(await js(()=>B.sealed));await run(4);assert.equal(await js(()=>G.glassDoor.open),false,'Cam kapı kapanmadı')
   await js(()=>{B.mind.last=[0,2]});await run(12);assert.ok(await js(()=>!B.inHall&&B.home));
   await js(()=>{G.puzzle.state.turned=true;G.at(.2,-1.4,0)});await run(9);assert.ok(await js(()=>G.glass.fig.every(f=>f.w>.8)),'Altı silüet ve o '+await js(()=>G.glass.fig.map(f=>+f.w.toFixed(2)).join()))
   await run(4);assert.ok(await g.heard('bahce-cam-1'));await run(.1,{draw:true});await g.shot('final-cam')
   for(let i=0;i<20;i++){await run(1);assert.ok(await js(()=>!B.inHall),'Antreye girdi')}
   await js(()=>oyun.secim.sec('hala')) // dış kapı seçimsiz açılmaz
   await js(()=>{G.at(.35,3.5);G.look(.35,1.45,4.95)});await run(.1);await js(()=>G.look(.35,1.45,4.95));await run(.1);assert.equal(await js(()=>G.act.current?.label()),'Aç');await key('KeyE');await run(3);assert.ok(await js(()=>G.pos.ended),'Çıkış')
   assert.deepEqual(g.errors,[]);console.log('final tamam')
  }finally{await g.close()}
 },
 // tests/performans.mjs ile aynı yöntem: 1080p, GPU sorgusu, aynı bakış; yokken, evdeyken, ekrandayken.
 async performans(){
  const g=await start({width:1920,height:1080})
  try{
   await g.js(()=>{B.enabled=false;G.torch.toggle(true);G.doors['F-C'].set(true)})
   const sample=(p,look,b,n=90)=>g.js(async([p,look,b,n])=>{
    const r=G.renderer,gl=r.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2'),tick=()=>new Promise(requestAnimationFrame),rows=[],qs=[]
    B.git();G.at(...p);window.__draw=true;window.__dt=1/60;r.info.autoReset=false
    const lay=()=>{if(b){B.koy(...b,'dur');B.mind.grace=1e9}}
    lay();for(let i=0;i<12;i++){G.look(...look);__loop();await tick()}
    let then=performance.now()
    for(let i=0;i<n;i++){
     if(b){B.mind.grace=1e9;if(i%45===0){lay();B.go(b[0]-1.2*Math.sign(b[0]-p[0]),b[1]+.01,1.2)}}
     G.look(...look);r.info.reset();const q=ext&&gl.createQuery();if(q){gl.beginQuery(ext.TIME_ELAPSED_EXT,q);qs.push(q)}
     const s=performance.now();__loop();const cpu=performance.now()-s;if(q)gl.endQuery(ext.TIME_ELAPSED_EXT)
     rows.push({cpu,calls:r.info.render.calls,tri:r.info.render.triangles});await tick();const now=performance.now();rows[i].frame=now-then;then=now
    }
    for(let i=0;i<qs.length;i++){for(let k=0;k<240&&!gl.getQueryParameter(qs[i],gl.QUERY_RESULT_AVAILABLE);k++)await tick();rows[i].gpu=gl.getQueryParameter(qs[i],gl.QUERY_RESULT)/1e6;gl.deleteQuery(qs[i])}
    window.__dt=0;r.info.autoReset=true;const at=(k,q)=>+rows.map(v=>v[k]).sort((a,b)=>a-b)[Math.floor(rows.length*q)].toFixed(2)
    return {gpu:at('gpu',.5),gpu95:at('gpu',.95),cpu:at('cpu',.5),cpu95:at('cpu',.95),kare95:at('frame',.95),çizim:at('calls',.5),üçgen:at('tri',.5),görünür:B.durum.visible}
   },[p,look,b,n])
   const table={}
   for(let k=0;k<2;k++)for(const [room,p,look] of [['C',[5.4,-8.9],[9,1.2,-8.9]],['F',[7.4,-13.4],[7.4,1.2,-19]]]){
    table[room+' yok '+k]=await sample(p,look,null);table[room+' başka odada '+k]=await sample(p,look,[-7.4,-16.4,0]);table[room+' 3 m önünde '+k]=await sample(p,look,room==='C'?[9.2,-8.9,-1.57]:[8.2,-17.2,0])}
   console.table(table)
   // Kararların kare başına işlemci payı: devriye ve kovalama
   const think=await g.js(async()=>{const out={};window.__draw=false;for(const s of ['yok','devriye','kovalama']){B.git();if(s!=='yok'){G.at(7.4,-6.4,0);B.koy(5,-11.4,0,s);if(s==='kovalama')B.mind.last=[7.4,-6.4]}const t=[];const f=B.update;for(let i=0;i<240;i++){oyun.wound.reset();const a=performance.now();f(1/60,{});t.push(performance.now()-a)}t.sort((a,b)=>a-b);out[s]=[+(t.reduce((a,b)=>a+b)/240).toFixed(3),+t[228].toFixed(2)]}return out})
   console.log('güncelleme ort/95. yüzdelik ms',think);assert.ok(think.yok[0]<.1);assert.ok(Object.values(table).every(r=>r.kare95<40));assert.deepEqual(g.errors,[])
  }finally{await g.close()}
 },
 async denge(){
  const n=ONLY||30
  const bot=await trials('bot',n),idle=await trials('dur',Math.ceil(n/3))
  const rate=(l,f)=>Math.round(100*l.filter(f).length/l.length)
  const out={denemeler:n,'darbesiz kurtulan %':rate(bot,r=>!r.hits),'duran yakalanan %':rate(idle,r=>r.hits>0),'ortalama kovalama sn':+(bot.reduce((a,r)=>a+r.chase,0)/n).toFixed(1),araçlar:bot.reduce((a,r)=>{for(const k of r.tools)a[k]=(a[k]??0)+1;return a},{})}
  console.log(out);console.log(bot.map(r=>r.from+'→'+r.end+(r.hits?' ×'+r.hits:'')+' '+r.time.toFixed(0)).join(' | '))
  if(process.env.IZ)for(const r of [...bot,...idle])console.log(r.from,r.end,r.log.join(' '))
  assert.ok(out['darbesiz kurtulan %']>=80);assert.equal(out['duran yakalanan %'],100)
 }
}
// Kökten çıkışa kadar gerçekten yürüyen oyuncu. Güvendeyken işine bakar, görülünce kaçar.
PARTS.oyun=async()=>{
 const all=[];for(let i=0;i<(ONLY||3);i++)all.push(await journey())
 for(const r of all)console.log(r.done?'çıktı':r.dead?'öldü':'KALDI',r.time.toFixed(0)+' sn, darbe '+r.hits,r.log.join(' '))
 assert.ok(all.every(r=>r.done||r.dead),'Oyun takıldı');assert.ok(all.filter(r=>r.done).length*2>all.length,'Çoğu çıkamadı')
}
const oyunHurt=d=>d.hurt>0

// Makul oyuncu, sayfanın içinde: yarım saniye geç tepki verir, ondan uzaklaşan odaya koşar,
// geçtiği kapıyı kapatır, görüş kesilince yakındaki saklanma yerine girer ya da yürümeye geçer.
// Onun yerini yalnız gördüğünde bilir. goto verilirse ve güvendeyse oraya gider.
function player(){
 const nav=B.nav,K=G.keys,t=1/30
 let react=.5,goal=null,path=null,k=0,think=0,known=null,lost=9,hidden=0,yaw=G.pos.yaw,press=0,heard=9
 // Antre yalnız ona kapanır; oyuncunun yolu açıktır.
 const road=(...a)=>{const s=nav.sealed;nav.sealed=false;const p=nav.path(...a);nav.sealed=s;return p}
 const tools=[],use=n=>{if(!tools.includes(n))tools.push(n)}
 window.bot={tools,
  reset(at){react=.5;goal=path=null;k=think=0;known=at;lost=at?0:9;hidden=0;yaw=G.pos.yaw;tools.length=0},
  // Bir kare: döner, yürür, saklanır ya da bekler. Varınca true.
  step(target=null){
   const P=G.pos,d=B.durum,see=d.home&&nav.sight(P.x,P.z,d.x,d.z)&&Math.hypot(d.x-P.x,d.z-P.z)<14
   if((react-=t)>0){__loop();return false}
   if(see){known=[d.x,d.z];lost=0}else lost+=t
   const hunted=d.home&&!(d.sealed&&P.room==='A')&&(['kovalama','vurus','toparlanma','arama'].includes(d.state)&&lost<14||see&&Math.hypot(d.x-P.x,d.z-P.z)<8)
   if(oyun.hide.active){
    hidden+=t;const close=Math.hypot(d.x-P.x,d.z-P.z)
    // Gördüğü yere geldiyse fırlar; sesler uzaklaşınca çıkar.
    // İlk avda önünde durup söylenince, yarım saniye sonra yarısında fırlar, yarısında donup kalır.
    const den=B.mind.trail?.den;if(den?.step>0){if(den.nerve===undefined)den.nerve=Math.random()<.5?1.5:99;if((den.nerve-=t)<0)oyun.hide.leave()}
    if(d.state==='kovalama'&&close<3&&hidden>1&&B.mind.spot||target&&hidden>7&&(close>7||!d.home))oyun.hide.leave()
    __loop();return false
   }
   const flee=hunted||known&&lost<2.5&&!(d.sealed&&P.room==='A')
   if(!flee&&target){
    if(goal?.join()!==target.join()||(think-=t)<=0){goal=target;think=1.5;path=road(P.x,P.z,...target,{reach:.8})?.pts??null;path?.push(target);k=1}
    if(Math.hypot(target[0]-P.x,target[1]-P.z)<.13){K.clear();__loop();return true}
   }else if((think-=t)<=0||!path||k>=path.length||target&&goal?.join()===target.join()){
    think=.7;const opts=[],from=known??[P.x,P.z]
    const add=(pt,w,kind)=>{const a=road(P.x,P.z,...pt);if(!a||a.len<1.2&&kind!=='sakla')return
     let risk=9,run=0;for(let i=1;i<a.pts.length&&run<7;i++){const [x0,z0]=a.pts[i-1],[x1,z1]=a.pts[i],l=Math.hypot(x1-x0,z1-z0);for(let s=0;s<=1;s+=.25)risk=Math.min(risk,Math.hypot(x0+(x1-x0)*s-from[0],z0+(z1-z0)*s-from[1]));run+=l}
     const him=road(...from,...pt)?.len??30;opts.push({pt,kind,a,s:w+Math.min(8,him-a.len)*1.3+Math.min(12,a.len)*.25-(risk<1.7?14:risk<2.6?4:0)+(goal===pt?2.5:0)-a.doors*1.2})}
    for(const r in nav.posts)add(nav.posts[r][0],0,'kos')
    if(lost>.9&&Math.hypot(from[0]-P.x,from[1]-P.z)>3)for(const s of oyun.hide.spots)add(s.out,Math.max(0,9-nav.reach(P.x,P.z,...s.out,14)),'sakla')
    opts.sort((a,b)=>b.s-a.s);const o=opts[0];if(o){goal=o.pt;path=o.a.pts;k=1;goal.kind=o.kind}
   }
   // Kapıdan geçtiyse arkasından kapatır.
   if(flee&&known)for(const f of nav.leaves)if(f.id!=='A-B1'&&f.open&&f.t===1){const u=f.x?P.x-f.at:P.z-f.at,m=Math.hypot(P.x-(f.x?f.at:f.d.c),P.z-(f.x?f.d.c:f.at)),w=f.x?known[0]-f.at:known[1]-f.at;if(m>.75&&m<1.5&&u*w<0&&Math.hypot(known[0]-P.x,known[1]-P.z)>2.2&&G.doors[f.id].toggle())use('kapı')}
   const [a,b]=path?.[k]??[P.x,P.z];if(Math.hypot(a-P.x,b-P.z)<(target&&!flee&&k===path?.length-1?.1:.24)){k++;if(path&&k>=path.length&&goal?.kind==='sakla'&&flee){oyun.hide.enter(oyun.hide.spots.find(s=>s.out===goal));use('saklanma');hidden=0}}
   // Kapalı kapıyı eliyle açar.
   for(const f of nav.leaves)if(!f.open&&f.t===0&&Math.hypot(P.x-(f.x?f.at:f.d.c),P.z-(f.x?f.d.c:f.at))<1.3&&path?.slice(k,k+3).some(([x,z])=>f.x?(x-f.at)*(P.x-f.at)<0:(z-f.at)*(P.z-f.at)<0)&&(press+=t)>.25){press=0;f.id==='A-B1'?G.glassDoor.toggle():G.doors[f.id].toggle()}
   const want=Math.atan2(-(a-P.x),-(b-P.z)),turn=Math.atan2(Math.sin(want-yaw),Math.cos(want-yaw));yaw+=Math.max(-6*t,Math.min(6*t,turn));K.clear()
   if(Math.abs(turn)<1.1&&path&&k<path.length)K.add('KeyW');const gap=known?Math.hypot(known[0]-P.x,known[1]-P.z):99
   if(flee){if(lost>2.2&&gap>6)use('sessiz yürüyüş');else K.add('ShiftLeft');if(lost>1.5)use('görüş kesme')}
   G.look(P.x-Math.sin(yaw)*5,1.4,P.z-Math.cos(yaw)*5);__loop();return false
  }}
}
async function trials(mode,n){
 const g=await start({width:320,height:200}),out=[]
 try{
  await g.js(()=>{B.enabled=false});await g.js(player)
  for(let i=0;i<n;i++)out.push(await g.js(async([mode,i])=>{
   const ids=['B1','C','D','F','B2','B4','B6','B3','B5','E'],nav=B.nav,id=ids[i%ids.length]
   // Önceki denemenin karanlığı bitsin.
   window.__draw=false;window.__dt=1/30;oyun.wound.reset();B.git();for(let j=0;j<60;j++)__loop()
   for(const d of Object.values(G.doors))d.set(Math.random()<.5);if(!G.glassDoor.open)G.glassDoor.toggle()
   // Aynı odada, 4-7 m uzakta ve görüş hattında yakalanır.
   let p,q;for(let k=0;k<400;k++){const a=nav.posts[id],b=[...nav.posts[id],...Object.values(nav.posts).flat()];p=a[Math.floor(Math.random()*a.length)];q=b[Math.floor(Math.random()*b.length)];const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d>3.6&&d<7.5&&nav.sight(...p,...q)===1&&nav.path(...p,...q)?.len<9)break}
   if(oyun.hide.active)oyun.hide.leave({silent:true});oyun.wound.reset();G.keys.clear();G.torch.toggle(true)
   G.at(...p,Math.atan2(p[0]-q[0],p[1]-q[1]));B.koy(...q,Math.atan2(p[0]-q[0],p[1]-q[1]),'devriye');B.visits=1;B.mind.meter=.9;B.mind.dwell=9;bot.reset([...q])
   const res={from:id,hits:0,chase:0,time:0,end:'',log:[]};let safe=0,hurt=0,was=''
   for(let f=0;f<30*90;f++){
    const d=B.durum,t=1/30;res.time+=t
    if(d.state==='kovalama'||d.state==='vurus')res.chase+=t
    const mark=d.state+(oyun.hide.active?'*':'');if(mark!==was){was=mark;res.log.push(res.time.toFixed(0)+mark+(d.kind?':'+d.kind:'')+'@'+d.near.toFixed(1))}
    if(d.hurt>hurt)res.hits++;hurt=d.hurt
    // İlk darbe oyuncuyu üst kata taşır: kaçış denemesi orada biter.
    if(oyun.wound.down){res.end='yakalandı';break}
    safe=['kovalama','vurus','toparlanma','arama'].includes(d.state)?0:safe+t;if(safe>4&&res.time>3){res.end='kurtuldu';break}
    if(mode==='dur')__loop();else bot.step()
    if(f%300===0)await new Promise(r=>setTimeout(r))
   }
   G.keys.clear();window.__dt=0;res.tools=[...bot.tools];res.end||='süre';return res
  },[mode,i]))
  assert.deepEqual(g.errors,[])
 }finally{await g.close()}
 return out
}
// Hiç yakalanmamış oyuncu. Makası yeni almıştır; sayaç gerçek kuralla işler, Bahçıvan kendi gelir.
async function hunts(kind,n){
 const g=await start({width:320,height:200}),out=[]
 try{
  await g.js(()=>{oyun.captive.begin=()=>{};B.enabled=true});await g.js(player)
  for(let i=0;i<n;i++)out.push(await g.js(async([kind,i])=>{
   const S=G.puzzle.state,posts=B.nav.posts
   window.__draw=false;window.__dt=1/30;oyun.wound.reset();if(oyun.hide.active)oyun.hide.leave({silent:true});B.git();for(let j=0;j<60;j++)__loop()
   for(const d of Object.values(G.doors))d.set(false);if(!G.glassDoor.open)G.glassDoor.toggle();for(let j=0;j<60;j++)__loop()
   oyun.captive.count=0;Object.assign(S,{shears:false,vine:false,root:false,pressure:1});B.unut();G.keys.clear();G.at(9.42,-8.9);__loop();G.torch.toggle(true);S.shears=true;__loop();bot.reset(null);if(kind==='silahli'){for(const b of G.layout.arms.bottles)b.state='yerde';oyun.arms.give('sise');oyun.arms.give('tabanca')}
   // [x,z,bekleme]. acele: çark, vana, çekmece, kök, kilit, antre.
   const quick=[[9.6,-10.9,3],[7.6,-18.6,4],[2.8,-15,4],[1.11,-17.26,5],[1.11,-17.26,24],[.6,-8.4,.2],[1.2,3.3,3]]
   const wander=()=>{const ids=['B1','C','D','F','B2','B4','B6','B3','B5','E','A'].filter(r=>posts[r].length),r=ids[Math.floor(Math.random()*ids.length)],p=posts[r][Math.floor(Math.random()*posts[r].length)];return [...p,3+Math.random()*6]}
   const res={caught:false,since:0,time:0,chases:0,sniffs:0,hides:0,shots:0,pulled:false,where:'',log:[]};let k=0,job=kind==='acele'?quick[0]:wander(),wait=0,came=null,was='',nose=0,hid=false
   for(let f=0;f<30*480;f++){
    const d=B.durum,t=1/30;res.time+=t;if(d.home&&came===null)came=res.time
    const mark=d.state+(d.trail?':'+d.trail:'')+(oyun.hide.active?'*':'');if(mark!==was){if(d.state==='kovalama'&&!was.startsWith('kovalama'))res.chases++;was=mark;res.log.push(res.time.toFixed(0)+mark+'@'+Math.min(99,d.near).toFixed(1))}
    if(B.me.nose>nose)res.sniffs++;nose=B.me.nose;const h=oyun.hide.active;if(h&&!hid)res.hides++
    if(oyun.wound.down){res.caught=true;res.pulled=hid&&!h||h;res.where=d.room??'';break}hid=h
    if(kind!=='acele'&&came!==null&&res.time-came>300)break
    // Görüş açıkken döner, nişan alır, basar. Fişek bitince şişeyi çıkarır; savurma payı olduğundan şişeyi biraz daha bekler.
    const arms=oyun.arms;if(kind==='silahli'&&!h&&d.state==='kovalama'&&d.near<4.5&&d.sees&&(arms.rounds>0||arms.kit.want==='sise')){const s0=B.state,gun=arms.kit.want!=='sise';for(let j=0;j<8&&B.state==='kovalama';j++){G.keys.clear();G.look(d.x,1.2,d.z);__loop();res.time+=t;if(j===3)window.dispatchEvent(new MouseEvent('mousedown',{button:0}))}for(let j=0,n=gun?8:14;j<n&&B.state==='kovalama';j++){__loop();res.time+=t}if(B.state==='sersem')res.shots++;if(!arms.rounds&&arms.kit.want!=='sise')arms.key('Digit2');continue}
    const at=[job[0],job[1]],there=bot.step(at)
    if(there){wait+=t;if(wait>job[2]){wait=0;if(kind==='acele'){if(k===3)S.root=true;if(++k>=quick.length){res.where='çıkış';break}job=quick[k]}else job=wander()}}
    if(f%300===0)await new Promise(r=>setTimeout(r))
   }
   G.keys.clear();window.__dt=0;res.since=res.time-(came??res.time);return res
  },[kind,i]))
  assert.deepEqual(g.errors,[])
 }finally{await g.close()}
 return out
}
async function journey(){
 const g=await start({width:320,height:200})
 try{
  await g.js(async()=>{const {samples}=await import('/graft.js');for(const s of samples)G.puzzle.lock.collect(s)
   G.events.enabled=true;Object.assign(G.puzzle.state,{shears:true,vine:true,feed:false,drain:true,pressure:0,pins:2});G.torch.toggle(true)
   if(!G.glassDoor.open)G.glassDoor.toggle();G.doors['F-E'].set(true);G.at(2.8,-15,0)})
  await g.run(1);await g.js(player)
  const r=await g.js(async()=>{
   const S=G.puzzle.state,res={time:0,hits:0,downs:0,dead:false,log:[],done:false},press=c=>window.dispatchEvent(new KeyboardEvent('keydown',{code:c})),lift=c=>window.dispatchEvent(new KeyboardEvent('keyup',{code:c}))
   const mark=n=>res.log.push(res.time.toFixed(0)+n)
   window.__draw=false;window.__dt=1/30;bot.reset(null)
   // Üst kattaki sahne kendi sınamasında (ust-kat.mjs); burada yakalanan oyuncu sahanlıkta uyanır.
   oyun.captive.begin=()=>{B.custody().visible=false;G.at(-2.8,-4.1,Math.PI);B.free({at:[0,-8],yaw:Math.PI,route:[[-7.4,-9]]})}
   // Halkaları insan hızıyla, 1,5 saniyede bir çevirir; kapanan kilit kaldığı yerden sürer.
   // Sıradaki iş: nerede durulur, nereye bakılır, E ne kadar tutulur.
   const root=[1.11,-17.26],codes='DDDSDDDDSAAASAAA'.split('').map(c=>'Key'+c).concat('Space');let code=0,hold=0,hurt=0,down=false,last='',was=''
   const job=()=>!S.root?{n:'kök',at:root,look:[2.2,.84,-18.7],hold:2.3}:!S.unlocked?{n:'kilit',at:root,look:[2.2,.62,-18.7]}:!S.key?{n:'anahtar',at:root,look:[2.2,.62,-18.7]}:!S.turned?{n:'antre',at:[1.2,3.45],look:[1.32,1.45,4.9]}:{n:'çıkış',at:[.35,3.5],look:[.35,1.45,4.95]}
   for(let f=0;f<30*900&&!G.pos.ended;f++){
    res.time+=1/30;const j=job(),d=B.durum;if(j.n!==last){last=j.n;mark('·'+j.n);if(hold)lift('KeyE');hold=0}
    if(d.state!==was&&['giris','kovalama','arama','cekilme'].includes(d.state))mark(d.state);was=d.state
    if(d.hurt>hurt)res.hits++;hurt=d.hurt;if(oyun.wound.down&&!down){if(res.downs++)res.dead=true;mark(res.dead?'ÖLDÜ':'DARBE')}
    if(down&&!oyun.wound.down)bot.reset(null);down=oyun.wound.down
    if(f%240===0)await new Promise(r=>setTimeout(r))
    if(S.turned&&!oyun.secim.chosen)oyun.secim.sec('hala')
    if(down){__loop();continue}
    if(G.puzzle.lock.active){if(f%45===0)press(codes[code++%codes.length]);__loop();continue}
    if(!bot.step(j.at)){if(hold){lift('KeyE');hold=0}continue}
    // Işın kameranın çizilen son yerinden çıkar: bakarken kareler çizilir.
    window.__draw=true;G.look(...j.look);__loop();G.look(...j.look);__loop();window.__draw=false;res.time+=2/30
    if(!hold){if(G.act.current){press('KeyE');hold=j.hold?1:0;if(!hold){lift('KeyE');for(let i=0;i<30;i++)__loop();res.time+=1}}}
    else if((hold+=1/10)>j.hold+1){lift('KeyE');hold=0}
   }
   window.__dt=0;res.done=G.pos.ended&&!res.dead;if(!res.done)res.log.push(JSON.stringify([G.pos,G.act.current?.label(),G.glassDoor.t,B.durum,oyun.hide.active,hold,last,[...G.keys]]));return res
  });assert.deepEqual(g.errors,[]);return r
 }finally{await g.close()}
}
try{for(const [name,part] of Object.entries(PARTS))if(re.test(name)){const t=Date.now();await part();console.log(name,((Date.now()-t)/1000).toFixed(0)+' sn')}}finally{await box?.close()}
