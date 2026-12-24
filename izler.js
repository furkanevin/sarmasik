import * as T from 'three'
import {ROOMS} from './layout.js'
import {proxy} from './interact.js'
import {write,lines} from './el-yazisi.js'
import {aged,dice,metering,readable,sheet,stamp,texture} from './kagit.js'
import {bellowsCamera} from './makine.js'
import {scrawl} from './toy-horse.js'

// Evdeki kâğıtlar. Elde incelenir ve günlüğe düşerler; üst katta ipe dizili dört not duvarda okunur. Kimse onlardan sonuç çıkarmaz: oyuncunun
// sesi yalnız gördüğünü söyler. İki soruyu birlikte cevaplarlar: bizi kim gönderdi, işi kim verdi.
// Kimin eliyle yazıldıkları el-yazisi.js'tedir; aynı el dört ayrı yerde çıkar.
const PI=Math.PI,lift=new T.Quaternion(),X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0)
// Odanın ortasına göre konum; ikiz odalar yerel planla birlikte döner.
export function world(id,u,y,v){
 const r=ROOMS[id],a=r.rot||0,c=Math.cos(a),s=Math.sin(a)
 return [(r.x[0]+r.x[1])/2+u*c+v*s,y,(r.z[0]+r.z[1])/2+v*c-u*s]
}
// Yatık kâğıt: yazının üstü, yaw yönüne bakan okurun ilerisine gelir. Duvardaki kâğıt yaw'a bakar.
const flat=(yaw,tilt=0)=>new T.Quaternion().setFromAxisAngle(Y,yaw).multiply(lift.clone().setFromAxisAngle(X,-PI/2+tilt))
const wall=(yaw,tilt=0)=>new T.Quaternion().setFromAxisAngle(Y,yaw).multiply(lift.clone().setFromAxisAngle(X,tilt))
const image=name=>new Promise(done=>new T.ImageLoader().load(window.embedded?.[name]||'/'+name,done))

// ── Yanlış seçimler (secim.js) ────────────────────────────────────────────────────
// Bir oyunda yanlış birini seçen, sonraki oyunda B6'daki notun altında kendi satırını bulur.
const KEY='sarmasik-yanlis',AY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık']
export const today=(d=new Date())=>`${d.getDate()} ${AY[d.getMonth()]} ${String(d.getFullYear()%100).padStart(2,'0')}`
// Gerçek sonu gören, menüdeki kasetin üstünde artık o ayı bulur (menu-tape.js). Oyun bunu söylemez.
const TAPE='sarmasik-son'
export const label=()=>{try{const t=localStorage.getItem(TAPE);return /^\p{Lu}+ \d\d$/u.test(t??'')?t:'KASIM 94'}catch{return 'KASIM 94'}}
export function relabel(d=new Date()){try{localStorage.setItem(TAPE,AY[d.getMonth()].toLocaleUpperCase('tr')+' '+String(d.getFullYear()%100).padStart(2,'0'))}catch{}}
export function mistakes(){
 try{const l=JSON.parse(localStorage.getItem(KEY)??'[]');return Array.isArray(l)?l.filter(m=>typeof m?.text==='string'&&typeof m?.day==='string'):[]}catch{return []}
}
export function remember(text){try{localStorage.setItem(KEY,JSON.stringify([...mistakes(),{text,day:today()}].slice(-3)))}catch{}}

