import * as T from 'three'
import {turntable,driver} from './period-stereo.js'
const pi=Math.PI
function dial(k,x,y,z,r,m){
 k.add(new T.CylinderGeometry(r,r,.028,32),m,x,y,z,pi/2)
 k.torus(k.steel,x,y,z+.013,r*.825,.0016,0)
 k.box(k.dark,x,y+r*.6,z+.015,.0026,r*.37,.002)
}
function label(k,words,ink='#edd391',paper='#1e1d1a'){
 return k.art(k.texture(512,104,(c,w,h)=>{
  c.fillStyle=paper;c.fillRect(0,0,w,h)
  c.fillStyle=ink;c.textAlign='center';c.font='bold 57px Georgia'
  c.fillText(words,w/2,72,478)
 }),.21)
}

export function stereo(k,{album,back}){
 const {add,box,round,place,mat,tube,contact,dark,steel,brass,wood,trim,art}=k
 const mesh=mat(0x564434,.94,{map:k.texture(256,256,c=>{
  c.fillStyle='#d8c5b0';c.fillRect(0,0,256,256)
  c.fillStyle='#211e16'
  for(let x=0;x<256;x+=4)for(let y=0;y<256;y+=4)c.fillRect(x,y,3,3)
 })})
 for(const s of [-1,1]){
  const x=s*.949
  contact(x,0,.57,.623,.76)
  round(wood,x,1.112,-.024,.354,.706,.416,.008)
  // Kumaş kapağın ortası hoparlörlere açık. Koniler panelin gerisinde durur.
  box(dark,x,1.112,.176,.33,.682,.016)
  const cloth=new T.Shape([[-.159,-.335],[.159,-.335],[.159,.335],[-.159,.335]].map(p=>new T.Vector2(...p)))
  for(const [h,r] of [[-.112,.143],[.182,.079]])cloth.holes.push(new T.Path().absarc(0,h,r,0,2*pi,true))
  const cover=new T.ExtrudeGeometry(cloth,{depth:.011,bevelEnabled:false,curveSegments:40}),uv=cover.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3.2,uv.getY(i)*3.2)
  add(cover,mesh,x,1.112,.186)
  for(const [h,r] of [[1.00,.134],[1.294,.073]])driver(k,x,h,.2,r)
  round(brass,x+.112,.802,.1985,.062,.014,.004,.0015)
 }
 // Analog alıcı, ibreli göstergeler, çevirmeli ton kontrolleri.
 round(wood,0,.349,0,.628,.249,.447,.018)
 box(steel,0,.349,.222,.605,.22,.02)
 const gauge=k.texture(768,160,(c,w,h)=>{
  c.fillStyle='#252419';c.fillRect(0,0,w,h)
  for(const x of [75,213]){
   c.fillStyle='#ffce78';c.fillRect(x-64,14,128,132)
   for(let j=-7;j<=7;j++){
    c.fillStyle=j>3?'#b02f16':'#2b211a';c.fillRect(x+j*8,40+.44*j*j,3,12)
   }
   c.strokeStyle='#502516';c.lineWidth=5;c.beginPath();c.moveTo(x,128);c.lineTo(x-14,42);c.stroke()
  }
  c.fillStyle='#e8deac';c.font='23px Georgia'
  c.fillText('FM   88    92    96    100    104    108',312,48)
  c.fillText('AM   53    60    80    100    130    160',312,128)
  for(let i=0;i<78;i++)c.fillRect(306+i*5.65,62,2,i%7?12:25)
  c.fillStyle='#f97223';c.fillRect(544,7,4,142)
 })
 add(new T.PlaneGeometry(.552,.103),art(gauge,.61),0,.392,.237)
 for(let i=-3;i<=3;i++)dial(k,i*.078,.286,.246,Math.abs(i)===3?.032:.019,dark)
 for(let n=0;n<10;n++)box(n%2?trim:dark,-.21+n*.043,.567,.113,.029,.18,.209)
 turntable(k,album)
 for(const [i,x] of [-.563,.583].entries()){
  place(x,-.116,i?-.27:.18,()=>{
   // Karton kapak, içindeki plak zarfı ve pirinç telden sehpa.
   box(k.ivory,0,.956,0,.376,.386,.005,0,0,-.188)
   box(k.ivory,.006,.958,-.0045,.37,.38,.002,0,0,-.188)
   add(new T.PlaneGeometry(.374,.384),art(i?back:album,.218),0,.9565,.0028,-.188)
   for(const s of [-1,1]){
    tube(brass,[[s*.12,.79,.056],[s*.12,.766,.055],[s*.12,.7605,.043],[s*.12,.7605,-.02],[s*.12,.7605,-.1],[s*.112,.775,-.103],[s*.1,.88,-.045],[s*.094,1.02,-.024]],.0027,40)
   }
   tube(brass,[[-.094,1.02,-.024],[0,1.024,-.0245],[.094,1.02,-.024]],.0027,6)
   tube(brass,[[-.12,.7605,-.1],[0,.7605,-.1],[.12,.7605,-.1]],.0027,4)
  })
 }
}

