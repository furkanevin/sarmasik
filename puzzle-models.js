import * as T from 'three'
import {mergeGeometries} from './batches.js'

// Atölyedeki kadranlı kutu, budama makası ve pompa göstergesinin gövdeleri.
// Davranışları puzzles.js'te; burada yalnız biçim var.
const pi=Math.PI,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],neg=a=>a.map(v=>-v)

export function toolbox(k,box,lid,eras){
 const {S,lathe,rod,screw,rivet,plate,put,block,skin}=k.fit
 const rims=eras.map(c=>new T.MeshStandardMaterial({color:c.rim,roughness:c.rough,metalness:c.metal}))
 const paint=skin(0x5d6340,{rust:.42,under:0x4a2b18,rough:.6,metal:.15,env:.25,size:.5})
 k.start(()=>{
  // Kıvrık kenarlı sac gövde
  block(paint,0,.007,0,.496,.006,.596,.001)
  // Ahşap iç tabla, makası ön kenarın üzerinden görülebilecek yükseklikte tutar.
  block(k.wood,0,.056,0,.469,.092,.569,.004)
  for(const s of [-1,1])block(k.trim,0,.112,s*.27,.469,.024,.029,.003)
  for(const s of [-1,1])block(paint,0,.1,s*.296,.496,.194,.006,.0015)
  block(paint,.246,.1,0,.006,.194,.592,.0015);block(paint,-.244,.1,0,.006,.194,.592,.0015)
  for(const s of [-1,1]){
   block(S.cast,s*.2,.0025,0,.03,.005,.56,.001)
   rod(paint,[-.246,.194,s*.296],[.246,.194,s*.296],.0055,10)
   // Yan tutamak
   block(S.steel,0,.128,s*.3005,.13,.032,.003,.001)
   for(const t of [-1,1]){lathe(S.steel,[t*.05,.128,s*.302],[0,0,s],[[.009,0],[.009,.012],[0,.013]],12);screw([t*.058,.118,s*.302],[0,0,s],.004)}
   k.tube(S.steel,[[-.05,.128,s*.311],[-.052,.092,s*.314],[-.03,.082,s*.315],[.03,.082,s*.315],[.052,.092,s*.314],[.05,.128,s*.311]],.0045,24)
   for(const t of [-1,1]){
    // Köşebent: iki kanadı da perçinli
    block(S.steel,t*.2265,.1,s*.3005,.042,.196,.003,.001);block(S.steel,t*.2485,.1,s*.281,.003,.196,.042,.001)
    for(const y of [.03,.1,.17]){rivet(S.steel,[t*.2265,y,s*.302],[0,0,s],.0052);rivet(S.steel,[t*.25,y,s*.28],[t,0,0],.0052)}
   }
  }
  // Sayaç yuvası: öne taşan döküm çerçeve, her göz kendi on yılının malzemesinden
  const f=-.276
  block(S.cast,f,.173,0,.06,.034,.53,.003);block(S.cast,f,.027,0,.06,.034,.53,.003)
  for(let i=0;i<5;i++)block(S.cast,f,.1,-.24+i*.12,.06,.114,i===0||i===4?.05:.022,.002)
  for(const s of [-1,1])for(const y of [.03,.17])screw([-.306,y,s*.252],neg(X),.0055)
  for(let i=0;i<4;i++){
   const z=-.18+i*.12
   // Pencere yalnız öndeki rakamı gösterir; komşuları çerçevenin arkasında kalır.
   for(const s of [-1,1]){block(rims[i],-.316,.1,z+s*.0485,.0195,.122,.013,.003);block(rims[i],-.316,.1+s*.0435,z,.0195,.034,.084,.003)}
   block(S.dark,-.2475,.1,z,.004,.11,.09,0)
   // Ortadaki rakamı gösteren iki küçük ok
   for(const s of [-1,1]){const p=new T.Shape();p.moveTo(0,.005);p.lineTo(-s*.0085,0);p.lineTo(0,-.005);p.closePath();plate(S.brass,p,.0016,[-.3262,.1,z+s*.0525],{bevel:0,ry:-pi/2})}
  }
  // Menteşe
  for(let i=0;i<9;i++)lathe(i%2?S.steel:S.cast,[.2535,.2,-.27+i*.06],Z,[[0,0],[.0062,0],[.0068,.001],[.0068,.0585],[.0062,.0595],[0,.0595]],12)
 })
 k.flush('Alet kutusu',box)
 k.start(()=>{
  // Kapak: aşağı dönen kenarlı tava, presli iki kaburga
  block(paint,-.25,.0345,0,.514,.007,.614,.003)
  for(const s of [-1,1]){block(paint,-.25,.016,s*.304,.514,.038,.006,.0015);block(paint,-.25+s*.254,.016,0,.006,.038,.608,.0015);block(paint,-.25,.0395,s*.262,.42,.006,.022,.003)}
  for(const s of [-1,1])for(const t of [-1,1]){
   block(S.steel,-.25+s*.236,.0392,t*.283,.05,.003,.056,.001);block(S.steel,-.25+s*.2575,.018,t*.283,.003,.036,.056,.001);block(S.steel,-.25+s*.236,.018,t*.3075,.05,.036,.003,.001)
   rivet(S.steel,[-.25+s*.222,.0405,t*.295],Y,.005);rivet(S.steel,[-.25+s*.248,.0405,t*.27],Y,.005)
  }
  // Yatık taşıma kulpu: iki köprü, içlerinde dönen çubuk
  for(const s of [-1,1]){
   block(S.steel,-.11,.0395,s*.098,.046,.0035,.034,.001)
   for(const t of [-1,1])screw([-.11+t*.016,.041,s*.098],Y,.0045)
   k.add(new T.TorusGeometry(.009,.0034,8,18,pi),S.steel,-.11,.041,s*.098)
  }
  k.tube(S.steel,[[-.11,.0465,-.098],[-.12,.05,-.105],[-.138,.0525,-.085],[-.14,.0525,0],[-.138,.0525,.085],[-.12,.05,.105],[-.11,.0465,.098]],.0055,36)
  // Kilit dili
  block(S.steel,-.5085,.006,0,.004,.05,.03,.001);lathe(S.brass,[-.5105,-.004,0],neg(X),[[.0085,0],[.0085,.004],[.007,.006],[0,.0065]],18)
 })
 k.flush('Alet kutusu kapağı',lid)
}