// ── Çizimler ──────────────────────────────────────────────────────────────────────
// Ablanın yedi zarfı aynı yere gider.
function envelope(c,w,h,seed,back){
 aged(c,w,h,{tone:back?'#cdbb92':'#d3c29a',seed,stains:10})
 const r=dice(seed*31);c.lineWidth=2.4;c.strokeStyle='#7d643a5c'
 if(back){
  // Kapağı yapışık: dört üçgenin birleştiği dikişler
  c.fillStyle='#bda97e40';c.beginPath();c.moveTo(0,0);c.lineTo(w/2,h*.62);c.lineTo(w,0);c.fill()
  c.beginPath();c.moveTo(0,0);c.lineTo(w/2,h*.62);c.lineTo(w,0);c.moveTo(0,h);c.lineTo(w*.44,h*.52);c.moveTo(w,h);c.lineTo(w*.56,h*.52);c.stroke()
  return
 }
 // Pul: soluk bir köşk, tırtıklı kenar, üstünde halka damga
 c.save();c.translate(w-150,34);c.rotate(.02);c.fillStyle='#e7dcbb';c.fillRect(0,0,112,134);for(let i=0;i<=14;i++)for(const [a,b] of [[i*8,0],[i*8,134],[0,i*9.6],[112,i*9.6]]){c.fillStyle='#d3c29a';c.beginPath();c.arc(a,b,3,0,7);c.fill()}
 c.fillStyle='#5f7a68';c.fillRect(11,11,90,112);c.fillStyle='#d8ceab';c.beginPath();c.moveTo(24,96);c.lineTo(24,66);c.lineTo(56,44);c.lineTo(88,66);c.lineTo(88,96);c.fill();c.fillStyle='#5f7a68';for(const x of [34,52,70])c.fillRect(x,72,9,15)
 c.fillStyle='#e7dcbb';c.font='bold 15px Georgia';c.textAlign='center';c.fillText('15 KURUŞ',56,115);c.restore()
 stamp(c,w-196,112,-.2+.3*r(),'#33343a',q=>{q.globalAlpha=.62;q.lineWidth=3.4;q.beginPath();q.arc(0,0,58,0,7);q.stroke();q.beginPath();q.arc(0,0,38,0,7);q.stroke();q.font='bold 17px Georgia';q.fillText(['TEM','AĞU','HAZ'][seed%3]+' 57',0,0);for(let i=0;i<4;i++){q.beginPath();q.moveTo(56,-24+i*16);q.bezierCurveTo(90,-34+i*16,120,-12+i*16,158,-24+i*16);q.stroke()}},seed,180,[-60,-60,230,130])
 lines(c,'abla',['Kardeşime','Halamın evi','İstasyon Caddesi 14'],w*.09,h*.42,h*.142,h*.19,{seed,wide:w*.7})
}
// Demet: üst üste altı zarf, ortadan iki kez dolanmış ip. Ağızları hiç açılmamış.
function bundle(k){
 const W=.19,D=.125,T0=.0042,group=new T.Group();group.name='Zarf destesi'
 const front=texture(1000,658,(c,w,h)=>envelope(c,w,h,3)),back=texture(1000,658,(c,w,h)=>envelope(c,w,h,3,true)),rim=new T.MeshStandardMaterial({color:0xa8946a,roughness:.95})
 const face=map=>new T.MeshStandardMaterial({map,color:0xd9d0bd,roughness:.93}),r=dice(57),top=face(front),under=face(back)
 for(let i=0;i<6;i++){
  const o=new T.Mesh(new T.BoxGeometry(W-.004*r(),D-.003*r(),T0*.86),[rim,rim,rim,rim,i===5?top:rim,i===0?under:rim])
  o.position.set((r()-.5)*.006*(i<5?1:0),(r()-.5)*.005*(i<5?1:0),T0*(i+.5));o.rotation.z=(r()-.5)*.045*(i<5?1:0);o.castShadow=o.receiveShadow=true;group.add(o)
 }
 const H=T0*6,cord=new T.MeshStandardMaterial({color:0x8a744c,roughness:.95}),tube=(pts,q=.0013,n=60,closed=true)=>{const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),closed,'catmullrom',.12),n,q,7,closed),cord);o.castShadow=true;group.add(o)}
 // İp adresin üstünden değil, pulun ve adın arasından geçer.
 const x=.062,y=.047;tube([[x,D/2+.001,-.001],[x,D/2+.001,H+.001],[x,-D/2-.001,H+.001],[x,-D/2-.001,-.001]]);tube([[W/2+.001,y,-.001],[W/2+.001,y,H+.001],[-W/2-.001,y,H+.001],[-W/2-.001,y,-.001]])
 for(const s of [-1,1]){tube([[x,y,H+.002],[x+s*.014,y+.013,H+.004],[x+s*.026,y+.004,H+.003],[x+s*.012,y-.004,H+.003]],.0011,30);tube([[x,y,H+.002],[x+s*.012,y-.012,H+.0024],[x+s*.021,y-.026,H+.0016]],.0011,14,false)}
 const knot=new T.Mesh(new T.SphereGeometry(.0034,10,8),cord);knot.position.set(x,y,H+.002);group.add(knot)
 return {group,near:{value:0},w:W,h:D,back:true,pages:[front.image,back.image],materials:[top,under,rim,cord]}
}
// Vapur iskelesinde altı kişi. Kişilerin kesiti kasetin kareliğinden, yüzleri aile portresinden gelir.
const PEOPLE=[[13,157,28,68,.8974],[203,142,154,93,.8504],[389,136,268,66,.9038],[560,159,384,106,.8141],[756,135,504,120,.7821],[931,149,598,156,.7073]]
async function ferry(c,w,h){
 const [atlas,set,portrait]=await Promise.all(['kaset.jpg','donem-tablolar.jpg','salon-1950-resimler.jpg'].map(image)),k=atlas.width/2560
 const tone='grayscale(1) contrast(1.04) sepia(.38)'
 c.save();c.beginPath();c.rect(0,0,w,h);c.clip();c.filter=tone+' brightness(1.5) blur(1.2px)';const s=set.width/1448;c.drawImage(set,724*s,560*s,724*s,470*s,-40,-14,w+80,h*.86)
 c.filter='none';const g=c.createLinearGradient(0,h*.7,0,h);g.addColorStop(0,'#8d8063');g.addColorStop(1,'#b3a481');c.fillStyle=g;c.fillRect(0,h*.72,w,h*.28)
 const r=dice(55);c.strokeStyle='#5d50383c';c.lineWidth=2;for(let i=0;i<6;i++){const y=h*(.75+.045*i*(1+i*.12));c.beginPath();c.moveTo(0,y);c.lineTo(w,y+3);c.stroke()}for(let i=0;i<34;i++){const x=r()*w,y=h*(.73+.25*r());c.beginPath();c.moveTo(x,y);c.lineTo(x+(x-w/2)*.05,y+16);c.stroke()}
 for(const [i,x,tall] of [[2,.77,.8],[0,.27,.8],[3,.6,.72],[1,.44,.73],[4,.15,.6],[5,.52,.5]]){
  const [a,b,u,v,q]=PEOPLE[i],o=document.createElement('canvas');o.width=b;o.height=480;const p=o.getContext('2d',{willReadFrequently:true})
  p.drawImage(atlas,a*k,960*k,b*k,480*k,0,0,b,480);const d=p.getImageData(0,0,b,480);for(let n=0;n<d.data.length;n+=4)d.data[n+3]=Math.min(255,Math.max(0,(d.data[n]-13)*14));p.putImageData(d,0,0)
  const m=portrait.width/1448;p.globalCompositeOperation='source-in';p.drawImage(portrait,(724+u)*m,v*m,b*q*m,480*q*m,0,0,b,480)
  const H=tall*h,W=H*b/480;c.fillStyle='#2a1f1048';c.beginPath();c.ellipse(x*w+8,h*.965,W*.5,h*.016,0,0,7);c.fill();c.filter=tone+' brightness(1.18)';c.drawImage(o,x*w-W/2,h*.97-H,W,H);c.filter='none'
 }
 c.globalCompositeOperation='multiply';c.fillStyle='#ead7b0';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'
 for(let i=0;i<900;i++){c.fillStyle=i%2?'#2a1d1016':'#fff6de1c';c.fillRect(r()*w,r()*h,1+r()*2,1+r()*2)}c.restore()
}
function albumPrint(c,w,h){aged(c,w,h,{tone:'#e2d7bb',seed:55,stains:5});c.fillStyle='#8f8262';c.fillRect(34,34,w-68,h*.7);lines(c,'abla',['Halam yine çıkmamış.','Makineyi kimseye vermiyor.'],52,h*.845,54,66,{wide:w-110})}
const uncle=(c,w,h)=>{aged(c,w,h,{tone:'#d5c8a6',seed:21,rule:h*.09,fold:[[],[.34,.67]]});lines(c,'amca',['Baba,','Bu evi sat dedim,','dinlemedin.','','Böyle giderse','birinizin canı','yanacak.','','Benden günah gitti.'],w*.1,h*.12,w*.082,h*.107,{wide:w*.82})}
const order=(c,w,h)=>{aged(c,w,h,{tone:'#cdbb90',seed:11,rule:h*.17,fold:[[.5],[]],torn:'u',stains:20});lines(c,'hala',['11 Ağustos.','Altısını da dipten kes.','Küçük Toprak bende,','ona dokunma.'],w*.075,h*.24,h*.145,h*.2,{wide:w*.86})}
function aunt(c,w,h){
 aged(c,w,h,{tone:'#d6ccaa',seed:33,rule:h*.066,fold:[[],[.5]]})
 lines(c,'teyze',['Ablacığım,','fotoğrafa kalamadım,','trenim 18.40’ta.','Borcumu ay başında','getiririm.','','Küçüğü yazın ben alayım','dedim, yine vermediniz.','Olsun.'],w*.085,h*.1,w*.098,h*.07,{wide:w*.79})
}
// Edmondson karton bileti: tarih damgası ve kondüktörün deliği
function ticket(c,w,h){
 aged(c,w,h,{tone:'#c9a35f',seed:18,stains:5});c.strokeStyle='#5a2c18';c.lineWidth=5;c.strokeRect(12,12,w-24,h-24);c.fillStyle='#3a1f12';c.textAlign='center'
 c.font='bold 40px Georgia';c.fillText('T. C. DEVLET DEMİRYOLLARI',w/2,70,w-60);c.fillRect(40,84,w-80,3);c.font='bold 74px Georgia';c.fillText('11 AĞU 1957',w/2,166,w-90);c.font='bold 60px Georgia';c.fillText('Kalkış  18.40',w/2-6,238,w-190);c.font='30px Georgia';c.fillText('İKİNCİ MEVKİ · GİDİŞ',w/2,290,w-90)
 c.save();c.translate(46,h/2);c.rotate(-PI/2);c.font='bold 28px Courier New';c.fillText('0714',0,0);c.restore();c.globalCompositeOperation='destination-out';c.beginPath();c.arc(w-74,226,21,0,7);c.rect(w-79,204,46,10);c.fill();c.globalCompositeOperation='source-over'
}
function chart(c,w,h){
 aged(c,w,h,{tone:'#d6c99f',seed:71,stains:18});const u=w/900;c.save();c.scale(u,u);h/=u
 c.fillStyle='#2b241a';c.textAlign='center';c.font='bold 52px Georgia';c.fillText('HASTA MÜŞAHEDE KÂĞIDI',450,150,800);c.fillRect(66,176,768,3)
 c.textAlign='left';c.font='36px Georgia';c.fillText('Adı :',66,248);c.fillText('Yaşı :',66,316);c.fillText('Tarih :',430,316);c.fillStyle='#2b241a66';for(const [a,b,y] of [[150,834,258],[166,390,326],[540,834,326]])c.fillRect(a,y,b-a,2)
 write(c,'doktor','7',206,314,70);write(c,'doktor','11.VIII.1957',560,314,66)
 // Adın üzeri kazınmış.
 const r=dice(77);for(let i=0;i<46;i++){c.strokeStyle=i%3?'#241b12cc':'#efe3bdaa';c.lineWidth=2+r()*4;c.beginPath();c.moveTo(156+r()*50,224+r()*28);c.lineTo(470+r()*70,220+r()*32);c.stroke()}
 c.strokeStyle='#8f5a4a6e';c.lineWidth=2;for(let i=0;i<=6;i++){c.beginPath();c.moveTo(66,380+i*76);c.lineTo(834,380+i*76);c.stroke()}for(const x of [66,300,560,834]){c.beginPath();c.moveTo(x,380);c.lineTo(x,836);c.stroke()}
 c.fillStyle='#2b241a';c.font='bold 32px Georgia';c.fillText('Saat',96,430);c.fillText('Ateş',330,430);c.fillText('Nabız',590,430)
 ;[['07.30','36,5','88'],['08.00','36,6','90'],['08.30','36,5','86']].forEach((l,i)=>l.forEach((t,j)=>write(c,'doktor',t,[104,346,608][j],512+i*76,66,{seed:i*3+j})))
 lines(c,'doktor',['Ateşi yok. Sağlam.','Halası yine de','yatsın istiyor.'],80,935,86,98,{wide:760});c.restore()
}
const guard=(c,w,h)=>{aged(c,w,h,{tone:'#cfc19b',seed:41,rule:h*.155,torn:'a',stains:14});lines(c,'amca',['Geceleri bahçede biri','geziyor. Babam','bahçıvandır diyor.','Altı kişiyiz,','altı fişek koydum.'],w*.07,h*.19,h*.105,h*.165,{wide:w*.86})}
// Yıllar içinde, dört ayrı kâğıtta. Aşağı indikçe kâğıt tazelenir.
const YEARS=[['Eylül 57.','Evi satamam. Sen kal,','kimseyi sokma.'],['Mart 63.','Okulu iyi.','Bana anne dedi.'],['Kasım 94.','Eve gitmiş.','Kaseti sende kalsın.'],['Bu kış. Toprak büyüdü,','soru soruyor.','Sana gönderiyorum.']]
const TONES=['#bda476','#c8b487','#d6ccb0','#dfdaca'],SLIP=['#bda476','#c8b487','#d1c5a3','#d8cfb4'],INK=['#4d2a7a','#482472','#43206b','#3c1a63'],slip=i=>(c,w,h)=>{aged(c,w,h,{tone:SLIP[i],seed:61+i*5,torn:['ua','a','','u'][i],stains:[24,16,8,3][i],rule:i===2?h*.2:0});lines(c,'hala',YEARS[i],w*.07,h*.33,h*.2,h*.27,{wide:w*.86,seed:i*40,ink:INK[i]})}
function strand(){
 const W=.135,H=.078,STEP=.09,group=new T.Group(),materials=[],pages=document.createElement('canvas');group.name='İpe dizili notlar';pages.width=820;pages.height=1960;const all=pages.getContext('2d');all.fillStyle='#17130d';all.fillRect(0,0,820,1960)
 const cord=new T.MeshStandardMaterial({color:0x8f7448,roughness:.95}),near={value:0}
 for(let i=0;i<4;i++){
  const s=sheet({name:'Not '+(i+1),w:W-.006*(i%2),h:H,px:760,front:slip(i),tone:SLIP[i],seed:i+4,curl:.007,torn:['ua','a','','u'][i]});s.group.position.set(.004*Math.sin(i*2.6),(1.5-i)*STEP,.002+.0012*i);s.group.rotation.z=.05*Math.sin(i*2.1+.6);group.add(s.group);materials.push(...s.materials)
  all.drawImage(s.pages[0],30+8*Math.sin(i*2),20+i*484,760,456)
 }
 // İp her kâğıdın tepesinden geçer, arada düğümlenir.
 const pts=[];for(let i=0;i<=26;i++){const t=i/26;pts.push(new T.Vector3(.003*Math.sin(t*19),.245-t*.43,-.0016+.0032*(i%2)))}
 const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),90,.0011,6),cord);o.castShadow=true;group.add(o);materials.push(cord)
 for(let i=0;i<4;i++){const q=new T.Mesh(new T.SphereGeometry(.0034,10,8),cord);q.position.set(0,(1.5-i)*STEP+H*.45,.005);group.add(q)}
 return {group,near,w:W,h:.36,pages:[pages],materials}
}
// 1994'te kendi elimizle: harfler atın altındakiyle aynıdır.
function mine(c,w,h){
 const r=dice(94);aged(c,w,h,{tone:'#d9d3bd',seed:94,rule:46,margin:74,torn:'u',stains:12})
 // Televizyonun üstünde kalmış bardağın halkası
 c.strokeStyle='#7a552626';c.lineWidth=9;c.beginPath();c.arc(690,470,92,.4,5.6);c.stroke()
 c.strokeStyle=c.fillStyle='#23263af0';scrawl(c,'YİNE GELDİM',112,104,72,r,7)
 let y=lines(c,'biz',['Altısı da burada.','Atımı bulamadım.','Amcam sandım. Değilmiş.'],110,290,46,74);write(c,'biz','17 Kasım 94',112,y+8,34)
 // Sonra gelenler: başka bir kalemle, sıkışarak
 mistakes().forEach((m,i)=>{write(c,'biz',m.text,110,y+92+i*76,44,{ink:['#1c3f3a','#4a2020','#2b2b2b'][i%3],wide:500});write(c,'biz',m.day,640,y+92+i*76,30,{ink:['#1c3f3a','#4a2020','#2b2b2b'][i%3],wide:180})})
}

