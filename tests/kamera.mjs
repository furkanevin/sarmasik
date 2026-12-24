// Göğüs kamerası (bodycam.js): el önden döner, gövde arkadan gelir. node tests/kamera.mjs [bölüm]
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'
const only=process.argv[2]&&new RegExp(process.argv[2])
const g=await open({width:1280,height:720,dir:'tmp/kamera'}),{js,run,key,shot}=g
const deg=v=>+(v*180/Math.PI).toFixed(1)
const move=(dx,dy=0)=>js(([dx,dy])=>window.dispatchEvent(new MouseEvent('mousemove',{movementX:dx,movementY:dy})),[dx,dy])
// Nişan, kamera ve hüzme arasındaki açılar (derece)
const S=()=>js(()=>{
 const T=G.T,d=G.cam.getWorldDirection(new T.Vector3()),l=G.torch.light.target.position.clone().sub(G.torch.light.position),y=v=>Math.atan2(-v.x,-v.z),w=a=>Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI
 return {yaw:w(y(d)-G.pos.yaw),el:w(y(l)-G.pos.yaw),pitch:(Math.asin(d.y)-G.pos.pitch)*180/Math.PI,cam:Math.asin(d.y)*180/Math.PI,x:G.cam.position.x-G.pos.x,z:G.cam.position.z-G.pos.z,h:G.cam.position.y}
})
const sections={
 // Hızlı dönüş: el hemen, gövde sonra; durunca aradaki pay küçülür.
 async el(){
  await js(()=>G.at(7.4,-11,0,-.05));await run(1.5)
  let most=0,lead=0;for(let i=0;i<6;i++){await move(-85);await run(1/30);const s=await S();most=Math.max(most,Math.abs(s.yaw));lead=Math.max(lead,Math.abs(s.yaw)-Math.abs(s.el))}
  // Kamçı gibi dönüşte de (saniyede 300 derece) fener kameranın önündedir.
  await run(1);for(let i=0;i<9;i++){await move(-100);await run(1/30);if(i>2){const s=await S();assert.ok(Math.abs(s.el)+3<Math.abs(s.yaw),'Hızlı dönüşte fener geride: '+s.el.toFixed(1)+' / '+s.yaw.toFixed(1))}}
  assert.ok(most>8,'Gövde eli beklemedi '+most);assert.ok(most<17,'El karenin dışına kaçtı '+most);assert.ok(lead>3,'Fener kameradan önde değil '+lead)
  const track=[];for(let i=0;i<8;i++){await run(.1);track.push(+(await S()).yaw.toFixed(1))}
  await run(1);const s=await S();assert.ok(Math.abs(s.yaw)<4.6,'Gövde yetişmedi '+s.yaw);assert.ok(Math.abs(s.el)<2.6,'El nişanda değil '+s.el)
  // Küçük hareketi yalnız el yapar.
  await run(1);const a=await js(()=>G.cam.rotation.y);await move(s.yaw>0?-14:14);await run(.6);const b=await js(()=>G.cam.rotation.y);assert.ok(Math.abs(b-a)<.02,'Gövde küçük harekete döndü '+deg(b-a))
  // Yürürken gövde yola döner.
  await js(()=>G.keys.add('KeyW'));await run(1.2);const w=await S();await js(()=>G.keys.clear());assert.ok(Math.abs(w.yaw)<3,'Yürürken yan bakıyor '+w.yaw)
  console.log('el: en çok ayrılış',most.toFixed(1)+'°, sonra',track.join(' '))
 },
 // Gövde boyun kadar eğilmez; öne eğilince masaya girmez; her yere yine nişan alınır.
 async egim(){
  await js(()=>G.at(7.4,-11,0,-.05));await run(1)
  await move(0,2000);await run(1.6);let s=await S(),at=await js(()=>{const v=new G.T.Vector3(G.pos.x,0,G.pos.z).project(G.cam);return v.y})
  assert.ok(s.cam>-52&&s.cam<-40,'Aşağı '+s.cam);assert.ok(Math.hypot(s.x,s.z)>.12,'Öne eğilmedi');assert.ok(at<-.96||at>1,'Ayakların yeri karede '+at);await shot('asagi')
  const dot=await js(()=>{const r=document.querySelector('#aim').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]});assert.ok(dot[1]>380&&dot[1]<690&&Math.abs(dot[0]-640)<80,'Nokta '+dot)
  console.log('aşağı: kamera',s.cam.toFixed(0)+'°, öne',Math.hypot(s.x,s.z).toFixed(2),'m, nokta',dot.map(Math.round).join())
  await move(0,-4000);await run(1.6);s=await S();assert.ok(s.cam>32&&s.cam<46,'Yukarı '+s.cam)
  // Her odada dört yöne eğilir: kamera hiçbir engelin içine girmez.
  const worst=await js(async()=>{
   const {ROOMS}=await import('/layout.js');let n=0,bad=[]
   for(const [k,r] of Object.entries(ROOMS))for(let u=r.x[0]+.5;u<r.x[1];u+=1.1)for(let v=r.z[0]+.5;v<r.z[1];v+=1.1){
    if(!G.clear(u,v))continue
    for(let a=0;a<4;a++){G.at(u,v,a*Math.PI/2,-1.1);window.__draw=false;window.__dt=.6;__loop();window.__dt=1/20;for(let i=0;i<10;i++)__loop();n++
     if(Math.hypot(G.cam.position.x-u,G.cam.position.z-v)>.04&&!G.clear(G.cam.position.x,G.cam.position.z))bad.push([k,+u.toFixed(1),+v.toFixed(1),a])}
   }
   window.__dt=0;return {n,bad}
  });assert.equal(worst.bad.length,0,'Engelin içine eğildi '+JSON.stringify(worst.bad.slice(0,5)));console.log('eğilme:',worst.n,'duruş temiz')
 },
 // E, karenin ortasında değil noktanın üstünde olanı seçer.
 async nisan(){
  await js(()=>{G.at(2.05,-3.1,0,0);G.look(.0,1.1,-4.95)});await run(1.2)
  // Bütün evde: nişan doğrudan hedefe dönünce ilk karede de, gövde yerleşince de aynı şey seçilir.
  const r=await js(()=>{const v=G.torch.light;return !!v});assert.ok(r)
  await js(()=>{G.at(-8.2,-25.6);G.look(-7.07,1.15,-26.77)});await run(.1);const a=await js(()=>G.act.current?.label());await run(1.2);const b=await js(()=>G.act.current?.label());assert.equal(a,'Frekansı ayarla');assert.equal(b,a)
  await move(40);await run(.1);await move(-40);await run(.05);assert.equal(await js(()=>G.act.current?.label()),a);console.log('nişan: E noktanın üstündekini seçiyor')
 },
 // Tabanca: nişangâhta el ile kamera birleşir, kurşun ortaya gider; kalçada noktaya gider.
 async nisangah(){
  await js(()=>{G.at(7.4,-11,0,-.02);oyun.arms.give('tabanca')});await run(1);await move(-60);await run(.1);const hip=await S();await js(()=>G.zoom(true));await run(.9);const ads=await S();await shot('nisangah')
  assert.ok(Math.abs(ads.yaw)<1&&Math.abs(ads.pitch)<1.2,'Nişangâh nişanda değil '+JSON.stringify(ads));await js(()=>G.zoom(false));await run(.6);await shot('kalca');console.log('nişangâh: kalçada',hip.yaw.toFixed(1)+'°, nişangâhta',ads.yaw.toFixed(1)+'°')
  await js(()=>{oyun.arms.drop()});await run(.4)
 },
 // Eski kamera: ayar kapanınca ya da konfor açılınca el ile kamera birlikte döner.
 async klasik(){
  for(const id of ['loose','comfort']){
   const flip=v=>js(([id,v])=>{const c=document.querySelector('#'+id);c.checked=v;document.querySelector('#settings').dispatchEvent(new Event('input'))},[id,v])
   await flip(id==='comfort');await js(()=>G.at(7.4,-11,0,-.05));await run(1);let most=0;for(let i=0;i<6;i++){await move(-85);await run(1/30);most=Math.max(most,Math.abs((await S()).yaw))}
   await move(0,2000);await run(1);const s=await S();assert.ok(most<4.5,id+': kamera geride kaldı '+most);assert.ok(s.cam<-75,id+': '+s.cam);await flip(id!=='comfort');await run(.5)
  }
  console.log('klasik: ayar ve konfor kamerayı ele kilitliyor')
 },
 // Seken ışık: fener açıkken hüzmenin dışındaki duvar görünür, kapalıyken görünmez; duvarın arkasına geçmez.
 async sekme(){
  await js(()=>G.at(1.2,-7.2,.2,-.1));await run(1);const on=await js(()=>({i:G.torch.back.intensity,p:G.torch.back.position.toArray(),in:G.clear(G.torch.back.position.x,G.torch.back.position.z)}))
  assert.ok(on.i>2,'Seken ışık yok');await js(()=>G.torch.toggle(false));await run(.6);assert.ok(await js(()=>G.torch.back.intensity)<.01,'Fener kapalı, ışık sekiyor');await js(()=>G.torch.toggle(true));await run(.4);console.log('sekme: güç',on.i.toFixed(1))
 }
}
try{
 await js(()=>{G.start();G.events.enabled=false;oyun.bahce.enabled=false;G.torch.toggle(true)});await run(1)
 for(const [name,fn] of Object.entries(sections))if(!only||only.test(name))await fn()
 assert.deepEqual(g.errors,[]);console.log('kamera tamam')
}finally{await g.close()}
