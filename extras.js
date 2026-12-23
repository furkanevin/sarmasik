import * as T from 'three'
import {telephone} from './calls.js'
import {ROOMS} from './layout.js'
import {tape} from './tape.js'

export function houseExtras({scene,act,proxy,layout,notes,say,sfx,sound,power,cctv,echo,enter}){
 const albums=[]
 const calls=telephone({sfx}),devices=layout.salon.devices
 let signal=false,tuned=false,ring=0,first=true,calling=0
 // Aynı on yıldaki odalar yerel hedefleri ve modeli birlikte döndürür.
 function register(id,u,y,v,w,h,d,label,use,hold,enabled){
  const r=ROOMS[id],a=r.rot||0,c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a))
  const x=(r.x[0]+r.x[1])/2+u*c+v*s,z=(r.z[0]+r.z[1])/2+v*c-u*s
  const dx=(s?d:w)*.5,dz=(s?w:d)*.5
  const target=proxy(scene,[x-dx,x+dx,y-h/2,y+h/2,z-dz,z+dz])
  act.add({targets:[target],label:typeof label==='string'?()=>label:label,use,hold,enabled})
 }
 const tell=(text,name='page')=>{sfx(name);say(text,3900)}
 // Fişe bağlı alet, odada elektrik yoksa düğmesine boşuna basılır.
 const wired=(id,use,text='Düğme boşa tıkladı. Elektrik yok.')=>()=>{if(power.at(id)<.5){sfx('button');say(text,2200);return}use()}
 function answer(id){
  first=false
  calls.answer(echo.escaped?'donus':id)
 }
 const phoneLabel=()=>calls.active?'Görüşmeyi bitir':'Telefona cevap ver'
 register('B1',2.888,.81,-2.612,.239,.083,.181,phoneLabel,()=>answer('ev'))
 register('B1',3.18,1.14,-1.99,.36,.51,1.42,()=>signal?'Canlı yayına dön':'Önceki kaydı oynat',wired('B1',()=>{
  signal=!signal
  const {screen,overlay,archive,night}=devices.B1
  screen.emissiveMap=screen.map=signal?night:archive
  overlay.visible=!signal
  tell(signal?'03.07 · Kamera sera yerine pencerenin dışını kaydetmiş.':'03.08 · Sera görüntüsü geri geldi.','button')
 },'Ekran karanlık. Elektrik yok.'),undefined,()=>!cctv.live)
 register('B1',-1.24,.958,.49,.87,.26,.546,'Makarayı dinle',wired('B1',()=>{
  tell('Bantta beş nota var. Sonra radyonun düğmesi çevriliyor.','tape')
 }))
 register('B1',-2.85,1.37,-1.84,.215,.32,.59,'Sera fişini oku',()=>{
  tell('Sera · 1957. Demir bankın taşınmasına izin verilmedi. Kökler kolu sarmış.')
 })
 register('B4',.332,1.151,-3.114,.84,.497,.329,()=>tuned?'Radyoyu kapat':'Frekansı ayarla',wired('B4',()=>{
  tuned=!tuned
  if(tuned)tell('Makaradaki aynı beş nota. Sonunda biri “B yüzü” diye fısıldıyor.','tape')
  else sfx('button')
 }))
 // Tek kaset iki ikiz odada da aynı görüntüyü verir; hangisinde durulduğunu konum söyler.
 const kaset=tape({scene,layout,sfx,calls}),glow=devices.B2.glow,base=glow.clone()
 const tvAt=[0,1.05,0]
 function watch(dt,x,z,comfort){
  let inside=false,u=0,v=0
  for(const id of ['B2','B6']){
   const r=ROOMS[id],a=x-(r.x[0]+r.x[1])/2,b=z-(r.z[0]+r.z[1])/2,c=Math.round(Math.cos(r.rot))
   if(Math.abs(a)<4.6&&Math.abs(b)<4.2){inside=true;u=a*c;v=b*c;tvAt[0]=(r.x[0]+r.x[1])/2-3.1*c;tvAt[2]=(r.z[0]+r.z[1])/2+.24*c}
  }
  kaset.update(dt,inside,u,v,comfort,tvAt)
  glow.copy(base).multiplyScalar(kaset.glow)
 }
 for(const id of ['B2','B6']){
  const {archive}=devices[id]
  register(id,-2.945,.31,.24,.258,.207,.69,kaset.label,wired(id,kaset.toggle))
  register(id,-2.92,1.067,.24,.269,.64,.93,kaset.label,wired(id,kaset.toggle))
  register(id,-.437,.492,1.509,.193,.104,.305,kaset.remote,wired(id,kaset.skip))
  const r=ROOMS[id],pivot=new T.Group(),book=new T.Group()
  book.rotation.y=r.rot-.276
  const center=new T.Vector3(.473,.495,1.474).applyAxisAngle(new T.Vector3(0,1,0),r.rot)
  book.position.copy(center).add(new T.Vector3(r.x[0]+3.6,0,r.z[0]+3.6))
  pivot.position.x=-.178
  const cover=new T.Mesh(new T.BoxGeometry(.355,.008,.249),layout.service.trim)
  cover.position.x=.178;pivot.add(cover)
  const map=layout.service.texture(512,352,c=>{
   c.fillStyle='#49271a';c.fillRect(0,0,512,352)
   c.strokeStyle=c.fillStyle='#c29959';c.lineWidth=3
   for(const p of [15,23])c.strokeRect(p,p,512-2*p,352-2*p)
   c.textAlign='center';c.font='italic 52px Georgia';c.fillText('Hatıralar',256,168)
   c.font='26px Georgia';c.fillText('Ağustos   1957',256,219)
  })
  const title=new T.Mesh(new T.PlaneGeometry(.345,.24),new T.MeshBasicMaterial({map,color:0xb7a98c}))
  title.position.set(.178,.0046,0);title.rotation.x=-Math.PI/2;pivot.add(title)
  const photo=new T.Mesh(new T.PlaneGeometry(.267,.175),new T.MeshBasicMaterial({map:archive,color:0xb9a88d}))
  photo.position.set(.18,-.0045,0);photo.rotation.x=Math.PI/2;pivot.add(photo)
  book.add(pivot);scene.add(book)
  const album={pivot,open:false,t:0};albums.push(album)
  register(id,.476,.50,1.471,.416,.111,.33,()=>album.open?'Albümü kapat':'Albümü aç',()=>{
   album.open=!album.open
   if(!album.open){sfx('page');return}
   tell(id==='B2'?
   'Aynı aile, aynı masa. Her baskıda başka biri kesilmiş.':'Boş fotoğraf köşeleri. Altında bir tarih var. Ağustos 1957.')
  })
 }
 for(const id of ['B3','B5']){
  register(id,-1.29,.588,.09,.514,.27,.49,()=>calls.active?'Ahizeyi bırak':'Ahizeyi kaldır',()=>answer('salon'))
  register(id,1.108,.351,-.95,.628,.541,.612,'Plakları karıştır',()=>tell('B yüzü · Dönüş. Kapağın içine iki uzun çizgi kazınmış, yan yana gidiyorlar.','rustle'))
  register(id,3.087,.931,-.035,.533,.265,.729,'Plağın B yüzünü çal',wired(id,()=>{
   calls.stop();sfx('tape');enter()
  },'Tabla dönmüyor. Elektrik yok.'),()=>.72)
 }
 register('D',-.6,.945,-.41,1.036,.275,.802,'Pansuman kaydını oku',()=>tell('Tarih silinmiş. Hastanın avucundan bir gramofon iğnesi çıkarılmış.'))
 register('D',-1.43,.888,-3.16,.613,.16,.354,'Şırıngayı kontrol et',()=>tell('Koruyucu kapak yerinde. Yaralanırsam geri gelmeliyim.','pick'))
 register('C',-1.38,1.616,3.55,1.51,1.05,.16,'Bakım afişini incele',()=>{tell('Pompayı boşaltmadan önce atölyedeki beslemeyi kes.');notes.know('su')})
 register('F',-1.6,1.02,-1.14,1.215,1.62,1.19,'Pompayı dinle',()=>tell('Borudaki ses duvarın arkasından, seradan geliyor.','drain'))
 return {calls,kaset,wired,get tuned(){return tuned},get signal(){return signal},update(dt,x,z,comfort){
  calls.update(dt);watch(dt,x,z,comfort)
  for(const a of albums){
   a.t=T.MathUtils.clamp(a.t+(a.open?dt:-dt)*1.63,0,1)
   a.pivot.rotation.z=2.96*a.t*a.t*(3-2*a.t)
  }
  const phone=devices.B1.phone
  phone.color.setScalar(calls.active?.21:1)
  // Telefon hattı kendi akımını taşır: karanlıkta da çalar, evin öbür ucundan duyulur.
  const away=Math.hypot(x-2.888,z+11.472)
  if(first&&dt&&!calls.active&&(away<4.1||!power.on&&(calling+=dt)>16&&!echo.active)){
   ring-=dt
   if(ring<=0){if(away<4.1)sfx('phone');else sound.at('phone',[2.888,.8,-11.472],{volume:1.4,near:2.2,roll:.8,muffle:away<9?1500:700});ring=8}
  }
 }}
}