// Fişlerin yeri, bağlandıkları kulpun boynu. Aynı karton yıllar geçtikçe koyulaşmış.
const BAKIM=[
 ['B4',1957,-.164,.53,-2.945,0,['Ağustos 57.','Sofraya dokunmadım.','Saati durdurdum.','Biri eksik. Bekliyorum.']],
 ['B3',1974,2.89,.431,-.76,-PI/2,['Kış 74.','Eşyayı yeniledim.','Küçük büyümüştür,','eski odayı tanımaz.']],
 ['B2',1994,2.865,.572,1.303,-PI/2,['Kasım 94.','Geldi. Yedi gece kaldı.','Tanımadı.','Kaseti bende.']],
 ['B1',2013,-2.835,1.092,-1.186,PI/2,['Mart 13.','Bir oda daha kurdum.','Budanan yaşlanmıyor.','Ne ben, ne küçük,','ne de dalı alan.']]
]
function tag(scene,at,yaw,year,words,tone){
 const w=.172,h=.134,eye=h/2-.014,group=new T.Group(),title='Bakım fişi · '+year
 const map=texture(800,Math.round(800*h/w),(c,W,H)=>{
  aged(c,W,H,{tone,seed:year,stains:9})
  c.save();c.scale(W/w,H/h)
  c.fillStyle='#87582b88';c.beginPath();c.arc(w/2,.014,.009,0,2*PI);c.fill()
  c.globalCompositeOperation='destination-out';c.beginPath();c.arc(w/2,.014,.003,0,2*PI);c.fill()
  for(const x of [0,w]){c.beginPath();c.moveTo(x,0);c.lineTo(x,.016);c.lineTo(x?x-.016:.016,0);c.fill()}
  c.restore()
  c.fillStyle='#79532d77';c.fillRect(48,204,W-96,3)
  write(c,'bahce',words[0],51,176,67)
  lines(c,'bahce',words.slice(1),51,292,61,words.length===5?90:126,{wide:W-108})
 })
 // Kartonun kesik köşeleri, kalın kenarı ve sicim deliği yakından da görünür.
 const shape=new T.Shape(),a=w/2,b=h/2,hole=new T.Path()
 shape.moveTo(-a,-b);shape.lineTo(-a,b-.016);shape.lineTo(-a+.016,b);shape.lineTo(a-.016,b);shape.lineTo(a,b-.016);shape.lineTo(a,-b);shape.closePath()
 hole.absarc(0,eye,.003,0,2*PI);shape.holes.push(hole)
 const geo=new T.ExtrudeGeometry(shape,{depth:.0016,bevelEnabled:false}),{uv,position:p}=geo.attributes
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5)
 const face=new T.MeshStandardMaterial({map,roughness:.97}),edge=new T.MeshStandardMaterial({color:0x96754a,roughness:1})
 const n=geo.groups[0].count/2
 geo.clearGroups();geo.addGroup(0,n,1);geo.addGroup(n,n,0);geo.addGroup(2*n,p.count-2*n,1)
 const card=new T.Mesh(geo,[face,edge]);card.castShadow=card.receiveShadow=true;group.add(card);group.name=title
 // İp kulpta kalır. Ön kol delikten geçip arka kolla birlikte kulpu sarar.
 const path=[[0,.013,0],[.012,0,0],[.007,-.028,.012],[.001,-.059,.023],[0,-.062,.017],[-.002,-.058,.012],[-.008,-.027,.006],[-.012,0,0]]
 const cord=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(q=>new T.Vector3(...q)),true),48,.00125,6,true),new T.MeshStandardMaterial({color:0x947245,roughness:1}))
 cord.name=title+' · sicim';cord.position.set(...at);cord.rotation.y=yaw;cord.castShadow=true;scene.add(cord)
 const pos=new T.Vector3(0,-.062-eye,.017).applyQuaternion(cord.quaternion).add(cord.position)
 return {paper:{group,w,h,near:{value:0},pages:[map.image],materials:[face,edge]},title,pos}
}
function lullaby(c,w,h){
 aged(c,w,h,{tone:'#e1d5b7',seed:52,fold:[[],[.5]],torn:'a'})
 lines(c,'abla',['Kardeşim korkunca bunu çalın.','Beş nota sürer,','sonra uyur.'],w*.065,h*.28,w*.073,h*.27,{wide:w*.86})
}

