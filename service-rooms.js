import * as T from 'three'
const pi=Math.PI

export function services(k,scene){
 const {start,flush,place,box,add,tube,round,cyl,torus,ball,block,lathe,contact,pipe,feet,shade,flue,poster,jar,sign,vine,point,
  iron,nickel,gold,red,ivory,dark,wood,trim,enamel,copper,cold,warm}=k
 // Kalıntılar kapı eksenini kesmez. İki arabanın alt rafı ve kilitli tekerleri ortak.
 function cart(x,z,angle,medical){
  start(()=>place(x,z,angle,()=>{
   const paint=medical?ivory:iron
   block(0,0,1.02,.692);contact(0,0,1.58,1.12)
   for(const a of [-1,1])for(const b of [-1,1]){
    const u=a*.405,v=b*.231
    cyl(nickel,u,.523,v,.017,.846)
    ball(paint,u,.947,v,.02)
    round(nickel,u,.12,v,.05,.078,.032,.008)
    cyl(dark,u,.058,v,.055,.048,0,Math.PI/2)
    cyl(nickel,u,.058,v,.021,.053,0,Math.PI/2)
   }
   for(const y of [.228,.829]){
    round(paint,0,y,0,.864,.04,.524,.011)
    for(const b of [-1,1]){
     box(paint,0,y+.042,b*.249,.851,.05,.018)
     box(paint,b*.42,y+.042,0,.016,.05,.513)
    }
   }
   for(const s of [-1,1]){
    tube(nickel,[[s*.402,.915,.229],[s*.469,1.021,.219],[s*.488,1.022,0],[s*.469,1.021,-.219],[s*.402,.915,-.229]],.013,24)
    round(wood,.19*s,.329,-.02,.34,.15,.381,.011)
    box(trim,.19*s,.393,-.02,.351,.039,.39)
    box(ivory,.19*s,.331,.177,.124,.055,.006)
   }
   if(medical){
    for(let j=0;j<4;j++)jar(-.31+j*.135,.85,-.139,.77+j*.06)
    round(nickel,.224,.869,.018,.276,.027,.325,.011)
    for(let i=0;i<3;i++){
     cyl(ivory,.183+i*.043,.926,.016,.037,.121,0,pi/2)
     torus(trim,.183+i*.043,.963,.016,.014,.002)
    }
    for(const s of [-1,1])tube(nickel,[[-.064,.872,.178],[-.135,.879,.153+s*.01],[-.32,.867,.075+s*.022]],.004)
   }else{
    // Taşınabilir kayıt cihazı, makaralar ve kadran.
    round(wood,-.076,.912,-.023,.568,.124,.366,.012)
    round(iron,-.076,.977,-.023,.539,.015,.352,.007)
    for(const u of [-.21,.047]){
     cyl(dark,u,.998,-.053,.11,.023)
     cyl(nickel,u,1.013,-.053,.114,.008)
     cyl(gold,u,1.022,-.053,.019,.026)
     for(let j=0;j<3;j++){
      const a=j*2*pi/3
      cyl(iron,u+.066*Math.cos(a),1.018,-.053+.066*Math.sin(a),.03,.003)
     }
    }
    for(let i=0;i<6;i++)round(i?ivory:red,-.264+i*.051,.995,.108,.044,.018,.061,.004)
    cyl(gold,.134,.998,.111,.024,.042)
    for(let i=0;i<5;i++)box(i===2?red:trim,.265+i*.022,.966,-.012,.019,.232,.19)
   }
  }))
  flush(medical?'Pansuman arabası':'Kayıt arabası')
 }
 cart(-1.24,-8.37,-.18,false)
 cart(6.43,-1.44,.32,true)
 const leaf=new T.Group()
 leaf.position.set(8.785,0,0);scene.add(leaf)
 // Atölyede el aletleri ve gölgeleri duvardaki gerçek askılarda.
 start(()=>{
  shade(7.29,2.52,-8.96,.362)
  point(0xffbf78,5.1,9.92,1.92,-8.93,3.68)
  point(0xffcf87,2.41,10.09,1.98,-11.308,2.29)
  for(const z of [-11.41,-9.61,-7.81,-6.01])box(trim,7.4,2.91,z,7.2,.18,.143)
  for(const x of [5.04,5.18])pipe(copper,x,2.765,-8.86,7.2,.046,'z')
  place(11,-8.9,-pi/2,()=>{
   block(0,.475,3,.95);feet(0,.475,3,.95,.86)
   for(let j=-2;j<=2;j++)box(wood,0,.856,.475+j*.19,3,.088,.189)
   for(const s of [-1,1])box(trim,0,.731,.475+s*.384,2.95,.168,.076)
   box(trim,0,.214,.47,2.91,.061,.816)
   for(let i=0;i<3;i++){
    const x=-.937+i*.937
    box(wood,x,.686,.882,.906,.208,.077)
    tube(iron,[[x-.108,.69,.91],[x-.089,.676,.97],[x+.09,.676,.97],[x+.108,.69,.91]],.011)
    for(const s of [-1,1])ball(gold,x+s*.108,.69,.927,.017)
    box(trim,x,.41,.45,.65,.326,.61)
    for(let j=0;j<3;j++)box(wood,x,.302+j*.111,.764,.668,.099,.028)
    for(const s of [-1,1])box(iron,x+s*.265,.413,.785,.053,.322,.017)
   }
   box(trim,0,1.744,.042,2.922,1.31,.08)
   for(let j=-4;j<=4;j++)box(wood,0,1.741+j*.143,.091,2.898,.139,.034)
   for(const s of [-1,1])box(iron,s*1.411,1.742,.114,.044,1.29,.027)
   box(iron,0,2.073,.112,2.84,.036,.044)
   // Sac testere, dişleri ve delikli ceviz sapı.
   place(.038,.156,0,()=>{
    const saw=new T.Shape()
    saw.moveTo(-.533,0);saw.lineTo(.322,0);saw.lineTo(.32,-.136)
    for(let j=0;j<=52;j++)saw.lineTo(.314-j*.016,-.135+.00173*j+.011*(j%2))
    saw.closePath()
    add(new T.ShapeGeometry(saw),nickel,0,1.883,0)
    tube(trim,[[.297,1.896,0],[.506,1.893,0],[.454,1.735,0],[.321,1.759,0],[.294,1.871,0]],.031,32)
    for(const x of [-.492,.317])cyl(gold,x,1.859,.007,.012,.084,pi/2)
   })
   contact(0,.55,1.117,.791,.903)
   contact(1.02,.696,.804,.451,.903)
   for(let i=0;i<5;i++){
    const x=-1.245+i*.158,r=.048-i*.004
    torus(nickel,x,2.049,.157,r,.011,0)
    cyl(gold,x,2.076,.157,.012,.112,pi/2)
    round(nickel,x,1.832+i*.021,.157,.034,.384-i*.041,.02,.009)
    add(new T.TorusGeometry(r,.014,8,24,4.45),nickel,x,1.618+i*.042,.157,0,0,-.66)
   }
   for(let j=0;j<3;j++){
    const x=.758+j*.237
    round(wood,x,1.812,.16,.047,.483,.047,.018,0,0,.09)
    round(iron,x-.016,2.052,.16,.202,.069+j*.016,.079,.01)
    box(gold,x+.017,1.665,.16,.052,.02,.052)
   }
   box(wood,-.032,2.336,.173,2.92,.057,.331)
   for(let i=0;i<8;i++)jar(-1.129+.285*i,2.366,.19,.87+.32*(i%3),i%2?copper:trim)
   for(let j=0;j<3;j++)jar(.835+.19*j,.902,.243,1.28+j*.13)
   // Mengene, dişli mil, yanaklar ve sürgü kolu.
   place(1.03,.706,0,()=>{
    cyl(iron,0,.922,0,.175,.041)
    round(enamel,0,.996,0,.245,.14,.309,.022)
    for(const z of [-.1,.111]){
     box(enamel,0,1.075,z,.21,.14,.068)
     box(nickel,0,1.148,z,.226,.039,.077)
    }
    cyl(nickel,0,1,.206,.031,.192,pi/2)
    rod(0,1,.284)
   })
   shade(0,2.202,.629,.223,iron)
   pipe(copper,-2.6,1.47,.061,2.94,.046)
   box(iron,-2.6,2.245,.11,.46,.231,.16)
   cyl(warm,-2.6,2.222,.217,.043,.348,0,pi/2)
   for(const s of [-1,1])box(nickel,-2.6+s*.188,2.224,.208,.043,.122,.126)
   for(const y of [.51,1.275,1.535,2.45])cyl(iron,-2.6,y,.06,.078,.042)
   poster(0,2.608,1.655,1.076,1.304)
  })
  place(3.8,-10.74,pi/2,()=>{
   poster(2,0,1.885,1.385,1.137)
   block(0,.33,2.02,.655);feet(0,.33,2.02,.61,.88)
   for(const y of [.228,.557,.881])box(wood,0,y,.33,2.052,.056,.609)
   for(let i=0;i<5;i++)jar(-.642+i*.29,.909,.274,1.238+i*.19,i%2?enamel:trim)
   for(let i=0;i<7;i++)cyl(i%2?copper:wood,-.773+i*.248,.398,.313,.111,.279)
  })
  place(6.02,-5.26,pi,()=>{poster(3,0,1.616,1.501,1.046);vine(-1.294,2.75,.19,.442,-1.932,.018,.017)})
  place(9.58,-12.46,0,()=>poster(2,0,1.76,1.193,.961))
 })
 flush('Atölye')
 function rod(x,y,z){
  cyl(nickel,x,y,z,.007,.276,0,-.57)
  for(const s of [-1,1])ball(iron,x+.071*s,y+.114*s,z,.016)
 }

 // Revirdeki dolap kapağı bütün süsleriyle tek menteşede dönüyor.
 start(()=>{
  flue(7.23,-1.47,1.61)
  flue(6.351,1.46,1.32)
  point(0xb8e2dc,3.75,5.72,2.21,-3.48,2.94)
  point(0xffc588,2.25,6.32,1.72,1.97,2.81)
  place(10,-.5,-pi/2,()=>{
   block(0,.6,1,1.2);contact(0,.62,1.53,1.86)
   box(enamel,0,1.08,.026,.99,2.16,.048)
   for(const s of [-1,1]){
    box(enamel,s*.479,1.09,.609,.042,2.127,1.186)
    box(nickel,s*.46,1.082,1.197,.053,2.121,.026)
    box(enamel,0,1.08+s*1.034,.592,1.023,.081,1.203)
   }
   box(iron,0,1.82,.348,.943,.034,.62)
   for(let i=0;i<4;i++)jar(-.33+.185*i,1.838,.42,.875)
   box(nickel,0,1.672,.497,.935,.033,.037)
   // Kanca ve askı kartın üstündedir.
   tube(wood,[[-.273,1.48,.472],[.028,1.619,.472],[.31,1.48,.472]],.015)
   tube(nickel,[[.03,1.6,.472],[.03,1.66,.482],[.03,1.705,.517],[.03,1.664,.54]],.004)
  })
  place(5.6,-4.25,0,()=>{
   block(0,0,1.37,.747);feet(0,0,1.37,.747,.764,ivory)
   round(ivory,0,.765,0,1.39,.07,.762,.019)
   round(nickel,0,.269,0,1.251,.037,.652,.013)
   for(const s of [-1,1]){
    box(ivory,s*.318,.648,.286,.616,.172,.06)
    box(nickel,s*.318,.642,.347,.157,.021,.045)
   }
   for(let i=0;i<5;i++)jar(-.497+i*.156,.804,-.218,.994+.238*(i%3),i%2?copper:trim)
   round(nickel,0,.818,.034,.533,.035,.293,.013)
   box(ivory,0,.838,.034,.505,.007,.264)
   for(const s of [-1,1])box(red,.394,.807,.126,s>0?.102:.026,.012,s>0?.026:.102)
   // Cam şırınga, piston, ölçek ve koruyucu kapak.
   place(.021,.044,.24,()=>{
    cyl(nickel,0,.869,0,.021,.226,0,pi/2)
    cyl(iron,-.131,.869,0,.009,.084,0,pi/2)
    cyl(nickel,-.175,.869,0,.029,.007,0,pi/2)
    cyl(red,.158,.869,0,.009,.102,0,pi/2)
    for(let j=-9;j<=9;j++)box(dark,j*.01,.89,0,.0017,.002,j%5?.011:.029)
   })
   for(const x of [-.47,-.376]){
    cyl(ivory,x,.851,.041,.045,.179,pi/2)
    cyl(trim,x,.851,.132,.015,.006,pi/2)
    for(let i=0;i<5;i++)torus(nickel,x,.851,.132,.018+.006*i,.0009,0)
    for(let i=-6;i<=6;i++)torus(ivory,x,.851,.042+i*.013,.045,.0017)
   }
   contact(.01,.034,.78,.46,.803)
   contact(0,.03,.416,.094,.843)
   for(let j=0;j<3;j++){
    box(ivory,.373,.317+j*.102,.028,.321,.101,.32)
    box(red,.373,.321+j*.102,.19,.321,.019,.005)
   }
  })
  place(5.61,-5.06,0,()=>poster(1,0,1.74,.937,1.33))
  place(4.06,-1.56,pi/2,()=>{
   poster(0,.27,1.71,1.026,1.211)
   vine(1.54,2.92,.074,-.681,-1.611,.023,.019)
   // Tekerlekli pansuman arabası.
   block(.28,.394,1.089,.65);contact(.28,.4,1.594,.941)
   for(const t of [-1,1])for(const z of [.132,.651]){
    const x=.28+t*.478
    cyl(nickel,x,.571,z,.017,.879)
    torus(iron,x,.074,z,.049,.021,0)
    ball(nickel,x,.07,z,.026)
   }
   for(const y of [.248,.828]){
    round(ivory,.28,y,.391,1.059,.048,.641,.023)
    for(const z of [.105,.676])cyl(nickel,.28,y+.087,z,.009,1.046,0,pi/2)
   }
   for(let i=0;i<4;i++)jar(.022+i*.166,.853,.304,1.11+i*.11,i%2?trim:enamel)
   for(let i=0;i<3;i++)round(ivory,.325,.324+i*.093,.347,.587,.095,.421,.041)
  })
  place(6.83,2.99,pi,()=>{
   block(0,.695,2.23,1.16)
   contact(0,.661,3.13,1.71)
   round(ivory,0,.508,.671,2.182,.188,1.014,.08)
   const blanket=k.mat(0x71928b,.95,{map:k.velvet.map,bumpMap:k.velvet.map,bumpScale:.005})
   round(blanket,-.362,.562,.673,1.43,.137,1.042,.059)
   for(const x of [.241,.297])round(ivory,x,.566,.674,.029,.14,1.051,.013)
   round(ivory,.808,.669,.676,.509,.165,.823,.08,.041,0,.14)
   for(const s of [-1,1]){
    const x=s*1.096
    tube(nickel,[[x,.084,.187],[x,.838,.187],[x,.929,.28],[x,.929,1.056],[x,.838,1.151],[x,.084,1.151]],.026,42)
    for(const z of [.187,1.151])torus(dark,x,.079,z,.056,.018,0)
    for(let j=1;j<6;j++)cyl(ivory,x,.667,.176+j*.163,.011,.486)
    box(nickel,0,.404,.669+s*.485,2.207,.074,.047)
   }
   poster(1,-1.66,1.733,.762,1.03)
   // Askılı serum ve duvar armatürü.
   cyl(nickel,1.364,1,.531,.014,1.99)
   cyl(iron,1.364,.026,.531,.175,.033)
   tube(nickel,[[1.364,1.95,.531],[1.321,2.056,.531],[1.129,2.05,.531],[1.082,2.016,.531]],.009)
   round(ivory,1.118,1.819,.531,.164,.323,.08,.038)
   for(let j=0;j<8;j++)box(iron,1.068,1.729+.023*j,.572,.024,.003,.002)
   tube(iron,[[1.118,1.661,.532],[1.197,1.212,.53],[1.065,.518,.514],[.53,.591,.371]],.003,32)
   box(iron,.025,1.96,.063,.962,.131,.108)
   cyl(warm,.025,1.931,.151,.042,.821,0,pi/2)
   for(let i=0;i<13;i++)box(wood,-.91+i*.144,1.448,.038,.139,.71,.065)
   box(trim,-.04,1.804,.045,1.924,.043,.087)
   box(trim,-.04,1.084,.045,1.924,.043,.087)
   block(1.358,.531,.292,.287)
  })
  place(10,-2.981,-pi/2,()=>{
   box(iron,0,1.998,.054,2.358,1.376,.104)
   const frost=k.mat(0x7596a4,.42,{map:k.paint.map,emissive:0x528597,emissiveMap:k.paint.map})
   for(let j=-2;j<=2;j++)for(const y of [1.704,2.29])box(frost,.445*j,y,.115,.414,.539,.024)
   box(ivory,0,1.322,.126,2.488,.076,.283)
   for(let j=-8;j<=8;j++)round(ivory,j*.121,.668,.139,.113,.894,.174,.048)
   pipe(nickel,0,.318,.109,2.331,.041,'x')
   vine(-.53,2.726,.168,.343,-1.34,.17,.019)
  })
 })
 flush('Revir')
 start(()=>place(0,0,-pi/2,()=>{
  round(enamel,-.5,1.072,0,.993,2.091,.042,.012)
  for(const s of [-1,1]){
   box(iron,-.5+s*.459,1.065,.026,.022,2.034,.013)
   box(iron,-.5,1.069+s*.998,.026,.916,.024,.014)
   for(let j=0;j<6;j++){
    const y=1.082+s*(.545+j*.049)
    box(dark,-.5,y,.026,.521,.022,.015)
    box(nickel,-.5,y+.009,.039,.526,.012,.021,0,0,.42)
   }
  }
  sign('REVİR',-.5,1.489,.032,.29,.078)
  box(ivory,-.5,1.247,.032,.202,.211,.015)
  for(const s of [-1,1])box(red,-.5,1.25,.042,s<0?.152:.047,s>0?.152:.047,.004)
  tube(nickel,[[-.861,.929,.025],[-.861,.965,.084],[-.861,1.161,.084],[-.861,1.202,.025]],.014)
  for(const y of [.24,1.054,1.88])cyl(iron,-.014,y,.017,.017,.126)
 }))
 flush('Dolap',leaf)
 pumpRoom(k)
 return leaf
}

