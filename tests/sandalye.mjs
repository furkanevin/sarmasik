// Peşini bırakmayan sandalye: node tests/sandalye.mjs [bölüm süzgeci] [gezinti saniyesi] [tohum]
// bak: dört noktada arkasını dönüp yeniden bakış, her seferinde sana dönmüş mü.  dur: kovalama, saklanma, üst kat, kaset, olay.
// goz: rastgele gezen, hızlı dönen oyuncu; sandalyenin kıpırdadığı her kare eski ve yeni pozla çizilir, tek piksel
//      (gölge, su, cam dahil) değişmişse kalır.  tasin: bir kezlik oda değiştirme ve eve dönüş.
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'
const re=new RegExp(process.argv[2]??'.'),SN=+(process.argv[3]??150),TOHUM=+(process.argv[4]??7)
const g=await open({hash:'#isikli',dir:'tmp/sandalye',width:960,height:540}),{js,run,shot}=g
const PARTS={
 async bak(){
  const oku=()=>js(()=>{const e=oyun.donen.durum.esyalar.find(o=>o.id==='sandalye-b2'),q=G.pos,W=a=>Math.atan2(Math.sin(a),Math.cos(a)),d=Math.hypot(q.x-e.konum[0],q.z-e.konum[1])
   return {...e,mesafe:d,ses:G.sound.heard.filter(n=>/^(ruh-tahta|sandalye-don)/.test(n)).length}}),poz=e=>[e.sayi,e.aci,...e.konum]
  await js(()=>{G.sound.heard.length=0;oyun.donen.sifirla();G.at(-4.25,-9.45);oyun.donen.zorla('sandalye-b2','B1-B2',1);G.look(-5.55,.55,-11.11)});await run(1)
  let once=await oku();assert.ok(once.uyanik&&once.goruldu);await shot('bak-1')
  for(const [i,[x,z]] of [[-6.35,-8.75],[-7.75,-10.1],[-7.6,-11.9],[-4.45,-8.95]].entries()){
   // Yeni yerden uzun uzun bakarken kıpırdamaz, arkasını dönünce döner.
   await js(([x,z,a,b])=>{G.at(x,z);G.look(a,.55,b)},[x,z,...once.konum]);await run(1.8);const b=await oku();assert.deepEqual(poz(b),poz(once),'Bakarken kıpırdadı '+(i+2));assert.ok(b.aciFarki>25)
   await js(()=>{const q=G.pos;G.at(q.x,q.z,q.yaw+Math.PI)});await run(2)
   const d=await oku();await js(([a,b])=>G.look(a,.55,b),d.konum);await run(.6);const s=await oku();await shot('bak-'+(i+2))
   assert.equal(s.sayi,once.sayi+1);assert.ok(s.aciFarki<10,'Dönmemiş '+s.aciFarki);assert.equal(s.ses,i>=1?1:0)
   const y=b.mesafe-s.mesafe;if(i>=2)assert.ok(y>.2&&y<.38&&s.mesafe>=1.27,'Yaklaşma '+y);else assert.deepEqual(s.konum,once.konum)
   once=s
  }
 },
 async dur(){
  const kur=()=>js(()=>{oyun.donen.sifirla();G.at(-6.35,-8.75);oyun.donen.zorla('sandalye-b2','B1-B2',1);const e=oyun.donen.durum.esyalar[0];G.look(e.konum[0],.5,e.konum[1])}),don=()=>js(()=>{const q=G.pos;G.at(q.x,q.z,q.yaw+Math.PI)}),say=()=>js(()=>oyun.donen.durum.esyalar[0].ziyaret)
  for(const [ad,ac,kapa] of [['kovalama',()=>{oyun.bahce.koy(-9.4,-13,0,'kovalama');oyun.bahce.mind.last=[G.pos.x,G.pos.z]},()=>{oyun.bahce.git()}],['saklanma',()=>{Object.defineProperty(oyun.hide,'active',{configurable:true,value:true})},()=>{delete oyun.hide.active}],['telefon',()=>{Object.defineProperty(oyun.extras.calls,'active',{configurable:true,value:true})},()=>{delete oyun.extras.calls.active}],['üst kat',()=>{Object.defineProperty(oyun.P,'up',{configurable:true,get:()=>true,set(){}})},()=>{delete oyun.P.up;oyun.P.up=false}],['kaset',()=>{Object.defineProperty(oyun.extras.kaset,'playing',{configurable:true,value:true})},()=>{delete oyun.extras.kaset.playing}],['olay',()=>{Object.defineProperty(G.events,'active',{configurable:true,value:'sinama'})},()=>{delete G.events.active}],['serbest',()=>{},()=>{}]]){
   await kur();await run(.8);await js(()=>{window.ESKI=[[oyun.hide,'active'],[oyun.extras.calls,'active'],[oyun.extras.kaset,'playing'],[G.events,'active'],[oyun.P,'up']].map(([o,k])=>[o,k,Object.getOwnPropertyDescriptor(o,k)])});await js(ac);await don();await run(ad==='kovalama'?.6:2.2);const n=await say();await js(kapa);await js(()=>{for(const [o,k,d] of ESKI)if(d)Object.defineProperty(o,k,d)});assert.equal(n,ad==='serbest'?1:0,ad)
  }
 },
 async goz(){
  let top=0,say=0
  await js(tohum=>{
   let s=tohum*7919+13;const r=()=>(s=s*16807%2147483647)/2147483647;window.R=r
   const D=oyun.donen,gl=G.renderer.getContext(),W=gl.drawingBufferWidth,H=gl.drawingBufferHeight
   const gr={};G.scene.traverse(o=>{if(/^Dönen (sandalye|tabure)/.test(o.name))gr[o.name]=o});window.GR=Object.values(gr)
   const poz=()=>GR.map(o=>[o.position.x,o.position.z,o.rotation.y,+o.visible].join())
   const koy=a=>GR.forEach((o,i)=>{const [x,z,y,v]=a[i].split(',').map(Number);o.position.set(x,0,z);o.rotation.y=y;o.visible=!!v;o.updateMatrixWorld(true)})
   const ciz=()=>{G.renderer.shadowMap.needsUpdate=true;G.scene.traverse(o=>{if(o.isLight&&o.shadow)o.shadow.needsUpdate=true});window.__dt=0;window.__draw=true;__loop();const b=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,b);return b}
const ayri=(a,b,i)=>Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
// c: b'nin ikinci çizimi. Kendi kendine oynayan piksel (ekran, alev) ölçüye katılmaz.
const fark=(a,b,c=b)=>{let n=0,m=0,t=0;for(let i=0;i<a.length;i+=4){if(c!==b&&ayri(b,c,i)>2){t++;continue}const d=ayri(a,b,i);if(d>m)m=d;if(d>5)n++}return [n,m,t]}
 window.sinaGoz=()=>{const a=poz(),e=ciz();koy(a.map(q=>{const w=q.split(',');w[2]=+w[2]+.6;return w.join()}));const b=ciz();koy(a);ciz();return fark(e,b)[0]}
     const eski=D.update;let ms=0,kez=0,enc=0;const kayit=[];window.KAYIT=kayit;window.SURE=()=>({ort:ms/kez,enc})
   let bekle=null
   D.update=dt=>{const a=poz(),t=performance.now();eski(dt);const u=performance.now()-t;if(dt){ms+=u;kez++;enc=Math.max(enc,u)}const b=poz();if(a.join('|')!==b.join('|'))bekle=[a,b]}
   window.adim=()=>{window.__dt=1/30;window.__draw=false;__loop()
    if(!bekle)return
    const [a,b]=bekle;bekle=null;const y1=ciz(),y2=ciz();koy(a);const e=ciz();koy(b);ciz();window.__dt=1/30
    const [n,m,tn]=fark(e,y1,y2),k={n,m,tn,oda:G.pos.room,p:[G.pos.x,G.pos.z,G.pos.yaw,G.pos.pitch].map(v=>+v.toFixed(2)),a:a.join(' '),b:b.join(' '),sayi:D.durum.toplam};kayit.push(k);return k}
  },TOHUM)
  // Ölçünün kendisi: kadrajdaki sandalye dönerse fark görülmeli.
  await js(()=>{oyun.donen.sifirla();G.at(-4.25,-9.45);G.look(-5.55,.5,-11.11)});await run(.5);const goren=await js(()=>sinaGoz());assert.ok(goren>300,'Ölçü kör: '+goren);console.log('  bilerek döndürülünce değişen piksel',goren)
  const BUL=[['sandalye-b2','B2',[-9.5,-4,-14,-8.2]],['tabure-d','D',[4.4,9.6,-4.6,4]],['sandalye-c','C',[4.4,9.6,-12,-5.6]]]
  for(const [id,oda] of BUL){
   const kalan=await js(async([id,oda,sn])=>{
    const D=oyun.donen,sp=G.layout,e=()=>D.durum.esyalar.find(q=>q.id===id);const doors={'sandalye-b2':['B1-B2','B2-B3'],'tabure-d':['A-D','D-C'],'sandalye-c':['D-C','B1-C','F-C']}[id]
    D.sifirla();D.zorla(id,doors[0],1);const [cx,cz]=e().konum
    let x=0,z=0;for(let i=0;i<4000;i++){const a=R()*6.28,d=1.4+R()*2;x=cx+Math.sin(a)*d;z=cz+Math.cos(a)*d;if(G.clear(x,z)&&oyun.P){G.at(x,z);break}}
    let hx=x,hz=z,yaw=0,pitch=-.2,ty=0,tp=-.2,hiz=5,kip='bak',kal=1,bakarken=0,onceki=null
    for(let n=0;n<sn*30;n++){
     const q=e();if(q.ziyaret>=6||q.oda!==oda){D.zorla(id,doors[R()*doors.length|0],1+(R()*3|0))}
     if((kal-=1/30)<=0){kip=R()<.5?'bak':'uzak';kal=kip==='bak'?.5+R()*1.4:.9+R()*2.4;hiz=2+R()*14;if(kip==='uzak'){ty=R()*6.283;tp=-.6+R()*.9}if(R()<.15)G.torch.toggle(!G.torch.on)}
     if(Math.hypot(hx-x,hz-z)<.15||R()<.01){for(let i=0;i<40;i++){const a=R()*6.283,d=1+R()*2.6,qx=cx+Math.sin(a)*d,qz=cz+Math.cos(a)*d;if(G.clear(qx,qz)){hx=qx;hz=qz;break}}}
     const l=Math.hypot(hx-x,hz-z)||1,v=(R()<.5?1.9:3.9)/30,nx=x+(hx-x)/l*v,nz=z+(hz-z)/l*v;if(G.clear(nx,nz)){x=nx;z=nz}else{hx=x;hz=z}
     const c=e().konum;if(kip==='bak'){ty=Math.atan2(x-c[0],z-c[1]);tp=Math.atan2(.5-1.46,Math.hypot(x-c[0],z-c[1]))}
     const dy=Math.atan2(Math.sin(ty-yaw),Math.cos(ty-yaw)),st=hiz/30*3;yaw+=Math.sign(dy)*Math.min(Math.abs(dy),st);pitch+=Math.max(-st,Math.min(st,tp-pitch))
     G.at(x,z,yaw,pitch);adim();if(n%200===0)await new Promise(r=>setTimeout(r))
    }
    return e().sayi
   },[id,oda,SN/3])
   const k=await js(()=>KAYIT.splice(0)),kotu=k.filter(q=>q.n>12)
   console.log(id,'kıpırdayış',k.length,'görünen',kotu.length,'en çok piksel',Math.max(0,...k.map(q=>q.n)),'en çok fark',Math.max(0,...k.map(q=>q.m)),'kendiliğinden oynayan',Math.max(0,...k.map(q=>q.tn)))
   for(const q of kotu.sort((a,b)=>b.n-a.n).slice(0,6))console.log(JSON.stringify(q))
   top+=kotu.length;say+=k.length
  }
  const s=await js(()=>SURE());console.log('  update ortalama',s.ort.toFixed(3),'ms, en uzun',s.enc.toFixed(1),'ms');assert.ok(say>=9,'Yeterince kıpırdayış yok: '+say) // adım boyu rastgele, 150 sn'de 12-14 olur;assert.equal(top,0,'Görülürken kıpırdadı')
 },
 async tasin(){
  const dur=()=>js(()=>oyun.donen.durum)
  await js(()=>{oyun.donen.sifirla();G.at(-4.25,-9.45);oyun.donen.zorla('sandalye-b2','B1-B2',2);G.look(-5.4,.5,-10.9)});await run(.8)
  // B1'e çıkar, atölye kapısına arkası dönük: B2'de sandalye kalmaz, atölyede kapıya dönük bekler.
  await js(()=>G.at(2.8,-8.86,Math.PI/2));await run(1);let d=await dur();assert.deepEqual([d.tasinma,d.tasinmaOda],['missing','C'])
  await js(()=>{G.at(4.4,-8.86);G.look(6.4,.5,-8.56)});await run(1);d=await dur();const e=d.esyalar[0];assert.equal(d.tasinma,'revealed');assert.ok(e.oda==='C'&&e.aciFarki<15,JSON.stringify(e));await shot('tasin')
  await js(()=>G.at(2.8,-8.86,Math.PI/2));await run(1);d=await dur();assert.deepEqual([d.tasinma,d.esyalar[0].oda],['done','B2'])
  // Bir kez: ikinci çıkışta yerinde durur.
  await js(()=>{G.at(-4.25,-9.45);oyun.donen.durum;G.look(-5.55,.5,-11.11)});await run(1);await js(()=>G.at(2.8,-8.86,Math.PI/2));await run(1);assert.equal((await dur()).tasinma,'done')
 }
}
try{
 await js(()=>{G.start();G.events.enabled=false;oyun.bahce.enabled=false});await run(1)
 for(const [ad,f] of Object.entries(PARTS))if(re.test(ad)){const t=Date.now();await f();console.log(ad,'tamam',Math.round((Date.now()-t)/1000),'sn')}
 assert.deepEqual(g.errors,[])
}finally{await g.close()}
