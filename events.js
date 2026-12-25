import * as T from 'three'
import {ROOMS,DOORS} from './layout.js'
import {PORTRAIT} from './portrait.js'
import {lineup} from './lineup.js'
import * as sound from './sound.js'
import {beats} from './sound.js'
import {soz} from './soz.js'
import {fincan} from './fincan.js'
import {makineOlay} from './makine-olay.js'
import {best,sightline} from './gorus.js'

// Korku yönetmeni. Her olay bir kez olur; aynı anda tek olay yürür. İki olay arasında
// sessizlik payı vardır: küçükler kısa, büyükler uzun bekletir. Okurken, elde bir şey
// tutarken, kilit ya da telefon açıkken yeni olay başlamaz. Olaylar üreteç işlevlerdir:
// yield saniye bekler, yield işlev koşul doğru olana dek bekler, finally her şeyi toplar.
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
const lerp=T.MathUtils.lerp
const GAP={kucuk:11,buyuk:25}
const ODAK=new Set(['cam-yakin','bahce-cam','monitor','karartma','agaclar','karyola','kaset-son'])
// Radyodaki haber: [kayıttaki saniyesi, altyazı]. Kayıt voices/olay-radyo.mp3.
const NEWS=[
 [0.9,'Burası şehir radyosu. Yirmi üç Ağustos bin dokuz yüz elli yedi. Haberleri veriyoruz.'],
 [7.2,'Şehir dışındaki bir evde birlikte yaşayan altı kişiden on iki gündür haber alınamıyor.'],
 [12.7,'Aile en son on bir Ağustos Pazar akşamı, bahçelerinde yeni kurulan serada fotoğraf çektirirken görüldü.'],
 [19.4,'Ertesi sabah eve girenler sofrayı kurulu, çayları dokunulmamış buldu. Kapılar içeriden kilitliydi.'],
 [26.1,'Evin bahçıvanı, o gece hiçbir ses duymadığını söyledi.'],
 [29.6,'Çevrede yapılan aramalardan sonuç çıkmadı. Aile hâlâ aranıyor.'],
 [34.9,'Bir çocuk o gece evde değildi.']
]
const mid=id=>[(ROOMS[id].x[0]+ROOMS[id].x[1])/2,(ROOMS[id].z[0]+ROOMS[id].z[1])/2]
const within=(id,x,z,pad=0)=>x>ROOMS[id].x[0]-pad&&x<ROOMS[id].x[1]+pad&&z>ROOMS[id].z[0]-pad&&z<ROOMS[id].z[1]+pad

