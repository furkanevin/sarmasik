import * as T from 'three'
import {CLOCKS} from './layout.js'

// Üç pim, üç bulmaca (tasarım belgesi, 07. sayfa). Dış kapının kilidinde üç boş pim var;
// her çözüm birini kaldırır. Oyun hiçbir yerde "şunu yap" demez: kilit biçimiyle sorar,
// ev cevaplar.
//  Pim 1 · Durmuş saatler  labirent → C : her on yılın saati başka bir saatte durmuş.
//          Kutunun dört kadranı o on yılların malzemesinden; rakamı saat verir.
//  Pim 2 · Su              C → F → E : cevap ilk dakikada okunan günlükte ("önce beslemeyi kes").
//          Makasla çarktaki dal kesilir, besleme kapanır, tahliye açılır, basınç düşer.
//  Pim 3 · Kök             E : antredeki kilit telinin öbür ucu köke sarılı. Kök kesilince tel boşalır.
// Perde (E–B1) makasla iki boğumda kesilir: isteğe bağlı kestirme.
export function puzzles(g){
 const {scene,act,held,moving,motion,proxy,say,sfx,note,walk,layout,parts,dirty}=g
 const state={code:[0,0,0,0],shears:false,vine:false,feed:true,drain:false,sprayed:false,pressure:1,root:false,pins:0,curtain:0}
 const mat=(color,rough=.7,extra={})=>new T.MeshStandardMaterial({color,roughness:rough,...extra})
 const metal=mat(0x5c6266,.45,{metalness:.6}),brass=mat(0xb08d48,.35,{metalness:.8}),olive=mat(0x3f4a2c,.6,{metalness:.3})
 const steel=mat(0xc8ccd0,.25,{metalness:.9}),vineMat=mat(0x3a4a22,.9),rootMat=mat(0x3b2a1a,.95)
 const mesh=(geo,m,x,y,z,parent=scene)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
 const tube=(points,r,m)=>new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),64,r,6),m)
 const progress=()=>{state.last=performance.now()}
 progress()

 // Kilitteki pimler. Her bulmaca birini kaldırır; ses evin her yerinden duyulur.
 const pins=[]
 function raisePin(){
  pins[state.pins].position.y=.155;state.pins++;progress()
  sfx('pin');setTimeout(()=>sfx('latch'),260)
  setTimeout(()=>say(state.pins<3?'Antre tarafından metalik bir tık sesi geldi.':'Antreden üçüncü tık sesi geldi. Kilit boşaldı.',3000),3300)
 }

 // ── Pim 1 · Durmuş saatler ──────────────────────────────────────────────────────
 const HOUR={7:'yedide',2:'ikide',9:'dokuzda',3:'üçte'}
 for(const c of layout.clocks){
  const info=CLOCKS[c.era],[x,z]=c.at,nx=Math.sign(Math.round(c.stand[0]-x)),nz=Math.sign(Math.round(c.stand[1]-z))
  // İnce hedef: yalnız duvarın önünde; arkadan bakan biri duvara çarpar.
  const span=(v,n)=>n?[Math.min(v,v+n*.1),Math.max(v,v+n*.1)]:[v-.25,v+.25]
  act.add({targets:[proxy(scene,[...span(x,nx),1.75,2.25,...span(z,nz)])],label:()=>'İncele',use(){
   const text=`${info.name[0].toUpperCase()+info.name.slice(1)} çerçeveli duvar saati. Tam ${HOUR[info.hour]} durmuş.`
   say(text,3000);note(text)
  }})
 }
 // Atölyedeki alet kutusu: üzerinde yazı yok, önünde dört kadran.
 const box=new T.Group();box.position.set(10.45,.9,-8.9);scene.add(box)
 for(const [w,h,d,x,y,z] of [[.5,.012,.6,0,.006,0],[.012,.2,.6,-.244,.1,0],[.012,.2,.6,.244,.1,0],[.5,.2,.012,0,.1,-.294],[.5,.2,.012,0,.1,.294]])mesh(new T.BoxGeometry(w,h,d),olive,x,y,z,box)
 const lid=new T.Group();lid.position.set(.25,.2,0);box.add(lid)
 const stencil=canvas(256,320,(c,w,h)=>{c.fillStyle='#3f4a2c';c.fillRect(0,0,w,h);c.fillStyle='#b9b291';c.textAlign='center';c.font='bold 34px Arial';c.fillText('BAHÇE',w/2,150);c.fillText('BAKIM',w/2,192)})
 stencil.center.set(.5,.5);stencil.rotation=-Math.PI/2
 const lidMesh=mesh(new T.BoxGeometry(.52,.025,.62),[olive,olive,mat(0xffffff,.6,{map:stencil}),olive,olive,olive],-.25,.012,0,lid)
 const shears=new T.Group();shears.position.set(0,.07,0);shears.rotation.y=.4;box.add(shears)
 for(const k of [-1,1]){
  mesh(new T.BoxGeometry(.24,.012,.022),metal,.08,0,k*.012,shears).rotation.y=k*.12
  mesh(new T.TorusGeometry(.035,.01,6,14).rotateX(Math.PI/2),mat(0x8a2a1e,.5),-.07,0,k*.05,shears)
 }
 // Küçük bir nesne: kamera hafifçe sallanınca ışın kaçmasın diye görünmez, biraz büyük bir hedef
 const grab=new T.Mesh(new T.BoxGeometry(.3,.06,.2),new T.MeshBasicMaterial());grab.visible=false;shears.add(grab)
 const openLid=motion({speed:1.2,move:e=>{lid.rotation.z=-1.75*e}})
 moving.push(openLid)
 const digits=[...Array(10)].map((_,n)=>canvas(64,80,(c,w,h)=>{c.fillStyle='#ece6d2';c.fillRect(0,0,w,h);c.fillStyle='#1d1b18';c.font='bold 58px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(n),w/2,h/2+3)}))
 const ERAS=[1950,1970,1990,2010],CODE=ERAS.map(e=>CLOCKS[e].hour),drums=[]
 ERAS.forEach((era,i)=>{
  const c=CLOCKS[era],z=-.18+i*.12
  // Kadran: on yılın malzemesinden bir tambur, önünde rakam penceresi
  const drum=mesh(new T.CylinderGeometry(.045,.045,.085,10).rotateX(Math.PI/2),mat(c.rim,c.rough,{metalness:c.metal}),-.275,.1,z,box)
  for(const k of [-1,1])mesh(new T.BoxGeometry(.03,.11,.008),mat(c.rim,c.rough,{metalness:c.metal}),-.262,.1,z+k*.049,box)
  const win=mesh(new T.PlaneGeometry(.042,.052).rotateY(-Math.PI/2),new T.MeshStandardMaterial({map:digits[0],roughness:.5}),-.322,.1,z,box)
  win.castShadow=false;drums.push(drum)
  act.add({targets:[drum,win],enabled:()=>!state.pins,label:()=>'Çevir',use(){
   state.code[i]=(state.code[i]+1)%10;win.material.map=digits[state.code[i]];drum.userData.turn=(drum.userData.turn||0)+1;sfx('button')
   if(state.code.join()===CODE.join()){progress();sfx('open');openLid.toggle();raisePin();say('Kadranlar yerine oturdu. Kapak açıldı.');note('C · Alet kutusu açıldı: '+CODE.join(' '))}
  }})
 })
 act.add({targets:[lidMesh],enabled:()=>!state.pins,label:()=>'İncele',use(){
  sfx('locked');const t='Kilitli bir alet kutusu. Önünde dört kadran var: koyu bakalit, turuncu, gri ve beyaz.';say(t,4200);note('C · '+t)}})
 act.add({targets:[shears],enabled:()=>openLid.t>.9&&!state.shears,label:()=>'Al',use(){
  state.shears=true;shears.visible=false;sfx('pick');progress()
  say('Budama makası. Ağzı, fotoğraflardaki kesik izlerine tıpatıp uyuyor.',4200);note('Makas alındı. Ağzı fotoğraflardaki kesiklere uyuyor.')}})

 // ── Pim 2 · Su ─────────────────────────────────────────────────────────────────
 // C: besleme çarkı ve onu tutan ince bağ
 const wheel=new T.Group();wheel.position.set(10.9,1.4,-11.5);scene.add(wheel)
 mesh(new T.TorusGeometry(.22,.03,8,28).rotateY(Math.PI/2),metal,0,0,0,wheel)
 for(let i=0;i<3;i++)mesh(new T.BoxGeometry(.02,.42,.025),metal,0,0,0,wheel).rotation.x=i*Math.PI/3
 const tie=new T.Group();scene.add(tie)
 for(let i=0;i<5;i++){
  const a=i*1.3,c=new T.Mesh(new T.TorusGeometry(.06+i*.012,.012,6,14),vineMat)
  c.position.set(10.86,1.4+Math.sin(a)*.17,-11.5+Math.cos(a)*.17);c.rotation.set(a,Math.PI/2,0);tie.add(c)
 }
 tie.add(tube([[10.97,.0,-11.2],[10.95,.6,-11.3],[10.9,1.1,-11.4],[10.88,1.5,-11.62],[10.92,1.9,-11.5],[10.97,2.3,-11.3]],.014,vineMat))
 // Teker ortası boş: ışın kaçmasın diye görünmez bir disk hedef olur.
 const disc=(r,parent,rot)=>{const d=new T.Mesh(new T.CircleGeometry(r,16),new T.MeshBasicMaterial({side:T.DoubleSide}));d.visible=false;if(rot)d.rotation.y=rot;parent.add(d);return d}
 const feed=motion({speed:.9,move:e=>{wheel.rotation.x=-e*Math.PI*2.5}})
 moving.push(feed)
 act.add({targets:[wheel,tie,disc(.24,wheel,Math.PI/2)],range:2.2,label:()=>!state.vine?'Kes':feed.open?'Beslemeyi aç':'Beslemeyi kapat',
  hold:()=>!state.vine&&state.shears?.8:0,
  start(){sfx('rustle')},
  release(){say('Elini çekince dal kolu yeniden sardı.',1800)},
  use(){
   if(!state.vine){
    if(!state.shears){sfx('locked');say('İnce bir sarmaşık çarkın kolunu sarmış. Elle kopmuyor.');note('C · Duvardaki çarkı ince bir dal tutuyor.');return}
    state.vine=true;tie.visible=false;sfx('snip');progress();dirty();say('Dal koptu. Çark serbest.');return
   }
   sfx('valve');feed.toggle();state.feed=!feed.open;progress()
   say(state.feed?'Çark açıldı. Borularda su sesi.':'Çark kapandı. Borulardaki su sesi azalıyor.',2200)
  }})
 // F: yalnızca boru şeması (talimat yok), gösterge, cam boruda akış, tahliye vanası
 const plate=mesh(new T.PlaneGeometry(1.2,.8),mat(0xffffff,.7,{map:canvas(480,320,(c,w,h)=>{
  c.fillStyle='#2e3a3a';c.fillRect(0,0,w,h);c.strokeStyle='#9fb3a8';c.lineWidth=3;c.strokeRect(10,10,w-20,h-20)
  c.fillStyle='#cfd8cc';c.font='bold 22px Arial';c.textAlign='center';c.fillText('SULAMA HATTI',w/2,44)
  c.font='16px Arial';c.lineWidth=7
  const node=(x,y,t)=>{c.strokeStyle='#cfd8cc';c.strokeRect(x-56,y-20,112,40);c.fillText(t,x,y+6)}
  c.strokeStyle='#7fa59a';c.beginPath();c.moveTo(130,140);c.lineTo(350,140);c.moveTo(240,140);c.lineTo(240,230);c.stroke()
  node(76,140,'BESLEME');node(404,140,'SERA');node(240,250,'TAHLİYE')
  c.fillStyle='#7fa59a';for(const x of [170,300]){c.beginPath();c.moveTo(x,130);c.lineTo(x+16,140);c.lineTo(x,150);c.fill()}
 })}),6.6,1.55,-19.83)
 plate.castShadow=false
 const gauge=new T.Group();gauge.position.set(8.2,1.55,-19.82);scene.add(gauge)
 mesh(new T.CylinderGeometry(.16,.16,.05,28).rotateX(Math.PI/2),brass,0,0,0,gauge)
 mesh(new T.CircleGeometry(.14,28),mat(0xffffff,.5,{map:canvas(128,128,(c)=>{
  c.fillStyle='#e8e2cf';c.fillRect(0,0,128,128);c.strokeStyle='#222';c.lineWidth=3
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
 act.add({targets:[plate],label:()=>'İncele',use(){const t='Sulama hattı şeması: besleme, sera ve tahliye.';say(t,3000);note('F · '+t)}})
 act.add({targets:[gauge],label:()=>'İncele',use(){say(state.pressure>0?`İbre ${Math.round(state.pressure*6)} barda.`:'İbre sıfırda.',2000)}})
 act.add({targets:[drainWheel,disc(.18,drainWheel)],enabled:()=>state.pressure>0,label:()=>drain.open?'Tahliyeyi kapat':'Tahliyeyi aç',use(){
  sfx('valve');drain.toggle();state.drain=drain.open;progress()
  if(state.drain&&state.feed){state.sprayed=true;sfx('spray');say('Su vanadan geri püskürdü.',2600);note('F · Tahliyeyi açınca su geri püskürdü.')}
  if(!state.drain)state.sprayed=false
  if(state.drain&&!state.feed&&!state.sprayed){sfx('drain');say('Su boşalıyor. İbre iniyor.',2400)}
 }})

 // ── Pim 3 · Kök ────────────────────────────────────────────────────────────────
 // Zehirli ana kök: basınç varken dikenler açık. Köke antredeki kilidin teli sarılı.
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
 // Tel: köke sarılı, döşemedeki pirinç halkadan aşağı iner. Antredeki kilitte aynı halka var.
 const coil=[];for(let k=0;k<=60;k++){const a=k*.42,y=.25+k*.022,r=.6-.25*y/4.2+.02;coil.push([-2+Math.cos(a)*r,y,-18.6+Math.sin(a)*r])}
 coil.unshift([-1.3,.01,-18.3],[-1.38,.05,-18.4])
 const rootWire=tube(coil,.008,steel);scene.add(rootWire)
 const grommet=(x,z)=>mesh(new T.TorusGeometry(.04,.012,8,20).rotateX(Math.PI/2),brass,x,.006,z)
 grommet(-1.3,-18.3)
 let hissAt=0
 act.add({targets:[trunk,rootWire],enabled:()=>!state.root,label:()=>state.pressure>0?'İncele':'Kes',
  hold:()=>state.pressure<=0&&state.shears?2:0,
  start(){sfx('rustle')},
  release(){say('Kesik yarım kaldı.',1400)},
  use(){
   if(state.pressure>0){sfx('hiss');say('Keseler şişkin, dikenler açık. Köke gergin bir çelik tel sarılmış; tel döşemedeki pirinç bir halkadan aşağı iniyor.',5200);note('E · Köke gergin bir çelik tel sarılı; döşemedeki pirinç halkadan aşağı iniyor.');return}
   if(!state.shears){say('Dikenler inmiş ama kök elle kopmuyor.');return}
   state.root=true;sfx('wire');sfx('fall')
   trunk.visible=false;thorns.forEach(t=>t.visible=false);sacs.forEach(s=>s.visible=false);rootWire.visible=false;stump.visible=true;dirty()
   frontRoot.userData.retract=true;frontWire.visible=false
   say('Kök koptu. Tel boşaldı ve döşemenin altına doğru hızla çekildi.',4200);note('E · Kök kesildi, tel boşaldı.')
   raisePin()
  }})
 // Saksılar: dekor
 for(const x of [1.2,2.0,2.8]){
  mesh(new T.CylinderGeometry(.18,.13,.34,16),mat(0x9a5a3a,.85),x,.17,-19.45)
  mesh(new T.CylinderGeometry(.16,.16,.02,16),mat(0x3a2a1c,1),x,.33,-19.45)
 }

 // ── Antre: dış kapının kilidi ───────────────────────────────────────────────────
 // Üç pim yuvası. Levhanın altından gergin bir tel çıkıp döşemedeki pirinç halkaya iner.
 const lock=new T.Group();lock.position.set(1.32,1.45,4.9);lock.rotation.y=Math.PI;scene.add(lock)
 mesh(new T.BoxGeometry(.26,.34,.04),brass,0,0,0,lock)
 const face=mesh(new T.PlaneGeometry(.24,.32),mat(0xffffff,.45,{metalness:.5,map:canvas(150,200,(c,w,h)=>{
  c.fillStyle='#8a6d3a';c.fillRect(0,0,w,h);c.strokeStyle='#5a4524';c.lineWidth=4;c.strokeRect(6,6,w-12,h-12)
  for(let i=0;i<3;i++){c.fillStyle='#2a2016';c.fillRect(38+i*37-11,34,22,80)}
  c.fillStyle='#d9c79a';c.font='bold 15px Georgia';c.textAlign='center';c.fillText('BAKIM',w/2,170)
 })}),0,0,.021,lock)
 face.castShadow=false
 for(let i=0;i<3;i++)pins.push(mesh(new T.BoxGeometry(.018,.05,.01),mat(0xd8d2c0,.3,{metalness:.8}),(i-1)*.074,.055,.024,lock))
 const frontWire=tube([[1.32,1.28,4.875],[1.32,.7,4.885],[1.31,.12,4.86],[1.26,.02,4.75]],.008,steel);scene.add(frontWire)
 grommet(1.26,4.75)
 act.add({targets:[face,frontWire],enabled:()=>state.pins<3,label:()=>'İncele',use(){
  const t='Bakım levhası: üç pim yuvası. Levhanın altından gergin bir çelik tel çıkıp döşemedeki pirinç bir halkadan aşağı iniyor.'
  say(`${t} ${state.pins?`${state.pins} pim kalkmış.`:''}`,5200);note('A · '+t)}})
 // Alt sürgüyü tutan kök: ana kök kesilince geri çekilir.
 const frontRoot=tube([[-1.6,0,4.3],[-1.2,.05,4.55],[-.85,.1,4.74],[-.55,.13,4.8]],.065,rootMat)
 // Kökün duvar dibindeki ucuna göre ölçeklensin: geri çekilirken yerinden kaymasın.
 frontRoot.geometry.translate(1.6,0,-4.3);frontRoot.position.set(-1.6,0,4.3)
 frontRoot.castShadow=true;scene.add(frontRoot)

 // ── Perde (E–B1): iki boğum, her biri 1,2 sn; tamamlanan kesim korunur ──────────
 act.add({targets:[proxy(scene,layout.spots.curtain)],enabled:()=>state.curtain<2,
  label:()=>state.shears?`Kes · ${state.curtain}/2 boğum`:'Kes',
  hold:()=>state.shears?1.2:0,
  start(){sfx('rustle')},
  use(){
   if(!state.shears){say('Çapraz lifli, iki boğumlu bir örgü. Elle kopmuyor.');note('E–B1 · Sarmaşık perdesi: çapraz lifli, iki boğumlu.');return}
   state.curtain++;sfx('snip');progress()
   if(state.curtain<2){say('Birinci boğum koptu.',1800);return}
   sfx('tear');layout.curtain.userData.fall=0;walk.open.add('curtain')
   say('Perde çerçevesiyle birlikte çöktü. Ses iki oda öteye kadar gitti.',3200)
  }})

 // ── Dış kapı ───────────────────────────────────────────────────────────────────
 const exit=motion({speed:.5,move:e=>{parts.front.rotation.y=-1.2*e}})
 moving.push(exit)
 act.add({targets:[parts.front],enabled:()=>!exit.open,label:()=>'Aç',use(){
  if(state.pins<3){
   sfx('locked')
   say(state.pins?`Kilitli. ${3-state.pins} pim hâlâ boş.${state.root?'':' Alt sürgüyü bir kök tutuyor.'}`:'Kilitli. Alt sürgüyü kalın bir kök tutuyor, kilitten üç boş pim sesi geliyor.')
   return
  }
  sfx('latch');sfx('creak');exit.toggle();g.finish()
 }})

 // ── İpucu: 100 sn ilerleme yoksa günlük yön gösterir, talimat vermez ─────────────
 function hint(){
  if(!state.pins)return 'Bütün saatler aynı gece durmuş olamaz.'
  if(!state.vine)return 'Çarkı tutan şey de bir bitki.'
  if(state.pressure>0)return state.sprayed?'İlk sayfada bunu zaten yazmışım.':'Su bir yerden geliyor, bir yere gidiyor.'
  if(!state.root)return 'Kapıdaki tel nereye iniyordu?'
  return 'Kapı.'
 }

 return {state,
  update(dt,t,player){
   if(state.pressure>0){
    if(!state.feed&&state.drain&&!state.sprayed)state.pressure=Math.max(0,state.pressure-dt/6)
    if(state.pressure===0){sfx('hiss');say('İbre sıfıra indi. Seradan gelen tıslama kesildi.',3200);note('F · Basınç sıfır.');raisePin()}
   }
   needle.rotation.z=Math.PI*(1.25-1.5*state.pressure)
   const p=state.pressure
   thorns.forEach(o=>o.scale.setScalar(.15+.85*p));sacs.forEach((o,i)=>o.scale.setScalar(.5+.5*p+.04*Math.sin(t*3+i)*p))
   water.offset.y-=dt*(state.feed?1.6:state.drain&&!state.sprayed&&p>0?-1:0)
   spray.material.opacity=state.sprayed?.22+.08*Math.sin(t*30):0
   for(const d of drums){const goal=-(d.userData.turn||0)*Math.PI/5;if(d.rotation.z!==goal)d.rotation.z+=Math.max(-dt*6,goal-d.rotation.z)}
   if(p>0&&!state.root&&t>hissAt&&Math.hypot(player.x+2,player.z+18.6)<4.5){hissAt=t+2.5+Math.random()*2;sfx('hiss')}
   if(frontRoot.userData.retract&&frontRoot.scale.x>.01){frontRoot.scale.setScalar(Math.max(.01,frontRoot.scale.x-dt*.6));dirty()}
   if(layout.curtain.userData.fall!==undefined){
    const c=layout.curtain,f=c.userData.fall+=dt
    c.scale.y=Math.max(.05,1-1.6*f*f);dirty()
    if(c.scale.y===.05)delete c.userData.fall
   }
   if(state.pins<3&&performance.now()-state.last>100000){progress();say('Günlük: '+hint(),5200)}
  }}
}
