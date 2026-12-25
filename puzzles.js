import {leak} from './water.js'
import {glassPipe} from './glass-pipe.js'
import {VALVE} from './pump-models.js'
import {FEED} from './workshop-models.js'
import {toolbox,secateurs,drumShape,gaugeCase,needleShape} from './puzzle-models.js'
import {tumbler,digitBand,digitSheet} from './tambur.js'
import {trunkShape,trunkSurface,stumpShape,rootDetail,thornShape,sacShape} from './greenhouse.js'
import * as T from 'three'
import {CLOCKS,ROOMS,ROOTS} from './layout.js'
import {PAINTINGS} from './photo.js'
import * as sound from './sound.js'
import {placeCards} from './graft-cards.js'
import {graftLock} from './graft-lock.js'
import {lockPlate,PIN} from './lock-plate.js'
import {makeTin,growth} from './tin.js'
import {felling} from './kok.js'

// Üç bulmaca (tasarım belgesi, 07. sayfa). Dış kapının kilidinde iki boş pim ve bir anahtar
// deliği var. Oyun hiçbir yerde "şunu yap" demez: kilit biçimiyle sorar, ev cevaplar.
//  Pim 1 · Durmuş saatler  labirent → C : her on yılın saati başka bir saatte durmuş.
//          Kutunun dört kadranı o on yılların malzemesinden; rakamı saat verir. Ödül makas.
//  Pim 2 · Su              C → F → E : cevap ilk dakikada okunan günlükte ("önce beslemeyi kes").
//          Makasla çarktaki dal kesilir, besleme kapanır, tahliye açılır, basınç düşer.
//  Anahtar · Fidan         A → B'ler → E : 1957 fotoğrafında pirinç halkalı saksıda bir fidan,
//          yanında demir kollu bank. Dönem tabloları aynı köşede fidanın büyüyüp bankı
//          yuttuğunu gösterir. Serada birbirine benzeyen üç kök var; doğrusu bankın demir
//          koluyla ve pirinç halkayla tanınır. Yanlış kök gürültüyle yeniden kapanır.
//          Kutunun dört pimi ayrı yerlerdeki kartlarda. Her kartta bir yıl ve bir iz var;
//          en eski yıl en içteki halkadır, taze kesit de yılları aynı sırayla gösterir.
//          Kök kesilince dış kapıyı saran dallar çözülür.
// Perde (E–B1) makasla iki boğumda kesilir: isteğe bağlı kestirme.
export function puzzles(g){
 const {scene,act,held,moving,motion,proxy,say,sfx,notes,walk,layout,parts,dirty}=g
 const state={power:true,exit:false,code:[0,0,0,0],shears:false,vine:false,feed:true,drain:false,sprayed:false,pressure:1,root:false,wrong:0,unlocked:false,key:false,turned:false,pins:0,curtain:0}
 const mat=(color,rough=.7,extra={})=>new T.MeshStandardMaterial({color,roughness:rough,...extra})
 const metal=mat(0x5c6266,.45,{metalness:.6}),olive=mat(0x3f4a2c,.6,{metalness:.3})
 const rust=mat(0x6e3a1e,.75,{metalness:.35}),zinc=mat(0x8d9290,.4,{metalness:.7}),vineMat=mat(0x3a4a22,.9),rootMat=mat(0x3b2a1a,.95)
 const mesh=(geo,m,x,y,z,parent=scene)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
 const tube=(points,r,m)=>new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),64,r,6),m)
 // Duvardaki ince hedef: yalnız duvarın önünde; arkadan bakan biri duvara çarpar.
 const onWall=(c,w,y0,y1)=>{const [x,z]=c.at,nx=Math.sign(Math.round(c.stand[0]-x)),nz=Math.sign(Math.round(c.stand[1]-z))
  const span=(v,n)=>n?[Math.min(v,v+n*.1),Math.max(v,v+n*.1)]:[v-w,v+w];return proxy(scene,[...span(x,nx),y0,y1,...span(z,nz)])}
 state.idle=0
 const progress=()=>{state.idle=0;notes.refresh()}
 // Oyunun saatiyle bekleyen sözler: duraklatınca onlar da durur.
 const later=[],after=(sec,run)=>later.push({sec,run})

 // Kilitteki pimler. Her bulmaca birini kaldırır; ses evin her yerinden duyulur.
 const pins=[]
 function raisePin(){
  pins[state.pins].position.y=PIN.high;state.pins++;progress()
  sfx('pin');setTimeout(()=>sfx('latch'),260)
  after(3.3,()=>say(state.pins<2?'Antre tarafından metalik bir tık sesi geldi.':'Antreden ikinci tık sesi geldi.',3000))
 }

 // ── Pim 1 · Durmuş saatler ──────────────────────────────────────────────────────
 const HOUR={7:'yedide',2:'ikide',9:'dokuzda',3:'üçte'}
 for(const c of layout.clocks){
  const info=CLOCKS[c.era]
  act.add({targets:[onWall(c,.25,1.75,2.25)],label:()=>'İncele',use(){
   const text=`${info.name[0].toUpperCase()+info.name.slice(1)} çerçeveli duvar saati. Tam ${HOUR[info.hour]} durmuş.`
   say(text,3000);notes.clock(c.era)
  }})
 }
 // Atölyedeki alet kutusu: üzerinde yazı yok, önünde dört kadran.
 const kit=layout.service
 Object.assign(olive,{map:kit.paint.map,normalMap:kit.patina.normalMap,normalScale:new T.Vector2(.14,.14)})
 olive.color.setHex(0x968553)
 const ERAS=[1950,1970,1990,2010]
 const box=new T.Group();box.position.set(10.45,.9,-8.9);scene.add(box)
 const lid=new T.Group();lid.position.set(.25,.2,0);box.add(lid)
 const fit=kit.fit
 toolbox(kit,box,lid,ERAS.map(e=>CLOCKS[e]))
 const stencil=canvas(620,520,(c,w,h)=>{c.fillStyle='#b9b291';c.textAlign='center';c.font='bold 82px Arial'
  c.fillText('BAHÇE',w/2,h/2-24);c.fillText('BAKIM',w/2,h/2+92)
  // Şablon boyanın köprüleri ve yıllar içinde kalkan yerleri
  c.globalCompositeOperation='destination-out';c.fillRect(0,h/2-56,w,4);c.fillRect(0,h/2+60,w,4)
  for(let i=0;i<420;i++){c.beginPath();c.arc(i*97%w,i*57%h,.5+i*13%4,0,7);c.fill()}})
 const lettering=new T.Mesh(new T.PlaneGeometry(.55,.46).rotateX(-Math.PI/2).rotateY(-Math.PI/2),mat(0xffffff,.8,{map:stencil,transparent:true,depthWrite:false}))
 lettering.position.set(-.29,.0392,0);lid.add(lettering)
 const shears=new T.Group();shears.position.set(0,.102,0);shears.rotation.y=1.23;box.add(shears)
 secateurs(kit,shears)
 // Küçük bir nesne: kamera hafifçe sallanınca ışın kaçmasın diye görünmez, biraz büyük bir hedef
 const grab=new T.Mesh(new T.BoxGeometry(.3,.08,.2),new T.MeshBasicMaterial());grab.visible=false;shears.add(grab)
 const openLid=motion({speed:1.2,move:e=>{lid.rotation.z=-1.75*e}})
 moving.push(openLid)
 // Dört tambur: tırtıklı kenarı on yılın malzemesinden, şeridi o yılın saat kadranı gibi basılmış.
 const digits=mat(0xffffff,.5,{map:digitSheet([
  {paper:'#e6d3a6',ink:'#2a1a12',font:'bold 196px "Times New Roman",serif'},{paper:'#f3cf8c',ink:'#4c1c0b',font:'bold 180px "Arial Rounded MT Bold",Arial',wear:.8},
  {paper:'#dde2da',ink:'#182226',font:'bold 172px Arial',wear:.7},{paper:'#f4f3ec',ink:'#1b1d1e',font:'300 180px Arial',wear:.4}]),envMap:kit.patina.envMap,envMapIntensity:.25})
 const CODE=ERAS.map(e=>CLOCKS[e].hour),shape=drumShape(),drums=ERAS.map((era,i)=>{
  const c=CLOCKS[era],drum=mesh(shape,mat(era===2010?0xdedfd8:c.rim,c.rough,{metalness:c.metal,envMap:kit.patina.envMap,envMapIntensity:.45}),-.262,.1,-.18+i*.12,box)
  mesh(digitBand({column:i,columns:4}),digits,0,0,0,drum).castShadow=false
  return tumbler(drum)
 })
 // Kutu tek hedeftir: E ile kilidin yakın planı açılır (tambur.js). Tarifi ilk açılışta günlüğe düşer.
 let known=false
 const lookAt={frame:box,eye:[-.905,.128,0],look:[-.31,.098,0],lamp:[-1.35,.80,-.62],fov:47,power:235,axis:2,drums:ERAS.map((_,i)=>({at:[-.327,.1,-.18+i*.12],rise:.066}))}
 act.add({targets:[lid,proxy(scene,[10.12,10.71,.9,1.14,-9.21,-8.59])],enabled:()=>!state.pins,label:()=>'Kilidi incele',use(){
  if(!known){known=true;say('Kilitli bir alet kutusu. Dört kadran, her biri başka malzemeden.',3800);notes.box()}
  g.lock.open({...lookAt,spin(i,d){drums[i].spin(d);state.code[i]=drums[i].value},solved:()=>state.code.join()===CODE.join(),
   done(){progress();sfx('open');openLid.toggle();raisePin()}})}})
 act.add({targets:[shears],enabled:()=>openLid.t>.9&&!state.shears,label:()=>'Al',use(){
  state.shears=true;shears.visible=false;sfx('pick');progress()
  say('Budama makası.',2200)}})

 // ── Pim 2 · Su ─────────────────────────────────────────────────────────────────
 // C: besleme çarkı ve onu tutan ince bağ
 const wheel=new T.Group(),wx=FEED.x-FEED.stem;wheel.position.set(wx,FEED.y,FEED.z);scene.add(wheel)
 kit.start(()=>kit.place(0,0,-Math.PI/2,()=>fit.wheel(FEED.wheel,6)))
 kit.flush('Besleme çarkı',wheel)
 const tie=new T.Group();scene.add(tie)
 const fiber=fit.skin(0xb9ad74,{map:parts.surfaces.bark.map,photo:.8,rust:-1,rough:.95,metal:0,env:0,size:.2})
 const stalk=fit.skin(0x8f9a52,{map:parts.surfaces.bark.map,photo:.9,rust:-1,rough:.9,metal:0,env:.08,size:.4,bump:2})
 // Uçlara doğru incelen, boğumlu dal
 const tendril=(points,r,m,taper=.12)=>{
  const o=tube(points,r,m),n=64,curve=o.geometry.parameters.path,p=o.geometry.attributes.position,c=new T.Vector3()
  for(let i=0;i<=n;i++){
   curve.getPointAt(i/n,c)
   const f=Math.min(1,.12+Math.min(i,n-i)/n/taper)*(1+.13*Math.sin(i*.83)*Math.sin(i*.31+1))
   for(let j=0;j<=6;j++){const q=i*7+j;p.setXYZ(q,c.x+(p.getX(q)-c.x)*f,c.y+(p.getY(q)-c.y)*f,c.z+(p.getZ(q)-c.z)*f)}
  }
  o.geometry.computeVertexNormals();return o
 }
 for(let i=0;i<3;i++){
  const pts=Array.from({length:57},(_,j)=>{
   const t=j/56,a=t*18.84+i*2.094
   return [wx+.036*Math.sin(a),FEED.y+(FEED.wheel+.034*Math.cos(a))*Math.cos(t*2.35-.94),FEED.z+(FEED.wheel+.034*Math.cos(a))*Math.sin(t*2.35-.94)]
  })
  tie.add(tendril(pts,i?.005:.011,i?fiber:stalk,.2))
 }
 // Dal borunun dibinden tırmanır, kola uzanır, sonra yine boruya döner.
 tie.add(tendril([[10.9,-.05,-11.27],[10.82,.42,-11.46],[10.8,.86,-11.55],[10.69,1.13,-11.67],[10.565,1.36,-11.74],[10.54,1.55,-11.66],[10.55,1.655,-11.47],[10.64,1.72,-11.4],[10.77,1.93,-11.44],[10.8,2.2,-11.53],[10.87,2.47,-11.44]],.017,stalk))
 kit.start(()=>kit.vine(10.78,2.13,-11.4,-.2,-1.2,-.32,.012))
 kit.flush('Kesilen bağ',tie)
 // Teker ortası boş: ışın kaçmasın diye görünmez bir disk hedef olur.
 const disc=(r,parent,rot)=>{const d=new T.Mesh(new T.CircleGeometry(r,16),new T.MeshBasicMaterial({side:T.DoubleSide}));d.visible=false;if(rot)d.rotation.y=rot;parent.add(d);return d}
 const feed=motion({speed:.9,move:e=>{wheel.rotation.x=-e*Math.PI*2.5}})
 moving.push(feed)
 act.add({targets:[wheel,tie,disc(.24,wheel,Math.PI/2)],range:2.2,label:()=>!state.vine?'Kes':feed.open?'Beslemeyi aç':'Beslemeyi kapat',
  hold:()=>!state.vine&&state.shears?.8:0,
  start(){sfx('rustle')},
  use(){
   if(!state.vine){
    if(!state.shears){sfx('locked');say('İnce bir sarmaşık çarkın kolunu sarmış. Elle kopmuyor.');notes.know('bag');return}
    state.vine=true;tie.visible=false;sfx('snip');progress();dirty();return
   }
   sfx('valve');feed.toggle();state.feed=!feed.open;progress()
   if(!state.feed&&state.drain&&state.pressure>0)sound.at('boru-inleme',[8.8,2.2,-13],{volume:.6,muffle:900})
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
 gaugeCase(kit,gauge)
 mesh(new T.CircleGeometry(.1405,56),mat(0xffffff,.5,{map:canvas(512,512,c=>{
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
 const needle=mesh(needleShape(),mat(0x7d160f,.5),0,0,.034,gauge)
 const glass=glassPipe(scene)
 // Çark vananın miline takılı, döndüğü eksen odaya bakar.
 const drainWheel=new T.Group();drainWheel.position.set(VALVE.x,VALVE.y,VALVE.z+VALVE.stem);scene.add(drainWheel)
 kit.start(()=>kit.fit.wheel(VALVE.wheel,5))
 kit.flush('Tahliye çarkı',drainWheel)
 const water=leak(scene,kit,sfx)
 // Boşalma: basınç düştükçe zayıflar, ama ibre sıfırlanana dek su hiç kesilmez.
 const EMPTY=13.5,gush=sound.loop('su-bosalma',water.mouth,{near:1.6}),seep=sound.loop('su-sizinti',water.seep,{near:1.1,roll:1.5})
 function emptying(){sfx('drain');sound.at('boru-inleme',[8.8,2.2,-16.5],{volume:.5})}
 const drain=motion({speed:1.1,move:e=>{drainWheel.rotation.z=e*Math.PI*2}})
 moving.push(drain)
 act.add({targets:[plate],label:()=>'İncele',use(){say('Sulama hattı şeması: besleme, sera ve tahliye.',3000);notes.know('hat')}})
 act.add({targets:[gauge],label:()=>'İncele',use(){notes.know('hat');say(state.pressure>0?`İbre ${Math.round(state.pressure*6)} barda.`:'İbre sıfırda.',2000)}})
 act.add({targets:[drainWheel,disc(.18,drainWheel)],enabled:()=>state.pressure>0,label:()=>drain.open?'Tahliyeyi kapat':'Tahliyeyi aç',use(){
  sfx('valve');drain.toggle();state.drain=drain.open;progress()
  if(state.drain&&state.feed){state.sprayed=true;say('Besleme açık. Su vanadan geri püskürdü.',2600)}
  if(!state.drain)state.sprayed=false
  if(state.drain&&!state.feed)emptying()
 }})

 // ── Anahtar · Fidan ─────────────────────────────────────────────────────────────
 const graft=graftLock({say,sfx,onOpen(){
  state.unlocked=true;caseLid.toggle();progress()
  say('Mandal düştü. Kadifenin üstünde pirinç bir anahtar var.',3500)
 }})
 // Dönem tabloları: aynı köşe, fidan on yıllar boyunca büyür.
 for(const c of layout.paintings)act.add({targets:[onWall(c,.5,1.05,1.85)],label:()=>'İncele',use(){
  say(g.guest?.()===c.key?'Aynı köşe. Bankın arkasından biri bakıyor. O kısmın boyası henüz ıslak.':PAINTINGS[c.era].text,5200);notes.know('fidan')}})
 // Serada üç kök. Her birinin gövdesine bir şey gömülü; tablolar hangisinin 1957'nin fidanı olduğunu söyler.
 const KINDS=['kova','fidan','kova ağzı']
 const trunkMat=kit.trunk
 const lamp=new T.PointLight(0xffcb86,6.14,5.4,2)
 lamp.position.set(.12,2.12,-16.84);scene.add(lamp)
 const spine=thornShape(),pouch=sacShape(),resin=pouch.skin(kit),spike=kit.steel(0x57452c,.8,.03)
 const sepal=mat(0x8d8a55,.86,{side:T.DoubleSide,map:kit.surfaces.bark.map})
 const roots=ROOTS.map(([rx,rz],i)=>{
  const kind=KINDS[i],g=new T.Group();g.position.set(rx,0,rz);scene.add(g)
  const a=Math.atan2(-16.3-rz,.6-rx),dx=Math.cos(a),dz=Math.sin(a)  // seranın ortasına bakan yüz
  const trunk=mesh(trunkShape(i),trunkMat,0,2.1,0,g)
  const thorns=[],sacs=[],embed=[rootDetail(kit,g,i,trunkMat,a)]
  for(let k=0;k<26;k++){
   const b=k*2.4+i,turn=Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))
   let y=.4+(k*.137%1)*3.4
   // Gövdeye gömülü ipucunun önü boş kalsın.
   if(turn<.6&&y>.7&&y<1.45)y+=.8
   const [u,v]=trunkSurface(i,b,y)
   // Diken kabuğun içinden başlar. Basınç düşünce yerine çekilir.
   const t=mesh(spine,spike,u-.012*Math.cos(b),y,v-.012*Math.sin(b),g)
   t.rotation.set(0,-b,.42*Math.sin(k*1.7));thorns.push(t)
   if(k%3===0){
    const [u,v]=trunkSurface(i,b,y+.115)
    const sac=mesh(pouch.body,resin,u+.092*Math.cos(b),y+.115,v+.092*Math.sin(b),g)
    sac.rotation.y=-b
    mesh(pouch.calyx,sepal,0,0,0,sac)
    sacs.push(sac)
   }
  }
  const text=['Gövdeye eski bir kova sapı gömülmüş.','Gövdeden paslı, kıvrık bir demir kol çıkıyor. Yanında çürük tahtalar, dipte toprağa gömülü pirinç bir halka.','Gövdeden paslı bir sulama kabı ağzı çıkıyor.'][i]
  return {kind,g,trunk,thorns,sacs,embed,text,x:rx,z:rz}
 })
 const tree=roots.find(r=>r.kind==='fidan')
 const rings=canvas(1024,1024,growth),cut=mat(0xc4b59f,.88,{map:rings,bumpMap:rings,bumpScale:1.6})
 const stump=mesh(stumpShape(1),[trunkMat,cut,rootMat],0,.25,0,tree.g)
 stump.visible=false
 const {tin,key,hinge:caseLid,map:lidFace}=makeTin(tree.g,graft.canvas,mesh,mat,motion,moving,kit)
 tree.others=roots.filter(R=>R!==tree)
 const kok=felling({tree,stump,tin,bark:trunkMat,ivy:parts.surfaces.ivy,cam:g.cam,lights:g.lights,comfort:g.comfort,dirty})
 let sawing=null
 const updateDrawerCard=placeCards(g,graft,{mesh,mat,canvas,progress,onChange(){lidFace.needsUpdate=true}})
 let inspectingLock=false,wasNear=false
 let hissAt=0
 for(const R of roots){
  const spec=act.add({targets:[R.trunk,...R.embed],enabled:()=>!state.root,label:()=>state.pressure>0||!state.shears?'İncele':'Kes',
   hold:()=>state.pressure<=0&&state.shears?2:0,
   start(){sfx('rustle');if(R===tree)kok.grip()},
   // Kısa basış da incelemedir: kesmeye başlamadan gövdedekini anlatır.
   release(){say('Kesik yarım kaldı. '+R.text,3600)},
   use(){
    if(state.pressure>0){sfx('hiss');say('Keseler şişkin, dikenler açık. '+R.text,5200);return}
    if(!state.shears){say('Dikenler inmiş ama kök elle kopmuyor. '+R.text,4200);return}
    progress()
    if(R.kind!=='fidan'){
     // Yanlış kök: inler, reçine taşar, kabuk yeniden kapanır. Ses bütün evde duyulur.
     state.wrong++;sfx('tear');sfx('fall');sfx('hiss')
     R.sacs.forEach(o=>o.userData.pulse=1.2)
     say('Kabuk geri kapandı. Bunu bütün ev duydu.',3200);return
    }
    state.root=true;kok.fell()
    sound.at('sarmasik-cekil',[0,1.6,4.8],{volume:.8,muffle:700,delay:2.2,roll:.35})
    vines.goal=.38
    // Söz ve not, ışık dönüp kütük görününce gelir (kok.js).
    after(2.1,()=>{notes.know('kural');if(kok.near)say('Kütüğün içinde bir kutu var. Halkaların yanına yıllar yazılmış.',3400)})
    after(5.6,()=>say('Antre tarafından kopan dalların sesi geldi.',3200))
   }})
  if(R===tree)sawing=spec
 }
 // Kökün gövdesi oyuncuyu geride tutar; 2 m sınırında istem nefesle yanıp sönüyordu.
 act.add({range:2.35,targets:[tin,stump],enabled:()=>state.root&&kok.open&&!state.unlocked,label:()=>'Aşı kilidini incele',use:()=>graft.show()})
 act.add({range:2.35,targets:[tin,stump],enabled:()=>caseLid.t===1&&!state.key,label:()=>'Anahtarı al',use(){
  state.key=true;key.visible=false;sfx('pick');progress();dirty()
  say('Ağır bir pirinç anahtar. Antredeki kilide uyar.',3200)}})

 // ── Antre: dış kapının kilidi ───────────────────────────────────────────────────
 // İki pim yuvası, altında eski bir anahtar deliği.
 const lock=new T.Group();lock.position.set(1.32,1.45,4.9);lock.rotation.y=Math.PI;scene.add(lock)
 const {pins:bolts,key:keyIn}=lockPlate(kit,lock)
 pins.push(...bolts)
 act.add({targets:[lock],enabled:()=>!state.turned,label:()=>state.key?'Anahtarı tak':'İncele',use(){
  if(!state.key){
   const t='Bakım levhası: iki pim yuvası ve altında eski bir anahtar deliği.'
   say(`${t}${state.pins?` ${state.pins} pim kalkmış.`:''}`,4200);notes.know('kapi');return
  }
  if(g.hunted?.()){sfx('locked');say('O buradayken olmaz. Önce antreden uzaklaşmalı.',2800);return}
  keyIn.visible=true
  if(state.pins<2){sfx('locked');say('Anahtar girdi ama dönmüyor. Pimler hâlâ boş.',2600);return}
  state.turned=true;keyIn.rotation.z=0;sfx('latch');progress()
 }})
 // Dış kapıyı saran dallar 1957 fidanının uzantısı. Kök kesilince önce gevşerler; kapıyı
 // tümüyle bırakmaları oyuncu antreye dönüp onlara baktığında olur.
 const vines={at:0,goal:0,shake:0}
 function moveVines(dt,seen){
  if(state.root&&vines.goal<1&&seen){vines.goal=1;sound.at('sarmasik-cekil',[0,1.5,4.7],{volume:.85})}
  if(vines.at<vines.goal){vines.at=Math.min(vines.goal,vines.at+dt*(vines.goal<1?.2:.125));layout.exitVines.release(vines.at);dirty()}
  if(vines.shake>0){vines.shake=Math.max(0,vines.shake-dt*.8);layout.exitVines.tremble(vines.shake)}
 }

 // ── Perde (E–B1): iki boğum, her biri 1,2 sn; tamamlanan kesim korunur ──────────
 act.add({targets:[proxy(scene,layout.spots.curtain)],enabled:()=>state.curtain<2,
  label:()=>state.shears?`Kes · ${state.curtain}/2 boğum`:'Kes',
  hold:()=>state.shears?1.2:0,
  start(){sfx('rustle')},
  use(){
   if(!state.shears){say('Çapraz lifli, iki boğumlu bir örgü. Elle kopmuyor.');return}
   state.curtain++;sfx('snip');progress()
   layout.curtain.userData.stage={n:state.curtain,t:0}
   if(state.curtain<2)return
   sfx('tear');walk.open.add('curtain')
   say('Ses iki oda öteye kadar gitti.',2800)
  }})

 // ── Dış kapı (seçim secim.js'te, sonlar ending.js'te) ───────────────────────────────────────────────────────────────────
 const exit=motion({speed:.5,move:e=>{parts.front.rotation.y=-1.2*e}})
 moving.push(exit)
 act.add({targets:[parts.front],enabled:()=>!exit.open,label:()=>state.root?'Aç':'Dalları çek',use(){
  if(!state.root){
   sfx('locked');sound.at('sarmasik-kipir',[0,1.4,4.7],{volume:.7});vines.shake=1;notes.know('kapi')
   say('Sarmaşık kapıyı kasasına bağlamış. Çektikçe geriliyor; kökü başka bir yerde.'+(state.pins<2?' Kilidin iki pim yuvası da var.':''),4600);return
  }
  if(vines.at<1){vines.goal=1;say('Dallar hâlâ çekiliyor.',1800);return}
  if(!state.turned){
   sfx('locked')
   const why=[state.pins<2&&`Kilitten ${state.pins?'bir':'iki'} boş pim sesi geliyor.`,state.pins===2&&state.root&&'Anahtar deliği boş.']
   say('Kilitli. '+why.filter(Boolean).join(' '));return
  }
  if(g.settled&&!g.settled())return
  state.exit=true;g.finish(()=>exit.toggle())
 }})

 // ── İpucu: 100 sn ilerleme yoksa oyuncu bir şey fark eder, talimat vermez ────────
 // Her aşamanın sözleri sırayla gelir: genelden özele. Aynı söz ancak hepsi bitince, uzun aradan sonra döner.
 function thoughts(){
  if(!state.power)return ['Kablo borusu tavandan merdivenin altına iniyor.','Merdivenin altında bir pano var. Şalteri ağır olmalı.']
  if(!state.pins)return ['Bütün saatler aynı gece durmuş olamaz.',known?'Kutunun dört kadranı da başka bir yılın malzemesinden.':'Atölyedeki tezgâhta kilitli bir kutu vardı.','Saatlerin çerçeveleri de her odada başka.']
  if(!state.vine)return ['Çarkı tutan şey de bir bitki.','Makas bu evde yalnız fotoğraf kesmemiş.']
  if(state.pressure>0)return state.sprayed?['Defterin ilk sayfasında yazıyordu: önce besleme.','Besleme çarkı atölyede.']:['Su bir yerden geliyor, bir yere gidiyor.',state.feed?'Atölyedeki çark hâlâ açık.':'Pompa odasında bir vana daha var.']
  if(!state.root)return [state.wrong?'Ağaçlar yer değiştirmez, yalnızca büyür.':'Fotoğraftaki fidan hâlâ bu evde olmalı.','Fidanın yanında demir kollu bir bank vardı.']
  if(!state.unlocked)return [graft.hint()]
  if(!state.key)return ['Anahtar hâlâ açık kutunun içinde.']
  return ['Kapı.']
 }
 let stage='',told=0
 function hint(){
  const l=thoughts(),id=[state.power,state.pins,state.vine,state.pressure>0,state.root,state.unlocked,state.key].join()
  if(id!==stage){stage=id;told=0}
  return l[told++%l.length]
 }
 // Sözlerin hepsi söylendiyse uzun süre susar. Kaset, telefon, olay ya da kovalama sürerken de bekler.
 const patience=()=>!state.power?38:told>=thoughts().length&&told?260:100

 // İki kilit, tek yüz: aşı kilidi ile tamburların yakın planı aynı anda açılmaz. Eller, saat, olaylar ve
 // tuşlar yalnız buraya bakar.
 const dial=g.lock,lock_={canvas:graft.canvas,collect:graft.collect,hint:graft.hint,show:graft.show,get count(){return graft.count},
  get active(){return graft.active||!!dial?.active},input(code){dial?.active?dial.input(code):graft.input(code)},close(){if(graft.active)graft.close();dial?.close()}}
 return {state,lock:lock_,drums,water,vines,wheel,kok,
  update(dt,t,player){
   moveVines(dt,player.exit)
   updateDrawerCard()
   graft.update(dt)
   if(inspectingLock&&!graft.active)lidFace.needsUpdate=true
   inspectingLock=graft.active
   if(state.pressure>0){
    // Tahliye önceden açık bırakıldıysa besleme kapanınca kendiliğinden boşalır.
    if(!state.feed&&state.drain)state.pressure=Math.max(0,state.pressure-dt/EMPTY)
    if(state.pressure===0){sfx('hiss');say('İbre sıfıra indi. Seradan gelen tıslama kesildi.',3200);raisePin()}
   }
   needle.rotation.z=Math.PI*(1.25-1.5*state.pressure)
   const p=state.pressure
   for(const R of roots){
    R.thorns.forEach(o=>o.scale.setScalar(.15+.85*p))
    R.sacs.forEach((o,i)=>{const q=o.userData.pulse||0;if(q)o.userData.pulse=Math.max(0,q-dt);o.scale.setScalar(.5+.5*p+.04*Math.sin(t*3+i)*p+.5*q)})
   }
   kok.update(dt,t,act.progress?.(sawing)??0,state.root)
   const flowing=!state.feed&&state.drain&&p>0,force=state.drain&&state.feed?p:flowing?.24+.72*p:0
   if(!state.feed)state.sprayed=false
   glass(dt,state.feed?1:flowing?.75:0,state.feed?1:p)
   water.flow(dt,force,player)
   gush.volume(water.strength>.02?.25+.6*Math.min(1,water.strength*1.5):0)
   const near=Math.hypot(player.x-7.4,player.z+16.3)<11;if(near!==wasNear){wasNear=near;seep.volume(near?.5:0)}
   for(const d of drums)if(d.tick(dt))dirty()
   const inSera=player.room?player.room==='E':player.x>=ROOMS.E.x[0]&&player.x<=ROOMS.E.x[1]&&player.z>=ROOMS.E.z[0]&&player.z<=ROOMS.E.z[1]
   if(p>0&&inSera&&t>hissAt){let nearRoot=null,best=4;for(const R of roots){const d=Math.hypot(player.x-R.x,player.z-R.z);if(d<best){best=d;nearRoot=R}};if(nearRoot){hissAt=t+2.5+Math.random()*2;sound.at('hiss',[nearRoot.x,1.15,nearRoot.z],{volume:.9,near:2.2})}}
   const cut=layout.curtain.userData.stage
   if(cut){
    cut.t=Math.min(1,cut.t+dt/1.5);const e=cut.t*cut.t*(3-2*cut.t)
    if(layout.curtain.userData.release)layout.curtain.userData.release(cut.n,e)
    else layout.curtain.scale.y=Math.max(.05,1-(cut.n-1+e)*(cut.n>1?.475:.12))
    dirty();if(cut.t===1)delete layout.curtain.userData.stage
   }
   state.idle+=dt
   for(let i=later.length-1;i>=0;i--)if((later[i].sec-=dt)<=0)later.splice(i,1)[0].run()
   if(!state.turned&&state.idle>patience()&&!g.taken?.()){progress();say(hint(),5200);if(!state.power)notes.know('pano')}
  }}
}
