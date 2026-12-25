// Yakalanışın gövdesi: her karede (60/sn) kollar sağlam ve kesintisiz mi, tabanlar yere basıyor mu, tutan kollar kadrajda mı.
// node tests/yakala.mjs [sahne süzgeci]   ör: node tests/yakala.mjs 'on|bogma'
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'
const re=new RegExp(process.argv[2]??'.'),g=await open({hash:'#dene',dir:'tmp/yakala',width:960,height:540}),{js,run}=g
// [ad, tür, oyuncu [x,z,yaw], adam [x,z] ya da saklanma yeri, konfor, kaçıncı yakalanış, önce bir kez oynar: üst üste gelen sahne aynalanır]
const PI=Math.PI,L=[
 ['on atölye','on',[7.4,-6.4,PI],[7.4,-7.55]],['bogma atölye','arka',[7.4,-6.4,PI],[7.4,-7.3]],
 ['on 2010','on',[0,-8,0],[0,-9.2]],['bogma 2010','arka',[0,-8.4,PI/2],[1.0,-8.5]],['bogma yine','arka',[7.4,-6.4,PI],[7.4,-7.3],0,1,1],['on konfor','on',[7.4,-6.4,.3],[7.6,-7.5],1],
 ['yatak','sakli',null,'D'],['konsol','sakli',null,'A'],['masa','sakli',null,'B1'],['kanepe','sakli',null,'B2'],['depo','sakli',null,'F'],['yatak konfor','sakli',null,'D',1],
 ['paravan','cekip',null,'B3'],['perde','cekip',null,'B4'],['dolap','cekip',null,'C3'],
 ['surukle atölye','surukle',[7.4,-6.4,PI],[7.4,-7.55],0,0],['surukle salon','surukle',[-7.4,-9.2,0],[-7.4,-10.3],0,2],['surukle konfor','surukle',[0,-8,0],[0,-9.2],1]
].filter(l=>re.test(l[0]))
const kotu=[]
try{
 await js(()=>{document.querySelector('#dene').hidden=true;G.start();window.B=oyun.bahce;window.C=oyun.captive});await run(.5)
 await js(()=>{
  const T=G.T,V=T.Vector3,U=.00185
  // Merceğin fıçı bükülmesi (lens.js): sahnedeki nokta ekrana düşüyor mu.
  const ekranda=p=>{const n=p.clone().project(G.cam);if(n.z>1)return false;const a=G.cam.aspect;let x=n.x,y=n.y;for(let i=0;i<12;i++){const r=((x*a)**2+y*y)/(a*a+1),f=.77+.23*(.62*r+.38*r*r);x=n.x/f;y=n.y/f}return Math.abs(x)<=1&&Math.abs(y)<=1}
  const ray=new T.Raycaster()
  const seg=(p,a,b)=>{const d=b.clone().sub(a),k=Math.min(1,Math.max(0,p.clone().sub(a).dot(d)/d.lengthSq()));return p.distanceTo(a.clone().addScaledVector(d,k))}
  // Önü açık: kameradan noktaya giden ışın aynı kolun kendisinden başka bir şeye çarpmaz.
  const acik=(p,ek,kol)=>{const d=p.clone().sub(G.cam.position),l=d.length();ray.set(G.cam.position,d.normalize());ray.near=.02;ray.far=l-.02;const b=B.body();return !ray.intersectObjects([b.root.getObjectByProperty('isSkinnedMesh',true),b.eller.L.mesh,b.eller.R.mesh,...ek],true).some(h=>Math.min(seg(h.point,kol[0],kol[1]),seg(h.point,kol[1],kol[2]),h.point.distanceTo(kol[2])-.10)>.10)}
  window.kareOku=()=>{
   const b=B.body(),k=b.bones,s=__yakala.ara.s;if(!s||!b.group.visible||s.perde===1)return null
   b.group.updateMatrixWorld(true);const at=n=>k[n].getWorldPosition(new V()),o={t:s.t-s.kay,tur:s.kind,bolum:s.son?.ad??'',kol:{}}
   for(const e of ['L','R']){
    const S=at('Arm.'+e),E=at('Forearm.'+e),W=at('Hand.'+e),c=k.Chest.worldToLocal(E.clone()),u=E.clone().sub(S),w=W.clone().sub(E),m=b.eller[e].mesh
    // Eldivenin bilek halkasının ortası
    const G0=new V(),v=new V(),pos=m.geometry.attributes.position,ring=window.halka??={},id=ring[e]??=Array.from({length:pos.count},(_,i)=>i).filter(i=>Math.abs(pos.getZ(i))<.0022);for(const i of id){v.fromBufferAttribute(pos,i);m.applyBoneTransform(i,v);G0.add(m.localToWorld(v))}G0.divideScalar(id.length)
    o.kol[e]={S:S.toArray(),E:E.toArray(),W:W.toArray(),ust:u.length(),on:w.length(),aci:180-u.clone().negate().angleTo(w)*180/Math.PI,arka:c.z*U,ic:Math.abs(c.x)<78&&Math.abs(c.z)<52&&c.y>-190&&c.y<70,eldiven:G0.distanceTo(W),takili:m.visible&&m.skeleton.bones[1]===k['Hand.'+e]}
   }
   o.yuz=ekranda(b.eye(new V()));o.bas=at('Head').toArray();o.kanca=b.bladeTip(new V()).toArray()
   o.ayak=b.feet.map((f,i)=>{const q=k['Foot.'+(i?'L':'R')],on=f.pitch>1e-3;return {yer:f.air<.6,uc:on,p:q.localToWorld(new V(0,-74,on?66:-36.98)).toArray()}})
   return o}
  // Kamera iki kare arasında bir eşyanın içinden geçti mi. Karartmanın ardındaki geçiş sayılmaz.
  let sabit=null
  window.gecti=(p0,p1)=>{const d=p1.clone().sub(p0),l=d.length();if(l<.002||+document.querySelector('#yakala').children[2].style.opacity>.6)return null
   sabit??=G.scene.children.filter(o=>!/Bahçıvan|Oyuncu|Uyluk|Eldiven|Fener/.test(o.name));ray.camera=G.cam;ray.set(p0,d.normalize());ray.near=0;ray.far=l;const h=ray.intersectObjects(sabit,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;const m=[h.object.material].flat()[0];return h.object.isMesh&&m?.visible!==false&&!(m?.transparent&&!m.opacity)&&m?.colorWrite!==false&&!m?.alphaTest});return h?(h.object.name||h.object.parent?.name||h.object.material.type)+' '+h.point.toArray().map(v=>v.toFixed(2)):null}
  window.kadraj=kollar=>{const b=B.body(),k=b.bones,ek=[];G.scene.traverse(o=>{if(o.isMesh&&o.frustumCulled===false&&o.parent?.parent?.visible&&o.parent.parent.parent===G.scene)ek.push(o)});return kollar.map(e=>{const E=k['Forearm.'+e].getWorldPosition(new V()),W=k['Hand.'+e].getWorldPosition(new V()),M=E.clone().lerp(W,.5),kol=[k['Arm.'+e].getWorldPosition(new V()),E,W],r=[ekranda(E),ekranda(M),acik(E,ek,kol),acik(M,ek,kol)];(window.kadrajNot??=[]).push(e+r.map(Number).join(''));return r.every(Boolean)})}
 })
 for(const [ad,tur,biz,o,konfor=0,kez=1,once=0] of L)for(let tur2=0;tur2<=once;tur2++){
  await js(([tur,biz,o,konfor,kez])=>{G.comfort(!!konfor);deneme.kur('on');C.count=kez
   if(typeof o==='string'){const s=oyun.hide.spots.find(s=>s.id===o);G.at(...s.out,s.yaw);oyun.hide.enter(s);window.yer=s}else{G.at(biz[0],biz[1],biz[2]);B.koy(o[0],o[1],Math.atan2(biz[0]-o[0],biz[1]-o[1]),'dur')}
   B.enabled=false},[tur,biz,o,konfor,kez])
  // Kovalarken yakalanmış gibi: gerçek adımın ortasından başlar.
  if(typeof o==='string'){await run(1.7);await js(()=>{B.koy(...yer.stand,Math.atan2(yer.at[0]-yer.stand[0],yer.at[2]-yer.stand[1]),'dur')});await run(.2);await js(()=>B.yakala(yer))}
  else{await run(.12);await js(tur=>{const b=B.me;G.at(G.pos.x,G.pos.z,tur==='arka'?Math.atan2(b.x-G.pos.x,b.z-G.pos.z):Math.atan2(-(b.x-G.pos.x),-(b.z-G.pos.z)),0)},tur);await run(.04);await js(()=>B.yakala())}
  if(tur2<once){await js(async()=>{window.__dt=1/30;window.__draw=false;for(let i=0;i<30*40&&B.caught;i++)__loop();window.__dt=0});continue}
  const r=await js(async tur=>{
   const K=[],kad={on:[],arka:[]};window.__dt=1/60;window.__draw=false;let i=0;const yol=[];let p0=null
   for(;i<60*26&&B.caught;i++){__loop();const s=__yakala.ara.s;if(!s)break;if(s.kind==='surukle'&&tur!=='surukle')break;if(tur==='surukle'&&s.kind!=='surukle')continue
    const k=kareOku();K.push(k);if(/sakli|cekip/.test(s.kind)){const q=p0&&s.t>.1?gecti(p0,G.cam.position):null;if(q)yol.push([+(s.t-s.kay).toFixed(2),q]);p0=G.cam.position.clone()}if(k&&i%6===0){if(s.kind==='on'&&k.t>.45&&k.t<3.36)kad.on.push(...kadraj(['L']));if(s.kind==='arka'&&k.t>2.2&&k.t<4.7)kad.arka.push(kadraj(['L','R']).every(Boolean))}
    if(i%60===0)await new Promise(r=>setTimeout(r))}
   window.__dt=0;const say={};for(const n of window.kadrajNot??[])say[n]=(say[n]??0)+1;window.kadrajNot=[];return {K,kad,say,yol,saniye:i/60}},tur)
  const hata={},de=(k,v,t)=>{const h=hata[k]??={n:0,en:0,t:0};h.n++;if(Math.abs(v)>Math.abs(h.en)){h.en=v;h.t=t}},far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),en={}
  const enb=(k,v)=>{en[k]=Math.max(en[k]??-9,v)};let p=null,bas=[null,null],goren=0
  for(const k of r.K){
   if(!k){p=null;bas=[null,null];continue}
   if(process.env.AYAK&&goren%6===0)console.log(k.t.toFixed(2),k.ayak.map(a=>[+a.yer,+a.uc,...a.p.map(v=>v.toFixed(3))].join(' ')).join(' | '));goren++;const t=+k.t.toFixed(2),vurus={on:3.40,cekip:3.40,sakli:8.12}[k.tur]
   const hizli=vurus&&k.t>vurus-.06&&k.t<vurus+.03,sinir=hizli?.25:.12
   for(const e of ['L','R']){const c=k.kol[e]
    if(Math.abs(c.ust-.29045)>.002)de(e+' üst kol boyu',c.ust,t);if(Math.abs(c.on-.2664)>.002)de(e+' ön kol boyu',c.on,t)
    if(c.eldiven>.008)de(e+' eldiven bilekten ayrı',c.eldiven,t);if(!c.takili)de(e+' eldiven boşta',1,t)
    if(c.aci<5||c.aci>150)de(e+' dirsek açısı',c.aci,t);if(c.arka<-.13)de(e+' dirsek arkada',c.arka,t);if(c.ic)de(e+' dirsek gövdenin içinde',1,t)
    enb('açı',c.aci);enb('arka',-c.arka)
    if(p&&p.bolum===k.bolum){for(const [ad,n] of [['omuz','S'],['dirsek','E'],['bilek','W']]){const d=far(c[n],p.kol[e][n]);if(!hizli)enb('adım',d);if(d>sinir)de(e+' '+ad+' sıçradı',d,t)}}
   }
   if(p&&p.bolum===k.bolum){const d=far(k.bas,p.bas);if(d>.12)de('baş sıçradı',d,t);const q=far(k.kanca,p.kanca);if(q>(hizli?.6:.24))de('kanca sıçradı',q,t)}
   k.ayak.forEach((a,i)=>{if(!a.yer){bas[i]=null;return}if(!bas[i]||bas[i].uc!==a.uc||p?.bolum!==k.bolum){bas[i]=a;return}const d=far(a.p,bas[i].p);enb('kayma',d);if(d>.03)de((i?'sol':'sağ')+' taban kaydı',d,t)})
   p=k
  }
  for(const [t,q] of r.yol)de('kamera içinden geçti: '+q,1,t)
  // Eğilip bakarken yüzü kadrajdadır.
  if(tur==='sakli'){const y=r.K.filter(k=>k&&k.t>1&&k.t<2),o=y.filter(k=>k.yuz).length/y.length;if(o<.9)de('eğilen yüz kadrajda değil',o,1)}
  const oran=l=>l.length?l.filter(Boolean).length/l.length:null,kd=oran(r.kad.on.concat(r.kad.arka))
  if(kd!==null&&kd<.85)de('kadraj',kd,0)
  const satir=Object.entries(hata).map(([k,h])=>`${k} ×${h.n} (${h.en.toFixed(3)} @${h.t})`);if(once)assert.equal(await js(()=>__yakala.ara.s?.M??0),-1,'Üst üste gelen sahne aynı');console.log(ad.padEnd(16),goren+' kare',r.saniye.toFixed(1)+' sn',Object.entries(en).map(([k,v])=>k+' '+v.toFixed(3)).join(', '),kd===null?'':'kadraj %'+Math.round(kd*100)+' '+JSON.stringify(r.say),satir.length?'\n   KALDI: '+satir.join('\n          '):'tamam')
  if(satir.length)kotu.push(ad);if(goren<60)kotu.push(ad+' (görünmedi)')
 }
 assert.deepEqual(kotu,[]);assert.deepEqual(g.errors,[]);console.log('yakalanış tamam')
}finally{await g.close()}