export function rotaryPhone(k){
 const {round,place,box,tube,add,ball,torus,contact,brass,dark,ivory}=k
 const red=k.enamel(0x881d0d,.08,.24)
 place(.018,0,1.15,()=>{
  contact(0,0,.478,.388,.465)
  round(dark,0,.478,0,.297,.032,.241,.015)
  round(red,0,.527,0,.291,.111,.237,.04,.152)
  for(const s of [-1,1]){
   round(red,.088*s,.592,-.071,.056,.081,.064,.016)
   ball(red,.139*s,.614,-.074,.063,.043,.058)
   torus(dark,.139*s,.591,-.074,.05,.004)
  }
  tube(red,[[-.157,.63,-.074],[-.113,.653,-.074],[-.079,.662,-.074],[.079,.662,-.074],[.113,.653,-.074],[.157,.63,-.074]],.023,36)
  const d=k.texture(384,384,c=>{
   c.fillStyle='#c9b28a';c.fillRect(0,0,384,384);c.fillStyle='#311e11';c.font='bold 41px Georgia';c.textAlign='center';c.textBaseline='middle'
   for(let j=0;j<10;j++){const a=.16+j*.534;c.fillText((j+1)%10,192+139*Math.cos(a),192-139*Math.sin(a))}
   c.font='bold 27px Georgia';c.fillText('PTT',192,194)
  })
  add(new T.CircleGeometry(.084,64),k.art(d),0,.584,.036,-pi/2+.152)
  const chrome=k.mat(0xcac3b5,.24,{metalness:.9,envMap:k.patina.envMap,envMapIntensity:.8})
  const wheel=new T.Shape().absarc(0,0,.0775,0,2*pi,false)
  wheel.holes.push(new T.Path().absarc(0,0,.0385,0,2*pi,true))
  for(const r of [.0385,.083])torus(brass,0,.585,.036,r,.003,pi/2+.152)
  for(let j=0;j<10;j++){
   const a=.16+j*.534
   wheel.holes.push(new T.Path().absarc(.0605*Math.cos(a),.0605*Math.sin(a),.0118,0,2*pi,true))
  }
  add(new T.ExtrudeGeometry(wheel,{depth:.0022,bevelThickness:.0009,bevelSize:.0008,bevelOffset:-.0008,bevelSegments:2,curveSegments:28}),chrome,0,.5862,.0357,-pi/2+.152)
  // Çevirmenin parmağı durdurduğu kıvrık dil.
  tube(chrome,[[.084,.582,.062],[.082,.5905,.0605],[.07,.5915,.0565],[.057,.5905,.0525]],.0022,14)
  const coil=Array.from({length:161},(_,i)=>[-.17-i*.00061+.008*Math.cos(i*.84),.622-.142*Math.sin(i*.01)+.008*Math.sin(i*.84),-.071+i*.00126])
  tube(dark,coil,.0024,220)
  tube(dark,[coil.at(-1),[-.238,.472,.166],[-.135,.482,.035]],.003)
 },0)
}