function pumpRoom(k){
 const {start,flush,place,box,add,tube,round,cyl,torus,ball,block,lathe,contact,pipe,shade,poster,sign,vine,point,
  iron,nickel,gold,red,ivory,dark,wood,trim,enamel,copper,cold,warm}=k
 start(()=>{
  shade(7.25,2.54,-16.32,.318,iron)
  point(0xffbc74,3.44,8.88,2.24,-18.95,3.54)
  point(0x70c7dd,4.76,9.04,2.19,-15.35,3.26)
  for(const z of [-19.16,-17.31,-15.46,-13.61]){
   box(iron,7.4,2.928,z,7.2,.144,.073)
   box(iron,7.4,2.832,z,7.2,.048,.182)
  }
  for(const x of [4.23,4.55,9.47,9.73])pipe(x<6?copper:iron,x,2.683,-16.26,7.185,.094,'z')
  place(5.8,-17.4,0,()=>{
   block(0,0,1.19,1.18);contact(0,0,1.93,1.89)
   box(iron,0,.105,0,1.114,.21,1.083)
   box(enamel,0,.242,0,1.17,.066,1.13)
   for(const s of [-1,1])for(const v of [-1,1])cyl(gold,.457*s,.29,v*.45,.036,.031)
   for(const s of [-1,1])box(iron,.257*s,.392,0,.116,.272,.806)
   cyl(enamel,0,.707,-.117,.351,.797,pi/2)
   for(let j=0;j<26;j++){
    const a=2*pi*j/26
    box(copper,.355*Math.cos(a),.707+.355*Math.sin(a),-.139,.065,.021,.649,a)
   }
   cyl(iron,0,.707,.298,.405,.118,pi/2)
   cyl(enamel,0,.707,.382,.361,.066,pi/2)
   torus(gold,0,.707,.419,.291,.009,0)
   cyl(iron,0,.707,.458,.184,.089,pi/2)
   for(let j=0;j<12;j++){
    const a=pi*j/6
    cyl(nickel,.323*Math.cos(a),.707+.323*Math.sin(a),.429,.019,.029,pi/2)
   }
   sign('SANTRİFÜJ',0,.713,.505,.278,.067)
   pipe(copper,0,1.869,-.295,1.654,.111)
   pipe(iron,-.978,.842,.08,1.48,.106,'x')
   tube(iron,[[-1.65,.842,.08],[-1.71,.843,.078],[-1.73,.754,.08],[-1.73,0,.08]],.105)
  })
  place(9.6,-14.2,0,()=>{
   block(0,0,1.8,1.8);contact(0,0,2.77,2.77)
   lathe(enamel,0,0,0,[[.678,.07],[.811,.162],[.885,.316],[.886,2.05],[.839,2.204],[.69,2.34],[.279,2.426],[0,2.461]],0,64)
   for(const y of [.168,.344,1.001,1.97,2.21]){
    const r=y<.2||y>2.1?.829:.894
    torus(iron,0,y,0,r,.039)
    for(let j=0;j<28;j++)ball(nickel,r*Math.cos(j*pi/14),y,r*Math.sin(j*pi/14),.047)
   }
   cyl(iron,0,.061,0,.826,.119)
   pipe(copper,0,2.602,0,.411,.145)
   place(0,0,-pi*.74,()=>{
    box(iron,0,1.558,.886,.435,.235,.027)
    sign('DEPO',0,1.56,.903,.393,.158)
    pipe(gold,.041,1.042,.952,.551,.051)
    for(const y of [.813,1.248])cyl(iron,.041,y,.91,.096,.16,pi/2)
   })
  })
  place(11,-17.1,-pi/2,()=>{
   box(iron,0,1.141,.049,1.29,2.28,.104)
   box(enamel,0,1.073,.105,1.07,2.146,.046)
   for(const s of [-1,1]){
    box(dark,s*.481,1.071,.143,.043,2.105,.024)
    for(const y of [.163,.994,1.91])ball(nickel,.539*s,y,.106,.024)
   }
   for(let j=0;j<7;j++)box(iron,0,1.352+j*.056,.158,.766,.033,.048,0,0,.44)
   sign('SERVİS',0,1.922,.132,.424,.103)
   tube(nickel,[[-.394,1.03,.135],[-.394,1.03,.221],[-.233,1.03,.221]],.017)
   box(dark,0,2.435,.097,.399,.184,.144)
   round(red,0,2.436,.19,.319,.117,.126,.05)
  })
  for(const z of [-18.93,-18.32,-17.7,-16.5,-15.8,-15.18,-14.31]){
   cyl(copper,10.85,2.4,z,.089,.078,pi/2)
   box(iron,10.962,2.4,z,.095,.218,.044)
  }
  for(const z of [-18.64,-14.024])pipe(copper,10.85,1.2,z,2.4,.051)
  for(const x of [8.2,9.2]){
   pipe(copper,x,.681,-19.767,1.362,.046)
   cyl(nickel,x,1.371,-19.774,.046,.054)
   cyl(gold,x,1.403,-19.804,.025,.075,pi/2)
   round(enamel,x,1.526,-19.843,.439,.522,.029,.014)
   for(const s of [-1,1])for(const t of [-1,1])cyl(nickel,x+s*.181,1.526+t*.219,-19.82,.014,.022,pi/2)
  }
  box(iron,5.902,1.55,-19.847,1.292,.913,.022)
  pipe(copper,8.71,.583,-19.679,1.06,.033,'x')
  for(const x of [8.2,9.2])cyl(iron,x,.58,-19.692,.086,.215,pi/2)
  for(const x of [5.906,8.69]){
   box(iron,x,2.26,-19.781,.682,.132,.147)
   cyl(warm,x,2.234,-19.667,.038,.538,0,pi/2)
  }
  for(const x of [4.38,4.69])pipe(iron,x,1.401,-19.69,2.812,.095)
  for(const x of [5.278,6.526])for(const y of [1.12,1.979])ball(gold,x,y,-19.821,.019)
  place(5.4,-12.66,pi,()=>poster(2,0,1.684,1.42,1.16))
  place(3.8,-18.34,pi/2,()=>vine(1.13,2.914,.142,-.814,-2.161,.063,.024))
  for(const z of [-18.02,-14.727]){
   box(dark,7.465,.004,z,1.11,.008,.412)
   for(let j=-11;j<=11;j++)box(iron,7.465+j*.047,.012,z,.024,.01,.408)
  }
 })
 flush('Pompa')
}
