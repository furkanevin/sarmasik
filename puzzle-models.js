import * as T from 'three'
import {mergeGeometries} from './batches.js'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'

// Atölyedeki kadranlı kutu, budama makası ve pompa göstergesinin gövdeleri.
// Davranışları puzzles.js'te; burada yalnız biçim var.
const pi=Math.PI,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],neg=a=>a.map(v=>-v)

export function toolbox(k,box,lid,eras){
 const {S,lathe,rod,screw,rivet,plate,put,block,skin}=k.fit
 // Her çerçeve kendi on yılının malzemesinden ve duvardaki saatinin biçiminde: iki kademeli bakalit,
 // şişkin turuncu plastik, dişli gri kasa, ince dudaklı beyaz.
 const env=k.patina.envMap,film=(draw,o)=>{const map=k.texture(256,320,draw);return new T.MeshStandardMaterial({map,envMap:env,...o})}
 const flecks=(c,w,h,base,n,tones,size=1.6)=>{c.fillStyle=base;c.fillRect(0,0,w,h);for(let i=0;i<n;i++){c.fillStyle=tones[i%tones.length];c.beginPath();c.ellipse(i*137.5%w,i*61.7%h,.4+(i*7%10)/10*size,.4+(i*3%10)/10*size*.7,i,0,7);c.fill()}}
 const hex=v=>'#'+v.toString(16).padStart(6,'0')
 const rims=[
  film((c,w,h)=>{flecks(c,w,h,hex(eras[0].rim),500,['#1c0e08a0','#6b3f2660','#00000040'],3);for(let i=0;i<26;i++){c.strokeStyle=i%2?'#7a4a2c38':'#0e060470';c.lineWidth=2+i%7;c.beginPath();c.moveTo(-20,i*17-60);c.bezierCurveTo(w*.3,i*17-20,w*.6,i*17-90,w+20,i*17+20);c.stroke()}},{roughness:.26,envMapIntensity:.75}),
  film((c,w,h)=>flecks(c,w,h,hex(eras[1].rim),700,['#8c3c0a38','#ffb06a30','#5a260a28'],2.4),{roughness:.36,envMapIntensity:.5}),
  film((c,w,h)=>flecks(c,w,h,hex(eras[2].rim),4200,['#3e42465c','#a5abb05c'],1.1),{roughness:.62,envMapIntensity:.35}),
  film((c,w,h)=>{flecks(c,w,h,'#dcdcd4',260,['#8a7a5a1c','#ffffff40'],3);const g=c.createLinearGradient(0,h*.6,0,h);g.addColorStop(0,'#c9b98a00');g.addColorStop(1,'#c9b98a3c');c.fillStyle=g;c.fillRect(0,0,w,h)},{roughness:.2,envMapIntensity:.55})]
 // Köşesi yuvarlatılmış çerçeve; a,b yarım en ve boy, n delik payı.
 function round(P,a,b,r){const s=new P();s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.absarc(a-r,-b+r,r,-pi/2,0);s.lineTo(a,b-r);s.absarc(a-r,b-r,r,0,pi/2);s.lineTo(-a+r,b);s.absarc(-a+r,b-r,r,pi/2,pi);s.lineTo(-a,-b+r);s.absarc(-a+r,-b+r,r,pi,1.5*pi);return s}
 function ringed(m,[a,b,r],[c,d,q],depth,x,z,{bevel=.002,steps=3}={}){
  const s=round(T.Shape,a-bevel,b-bevel,r);s.holes.push(round(T.Path,c+bevel,d+bevel,q))
  const g=new T.ExtrudeGeometry(s,{depth:depth-bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:steps,curveSegments:14}),p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/.11+.5+p.getZ(i)*6,p.getY(i)/.14+.5)
  k.add(toCreasedNormals(g,.7),m,x,.1,z,0,-pi/2)
 }
 function bezel(i,z){
  const m=rims[i],hole=[.0355,.0535]
  if(i===0){ringed(m,[.0515,.0665,.009],[...hole,.007],.012,-.306,z,{bevel:.0035,steps:5});ringed(m,[.0445,.0600,.008],[...hole,.007],.0095,-.3165,z,{bevel:.0035,steps:5})}
  else if(i===1)ringed(m,[.0548,.0675,.019],[.0355,.0535,.012],.0205,-.306,z,{bevel:.0060,steps:8})
  else if(i===2){ringed(m,[.0515,.0665,.003],[...hole,.002],.016,-.306,z,{bevel:.0012,steps:1});for(const s of [-1,1])for(let j=0;j<7;j++)block(m,-.3225,.1+s*(.0565+.0012*0),z+(j-3)*.0105,.0024,.0062,.0052,.0006)}
  else{ringed(m,[.0515,.0665,.014],[.0385,.0565,.010],.019,-.306,z,{bevel:.0022,steps:5});ringed(m,[.0400,.0580,.011],[...hole,.009],.006,-.306,z,{bevel:.001,steps:2})}
 }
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
  // Sayaç yuvası: öne taşan döküm çerçeve. Pencereler uzundur: komşu rakamlar tamburun kavisinde görünür.
  const f=-.276
  block(S.cast,f,.1785,0,.06,.025,.53,.003);block(S.cast,f,.0215,0,.06,.025,.53,.003)
  for(let i=0;i<5;i++)block(S.cast,f,.1,-.24+i*.12,.06,.134,i===0||i===4?.05:.0165,.002)
  for(const s of [-1,1])for(const y of [.023,.177])screw([-.306,y,s*.252],neg(X),.0055)
  for(let i=0;i<4;i++){
   const z=-.18+i*.12;bezel(i,z)
   block(S.dark,-.2475,.1,z,.004,.134,.1,0)
   // Ortadaki rakamı gösteren iki küçük ok
   for(const s of [-1,1]){const p=new T.Shape();p.moveTo(0,.0062);p.lineTo(-s*.0085,0);p.lineTo(0,-.0062);p.closePath();plate(S.brass,p,.0014,[-.3292,.1,z+s*.0395],{bevel:0,ry:-pi/2})}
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

// Tamburun gövdesi; rakam şeridi tambur.js'te. Kenarları parmakla dönsün diye tırtıklıdır.
export function drumShape(){
 const parts=[new T.CylinderGeometry(.0615,.0615,.052,60).rotateX(pi/2)]
 for(const s of [-1,1]){
  // Yuvarlatılmış kırk altı diş: profil çevreye göre dalgalanır, omuzları incelir.
  const N=184,Z=[[-.0068,.90],[-.0062,.955],[-.0048,.985],[.0048,.985],[.0062,.955],[.0068,.90]],pos=[],ix=[]
  for(const [w,q] of Z)for(let i=0;i<=N;i++){const a=i/N*2*pi,t=Math.cos(a*46),r=.0645*q*(1+.013*Math.sign(t)*Math.abs(t)**.45);pos.push(r*Math.cos(a),r*Math.sin(a),w)}
  for(let j=0;j<Z.length-1;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;ix.push(a,a+1,b+1,a,b+1,b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2).map((_,i)=>i%2?pos[(i>>1)*3+2]*20:(i>>1)%(N+1)/N*8),2));g.setIndex(ix)
  parts.push(toCreasedNormals(g,.5).translate(0,0,s*.0325))
  parts.push(new T.RingGeometry(.03,.0585,48).rotateY(s>0?0:pi).translate(0,0,s*.0392))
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
