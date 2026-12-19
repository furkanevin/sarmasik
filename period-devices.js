import * as T from 'three'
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
 const {add,box,round,place,mat,torus,ball,tube,contact,dark,ivory,steel,brass,wood,trim,lit,art}=k
 const led=lit(1.56,.42,.048)
 const mesh=mat(0x564434,.94,{map:k.texture(256,256,c=>{
  c.fillStyle='#d8c5b0';c.fillRect(0,0,256,256)
  c.fillStyle='#211e16'
  for(let x=0;x<256;x+=4)for(let y=0;y<256;y+=4)c.fillRect(x,y,3,3)
 })})
 for(const s of [-1,1]){
  const x=s*.949
  contact(x,0,.57,.623,.76)
  round(wood,x,1.112,-.024,.354,.706,.416,.008)
  box(mesh,x,1.112,.188,.318,.67,.02)
  for(const [h,r] of [[1.00,.134],[1.294,.073]]){
   add(new T.CylinderGeometry(r,r,.021,48),dark,x,h,.204,pi/2)
   torus(steel,x,h,.218,r,.004,0)
   torus(trim,x,h,.218,r*.87,.007,0)
   ball(dark,x,h,.219,r*.39,r*.39,.031)
   for(let i=0;i<6;i++)ball(steel,x+r*.93*Math.cos(i*pi/3),h+r*.93*Math.sin(i*pi/3),.221,.004)
  }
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
 // Plak, yivler, mil, kol ve ağırlık.
 place(-.035,0,0,()=>{
  round(wood,0,.819,0,.684,.116,.483,.009)
  round(steel,0,.873,0,.654,.025,.464,.007)
  const disc=mat(0x171619,.27,{metalness:.46,envMap:k.patina.envMap})
  for(const [y,r,m] of [[.901,.199,steel],[.912,.197,dark],[.919,.19,disc]]){
   add(new T.CylinderGeometry(r,r,.012,80),m,-.067,y,0)
  }
  for(let i=0;i<22;i++)torus(dark,-.067,.925,0,.075+i*.005,.00067)
  add(new T.CircleGeometry(.064,48),art(album),-.067,.927,0,-pi/2)
  ball(steel,-.067,.936,0,.006,.018,.006)
  add(new T.CylinderGeometry(.038,.043,.074,28),dark,.224,.92,-.141)
  tube(steel,[[.25,.976,-.196],[.224,.977,-.141],[.127,.971,.027],[.065,.952,.065]],.006)
  round(dark,.068,.948,.073,.031,.021,.054,.004,0,-.83)
  box(brass,.054,.933,.085,.002,.012,.003)
  for(let i=0;i<3;i++)box(i===0?led:dark,.166+i*.045,.893,.178,.03,.014,.048)
  box(dark,.236,.892,.028,.028,.014,.161)
  box(steel,.236,.907,.016,.043,.017,.031)
  for(let n=-2;n<=2;n++)box(dark,n*.034,.818,.244,.023,.016,.012)
 },0)
 for(const [i,x] of [-.563,.583].entries()){
  place(x,-.116,i?-.27:.18,()=>{
   box(trim,0,.954,0,.376,.393,.031,0,0,-.188)
   add(new T.PlaneGeometry(.373,.383),art(i?back:album,.218),0,.958,.018,-.188)
   box(brass,0,.768,.055,.316,.022,.041)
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
  for(const r of [.041,.083])torus(brass,0,.585,.036,r,.003,pi/2+.152)
  for(let j=0;j<10;j++){
   const a=.16+j*.534
   torus(dark,.061*Math.cos(a),.586+.009*Math.sin(a),.036-.06*Math.sin(a),.012,.0024,pi/2+.152)
  }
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
 add(g,k.mat(0x67869b,.29,{map:signal,emissiveMap:signal,emissive:0x96d4ff,emissiveIntensity:.98,envMap:k.patina.envMap,envMapIntensity:.56}),0,1.07,.267)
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
 round(plastic,0,.283,.047,.637,.176,.425,.012)
 box(dark,0,.286,.263,.623,.141,.012)
 box(plastic,-.094,.303,.273,.366,.064,.009)
 box(dark,-.094,.282,.28,.33,.003,.006)
 add(new T.PlaneGeometry(.129,.032),label(k,'--:--','#7eeedc','#0a1713'),.18,.307,.275)
 for(let i=0;i<6;i++)box(steel,.084+.034*i,.245,.275,.024,.014,.009)
 for(const [j,title] of ['YAZLIK','DÜĞÜN','KASIM 94','BAYRAM'].entries()){
  place(.713,.04,.075*Math.sin(j*4),()=>{
   const y=.662+j*.044
   round(j===1?trim:dark,0,y,0,.296,.043,.166,.006)
   add(new T.PlaneGeometry(.23,.03),label(k,title,'#352f28','#d7cca5'),0,y,.085)
  })
 }
 // Seramik vazo ve ev telefonu.
 place(-.766,0,0,()=>k.accessories.vase(0,0),.637-.952*.55,.55)
 round(ivory,.726,.853,.066,.248,.075,.153,.021,.13)
 round(ivory,.656,.908,.079,.058,.041,.178,.014,.14)
 for(let i=0;i<3;i++)for(let n=0;n<4;n++)box(paint,.729+i*.033,.907-.005*n,.01+.033*n,.027,.012,.024)
 tube(dark,[[.649,.886,.165],[.58,.681,.224],[.583,.649,.161],[.595,.643,-.13]],.004)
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
 const screen=art(archive,.62);screen.emissive.setHex(0xa1f4ed)
 const pixels=texture(512,512,c=>{
  c.clearRect(0,0,512,512)
  c.fillStyle='#00152758';for(let i=0;i<512;i+=4)c.fillRect(0,i,512,1)
  c.fillStyle='#112323a3';c.fillRect(0,450,512,62)
  c.fillStyle='#cceadf';c.font='bold 22px monospace';c.fillText('KAMERA 03    /    SERA',23,488)
  c.fillStyle='#f27642';c.fillRect(476,470,15,15)
 })
 const overlay=new T.MeshBasicMaterial({map:pixels,transparent:true,depthWrite:false})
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
 tube(black,[[.427,.813,.142],[.512,.792,-.024],[.758,.79,-.234],[.605,.786,-.396],[.639,.089,-.42],[.803,.047,-.225]],.003)
 place(-.679,.214,.345,()=>{
  round(steel,0,.79,0,.087,.014,.166,.006)
  box(black,0,.798,0,.083,.003,.162)
  box(accent,0,.8,-.001,.076,.002,.132)
  torus(steel,0,.801,.072,.006,.0012)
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
 box(trim,0,1.913,-.444,1.74,.854,.051)
 box(wood,0,1.913,-.408,1.695,.817,.021)
 for(let i=0;i<6;i++){
  const x=-.643+i*.249,y=1.871+.141*Math.sin(i*4)
  box(ivory,x,y,-.387+i*.005,.27,.267,.005,.156*Math.sin(i))
  const face=art([archive,k.night,archive,k.tree,k.city,archive][i])
  add(new T.PlaneGeometry(.243,.196),face,x,y+.005,-.381+i*.005,0,0,.156*Math.sin(i))
  ball(accent,x,y+.104,-.371+i*.005,.012)
 }
 // Tekerlekli okuma koltuğu dışarı çekilmiş, orta geçiş açık.
 place(.972,.891,-.617,()=>{
  contact(0,0,1.08,1.01)
  for(let i=0;i<5;i++)place(0,0,i*2*pi/5,()=>{
   tube(dark,[[0,.153,0],[0,.12,.183],[0,.079,.315]],.026)
   ball(black,0,.05,.317,.035,.048,.047)
  })
  k.lathe(steel,0,0,0,[[.041,.082],[.051,.202],[.026,.221],[.025,.409]])
  round(black,0,.458,0,.557,.124,.498,.06)
  round(accent,0,.79,.231,.535,.677,.123,.061,.153)
  for(let j=-4;j<=4;j++)box(dark,.053*j,.808,.309,.014,.501,.013,0,0,.153)
  for(const s of [-1,1]){
   box(dark,s*.285,.546,0,.037,.31,.078)
   round(black,s*.285,.706,0,.067,.054,.352,.02)
  }
 })
 block(.972,.891,.643,.664)
}
