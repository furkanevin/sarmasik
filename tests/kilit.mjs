// Tam ekran sayı kilidi (tambur.js): alet kutusu ve üst kattaki anahtar dolabı: node tests/kilit.mjs [bölüm süzgeci]
// Bölümler: klavye, secili, tekerlek, bahcivan, dolap, sigar. Hepsi tek açılışta sırayla.
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'
const re=new RegExp(process.argv[2]??'.'),CODE=[7,2,9,3]
const g=await open({hash:'#isikli',dir:'tmp/kilit',width:1280,height:720}),{js,run,key}=g
const wheel=dy=>js(dy=>window.dispatchEvent(new WheelEvent('wheel',{deltaY:dy})),dy),lock=()=>js(()=>G.puzzle.lock.active),dials=()=>js(()=>G.puzzle.drums.map(d=>d.value))
const wait=async(f,limit=20,step=.1)=>{for(let t=0;t<limit;t+=step){if(await js(f))return t;await run(step)}return null}
// Kutunun önünde durur, tek ve büyük hedefi E ile açar.
const face=async()=>{await js(()=>{G.at(9.42,-8.9);G.look(10.2,1.02,-8.9)});await run(.1);await js(()=>G.look(10.2,1.02,-8.9));await run(.1);return js(()=>G.act.current?.label())}
const show=async()=>{assert.equal(await face(),'Kilidi incele');await key('KeyE');await run(.7);assert.ok(await lock(),'Yakın plan açılmadı')}
const fresh=()=>js(()=>{G.puzzle.lock.close();for(const [i,d] of G.puzzle.drums.entries()){d.set(0);G.puzzle.state.code[i]=0}G.puzzle.state.pins=0;for(const p of [oyun.bahce])p.git()})
await js(()=>{G.start();G.events.enabled=false;window.B=oyun.bahce;window.C=oyun.captive;B.enabled=false;C.count=1;G.torch.toggle(true)});await run(.5)
// Yakın plandaki tamburlar: öne çıkış (mm), şeridin parlaklığı, halkanın sıcaklığı ve iki halkanın kameradan görünüp görünmediği.
const row=()=>js(()=>{
 const s=oyun.izler.stage.lock.spec,T=G.T,nodes=[];s.frame.updateWorldMatrix(true,true);s.frame.traverse(o=>{if(o.userData.tambur)nodes.push(o)})
 const c=G.cam.getWorldPosition(new T.Vector3()),face=s.frame.localToWorld(new T.Vector3(...s.eye)).sub(s.frame.localToWorld(new T.Vector3(...s.look))).setY(0).normalize()
 const list=[];s.frame.traverse(o=>{if(!o.isMesh)return;for(let p=o;p;p=p.parent)if(!p.visible)return;list.push(o)})
 return s.drums.map(({at})=>{
  const p=s.frame.localToWorld(new T.Vector3(...at)),w=o=>o.getWorldPosition(new T.Vector3()),n=nodes.reduce((a,b)=>w(b).distanceTo(p)<w(a).distanceTo(p)?b:a),k=n.getWorldScale(new T.Vector3()).x,axis=new T.Vector3(0,0,1).transformDirection(n.matrixWorld)
  const seen=[-1,1].map(e=>{const q=w(n).addScaledVector(axis,e*.0325*k).addScaledVector(face,.0635*k*Math.cos(.45));q.y+=.0635*k*Math.sin(.45);const d=q.distanceTo(c),r=new T.Raycaster(c,q.clone().sub(c).normalize(),.02,d-.003);return !r.intersectObjects(list,false).some(h=>h.object!==n&&h.object.parent!==n)})
  return {on:+(w(n).dot(face)*1000).toFixed(2),ton:+n.children[0].material.color.r.toFixed(3),ember:+n.material.emissive.r.toFixed(3),seen}})
})
// Dört tambur da iki halkasıyla görünür; yalnız seçilen öndedir, aydınlıktır, sıcaktır. Bırakınca hepsi eski hâline döner.
async function chosen(name,n=4){
 for(let i=0;i<n;i++){
  await run(1);const r=await row();assert.equal(r.length,n);assert.ok(r.every(d=>d.seen[0]&&d.seen[1]),name+': halka örtülü '+JSON.stringify(r.map(d=>d.seen)));
  for(const [j,d] of r.entries())if(j!==i)assert.ok(r[i].on>d.on+2.5&&d.ton<r[i].ton*.62&&r[i].ember>d.ember+.02,name+': seçili tambur belli değil '+JSON.stringify(r))
  await run(.1,{draw:true});await g.shot(name+'-secili-'+(i+1));await key('KeyD')
 }
}
const PARTS={
 async klavye(){
  // Tarif ilk açılışta günlüğe düşer; kamera kilidin önüne gelir, fare bakışı oynatmaz, yürünmez.
  await show();assert.match(await js(()=>G.hint),/Dört kadran, her biri başka malzemeden/);assert.equal(await js(()=>document.querySelectorAll('#notes .clocks figure').length),4)
  await run(.6);const cam=()=>js(()=>[...G.cam.position.toArray(),G.cam.fov].map(v=>+v.toFixed(2))),a=await cam();assert.ok(a[0]>9.5&&a[3]<48,'Kamera yaklaşmadı '+a)
  await js(()=>{window.dispatchEvent(new MouseEvent('mousemove',{movementX:300,movementY:120}));onmousemove({movementX:300,movementY:120});G.keys.add('KeyW')});const p=await js(()=>G.pos);await run(.5);await js(()=>G.keys.clear());const q=await js(()=>G.pos);assert.deepEqual([q.x,q.z,q.yaw,q.pitch],[p.x,p.z,p.yaw,p.pitch],'Kilit açıkken oyuncu kımıldadı')
  assert.equal(await js(()=>G.act.current),null);assert.ok(await js(()=>document.querySelector('#tambur').classList.contains('on')))
  // W ileri, S geri sayar; A ve D seçimi iki uçtan döner.
  await key('KeyW');assert.deepEqual(await dials(),[1,0,0,0]);await key('KeyS');await key('KeyS');assert.deepEqual(await dials(),[9,0,0,0]);await key('KeyA');await key('ArrowUp');assert.deepEqual(await dials(),[9,0,0,1]);await key('ArrowDown');await key('KeyD');await key('KeyW');assert.deepEqual(await dials(),[0,0,0,0])
  // Dört tambur ekranın yarısından fazlasını kaplar, oklar seçili tamburun üstünde ve altındadır.
  await run(.5);const wide=await js(()=>{const at=z=>{const v=new G.T.Vector3(10.123,1,z).project(G.cam);return G.fx.unwarp(v.x,v.y)[0]};return (at(-8.67)-at(-9.13))/2});console.log('  tamburların eni ekranın %',Math.round(wide*100));assert.ok(wide>.5,'Tamburlar küçük')
  const mark=await js(()=>[...document.querySelectorAll('#tambur i')].map(e=>e.getBoundingClientRect()).map(r=>[r.x+r.width/2,r.y+r.height/2,innerWidth,innerHeight]));assert.ok(mark[0][1]<mark[1][1]-150&&Math.abs(mark[0][0]-mark[1][0])<20&&mark[0][0]<mark[0][2]*.36,'Oklar yerinde değil '+JSON.stringify(mark))
  // Yanlış dizide açılmaz; doğru rakamın üstünden geçen tambur da açmaz.
  const dial=async code=>{for(let i=0;i<4;i++){const at=(await dials())[i];for(let k=0;k<(code[i]-at+10)%10;k++)await key('KeyW');await key('KeyD')}}
  await dial([7,2,9,5]);await run(1.5);assert.deepEqual([await lock(),await js(()=>G.puzzle.state.pins)],[true,0],'Yanlış dizide açıldı')
  // E bırakır, tamburlar kaldığı yerde durur, bakış geri gelir.
  await key('KeyE');await run(.8);assert.equal(await lock(),false);assert.deepEqual(await dials(),[7,2,9,5]);assert.ok(await js(()=>G.cam.position.x<9.5&&G.cam.fov>76),'Kamera geri dönmedi')
  await show();await key('KeyA');await key('KeyS');await key('KeyS');assert.deepEqual(await dials(),CODE);await run(.2);assert.ok(await lock(),'Kısa an yok');await run(1.6)
  assert.deepEqual([await lock(),await js(()=>G.puzzle.state.pins)],[false,1],'Doğru dizide açılmadı');assert.ok(await js(()=>G.sound.heard.includes('tambur-ac')&&G.sound.heard.includes('tambur-tik')));await js(()=>{G.at(9.58,-8.9);G.look(10.45,1.02,-8.9)});await run(.1);await js(()=>G.look(10.45,1.02,-8.9));await run(.1);assert.equal(await js(()=>G.act.current?.label()),'Al');console.log('  klavye tamam')
 },
 async secili(){
  await fresh();await show();await chosen('kutu');const spec=await js(()=>{window.S0=oyun.izler.stage.lock.spec;return true});assert.ok(spec);await key('KeyE');await run(1)
  // Bırakılınca renk, yer ve sıcaklık tamburlarda kalmaz.
  const r=await js(()=>{const out=[];S0.frame.traverse(o=>{if(o.userData.tambur)out.push([o.position.x,o.children[0].material.color.r,o.material.emissive.r].map(v=>+v.toFixed(4)).join())});return out});assert.equal(new Set(r).size,1,'Kapanan kilitte iz kaldı '+r)
  // Üç tamburlu bir kilit de aynı kurala uyar.
  await js(()=>oyun.izler.stage.lock.open({...S0,drums:S0.drums.slice(0,3),spin(){},solved:()=>false,done(){}}));await run(1);await chosen('uclu',3);await key('KeyE');await run(1);assert.equal(await lock(),false);console.log('  seçili tambur dörtlü ve üçlü dizide belli')
 },
 async tekerlek(){
  await fresh();await show();for(let i=0;i<4;i++){for(let k=0;k<CODE[i];k++)await wheel(-100);if(i<3)await key('KeyD')}
  assert.deepEqual(await dials(),CODE);await wheel(100);assert.equal((await dials())[3],2);await run(1);assert.ok(await lock(),'Çevrilen tambur açtı');for(let i=0;i<2;i++)await wheel(-25);assert.equal((await dials())[3],3,'Küçük tekerlek adımları birikmedi');await run(1.6);assert.deepEqual([await lock(),await js(()=>G.puzzle.state.pins)],[false,1])
  // Yan yana günlük: J açar, oklar günlüğe kalır, WASD kilide; E önce günlüğü kapatır.
  await fresh();await show();await key('KeyJ');await run(.8);assert.ok(await js(()=>G.notes.open));await key('ArrowUp');assert.deepEqual(await dials(),[0,0,0,0]);await key('KeyW');assert.deepEqual(await dials(),[1,0,0,0])
  const side=await js(()=>{const v=new G.T.Vector3(10.123,1,-8.9).project(G.cam),n=document.querySelector('#notes').getBoundingClientRect();return [(G.fx.unwarp(v.x,v.y)[0]*.5+.5)*innerWidth,n.right]});assert.ok(side[0]>side[1]+80,'Günlük kilidi örtüyor '+side)
  await key('KeyE');assert.deepEqual([await js(()=>G.notes.open),await lock()],[false,true]);await key('KeyE');assert.equal(await lock(),false);console.log('  tekerlek ve günlük tamam')
 },
 async bahcivan(){
  // Saat aşı kilidindeki gibi durur; evdeyse ve yaklaşırsa ekran kapanır, hemen vurmaz.
  await fresh();await show();await js(()=>{B.enabled=true;B.left=100});await run(.2);const a=await js(()=>B.durum.left);await run(4);assert.equal(await js(()=>B.durum.left),a,'Kilit saati durdurmuyor');await js(()=>{B.enabled=false})
  await js(()=>{oyun.wound.reset();B.koy(7.4,-5.2,Math.PI,'devriye')});const t=await wait(()=>!G.puzzle.lock.active,8,.05);assert.ok(t!==null,'Bahçıvan gelince kapanmadı');await run(1);assert.equal(await js(()=>B.hurt),0,'Ekran kapanır kapanmaz vurdu');await js(()=>B.git())
  // Duraklatmada da kapanır.
  await show();await js(()=>G.puzzle.lock.close());await run(.6);assert.equal(await lock(),false);console.log('  Bahçıvan gelince',t.toFixed(1),'sn içinde kapandı')
 },
 async dolap(){
  await fresh();await js(()=>{oyun.wound.reset();G.at(7.4,-6.4);B.koy(7.4,-8.2,0,'dur');C.begin()});let t=0
  while(t<120&&await js(()=>{const d=C.durum;if(d.pose==='bagli'&&d.rope<1&&!d.watched&&!d.tight)G.keys.add('KeyE');else G.keys.delete('KeyE');return !d.gone})){await run(.2,{dt:1/20});t+=.2}
  await js(()=>G.keys.clear());await key('KeyE',.1);await run(1.6)
  const at=async()=>{await js(()=>{G.at(-1.72,-5.95);G.look(-1.72,4.07,-5.4)});await run(.1);await js(()=>G.look(-1.72,4.07,-5.4));await run(.1);return js(()=>G.act.current?.label())}
  assert.equal(await at(),'Kilidi incele');await key('KeyE');await run(.8);assert.ok(await lock());const code=await js(()=>C.durum.code);await chosen('dolap')
  // Tekerlekle dizilir; anahtar görünür, süre bu sırada işler.
  for(let i=0;i<4;i++){for(let k=0;k<code[i];k++)await wheel(-100);if(i<3)await key('KeyD')}await run(1.8);assert.deepEqual([await lock(),await js(()=>C.cab.open)],[false,true]);await run(1);await js(()=>{G.at(-1.72,-5.95);G.look(-1.77,4.3,-5.33)});await run(.1);await js(()=>G.look(-1.77,4.3,-5.33));await run(.1);assert.equal(await js(()=>G.act.current?.label()),'Anahtarı al');await js(()=>{C.birak();B.git()});console.log('  üst kattaki dolap tamam')
 },
 // Tamburlar geniş ve dar ekranda da çerçevede kalır.
 async sigar(){
  await fresh();for(const [w,h] of [[1920,1080],[1280,720],[1024,768]]){
   await g.p.setViewportSize({width:w,height:h});await js(()=>dispatchEvent(new Event('resize')));await run(.2);await show();await run(.6,{draw:true})
   const x=await js(()=>[-9.15,-8.65].map(z=>{const v=new G.T.Vector3(10.123,1,z).project(G.cam);return +G.fx.unwarp(v.x,v.y)[0].toFixed(2)}));assert.ok(x[0]>-.97&&x[1]<.97,'Kilit taşıyor '+w+' '+x);await g.shot('kutu-'+w);await key('KeyE');await run(.7);console.log('  ',w+'×'+h,x.join(' … '))}
 }
}
try{for(const [name,part] of Object.entries(PARTS))if(re.test(name)){const t=Date.now();try{await part();assert.deepEqual(g.errors,[]);console.log(name,'tamam',((Date.now()-t)/1000).toFixed(0)+' sn')}catch(e){console.log(name,'KALDI',e.message.slice(0,500));process.exitCode=1;await g.shot('hata-'+name).catch(()=>{})}}}finally{await g.close()}