// Budama makası: kavisli kesici ağız, karşı ağız, yay, kırmızı kaplı saplar. Yatık durur.
export function secateurs(k,group){
 const {S,plate,lathe,bolt}=k.fit
 k.start(()=>k.place(.02,0,0,()=>{
  const a=new T.Shape();a.moveTo(-.012,-.01);a.bezierCurveTo(.03,-.022,.075,-.012,.118,.014);a.bezierCurveTo(.085,.016,.045,.014,-.004,.016);a.closePath()
  plate(S.bright,a,.0035,[0,.016,0],{bevel:.0011,rx:-pi/2})
  const b=new T.Shape();b.moveTo(-.01,.012);b.bezierCurveTo(.02,.026,.07,.034,.112,.019);b.bezierCurveTo(.08,.022,.05,.012,.02,-.004);b.lineTo(-.006,-.012);b.closePath()
  plate(S.steel,b,.005,[0,.0115,0],{bevel:.0012,rx:-pi/2})
  lathe(S.bright,[0,.0135,0],Y,[[.0135,0],[.0135,.004],[0,.0045]],20);bolt([0,.0178,0],Y,.0078)
  for(const s of [-1,1]){
   const c=new T.CatmullRomCurve3([[-.004,.0135,-s*.006],[-.03,.0135,s*.012],[-.062,.0135,s*.026],[-.105,.0135,s*.03],[-.15,.0135,s*.022]].map(p=>new T.Vector3(...p)))
   k.add(new T.TubeGeometry(c,24,.0058,8),S.steel)
   const grip=new T.CatmullRomCurve3(Array.from({length:8},(_,i)=>c.getPoint(.36+.64*i/7))),g=new T.TubeGeometry(grip,24,.0088,12),p=g.attributes.position,o=new T.Vector3()
   for(let i=0;i<=24;i++){
    grip.getPointAt(i/24,o)
    const f=(i===0||i===24?.55:1)*(1+.1*Math.sin(i*.9))
    for(let j=0;j<=12;j++){const n=i*13+j;p.setXYZ(n,o.x+(p.getX(n)-o.x)*f,o.y+(p.getY(n)-o.y)*f,o.z+(p.getZ(n)-o.z)*f)}
   }
   g.computeVertexNormals();k.add(g,S.red)
   for(const t of [0,1]){const q=grip.getPoint(t);k.add(new T.SphereGeometry(.0052,10,8),S.red,q.x,q.y,q.z)}
  }
  k.tube(S.bright,Array.from({length:42},(_,i)=>[-.034+.0062*Math.cos(i*.95),.0135+.0062*Math.sin(i*.95),-.017+i*.00083]),.0011,120)
 }))
 k.flush('Budama makası',group)
}

