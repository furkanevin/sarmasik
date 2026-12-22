import * as T from 'three'
import {fittings} from './fittings.js'
import {pumpRoom} from './pump-models.js'
import {workshop,cart} from './workshop-models.js'
const pi=Math.PI

export function services(k,scene){
 k.fit=fittings(k)
 const {start,flush,place,box,add,tube,round,cyl,torus,ball,block,lathe,contact,pipe,feet,shade,flue,poster,jar,sign,vine,point,
  iron,nickel,gold,red,ivory,dark,wood,trim,enamel,copper,cold,warm}=k
 // Kalıntılar kapı eksenini kesmez.
 cart(k,-1.24,-8.37,-.18,false)
 cart(k,6.43,-1.44,.32,true)
 const leaf=new T.Group()
 leaf.position.set(8.785,0,0);scene.add(leaf)
 start(()=>workshop(k))
 flush('Atölye')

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
 pumpRoom(k,scene)
 return leaf
}
