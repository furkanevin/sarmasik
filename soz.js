import {take,recede} from './sound.js'

// Söz sırası. Evdeki bütün insan sesleri buradan geçer ve aynı anda yalnız biri duyulur.
// Duyulan sözün yazısı #call'da, konuşanın adıyladır; oyuncunun düşüncesi #hint'tedir (main.js, say).
//
//  rol       kimin sözü                      kimi keser                        kesilirse         sırası gelmezse
//  son       son sahnenin anlatısı           herkesi                           düşer             8 sn sonra düşer
//  soru      kızın iki sorusu                tehlikeye cümle sonu için pay verir                 bekler
//  tehlike   Bahçıvan gördü, vuruldu, bağlı  son ve soru dışında herkesi       düşer             yarım sn
//  telefon   ahizedeki görüşme               mektup, mesaj, radyo, kaset       hat kapanır       6 sn
//  mektup    elde okunan mektup              mesaj, radyo, kaset               düşer             5 sn
//  mesaj     açılıştaki sesli mesaj          radyo, kaset                      düşer             4 sn
//  ani       oyuncunun ağzından çıkan        radyo, kaset                      düşer             2,5 sn
//  olay      kulaktaki fısıltı, sayan kız    radyo, kaset                      düşer             1,5 sn
//  bahce     Bahçıvan'ın gündelik sözleri    radyo, kaset                      düşer             1,5 sn
//  radyo     1957 haberi                     kimseyi                           arkada sürer      bekler
//  kaset     televizyondaki anlatıcı         kimseyi                           arkada sürer      bekler (bant durur)
//
// Kesilen cümle bir daha söylenmez, kaldığı yerden de sürmez. Radyo ve kaset başkası konuşurken susmaz, duyulmaz olur:
// yayın kendi saatinde yürür, ortalık boşalınca SIRADAKİ cümlesinin başında yeniden duyulur.
// Kesilen ses kısılır, yenisi o sustuktan sonra başlar. Geç kalmış söz söylenmez. Bahçıvan'ın mırıltısı
// ve ruhların sesi söz değildir: sıraya girmez, biri konuşurken geri çekilir. Bahçıvan konuşunca mırıltısı susar.
const ROL={
 son:{keser:'son soru tehlike telefon mektup mesaj ani olay bahce radyo kaset',sabir:8},
 soru:{keser:'telefon mektup mesaj ani olay bahce radyo kaset',sabir:Infinity},
 tehlike:{keser:'tehlike telefon mektup mesaj ani olay bahce radyo kaset',sabir:.5},
 telefon:{keser:'mektup mesaj radyo kaset',sabir:6},
 mektup:{keser:'mesaj radyo kaset',sabir:5},
 mesaj:{keser:'radyo kaset',sabir:4},
 ani:{keser:'radyo kaset',sabir:2.5},
 olay:{keser:'radyo kaset',sabir:1.5},
 bahce:{keser:'radyo kaset',sabir:1.5},
 radyo:{keser:'',sabir:Infinity,arka:true},
 kaset:{keser:'',sabir:Infinity,arka:true}
}
const SIRA=Object.keys(ROL)
for(const r of Object.values(ROL))r.keser=new Set(r.keser.split(' '))
// Rolü söylenmeyen kayıt adından tanınır.
const KIM=[[/^bahce-(gordu|sakli|vurdu|sardim|vuruldu|kok|cam)/,'tehlike'],[/^bahce-/,'bahce'],[/^kaset-/,'kaset'],[/^olay-radyo/,'radyo'],[/^olay-mektup/,'mektup'],
 [/^olay-mesaj$/,'mesaj'],[/^olay-oyuncak/,'ani'],[/^olay-(neden|kim)/,'soru'],[/^olay-(son|mesaj-son|sekiz|amca|teyze)/,'son'],[/^olay-/,'olay'],[/./,'telefon']]
