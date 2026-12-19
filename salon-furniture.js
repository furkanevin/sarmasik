import * as T from 'three'

const pi=Math.PI

// Ceviz kasalı lambalı radyo. Kadran boyasının altında sararmış bir skala var.
function radio(k){
 const {round,box,add,ball,torus,mat,texture,trim,oak,iron,brass,aged,ebony,rnd}=k
 const dial=texture(1024,140,(c,w,h)=>{
  const glow=c.createLinearGradient(0,0,w,0)
  for(const [p,color] of [[0,'#66330f'],[.28,'#d38436'],[.64,'#ffc164'],[1,'#7f400e']])glow.addColorStop(p,color)
  c.fillStyle=glow;c.fillRect(0,0,w,h)
  c.fillStyle='#43210b'
  for(let x=15;x<w-10;x+=6){
   const t=x%60===15?24:x%30===15?16:8
   c.fillRect(x,5,2,t);c.fillRect(x,h-5-t,2,t)
  }
  for(const y of [34,72,106])c.fillRect(8,y,w-16,1)
  c.font='bold 20px Georgia'
  c.fillText('ANKARA      •      VİYANA       •      SOFYA      •      PARİS      •      ROMA      •      BUDAPEŞTE',25,61)
  c.fillText('      LONDRA         •         İSTANBUL        •        ATİNA         •         PRAG        •        BERLİN',23,97)
  c.fillStyle='#ab2d18';c.fillRect(368,0,6,h)
 })
 const scale=mat(0xffc275,.25,{map:dial,emissive:0xffd998,emissiveMap:dial,emissiveIntensity:1.2})
 const grill=texture(512,192,(c,w,h)=>{
  c.fillStyle='#b59665';c.fillRect(0,0,w,h)
  for(let j=0;j<h;j+=4)for(let i=0;i<w;i+=5){
   c.fillStyle=rnd()>.6?'#4e3522':'#171410';c.fillRect(i+(j%8?.5:2),j,3,2)
  }
 })
 const weave=mat(0xd6af7c,.84,{map:grill,bumpMap:grill,bumpScale:.002})
 round(oak,0,.21,0,.746,.403,.281,.052)
 round(aged,0,.214,.12,.688,.356,.065,.03)
 round(ebony,0,.216,.134,.673,.343,.055,.023)
 round(weave,0,.276,.157,.629,.193,.024,.012)
 for(const y of [.186,.37])box(brass,0,y,.171,.624,.005,.006)
 for(let n=-3;n<=3;n++)box(trim,n*.076,.276,.171,.009,.183,.014)
 ball(brass,0,.276,.183,.06,.018,.004)
 add(new T.PlaneGeometry(.446,.061),scale,0,.127,.167)
 for(const y of [.091,.163])box(brass,0,y,.168,.474,.006,.01)
 for(const side of [-1,1]){
  const x=side*.27
  for(const [z,r,m] of [[.164,.045,brass],[.178,.04,ebony],[.196,.031,aged]]){
   add(new T.CylinderGeometry(r,r,.018,36),m,x,.113,z,pi/2)
  }
  torus(brass,x,.113,.206,.026,.002,0)
  box(ebony,x,.131,.207,.003,.013,.002,side*.26)
  box(iron,x,.01,0,.07,.02,.202)
 }
 for(let i=-3;i<=3;i++)round(i===1?aged:k.china,i*.043,.064,.175,.039,.025,.052,.004,i===1?-.14:.18)
}

function laceMap(texture){
 return texture(512,512,c=>{
  c.translate(256,256);c.lineWidth=3.7;c.strokeStyle='#ebd9ba';c.lineCap='round'
  for(let n=0;n<40;n++){
   c.rotate(pi/20)
   for(const r of [39,133,175,196,216]){
    c.beginPath();c.ellipse(0,r,r*.063,23,0,0,pi*2);c.stroke()
   }
   c.beginPath();c.moveTo(0,0);c.lineTo(0,211);c.stroke()
   if(n%2===0){c.beginPath();c.ellipse(0,86,11,46,0,0,pi*2);c.stroke()}
  }
  for(const r of [10,16,23,29,37,48,53,58,121,129,154,159,164,181,204,209]){
   c.beginPath();c.arc(0,0,r,0,2*pi);c.stroke()
  }
 })
}