export function clues({scene,act,held,moving,say,sfx,notes,layout,parts,puzzle,cabinet,dirty}){
 const items={},kit=layout.service,adopt=[]
 // Kovalanırken eline kâğıt almaz: E, yakındaki saklanma yerine kalsın.
 let stage=null;const hunted=()=>['kovalama','vurus'].includes(stage?.gardener?.state)
 // Elde ne kadar uzakta durur: kâğıt karenin yarısından biraz fazlasını doldurur.
 const reach=(w,h)=>1.27*Math.max(h/(1.65*.68),w/(2.64*.62))
 // spec: {id,title,at,quat,parent?,label,text,ready?,box?,hidden?,onTake?,pages?}
 function place(paper,{id,entry=id,title,at,quat,parent=null,label='Kâğıdı oku',text,ready=()=>true,box=[1.25,1.25],hidden,onTake,range=2.1,pages=paper.pages,thick=.03,rest:calm=0,fixed=false}){
  const g=paper.group,home={pos:new T.Vector3(...at),quat:quat.clone()},item={id,paper,calm,taken:false,held:false,seen:false,home:parent?()=>{parent.updateWorldMatrix(true,false);return {pos:rest.copy(home.pos).applyMatrix4(parent.matrixWorld),quat:turn.setFromRotationMatrix(parent.matrixWorld).multiply(home.quat)}}:()=>home}
  const rest=new T.Vector3(),turn=new T.Quaternion(),h=item.home();g.position.copy(h.pos);g.quaternion.copy(h.quat);scene.add(g)
  const hit=new T.Mesh(new T.BoxGeometry(paper.w*box[0],paper.h*box[1],thick),new T.MeshBasicMaterial());hit.visible=false;hit.position.z=thick/2-.007;g.add(hit)
  const cast=v=>{g.traverse(o=>{if(o.isMesh)o.castShadow=v&&o!==hit});dirty()}
  // Günlüğe düşmesi için okunması gerekir; bazıları gözün önündeyken de kaydedilir. quiet: ekranda haber vermez.
  item.log=quiet=>{if(item.seen)return;item.seen=true;notes.paper({id:entry,title,pages,quiet})}
  item.take=()=>held.pick(g,{base:new T.Quaternion(),distance:reach(paper.w,paper.h),rise:.05*reach(paper.w,paper.h),home:item.home,back:paper.back,
   onStart(){sfx('page');item.held=item.taken=true;cast(false);if(text)say(text,3400);item.log();onTake?.()},onEnd(){item.held=false;cast(true);sfx('page')}})
  // fixed: yerinde okunur, ele alınmaz.
  if(!fixed)act.add({targets:[hit],range,enabled:()=>!held.holding&&g.visible&&ready()&&!hunted(),label:typeof label==='string'?()=>label:label,use:item.take})
  item.sync=()=>{
   if(item.held)return
   if(hidden){const show=!hidden();if(g.visible!==show){g.visible=show;dirty()}}
   if(parent){const h=item.home();if(g.position.distanceToSquared(h.pos)>1e-10||Math.abs(g.quaternion.dot(h.quat))<.9999999){g.position.copy(h.pos);g.quaternion.copy(h.quat)}}
  }
  if(hidden)g.visible=!hidden()
  item.hit=hit;adopt.push(paper);items[id]=item;return item
 }

 // ── Antre ─────────────────────────────────────────────────────────────────────────
 // Sol çekmece: aşı kartı bu destenin üstüne yaslanmıştır (graft-cards.js). Kart alınırken adres görülür.
 const left=parts.drawer[0],open=d=>d.userData.motion.t>.9
 place(bundle(kit),{id:'zarflar',title:'Altı zarf',at:[3.206,.6375,-1.49],quat:flat(-PI/2+.06),parent:left,label:'Mektuplara bak',text:'Altı mektup, hepsi aynı adrese. Hiçbiri açılmamış.',ready:()=>open(left)})
 // Sağ çekmece: fotoğraf. İlk alıştan sonra oyuncudadır.
 const right=parts.drawer[1],photo=parts.photo,photoHome=photo.position.clone(),photoTurn=photo.quaternion.clone(),reading=new T.Quaternion().setFromAxisAngle(X,PI/2)
 const picture={owned:false,held:false,near:photo.userData.near,pages:photo.userData.pages}
 const inDrawer=()=>({pos:new T.Vector3(photoHome.x+right.position.x,photoHome.y,photoHome.z),quat:photoTurn})
 adopt.push({near:picture.near,materials:photo.children.filter(o=>o.visible).map(o=>o.material)})
 act.add({targets:[photo],enabled:()=>!picture.owned&&!held.holding&&open(right),label:()=>'Fotoğrafı al',use(){held.pick(photo,{base:reading,distance:.12,rise:.004,home:inDrawer,back:true,must:'Arkasını çevir',verb:'Cebine koy',
  onStart(){picture.held=true;sfx('page');say('Ağustos 1957, sera.',2600);notes.know('fidan');notes.know('kural');notes.paper({id:'foto',title:'Fotoğraf',pages:picture.pages})},
  onEnd(){picture.held=false;picture.owned=true;photo.visible=false;sfx('page');dirty()}})}})

 // ── Dönem salonları ───────────────────────────────────────────────────────────────
 for(const [i,[room,year,x,y,z,yaw,words]] of BAKIM.entries()){
  const {paper,title,pos}=tag(scene,world(room,x,y,z),yaw,year,words,TONES[i])
  place(paper,{id:'bakim'+year,title,at:pos.toArray(),quat:wall(yaw),label:'Bakım fişini oku',rest:.32})
 }
 // İkiz salonlarda aynı kapağın arasından çıkar. Günlükte de tek kâğıt.
 for(const room of ['B3','B5']){
  const id=room==='B3'?'ninni':'ninni5',title='Plak kabındaki not'
  const paper=sheet({name:title,w:.196,h:.142,px:840,front:lullaby,tone:'#e1d5b7',seed:52,curl:.003,folds:[.5],torn:'a'})
  const {hit}=place(paper,{id,entry:'ninni',title,at:world(room,1.154,.425,-.796),quat:wall(ROOMS[room].rot+.29,-.09),label:'Plaktaki notu oku',hidden:()=>!stage?.echo.escaped,rest:.4})
  // Sandığın geniş hedefi kapakların üzerinde biter (extras.js). Yalnız notu gerçekten
  // kesen ışını, o hedefin üst sınırında karşıla. Kalan plaklar karıştırılabilir.
  hit.raycast=function(ray,hits){
   const from=hits.length
   T.Mesh.prototype.raycast.call(this,ray,hits)
   const {origin,direction}=ray.ray
   if(origin.y>.623&&direction.y<0)for(let i=from;i<hits.length;i++){
    const h=hits[i]
    if(h.distance<2.1)h.distance=Math.min(h.distance,(.623-origin.y)/direction.y)
   }
  }
 }
 // B2: albümün sayfasına sıkıştırılmış baskı. Yalnız kapak açıkken görünür.
 let album=null
 const print=sheet({name:'İskele fotoğrafı',w:.125,h:.112,px:960,front:albumPrint,tone:'#d9cdae',seed:8,curl:.0025})
 {const c=document.createElement('canvas');c.width=892;c.height=602;ferry(c.getContext('2d'),892,602).then(()=>{const x=print.pages[0].getContext('2d');x.drawImage(c,34,34);print.materials[0].map.needsUpdate=true}).catch(()=>{})}
 place(print,{id:'iskele',title:'İskele fotoğrafı',at:world('B2',.502,.4918,1.466),quat:flat(PI-.2),label:'Fotoğrafı al',ready:()=>album?.t>.9,thick:.085,box:[1.1,1.1],hidden:()=>!(album?.t>.35)})
 // B3: telefonun yanında, üçe katlanıp açılmış mektup
 place(sheet({name:'Amcanın mektubu',w:.148,h:.2,px:760,front:uncle,tone:'#d5c8a6',seed:21,curl:.006,folds:[.34,.67]}),{id:'amca',title:'Dedeme mektup',at:world('B3',-1.035,.4682,.23),quat:flat(PI/2+.32),label:'Mektubu oku',box:[1.15,1.1],thick:.06,text:'Amcam dedeme yazmış.'})
 // B4: ablanın son mektubu. Sesi yedinci.js çalar.
 let stock=null
 const letter=sheet({name:'Ablanın mektubu',w:.191,h:.277,px:760,front:(c,w,h)=>{
  if(stock)c.drawImage(stock,0,0,w,h);else aged(c,w,h,{tone:'#dccfa9',seed:4});c.fillStyle='#fff8da55';c.fillRect(0,0,w,h)
  const u=w/600;c.strokeStyle='#7c330838';c.lineWidth=6;c.beginPath();c.arc(455*u,560*u,112*u,0,7);c.stroke();c.save();c.rotate(-.018)
  write(c,'abla','Sevgili kardeşim,',56*u,104*u,38*u);lines(c,'abla',['Dün akşam radyoda bizim','şarkımız çaldı. Annem her','zamanki gibi sana da çay','koydu. Kimse fincanı','kaldırmaya kıyamadı.','','Annem halamla konuştu.','Bu yaz eve gel.'],56*u,182*u,33*u,59*u,{wide:480*u});c.restore()
  // Altına başka biri, başka bir kalemle
  write(c,'hala','O burada mutlu.',250*u,772*u,46*u,{wide:290*u})
 },tone:'#d2c096',seed:4,curl:.005,folds:[.5]})
 layout.salon.stationery.then(img=>{stock=img;letter.draw()})
 const table=world('B4',-1.5756,.4884,-.3322)
 place(letter,{id:'mektup',title:'Kardeşime mektup',at:table,quat:flat(PI/2+.23),label:'Mektubu oku',box:[1.3,1.1],rest:.5,onTake:()=>items.mektup.read?.()})
 place(sheet({name:'Açılmış zarf',w:.19,h:.125,px:1000,front:(c,w,h)=>{envelope(c,w,h,7);c.globalCompositeOperation='destination-out';const r=dice(6);c.beginPath();c.moveTo(-9,-9);for(let x=0,y=10;x<=w;x+=7+r()*14){y=Math.max(3,Math.min(30,y+(r()-.5)*18));c.lineTo(x,y)}c.lineTo(w+9,-9);c.fill();c.globalCompositeOperation='source-over'},back:(c,w,h)=>envelope(c,w,h,7,true),tone:'#cdbb92',seed:7,curl:.004,torn:' '}),{id:'zarf7',title:'Açılmış zarf',at:world('B4',-1.383,.4726,-.366),quat:flat(PI+.09),label:'Zarfa bak',text:'Mektubun zarfı. Ağzı açılmış.'})
 // B6: “KASIM 94” kasetinin üstündeki not
 const tall=mistakes().length,note=sheet({name:'1994 notu',w:.142,h:.142*(tall?580+76*tall:588)/852,px:852,front:mine,tone:'#d3ccb4',seed:9,curl:.004,folds:[.5],torn:'u'})
 place(note,{id:'not94',title:'Kasım 94',at:world('B6',-3.13,.7787,-.418),quat:flat(PI/2+ROOMS.B6.rot+.12),label:'Notu oku'})

 // ── İşlevli odalar ────────────────────────────────────────────────────────────────
 // C: makas bu kâğıdın üstünde yatar.
 place(sheet({name:'İş emri',w:.205,h:.142,px:1000,front:order,tone:'#cdbb90',seed:11,curl:.004,torn:'u'}),{id:'emir',title:'Alet kutusundaki kâğıt',at:[10.452,1.0028,-8.9],quat:flat(-PI/2-.09),ready:()=>puzzle.state.shears,range:2.3})
 // D: dolabın arkalığında teyzenin notu, ucunda zımbalı bilet
 const auntNote=sheet({name:'Teyzenin notu',w:.15,h:.21,px:800,front:aunt,tone:'#d6ccaa',seed:33,curl:.007,folds:[.5]}),card=sheet({name:'Tren bileti',w:.088,h:.0484,px:640,front:ticket,tone:'#c9a35f',seed:18,curl:.001,torn:' '})
 card.group.position.set(.022,-.071,.0062);card.group.rotation.z=-.07;auntNote.group.add(card.group);auntNote.materials.push(...card.materials)
 {const steel=new T.MeshStandardMaterial({color:0x8d8b84,roughness:.4,metalness:.7}),clip=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[.004,-.012,0],[.004,.012,0],[-.004,.012,0],[-.004,-.016,0],[.0065,-.016,0],[.0065,.008,0]].map(p=>new T.Vector3(...p)),false,'catmullrom',.15),50,.0006,6),steel);clip.position.set(.05,-.05,.0085);clip.rotation.z=-.2;auntNote.group.add(clip);auntNote.materials.push(steel)}
 const both=document.createElement('canvas');both.width=800;both.height=1120;const pair=()=>{const c=both.getContext('2d');c.drawImage(auntNote.pages[0],0,0);c.save();c.translate(400+.022/.15*800,560+.071/.21*1120);c.rotate(.07);c.shadowColor='#0008';c.shadowBlur=12;c.shadowOffsetY=5;c.drawImage(card.pages[0],-235,-129,470,258);c.restore();return both};pair()
 const tack=new T.Mesh(new T.SphereGeometry(.0052,14,10).scale(1,1,.6),new T.MeshStandardMaterial({color:0xb98a45,roughness:.4,metalness:.55}));tack.position.set(9.927,1.437,-.835);tack.rotation.y=-PI/2;scene.add(tack)
 place(auntNote,{id:'teyze',title:'Anneme not ve bilet',at:[9.936,1.345,-.835],quat:wall(-PI/2,.015),label:'Notu oku',text:'Teyzem anneme bırakmış.',ready:()=>cabinet.t>.94,range:2.4,pages:[both]})
 place(sheet({name:'Hasta kâğıdı',w:.2,h:.27,px:760,front:chart,tone:'#d6c99f',seed:71,curl:.002}),{id:'doktor',title:'Hasta kâğıdı',at:[7.8872,.594,2.275],quat:wall(PI/2,.05),label:'Hasta kâğıdını oku',text:'Adın üstü kazınmış.'})
 // E: fotoğrafın çekildiği yerde kalan makine. Tezgâhın arkasında durur, kimsenin yolunu kesmez.
 const cam=[.12,-15.4],machine=bellowsCamera(kit,parts.surfaces,{at:cam,yaw:Math.atan2(2-cam[0],-18.7-cam[1])});scene.add(machine)
 layout.obstacles.push([cam[0]-.27,cam[0]+.27,-15.82,cam[1]+.26])
 act.add({targets:[proxy(scene,[cam[0]-.16,cam[0]+.16,1.12,1.47,cam[1]-.24,cam[1]+.2])],range:2.2,label:()=>'İncele',use(){sfx('rustle');say('Körüklü bir makine. Zaman ayarı yok, birinin deklanşöre basması gerekir.',4600)}})
 // E: bakım çekmecesi, tabancanın yanı
 const slide=layout.arms.slide,shut=slide.position.x
 place(sheet({name:'Amcanın notu',w:.15,h:.112,px:820,front:guard,tone:'#cfc19b',seed:41,curl:.003,torn:'a'}),{id:'fisek',title:'Çekmecedeki not',at:[.158,-.056,.0735],quat:wall(.06,-.55),parent:slide,label:'Notu oku',text:'Çekmeceye amcam bir not bırakmış.',ready:()=>shut-slide.position.x>.16,range:2.3})

 let fx=null,captive=null,eye=null,stare=0
 const mark=new T.Vector3()
 // İpe dizili notlar: yazısı seçilecek kadar yakından (ya da yakınlaşarak) bir an bakan okumuştur.
 // Kamera kaydeder; ekranda yazı çıkmaz. Bakarken mürekkep biraz koyulaşır.
 function gaze(dt,i){
  let on=captive.up&&!captive.bound&&!held.holding
  if(on){i.paper.group.getWorldPosition(mark);const size=i.paper.h*eye.projectionMatrix.elements[5]/(2*mark.distanceTo(eye.position));mark.project(eye);on=size>.17&&mark.z<1&&Math.abs(mark.x)<.4&&Math.abs(mark.y)<.5}
  i.calm=on?.7:.55;stare=on?stare+dt:Math.max(0,stare-dt)
  if(stare>1.1)i.log(true)
 }
 moving.push({tick(dt){
  if(items.ip)gaze(dt,items.ip)
  if(fx)metering.value=Math.max(.05,fx.metering.exposure)
  for(const id in items){const i=items[id];i.sync();const n=i.paper.near,to=i.held?1:i.calm;if(n.value!==to)n.value=Math.abs(n.value-to)<.004?to:T.MathUtils.damp(n.value,to,9,dt)}
  // Aşı kartını ya da makası alan, altındaki kâğıdı da görmüştür: kamera kaydeder.
  if(!items.zarflar.seen&&notes.has(1957))items.zarflar.log()
  if(!items.emir.seen&&puzzle.state.shears)items.emir.log()
  const to=picture.held?1:0,n=picture.near;if(n.value!==to)n.value=T.MathUtils.damp(n.value,to,9,dt)
  if(!picture.owned&&!picture.held){const x=photoHome.x+right.position.x;if(photo.position.x!==x)photo.position.x=x}
  return false
 }})
 return {items,photo:picture,machine,get stage(){return stage},note:note.group,table,
  // Evin elektriği malzemeleri bağladıktan sonra: eldeki kâğıdın ışığı kameranın pozlamasına uyar.
  join(g){
   stage=g.stage;fx=g.fx;captive=g.captive;eye=stage.cam;album=g.extras.albums[0]
   // Üst kat: tezgâhın yanında, ipe dizili dört not. Duvardan inmezler (gaze). Oda malzemeleri kendi lambasını hesaplar.
   const s=strand(),nail=new T.Mesh(new T.CylinderGeometry(.0024,.0024,.03,8).rotateZ(PI/2),new T.MeshStandardMaterial({color:0x4a4640,roughness:.6,metalness:.5}));nail.position.set(-3.79,2.827+1.72,-6.03);captive.loft.root.add(nail)
   const it=place(s,{id:'ip',title:'İpe dizili notlar',at:[-3.786,2.827+1.475,-6.03],quat:wall(PI/2),fixed:true,rest:.55})
   captive.loft.root.add(it.paper.group);captive.loft.adopt()
   for(const p of adopt)for(const m of new Set(p.materials))readable(m,p.near)
   // Üst kattaki kâğıtların malzemesi odanınkiyle değişmiştir.
   const swapped=new Set();s.group.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)swapped.add(o.material)});for(const m of swapped)readable(m,s.near,{tavan:true})
  }}
}
