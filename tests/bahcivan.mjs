// Bahçıvan'ın sınaması: node tests/bahcivan.mjs [bölüm süzgeci]
// Bölümler: saat, duyu, yol, kose, saklan, darbe, yem, yonetmen, final, performans, oyun [oyun sayısı], denge [deneme sayısı]
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'
const re=new RegExp(process.argv[2]??'.')
const ONLY=process.argv[3]?+process.argv[3]:0
async function start(o={}){
 const g=await open({hash:'#isikli',dir:'tmp/bahcivan',width:960,height:600,...o})
 await g.js(()=>{
  G.start();G.events.enabled=false;window.B=oyun.bahce
  // Oyuncuyu gözden uzak, sessiz bir yere koyar; adamı verilen yere.
  window.sahne=(p,b,s='devriye')=>{if(oyun.hide.active)oyun.hide.leave({silent:true});oyun.wound.reset();G.keys.clear();G.at(...p);B.koy(...b,s);B.mind.heard.length=0;B.mind.calm=0;B.mind.beam=9}
 });await g.run(.5)
 const S=()=>g.js(()=>B.durum),heard=n=>g.js(n=>G.sound.heard.includes(n),n)
 const wait=async(f,limit=60,step=.25)=>{for(let t=0;t<limit;t+=step){if(await g.js(f))return t;await g.run(step)}return null}
 return {...g,S,heard,wait}
}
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
   for(const [s,shut] of [[1.2,true],[3.3,true],[3.3,false]]){const o=await tour(s,shut);console.log('tur',s,'m/sn',o.legs,'yol',o.frames,'kare');assert.deepEqual([o.late,o.inside],[[],[]])}
   // Kapıyı açması 1,2-1,7 sn alır ve kapalıyken görüşü keser.
   const doors={'A-D':[[2.6,1.5],[5.4,1.6]],'F-C':[[7.4,-10.6],[7.4,-14]],'F-E':[[5.6,-16.26],[2.6,-16.2]]},gaps={}
   for(const [id,[a,b]] of Object.entries(doors)){
    const leg=open=>js(async([id,a,b,open])=>{G.doors[id].set(open);window.__draw=false;window.__dt=1/60;__loop();B.koy(...a,Math.atan2(b[0]-a[0],b[1]-a[1]),'dur');B.mind.grace=1e9;B.me.fast=true;B.go(...b,3.2);window.__draw=false;window.__dt=1/60;let t=0;while(B.me.i<(B.me.path?.length??0)&&t<9){B.mind.grace=1e9;__loop();t+=1/60}window.__dt=0;return t},[id,a,b,open])
    gaps[id]=+(await leg(false)-await leg(true)).toFixed(2)
   }
   console.log('kapı gecikmesi',gaps);assert.ok(Object.values(gaps).every(v=>v>1.1&&v<2),'Kapı gecikmesi')
   // Ayakları kaymaz: basan tabanın dünyadaki yeri, düz yürüyüşte oynamaz.
   const slip=await js(async()=>{
    const out={};window.__draw=false;window.__dt=1/60
    for(const v of [1.2,1.9,3.3]){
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
   await js(()=>{sahne([1,-9,0],[1,-11.5,0],'kovalama');B.mind.last=[1,-9]});await run(3);assert.equal(await js(()=>B.hurt),1,'İlk kovalamada dondu')
   const r=await js(async()=>{
    const {roomAt}=await import('/gardener-nav.js'),N=B.nav,ok=new Set(['14,-80']),todo=[[14,-80]]
    while(todo.length){const [i,j]=todo.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,v=j+b,k=u+','+v;if(!ok.has(k)&&G.clear(u/10,v/10)&&G.clear(i/10+a/20,j/10+b/20)){ok.add(k);todo.push([u,v])}}}
    const bad=[];let n=0,worst=0;for(const k of ok){const [i,j]=k.split(',').map(Number),x=i/10,z=j/10,r=roomAt(x,z);if(!r||x<-2.15&&z>-4.6||!N.fits(x,z))continue
     n++;const p=N.path(1.4,-8,x,z,{reach:2.4}),e=p?.pts.at(-1),d=e?Math.hypot(e[0]-x,e[1]-z):9;worst=Math.max(worst,d);if(d>1.1)bad.push([r,x,z,+d.toFixed(2)])}
    return {n,worst,bad}
   });assert.deepEqual(r.bad.slice(0,8),[],'Ulaşamadığı köşe');console.log('köşeler tamam',r.n,'nokta, en uzak',r.worst.toFixed(2),'m')
   for(const p of [[-10.2,-26.4],[-5.1,-26.4],[-4.8,-14.4],[4.5,-4.5]]){
    // Onu gören biri olarak en yakın bağlı yere konur: köşeye girip vurmalı.
    await js(p=>{const q=B.nav.near(p[0]+(p[0]<-8?1.6:p[0]>0?1:-1.6),p[1]+1.6,2);B.git();sahne([...p,0],[...q,0],'kovalama');B.mind.last=[...p];B.mind.lost=0;B.mind.plan=0;B.mind.meter=1},p)
    const t=await g.wait(()=>B.hurt>0,14,.25);assert.ok(t!==null,'Köşede dokunulmaz: '+p+' '+JSON.stringify(await g.S()))
   }
   assert.deepEqual(g.errors,[]);console.log('köşeler tamam')
  }finally{await g.close()}
 },
 async saklan(){
  const g=await start(),{js,run,key,S}=g
  try{
   const aims={D:[6.6,.1,6.6,.3,1.75],B1:[1.9,-11.05,3,.4,-11.1],F:[10.4,-16,10.6,.7,-14.8],E:[-3,-15.8,-3.3,.7,-14.2]}
   await js(()=>{B.enabled=false;G.torch.toggle(true)})
   for(const [id,a] of Object.entries(aims)){
    // E ile girilir, fener söner, yürünmez, bakış dardır; E ile çıkılır, fener geri gelir.
    await js(a=>{G.at(a[0],a[1]);G.look(...a.slice(2))},a);await run(.1);await js(a=>G.look(...a.slice(2)),a);await run(.1)
    assert.match(await js(()=>G.act.current?.label()??''),/saklan/i,id);await key('KeyE');await run(1)
    assert.ok(await js(()=>oyun.hide.settled&&!G.torch.on&&G.cam.position.y<.6),id+' yere inmedi');await js(()=>{G.keys.add('KeyW')});const p=await js(()=>G.pos);await run(1);await js(()=>{G.keys.clear();G.at(G.pos.x,G.pos.z,G.pos.yaw+2,1)});await run(.1)
    const q=await js(()=>G.pos);assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.01,'Saklanırken yürüdü');assert.ok(Math.abs(Math.sin(q.yaw-await js(()=>oyun.hide.spot.yaw)))<=.66&&Math.cos(q.yaw-await js(()=>oyun.hide.spot.yaw))>.7&&q.pitch<.45,'Bakış serbest kaldı')
    await key('KeyF');await run(.1);assert.equal(await js(()=>G.torch.on),false)
    assert.match(await js(()=>document.querySelector('#act').textContent),/Çık/);await key('KeyE');await run(.8)
    assert.ok(await js(()=>!oyun.hide.active&&G.torch.on&&G.clear(G.pos.x,G.pos.z)),id+' çıkışı');assert.ok((await js(()=>G.cam.position.y))>1.3)
   }
   // Görmediyse bulamaz: dibinden geçer, oyuncu çizmelerini görür.
   await js(()=>{sahne([6.5,1.2,Math.PI],[8.7,-4.4,.6],'dur');B.mind.grace=0;oyun.hide.enter(oyun.hide.spots[0]);B.mind.meter=0});await run(1);let near=9
   for(let i=0;i<4;i++){await js(()=>{B.stop();B.mind.check=null;B.koy(8.4,-3.4,0,'devriye');B.mind.queue=[[6.5,1.02],[8.2,.6]];B.mind.dwell=0});for(let k=0;k<11;k++){await run(1);const d=await S();near=Math.min(near,d.near);assert.ok(d.state!=='kovalama'&&!d.hurt,'Görmeden buldu')}}
   assert.ok(near<1.6,'Dibine gelmedi '+near)
   // Girerken gördüyse eğilir, kancayla çeker: tek darbe, dışarıda ve yürünür yerde.
   await js(()=>{sahne([6.5,1.0,Math.PI],[7.4,-3.4,0],'kovalama');B.mind.last=[6.5,1];B.mind.sees=true;B.mind.lost=0});await run(.1);await js(()=>oyun.hide.enter(oyun.hide.spots[0]));let bend=0,t=0
   for(;t<12&&!(await S()).hurt;t+=.25){await run(.25);bend=Math.max(bend,await js(()=>B.me.bend))}
   assert.ok(bend>.8,'Eğilmedi');assert.ok(await g.heard('bahce-sakli-1'));await run(.6);assert.ok(await js(()=>!oyun.hide.active&&G.clear(G.pos.x,G.pos.z)));assert.equal((await S()).state,'toparlanma');console.log('görerek yakaladı',t.toFixed(1),'sn')
   // Ararken bakabilir; o sırada çıkıp kaçana darbe inmez.
   await js(()=>{sahne([1.9,-11.05,1.57],[-2,-7,0],'dur');oyun.hide.enter(oyun.hide.spots[1])});await run(1);await js(()=>{B.koy(-1.4,-9.4,2,'arama');B.mind.check=oyun.hide.spots[1];B.mind.said=false;B.mind.dwell=0;B.mind.points=[]})
   await g.wait(()=>G.sound.heard.filter(n=>n==='bahce-sakli-1').length>1,12,.1);await key('KeyE');await run(.7);assert.ok(!oyunHurt(await S()));assert.equal(await js(()=>oyun.hide.active),false)
   assert.deepEqual(g.errors,[]);console.log('saklanma tamam')
  }finally{await g.close()}
 },
 async darbe(){
  const g=await start(),{js,run,key,S}=g
  try{
   await js(()=>{B.enabled=false;G.torch.toggle(true)})
   // Hazırlık: isabetten önce en az 0,65 sn görünür hamle. Duran oyuncu vurulur, bir kez.
   await js(()=>sahne([7.4,-6.4,0],[7.4,-11,0],'devriye'));let begin=null,hit=null,t=0
   for(;t<9&&hit===null;t+=1/30){await run(1/30);const d=await S();if(d.state==='vurus'&&begin===null)begin=t;if(d.hurt&&hit===null)hit=t}
   console.log('hazırlık',(hit-begin).toFixed(2),'sn');assert.ok(hit-begin>=.65&&hit-begin<1.1)
   assert.ok(await js(()=>G.torch.level>0));await run(.1);assert.ok(await js(()=>G.torch.light.intensity<200),'Işık çekilmedi')
   // Toparlanırken 2,5 sn vurmaz ve yolu açar.
   await run(2);let d=await S();assert.ok(['toparlanma','vurus'].includes(d.state)&&d.hurt===1);
   // Toparlanırken gözden kaybolanın yeni yerini bilmez.
   await js(()=>{G.torch.toggle(false);G.at(-10.2,-20.7,0)});await g.wait(()=>B.state==='arama',6,.1);assert.ok(await js(()=>B.state==='arama'&&Math.hypot(B.mind.last[0]-7.4,B.mind.last[1]+6.4)<1.5),'Görmeden yerini bildi');await js(()=>G.torch.toggle(true))
   // Yara yavaşlatmaz.
   await js(()=>{B.git();G.at(0,3,0);oyun.wound.update(0)});const pace=async()=>{await js(()=>{G.at(0,4,0);G.keys.add('KeyW')});await run(2);const z=await js(()=>G.pos.z);await js(()=>G.keys.clear());return 4-z};const w=await pace()
   assert.ok(await g.heard('yara-nefes-1'),'Ağır nefes');await js(()=>oyun.wound.reset());assert.ok(Math.abs(w-await pace())<.05,'Yara yavaşlattı')
   // Hazırlıkta koşarak açılan oyuncuyu ıskalar.
   await js(()=>{sahne([7.4,-9.6,0],[7.4,-11.2,0],'dur');B.mind.grace=0;B.mind.sees=true;B.strike();G.keys.add('KeyW');G.keys.add('ShiftLeft')});await run(1);await js(()=>G.keys.clear());assert.equal((await S()).hurt,0,'Kaçana isabet etti')
   // İğne: yalnız yaralıyken, basılı tutunca, bir kez.
   const find=async()=>{for(let i=0;i<2;i++){await js(()=>{B.git();G.at(5.6,-3.2);G.look(5.6,.89,-4.19)});await run(.1)}return js(()=>G.act.current?.label())}
   assert.equal(await find(),'Şırıngayı kontrol et');await key('KeyE',.1);assert.equal(await js(()=>oyun.wound.healed),false)
   await js(()=>oyun.wound.hit(0));await run(1);assert.equal(await find(),'İğneyi vur');await run(.05);await key('KeyE',1);await run(.1);assert.equal((await S()).hurt,1,'Yarıda bırakılan iğne tükendi');assert.equal(await find(),'İğneyi vur');await run(.05);await key('KeyE',2.7);await run(.1);assert.equal((await S()).hurt,0,'İğne iyileştirmedi');assert.ok(await g.heard('igne-vur'))
   await js(()=>oyun.wound.hit(0));await run(1);assert.equal(await find(),'Şırıngayı kontrol et','İkinci iğne yok')
   // Yaralıyken ikinci darbe: karanlık, söz, antrede uyanış. İlerleme durur, saat yeniden kurulur.
   await js(()=>{B.enabled=true;Object.assign(G.puzzle.state,{shears:true,vine:true,pins:1});sahne([7.4,-6.4,0],[7.4,-9,0],'devriye');oyun.wound.hit(0)});await g.wait(()=>oyun.wound.down,9,.1);assert.ok(await js(()=>oyun.wound.down),'Ölüm başlamadı')
   await run(1.6);assert.match(await js(()=>document.querySelector('#yara b').textContent),/Yaralıyken tekrar yakalandın/);await run(3.6);d=await S();const p=await js(()=>G.pos)
   assert.deepEqual([d.home,d.hurt,p.room,Math.hypot(p.x-.38,p.z-3.82)<.2],[false,0,'A',true]);assert.ok(d.left>290,'Saat '+d.left);assert.deepEqual(await js(()=>[G.puzzle.state.shears,G.puzzle.state.vine,G.puzzle.state.pins]),[true,true,1])
   await run(2);assert.equal(await js(()=>document.querySelector('#yara b').style.opacity),'0');await js(()=>G.keys.add('KeyW'));await run(.5);await js(()=>G.keys.clear());assert.ok(await js(()=>G.pos.z<3.6),'Uyanınca yürünür')
   // Kilit ekranı: yaklaşınca kapanır, hemen vurulmaz.
   await js(()=>{B.git();sahne([1.11,-17.26,-.8],[2.6,-13.6,3.14],'devriye');G.puzzle.lock.show()});await g.wait(()=>!G.puzzle.lock.active,8,.05);assert.equal(await js(()=>G.puzzle.lock.active),false,'Kilit açık kaldı');await run(1);d=await S();assert.equal(d.hurt,0,'Ekran kapanır kapanmaz vurdu')
   assert.deepEqual(g.errors,[]);console.log('darbe, iğne ve uyanış tamam')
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
   await run(2);assert.ok(await js(()=>B.durum.visible&&B.me.prune===1&&!B.home));await js(()=>G.at(-5.1,-16.4,-1.57));let look=0;for(let i=0;i<14;i++){await run(.25);look=Math.max(look,Math.abs((await S()).look))}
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
  const [bot,idle]=await Promise.all([trials('bot',n),trials('dur',Math.ceil(n/3))])
  const rate=(l,f)=>Math.round(100*l.filter(f).length/l.length)
  const out={denemeler:n,'darbesiz kurtulan %':rate(bot,r=>!r.hits),'ölmeden kurtulan %':rate(bot,r=>!r.dead),'duran yakalanan %':rate(idle,r=>r.hits>0),'duran ölen %':rate(idle,r=>r.dead),'ortalama kovalama sn':+(bot.reduce((a,r)=>a+r.chase,0)/n).toFixed(1),araçlar:bot.reduce((a,r)=>{for(const k of r.tools)a[k]=(a[k]??0)+1;return a},{})}
  console.log(out);console.log(bot.map(r=>r.from+'→'+r.end+(r.hits?' ×'+r.hits:'')+' '+r.time.toFixed(0)).join(' | '))
  if(process.env.IZ)for(const r of [...bot,...idle])console.log(r.from,r.end,r.log.join(' '))
  assert.ok(out['ölmeden kurtulan %']>=80);assert.ok(out['darbesiz kurtulan %']>=60);assert.equal(out['duran yakalanan %'],100)
 }
}
// Kökten çıkışa kadar gerçekten yürüyen oyuncu. Güvendeyken işine bakar, görülünce kaçar.
PARTS.oyun=async()=>{
 const all=await Promise.all(Array.from({length:ONLY||3},()=>journey()))
 for(const r of all)console.log(r.done?'çıktı':'KALDI',r.time.toFixed(0)+' sn, darbe '+r.hits+', ölüm '+r.deaths,r.log.join(' '))
 assert.ok(all.every(r=>r.done),'Oyun bitmedi')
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
    // Eğilip bakmaya geldiğini duyarsa fırlar; sesler uzaklaşınca çıkar.
    if(d.check===oyun.hide.spot?.id&&close<2.4&&Math.random()<.05||d.state==='kovalama'&&close<3&&hidden>1&&oyun.hide.spot&&B.mind.spot||target&&hidden>7&&(close>7||!d.home))oyun.hide.leave()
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
   window.__draw=false;window.__dt=1/30;B.git();while(oyun.wound.down)__loop();for(let j=0;j<60;j++)__loop()
   for(const d of Object.values(G.doors))d.set(Math.random()<.5);if(!G.glassDoor.open)G.glassDoor.toggle()
   // Aynı odada, 4-7 m uzakta ve görüş hattında yakalanır.
   let p,q;for(let k=0;k<400;k++){const a=nav.posts[id],b=[...nav.posts[id],...Object.values(nav.posts).flat()];p=a[Math.floor(Math.random()*a.length)];q=b[Math.floor(Math.random()*b.length)];const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d>3.6&&d<7.5&&nav.sight(...p,...q)===1&&nav.path(...p,...q)?.len<9)break}
   if(oyun.hide.active)oyun.hide.leave({silent:true});oyun.wound.reset();G.keys.clear();G.torch.toggle(true)
   G.at(...p,Math.atan2(p[0]-q[0],p[1]-q[1]));B.koy(...q,Math.atan2(p[0]-q[0],p[1]-q[1]),'devriye');B.visits=1;B.mind.meter=.9;B.mind.dwell=9;bot.reset([...q])
   const res={from:id,hits:0,dead:false,chase:0,time:0,end:'',log:[]};let safe=0,hurt=0,was=''
   for(let f=0;f<30*90;f++){
    const d=B.durum,t=1/30;res.time+=t
    if(d.state==='kovalama'||d.state==='vurus')res.chase+=t
    const mark=d.state+(oyun.hide.active?'*':'');if(mark!==was){was=mark;res.log.push(res.time.toFixed(0)+mark+(d.kind?':'+d.kind:'')+'@'+d.near.toFixed(1))}
    if(d.hurt>hurt)res.hits++;hurt=d.hurt
    if(oyun.wound.down){res.dead=true;res.hits++;break}
    safe=['kovalama','vurus','toparlanma','arama'].includes(d.state)?0:safe+t;if(safe>4&&res.time>3){res.end='kurtuldu';break}
    if(mode==='dur')__loop();else bot.step()
    if(f%300===0)await new Promise(r=>setTimeout(r))
   }
   G.keys.clear();window.__dt=0;res.tools=[...bot.tools];res.end||=res.dead?'öldü':'süre';return res
  },[mode,i]))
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
   const S=G.puzzle.state,res={time:0,hits:0,deaths:0,log:[],done:false},press=c=>window.dispatchEvent(new KeyboardEvent('keydown',{code:c})),lift=c=>window.dispatchEvent(new KeyboardEvent('keyup',{code:c}))
   const mark=n=>res.log.push(res.time.toFixed(0)+n)
   window.__draw=false;window.__dt=1/30;bot.reset(null)
   // Halkaları insan hızıyla, 1,5 saniyede bir çevirir; kapanan kilit kaldığı yerden sürer.
   // Sıradaki iş: nerede durulur, nereye bakılır, E ne kadar tutulur.
   const root=[1.11,-17.26],codes='DDDSDDDDSAAASAAA'.split('').map(c=>'Key'+c).concat('Space');let code=0,hold=0,hurt=0,down=false,last='',was=''
   const job=()=>!S.root?{n:'kök',at:root,look:[2.2,.84,-18.7],hold:2.3}:!S.unlocked?{n:'kilit',at:root,look:[2.2,.62,-18.7]}:!S.key?{n:'anahtar',at:root,look:[2.2,.62,-18.7]}:!S.turned?{n:'antre',at:[1.2,3.45],look:[1.32,1.45,4.9]}:{n:'çıkış',at:[.35,3.5],look:[.35,1.45,4.95]}
   for(let f=0;f<30*600&&!G.pos.ended;f++){
    res.time+=1/30;const j=job(),d=B.durum;if(j.n!==last){last=j.n;mark('·'+j.n);if(hold)lift('KeyE');hold=0}
    if(d.state!==was&&['giris','kovalama','arama','cekilme'].includes(d.state))mark(d.state);was=d.state
    if(d.hurt>hurt)res.hits++;hurt=d.hurt;if(oyun.wound.down&&!down){res.deaths++;mark('ÖLÜM')}
    if(down&&!oyun.wound.down)bot.reset(null);down=oyun.wound.down
    if(f%240===0)await new Promise(r=>setTimeout(r))
    if(down){__loop();continue}
    if(G.puzzle.lock.active){if(f%45===0)press(codes[code++%codes.length]);__loop();continue}
    if(!bot.step(j.at)){if(hold){lift('KeyE');hold=0}continue}
    // Işın kameranın çizilen son yerinden çıkar: bakarken kareler çizilir.
    window.__draw=true;G.look(...j.look);__loop();G.look(...j.look);__loop();window.__draw=false;res.time+=2/30
    if(!hold){if(G.act.current){press('KeyE');hold=j.hold?1:0;if(!hold){lift('KeyE');for(let i=0;i<30;i++)__loop();res.time+=1}}}
    else if((hold+=1/10)>j.hold+1){lift('KeyE');hold=0}
   }
   window.__dt=0;res.done=G.pos.ended;if(!res.done)res.log.push(JSON.stringify([G.pos,G.act.current?.label(),G.glassDoor.t,B.durum,oyun.hide.active,hold,last,[...G.keys]]));return res
  });assert.deepEqual(g.errors,[]);return r
 }finally{await g.close()}
}
for(const [name,part] of Object.entries(PARTS))if(re.test(name)){const t=Date.now();await part();console.log(name,((Date.now()-t)/1000).toFixed(0)+' sn')}