export function director(g){
 const {bakis,P,face,power,torch,layout,props,glass,cctv,doors,glassDoor,parts,puzzle,extras,cabinet,upper,walk,say,dirty}=g
 const state=puzzle.state,done=new Set(),visits={},log=[],tries={}
 // Gözden hedefe engelsiz çizgi. Bir olay "gördü" demeden önce buraya da sorar.
 const gorus=g.gorus=sightline(g)
 const hum=sound.loop('uhultu',null)
 let soru=false,now=null,parallel=null,mood=-1,dt=0,clock=0,wait=9,ended=-99,heavy=false,comfort=false,enabled=true

 // ── Araçlar ─────────────────────────────────────────────────────────────────────
 const far=(x,z)=>Math.hypot(P.x-x,P.z-z)
 // Oyuncunun yatay bakışı ile noktanın yönü arasındaki kosinüs
 const facing=(x,z)=>{const d=far(x,z)||1;return ((x-P.x)*-Math.sin(P.yaw)+(z-P.z)*-Math.cos(P.yaw))/d}
 const sees=(x,z,c=.8)=>facing(x,z)>c
 const free=(x,z)=>within('A',x,z,-.3)?Math.abs(x)<3.2:walk.inside(x,z)
 // Pahalı koşul saniyede birkaç kez sorulur, arada son cevap geçerlidir.
 const often=(f,every=.25)=>{let at=-9,v=false;return ()=>{if(clock-at>=every){at=clock;v=f()}return v}}
 // Odağı olan sahnede yalnız gerçekten görülen an sayılır.
 const gordu=()=>{now.gordu=true}
 const kadraj=(x,y,z)=>bakis.kadraj([x,y,z])
 function missed(name){
  tries[name]=(tries[name]??0)+1
  if(!ODAK.has(name)&&tries[name]>=3)return
  done.delete(name)
  const i=log.findLastIndex(l=>l[0]===name);if(i>=0)log.splice(i,1)
 }
 const hazir=name=>!bakis.engelli&&(!tries[name]||tries[name]<2&&wait<=0)
 const until=(f,limit=1e9)=>{let t=0;return ()=>{t+=dt;return f()||t>limit}}
 function*anim(len,f){let t=0;while(t<len){t+=dt;f(ease(t/len),t);yield 0}}
 const ghost=who=>layout.apparitions.get(who)
 const eye=()=>new T.Vector3(P.x,1.46+P.h,P.z)
 // Kasetin canlı son sahnesindeki saniye; o sahne oynamıyorsa null.
 const screened=()=>{const k=extras.kaset;return k.playing&&k.state.scene==='bu gece'?k.state.s:null}
 const ear=side=>[P.x+Math.cos(P.yaw)*.16*side+Math.sin(P.yaw)*.12,1.5+P.h,P.z-Math.sin(P.yaw)*.16*side+Math.cos(P.yaw)*.12]
 const hit=(name='vurus-1',volume=.55)=>sound.at(name,null,{volume})
 // Görülünce bir süre durur, ışık çekilince gider. Işık yoksa fener çeker.
 function*vanish(zones,who,hold=.45){
  const down=power.dip(zones,{low:.02,down:.34,hold,up:.8});torch.sag(1)
  yield down+.12;for(const w of who)ghost(w).hide();yield hold*.6;torch.sag(0)
 }
 const steps=['adim-su','adim-su2']

 // ── Olaylar ─────────────────────────────────────────────────────────────────────
 const EVENTS={
  // Karanlık: pano açılırken üst katta üç ağır adım. Kapının altındaki ışık hâlâ yanıyor.
  'ust-adim':{dark:true,big:false,when:()=>P.room==='A'&&g.box.lid.t>.9,*run(){
   try{
   sound.duck(3);yield 1.1;sound.at('adim-ust',[-2.8,3.2,-3.6],{volume:.85,near:2})
   yield beats('adim-ust',[0,1.06,2.16]).at(-1)+1.3;sound.at('kol',[-2.4,3.8,-5],{volume:.5});parts.upper.glow.feet.value=0
   yield* anim(1.4,e=>{parts.upper.glow.feet.value=e;parts.upper.glow.foot.value=lerp(.62,.05,e)})
   yield 2.5;yield* anim(1.5,e=>{parts.upper.glow.feet.value=1-e})
   }finally{parts.upper.glow.feet.value=0}
  }},
  // Karanlık: revirde bir çocuk mırıldanıyor. Kapıya yaklaşınca susar.
  'mirilti':{dark:true,big:false,when:()=>P.room==='A'&&P.time>30&&P.still>.5&&g.box.lid.t<.1,*run(){
   sound.at('cocuk-mirilti',[7.4,1.1,.4],{volume:.8,near:2.4,muffle:1100});yield 7
  }},
  // Işık gelirken cam kapının ardında biri duruyor.
  'siluet':{manual:true,big:true,*run(){
   const f=glass.fig[0]
   try{
    f.set(.44,1.94,.06,0);yield 1.7;sound.duck(4)
    yield* anim(.9,e=>{f.w=.93*e});yield .5
    sound.at('cam-tik',[.45,1.5,-4.85],{volume:.8})
    yield until(()=>sees(.4,-4.9,.72),9);hit('vurus-2',.4);yield 1.5
    yield* anim(2.6,e=>{f.x=lerp(.46,.98,e);f.z=lerp(.06,.42,e);f.w=.93*(1-ease((e-.35)/.65))})
   }finally{f.w=0}
  }},

  // B1: monitör gerçek odayı arkanızdan gösterir. Ekranda biri vardır, odada yoktur.
  'monitor':{room:'B1',big:true,when:()=>(visits.C||P.time>9)&&P.time>2&&far(3.1,-10.85)<2.3&&P.x<3&&!extras.signal,*run(){
   const ekran=[3.1,1.15,-10.85],look=()=>far(3.1,-10.85)<3&&bakis.kadraj(ekran),u=cctv.uniforms
   const watch=n=>{let t=0;return until(()=>{if(look())t+=dt;return t>n},n+6)}
   const jolt=function*(len=.4){sound.at('monitor',[3.1,1.15,-10.85],{volume:.5});yield* anim(len,(e,t)=>{u.glitch.value=(comfort?.35:1)*Math.sin(Math.PI*Math.min(1,t/len))});u.glitch.value=0}
   try{
    sound.at('monitor',[3.1,1.15,-10.85],{volume:.6});cctv.on();bakis.don(ekran,{tut:3.3});yield* anim(.5,e=>{u.glitch.value=(comfort?.35:1)*(1-e)})
    yield watch(2.6);if(!look())return
    sound.duck(9)
    // Eşikte belirir, her parazitte bir adım yaklaşır. Hepsi oyuncuya bakar: kameraya sırtları dönük.
    const spots=[[-.15,1.6],[.2,.98],[.12,.5]]
    let turned=false
    for(const s of spots){
     yield* jolt()
     const at=cctv.beside(P,...s)
     cctv.them.put(2,1,at[0],at[1],cctv.cam.position,.13)
     let t=0;yield until(()=>{if(look())t+=dt;else if(t>.25)turned=true;if(t>.25)gordu();return t>1.9||turned},5)
     if(turned||P.room!=='B1')break
    }
    if(turned){
     // Arkasına baktı: kimse yok. Ekrana dönene kadar bekler, orada artık yüzü dönüktür.
     sound.at('nefes-ense',ear(-1),{volume:.6});yield until(()=>look()||P.room!=='B1',12)
    }
    if(look()){
     const [a,b]=cctv.beside(P,.95,.34);cctv.them.put(2,0,a,b,cctv.cam.position,.5)
     hit('vurus-1',.5);yield watch(1.35);sound.voice('olay-arkani',{pos:ear(1),volume:.8,ad:'Fısıltı',satir:'Arkanı dönme.'})
     yield* anim(.5,e=>{u.lost.value=e})
    }
   }finally{u.lost.value=u.glitch.value=0;cctv.off()}
  }},

  // B3: camın ardındaki kolonların arasından biri koşup geçer.
  'cam-kosu':{room:'B3',big:true,when:often(()=>P.time>1.6&&sees(-11,-16.26,.62)&&(P.time>40||[-3,-1.5,0,1.5,3].filter(u=>{const [x,,z]=layout.halls.B3.at(u,3.9);return gorus.open(x,1.2,z)}).length>2)),*run(){
   yield* sprint('B3','abla',-4.6,4.6,3.9,5.1)
  }},
  // B3'ün öbür camı, sera: sırtı dönük biri dal buduyor. Evin sahibi ilk kez görülür (gardener.js).
  'bahce-cam':{room:'B3',big:true,urgent:true,when:often(()=>P.time>2&&(done.has('cam-kosu')||P.time>16)&&!!g.gardener?.absent&&!state.root&&!!g.gardener.perch(P.time<45?.85:.5)),*run(){
   // İlk yoklamada iş lambası yanmış ve budadığı dalın yeri belli olmuştur.
   let ilk=true
   const izle=(x,z,c)=>{
    if(ilk){ilk=false;bakis.don(()=>[g.gardener.x,1.43,g.gardener.z],{tut:2.1})}
    return kadraj(x,1.43,z)&&sees(x,z,c)
   }
   if(yield* g.gardener.pruning({until,far,sees:izle,soft:comfort}))gordu()
  }},
  // B5: aynı cam. Bu kez duruyor, lamba her çöktüğünde daha yakın.
  'cam-yakin':{room:'B5',big:true,when:()=>P.time>3&&P.z>-26.6,*run(){
   const h=layout.halls.B5,her=ghost('anne'),pane=-27.31,at=[0,0]
   // Dikmeler 1,2 m aralıklı. Hep iki dikmenin ortasına düşer: yeri, gözden o açıklığın ortasına uzanan çizginin üstündedir.
   let bay=null
   // Açıklık bakışa en yakın olandır; ayaklı lamba ya da saksı örtüyorsa yanındaki. Uzaktayken kolonların arkasına düşmeyen ilk derinlikte durur.
   const stand=(...deep)=>{
    const D=P.z-pane,x=(c,d)=>P.x+(c-P.x)*(D+d)/D,open=(c,d)=>gorus.share(x(c,d),pane-d)
    const aim=P.x-(Math.cos(P.yaw)>.5?Math.tan(P.yaw)*D:0)
    if(bay===null||open(bay,.62)<.6)bay=best([-.6,.6,-1.8,1.8].sort((a,b)=>Math.abs(a-aim)-Math.abs(b-aim)),c=>open(c,.62),.8)
    const d=best(deep,d=>open(bay,d),.8)
    at[0]=x(bay,d);at[1]=pane-d;her.place(...at,Math.atan2(P.x-at[0],P.z-at[1]));her.look(eye())
   }
   const hedef=()=>[at[0],1.38,at[1]],look=often(()=>bakis.kadraj(hedef)&&gorus.share(...at)>=.5,.1)
   try{
    sound.duck(8);her.pose('dur');stand(7.4,6.6,8.2,5.6,4.4,3.2,1.8);her.show(1)
    bakis.don(hedef,{sure:.96,tut:3.6})
    yield until(look,5);if(!look())return
    yield 1.5;if(!look())return
    gordu()
    for(const [d,...or] of [[4.4,3.8,5,3.2,2.2,1.4],[.62]]){
     // Lambalar ancak ona bakarken çöker; yerini karanlıkta, oyuncunun o anki yerine göre seçer.
     yield until(look,5);if(!look())return
     if(d<1)bakis.birak()
     const dip=comfort?.66:.97
     yield* anim(.5,e=>{h.dim=1-dip*e});if(d<1)her.pose('uzan',true);stand(d,...or);sound.at('kadin-adim',[at[0],.1,d<1?pane-.3:at[1]],{volume:d<1?.95:.7,near:2.2,muffle:d<1?2600:1500})
     if(d<1){yield .1;const p=her.palm('R');at[1]+=pane-.035-p.z;her.place(...at,her.group.rotation.y)}
     yield .45;if(d<1)sound.at('kadin-nefes',[at[0],1.45,pane+.05],{volume:.9,near:1.6});yield* anim(.55,e=>{h.dim=1-dip*(1-e)});yield d<1?1.1:1.3
    }
    // Avuç cama değer; iz onun tam önünde kalır.
    const {x,y}=her.palm('R')
    props.palm(x,y,pane+.025,0,{mirror:true,opacity:.36});sound.at('kadin-avuc',[x,y,pane+.1],{volume:1,near:2});hit('vurus-1',.2);yield 1.25
    yield* anim(.4,e=>{h.dim=1-(comfort?.66:.97)*e});her.hide();sound.at('kadin-kay',[x,y-.1,pane+.1],{volume:.9,near:2});yield .6
    yield* anim(1.2,e=>{h.dim=1-(comfort?.66:.97)*(1-e)})
   }finally{h.dim=1;her.hide()}
  }},

  // Kaset bitti. Ekranda arkasında duranlar, dönünce gerçekten oradadır.
  // Son sahne canlıdır: ışık her çekildiğinde ekranda arkasında biri daha belirir. Odadaki lamba da aynı anda çekilir ve
  // ekranda kaç kişi varsa arkasında da o kadar kişi durur (saniyeler ve sıra tape-scenes.js, 'bu gece' ile aynıdır).
  // Dizi tamamlanmadan dönerse gelenler çekilir, sonraki kararmada yine arkasındadırlar. Kaset bitince de başlayabilir.
  'kaset-son':{big:true,must:true,when:()=>(P.room==='B2'||P.room==='B6')&&(extras.kaset.finished>0||screened()!==null&&screened()>3.4),*run(){
   const id=P.room,who=['dede','abla','amca','anne','oğlan','kız'],live=screened()!==null;let center=null
   // Ekrana ya da başka yana bakarken, görmediği yanda belirirler.
   const place=()=>{
    const best=lineup({x:P.x,z:P.z,yaw:P.yaw,area:[...ROOMS[id].x,...ROOMS[id].z],obstacles:layout.obstacles,pillars:layout.pillars})
    if(best.spots.length<6)return false
    best.spots.forEach((s,i)=>{const a=ghost(who[i]);a.pose('dur');a.place(s.x,s.z,Math.atan2(P.x-s.x,P.z-s.z)+.12*Math.sin(i*2.7));a.look(eye())})
    center=[P.x-Math.sin(best.base)*1.5,P.z-Math.cos(best.base)*1.5];return true
   }
   const left=()=>P.room!==id,look=()=>!!center&&kadraj(center[0],1.36,center[1])
   try{
    sound.duck(12,.03)
    if(live)for(const [at,n] of [[4.6,[2]],[7.1,[2,5]],[9.5,[0,2,3,5]],[11.9,[0,1,2,3,4,5]]]){
     // Kaset durduysa ya da oyuncu çıktıysa gelen gider.
     const off=()=>left()||screened()===null&&!extras.kaset.finished,s=()=>screened()??99
     let here=!!center,glance=0
     yield until(()=>{
      // Çeyrek saniye görünürler, sonra ışık çekilir ve yerleri boştur.
      if(here&&(glance||look())&&(glance+=dt)>.26){here=false;torch.sag(1);power.dip([id],{low:.03,down:.12,hold:.16,up:.6});for(const w of who)ghost(w).hide()}
      return off()||s()>=at-.92
     });torch.sag(0)
     // Yarıda bırakılan sahne sonraki izleyişte yeniden kurulur.
     if(off())return
     if(s()<at)power.dip([id],{low:.05,down:.8,hold:.24,up:.83})
     yield until(()=>off()||s()>=at-.06);if(off())return
     if(place())for(const i of n)ghost(who[i]).show(1)
    }
    else{yield .5;let wait=0;yield until(()=>left()||(wait-=dt)<=0&&(wait=.25,place()),90)}
    if(!center||P.room!==id)return
    // Oda kısılır. Yandan gelen soluk ekran ışığı yüzlerin yarısını karanlıkta bırakır.
    // Pil de çekilir: düz fener ışığı onları mankene çeviriyordu.
    for(const w of who)ghost(w).show(1);power.fade(id,.07,.9);torch.sag(.66)
    const out=[(center[0]-P.x)/1.5,(center[1]-P.z)/1.5];face.position.set(P.x+out[0]*.95-out[1]*1.75,1.25,P.z+out[1]*.95+out[0]*1.75);face.intensity=4.6
    // Çıt yok. Yalnız arkadaki tahta, bir kez, ağırlık değiştirir.
    const turned=()=>look()||left()
    // Ekrandaki son söz ('Hepimiz buradayız.') bitmeden tahta gıcırdamaz.
    yield until(turned,live?5:1.4);if(!turned())sound.at('ruh-tahta-1',[center[0],.05,center[1]],{volume:1,near:1.8})
    if(!turned())bakis.don([center[0],1.36,center[1]],{sure:1,tut:.95})
    yield until(turned,7)
    if(left()||!look())return
    gordu()
    hit('vurus-2',.75);sound.at('kalp',null,{volume:.5});let t=0
    yield ()=>{t+=dt;for(const w of who)ghost(w).look(eye());return t>(comfort?1.6:1.25)}
    yield* vanish([id],who,.55);yield until(()=>!extras.kaset.speech,4);sound.voice('olay-yedi',{pos:ear(1),volume:.85,ad:'Fısıltı',satir:'Yedi.'})
    yield 1.6;say('Altı kişiydiler. Aralarında bir kişilik yer vardı.',3600)
   }finally{for(const w of who)ghost(w).hide();face.intensity=0;torch.sag(0);power.fade(id,1,1.6)}
  }},

  'fincan':fincan(g,facing,anim),
  // B4: eski radyo kendi kendine istasyon arar, 1957'nin haberine takılır. Yan odalara geçene
  // arkadan seslenmeyi sürdürür; uzaklaşınca ya da düğmesine dokununca kesilir. Çocuk, bavulların üstündeki atın sahibidir (toy-horse.js).
  'radyo':{room:'B4',big:false,when:()=>P.time>6&&far(-7.07,-26.77)>2&&!extras.tuned,*run(){
   const at=[-7.07,1.15,-26.6],gone=()=>!['B3','B4','B5'].includes(P.room)||far(-7.07,-26.6)>12.5||extras.tuned
   let v=null,inside=true
   try{
    sound.duck(NEWS.at(-1)[0]+8,.2);sound.at('radyo-ara',at,{volume:.7,near:1.8});yield 3.1
    v=sound.voice('olay-radyo',{pos:at,volume:.75,near:1.9,ad:'Radyo',satir:NEWS})
    yield ()=>{
     if(inside!==(P.room==='B4')){inside=!inside;v.volume(inside?.75:1.25)}
     return gone()||v.done
    }
   }finally{v?.stop();sound.at('button',at,{volume:.5})}
  }},
  // B4: pencereye üç tık. Bakınca camda bir baş, ağır ağır çöker.
  'cam-tik':{room:'B4',big:true,when:()=>P.time>10&&far(-10.9,-23.66)>1.4&&facing(-10.9,-23.66)<.5,*run(){
   const s=props.shade,m=s.mesh,u=s.uniforms,at=[-10.8,1.6,-23.4],look=often(()=>sees(-10.9,-23.5,.76)&&gorus.open(-10.85,1.55,-23.42),.1)
   try{
    m.position.set(-10.896,.29,-23.42);m.rotation.y=Math.PI/2;u.who.value=3;u.back.value=0;u.tone.value=.035;u.alpha.value=.97;u.from.value=.375;m.visible=true
    for(let i=0;i<3&&!look();i++){sound.at('cam-tik',at,{volume:.75+.1*i});yield until(look,3.2)}
    yield until(look,4);if(!look()){missed('cam-tik');return}
    sound.duck(3);yield 1.15
    sound.at('cam-kayma',at,{volume:.6})
    yield* anim(2.1,e=>{m.position.y=.29-1.15*e;u.from.value=.375+.67*e;u.alpha.value=.97*(1-ease((e-.6)/.4))})
   }finally{m.visible=false}
  }},

  // Durmuş saatler evin her yerinde bir kez, aynı anda tıklar.
  'saatler':{big:false,when:()=>Object.keys(visits).filter(k=>k[0]==='B').length>=3&&P.time>4&&'B3B4B5B6'.includes(P.room),*run(){
   sound.duck(3.2,.02);yield 1.2
   for(const c of layout.clocks)sound.at('saat-tik',[c.at[0],2,c.at[1]],{volume:c.key===P.room?.9:.6,near:2.2,muffle:c.key===P.room?0:900})
   power.dip(Object.keys(ROOMS),{low:.35,down:.12,hold:.1,up:.6});yield 1.4
  }},

  // C: arkanızdaki kapı çarpar, kolu bir süre içeriden tutulur.
  'kapi-carpma':{room:'C',big:false,when:()=>state.shears&&P.time>3&&doors['F-C'].open&&doors['F-C'].t===1&&far(7.4,-12.56)>1.9&&facing(7.4,-12.56)<.5,*run(){
   const d=doors['F-C'],m=layout.doors['F-C'];sound.duck(2);yield .5
   if(!d.slam())return
   dirty();yield 1.7;sound.at('servis-kol',d.mid,{volume:.7})
   const turns=beats('servis-kol',[0,.45]).filter((t,i,a)=>!i||t-a[0]>.4).slice(0,2);yield* anim(1.05,(e,t)=>{let k=0;for(const b of turns)k=Math.max(k,Math.sin(Math.PI*Math.min(1,Math.max(0,(t-b+.06)/.26))));m.press(k)})
   m.press(0)
  }},
  // C: tavandaki borular ağır ağır inler, ışık çekilir. Ses duvardan pompaya yürür.
  'borular':{room:'C',big:false,when:()=>P.time>9&&!state.vine,*run(){
   sound.at('boru-inleme',[10.6,2.4,-7],{volume:.8});power.dip(['C'],{low:.22,down:.7,hold:.9,up:1.1});yield 1.8
   sound.at('arkasi',[9.4,1,-12.6],{volume:.9});yield 1.3;sound.at('boru-inleme',[8.6,2.4,-13.4],{volume:.5,muffle:800,rate:.86});yield 2
  }},

  // D: dolap açılınca arkadaki karyola gıcırdar. Yatakta biri oturuyor.
  'karyola':{room:'D',big:true,urgent:true,when:()=>cabinet.open&&cabinet.t>.9,*run(){
   const her=ghost('abla'),leaf=layout.cabinet,OPEN=1.66,at=[9,1.3,.1]
   const clear=angle=>gorus.share(6.78,2.18,{h:1.22,wide:.18,angle})
   // Kapak kendiliğinden oynar. push: olağan açıklığının ötesi (radyan). Oyuncu o sırada kapağı kullanırsa ikisi toplanır.
   let push=0
   const swing=()=>{leaf.rotation.y=(OPEN+push)*ease(cabinet.t);dirty()}
   try{
    sound.duck(8);yield .7;her.pose('otur');her.place(6.78,2.18,Math.PI,0);her.look(null)
    // Yatağa bakmıyorken ya da kapak yatağı bütünüyle örterken oturur; ikisi de olmuyorsa ışık bir an gider.
    const unseen=often(()=>facing(6.8,2.2)<.35||clear()===0,.1);yield until(unseen,7)
    if(!unseen()){if(comfort)return;power.dip(['D'],{low:.02,down:.4,hold:.4,up:.8});torch.sag(1);yield .5}
    her.show(1);torch.sag(0);sound.at('karyola',[6.8,.6,2.2],{volume:.95});power.dip(['D'],{low:.5,down:.5,hold:.8,up:.8})
    bakis.don([6.78,1,2.18],{sure:.94,tut:2.9})
    let view=false,check=0,seen=0,hidden=0,t=0,goal=0,k=0,again=false
    yield until(()=>{
     t+=dt;if((check-=dt)<=0){check=.1;view=clear()>.6}
     if(kadraj(6.78,1,2.18)&&view)seen+=dt
     // Yatağa döndü ama kapak örtüyor: kapak ağır ağır çekilir, arkasında o vardır.
     else if(kadraj(6.78,1,2.18)&&!view&&!goal&&cabinet.open&&cabinet.t===1&&(hidden+=dt)>.5){
      // Kapağın yolunda duruyorsa üstüne kapanamaz: öteye, dolabın yanına kadar açılır.
      const near=Math.hypot(P.x-8.785,P.z)<1.35&&P.z<.35
      if(!near&&clear(0)>.6){goal=-1;cabinet.rate=.28;cabinet.quiet=true;cabinet.toggle()}
      else goal=[.2,.35,.5,.65,.8,.95,1.1].find(a=>clear(OPEN+a)>.85)??0
      if(goal)sound.at('dolap-kapi',at,{volume:.75});else hidden=-2
     }
     if(goal>0&&k<1){k=Math.min(1,k+dt/2.1);push=goal*ease(k);swing()}
     if(t>8&&!again&&!seen){again=true;sound.at('karyola',[6.8,.6,2.2],{volume:.8,rate:.94})}
     return seen>.1&&(goal<=0||k>.9)||P.room!=='D'
    },15);if(P.room!=='D'||!seen)return
    gordu()
    hit('vurus-2',.5);yield .55;her.look(eye());sound.at('boyun',[6.8,1.2,2.2],{volume:.8});yield 1.15
    yield* vanish(['D'],['abla'],.6);sound.at('karyola',[6.8,.6,2.2],{volume:.5,rate:1.12})
    if(push){const from=push;yield* anim(1.9,e=>{push=from*(1-e);swing()})}
   }finally{her.hide();torch.sag(0);if(push){push=0;swing()}cabinet.rate=1}
  }},
  // D'ye dönüşte kapalı dolabın içinden vururlar, sonra kapağı kendiliğinden açılır.
  'dolap':{room:'D',big:true,when:()=>visits.D>1&&done.has('karyola')&&P.time>1.5&&far(9.6,-.5)<5.5&&far(9.6,-.5)>1.5,*run(){
   const at=[9.6,1.2,-.5]
   if(cabinet.open){
    yield until(()=>facing(9.6,-.5)<.3,8);if(facing(9.6,-.5)>.3)return
    cabinet.rate=.5;cabinet.toggle();cabinet.quiet=true;sound.at('dolap-kapi',at,{volume:.7});yield 3
   }
   cabinet.rate=.35;sound.duck(6);yield .6;sound.at('dolap-icinden',at,{volume:1})
   // Kapak her vuruşta içeriden itilir.
   try{
   const knocks=beats('dolap-icinden',[0,.55,1.11])
   yield* anim(1.8,(e,t)=>{let k=0;for(const b of knocks)if(t>=b)k=Math.max(k,Math.exp(-(t-b)*13));layout.cabinet.rotation.y=.022*k;dirty()});layout.cabinet.rotation.y=0
   yield 1.5;if(!cabinet.open){cabinet.quiet=true;cabinet.toggle();sound.at('dolap-kapi',at,{volume:.8})}
   yield 3.2
   }finally{cabinet.rate=1;if(!cabinet.open&&!cabinet.t)layout.cabinet.rotation.y=0}
   // Arkada bir tepsi devrilir. Dönüp bakınca hiçbir şey düşmemiştir.
   sound.at('tepsi',[5.6,.9,-4.2],{volume:.8});yield 2.6;sound.at('karyola',[6.8,.6,2.2],{volume:.6,rate:.88})
  }},
  // A–D: kapalı kapının kolu gözünüzün önünde yavaşça iner, durur, bırakılır.
  'kol':{big:false,when:()=>P.room==='A'&&P.time>5&&doors['A-D'].t===0&&far(3.98,1.5)<3.4&&sees(3.98,1.5,.8)&&!visits.D,*run(){
   const m=layout.doors['A-D'];sound.duck(5);yield .4;sound.at('kol',[3.98,1.05,1.5],{volume:.9})
   try{yield* anim(1.9,e=>{m.press(e)});yield 1.1;yield* anim(.35,e=>{m.press(1-e)})}finally{m.press(0)}
   yield .5;sound.at('cocuk-gulus',[5.6,1,1],{volume:.75,muffle:1300})
  }},

  // E: ilk girişte bir kız köşede yüzünü duvara dönmüş, altıya kadar sayıyor.
  'saklambac':{room:'E',big:true,urgent:true,when:()=>P.time>.6,*run(){
   // Hangi eşikten girildiyse oradan açıkça görülen yer; sırtı dönük.
   const her=ghost('kız'),[x,z]=P.z>-14.2&&Math.abs(P.x)<1.7?[-1.9,-16.1]:[-1.35,-14]
   try{
    her.pose('arkadon');her.place(x,z,Math.atan2(P.x-x,P.z-z)+.25);her.look(null);her.show(1);sound.duck(12)
    // Kelimelerin kayıttaki yerleri
    const v=sound.voice('olay-say',{pos:[x,1.05,z],volume:1,near:2,ad:'Kız',sure:.9,satir:[[0,'Bir.'],[1.2,'İki.'],[2.48,'Üç.'],[3.64,'Dört.'],[4.86,'Beş.'],[6.1,'Altı.']]})
    yield ()=>v.done||far(x,z)<2.1||P.room!=='E'
    v.stop();yield .5
    yield* vanish(['E'],['kız'],.7);yield 2.2
    sound.voice('olay-yedi',{pos:ear(P.x>0?1:-1),volume:1,ad:'Fısıltı',satir:'Yedi.'});hit('vurus-1',.3);torch.sag(.8);yield .35;torch.sag(0)
   }finally{her.hide();torch.sag(0)}
  }},
  'makine':makineOlay(g,{far,facing,anim,soft:()=>comfort}),
  // E: kök kesilince ağaçların arasında biri başını yana eğmiş bakıyor.
  'agaclar':{room:'E',big:true,when:()=>state.root&&P.time>1&&!puzzle.lock.active&&state.unlocked,*run(){
   const him=ghost('dede'),spot=[[-3,-16.9],[2.9,-15],[-1.2,-13.3],[.6,-19.3],[2.9,-17.2],[-.8,-17.6]].filter(s=>free(...s)&&far(...s)>2.6).sort((a,b)=>(gorus.share(...b)>.6)-(gorus.share(...a)>.6)||facing(...a)-facing(...b))[0]
   if(!spot)return
   try{
    him.pose('egik');him.place(...spot,Math.atan2(P.x-spot[0],P.z-spot[1]));him.look(eye())
    yield until(()=>facing(...spot)<.35,8);if(facing(...spot)>.5)return
    him.show(1);sound.duck(7);sound.at('sarmasik-kipir',[spot[0],1,spot[1]],{volume:.9})
    bakis.don([spot[0],1.35,spot[1]],{tut:1.1})
    const look=often(()=>kadraj(spot[0],1.35,spot[1])&&gorus.share(...spot)>=.5,.1)
    yield until(look,8);if(!look())return
    gordu()
    hit('vurus-2',.55);let t=0;yield ()=>{t+=dt;him.look(eye());return t>1.5||far(...spot)<1.7}
    yield* vanish(['E'],['dede'],.5)
   }finally{him.hide();torch.sag(0)}
  }},

  // F: su boşaldıktan sonra sığ suda çıplak ayak sesleri. Sular sıçrar, gelen görünmez.
  'su-adim':{room:'F',big:true,urgent:true,when:()=>state.pressure===0&&P.time>1.4&&P.still>.25,*run(){
   const clear=(x,z)=>{const n=Math.ceil(far(x,z)/.2);for(let i=0;i<=n-4;i++)if(!walk.inside(x+(P.x-x)*i/n,z+(P.z-z)*i/n))return false;return true}
   const from=[[5.1,-14],[4.5,-15.2],[6.6,-13.6],[9.9,-18.8],[8.9,-16.6],[4.6,-18.9],[7.4,-19],[7.4,-14.6]].filter(s=>clear(...s)&&far(...s)>2.6).sort((a,b)=>facing(...b)*2+far(...b)*.2-facing(...a)*2-far(...a)*.2)[0]
   if(!from)return false
   let [x,z]=from,n=0
   sound.duck(12,.03);power.dip(['F'],{low:.66,down:.8,hold:5.5,up:1.6});yield 1
   while(far(x,z)>1.05&&n<15&&P.room==='F'){
    const d=far(x,z),yaw=Math.atan2(P.x-x,P.z-z),stride=Math.min(.58,d-.85),side=n%2?1:-1
    x+=Math.sin(yaw)*stride;z+=Math.cos(yaw)*stride
    const fx=x+Math.cos(yaw)*.09*side,fz=z-Math.sin(yaw)*.09*side
    puzzle.water.step(fx,fz,yaw);props.footprint(x,z,yaw+Math.PI,side<0)
    sound.at(steps[n%2],[fx,.05,fz],{volume:.8+.03*n,rate:.94+.05*(n%3)})
    n++;yield n<4?.78:n<8?.66:.56
   }
   if(P.room!=='F')return
   // Durdu. Uzun bir sessizlik, sonra tek bir adım: ayağının dibinde.
   yield 2.3;if(P.room!=='F')return
   const yaw=Math.atan2(P.x-x,P.z-z),fx=P.x-Math.sin(yaw)*.38,fz=P.z-Math.cos(yaw)*.38
   puzzle.water.step(fx,fz,yaw);props.footprint(fx,fz,yaw+Math.PI,n%2===0);sound.at(steps[n%2],[fx,.05,fz],{volume:1.15,rate:.86});torch.sag(.85);yield .5;torch.sag(0)
  }},
  // F: dışarıdan biri servis kapısını yoklar, sonra omuz atar.
  'servis':{room:'F',big:true,when:()=>P.time>5&&(g.tried.service||state.pins>0)&&far(10.95,-17.1)>1.6&&!state.drain,*run(){
   const s=layout.serviceDoor,at=[10.9,1.1,-17.1];sound.duck(6)
   yield .5;sound.at('servis-kol',at,{volume:.9})
   try{
    const turns=beats('servis-kol',[0,.45]).filter((t,i,a)=>!i||t-a[0]>.4).slice(0,2);yield* anim(1.05,(e,t)=>{let k=0;for(const b of turns)k=Math.max(k,Math.sin(Math.PI*Math.min(1,Math.max(0,(t-b+.06)/.26))));s.press(k)})
    yield 1.9
    for(const v of [.8,1]){sound.at('servis-vurus',at,{volume:v});power.dip(['F'],{low:.7,down:.12,hold:.05,up:.5});yield* anim(.42,(e,t)=>{s.push(4.4*v*Math.exp(-t*8)*Math.sin(Math.min(1,t/.04)*1.57));dirty()});yield .85}
   }finally{s.press(0);s.push(0)}
   say('Dışarıda biri var.',2200)
  }},

  // Antre: çekmeceler siz bakmazken yeniden açılır.
  'cekmece':{room:'A',big:false,when:()=>visits.A>1&&P.time>1.5&&facing(3.2,-1.05)<.4&&parts.drawer.some(d=>!d.userData.motion.open)&&(g.tried.drawer),*run(){
   try{for(const d of parts.drawer)if(!d.userData.motion.open){d.userData.motion.quiet=true;d.userData.motion.rate=.29;d.userData.motion.toggle();sound.at('cekmece-kendi',[3,.75,-1.05],{volume:.85});yield 1.3}
   yield 2.6}finally{for(const d of parts.drawer)d.userData.motion.rate=1}
  }},
  // Antre: merdivenden bir top iner, dibinde kalır.
  'top':{room:'A',big:false,when:()=>state.shears&&P.time>2.2&&P.z>-3.6&&P.h<.1&&far(-2.4,2.4)>1.6,*run(){
   const b=props.ball;b.visible=true;sound.duck(5);sound.at('top',[-2.8,1.6,-.4],{volume:.95,near:1.8})
   // Değme anları kaydın kendisinden okunur; iki değme arası serbest düşüştür.
   const T0=beats('top',[.03,.74,1.34,1.87,2.29,2.68,2.98,3.23]),n=T0.length,floor=3
   const step=z=>z>1.5?0:Math.floor((1.5-z)/.3+.001)*.175
   const contact=T0.map((t,i)=>{const z=i<n-floor?lerp(-3.45,.62,i/Math.max(1,n-floor-1)):lerp(1.98,2.72,(i-n+floor)/Math.max(1,floor-1));return [z,Math.min(2.83,step(z))+.105]})
   let t=0,i=-1
   yield ()=>{
    t+=dt;while(i<n-1&&t>=T0[i+1])i++
    if(i>=n-1)return true
    const [z1,y1]=contact[i+1],[z0,y0]=i<0?[-3.9,3.4]:contact[i],a=i<0?0:T0[i],len=T0[i+1]-a,q=(t-a)/len
    const vy=(y1-y0)/len+4.905*len
    b.position.set(-2.76+.06*i+.05*q,i<0?lerp(y0,y1,q*q):y0+vy*(t-a)-4.905*(t-a)**2,lerp(z0,z1,q));b.rotation.x+=dt*9;dirty()
   }
   b.position.set(-2.4,.105,2.72)
   const from=b.position.clone();yield* anim(1.9,e=>{const q=1-(1-e)*(1-e);b.position.set(lerp(from.x,-1.35,q),.105,lerp(from.z,3.05,q));b.rotation.z=-6*q;dirty()})
  }},
  // Üst kapı aralık duruyor. Merdiveni çıkarken yüzünüze çarpar.
  'ust-kapi':{room:'A',big:true,when:()=>state.pins===2&&P.time>1.5&&P.h<.4&&!upper.busy&&facing(-2.84,-5)<.6,*run(){
   const d=parts.upper.door,glow=parts.upper.glow,at=[-2.84,3.9,-5]
   try{
    upper.ajar=true;glow.lit.value=1;glow.feet.value=0;d.rotation.y=-.62;dirty();sound.at('kapi-ahsap',at,{volume:.6,near:2})
    yield until(()=>P.h>1.55&&P.z<-1.1||P.room!=='A',70)
    if(P.room==='A'&&P.h>1){
     sound.duck(3);yield .25;sound.at('carpma',at,{volume:1,near:2.4,delay:.15})
     yield* anim(.17,e=>{d.rotation.y=-.62*(1-e);dirty()});hit('vurus-1',.35)
     yield* anim(.5,(e,t)=>{d.rotation.y=-.006*Math.exp(-t*9)*Math.sin(t*70)})
     yield .6;yield* anim(.9,e=>{glow.feet.value=e;glow.foot.value=.35})
     yield 1.8;glow.lit.value=0;sound.at('button',at,{volume:.4})
    }
   }finally{d.rotation.y=0;upper.ajar=false;dirty()}
  }},

  // Tablodaki kadın koltuğunda yok: başka bir odanın tablosundadır. Antrede çerçeve düşer,
  // döndüğünüzde yerde tablodan merdivene giden ıslak izler vardır.
  'misafir':{big:true,when:()=>parts.portrait.gone&&P.room!=='A'&&P.room[0]==='B'&&P.time>.4,*run(){
   const pick=()=>props.guests.find(q=>q.key===P.room&&facing(...q.at)<.3)
   sound.at('tablo-dusus',[3.4,1.6,-1.05],{volume:.95,near:3,muffle:1300,roll:.6})
   for(let i=0;i<9;i++){const t=i/8;props.footprint(lerp(2.35,-1.55,t),lerp(-1.1,2.35,t)+.25*Math.sin(t*3),Math.atan2(-3.9,3.45),i%2===0,{painted:true})}
   let q=null;yield until(()=>q=pick(),90);if(!q)return
   try{
    q.mesh.visible=true;g.guest=q.key
    yield until(()=>far(...q.at)<2.6&&sees(...q.at,.9),150);sound.at('portre',[q.at[0],1.4,q.at[1]],{volume:1});sound.duck(4);yield 2.4
    yield until(()=>facing(...q.at)<.4,60)
   }finally{q.mesh.visible=false;g.guest=null;parts.portrait.jump(PORTRAIT.BACK)}
   sound.at('tablo-gerilme',[q.at[0],1.4,q.at[1]],{volume:.8})
  }},

  // Uzun süre kıpırdamadan duranın ensesinde tek bir nefes.
  'nefes':{big:false,when:()=>P.still>8&&P.h<.1,*run(){
   sound.duck(3);yield .9;sound.at('nefes-ense',ear(-1),{volume:.9});torch.sag(.5);yield .4;torch.sag(0)
  }},
  // B6: iki oda ötede başlayıp size doğru sönen ışıklar. Eşikte biri duruyor.
  'karartma':{room:'B6',big:true,when:often(()=>P.time>3.5&&far(3.7,-23.66)>1.7&&(P.time>45||gorus.share(3.2,-23.66)>.6)),*run(){
   const him=ghost('amca'),look=often(()=>kadraj(3.2,1.43,-23.66)&&gorus.share(3.2,-23.66)>=.5,.1)
   try{
    sound.duck(8);sound.at('role',[-7,2.4,-23.6],{volume:.6,muffle:800});power.fade('B4',.0,.5);yield .85
    bakis.don([3.2,1.43,-23.66],{tut:1.8})
    sound.at('role',[0,2.4,-23.6],{volume:.8});power.fade('B5',0,.5);yield .95
    him.pose('dur');him.place(3.2,-23.66,Math.PI/2);him.look(eye());him.show(1)
    sound.at('role',[7.4,2.4,-23.6],{volume:.9});power.fade('B6',.16,.6);yield until(()=>look()||P.room!=='B6',7)
    if(P.room==='B6'&&look()){gordu();hit('vurus-2',.55);yield 1.4;sound.at('cokus',[7.4,2.5,-23.6],{volume:.5});power.fade('B6',0,.3);torch.sag(1);yield .55}
    him.hide();torch.sag(0);yield .4
   }finally{him.hide();torch.sag(0);power.fade('B6',1,.9);power.fade('B5',1,1.1);power.fade('B4',1,1.3)}
  }}
 }
 const put=(a,[x,,z])=>{a.place(x,z,Math.atan2(P.x-x,P.z-z));a.look(eye())}
 function*sprint(id,who,from,to,d,speed){
  const h=layout.halls[id],her=ghost(who),dir=Math.sign(to-from)
  try{
   sound.duck(5);her.pose('kos');let u=from
   const run=sound.at('kosu-bos',h.at(from,d),{volume:1,near:3.4})
   const a=h.at(0,d),b=h.at(1,d),yaw=Math.atan2((b[0]-a[0])*dir,(b[2]-a[2])*dir);her.look(null)
   yield ()=>{u+=dir*speed*dt;const [x,,z]=h.at(u,d);her.place(x,z,yaw);run?.move?.([x,.3,z]);if(!her.group.visible)her.show(1);h.flicker=.25;her.update(dt,speed);return (to-u)*dir<=0}
   her.hide();yield .7;sound.at('cocuk-gulus',h.at(to-dir*2,d),{volume:.7,near:3})
  }finally{her.hide();h.flicker=0}
 }

 // ── Son yürüyüş ─────────────────────────────────────────────────────────────────
 // Anahtar alınınca arkadaki odalar bir bir söner. Antrede cam kapı kapanır; anahtar
 // dönünce buzlu camın ardında altı kişi toplanır ve sorarlar. Dış kapı, seçim yapılınca
 // onlar bakarken açılır (ending.js).
 function*finale(){
  const off=new Set();let last=P.room
  yield ()=>{
   if(P.room!==last){
    if(last!=='A'&&last!=='U'&&!off.has(last)){off.add(last);power.fade(last,0,.8);const [x,z]=mid(last);sound.at('role',[x,2.4,z],{volume:.9,near:2.6})
     if(!torch.on&&off.size===1)say('F · Fener',2600)}
    last=P.room
   }
   return P.room==='A'
  }
  for(const z of Object.keys(ROOMS))if(z!=='A'&&z!=='B1'&&!off.has(z))power.fade(z,0,1.2)
  // Bahçıvan antredeyken kapı kapanmaz: önce dışarıda kalması gerekir.
  yield until(()=>P.z>-1.6&&!g.gardener?.inHall);sound.duck(4)
  if(glassDoor.open){glassDoor.rate=2.4;glassDoor.toggle();yield 1.2;glassDoor.rate=1}
  sound.at('otomat',[0,1.3,-4.9],{volume:.4,rate:.8})
  yield ()=>state.turned
  doors['A-D'].slam()
  if(glassDoor.open){glassDoor.rate=2.4;glassDoor.toggle();yield 1;glassDoor.rate=1}
  sound.at('cokus',[0,3.4,0],{volume:.7,near:3});power.fade('A',.3,2);power.fade('B1',1,1)
  const line=[[-.86,1.84],[-.52,1.63],[-.2,1.79],[.17,1.6],[.5,1.43],[.8,1.3]]
  line.forEach(([x,h],i)=>glass.fig[i].set(x,h,.4,0))
  for(let i=0;i<6;i++){
   const f=glass.fig[[2,3,0,5,1,4][i]];sound.at('adim-su2',[f.x,.1,-5.4],{volume:.35,muffle:1500})
   yield* anim(.75,e=>{f.w=.95*e;f.z=lerp(.4,.035,e)})
  }
  let ask=null,sus=null,kaydi=false
  const el=glass.palm[2]
  try{
   yield until(()=>!bakis.engelli,3)
   bakis.don([0,1.32,-4.88],{sure:1,tut:12,boy:2.5})
   sound.at('fisilti-aile',[0,1.5,-5],{volume:.9,near:2})
   yield .85
   for(const [i,x,y,m] of [[0,-.33,1.42,1],[1,.3,1.36,-1],[2,.68,1.22,1]]){
    glass.palm[i].set(x,y,m,.95);sound.at('cam-el',[x,y,-4.85],{volume:.9,near:2});yield .55
   }
   yield .65;soru=true
   // Tek söz sırası, arayı da kıza ayırır. Ahize yolu uzaklık ve bayılma süzgecinden geçmez.
   ask=sound.voice([
    {kayit:'olay-neden',satir:'Bizim ölmemizin asıl sebebi ne?',sure:3.25,ara:2.9,
     bitti(){sus=clock;sound.evSesi(0)},sonra(){el.y=.81;sus=null;sound.evSesi(.25)}},
    {kayit:'olay-kim',satir:'Bizi ona kim verdi?',sure:2.7}
   ],{rol:'soru',line:true,volume:1.1,ad:'Kız',basla(ok){if(ok)sound.evSesi(.25)}})
   yield until(()=>{
    if(sus!==null&&clock-sus>=1.6){
     if(!kaydi){kaydi=true;sound.evSesi(.25);sound.at('cam-kayma',[el.x,1,-4.85],{near:4,volume:.8})}
     el.y=lerp(1.22,.81,ease((clock-sus-1.6)/1.3))
    }
    return !ask||ask.done
   },25)
   if(!ask?.done)ask?.stop()
   soru=false;sound.evSesi(1)
   yield until(()=>!bakis.engelli,3)
   bakis.don([.12,.12,-4.3],{sure:.84,tut:4.6,indir:true,boy:1.1})
   yield comfort?1.08:.84
   for(let i=0;i<4;i++){
    g.secim.slide(i)
    if(i===3)bakis.birak()
    yield [1.15,.97,1.05,1][i]
   }
  }finally{
   if(!ask?.done)ask?.stop()
   soru=false;sound.evSesi(1);bakis.birak()
  }
  yield ()=>state.exit
 }

 // Bavulun üstündeki atın ekseni ve kare etkileşim alanı yerinde kalır.
 let oda=P.room,cikis=null,donus=0,yakalandi=0
 const cerceve=new T.Frustum(),vp=new T.Matrix4(),oyuncak=new T.Sphere(new T.Vector3(),.24),yukari=new T.Vector3(0,1,0)
 function hatirla(){
  const {horse,shade,out}=g.toy
  if(P.room!==oda){
   if(oda==='B4')cikis=clock
   if(P.room==='B4'&&cikis!==null&&clock-cikis>=25&&donus<4&&!out){
    const kapi=DOORS.find(d=>d.id===oda+'-B4'||d.id==='B4-'+oda),p=horse.position
    cerceve.setFromProjectionMatrix(vp.multiplyMatrices(g.cam.projectionMatrix,g.cam.matrixWorldInverse))
    oyuncak.center.copy(p)
    if(kapi&&!cerceve.intersectsSphere(oyuncak)){
     const [x,z]=kapi.axis==='x'?[kapi.at,kapi.c]:[kapi.c,kapi.at],yaw=Math.atan2(p.z-z,x-p.x)
     if(Math.abs(shade.rotation.z-yaw)>.2){
      horse.rotateOnWorldAxis(yukari,yaw-shade.rotation.z);shade.rotation.z=yaw
      horse.updateMatrixWorld(true);dirty();donus++
     }
    }
   }
   oda=P.room
  }
  // Üst katta gözler henüz kapalıyken portreyi yeniden kur.
  if(g.captive.count>yakalandi&&g.captive.up&&!g.guest){
   yakalandi=g.captive.count
   if(!parts.portrait.gone)parts.portrait.jump(yakalandi%2)
  }
 }
 let sessiz=0,yatak=null
 function gerilim(sus){
  const b=g.gardener
  if(sus||!b.home||b.near<5.5||soz.bahce||sound.bahceDuyuluyor()){
   sessiz=0;yatak?.stop?.();yatak=null
  }else if((sessiz+=dt)>=12&&yatak===null){
   yatak=sound.at('sessizlik',null,{volume:.06})
  }
 }

 // ── Yönetim ─────────────────────────────────────────────────────────────────────
 // Üretecin beklediği şey: sayı süre, işlev koşul.
 function runner(name,make){
  const r={name,gen:null,need:null,left:0,t:0}
  r.gen=make()
  r.step=()=>{
   r.t+=dt
   for(let guard=0;guard<40;guard++){
    if(r.need){if(!r.need())return true;r.need=null}
    else if(r.left>0){r.left-=dt;if(r.left>0)return true}
    const {value,done}=r.gen.next()
    if(done)return false
    if(typeof value==='function')r.need=value
    else{r.left=value;if(value<=0)return true}
   }
   return true
  }
  r.stop=()=>{r.gen.return()}
  return r
 }
 function begin(name){
  const e=EVENTS[name];if(!e)return false
  now=runner(name,()=>e.run());now.big=e.big;now.oda=e.room??P.room;done.add(name);log.push([name,+clock.toFixed(1),e.big]);sound.duck(e.big?2.4:.6,.25)
  // Büyük darbeden önce evin havası çekilir.
  if(e.big)sound.at('sessizlik',null,{volume:.22});return true
 }
 function end(){
  if(ODAK.has(now.name)){
   bakis.birak()
   if(!now.gordu)missed(now.name)
  }
  const big=now.big;now=null;ended=clock;heavy=big;wait=(big?GAP.buyuk:GAP.kucuk)*(.85+Math.random()*.35)}
 return {
  names:Object.keys(EVENTS),done,visits,log,gorus,
  get active(){return now?.name??null},get big(){return !!now?.big},get ending(){return !!parallel},get soru(){return soru},get time(){return clock},
  set enabled(v){enabled=v},get enabled(){return enabled},
  // Geliştirme ve sınama: olayı adıyla hemen başlat.
  fire(name){if(now){now.stop();end()}return begin(name)},
  finale(){if(!parallel)parallel=runner('son',finale)},
  stop(){
   if(now){now.stop();end()}
   parallel?.stop();parallel=null;glassDoor.rate=1;bakis.birak(true);gerilim(true)
  },
  // Yakalanışta süren olay kesilir; final kendi yerinde bekler.
  kes(){if(now){now.stop();end()}},
  // busy: oyuncu okuyor, tutuyor ya da konuşuyor; quiet: hikâye durdu (yankı, bitiş).
  update(d,{busy=false,quiet=false,soft=false}={}){
   if(!d)return
   dt=d;clock+=d;comfort=soft
   for(const id in layout.halls)if(layout.halls[id]?.at)layout.halls[id].power=power.at(id)*(layout.halls[id].dim??1)
   // Evin alçak uğultusu: karanlıkta ve büyük olaylarda biraz öne çıkar.
   const m=quiet||soru?0:!power.on?.34:now?.big||parallel?.3:.13;if(m!==mood){mood=m;hum.volume(m,soru?.1:2.5)}
   gerilim(quiet||!!parallel||!enabled)
   if(quiet){if(now){now.stop();end()}return}
   if(enabled&&!parallel)hatirla()
   if(P.entered){visits[P.room]=(visits[P.room]??0)+1;P.entered=false}
   if(enabled&&!parallel&&!state.exit&&state.key&&state.pins===2&&state.root)parallel=runner('son',finale)
   if(parallel&&!parallel.step())parallel=null
   if(g.gardener?.caught||g.captive?.up||g.wound?.down){if(now){now.stop();end()}return}
   if(now){
    // Yakınlaşan ya da günlüğü açan oyuncu sahneyi bozmaz, yalnız kamerayı geri alır.
    if(ODAK.has(now.name)&&(P.room!==now.oda||bakis.tehlike||parallel&&state.turned)){now.stop();end()}
    else if(!now.step())end()
    return
   }
   if(!enabled)return
   wait-=dt
   // Kaset oynarken başka olay başlamaz; kendi son sahnesininki başlar.
   if(!parallel&&power.on&&hazir('kaset-son')&&!done.has('kaset-son')&&screened()!==null&&EVENTS['kaset-son'].when()){begin('kaset-son');return}
   if(busy||parallel)return
   for(const [name,e] of Object.entries(EVENTS)){
    if(ODAK.has(name)&&!hazir(name))continue
    if(e.manual||done.has(name)||!!e.dark===power.on||e.room&&e.room!==P.room)continue
    // Oyuncunun kendi hareketine bağlı olaylar kısa, ötekiler tam arayı bekler.
    if(!e.must&&(e.urgent?clock-ended<(heavy?14:8):wait>0))continue
    if(e.when()){begin(name);return}
   }
  }}
}
