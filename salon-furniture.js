import {porcelain} from './salon-porcelain.js'
import * as T from 'three'

const pi=Math.PI

// Ceviz kasalı lambalı radyo. Kadran boyasının altında sararmış bir skala var.
function radio(k){
 const {round,box,add,ball,torus,mat,texture,trim,oak,iron,brass,aged,ebony,rnd}=k
 const dial=texture(1152,156,(c,w,h)=>{
  const glow=c.createLinearGradient(0,0,w,0)
  for(const [p,color] of [[0,'#27170f'],[.08,'#6e3719'],[.36,'#2e211d'],[.85,'#452c1b'],[.97,'#8e4f1b'],[1,'#211814']])glow.addColorStop(p,color)
  c.fillStyle=glow;c.fillRect(0,0,w,h)
  c.fillStyle='#ebbe74'
  for(let x=21;x<w-17;x+=6){
   const t=x%60===21?18:x%30===21?12:6
   c.fillRect(x,6,1.5,t);c.fillRect(x,h-6-t,1.5,t)
  }
  for(const y of [30,78,126])c.fillRect(20,y,w-40,2)
  c.textAlign='center'
  for(let i=0;i<10;i++){
   c.font='bold 14px Georgia';c.fillText(550+i*100,71+i*112,24)
   c.fillText(49+i*2,71+i*112,149)
  }
  c.font='bold 28px Georgia'
  c.fillStyle='#ffe296'
  c.fillText('ANKARA     •     VİYANA     •     SOFYA     •     PARİS     •     ROMA     •     İZMİR',w/2,64,w-64)
  c.fillStyle='#b6d0b0'
  c.fillText('LONDRA      •      İSTANBUL      •      ATİNA      •      PRAG      •      BERLİN',w/2,112,w-64)
  c.fillStyle='#ed572b';c.fillRect(492,0,7,h)
  c.fillStyle='#ffbe71';c.fillRect(493,0,2,h)
 })
 const scale=mat(0xa68c60,.31,{map:dial,emissive:0xffe6b9,emissiveMap:dial,emissiveIntensity:1.12,envMap:k.patina.envMap,envMapIntensity:.28})
 const grill=texture(1024,320,(c,w,h)=>{
  c.fillStyle='#493121';c.fillRect(0,0,w,h)
  for(let j=0;j<h;j+=4)for(let i=0;i<w;i+=7){
   const shift=(j%8?3:0),v=Math.sin((i+Math.abs((j%48)-24))*.14)
   c.fillStyle=v<-.25?'#8c663c':rnd()>.32?'#d6ae70':'#c19759'
   c.fillRect(i+shift,j,5.5,3)
   c.fillStyle='#39251392';c.fillRect(i+shift,j+2,5,1)
  }
  for(const x of [272,752]){
   const g=c.createRadialGradient(x,165,10,x,165,169)
   g.addColorStop(0,'#160a0266');g.addColorStop(.81,'#170d0657');g.addColorStop(1,'#37210e00')
   c.fillStyle=g;c.fillRect(x-170,0,340,320)
  }
 })
 const enamel=mat(0x281b13,.32,{...k.patina,normalScale:new T.Vector2(.045,.045),envMapIntensity:.48})
 const ivory=mat(0xbd995d,.4,{...k.patina,normalScale:new T.Vector2(.07,.07)})
 const insignia=texture(384,112,c=>{
  c.fillStyle='#432412';c.fillRect(0,0,384,112)
  c.font='italic bold 80px Georgia';c.textAlign='center';c.fillStyle='#ffde88';c.fillText('Lâle',192,78)
  c.strokeStyle='#f3c367';c.lineWidth=5;c.beginPath();c.ellipse(192,56,182,51,0,0,7);c.stroke()
 })
 const weave=mat(0xd6af7c,.84,{map:grill,bumpMap:grill,bumpScale:.002})
 round(oak,0,.21,0,.746,.403,.281,.052)
 round(aged,0,.214,.12,.688,.356,.065,.03)
 round(ebony,0,.216,.134,.673,.343,.055,.023)
 round(weave,0,.276,.157,.629,.193,.024,.012)
 for(const y of [.186,.37])box(brass,0,y,.171,.624,.005,.006)
 for(let n=-3;n<=3;n++){
  round(trim,n*.076,.276,.171,.008,.183,.014,.003)
  box(aged,n*.076,.276,.179,.002,.18,.002)
 }
 for(const side of [-1,1]){
  for(let j=0;j<3;j++)box(brass,side*(.129-j*.014),.279-j*.006,.181,.128-j*.023,.0028,.004)
 }
 ball(brass,0,.276,.184,.067,.023,.005)
 const badge=new T.CircleGeometry(1,48).scale(.063,.019,1)
 add(badge,mat(0xffffff,.34,{map:insignia}),0,.276,.19)
 // Tüplü radyonun istasyon ayar gözü ve bakır çerçevesi.
 const eye=mat(0x193f38,.27,{emissive:0x3a9c75,emissiveIntensity:.48})
 ball(eye,-.265,.31,.18,.023,.023,.009)
 torus(aged,-.265,.31,.181,.026,.004,0)
 ball(ebony,-.265,.31,.189,.01,.01,.003)
 box(ebony,-.265,.325,.189,.005,.017,.002)
 add(new T.PlaneGeometry(.446,.061),scale,0,.127,.167)
 for(const y of [.091,.163])box(brass,0,y,.168,.474,.006,.01)
 for(const side of [-1,1]){
  const x=side*.27
  for(const [z,r,m] of [[.164,.045,brass],[.178,.04,ebony],[.196,.031,aged]]){
   add(new T.CylinderGeometry(r,r,.018,36),m,x,.113,z,pi/2)
  }
  torus(brass,x,.113,.206,.026,.002,0)
  for(let j=0;j<28;j++){
   const a=j*pi/14
   box(aged,x+.039*Math.cos(a),.113+.039*Math.sin(a),.185,.003,.003,.022,a)
  }
  ball(enamel,x,.113,.203,.023,.023,.007)
  box(brass,x,.131,.211,.002,.012,.002,side*.26)
  box(iron,x,.01,0,.07,.02,.202)
 }
 round(aged,0,.057,.156,.354,.043,.044,.01)
 round(ebony,0,.058,.174,.336,.038,.027,.007)
 for(let i=-3;i<=3;i++){
  round(i===1?enamel:ivory,i*.043,.061,.192,.039,.023,.052,.006,i===1?-.14:.18)
  box(aged,i*.043,.061,.217,.02,.0015,.002)
 }
}

