import * as T from 'three'
import {CLOCKS,ROOTS} from './layout.js'
import {PAINTINGS} from './photo.js'
import {scar,describe} from './graft.js'
import {placeCards} from './graft-cards.js'
import {graftLock} from './graft-lock.js'
import {makeTin,bark,growth} from './tin.js'

// Üç bulmaca (tasarım belgesi, 07. sayfa). Dış kapının kilidinde iki boş pim ve bir anahtar
// deliği var. Oyun hiçbir yerde "şunu yap" demez: kilit biçimiyle sorar, ev cevaplar.
//  Pim 1 · Durmuş saatler  labirent → C : her on yılın saati başka bir saatte durmuş.
//          Kutunun dört kadranı o on yılların malzemesinden; rakamı saat verir. Ödül makas.
//  Pim 2 · Su              C → F → E : cevap ilk dakikada okunan günlükte ("önce beslemeyi kes").
//          Makasla çarktaki dal kesilir, besleme kapanır, tahliye açılır, basınç düşer.
//  Anahtar · Fidan         A → B'ler → E : 1957 fotoğrafında pirinç halkalı saksıda bir fidan,
//          dibinde teneke kutu, yanında demir kollu bank. Dönem tabloları aynı köşede fidanın
//          büyüyüp bankı yuttuğunu gösterir. Serada birbirine benzeyen üç kök var; doğrusu
//          bankın demir koluyla ve pirinç halkayla tanınır. Yanlış kök gürültüyle yeniden kapanır.
//          Kutunun dört pimi ayrı yerlerdeki kartlarda. Tutan aşının izi sonraki kayıtta da var.
// Perde (E–B1) makasla iki boğumda kesilir: isteğe bağlı kestirme.
export function puzzles(g){
 const {scene,act,held,moving,motion,proxy,say,sfx,note,walk,layout,parts,dirty}=g
 const state={code:[0,0,0,0],shears:false,vine:false,feed:true,drain:false,sprayed:false,pressure:1,root:false,wrong:0,unlocked:false,key:false,turned:false,pins:0,curtain:0}
 const mat=(color,rough=.7,extra={})=>new T.MeshStandardMaterial({color,roughness:rough,...extra})
 const metal=mat(0x5c6266,.45,{metalness:.6}),brass=mat(0xb08d48,.35,{metalness:.8}),olive=mat(0x3f4a2c,.6,{metalness:.3})
 const iron=mat(0x24221f,.5,{metalness:.6}),rust=mat(0x6e3a1e,.75,{metalness:.35}),zinc=mat(0x8d9290,.4,{metalness:.7}),vineMat=mat(0x3a4a22,.9),rootMat=mat(0x3b2a1a,.95)
 const mesh=(geo,m,x,y,z,parent=scene)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
 const tube=(points,r,m)=>new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),64,r,6),m)
 // Duvardaki ince hedef: yalnız duvarın önünde; arkadan bakan biri duvara çarpar.
 const onWall=(c,w,y0,y1)=>{const [x,z]=c.at,nx=Math.sign(Math.round(c.stand[0]-x)),nz=Math.sign(Math.round(c.stand[1]-z))
  const span=(v,n)=>n?[Math.min(v,v+n*.1),Math.max(v,v+n*.1)]:[v-w,v+w];return proxy(scene,[...span(x,nx),y0,y1,...span(z,nz)])}
 const progress=()=>{state.last=performance.now()}
 progress()

 // Kilitteki pimler. Her bulmaca birini kaldırır; ses evin her yerinden duyulur.
 const pins=[]
 function raisePin(){
  pins[state.pins].position.y=.155;state.pins++;progress()
  sfx('pin');setTimeout(()=>sfx('latch'),260)
  setTimeout(()=>say(state.pins<2?'Antre tarafından metalik bir tık sesi geldi.':'Antreden ikinci tık sesi geldi.',3000),3300)
 }

 // ── Pim 1 · Durmuş saatler ──────────────────────────────────────────────────────
 const HOUR={7:'yedide',2:'ikide',9:'dokuzda',3:'üçte'}
 for(const c of layout.clocks){
  const info=CLOCKS[c.era]
  act.add({targets:[onWall(c,.25,1.75,2.25)],label:()=>'İncele',use(){
   const text=`${info.name[0].toUpperCase()+info.name.slice(1)} çerçeveli duvar saati. Tam ${HOUR[info.hour]} durmuş.`
   say(text,3000);note(text)
  }})
 }
 // Atölyedeki alet kutusu: üzerinde yazı yok, önünde dört kadran.
 const kit=layout.service
 Object.assign(olive,{map:kit.paint.map,normalMap:kit.patina.normalMap,normalScale:new T.Vector2(.14,.14)})
 olive.color.setHex(0x968553)
 const box=new T.Group();box.position.set(10.45,.9,-8.9);scene.add(box)
 for(const [w,h,d,x,y,z] of [[.5,.012,.6,0,.006,0],[.012,.2,.6,-.244,.1,0],[.012,.2,.6,.244,.1,0],[.5,.2,.012,0,.1,-.294],[.5,.2,.012,0,.1,.294]])mesh(new T.BoxGeometry(w,h,d),olive,x,y,z,box)
 const lid=new T.Group();lid.position.set(.25,.2,0);box.add(lid)
 const stencil=canvas(256,320,(c,w,h)=>{c.fillStyle='#3f4a2c';c.fillRect(0,0,w,h);c.fillStyle='#b9b291';c.textAlign='center';c.font='bold 34px Arial';c.fillText('BAHÇE',w/2,150);c.fillText('BAKIM',w/2,192)})
 stencil.center.set(.5,.5);stencil.rotation=-Math.PI/2
 const lidMesh=mesh(new T.BoxGeometry(.52,.025,.62),[olive,olive,mat(0xffffff,.6,{map:stencil}),olive,olive,olive],-.25,.012,0,lid)
 const cap=(w,h,d,x,y,z,m,parent=box)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent)
 for(const s of [-1,1]){
  cap(.514,.019,.032,0,.02,s*.29,kit.iron)
  cap(.516,.014,.028,-.25,.024,s*.293,kit.gold,lid)
  cap(.032,.012,.618,-.25+s*.234,.027,0,kit.gold,lid)
  for(const t of [-1,1]){
   cap(.033,.193,.031,s*.241,.102,t*.288,kit.iron)
   for(const y of [.04,.166])mesh(new T.SphereGeometry(.007,10,8),kit.gold,s*.259,y,t*.288,box)
  }
  cap(.047,.013,.051,-.106,.032,s*.114,kit.iron,lid)
 }
 lid.add(tube([[-.105,.032,-.114],[-.105,.081,-.1],[-.105,.081,.1],[-.105,.032,.114]],.013,kit.nickel))
 cap(.018,.022,.558,-.255,.178,0,kit.gold)
 cap(.018,.021,.558,-.255,.022,0,kit.gold)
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
  for(const s of [-1,1]){
   cap(.008,.067,.005,-.322,.1,z+s*.026,kit.iron)
   cap(.008,.006,.048,-.322,.1+s*.031,z,kit.gold)
   for(let j=-3;j<=3;j++)cap(.003,.002,.019,-.32+Math.abs(j)*.002,.1+j*.008,z+s*.034,kit.iron)
  }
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
 mesh(new T.TorusGeometry(.22,.028,12,48).rotateY(Math.PI/2),kit.red,0,0,0,wheel)
 for(let i=0;i<3;i++)cap(.029,.422,.026,0,0,0,kit.red,wheel).rotation.x=i*Math.PI/3
 mesh(new T.CylinderGeometry(.056,.056,.091,8).rotateZ(Math.PI/2),kit.gold,0,0,0,wheel)
 mesh(new T.CylinderGeometry(.022,.022,.021,6).rotateZ(Math.PI/2),kit.iron,-.052,0,0,wheel)
 const tie=new T.Group();scene.add(tie)
 const fiber=kit.steel(0xaea362,.91,0)
 for(let i=0;i<3;i++){
  const pts=Array.from({length:57},(_,j)=>{
   const t=j/56,a=t*18.84+i*2.094
   return [10.9+.054*Math.sin(a),1.4+.22*Math.cos(t*2.35-.94)+.05*Math.cos(a),-11.5+.218*Math.sin(t*2.35-.94)]
  })
  tie.add(tube(pts,i?.005:.011,i?fiber:vineMat))
 }
 tie.add(tube([[10.93,0,-11.2],[10.86,.56,-11.47],[10.89,1.1,-11.72],[10.837,1.46,-11.64],[10.83,1.65,-11.434],[10.91,1.846,-11.51],[10.938,2.3,-11.33]],.017,vineMat))
 kit.start(()=>kit.vine(10.884,2.13,-11.349,-.085,-1.305,-.428,.012))
 kit.flush('Kesilen bağ',tie)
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
 })}),5.902,1.55,-19.83)
 plate.castShadow=false
 const gauge=new T.Group();gauge.position.set(8.2,1.55,-19.82);scene.add(gauge)
 mesh(new T.CylinderGeometry(.16,.16,.05,28).rotateX(Math.PI/2),brass,0,0,0,gauge)
 mesh(new T.CircleGeometry(.14,28),mat(0xffffff,.5,{map:canvas(512,512,c=>{
  c.translate(256,256)
  const gradient=c.createRadialGradient(0,0,118,0,0,255)
  gradient.addColorStop(0,'#e3d6b3');gradient.addColorStop(1,'#92774e')
  c.fillStyle=gradient;c.fillRect(-256,-256,512,512)
  c.textAlign='center';c.textBaseline='middle';c.font='bold 38px Georgia'
  for(let i=0;i<=60;i++){
   const a=Math.PI*(.75+i*.025)
   c.fillStyle=i>=50?'#881e10':'#251d13'
   if(i%10===0)c.fillText(i/10,151*Math.cos(a),151*Math.sin(a))
   c.save();c.rotate(a);c.fillRect(i%5?197:181,-3,i%5?17:33,i%5?4:7);c.restore()
  }
  c.font='bold 27px Georgia';c.fillText('BAR',0,128)
  c.font='16px Georgia';c.fillText('İ S T A N B U L',0,168)
 })}),0,0,.027,gauge)
 mesh(new T.TorusGeometry(.144,.009,12,52),kit.nickel,0,0,.031,gauge)
 mesh(new T.CylinderGeometry(.015,.015,.018,16).rotateX(Math.PI/2),kit.iron,0,0,.04,gauge)
 const needle=mesh(new T.BoxGeometry(.11,.008,.004).translate(.045,0,0),mat(0x9a1c14,.5),0,0,.032,gauge)
 const water=new T.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=16;c.height=64;const x=c.getContext('2d');x.fillStyle='#5d8f96';x.fillRect(0,0,16,64);x.fillStyle='#bfe3e6';for(let i=0;i<64;i+=16)x.fillRect(0,i,16,6);return c})())
 water.wrapS=water.wrapT=T.RepeatWrapping;water.repeat.set(1,10)
 mesh(new T.CylinderGeometry(.045,.045,4.5,10).rotateX(Math.PI/2),mat(0xffffff,.2,{map:water,transparent:true,opacity:.75}),10.85,2.4,-16.3).castShadow=false
 const drainWheel=mesh(new T.TorusGeometry(.16,.023,12,48),layout.service.red,9.2,1.5,-19.715)
 for(let i=0;i<3;i++)mesh(new T.BoxGeometry(.307,.021,.023),layout.service.red,0,0,0,drainWheel).rotation.z=i*Math.PI/3
 mesh(new T.CylinderGeometry(.042,.042,.12,8).rotateX(Math.PI/2),brass,0,0,-.015,drainWheel)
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

 // ── Anahtar · Fidan ─────────────────────────────────────────────────────────────
 const graft=graftLock({say,sfx,onOpen(){
  state.unlocked=true;caseLid.toggle();progress()
  say('Mandal düştü. Kadifenin üstünde pirinç bir anahtar var.',3500)
  note('E · Aşılar tuttu. Teneke kutunun kapağı açıldı.')
 }})
 // Dönem tabloları: aynı köşe, fidan on yıllar boyunca büyür.
 for(const c of layout.paintings)act.add({targets:[onWall(c,.5,1.05,1.85)],label:()=>'İncele',use(){
  const t=PAINTINGS[c.era].text;say(t,5200);note(t)}})
 // Serada üç kök. Her birinin gövdesine bir şey gömülü; tablolar hangisinin 1957'nin fidanı olduğunu söyler.
 const KINDS=['kova','fidan','kova ağzı']
 const trunkMat=mat(0xffffff,.94,{map:canvas(768,1024,bark)})
 const lamp=new T.PointLight(0xffe3ad,21,5.4,2)
 lamp.position.set(.12,2.12,-16.84);scene.add(lamp)
 const roots=ROOTS.map(([rx,rz],i)=>{
  const kind=KINDS[i],g=new T.Group();g.position.set(rx,0,rz);scene.add(g)
  const a=Math.atan2(-16.3-rz,.6-rx),dx=Math.cos(a),dz=Math.sin(a)  // seranın ortasına bakan yüz
  const trunk=mesh(new T.CylinderGeometry(.35,.6,4.2,18),trunkMat,0,2.1,0,g)
  const thorns=[],sacs=[],embed=[]
  for(let k=0;k<7;k++){
   const b=k*2.4+i,root=tube([[.38,1.08,0],[.55,.36,.05],[.67,.1,0],[.91,-.05,.06]],.082,rootMat)
   root.rotation.y=b;g.add(root);embed.push(root)
  }
  const r=y=>.6-.25*y/4.2
  for(let k=0;k<26;k++){
   const b=k*2.4+i,y=.4+(k*.137%1)*3.4,rr=r(y)
   const t=mesh(new T.ConeGeometry(.035,.22,6),mat(0x5a4632,.8),Math.cos(b)*rr,y,Math.sin(b)*rr,g)
   t.lookAt(rx+Math.cos(b)*9,y,rz+Math.sin(b)*9);t.rotateX(Math.PI/2);thorns.push(t)
   if(k%3===0)sacs.push(mesh(new T.SphereGeometry(.12,12,8),mat(0x6d7a3a,.4),Math.cos(b+1)*(rr+.05),y+.2,Math.sin(b+1)*(rr+.05),g))
  }
  const out=(d,y,parent=g)=>{const o=new T.Group();o.position.set(dx*d,y,dz*d);o.rotation.y=-a;parent.add(o);return o}
  let text
  if(kind==='fidan'){
   // Bankın demir kolu: gövdeden çıkan yatay bar, dikme ve üstte kıvrım; yanında iki tahta kalıntısı
   const arm=out(0,0);arm.rotation.y+=.76
   mesh(new T.BoxGeometry(.45,.035,.035),rust,.62,.6,0,arm)
   mesh(new T.BoxGeometry(.035,.6,.035),rust,.84,.3,0,arm)
   mesh(new T.TorusGeometry(.07,.017,6,14,Math.PI*1.4).rotateZ(-.3),rust,.84,.67,0,arm)
   for(const k of [-1,1])mesh(new T.BoxGeometry(.28,.025,.07),mat(0x8a6a44,.9),.68,.42,k*.06,arm)
   embed.push(arm)
   const ring=mesh(new T.TorusGeometry(.66,.034,8,32).rotateX(Math.PI/2),mat(0xdeae50,.48,{metalness:.32,emissive:0x503409}),0,.075,0,g);ring.castShadow=false
   text='Gövdeden paslı, kıvrık bir demir kol çıkıyor; yanında iki çürük tahta. Dipte toprağa gömülü pirinç bir halka.'
  }else if(kind==='kova'){
   const h=out(.5,1.15);mesh(new T.TorusGeometry(.16,.018,6,16,Math.PI),zinc,.0,0,0,h);mesh(new T.CylinderGeometry(.14,.14,.09,14,1,true,0,Math.PI).rotateZ(Math.PI/2),zinc,-.03,-.1,0,h)
   embed.push(h);text='Gövdeye eski bir kova sapı gömülmüş.'
  }else{
   const s2=out(.45,.85);const sp=mesh(new T.CylinderGeometry(.016,.03,.45,8),zinc,.18,.1,0,s2);sp.rotation.z=-1.0
   mesh(new T.CylinderGeometry(.06,.05,.04,12),zinc,.38,.24,0,s2).rotation.z=-1.0
   embed.push(s2);text='Gövdeden paslı bir sulama kabı ağzı çıkıyor.'
  }
  return {kind,g,trunk,thorns,sacs,embed,text,x:rx,z:rz}
 })
 const tree=roots.find(r=>r.kind==='fidan')
 const cut=mat(0xffffff,.92,{map:canvas(512,512,growth)})
 const stump=mesh(new T.CylinderGeometry(.55,.62,.5,18),[trunkMat,cut,rootMat],0,.25,0,tree.g)
 stump.visible=false
 const {tin,key,hinge:caseLid,map:lidFace}=makeTin(tree.g,graft.canvas,mesh,mat,motion,moving)
 const updateDrawerCard=placeCards(g,graft,{mesh,mat,canvas,progress,onChange(){lidFace.needsUpdate=true}})
 let inspectingLock=false
 let hissAt=0
 for(const R of roots){
  act.add({targets:[R.trunk,...R.embed],enabled:()=>!state.root,label:()=>state.pressure>0||!state.shears?'İncele':'Kes',
   hold:()=>state.pressure<=0&&state.shears?2:0,
   start(){sfx('rustle')},
   // Kısa basış da incelemedir: kesmeye başlamadan gövdedekini anlatır.
   release(){say('Kesik yarım kaldı. '+R.text,3600);note('E · '+R.text)},
   use(){
    if(state.pressure>0){sfx('hiss');say('Keseler şişkin, dikenler açık. '+R.text,5200);note('E · '+R.text);return}
    if(!state.shears){say('Dikenler inmiş ama kök elle kopmuyor. '+R.text,4200);return}
    progress()
    if(R.kind!=='fidan'){
     // Yanlış kök: inler, reçine taşar, kabuk yeniden kapanır. Ses bütün evde duyulur.
     state.wrong++;sfx('tear');sfx('fall');sfx('hiss')
     R.sacs.forEach(o=>o.userData.pulse=1.2)
     say('Kök inledi. Kesikten koyu bir reçine taştı ve kabuk yeniden kapandı. Ses bütün evde yankılandı.',4600)
     note('E · Kestiğim kök yeniden kapandı: '+R.text);return
    }
    state.root=true;sfx('wire');sfx('fall')
    R.trunk.visible=false;R.thorns.forEach(t=>t.visible=false);R.sacs.forEach(o=>o.visible=false);R.embed.forEach(o=>o.visible=false)
    stump.visible=tin.visible=true;dirty()
    frontRoot.userData.retract=true
    say('Kütüğün içinde bir kutu var. Taze kesitte iki koyu iz görünüyor.',4600)
    note('Sera · Bugünkü kesitte '+describe(scar)+'. Kutunun dört köşesinde pirinç pim yuvaları var.')
   }})
 }
 act.add({targets:[tin,stump],enabled:()=>state.root&&!state.unlocked,label:()=>'Aşı kilidini incele',use:()=>graft.show()})
 act.add({targets:[tin,stump],enabled:()=>caseLid.t===1&&!state.key,label:()=>'Anahtarı al',use(){
  state.key=true;key.visible=false;sfx('pick');progress();dirty()
  say('Ağır bir pirinç anahtar. Antredeki kilide uyar.',3200);note('E · Kutudaki anahtarı aldım.')}})

 // ── Antre: dış kapının kilidi ───────────────────────────────────────────────────
 // İki pim yuvası, altında eski bir anahtar deliği.
 const lock=new T.Group();lock.position.set(1.32,1.45,4.9);lock.rotation.y=Math.PI;scene.add(lock)
 mesh(new T.BoxGeometry(.26,.34,.04),brass,0,0,0,lock)
 const face=mesh(new T.PlaneGeometry(.24,.32),mat(0xffffff,.45,{metalness:.5,map:canvas(150,200,(c,w,h)=>{
  c.fillStyle='#8a6d3a';c.fillRect(0,0,w,h);c.strokeStyle='#5a4524';c.lineWidth=4;c.strokeRect(6,6,w-12,h-12)
  for(const x of [57,93]){c.fillStyle='#2a2016';c.fillRect(x-11,30,22,80)}
  c.fillStyle='#1a140d';c.beginPath();c.arc(75,138,10,0,7);c.fill();c.beginPath();c.moveTo(69,142);c.lineTo(81,142);c.lineTo(85,166);c.lineTo(65,166);c.fill()
  c.fillStyle='#d9c79a';c.font='bold 15px Georgia';c.textAlign='center';c.fillText('BAKIM',w/2,188)
 })}),0,0,.021,lock)
 face.castShadow=false
 for(const x of [-.0288,.0288])pins.push(mesh(new T.BoxGeometry(.018,.05,.01),mat(0xd8d2c0,.3,{metalness:.8}),x,.055,.024,lock))
 const keyBow=mesh(new T.TorusGeometry(.022,.007,6,14),iron,0,-.06,.05,lock);keyBow.visible=false
 const keyStem=mesh(new T.BoxGeometry(.008,.008,.04),iron,0,-.074,.03,lock);keyStem.visible=false
 act.add({targets:[face],enabled:()=>!state.turned,label:()=>state.key?'Anahtarı tak':'İncele',use(){
  if(!state.key){
   const t='Bakım levhası: iki pim yuvası ve altında eski bir anahtar deliği.'
   say(`${t}${state.pins?` ${state.pins} pim kalkmış.`:''}`,4200);note('A · '+t);return
  }
  keyBow.visible=keyStem.visible=true
  if(state.pins<2){sfx('locked');say('Anahtar girdi ama dönmüyor. Pimler hâlâ boş.',2600);return}
  state.turned=true;keyBow.rotation.z=Math.PI/2;sfx('latch');progress()
  say('Anahtar zorlanarak döndü. Kilit boşaldı.',3000)
 }})
 // Alt sürgüyü tutan kök: 1957 fidanının kökü kesilince geri çekilir.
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
  if(!state.turned||!state.root){
   sfx('locked')
   const why=[!state.root&&'Alt sürgüyü kalın bir kök tutuyor.',state.pins<2&&`Kilitten ${state.pins?'bir':'iki'} boş pim sesi geliyor.`,state.pins===2&&state.root&&'Anahtar deliği boş.']
   say('Kilitli. '+why.filter(Boolean).join(' '));return
  }
  sfx('latch');sfx('creak');exit.toggle();g.finish()
 }})

 // ── İpucu: 100 sn ilerleme yoksa günlük yön gösterir, talimat vermez ─────────────
 function hint(){
  if(!state.pins)return 'Bütün saatler aynı gece durmuş olamaz.'
  if(!state.vine)return 'Çarkı tutan şey de bir bitki.'
  if(state.pressure>0)return state.sprayed?'İlk sayfada bunu zaten yazmışım.':'Su bir yerden geliyor, bir yere gidiyor.'
  if(!state.root)return state.wrong?'Ağaçlar yer değiştirmez, yalnızca büyür.':'Fotoğraftaki fidan hâlâ bu evde olmalı.'
  if(!state.unlocked)return graft.hint()
  if(!state.key)return 'Anahtar hâlâ açık kutunun içinde.'
  return 'Kapı.'
 }

 return {state,lock:graft,
  update(dt,t,player){
   updateDrawerCard()
   graft.update(dt)
   if(inspectingLock&&!graft.active)lidFace.needsUpdate=true
   inspectingLock=graft.active
   if(state.pressure>0){
    if(!state.feed&&state.drain&&!state.sprayed)state.pressure=Math.max(0,state.pressure-dt/6)
    if(state.pressure===0){sfx('hiss');say('İbre sıfıra indi. Seradan gelen tıslama kesildi.',3200);note('F · Basınç sıfır.');raisePin()}
   }
   needle.rotation.z=Math.PI*(1.25-1.5*state.pressure)
   const p=state.pressure
   for(const R of roots){
    R.thorns.forEach(o=>o.scale.setScalar(.15+.85*p))
    R.sacs.forEach((o,i)=>{const q=o.userData.pulse||0;if(q)o.userData.pulse=Math.max(0,q-dt);o.scale.setScalar(.5+.5*p+.04*Math.sin(t*3+i)*p+.5*q)})
   }
   water.offset.y-=dt*(state.feed?1.6:state.drain&&!state.sprayed&&p>0?-1:0)
   spray.material.opacity=state.sprayed?.22+.08*Math.sin(t*30):0
   for(const d of drums){const goal=-(d.userData.turn||0)*Math.PI/5;if(d.rotation.z!==goal)d.rotation.z+=Math.max(-dt*6,goal-d.rotation.z)}
   if(p>0&&t>hissAt&&roots.some(R=>Math.hypot(player.x-R.x,player.z-R.z)<4)){hissAt=t+2.5+Math.random()*2;sfx('hiss')}
   if(frontRoot.userData.retract&&frontRoot.scale.x>.01){frontRoot.scale.setScalar(Math.max(.01,frontRoot.scale.x-dt*.6));dirty()}
   if(layout.curtain.userData.fall!==undefined){
    const c=layout.curtain,f=c.userData.fall+=dt
    c.scale.y=Math.max(.05,1-1.6*f*f);dirty()
    if(c.scale.y===.05)delete c.userData.fall
   }
   if(!state.turned&&performance.now()-state.last>100000){progress();say('Günlük: '+hint(),5200)}
  }}
}