// Rakam şeridi: on düz yüz. n. rakam, tambur n adım dönünce öne gelir.
export function digitBand(){
 const r=.0632,h=2*r*Math.sin(pi/10),w=.05
 return mergeGeometries(Array.from({length:10},(_,n)=>{
  const g=new T.PlaneGeometry(w,h*.995),uv=g.attributes.uv
  for(let i=0;i<4;i++)uv.setX(i,(n+uv.getX(i))/10)
  return g.rotateY(-pi/2).translate(-r*Math.cos(pi/10),0,0).rotateZ(n*pi/5)
 }))
}
export function drumShape(){
 const parts=[new T.CylinderGeometry(.0585,.0585,.05,30).rotateX(pi/2)]
 // Parmağın tuttuğu iki tırtıklı kenar
 for(const s of [-1,1]){
  const g=new T.CylinderGeometry(.063,.063,.014,60).rotateX(pi/2),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   if(Math.hypot(p.getX(i),p.getY(i))<.01)continue
   const t=Math.round(Math.atan2(p.getY(i),p.getX(i))/(2*pi)*60),f=t%2?.945:1.035
   p.setX(i,p.getX(i)*f);p.setY(i,p.getY(i)*f)
  }
  const f=g.toNonIndexed();f.computeVertexNormals();parts.push(f.translate(0,0,s*.0325))
 }
 return mergeGeometries(parts)
}

// Gösterge: duvar flanşlı pirinç kasa, cam, alttan rakor
export function gaugeCase(k,group){
 const {S,lathe,ring,screw,put,flat,turned}=k.fit
 k.start(()=>{
  lathe(S.cast,[0,0,-.04],Z,[[.198,0],[.198,.005],[.194,.008],[.166,.01],[.163,.014]],52)
  ring([0,0,-.0325],Z,.181,3,p=>screw(p,Z,.0075),.35)
  lathe(S.brass,[0,0,-.03],Z,[[.16,0],[.16,.05],[.166,.052],[.169,.056],[.169,.066],[.165,.072],[.156,.075],[.147,.072],[.1425,.064],[.1405,.057]],60)
  put(flat(turned([[.014,0],[.0215,.002],[.0215,.024],[.014,.026]],6)),S.brass,[0,-.18,.008])
  const glass=new T.MeshStandardMaterial({color:0xdfe8df,roughness:.06,transparent:true,opacity:.07,depthWrite:false,envMap:k.patina.envMap,envMapIntensity:1.4})
  lathe(glass,[0,0,.038],Z,[[.142,0],[.1,.0035],[.05,.0055],[0,.006]],44)
  lathe(S.brass,[0,0,.028],Z,[[.0125,0],[.0125,.009],[.011,.011],[0,.0115]],20)
 })
 k.flush('Gösterge kasası',group)
}
export function needleShape(){
 const s=new T.Shape()
 s.moveTo(-.012,-.0042);s.lineTo(-.03,-.0062);s.absarc(-.036,0,.0092,-pi/2+.75,pi/2-.75,true);s.lineTo(-.012,.0042);s.lineTo(.108,.0009);s.lineTo(.108,-.0009);s.closePath()
 return new T.ExtrudeGeometry(s,{depth:.0012,bevelEnabled:false,curveSegments:12})
}