export function furnishSalon(k){
 const {place,add,ball,box,tube,torus,round,lathe,block,contact,texture,mat,rnd,vine,
  oak,trim,cloth,velvet,china,blue,brass,aged,ebony,iron,rug,accessories}=k
 const {cup,pot,dish}=porcelain(k)
 const cotton=mat(0xc7bca1,.96,{map:k.laceMap,bumpMap:k.laceMap,bumpScale:.0015,alphaTest:.32,side:T.DoubleSide})
 const pages=mat(0xc9b78e)
 const note=texture(600,832)
 k.stationery.then(stock=>{
  const c=note.image.getContext('2d')
  c.drawImage(stock,0,0,600,832)
  c.fillStyle='#fff8da60';c.fillRect(0,0,600,832)
  c.fillStyle='#342318';c.font='bold 37px "Segoe Print", Georgia'
  c.rotate(-.02);c.fillText('Sevgili kardeşim,',56,126)
  c.font='bold 31px "Segoe Print", Georgia'
  const lines=['Dün akşam radyoda bizim','şarkımız çaldı. Annem her','zamanki gibi sana da çay','koydu. Kimse fincanı','kaldırmaya kıyamadı.','','Bu yaz eve gel.']
  lines.forEach((line,i)=>c.fillText(line,55,219+59*i,480))
  c.lineWidth=5;c.strokeStyle='#7c330845'
  c.beginPath();c.arc(435,678,112,0,2*pi);c.stroke()
  note.needsUpdate=true
 })
 const letter=mat(0xa59683,.96,{map:note,bumpMap:note,bumpScale:.0005})
 const books=k.books
 function doily(x,y,z,size){
  add(new T.PlaneGeometry(size,size),cotton,x,y+.002,z,-pi/2)
 }
 function turnedLeg(x,z,y){
  lathe(oak,x,0,z,[[.028,0],[.035,.018],[.029,.054],[.022,y*.53],[.036,y*.7],[.039,y*.83],[.029,y*.91],[.037,y]],0,16)
  torus(aged,x,.023,z,.034,.003)
 }
 function drawers(x,y,z,w,h){
  box(oak,x,y,z,w,h,.044)
  for(let sign of [-1,1]){
   box(trim,x+sign*(w/2-.024),y,z+.023,.026,h-.023,.018)
   box(trim,x,y+sign*(h/2-.02),z+.024,w-.035,.023,.018)
  }
  ball(aged,x,y,z+.027,.05,.024,.009)
  for(const side of [-1,1]){
   const a=x+side*.033
   ball(brass,a,y,z+.036,.006,.006,.002)
   box(ebony,a,y,z+.038,.008,.001,.001,side*.5)
  }
  lathe(aged,x,y,z+.034,[[.021,0],[.014,.007],[.011,.017],[.018,.023],[.021,.027],[0,.032]],pi/2)
  torus(brass,x,y,z+.062,.019,.002,0)
  ball(brass,x,y,z+.063,.017,.017,.006)
 }
 // Radyo konsolu. Önünde, karta bakılabilecek kadar boşluk bırakılır.
 place(.44,-3.236,0,()=>{
  block(0,0,1.94,.56);contact(0,0,2.85,1.22)
  for(const x of [-.8,.8])for(const z of [-.192,.192])turnedLeg(x,z,.243)
  box(oak,0,.532,0,1.816,.606,.48)
  for(const y of [.244,.821])box(trim,0,y,0,1.86,.055,.511)
  round(oak,0,.877,0,1.94,.068,.562,.015)
  box(aged,0,.85,.272,1.89,.006,.008)
  for(const side of [-1,1]){
   drawers(.604*side,.53,.244,.559,.504)
   for(let i=-3;i<=3;i++)box(trim,.604*side+i*.052,.531,.268,.012,.372,.007)
  }
  for(let j=0;j<3;j++)drawers(0,.354+j*.175,.25,.602,.159)
  doily(-.1,.912,0,.573)
  contact(-.108,.036,1.04,.392,.915)
  contact(.644,.01,.287,.249,.915)
  place(-.108,0,-.064,()=>radio(k),.917)
  books(-.84,.911,.063,.285)
  place(.644,.01,0,()=>accessories.vase(0,0),.911-.953*.67,.67)
  doily(.644,.912,0,.354)
 })

 // Ahşap çıtalı, kumaş kaplı kanepe ve aynı takımın tek kişilik koltuğu.
 function sofa(w,n){
  const a=w/2-.123
  contact(0,0,w*1.48,1.46)
  for(const x of [-a,a])for(const z of [-.274,.278])turnedLeg(x,z,.26)
  round(trim,0,.213,0,w-.09,.183,.792,.04)
  round(cloth,0,.294,.018,w-.048,.145,.802,.059)
  round(oak,0,.646,-.329,w-.038,.788,.172,.075,-.118)
  round(cloth,0,.658,-.235,w-.104,.752,.224,.102,-.118)
  for(let j=0;j<n;j++){
   const dx=(w-.358)/n
   const x=(j-(n-1)*.5)*dx
   round(cloth,x,.417,.079,dx-.007,.165,.675,.072)
   tube(aged,[[x-dx*.48,.415,.358],[x-dx*.396,.415,.416],[x,.415,.418],[x+dx*.396,.415,.416],[x+dx*.48,.415,.358]],.003)
   for(const y of [.624,.821])for(const side of [-1,1]){
    ball(aged,x+side*dx*.22,y,-.124-(y-.656)*.118,.016,.016,.013)
   }
  }
  for(const s of [-1,1]){
   round(cloth,s*a,.476,0,.217,.378,.8,.087)
   round(oak,s*a,.673,-.007,.179,.054,.822,.026)
   for(const z of [-.26,.312])lathe(trim,s*a,.289,z,[[.034,0],[.036,.027],[.022,.063],[.03,.262],[.044,.346],[.04,.38]])
  }
  round(velvet,-a+.266,.68,-.013,.427,.425,.147,.072,-.26,.08,.146)
 }
 place(-2.934,0,pi/2,()=>{
  block(0,0,2.34,.822);sofa(2.34,3)
 })
 place(2.85,1.74,-1.89,()=>sofa(1.03,1))
 block(2.85,1.74,1.01,1.22)
 // Sehpa ve altın yaldızlı fincanlar.
 place(-1.57,.04,.05,()=>{
  block(0,0,.644,1.12)
  contact(0,0,1.14,1.64,.019)
  for(const x of [-.23,.23])for(const z of [-.44,.44])turnedLeg(x,z,.434)
  box(trim,0,.365,0,.516,.077,.983)
  round(oak,0,.442,0,.644,.058,1.12,.026)
  doily(0,.473,0,.588)
  cup(-.103,.476,.102,true,2.24);cup(.118,.476,-.09,true,-.64)
  const silver=mat(0xc3b9a3,.28,{metalness:.78,...k.patina,envMapIntensity:.9,normalScale:new T.Vector2(.035,.035)})
  place(.086,.089,-.41,()=>{
   ball(silver,0,.481,-.048,.015,.003,.023)
   tube(silver,[[0,.481,-.034],[0,.482,-.011],[0,.481,.052],[0,.481,.091]],.0026)
   ball(silver,0,.481,.083,.005,.0026,.023)
  })
  contact(.01,-.364,.46,.32,.472)
  for(let i=0;i<3;i++){
   box(pages,.013,.476+i*.005,-.372,.278,.003,.192,0,.13*i-.08)
  }
  add(new T.PlaneGeometry(.191,.277),letter,.013,.489,-.372,-pi/2,pi/2+.18)
  place(.084,.357,-.55,()=>pot(0,.471,0))
 })
 // Halının saçakları tek çizimde birleştirilir.
 place(.012,0,-.021,()=>{
  add(new T.PlaneGeometry(2.85,3.78),rug,0,.012,0,-pi/2)
  for(let j=0;j<136;j++)for(const sign of [-1,1]){
   box(pages,-1.4+j*.0207,.009,sign*1.913,.006+rnd()*.006,.004,.057+rnd()*.071,0,.1-rnd()*.2)
  }
 })

 // Alçak vitrin, tabak dizisi, duvar resimleri ve bir okuma lambası.
 place(3.296,-2.117,-pi/2,()=>{
  block(0,0,1.89,.444);contact(0,0,2.47,1.03)
  box(trim,0,1.064,-.175,1.818,1.998,.055)
  for(const side of [-1,1])box(oak,side*.902,1.046,.015,.089,2.062,.437)
  for(const y of [.11,.71,1.08,1.47,1.86,2.037])box(oak,0,y,0,1.86,.056,.47)
  box(trim,0,2.099,0,1.949,.093,.512)
  for(let i=-1;i<=1;i++)drawers(i*.566,.419,.178,.55,.54)
  books(-.818,.738,.118,.744);books(.122,.738,.152,.67)
  books(-.802,1.108,.126,.416);books(.436,1.108,.142,.36)
  for(const [i,x] of [-.64,-.252,.211,.614].entries()){
   dish(x,1.639,-.046,.151,pi*.415,[.32,-.4,.1,-.05][i])
   for(const s of [-1,1])box(aged,x+s*.061,1.515,.014,.013,.043,.015)
  }
  cup(-.602,1.498,.125,false,2.9);cup(.251,1.498,.122,false,.23)
  cup(-.207,1.108,.08,false,2.54);cup(.163,1.108,.104,false,.57)
  for(let n=0;n<4;n++)dish(.319,1.108+.012*n,-.012,.076,0,.31*n)
  for(const x of [-.86,.86,0])box(trim,x,1.366,.218,.047,1.326,.047)
  vine(.816,2.499,.178,-.21,-1.518,.174,.016)
 })
 place(-2.874,1.906,0,()=>{
  block(0,0,.88,.885);contact(0,0,1.26,1.15)
  accessories.tableLamp(0,0)
 })
 place(0,3.6,pi,()=>{
  accessories.plate(-1.843,1.638,.768,.97,437148,3)
  accessories.plate(2.021,1.662,.74,.989,436703,2)
  place(-2.129,.445,0,()=>{
   block(0,0,1.26,.627);contact(0,0,2,1.2)
   for(let i=0;i<2;i++){
    const w=i?.92:1.237,h=.296,y=.154+i*.305
    round(k.trim,0,y,0,w,h,.567,.037)
    box(ebony,0,y+.046,.286,w-.03,.01,.006)
    for(const s of [-1,1]){
     box(ebony,s*w*.31,y,0,.054,h+.01,.576)
     box(brass,s*w*.244,y+.046,.289,.067,.082,.009)
    }
    tube(aged,[[-.109,y,.282],[-.086,y,.344],[.086,y,.344],[.109,y,.282]],.012)
   }
  })
 })
 place(3.60,0,-pi/2,()=>accessories.plate(-1.79,1.623,.677,.798,441933,1))
}
