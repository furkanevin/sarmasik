import * as T from 'three'
import {drawSymbol,relief,canvasTexture} from './symbols.js'

// Üç bulmaca, tek sulama sistemi (tasarım belgesi, 07. sayfa):
//  1 · Ters büyüyen dal   B4 → C : panellerdeki sıra makas kutusunu açar.
//  2 · Basıncı düşür      C → F → E : besleme kapanır, tahliye açılır, kökün dikenleri iner.
//  3 · Son sürgü          E → A : kök kesilir, saksıların çentikleri dış kapının şifresini verir.
// Perde (E–B1) makasla, iki boğumda kesilir. Hepsi act.add ile kaydedilir; durum `state`te.
export function puzzles(g){
 const {scene,act,held,moving,motion,proxy,say,sfx,note,walk,layout,parts,dirty}=g
 const state={shears:false,vine:false,feed:true,drain:false,sprayed:false,pressure:1,root:false,pins:0,solved:false,curtain:0,seen:new Set()}
 const mat=(color,rough=.7,extra={})=>new T.MeshStandardMaterial({color,roughness:rough,...extra})
 const metal=mat(0x5c6266,.45,{metalness:.6}),brass=mat(0xb08d48,.35,{metalness:.8}),olive=mat(0x3f4a2c,.6,{metalness:.3})
 const vineMat=mat(0x3a4a22,.9),rootMat=mat(0x3b2a1a,.95)
 const mesh=(geo,m,x,y,z,parent=scene)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 const symbolMat=(name,bg,fg)=>mat(0xffffff,.6,{map:canvasTexture(128,128,(c,w,h)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);drawSymbol(c,name,64,64,90,fg)})})
 const progress=()=>{state.last=performance.now()}
 progress()

 // ── 1 · Makas kutusu (C, doğu tezgâhı) ─────────────────────────────────────────
 const box=new T.Group();box.position.set(10.45,.9,-8.9);scene.add(box)
 // Açık üstlü gövde: kapak kalkınca içi görünsün
 for(const [w,h,d,x,y,z] of [[.5,.012,.6,0,.006,0],[.012,.2,.6,-.244,.1,0],[.012,.2,.6,.244,.1,0],[.5,.2,.012,0,.1,-.294],[.5,.2,.012,0,.1,.294]])mesh(new T.BoxGeometry(w,h,d),olive,x,y,z,box)
 // Kapak arka kenarından menteşeli; üstünde yazı
 const lid=new T.Group();lid.position.set(.25,.2,0);box.add(lid)
 const lidText=canvasTexture(256,320,(c,w,h)=>{
  c.fillStyle='#3f4a2c';c.fillRect(0,0,w,h);c.strokeStyle='#c9c2a0';c.lineWidth=4;c.strokeRect(14,14,w-28,h-28)
  c.fillStyle='#d8d0ac';c.textAlign='center';c.font='bold 30px Georgia'
  ;['Döşemeyi','aşan dalı','kökten oku.'].forEach((l,i)=>c.fillText(l,w/2,120+i*44))
 })
 const lidMesh=mesh(new T.BoxGeometry(.52,.025,.62),[olive,olive,mat(0xffffff,.6,{map:lidText}),olive,olive,olive],-.25,.012,0,lid)
 lidText.center.set(.5,.5);lidText.rotation=-Math.PI/2
 // Üç mandal: her doğru düğmede biri kalkar
 const latches=[-.15,0,.15].map(z=>mesh(new T.BoxGeometry(.02,.07,.05),brass,-.255,.17,z,box))
 const shears=new T.Group();shears.position.set(0,.07,0);shears.rotation.y=.4;box.add(shears)
 for(const k of [-1,1]){
  mesh(new T.BoxGeometry(.24,.012,.022),metal,.08,0,k*.012,shears).rotation.y=k*.12
  mesh(new T.TorusGeometry(.035,.01,6,14).rotateX(Math.PI/2),mat(0x8a2a1e,.5),-.07,0,k*.05,shears)
 }
 const ORDER=['damla','goz','yaprak']
 let step=0
 const openLid=motion({speed:1.2,move:e=>{lid.rotation.z=-1.75*e}})
 moving.push(openLid)
 // Düğmeler duvarda, kutunun üstünde. Sıraları cevaptan farklı.
 ;[['yaprak',-9.25],['damla',-8.9],['goz',-8.55]].forEach(([name,z])=>{
  const b=mesh(new T.CylinderGeometry(.055,.055,.04,20).rotateZ(Math.PI/2),[metal,symbolMat(name,'#2b2a26','#d8d0ac'),metal],10.97,1.32,z)
  b.material[1].map.rotation=0;b.material[1].map.center.set(.5,.5)
  act.add({targets:[b],enabled:()=>step<3,label:()=>'Bas',use(){
   b.position.x=10.96;setTimeout(()=>b.position.x=10.97,140)
   if(name===ORDER[step]){latches[step].position.y=.23;step++;sfx('step');progress()
    if(step===3){sfx('open');openLid.toggle();say('Son mandal da kalktı. Kapak açıldı.');note('C · Makas kutusu açıldı: damla → göz → yaprak.')}}
   else{sfx('reject');say('Düğme geri itti.',1600)}
  }})
 })
 act.add({targets:[lidMesh],enabled:()=>step<3,label:()=>'Oku',use(){
  sfx('locked');say('Kapakta: “Döşemeyi aşan dalı kökten oku.” Üç mandal kapalı.',4200);note('C · Makas kutusu: “Döşemeyi aşan dalı kökten oku.” Duvarda üç düğme: yaprak, damla, göz.')}})
 act.add({targets:[shears],enabled:()=>openLid.t>.9&&!state.shears,label:()=>'Al',use(){
  state.shears=true;shears.visible=false;sfx('pick');progress()
  say('Budama makası. Bitki engellerini keser.');note('Makas alındı. Atölyedeki çarkı ince bir dal tutuyordu.')}})

 // B4 panelleri: bakınca günlüğe not düşer
 act.add({targets:[proxy(scene,[-10.4,-7.2,0,1.7,-27.28,-27.1])],label:()=>'İncele',use(){
  say('Üç panel. İkisinde dal süpürgeliğin arkasına giriyor, üçüncüsünde üzerinden geçip döşemeye iniyor.',4800)
  note('B4 · Paneller, alttan üste: 1) yaprak, damla, göz · 2) göz, yaprak, damla · 3) damla, göz, yaprak. Yalnız üçüncüde dal süpürgeliği aşıyor.')}})

 // ── 2 · Basıncı düşür ─────────────────────────────────────────────────────────
 // C: besleme çarkı (doğu duvarı) ve onu tutan ince bağ
 const wheel=new T.Group();wheel.position.set(10.9,1.4,-11.5);scene.add(wheel)
 mesh(new T.TorusGeometry(.22,.03,8,28).rotateY(Math.PI/2),metal,0,0,0,wheel)
 for(let i=0;i<3;i++)mesh(new T.BoxGeometry(.02,.42,.025),metal,0,0,0,wheel).rotation.x=i*Math.PI/3
 const tie=new T.Group();scene.add(tie)
 for(let i=0;i<5;i++){
  const a=i*1.3,c=new T.Mesh(new T.TorusGeometry(.06+i*.012,.012,6,14),vineMat)
  c.position.set(10.86,1.4+Math.sin(a)*.17,-11.5+Math.cos(a)*.17);c.rotation.set(a,Math.PI/2,0);tie.add(c)
 }
 const curl=new T.CatmullRomCurve3([[10.97,.0,-11.2],[10.95,.6,-11.3],[10.9,1.1,-11.4],[10.88,1.5,-11.62],[10.92,1.9,-11.5],[10.97,2.3,-11.3]].map(p=>new T.Vector3(...p)))
 tie.add(new T.Mesh(new T.TubeGeometry(curl,40,.014,6),vineMat))
 // Teker ortası boş: ışın kaçmasın diye görünmez bir disk hedef olur.
 const disc=(r,parent,rot)=>{const d=new T.Mesh(new T.CircleGeometry(r,16),new T.MeshBasicMaterial({side:T.DoubleSide}));d.visible=false;if(rot)d.rotation.y=rot;parent.add(d);return d}
 const feedDisc=disc(.24,wheel,Math.PI/2)
 const feed=motion({speed:.9,move:e=>{wheel.rotation.x=-e*Math.PI*2.5}})
 moving.push(feed)
 act.add({targets:[wheel,tie,feedDisc],range:2.2,label:()=>!state.vine?'Kes':feed.open?'Beslemeyi aç':'Beslemeyi kapat',
  hold:()=>!state.vine&&state.shears?.8:0,
  start(){sfx('rustle')},
  release(){say('Elini çekince dal kolu yeniden sardı.',1800)},
  use(){
   if(!state.vine){
    if(!state.shears){sfx('locked');say('İnce bir sarmaşık çarkın kolunu tutuyor. Elle kopmuyor.');note('C · Besleme çarkı: kolunu ince bir dal tutuyor.');return}
    state.vine=true;tie.visible=false;sfx('snip');progress();dirty();say('Bağ koptu. Çark serbest.');return
   }
   sfx('valve');feed.toggle();state.feed=!feed.open;progress()
   say(state.feed?'Besleme açık.':'Besleme kapandı. Borudaki akış yavaşlıyor.',2200)
  }})

 // F: şema levhası, basınç göstergesi, cam boruda akış, tahliye vanası
 const plate=mesh(new T.PlaneGeometry(1.2,.8),mat(0xffffff,.7,{map:canvasTexture(480,320,(c,w,h)=>{
  c.fillStyle='#2e3a3a';c.fillRect(0,0,w,h);c.strokeStyle='#9fb3a8';c.lineWidth=3;c.strokeRect(10,10,w-20,h-20)
  c.fillStyle='#cfd8cc';c.font='bold 22px Arial';c.textAlign='center';c.fillText('SULAMA HATTI',w/2,44)
  c.font='16px Arial';c.lineWidth=7
  const node=(x,y,t)=>{c.strokeStyle='#cfd8cc';c.strokeRect(x-48,y-20,96,40);c.fillText(t,x,y+6)}
  c.strokeStyle='#7fa59a';c.beginPath();c.moveTo(120,150);c.lineTo(360,150);c.moveTo(240,150);c.lineTo(240,230);c.stroke()
  node(80,150,'DEPO');node(400,150,'SERA');node(240,250,'TAHLİYE')
  drawSymbol(c,'damla',160,128,26,'#7fa59a');drawSymbol(c,'damla',320,128,26,'#7fa59a')
  c.fillStyle='#e6d9a8';c.font='italic 19px Georgia';c.fillText('Önce beslemeyi durdur, sonra suyu boşalt.',w/2,300)
 })}),6.6,1.55,-19.83)
 plate.castShadow=false
 const gauge=new T.Group();gauge.position.set(8.2,1.55,-19.82);scene.add(gauge)
 mesh(new T.CylinderGeometry(.16,.16,.05,28).rotateX(Math.PI/2),brass,0,0,0,gauge)
 mesh(new T.CircleGeometry(.14,28),mat(0xffffff,.5,{map:canvasTexture(128,128,(c,w,h)=>{
  c.fillStyle='#e8e2cf';c.fillRect(0,0,w,h);c.strokeStyle='#222';c.lineWidth=3
  for(let i=0;i<=10;i++){const a=Math.PI*(.75+i*.15);c.beginPath();c.moveTo(64+Math.cos(a)*44,64+Math.sin(a)*44);c.lineTo(64+Math.cos(a)*54,64+Math.sin(a)*54);c.stroke()}
  c.fillStyle='#a33';c.font='bold 14px Arial';c.fillText('0',22,104);c.fillText('BAR',50,98)
 })}),0,0,.027,gauge)
 const needle=mesh(new T.BoxGeometry(.11,.008,.004).translate(.045,0,0),mat(0x9a1c14,.5),0,0,.032,gauge)
 const water=new T.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=16;c.height=64;const x=c.getContext('2d');x.fillStyle='#5d8f96';x.fillRect(0,0,16,64);x.fillStyle='#bfe3e6';for(let i=0;i<64;i+=16)x.fillRect(0,i,16,6);return c})())
 water.wrapS=water.wrapT=T.RepeatWrapping;water.repeat.set(1,10)
 mesh(new T.CylinderGeometry(.045,.045,4.5,10).rotateX(Math.PI/2),mat(0xffffff,.2,{map:water,transparent:true,opacity:.75}),10.85,2.4,-16.3).castShadow=false
 const drainWheel=mesh(new T.TorusGeometry(.16,.03,8,24),metal,9.2,1.5,-19.8)
 const spray=new T.Mesh(new T.ConeGeometry(.16,.55,14,1,true).rotateX(-Math.PI/2).translate(0,0,.3),new T.MeshBasicMaterial({color:0xcfe6ea,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}))
 spray.position.set(9.2,1.5,-19.8);scene.add(spray)
 const drain=motion({speed:1.1,move:e=>{drainWheel.rotation.z=e*Math.PI*2}})
 moving.push(drain)
 act.add({targets:[plate],label:()=>'Oku',use(){say('“Önce beslemeyi durdur, sonra suyu boşalt.” Depo, sera ve tahliye hatları ayrı çizilmiş.',4400);note('F · Levha: “Önce beslemeyi durdur, sonra suyu boşalt.”')}})
 act.add({targets:[gauge],label:()=>'İncele',use(){say(state.pressure>0?`İbre ${Math.round(state.pressure*6)} barda.`:'İbre sıfırda.',2000)}})
 act.add({targets:[drainWheel,disc(.18,drainWheel)],enabled:()=>state.pressure>0,label:()=>drain.open?'Tahliyeyi kapat':'Tahliyeyi aç',use(){
  sfx('valve');drain.toggle();state.drain=drain.open;progress()
  if(state.drain&&state.feed){state.sprayed=true;sfx('spray');say('Su geri püskürdü! Besleme hâlâ açık.',2600)}
  if(!state.drain)state.sprayed=false
  if(state.drain&&!state.feed&&!state.sprayed){sfx('drain');say('Su boşalıyor. İbre iniyor.',2400)}
 }})

 // E: zehirli ana kök. Basınç varken dikenler açık; sıfırda kapanır ve kök kesilebilir.
 const root=new T.Group();root.position.set(-2,0,-18.6);scene.add(root)
 const trunk=mesh(new T.CylinderGeometry(.35,.6,4.2,10),rootMat,0,2.1,0,root)
 const stump=mesh(new T.CylinderGeometry(.5,.62,.5,10),rootMat,-2,.25,-18.6);stump.visible=false
 const thorns=[],sacs=[]
 for(let i=0;i<26;i++){
  const a=i*2.4,y=.4+(i*.137%1)*3.4,r=.6-.25*y/4.2
  const t=mesh(new T.ConeGeometry(.035,.22,6),mat(0x5a4632,.8),Math.cos(a)*r,y,Math.sin(a)*r,root)
  t.lookAt(-2+Math.cos(a)*9,y,-18.6+Math.sin(a)*9);t.rotateX(Math.PI/2);thorns.push(t)
  if(i%3===0)sacs.push(mesh(new T.SphereGeometry(.12,12,8),mat(0x6d7a3a,.4),Math.cos(a+1)*(r+.05),y+.2,Math.sin(a+1)*(r+.05),root))
 }
 let hissAt=0
 act.add({targets:[trunk],label:()=>state.root?'':state.pressure>0?'Kök basınç altında':'Kes',
  enabled:()=>!state.root,
  hold:()=>state.pressure<=0&&state.shears?2:0,
  start(){sfx('rustle')},
  release(){say('Kesik yarım kaldı.',1400)},
  use(){
   if(state.pressure>0){sfx('hiss');say('Keseler şişkin, dikenler açık. Bıçak işareti yerine bir vana simgesi görüyorsun.',4200);note('E · Ana kök basınç altında. Su başka yerden geliyor.');return}
   if(!state.shears){say('Kök gevşemiş ama elle kopmuyor.');return}
   state.root=true;progress();sfx('wire');sfx('fall')
   trunk.visible=false;thorns.forEach(t=>t.visible=false);sacs.forEach(s=>s.visible=false);stump.visible=true;dirty()
   frontRoot.userData.retract=true
   say('Kök koptu. Gergin bir tel boşalıp antreye doğru sürüklendi.',4200);note('E · Kök kesildi. Antreye giden tel serbest kaldı.')
  }})

 // ── 3 · Son sürgü ──────────────────────────────────────────────────────────────
 // Saksılar: kenarlarında 1–3 çentik, diplerinde işaret. Elde çevrilince dip görünür.
 const POTS=[[1.2,2,'yaprak'],[2.0,3,'damla'],[2.8,1,'goz']]
 for(const [x,n,name] of POTS){
  const pot=new T.Group();pot.position.set(x,0,-19.45);scene.add(pot)
  mesh(new T.CylinderGeometry(.18,.13,.34,16),mat(0x9a5a3a,.85),0,.17,0,pot)
  mesh(new T.CylinderGeometry(.16,.16,.02,16),mat(0x3a2a1c,1),0,.33,0,pot)
  for(let k=0;k<n;k++)mesh(new T.BoxGeometry(.016,.06,.02),mat(0x1d1712,1),(k-(n-1)/2)*.05,.31,.172,pot)
  const base=mesh(new T.CircleGeometry(.12,20).rotateX(Math.PI/2),mat(0xffffff,.8,{map:canvasTexture(128,128,(c,w,h)=>{c.fillStyle='#7c4a30';c.fillRect(0,0,w,h);drawSymbol(c,name,64,64,80,'#e2d3b0')})}),0,-.002,0,pot)
  base.castShadow=false
  act.add({targets:[pot],label:()=>'İncele',use(){
   held.pick(pot,{base:new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.5),distance:.7,
    onStart(){sfx('pick');dirty()},onEnd(){sfx('pick');dirty()}})
   note(`E · Saksı: ${n} çentik, dibinde ${name==='goz'?'göz':name}.`)
  }})
 }

 // A: dış kapının yanındaki kilit levhası. Üç pim yuvası 1–3 çentikli; üç işaret tuşu.
 const lock=new T.Group();lock.position.set(1.32,1.45,4.9);lock.rotation.y=Math.PI;scene.add(lock)
 mesh(new T.BoxGeometry(.34,.5,.04),brass,0,0,0,lock)
 const face=mesh(new T.PlaneGeometry(.32,.48),mat(0xffffff,.45,{metalness:.5,map:canvasTexture(160,240,(c,w,h)=>{
  c.fillStyle='#8a6d3a';c.fillRect(0,0,w,h);c.strokeStyle='#5a4524';c.lineWidth=4;c.strokeRect(6,6,w-12,h-12)
  for(let i=0;i<3;i++){const x=34+i*46;c.fillStyle='#2a2016';c.fillRect(x-12,30,24,60)
   for(let k=0;k<=i;k++){c.fillStyle='#2a2016';c.fillRect(x-(i*6)+k*12-2,100,4,12)}}
  c.fillStyle='#d9c79a';c.font='bold 13px Georgia';c.textAlign='center';c.fillText('BAKIM',w/2,226)
 })}),0,0,.021,lock)
 face.castShadow=false
 const pins=[0,1,2].map(i=>mesh(new T.BoxGeometry(.022,.05,.01),mat(0xd8d2c0,.3,{metalness:.8}),(i-1)*.0975,.135,.024,lock))
 const potRelief=mesh(new T.PlaneGeometry(.08,.08),mat(0xffffff,.5,{transparent:true,map:canvasTexture(64,64,(c)=>{c.fillStyle='#d9c79a';c.beginPath();c.moveTo(14,16);c.lineTo(50,16);c.lineTo(44,52);c.lineTo(20,52);c.fill()})}),0,-.15,.024,lock)
 potRelief.visible=false
 const CODE=['goz','yaprak','damla'],entry=[]
 ;[['yaprak',-.0975],['goz',0],['damla',.0975]].forEach(([name,x])=>{
  const k=mesh(new T.BoxGeometry(.075,.075,.025),[brass,brass,brass,brass,symbolMat(name,'#3a2c18','#e2d3b0'),brass],x,-.06,.025,lock)
  act.add({targets:[k],enabled:()=>!state.solved,label:()=>'Bas',use(){
   if(!state.root){sfx('locked');say('Tuşlar basmıyor. Kilidin arkasından gergin bir tel geçiyor; tel cam kapıya doğru uzanıyor.',4400);return}
   k.position.z=.018;setTimeout(()=>k.position.z=.025,140)
   entry.push(name);pins[entry.length-1].position.y=.175;sfx('pin')
   if(entry.length<3)return
   if(entry.join()===CODE.join()){state.solved=true;state.pins=3;progress();sfx('open');say('Üç pim kalktı. Kol artık iniyor.');note('A · Kilit açıldı: göz → yaprak → damla.');return}
   const firstOrder=entry.join()===ORDER.join()
   entry.length=0;setTimeout(()=>{pins.forEach(p=>p.position.y=.135);sfx('reject')},350)
   if(firstOrder){potRelief.visible=true;say('Aynı sıra burada işlemiyor. Levhanın altında küçük bir saksı kabartması beliriyor.',4400)}
   else say('Pimler düştü.',1600)
  }})
 })
 act.add({targets:[face],enabled:()=>!state.solved,label:()=>'İncele',use(){
  say('Bakım levhası: üç pim yuvası, altlarında bir, iki ve üç çentik. Altında üç işaretli tuş.',4200);note('A · Kilit: pim yuvaları 1, 2, 3 çentikli. Tuşlar: yaprak, göz, damla.')}})
 // Alt sürgüyü tutan kök: ana kök kesilince geri çekilir.
 const frontRoot=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-1.6,0,4.3],[-1.2,.05,4.55],[-.85,.1,4.74],[-.55,.13,4.8]].map(p=>new T.Vector3(...p))),24,.065,7),rootMat)
 frontRoot.castShadow=true;scene.add(frontRoot)

 // ── Perde (E–B1): iki boğum, her biri 1,2 sn; tamamlanan kesim korunur ──────────
 act.add({targets:[proxy(scene,layout.spots.curtain)],enabled:()=>state.curtain<2,
  label:()=>state.shears?`Kes · ${state.curtain}/2 boğum`:'Kes',
  hold:()=>state.shears?1.2:0,
  start(){sfx('rustle')},
  use(){
   if(!state.shears){say('Çapraz lifli, iki boğumlu bir örgü. Kesmek için makas gerekiyor.');note('E–B1 · Sarmaşık perdesi: makas gerek.');return}
   state.curtain++;sfx('snip');progress()
   if(state.curtain<2){say('Birinci boğum koptu.',1800);return}
   sfx('tear');layout.curtain.userData.fall=0;walk.open.add('curtain')
   say('Perde çerçevesiyle birlikte düştü. Ses iki oda öteye kadar gitti.',3200);note('E–B1 · Perde kesildi: seradan salona kestirme açık.')
  }})

 // ── Dış kapı ───────────────────────────────────────────────────────────────────
 const exit=motion({speed:.5,move:e=>{parts.front.rotation.y=-1.2*e}})
 moving.push(exit)
 act.add({targets:[parts.front],enabled:()=>!exit.open,label:()=>'Aç',use(){
  if(!state.root){sfx('locked');say('Kilitli. Alt sürgüyü kalın bir kök tutuyor, kilitten üç boş pim sesi geliyor.');return}
  if(!state.solved){sfx('locked');say('Kök çekilmiş. Kilitten hâlâ üç boş pim sesi geliyor.');return}
  sfx('latch');sfx('creak');exit.toggle();g.finish()
 }})

 // ── İpucu sistemi: 100 sn ilerleme yoksa günlük eksik ilişkiyi tarif eder ─────────
 function hint(){
  if(!state.shears)return 'Kutudaki işaretler bir dalın üzerinde de vardı.'
  if(!state.vine)return 'Atölyedeki çarkı ince bir dal tutuyordu. Makas artık sende.'
  if(state.pressure>0)return state.sprayed?'Tahliyeyi kapat; önce besleme durmalı.':'Su depodan seraya akıyor. Önce kaynağı kes, sonra boşalt.'
  if(!state.root)return 'Sera sessizleşti. Kök artık kesilebilir.'
  if(!state.solved)return 'Saksıların çentikleri ile kilidin çentikleri aynı.'
  return 'Kapı açık.'
 }

 return {state,
  update(dt,t,player){
   // Basınç: besleme kapalı ve tahliye düzgün açıksa düşer.
   if(state.pressure>0){
    if(!state.feed&&state.drain&&!state.sprayed)state.pressure=Math.max(0,state.pressure-dt/6)
    if(state.pressure===0){progress();sfx('hiss');say('İbre sıfıra indi. Seradan gelen tıslama kesildi.',3200);note('F · Basınç sıfır. E’deki kökün dikenleri kapandı.')}
   }
   needle.rotation.z=Math.PI*(1.25-1.5*state.pressure)
   const p=state.pressure
   thorns.forEach(o=>o.scale.setScalar(.15+.85*p));sacs.forEach((o,i)=>o.scale.setScalar(.5+.5*p+.04*Math.sin(t*3+i)*p))
   water.offset.y-=dt*(state.feed?1.6:state.drain&&!state.sprayed&&p>0?-1:0)
   spray.material.opacity=state.sprayed?.22+.08*Math.sin(t*30):0
   if(p>0&&!state.root&&t>hissAt&&Math.hypot(player.x+2,player.z+18.6)<4.5){hissAt=t+2.5+Math.random()*2;sfx('hiss')}
   if(frontRoot.userData.retract&&frontRoot.scale.x>.01){frontRoot.scale.setScalar(Math.max(.01,frontRoot.scale.x-dt*.6));dirty()}
   if(layout.curtain.userData.fall!==undefined&&layout.curtain.visible){
    const c=layout.curtain,f=c.userData.fall+=dt
    // Çerçeve çöker; zeminde kopuk saplar kalır.
    c.scale.y=Math.max(.05,1-1.6*f*f);dirty()
    if(c.scale.y===.05)delete c.userData.fall
   }
   if(!state.solved&&performance.now()-state.last>100000){progress();say('Günlük: '+hint(),5200)}
  }}
}