const MIRILTI=/^bahce-mirilti(?:-[2-7])?$/
// SONME: kısılan kaydın durmasına kalan pay. SOLUK: bölünen söze dönmeden önceki sessizlik.
const SONME=.16,SOLUK=.6
// Kayıt bu kadar geride kalırsa yüklenmemiş ya da takılmıştır: yazı oyunun saatiyle yürür.
const TAKILDI=1.5
const okuma=yazi=>1.1+yazi.length*.061

// Bir söz bir ya da birkaç parçadır: {kayit, satir:[[kaydın saniyesi, yazı]], ad, bas, son, ara, sonra}.
// bas ve son kaydın kesiti, ara parçadan sonraki sessizlik (sn), bitti() aranın başı, sonra() bitişi.
export function sozler(){
 let simdi=null,bos=9,yazan=null,oku=0,box=null
 const sira=[],sonen=[],arkada=new Set(),mirilti=new Set()
 const caption=()=>box??=document.querySelector('#call')
 function sil(){if(!yazan)return;yazan=null;const c=caption();c.hidden=true;c.textContent=''}
 function yaz(z){
  const p=z.parca[z.i],yazi=p.satir[z.no][1],ad=p.ad??z.ad,c=caption();yazan=z;oku=p.sure??z.sure??okuma(yazi)
  c.textContent='';if(ad){const b=document.createElement('b'),ayrac=document.createElement('span');b.textContent=ad;ayrac.textContent='  ·  ';c.append(b,ayrac)}
  c.append(yazi);c.hidden=false
 }
 const kis=(v,birak)=>{if(v){v.fade();sonen.push({v,birak,t:SONME})}}
 // Sözü kanaldan alır. birak: kaydı da bitir.
 function indir(z,birak){
  if(simdi===z){simdi=null;bos=Math.min(0,-SONME);recede(false)}
  const i=sira.indexOf(z);if(i>=0)sira.splice(i,1)
  arkada.delete(z)
  if(z.v){kis(z.v,birak);if(birak)z.v=null}
  if(yazan===z)sil()
 }
 function dusur(z){if(z.durum==='bitti'||z.durum==='dustu')return;const hic=!z.duyuldu;indir(z,true);z.durum='dustu';if(hic)z.basla?.(false)}
 function kes(z){
  if(!ROL[z.rol].arka||!z.v){dusur(z);return}
  // Arkaya geçer: kaydı sürer, sesi ve yazısı çekilir.
  z.v.fade();sonen.push({v:z.v,t:SONME,sus:true});if(yazan===z)sil();simdi=null;bos=-SONME;recede(false);z.durum='arkada';arkada.add(z)
 }
 function bitir(z){z.v?.drop();z.v=null;z.durum='bitti';if(simdi===z){simdi=null;bos=-.05;recede(false)}}
 function parca(z){
  const p=z.parca[z.i],bas=p.bas??0
  // Bölünen söz son satırının başından sürer.
  z.no=Math.max(-1,z.no-1);const sn=z.no<0&&!z.kesik?bas:Math.max(bas,(p.satir[z.no+1]?.[0]??bas)-.05)
  z.v??=take(p.kayit,{...z.ses,volume:p.volume??z.ses.volume,pos:nerede(z)});z.v?.play(sn);z.yol=sn;z.takildi=!z.v;z.tekrar=false;z.durdu=0;z.sonSn=sn
 }
 const nerede=z=>typeof z.pos==='function'?z.pos():z.pos
 function basla(z){
  sira.splice(sira.indexOf(z),1);simdi=z;z.durum='calar';bos=0;if(yazan!==z)sil();recede(true)
  if(z.rol==='tehlike'||z.rol==='bahce')for(const m of [...mirilti])m.stop()
  const ilk=!z.duyuldu;z.duyuldu=true;if(z.ara<=0)parca(z);z.kesik=false;if(ilk)z.basla?.(true);ilerle(z,0)
 }
 function ilerle(z,d){
  if(z.ara>0){if((z.ara-=d)>0)return;const f=z.sonra;z.sonra=null;f?.();if(z!==simdi)return;if(!z.parca[z.i]){bitir(z);return}parca(z)}
  const p=z.parca[z.i],el=z.v?.el;z.yol+=d
  let t=z.takildi?z.yol:el.currentTime
  // play() çağrısı sesin başladığı anlamına gelmez. Sekmeden dönüşte de saati yokla.
  if(z.rol==='soru'&&!z.takildi&&!el.ended){
   z.durdu=t>z.sonSn?0:z.durdu+d;z.sonSn=t
   if(!z.tekrar&&(el.error||z.durdu>(el.paused?.18:.85))&&(t===0||el.paused)){
    z.tekrar=true;z.durdu=0;z.yol=t
    if(el.error){z.v.drop();z.v=take(p.kayit,{...z.ses,volume:p.volume??z.ses.volume,pos:nerede(z)})}
    z.v?.play(t);z.takildi=!z.v
    return
   }
  }
  if(!z.takildi&&(el.error||(z.rol==='soru'?z.durdu>TAKILDI:z.yol-t>TAKILDI))){z.takildi=true;t=z.yol}
  if(z.v&&z.pos)z.v.move(nerede(z))
  while(p.satir[z.no+1]&&t>=p.satir[z.no+1][0]){z.no++;yaz(z)}
  const uzun=Number.isFinite(el?.duration)&&el.duration>0?el.duration:Math.max(p.sure??z.sure??0,...p.satir.map(([sn,yazi])=>sn+okuma(yazi)))
  if(!(t>=(p.son??Infinity)||(z.takildi?t>=uzun:el.ended)||z.rol==='soru'&&z.yol>=8))return
  // Parça bitti. Ortasından kesilen kayıt kısılarak susar.
  if(p.son!==undefined)kis(z.v,true);else z.v?.drop()
  z.v=null
  z.i++;z.no=-1;z.ara=Math.max(p.ara??0,p.son!==undefined?SONME:0)
  if(p.bitti){if(yazan===z)sil();p.bitti()}
  if(z.ara>0)z.sonra=p.sonra;else p.sonra?.()
  if(z.ara<=0){if(z.parca[z.i])parca(z);else bitir(z)}
 }
 // Arkadaki yayın yürür. Ortalık boşsa, yeni cümlesi başlarken öne döner; cümle ortasında dönmez.
 function arka(d){
  for(const z of [...arkada]){
   const p=z.parca[z.i],el=z.v.el;z.yol+=d
   if(!z.takildi&&(el.error||z.yol-el.currentTime>TAKILDI))z.takildi=true
   const t=z.takildi?z.yol:el.currentTime,uzun=el.duration>0?el.duration:Math.max(...p.satir.map(([sn,yazi])=>sn+okuma(yazi)))
   if(z.takildi?t>=uzun:el.ended){z.v.drop();z.v=null;arkada.delete(z);z.durum='bitti';continue}
   if(z.pos)z.v.move(nerede(z))
   while(p.satir[z.no+1]&&t>=p.satir[z.no+1][0]){
    if(!simdi&&!sonen.length&&!sira.length&&bos>=SOLUK){arkada.delete(z);simdi=z;z.durum='calar';bos=0;recede(true);el.muted=false;z.v.volume(p.volume??z.ses.volume);break}
    z.no++
   }
  }
 }
 // Kanal boşsa sıradakilerden tabloda en üstte olan başlar.
 function siradaki(){
  if(simdi||sonen.length)return
  const z=sira.filter(z=>bos>=(z.kesik?SOLUK:0)).sort((a,b)=>SIRA.indexOf(a.rol)-SIRA.indexOf(b.rol))[0]
  if(z)basla(z)
 }
 function iste(z){
  // Aynı ağızdan iki söz sırada beklemez: yenisi eskisinin yerini alır.
  for(const o of [...sira])if(o.rol===z.rol||z.rol==='tehlike'&&o.rol==='bahce')dusur(o)
  z.durum='bekler';sira.push(z)
  if(simdi&&ROL[z.rol].keser.has(simdi.rol))kes(simdi)
  siradaki()
 }
 function mirilda(name,o){
  if(simdi&&['tehlike','bahce'].includes(simdi.rol))return null
  const v=take(name,o);if(!v)return null
  v.play()
  const m={name,get progress(){return v.el.currentTime/v.el.duration},get done(){return v.el.ended||!!v.el.error||!mirilti.has(m)},move:v.move,volume:v.volume,birak:()=>v.drop(),stop(){if(mirilti.delete(m))kis(v,true)}}
  mirilti.add(m);return m
 }
 return {
  // kayit: kayıt adı ya da parça listesi. satir: yazı ya da [[saniye, yazı]]. pos: yer ya da yeri veren işlev.
  // gecik: sözden önceki sessizlik. sure: yazının en az kalacağı süre. basla(duyuldu): söz başlarken bir kez; sırası hiç gelmediyse false ile.
  voice(kayit,{rol,ad,satir=[],pos,gecik=0,sure,basla,...ses}={}){
   if(typeof kayit==='string'&&MIRILTI.test(kayit))return mirilda(kayit,{pos,...ses})
   const list=(Array.isArray(kayit)?kayit:[{kayit,satir}]).map(p=>({...p,satir:typeof p.satir==='string'?[[0,p.satir]]:p.satir??[]}))
   const name=list[0].kayit;rol??=KIM.find(([re])=>re.test(name))[1]
   const z={rol,ad,parca:list,pos,ses,sure,basla,i:0,no:-1,ara:gecik,yol:0,v:null,sabir:ROL[rol].sabir,durum:'yeni',duyuldu:false,kesik:false,takildi:false}
   iste(z)
   return {name,rol,
    // done: söylendi ya da düştü. dropped: sonuna gelemeden düştü. waiting: sırasını bekliyor.
    get done(){return z.durum==='bitti'||z.durum==='dustu'},get dropped(){return z.durum==='dustu'},get waiting(){return z.durum==='bekler'},
    volume(v){z.ses.volume=v;if(z.durum!=='arkada')z.v?.volume(v)},move(to){z.pos=to;z.v?.move(to)},
    // Sahibi ara verir (odadan çıkıldı): sırasını bırakır, dönünce yeniden ister.
    pause(){if(z.durum==='arkada'){dusur(z);return}if(!['calar','bekler'].includes(z.durum))return;z.kesik||=z.durum==='calar';indir(z,false);z.durum='durdu'},
    play(){if(z.durum==='durdu')iste(z)},
    stop(){if(yazan===z)sil();dusur(z)}}
  },
  // Biri konuşuyor ya da konuşmak için bekliyor
  get bahce(){return mirilti.size>0||simdi?.rol==='bahce'||simdi?.rol==='tehlike'},
  get active(){return !!simdi||sira.length>0},get speaking(){return simdi?.ara>0?null:simdi?.parca[simdi.i]?.kayit??null},get role(){return simdi?.rol??null},
  // Bu roldeki söz şimdi istense hemen duyulur mu?
  free:rol=>!simdi&&!sira.some(z=>SIRA.indexOf(z.rol)<=SIRA.indexOf(rol))||!!simdi&&ROL[rol].keser.has(simdi.rol),
  // Kayıt bitti: herkes susar.
  hush(){for(const z of [simdi,...sira,...arkada])if(z)dusur(z);for(const m of [...mirilti])m.stop();sil()},
  update(d){
   if(!d)return
   for(let i=sonen.length-1;i>=0;i--){const s=sonen[i];if((s.t-=d)<=0){sonen.splice(i,1);s.sus?s.v.el.muted=true:s.birak?s.v.drop():s.v.pause()}}
   for(const m of mirilti)if(m.done){mirilti.delete(m);m.birak()}
   if(simdi)ilerle(simdi,d);else bos+=d
   if(arkada.size)arka(d)
   siradaki()
   for(const z of [...sira]){
    if(z.rol==='soru'&&simdi?.rol==='tehlike'&&(z.bekle=(z.bekle??0)+d)>3.5)kes(simdi)
    if((z.sabir-=d)<=0)dusur(z)
   }
   if(yazan&&(oku-=d)<=0&&yazan.durum==='bitti')sil()
  }}
}
export const soz=sozler()
export const voice=(...a)=>soz.voice(...a)