export function furnishSalon(k){
 const {place,add,ball,box,tube,torus,round,lathe,block,contact,texture,mat,rnd,vine,
  oak,trim,cloth,velvet,china,blue,brass,aged,ebony,iron,rug,accessories}=k
 const cotton=mat(0xfdeacf,.94,{map:laceMap(texture),alphaTest:.4,side:T.DoubleSide})
 const pages=mat(0xc9b78e)
 const teaLiquid=mat(0x471806,.8,{metalness:.15})
 const letter=mat(0x928469,.96,{map:texture(600,424,c=>{
  c.fillStyle='#eddbbd';c.fillRect(0,0,600,424)
  c.fillStyle='#301f12';c.font='italic 28px Georgia'
  c.fillText('Sevgili kardeşim,',48,67)
  c.font='bold italic 24px Georgia'
  const lines=['Dün akşam radyoda bizim şarkımız çaldı.','Annem her zamanki gibi sana da çay koydu.',
   'Kimse fincanı kaldırmaya kıyamadı.','Bu yaz eve gel.']
  lines.forEach((line,i)=>c.fillText(line,50,134+44*i,500))
  c.lineWidth=5;c.strokeStyle='#9b4b203a'
  c.beginPath();c.arc(455,340,88,0,2*pi);c.stroke()
  c.fillStyle='#704a292a';c.fillRect(298,0,3,424)
 })})
 const spines=[0x542e23,0x313b2a,0x714529,0x262632,0x722825].map(c=>mat(c))
 function books(x,y,z,n){
  for(let i=0;i<n;i++){
   const h=.19+rnd()*.097,w=.033+rnd()*.032
   box(spines[i%spines.length],x+w/2,y+h/2,z,w,h,.167)
   box(pages,x+w/2,y+h-.002,z-.004,w-.007,.005,.147)
   for(const f of [.07,.12,.76,.89])box(aged,x+w/2,y+h*f,z+.085,w-.005,.003,.002)
   x+=w+.002
  }
 }
 function doily(x,y,z,size){
  add(new T.PlaneGeometry(size,size),cotton,x,y+.002,z,-pi/2)
 }
 function tea(x,y,z){
  lathe(china,x,y,z,[[0,0],[.056,.003],[.078,.014],[.076,.018],[.052,.011],[0,.009]])
  torus(brass,x,y+.018,z,.074,.0016)
  lathe(china,x,y,z,[[0,.009],[.026,.01],[.027,.02],[.044,.048],[.047,.078],[.043,.078],[.039,.045],[0,.021]])
  torus(blue,x,y+.06,z,.045,.004)
  torus(brass,x,y+.079,z,.045,.0015)
  torus(china,x+.048,y+.047,z,.021,.005,0)
  add(new T.CircleGeometry(.042,32),teaLiquid,x,y+.068,z,-pi/2)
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
  ball(aged,x,y,z+.027,.037,.026,.009)
  ball(brass,x,y,z+.052,.02,.016,.021)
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
  place(-.108,0,-.064,()=>radio(k),.917)
  books(-.84,.911,-.04,5)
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
  tea(-.103,.478,.102);tea(.118,.478,-.09)
  for(let i=0;i<3;i++){
   box(pages,.013,.476+i*.005,-.372,.278,.003,.192,0,.13*i-.08)
  }
  add(new T.PlaneGeometry(.277,.191),letter,.013,.489,-.372,-pi/2,.18)
  lathe(blue,.094,.471,.359,[[0,0],[.064,0],[.096,.056],[.085,.114],[.05,.15],[.036,.209],[.04,.222],[0,.222]])
  torus(brass,.094,.693,.359,.041,.004)
  tube(blue,[[.171,.59,.36],[.232,.637,.36],[.213,.505,.36],[.17,.522,.36]],.011)
  tube(blue,[[.043,.525,.36],[-.014,.539,.36],[-.056,.625,.36],[-.102,.656,.36]],.018)
  ball(brass,.094,.711,.359,.017)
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
  books(-.818,.74,0,15);books(.185,.74,0,10)
  books(-.802,1.11,0,6);books(.474,1.11,0,6)
  for(const x of [-.59,-.235,.16,.548]){
   add(new T.CylinderGeometry(.152,.143,.021,36),china,x,1.657,-.028,pi*.415)
   for(const r of [.134,.087])torus(blue,x,1.659,-.014,r,.005,pi*-.085)
   ball(blue,x,1.66,-.007,.043,.043,.009)
   tea(x,1.5,.12)
  }
  for(let i=-1;i<=1;i++)tea(i*.2,1.114,.067)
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