export function television(k){
 const {place,add,box,round,tube,torus,ball,texture,lit,dark,paint,steel,ivory,trim,contact}=k
 const plastic=k.enamel(0x343232,.04,.54),red=lit(.95,.047,.012)
 contact(0,0,1.33,.82,.644)
 round(dark,0,.688,0,.807,.087,.451,.031)
 round(plastic,0,1.048,-.046,.732,.636,.441,.087)
 round(plastic,0,1.046,.096,.913,.666,.282,.046)
 round(dark,0,1.07,.234,.769,.579,.058,.027)
 // Bombeli tüpün satırları camın UV'sine sabit. Parazit zamana göre yanıp sönmez.
 const signal=texture(960,720,(c,w,h)=>{
  let n=93
  const rand=()=> (n=Math.imul(n,48271)>>>0)/4294967296
  const pixels=c.createImageData(w,h)
  for(let j=0;j<h;j++){
   const bar=(j%3===0?.7:1)*(.71+.18*Math.sin(.021*j)+.16*rand())
   for(let i=0;i<w;i++){
    const t=(j*w+i)*4,r=(2*i/w-1)**2+(2*j/h-1)**2
    const l=(.28+.82*rand())*bar*(1.2-.44*r)
    pixels.data.set([158*l,217*l,255*l,255],t)
   }
  }
  c.putImageData(pixels,0,0)
  c.font='bold 49px Courier New';c.fillStyle='#a8eebe';c.fillText('AV  1',75,93)
  for(const y of [522,532,563])c.fillRect(0,y,w,2)
 })
 const g=new T.PlaneGeometry(.7,.51,44,30),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const u=p.getX(i)/.35,v=p.getY(i)/.255
  p.setXYZ(i,u*.35*(1-.066*v**6),v*.255*(1-.077*u**6),.054*(1-.53*u*u-.42*v*v))
 }
 g.computeVertexNormals()
 k.tv=k.mat(0x67869b,.29,{map:signal,emissiveMap:signal,emissive:0x96d4ff,emissiveIntensity:.98,envMap:k.patina.envMap,envMapIntensity:.56})
 add(g,k.tv,0,1.07,.267)
 for(const s of [-1,1]){
  for(let i=0;i<50;i++)box(dark,s*.409,.899+.0068*i,.241,.043,.003,.004)
  tube(dark,[[.035*s,1.37,0],[.36*s,1.81,-.149]],.003)
  ball(steel,.36*s,1.81,-.149,.007)
 }
 box(steel,0,.749,.244,.356,.025,.008)
 add(new T.PlaneGeometry(.119,.022),label(k,'DURU'),0,.75,.251)
 for(let j=0;j<5;j++)box(dark,.234+.029*j,.749,.244,.021,.017,.015)
 ball(red,-.305,.748,.245,.006)
 // Kasetçalar ve sağ tarafta tarih atılmış kasetler.
 // VHS çaların baskılı ön paneli, havalandırma yarıkları ve kaset kapağı.
 const graphite=k.enamel(0x262c2f,.31,.36),rim=k.enamel(0x928b79,.77,.28)
 for(const x of [-.272,.272])for(const z of [-.121,.185])round(dark,x,.197,z,.051,.032,.043,.007)
 round(graphite,0,.289,.034,.639,.161,.428,.011)
 for(const side of [-1,1]){
  for(let i=0;i<20;i++)box(dark,side*.212,.37,-.108+i*.013,.134,.002,.005)
  for(const z of [-.129,.172])ball(rim,side*.296,.37,z,.004,.001,.004)
 }
 box(dark,0,.292,.252,.626,.144,.012)
 const print=texture(1536,352,c=>{
  const g=c.createLinearGradient(0,0,0,352)
  g.addColorStop(0,'#3d4143');g.addColorStop(.6,'#1d2125');g.addColorStop(1,'#333738')
  c.fillStyle=g;c.fillRect(0,0,1536,352)
  c.fillStyle='#d2cdba';c.font='bold italic 39px Georgia';c.fillText('DURU',28,58)
  c.font='bold 19px Arial';c.fillText('V I D E O    C A S S E T T E    R E C O R D E R',200,47)
  c.font='17px Arial';c.fillText('HQ     •     4 HEAD    /    Hi-Fi STEREO',677,48)
  c.fillText('POWER',43,230);c.fillText('VIDEO     L   AUDIO   R',224,231)
  c.fillText('PAL   /   SECAM       VR – 415',567,300)
  c.fillStyle='#988772';c.fillRect(0,200,1536,3);c.fillRect(0,335,1536,3)
  c.fillStyle='#0a1517';c.fillRect(983,34,498,143)
  c.fillStyle='#78d9be';c.font='bold 62px monospace';c.fillText('0:12:48',1135,125)
  c.font='bold 21px monospace';c.fillText('SP',1021,86);c.fillText('PLAY',1019,131)
  c.fillStyle='#c3c4ba';c.font='19px Arial';c.textAlign='center'
  ;['EJECT','REW','PLAY','FF','STOP','REC'].forEach((t,i)=>c.fillText(t,976+i*92,236))
 })
 add(new T.PlaneGeometry(.62,.142),k.art(print,.55),0,.293,.26)
 round(dark,-.098,.312,.263,.348,.053,.008,.003)
 round(graphite,-.098,.313,.268,.339,.046,.006,.002)
 box(rim,-.098,.293,.272,.323,.0015,.002)
 add(new T.PlaneGeometry(.05,.017),label(k,'VHS','#e5dec9','#23272a'),-.097,.313,.272)
 for(let i=0;i<6;i++){
  const x=.084+.0372*i
  round(i===5?k.accent:i===2?rim:graphite,x,.251,.266,.032,.019,.015,.003)
  box(steel,x,.257,.274,.025,.001,.002)
 }
 ball(red,-.293,.307,.262,.004)
 round(rim,-.28,.251,.266,.036,.019,.014,.004)
 for(let i=0;i<3;i++){
  const x=-.21+i*.038
  torus([k.brass,ivory,k.accent][i],x,.252,.264,.009,.0028,0)
  ball(dark,x,.252,.265,.006)
 }
 for(const [j,title] of ['YAZLIK','DÜĞÜN','KASIM 94','BAYRAM'].entries()){
  place(.713,.04,.075*Math.sin(j*4),()=>{
   const y=.662+j*.044
   round(j===1?trim:dark,0,y,0,.296,.043,.166,.006)
   add(new T.PlaneGeometry(.23,.03),label(k,title,'#352f28','#d7cca5'),0,y,.085)
  })
 }
 // Seramik vazo ve ev telefonu.
 place(-.766,0,0,()=>k.accessories.vase(0,0),.637-.952*.55,.55)
 round(ivory,.726,.864,.066,.247,.084,.193,.022,.14)
 for(const s of [-1,1]){
  round(ivory,.659,.926,.069+s*.082,.075,.059,.065,.023,.14)
  for(let n=-2;n<=2;n++)box(trim,.659+n*.008,.955-s*.011,.069+s*.082,.003,.002,.027,0,0,.14)
 }
 tube(ivory,[[.659,.943,-.015],[.659,.961,.025],[.659,.951,.105],[.659,.925,.153]],.019)
 for(let i=0;i<3;i++)for(let n=0;n<4;n++){
  const z=.02+.032*n,y=.918-.0045*n
  round(n===3?graphite:rim,.723+i*.035,y,z,.028,.012,.024,.004,.14)
  add(new T.PlaneGeometry(.026,.016),label(k,'123456789*0#'[n*3+i],'#eddfca','#493f31'),.723+i*.035,y+.0065,z,-pi/2+.14)
 }
 const cord=Array.from({length:143},(_,i)=>[.655-.00054*i+.006*Math.cos(i),.918-.0018*i,.173+.009*Math.sin(i)])
 tube(dark,cord,.0025,175)
 tube(dark,[cord.at(-1),[.568,.649,.161],[.595,.643,-.13],[.735,.855,-.049]],.004)
}

export function workstation(k,{archive}){
 const {round,box,place,add,contact,block,steel,dark,ivory,accent,wood,trim,paint,tube,ball,torus,art,lit,texture}=k
 const black=k.enamel(0x111518,.16,.45),led=lit(.118,1.04,.666),blue=lit(.042,.357,.565)
 block(0,0,2.36,.774);contact(0,0,3.21,1.26)
 for(const s of [-1,1]){
  for(const z of [-.28,.286])box(steel,1.056*s,.365,z,.061,.73,.062)
  box(dark,s*1.056,.049,0,.081,.063,.712)
  box(steel,s*1.056,.538,0,.055,.055,.639)
 }
 box(accent,0,.525,-.28,2.112,.365,.03)
 round(wood,0,.751,0,2.36,.058,.763,.013)
 box(steel,0,.755,.382,2.355,.015,.005)
 // Kayıt ekranında aynı seranın arşiv görüntüsü.
 const screen=k.screen=art(archive,.62);screen.emissive.setHex(0xa1f4ed)
 const pixels=texture(512,512,c=>{
  c.clearRect(0,0,512,512)
  c.fillStyle='#00152758';for(let i=0;i<512;i+=4)c.fillRect(0,i,512,1)
  c.fillStyle='#112323a3';c.fillRect(0,450,512,62)
  c.fillStyle='#cceadf';c.font='bold 22px monospace';c.fillText('KAMERA 03    /    SERA',23,488)
  c.fillStyle='#f27642';c.fillRect(476,470,15,15)
 })
 const overlay=k.overlay=new T.MeshBasicMaterial({map:pixels,transparent:true,depthWrite:false})
 for(let i=0;i<2;i++){
  place(i?.253:-.409,-.163,i?-.261:.208,()=>{
   round(black,0,.798,0,.24,.029,.193,.013)
   box(dark,0,1.018,0,.079,.423,.044)
   round(black,0,1.163,.025,.65,.404,.052,.019)
   add(new T.PlaneGeometry(.613,.35),i?screen:art(k.night,.59),0,1.169,.053)
   if(i)add(new T.PlaneGeometry(.613,.35),overlay,0,1.169,.055)
   box(led,.286,.982,.052,.008,.003,.003)
   box(steel,0,.98,.052,.048,.003,.003)
   tube(dark,[[0,1.16,-.01],[.13,.824,-.048],[.19,.795,-.178],[.22,.661,-.267]],.006)
  })
 }
 round(black,.803,.359,-.012,.339,.664,.489,.021)
 for(let i=0;i<2;i++){
  box(accent,.803,.618-i*.062,.237,.284,.051,.016)
  box(dark,.803,.629-i*.062,.249,.24,.005,.004)
 }
 for(let i=0;i<31;i++)box(steel,.803,.108+i*.011,.236,.242,.003,.004)
 torus(blue,.809,.491,.238,.017,.002,0)
 // Ayrı tuşlar, fare, telefon ve kablo.
 place(-.142,.217,.081,()=>{
  round(dark,0,.802,0,.557,.03,.186,.009)
  const caps=k.mat(0xffffff,.7,{map:texture(1216,384,c=>{
   c.fillStyle='#15191b';c.fillRect(0,0,1216,384)
   c.textAlign='center';c.font='bold 28px Arial';c.fillStyle='#c8c6ae'
   const rows=['Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 Prt Del / * - +',
    '" 1 2 3 4 5 6 7 8 9 0 * - ← Ins 7 8 9 +','↹ Q W E R T Y U I O P Ğ Ü ↵ Pg 4 5 6 +',
    '⇪ A S D F G H J K L Ş İ , ↵ ↓ 1 2 3 E','⇧ < Z X C V B N M Ö Ç . ⇧ ↑ End 0 0 , E',
    'Ctrl ◆ Alt        Alt Gr ← ↓ →']
   rows.forEach((line,j)=>line.split(' ').forEach((key,i)=>c.fillText(key,i*64+30,j*64+38,54)))
  })})
  for(let j=0;j<6;j++)for(let i=0;i<19;i++){
   if(j===5&&i>3&&i<10)continue
   const space=i===3&&j===5
   box(i===0&&j===0?accent:black,(i-9+(space?3:0))*.028,.826,(j-2.5)*.029,space?.192:.025,.018,.025)
   if(!space){
    const key=new T.PlaneGeometry(.024,.024),uv=key.attributes.uv
    for(let n=0;n<4;n++)uv.setXY(n,(i+uv.getX(n))/19,(5-j+uv.getY(n))/6)
    add(key,caps,(i-9)*.028,.8353,(j-2.5)*.029,-pi/2)
   }
  }
 })
 box(dark,.449,.783,.191,.326,.005,.245)
 ball(accent,.427,.814,.203,.045,.029,.074)
 box(dark,.427,.841,.18,.003,.003,.072)
 ball(black,.427,.844,.168,.007,.005,.012)
 tube(dark,[[.385,.813,.178],[.426,.842,.193],[.469,.813,.178]],.0014)
 for(let i=0;i<3;i++)box(steel,.394,.832,.213+.006*i,.007,.001,.002)
 tube(black,[[.427,.813,.142],[.512,.792,-.024],[.758,.79,-.234],[.605,.786,-.396],[.639,.089,-.42],[.803,.047,-.225]],.003)
 // Kauçuk kılıfın içinde çizik cam, krom çerçeve ve ayrı yan tuşlar.
 place(-.679,.214,.345,()=>{
  contact(0,0,.147,.244,.781)
  round(black,0,.788,0,.096,.015,.179,.0074)
  round(steel,0,.793,0,.092,.008,.175,.0036)
  round(dark,0,.796,0,.089,.006,.172,.003)
  for(const z of [-.043,-.019])box(steel,-.048,.79,z,.002,.005,.019)
  box(steel,.048,.79,-.035,.002,.005,.025)
  for(let j=-4;j<=4;j++)ball(black,j*.0022,.7995,-.077,.00074)
  ball(steel,.026,.799,-.077,.0031,.00054,.0031)
  ball(black,.026,.7996,-.077,.0023,.00042,.0023)
  torus(steel,0,.799,.076,.0068,.00066)
  const incoming=texture(512,864,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,h)
   g.addColorStop(0,'#123335');g.addColorStop(.65,'#0b1821');g.addColorStop(1,'#314741')
   c.fillStyle=g;c.fillRect(0,0,w,h)
   c.fillStyle='#e6eee7';c.textAlign='center';c.font='25px Arial'
   c.fillText('SERVİS YOK                              03:07',256,43)
   c.font='28px Arial';c.fillText('GELEN ARAMA',256,161)
   c.font='bold 73px Georgia';c.fillText('Ev',256,258)
   c.font='31px Arial';c.fillText('Dahili   1957',256,316)
   for(const s of [-1,1]){
    c.save();c.translate(256+s*118,727);c.fillStyle=s>0?'#438956':'#973e33'
    c.beginPath();c.arc(0,0,57,0,7);c.fill()
    c.rotate(s>0?-.76:0);c.strokeStyle='#f0ebcf';c.lineCap='round';c.lineWidth=12
    c.beginPath();c.moveTo(-26,8);c.quadraticCurveTo(0,-13,26,8);c.stroke()
    for(const a of [-1,1]){c.beginPath();c.moveTo(a*25,6);c.lineTo(a*24,15);c.stroke()}
    c.restore()
   }
   c.strokeStyle='#adc5bc75';c.lineWidth=1.2
   for(let j=0;j<13;j++){
    c.beginPath();c.moveTo(484,5);c.lineTo(456-j*6,18+j*7);c.lineTo(495-j*j*1.4,23+j*12);c.stroke()
   }
  })
  k.phone=new T.MeshBasicMaterial({map:incoming})
  add(new T.PlaneGeometry(.081,.137),k.phone,0,.7995,0,-pi/2)
 })
 for(let j=0;j<2;j++){
  round(dark,.84,.826+j*.074,-.082,.306,.072,.213,.013)
  for(let n=0;n<5;n++)ball(n===4?blue:led,.747+n*.024,.829+j*.074,.026,.003)
 }
 for(const x of [.718,.956])tube(dark,[[x,.91,-.16],[x+.019,.991,-.176],[x+.034,1.163,-.192]],.008)
 for(let i=0;i<5;i++){
  const x=-1.088+i*.058
  box(i%2?ivory:accent,x,.952,-.138,.055,.341,.246)
  box(paint,x,1.027,-.011,.036,.139,.003)
  torus(dark,x,.849,-.013,.011,.002,0)
 }

 // Mantar panoya asılı sera baskıları.
 const cork=k.mat(0xb58b5e,.97,{map:texture(1024,512,(c,w,h)=>{
  c.fillStyle='#b58c5c';c.fillRect(0,0,w,h)
  let n=83
  const r=()=>(n=Math.imul(n,48271)>>>0)/4294967296
  for(let i=0;i<9000;i++){
   c.fillStyle=['#7c5631a0','#d3ab78a0','#96693da0','#4f341c90','#c29a68a0'][Math.floor(r()*5)]
   c.beginPath();c.ellipse(r()*w,r()*h,1+r()*4.5,1+r()*3,r()*3,0,7);c.fill()
  }
 })})
 box(cork,0,1.913,-.42,1.7,.815,.016)
 for(const s of [-1,1]){
  round(wood,0,1.913+s*.418,-.415,1.756,.036,.05,.006)
  round(wood,s*.86,1.913,-.415,.036,.8,.05,.006)
 }
 for(let i=0;i<6;i++){
  const x=-.643+i*.249,y=1.871+.141*Math.sin(i*4)
  box(ivory,x,y,-.387+i*.005,.27,.267,.005,.156*Math.sin(i))
  const face=art([archive,k.night,archive,k.tree,k.city,archive][i])
  add(new T.PlaneGeometry(.243,.196),face,x,y+.005,-.381+i*.005,0,0,.156*Math.sin(i))
  k.lathe([accent,k.brass,ivory][i%3],x,y+.112,-.386+i*.005,[[.0012,0],[.0012,.006],[.006,.007],[.0055,.01],[.0038,.013],[.0042,.018],[.0072,.021],[.007,.024],[0,.025]],pi/2,18)
 }
 // Döner koltuk. Eğri sırt kabuğu, çift dikişli döşeme ve amortisör.
 place(.751,1.047,-.51,()=>{
  block(0,0,.778,.76);contact(0,0,1.26,1.24)
  const hide=k.fabric.clone(),seam=k.enamel(0x94725a,.05,.74)
  hide.color.setHex(0x887268);hide.normalScale.set(.54,.54)
  for(let i=0;i<5;i++)place(0,0,i*2*pi/5,()=>{
   tube(steel,[[0,.166,0],[0,.139,.147],[0,.107,.292],[0,.088,.342]],.024)
   tube(black,[[0,.186,.03],[0,.162,.147],[0,.131,.292]],.006)
   for(const a of [-1,1]){
    add(new T.CylinderGeometry(.039,.039,.02,24),black,a*.016,.042,.35,0,0,pi/2)
    add(new T.CylinderGeometry(.017,.017,.002,24),steel,a*.027,.042,.35,0,0,pi/2)
   }
   round(dark,0,.085,.337,.071,.029,.058,.012)
  })
  k.lathe(steel,0,0,0,[[.041,.083],[.054,.164],[.043,.184],[.043,.221],[.025,.222],[.025,.39]])
  for(let i=0;i<7;i++)k.lathe(black,0,.219+.014*i,0,[[.042,0],[.049,.008],[.041,.014]])
  round(black,0,.388,0,.531,.074,.475,.034)
  tube(steel,[[0,.37,0],[.194,.362,0],[.297,.345,-.07]],.009)
  round(dark,.302,.346,-.077,.076,.026,.056,.011)
  round(hide,0,.468,-.012,.569,.146,.528,.072)
  for(const a of [-1,1]){
   tube(black,[[a*.155,.397,0],[a*.293,.431,0],[a*.325,.552,.031],[a*.309,.69,.032]],.024)
   round(hide,a*.309,.709,-.011,.079,.068,.409,.032)
   tube(seam,[[a*.278,.464,.143],[a*.272,.464,-.218],[a*.199,.464,-.272],[0,.464,-.272]],.0024,28)
   tube(steel,[[a*.16,.374,.148],[a*.19,.446,.253],[a*.188,.668,.345],[a*.147,.968,.385]],.018,24)
  }
  function back(x,y,z){return [x,y,z+.273+.168*(y-.56)-.94*x*x+.024*Math.sin(y*12)]}
  const panel=new T.BoxGeometry(.585,.679,.093,30,28,3),p=panel.attributes.position
  for(let i=0;i<p.count;i++){
   const y=p.getY(i)+.868,x=p.getX(i)*(1-.15*Math.pow(Math.abs(p.getY(i))/.34,6))
   p.setXYZ(i,...back(x,y,p.getZ(i)+.003*Math.cos(x*57)))
  }
  panel.computeVertexNormals();add(panel,hide)
  for(const s of [-1,1]){
   const path=Array.from({length:24},(_,i)=>back(s*.29*(1-.15*((i-11.5)/11.5)**6),.534+.67*i/23,0))
   tube(hide,path,.019,36)
   tube(seam,path.map(([x,y,z])=>[x*.977,y,z+.046]),.0027,36)
   for(const y of [.69,.94])ball(steel,s*.184,y,back(.184,y,.056)[2],.012,.012,.014)
  }
  for(const y of [.54,.754,.984,1.201]){
   const w=y<.55||y>1.19?.25:.282
   for(const s of [-1,1])tube(seam,Array.from({length:13},(_,j)=>back(w*(j-6)/6,y,s*.048)),.002,22)
  }
  round(black,0,.879,.394,.122,.368,.038,.019,.16)
  round(steel,0,.93,.418,.074,.041,.009,.004)
 })
}
