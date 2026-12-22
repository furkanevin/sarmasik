import * as T from 'three'
import {LINE,tubeLamp} from './pump-models.js'
const pi=Math.PI,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],neg=a=>a.map(v=>-v)
// Besleme vanası: boru cam boruyla aynı hizada, çark duvardan bir karış önde.
export const FEED={x:LINE.x,y:1.4,z:-11.5,stem:.27,wheel:.21}

export function workshop(k){
 const {place,contact,shade,poster,vine,point,wood,trim,block:solid,fit}=k
 const {S,lathe,rod,bolt,nut,screw,rivet,ring,union,run,clamp,hanger,rosette,valve,plank,block,plate,put,turned}=fit
 const clay=fit.skin(0x9a5637,{map:k.floors.C.map,rust:0,rough:.93,metal:0,env:.05,size:.5,bump:1.6})
 const tin=fit.skin(0x8b8f86,{rust:.4,rough:.42,metal:.65,env:.6,size:.5})
 // Atölyenin şişeleri: elle basılmış malzeme etiketleri. Eczane şişeleri revirde kalır.
 const labels=[['GRES','Makine yağı','#4d2f17'],['TİNER','Yanıcıdır','#7a2114'],['GÜBRE','Sıvı · Sera','#2f4522'],['BEZİR','Ahşap yağı','#4a3a1c']].map(([name,sub,ink])=>
  k.mat(0xcfc3a4,.86,{map:k.texture(512,128,c=>{
   c.fillStyle='#c9b88e';c.fillRect(0,0,512,128);c.fillStyle=ink;c.fillRect(0,0,512,17);c.fillRect(0,113,512,15);c.textAlign='center'
   for(const x of [0,256,512]){c.font='bold 38px Arial';c.fillText(name,x,66);c.font='17px Arial';c.fillText(sub,x,94)}
   for(let i=0;i<90;i++){c.fillStyle=i%4?'#3a230f1c':'#1c140c30';c.beginPath();c.ellipse(i*137%512,i*61%128,3+i%9,2+i%6,i,0,7);c.fill()}
  })}))
 let shelf=0
 const jar=(x,y,z,scale,m)=>k.jar(x,y,z,scale,m,labels[shelf++%labels.length])
 shade(7.29,2.52,-8.96,.362)
 point(0xffbf78,5.1,9.92,1.92,-8.93,3.68)
 point(0xffcf87,2.41,10.09,1.98,-11.308,2.29)
 for(const z of [-11.41,-9.61,-7.81,-6.01])plank(trim,7.4,2.91,z,7.2,.18,.143,{c:.01,size:1.64})
 for(const x of [5.04,5.18]){
  run(S.copper,[[x,2.765,-12.46],[x,2.765,-5.26]],.04)
  rosette([x,2.765,-12.455],Z,.04);rosette([x,2.765,-5.265],neg(Z),.04)
  for(const z of [-11.41,-9.61,-7.81,-6.01])hanger([x,2.765,z],Z,.04,2.82)
  union([x,2.765,-8.7+(x-5.04)*3],Z,.04)
 }
 feedLine()
 place(11,-8.9,-pi/2,()=>{
  solid(0,.475,3,.95);contact(0,.475,3.9,1.5)
  bench();panel()
  shade(0,2.202,.629,.223,k.iron)
  place(-2.16,0,0,()=>tubeLamp(k,2.27,.5))
  poster(0,2.608,1.655,1.076,1.304)
 })
 place(3.8,-10.74,pi/2,()=>{poster(2,0,1.885,1.385,1.137);rack()})
 place(6.02,-5.26,pi,()=>{poster(3,0,1.616,1.501,1.046);vine(-1.294,2.75,.19,.442,-1.932,.018,.017)})
 place(9.58,-12.46,0,()=>poster(2,0,1.76,1.193,.961))

 function feedLine(){
  const {x,y,z}=FEED,r=.04
  run(S.copper,[[x,.02,z],[x,y-.15,z]],r)
  run(S.copper,[[x,y+.15,z],[x,LINE.y,z],[x,LINE.y,-12.46]],r)
  lathe(S.cast,[x,0,z],Y,[[.085,0],[.085,.01],[.054,.012],[.049,.03],[.046,.05],[.039,.051]],26)
  ring([x,.01,z],Y,.069,4,p=>screw(p,Y,.0075),.6)
  valve([x,y,z],Y,neg(X),r,{stem:FEED.stem})
  for(const v of [.62,1.13,1.86])clamp([x,v,z],Y,X,r,.14)
  union([x,2.12,z],Y,r);union([x,.34,z],Y,r)
  rosette([x,LINE.y,-12.455],Z,r);contact(x,z,.32,.32)
  solid(10.82,z,.36,.34)
 }

 function bench(){
  // Tabla: beş kalas, aralarında açılmış derz
  for(let j=0;j<5;j++)plank(wood,0,.872,.094+j*.1905,3,.056,.187,{c:.006,seed:j*.37})
  for(const s of [-1,1])for(const v of [.12,.83]){
   plank(trim,s*1.4,.422,v,.095,.844,.095,{c:.008,size:1.64})
   block(S.cast,s*1.4,.03,v,.102,.06,.102,.003)
   for(const y of [.77,.24])bolt([s*1.4475,y,v],[s,0,0],.011)
  }
  for(const v of [.12,.83])plank(trim,0,.812,v,2.7,.064,.045,{size:1.64})
  for(const s of [-1,1]){plank(trim,s*1.4,.79,.475,.05,.108,.62,{size:1.64});plank(trim,s*1.4,.2,.475,.05,.09,.62,{size:1.64})}
  for(let j=0;j<5;j++)plank(trim,0,.252,.13+j*.172,2.8,.026,.155,{size:1.64,seed:j*.61+.2})
  for(let i=0;i<3;i++){
   const x=-.905+i*.905
   // Çekmece: kasası karanlık, önü pahlı, dökme avuç kulp
   block(S.dark,x,.692,.6,.83,.17,.46,0)
   plank(wood,x,.692,.852,.85,.172,.032,{c:.007,seed:i*.7})
   for(const s of [-1,1])plank(trim,x+s*.4525,.692,.835,.048,.178,.04,{size:1.64})
   put(turned([[.05,0],[.048,.012],[.04,.024],[.024,.031],[0,.033]],22,pi,pi).scale(1.25,1,.8),S.cast,[x,.694,.868],Z)
   block(S.cast,x,.6965,.8695,.142,.013,.004,.001)
   for(const s of [-1,1])screw([x+s*.0655,.6975,.8715],Z,.005)
   crate(x,.265,.46,.68,.27,.54,i)
  }
  vise(1.03,.9,.72)
  for(let j=0;j<3;j++)jar(.835+.19*j,.9,.243,1.28+j*.13)
  contact(0,.55,1.117,.791,.9025);contact(1.03,.72,.5,.5,.9025)
  // Tezgâhta kalmış işler: kurşun kalem, somunlar
  const a=[.52,.9055,.8];rod(S.red,a,[.66,.9055,.74],.0042,6);lathe(S.brass,a,[-.14,0,.06],[[.0043,0],[.0043,.012],[0,.013]],8)
  for(const [x,z] of [[.61,.55],[.65,.6],[.585,.63],[.7,.53]])put(fit.flat(turned([[.006,0],[.0125,0],[.0125,.009],[.006,.009]],6)),S.bolt,[x,.9,z],Y,x*40)
 }
 function crate(x,y,z,w,h,d,i){
  for(const s of [-1,1])for(const v of [-1,1])plank(trim,x+s*(w/2-.02),y+h/2,z+v*(d/2-.028),.036,h,.036,{size:1.64})
  for(let j=0;j<3;j++){
   const v=y+.045+j*.09
   for(const s of [-1,1]){
    plank(wood,x,v,z+s*(d/2-.005),w,.078,.012,{seed:i*.9+j*.41+s})
    plank(wood,x+s*(w/2+.006),v,z,.012,.078,d-.024,{seed:i*.5+j*.23+s*2})
   }
   for(const q of [-1,1])screw([x+q*(w/2-.022),v,z+d/2+.001],Z,.0042)
  }
  block(S.dark,x,y+.03,z,w-.05,.01,d-.05,0)
 }

 function panel(){
  for(const s of [-1,1])plank(trim,s*1.25,1.744,.05,.07,1.31,.05,{size:1.64})
  for(let j=-4;j<=4;j++)plank(wood,0,1.741+j*.1435,.091,2.898,.1405,.033,{c:.005,seed:j*.31+2})
  for(const s of [-1,1]){block(S.cast,s*1.432,1.742,.1105,.042,1.3,.006,.0015);for(const y of [1.16,1.55,1.94,2.33])screw([s*1.432,y,.1135],Z,.008)}
  block(S.cast,0,2.108,.1105,2.8,.03,.006,.0015)
  for(let i=0;i<7;i++)screw([-1.32+i*.44,2.108,.1135],Z,.0065)
  const f=.1075
  const peg=(x,y,l=.05)=>{rod(S.bolt,[x,y,f-.01],[x,y+l*.12,f+l],.0036,8);put(new T.SphereGeometry(.0052,8,6),S.bolt,[x,y+l*.12,f+l])}
  for(let i=0;i<5;i++){const l=.42-i*.05;spanner(-1.245+i*.163,2.05,f+.016,l,1.28-i*.13);peg(-1.245+i*.163,2.056,.034)}
  saw(f);hammers(f,peg)
  // Raf ve dövme konsolları
  plank(wood,0,2.41,.19,2.94,.034,.24,{c:.005,seed:.8})
  for(const x of [-1.1,0,1.1]){
   block(S.cast,x,2.32,.112,.03,.15,.007,.0015);block(S.cast,x,2.389,.2,.03,.007,.18,.0015)
   k.tube(S.cast,[[x,2.262,.118],[x,2.285,.16],[x,2.33,.2],[x,2.386,.275]],.0065,14)
   for(const y of [2.3,2.35])screw([x,y,.1155],Z,.005)
  }
  for(let i=0;i<8;i++)i===2||i===5?can(-1.129+.285*i,2.427,.19,.052,.1,i):jar(-1.129+.285*i,2.427,.19,.87+.32*(i%3),i%2?k.copper:trim)
 }
 // Kombine anahtar: eğik açık ağız, on iki köşeli yıldız ağız, dövme sap
 function spanner(x,y,z,l,s){
  const R=.03*s,w=.0135*s,m=S.tool
  const eye=new T.Shape();eye.absarc(0,0,R*.86,0,2*pi)
  const hole=new T.Path();for(let i=0;i<24;i++){const a=i*pi/12,r=R*(i%2?.5:.57);hole[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))}
  hole.closePath();eye.holes.push(hole)
  plate(m,eye,.0125*s,[x,y,z],{bevel:.0018,curve:20})
  const shaft=new T.Shape(),y0=-R*.7,y1=-l+R*.75
  shaft.moveTo(-w*.8,y0);shaft.quadraticCurveTo(-w*.5,-l*.3,-w*.55,-l*.5);shaft.quadraticCurveTo(-w*.6,-l*.8,-w*1.05,y1)
  shaft.lineTo(w*1.05,y1);shaft.quadraticCurveTo(w*.6,-l*.8,w*.55,-l*.5);shaft.quadraticCurveTo(w*.5,-l*.3,w*.8,y0);shaft.closePath()
  plate(m,shaft,.0072*s,[x,y,z],{bevel:.0022})
  const jaw=new T.Shape(),a=.5,g=R*.5
  jaw.absarc(0,0,R,-pi/2+a+.02,1.5*pi-a-.02,false)
  jaw.lineTo(-g,-R*.35);jaw.lineTo(-g,R*.02);jaw.quadraticCurveTo(-g*.7,R*.36,0,R*.36);jaw.quadraticCurveTo(g*.7,R*.36,g,R*.02);jaw.lineTo(g,-R*.35);jaw.closePath()
  plate(m,jaw,.0105*s,[x+R*.1,y-l,z],{bevel:.0018,rz:.26,curve:20})
 }
 function saw(f){
  const y=1.86,s=new T.Shape(),n=62
  s.moveTo(-.37,0);s.lineTo(.27,.022);s.lineTo(.27,-.125)
  for(let j=0;j<=n;j++){const u=.262-j*.0101,b=-.125+.078*j/n;s.lineTo(u,b);s.lineTo(u-.0068,b-.0062)}
  s.lineTo(-.37,-.044);s.closePath()
  plate(S.tool,s,.0016,[-.06,y,f+.021],{bevel:0})
  // Ceviz sap: parmak boşluğu, iki boynuz, üç pirinç somun
  const h=new T.Shape()
  h.moveTo(-.035,.03);h.bezierCurveTo(.02,.042,.05,.052,.082,.056);h.bezierCurveTo(.092,.054,.09,.044,.083,.038);h.bezierCurveTo(.098,.01,.106,-.05,.09,-.083)
  h.bezierCurveTo(.1,-.1,.092,-.112,.078,-.108);h.bezierCurveTo(.045,-.112,0,-.122,-.03,-.118);h.bezierCurveTo(-.012,-.09,-.05,-.055,-.03,-.03);h.bezierCurveTo(-.046,-.01,-.05,.02,-.035,.03)
  const o=new T.Path();o.moveTo(.018,.012);o.bezierCurveTo(.045,.028,.062,.02,.066,0);o.bezierCurveTo(.071,-.03,.068,-.055,.058,-.076);o.bezierCurveTo(.045,-.092,.018,-.086,.012,-.066);o.bezierCurveTo(.026,-.04,.006,-.018,.018,.012);h.holes.push(o)
  plate(trim,h,.022,[.235,y,f+.021],{bevel:.0062,curve:14,steps:4})
  for(const [u,v] of [[-.018,.012],[-.022,-.075],[.002,-.1]])lathe(S.brass,[.235+u,y+v,f+.032],Z,[[.0085,0],[.0078,.0018],[0,.002]],16)
  for(const [u,v] of [[-.3,-.052],[.277,-.012]])rod(S.bolt,[u,y+v,f-.01],[u,y+v+.004,f+.045],.0036,8)
 }
 function haft(x,y,z,l,w=.0135){
  put(turned([[w*.72,0],[w*.8,l*.1],[w*.74,l*.38],[w*1.02,l*.72],[w*1.16,l*.9],[w*1.1,l*.975],[w*.8,l],[0,l+.001]],20).scale(1.18,1,.82),wood,[x,y,z],neg(Y))
 }
 function hammers(f,peg){
  const z=f+.026
  // Çatal ağızlı çekiç
  let x=.765,y=2.045
  haft(x,y+.012,z,.33)
  const c=new T.Shape();c.moveTo(.018,-.017);c.lineTo(.018,.017);c.bezierCurveTo(-.02,.022,-.075,.018,-.105,-.03);c.lineTo(-.099,-.033);c.bezierCurveTo(-.07,-.001,-.045,-.006,-.022,-.018);c.closePath()
  plate(S.tool,c,.026,[x,y,z],{bevel:.003})
  lathe(S.tool,[x+.014,y,z],X,[[.0135,0],[.0115,.018],[.012,.026],[.0165,.032],[.0165,.046],[.015,.049],[0,.05]],22)
  lathe(S.cast,[x,y+.016,z],Y,[[.009,0],[.008,.0025],[0,.003]],10);peg(x-.026,y-.026);peg(x+.03,y-.018)
  // Bilyeli çekiç
  x=.975;y=2.05;haft(x,y+.012,z,.35)
  lathe(S.tool,[x-.055,y,z],X,[[0,0],[.007,.0015],[.0125,.007],[.0145,.015],[.0125,.024],[.0095,.029],[.0105,.036],[.0165,.042],[.0175,.055],[.0165,.069],[.011,.075],[.0125,.083],[.0175,.09],[.0175,.106],[.016,.109],[0,.11]],24)
  lathe(S.cast,[x,y+.0165,z],Y,[[.009,0],[.008,.0025],[0,.003]],10);peg(x-.026,y-.016);peg(x+.026,y-.017)
  // Ahşap tokmak
  x=1.2;y=2.035;haft(x,y+.045,z+.012,.36,.0145)
  plank(trim,x,y,z+.014,.142,.078,.068,{c:.007,size:1.64,seed:.4})
  peg(x-.03,y-.043,.07);peg(x+.03,y-.043,.07)
 }

 function vise(x,y,z){
  place(x,z,.12,()=>{
   lathe(S.cast,[0,0,-.02],Y,[[.088,0],[.088,.012],[.076,.017],[.07,.026],[.07,.032],[.05,.034]],34)
   for(const a of [.5,2.6,4.7]){const u=.088*Math.cos(a),v=.088*Math.sin(a)-.02;lathe(S.cast,[u,0,v],Y,[[.026,0],[.026,.011],[.022,.0135],[0,.0135]],18);bolt([u,.0135,v],Y,.0095)}
   const side=(pts,w,bevel=.006)=>{const s=new T.Shape();pts.forEach(([u,v],i)=>s[i?'lineTo':'moveTo'](-u,v));s.closePath();plate(S.tank,s,w,[0,0,0],{bevel,ry:pi/2,steps:3})}
   // Sabit gövde: örs düzlüğü, boyun, çene sırtı
   side([[-.118,.118],[-.112,.136],[-.028,.138],[-.008,.17],[.03,.17],[.032,.118],[.046,.096],[.046,.052],[.03,.032],[-.075,.032],[-.088,.06],[-.1,.1]],.074)
   block(S.bright,0,.1395,-.072,.066,.005,.074,.0015)
   // Kızak ve hareketli çene
   block(S.steel,0,.078,.07,.046,.042,.2,.003)
   side([[.066,.17],[.1,.168],[.124,.142],[.132,.098],[.132,.05],[.09,.046],[.078,.06],[.074,.112],[.064,.12]],.074)
   for(const [u,s] of [[.036,1],[.06,-1]]){
    block(S.bright,0,.152,u,.112,.036,.009,.0015)
    for(let j=0;j<15;j++)block(S.dark,-.0525+j*.0075,.152,u+s*.0043,.0011,.032,.0009,0)
   }
   // Mil, başlık ve iki ucu topuzlu kol
   lathe(S.bright,[0,.078,.13],Z,[[.0165,0],[.0165,.006],[.0125,.008],[.0125,.03],[.0195,.034],[.021,.042],[.021,.064],[.0185,.07],[0,.071]],24)
   const d=[Math.sin(.72),Math.cos(.72),0],o=[0,.078,.183],h=t=>o.map((v,i)=>v+d[i]*t)
   rod(S.bright,h(-.07),h(.13),.0062,12)
   for(const [t,s] of [[-.07,-1],[.13,1]])lathe(S.bright,h(t),d.map(v=>v*s),[[.0062,-.004],[.0095,-.002],[.0118,.005],[.0095,.012],[.004,.0155],[0,.016]],16)
   nut([.0385,.066,-.02],X,.0105)
  },y)
 }
 // Boya tenekesi: kıvrık ağız, bastırma kapak, tel sap
 function can(x,y,z,r,h,i=0,open=false){
  lathe(tin,[x,y,z],Y,[[0,0],[r*.96,0],[r,.003],[r,.006],[r*.975,.009],[r*.975,h-.01],[r,h-.007],[r,h-.002],[r*.95,h],[r*.86,h-.001],[r*.84,h-.006],...(open?[[r*.84,h*.35],[0,h*.35]]:[[r*.8,h-.006],[r*.78,h-.002],[0,h-.002]])],30)
  lathe(i%2?S.red:S.grey,[x,y,z],Y,[[r*.976,h*.2],[r*.982,h*.2],[r*.982,h*.78],[r*.976,h*.78]],30)
  k.tube(S.bolt,Array.from({length:15},(_,j)=>{const t=pi*j/14;return [x+r*1.03*Math.cos(t),y+h*.8-.35*r*Math.sin(t),z+r*(.25+.95*Math.sin(t))]}),.0017,28)
  for(const s of [-1,1])rivet(S.bolt,[x+s*r*.98,y+h*.8,z],[s,0,0],.006)
 }
 // Saksı: kalın ağız bileziği, iç boşluk
 function pot(x,y,z,r,h){
  lathe(clay,[x,y,z],Y,[[0,0],[r*.66,0],[r*.69,.004],[r*.9,h*.74],[r,h*.745],[r*1.02,h*.985],[r*.985,h],[r*.89,h],[r*.87,h*.96],[r*.8,h*.7],[r*.6,h*.08],[0,h*.07]],32)
 }
 function rack(){
  solid(0,.33,2.02,.655);contact(0,.33,2.8,1.05)
  for(const s of [-1,1])for(const v of [.055,.605]){plank(trim,s*.965,.43,v,.075,.86,.075,{c:.007,size:1.64});block(S.cast,s*.965,.022,v,.081,.044,.081,.003)}
  for(const [i,y] of [.228,.557,.892].entries()){
   for(const s of [-1,1])plank(trim,s*.965,y-.042,.33,.045,.05,.48,{size:1.64})
   for(let j=0;j<4;j++)plank(wood,0,y,.09+j*.16,i===2?2.05:1.85,.026,.154,{c:.004,seed:i*.7+j*.29})
   for(const v of [.055,.605])plank(trim,0,y-.04,v,1.86,.05,.026,{size:1.64})
  }
  for(let i=0;i<5;i++)jar(-.642+i*.29,.905,.274,1.238+i*.19,i%2?k.enamel:trim)
  // Orta raf: iç içe saksılar ve tenekeler
  for(const [x,r,n] of [[-.72,.098,3],[-.46,.078,2],[.02,.105,2]])for(let j=0;j<n;j++)pot(x,.57+j*.034,.32+.004*j,r,r*1.65)
  pot(-.24,.57,.4,.06,.095)
  can(.34,.57,.3,.083,.17,1);can(.55,.57,.36,.071,.15,2,true);can(.75,.57,.29,.083,.17,3)
  // Alt raf: kova ve hortum kangalı
  lathe(tin,[-.6,.241,.33],Y,[[0,.012],[.098,.012],[.098,0],[.103,0],[.106,.02],[.137,.235],[.142,.24],[.139,.246],[.133,.243],[.1,.02],[0,.018]],36)
  for(const y of [.09,.185])lathe(tin,[-.6,.241+y,.33],Y,[[.104+y*.142,-.004],[.108+y*.142,0],[.104+y*.142,.004]],36)
  k.tube(S.bolt,Array.from({length:13},(_,j)=>{const t=pi*j/12;return [-.6+.143*Math.cos(t),.465+.03*Math.sin(t),.33+.14*Math.sin(t)]}),.003,26)
  const hose=Array.from({length:150},(_,j)=>{const a=j*.26,l=Math.floor(a/6.283);return new T.Vector3(.3+(.17+.006*Math.sin(l*2.4+a*.5))*Math.cos(a),.2545+.0038*a+.003*Math.sin(a*3.3+l),.34+(.17+.008*Math.cos(l*1.7))*Math.sin(a))})
  k.add(new T.TubeGeometry(new T.CatmullRomCurve3(hose),420,.0125,9),fit.skin(0x2c4a33,{rust:0,rough:.72,metal:0,env:.2}))
  lathe(S.brass,hose.at(-1),hose.at(-1).clone().sub(hose.at(-2)),[[.0128,-.006],[.0165,-.004],[.0165,.018],[.0125,.02],[.0125,.034],[.009,.034],[0,.02]],16)
 }
}

// Tekerlekli araba. Ayaklar ve tutamak tek borudan bükülür; iki rafın kenarı kıvrık sac.
export function cart(k,x,z,angle,medical){
 const {start,flush,place,contact,jar,wood,trim,ivory,nickel,red,torus,cyl,tube,box,fit,block:solid}=k
 const {S,lathe,rod,bolt,screw,run,plank,block,plate,put}=fit
 const paint=fit.skin(medical?0xc3bfa6:0x3f4543,{rust:medical?.25:.36,rough:.46,metal:.2,env:.35,size:.6})
 start(()=>place(x,z,angle,()=>{
  solid(0,0,1.02,.692);contact(0,0,1.58,1.12)
  const u=.405,v=.231
  for(const s of [-1,1]){
   run(S.bright,[[s*u,.125,v],[s*u,.93,v],[s*.482,1.022,v],[s*.482,1.022,-v],[s*u,.93,-v],[s*u,.125,-v]],.0125,{fit:null,R:.05,seg:14})
   lathe(S.rubber,[s*.482,1.022,-.12],Z,[[.0127,0],[.0168,.002],[.0168,.238],[.0127,.24]],16)
   for(const t of [-1,1]){
    // Döner teker: bilezik, çatal, lastik, göbek pimi
    const w=[s*(u+.012),.052,t*v-.018]
    lathe(S.steel,[s*u,.128,t*v],neg(Y),[[.0145,-.02],[.0165,-.018],[.0165,0],[.022,.003],[.022,.01],[0,.012]],18)
    for(const e of [-1,1]){block(S.steel,w[0]+e*.0185,.084,w[2]+.006,.0028,.068,.034,.0008);bolt([w[0]+e*.0198,w[1],w[2]],[e,0,0],.0055,S.bolt,.004)}
    block(S.steel,w[0],.1165,w[2]+.008,.04,.004,.036,.001)
    lathe(S.rubber,[w[0]-.0125,w[1],w[2]],X,[[.036,0],[.048,.001],[.0518,.005],[.0518,.02],[.048,.024],[.036,.025]],30)
    lathe(S.cast,[w[0]-.0135,w[1],w[2]],X,[[0,0],[.013,0],[.014,.004],[.034,.0055],[.0365,.002],[.0365,.025],[.034,.0215],[.014,.023],[.013,.027],[0,.027]],24)
   }
  }
  for(const y of [.228,.829]){
   block(paint,0,y,0,.79,.0035,.444,0)
   for(const s of [-1,1]){
    block(paint,0,y+.021,s*.223,.79,.042,.0035,.001);block(paint,s*.3935,y+.021,0,.0035,.042,.444,.001)
    rod(paint,[-.393,y+.043,s*.223],[.393,y+.043,s*.223],.0052,10);rod(paint,[s*.3935,y+.043,-.223],[s*.3935,y+.043,.223],.0052,10)
    for(const t of [-1,1]){
     put(new T.SphereGeometry(.0053,10,8),paint,[s*.3935,y+.043,t*.223]);screw([s*(u-.028),y+.02,t*.2248],[0,0,t],.006)
     lathe(S.steel,[s*u,y+.008,t*v],Y,[[.0127,0],[.0152,.001],[.0152,.025],[.0127,.026]],14)
    }
   }
  }
  // Alt raftaki iki kutu
  for(const s of [-1,1]){
   const a=.19*s
   plank(wood,a,.301,-.01,.34,.142,.37,{c:.005,seed:s*.3})
   plank(trim,a,.385,-.01,.352,.026,.382,{c:.005,size:1.64,seed:s*.5})
   block(S.brass,a,.318,.1758,.092,.042,.002,.0005);box(ivory,a,.318,.1772,.078,.028,.0008)
   for(const t of [-1,1])screw([a+t*.0425,.318,.1768],Z,.0028)
  }
  if(medical){
   for(let j=0;j<4;j++)jar(-.31+j*.135,.832,-.139,.77+j*.06)
   block(S.bright,.224,.834,.018,.276,.004,.325,.001)
   for(const s of [-1,1]){rod(S.bright,[.087,.8385,.018+s*.162],[.361,.8385,.018+s*.162],.005,10);rod(S.bright,[.224+s*.137,.8385,-.144],[.224+s*.137,.8385,.18],.005,10)}
   for(let i=0;i<3;i++){
    cyl(ivory,.146+i*.077,.8695,.02,.0345,.15,pi/2)
    for(let j=1;j<5;j++)torus(trim,.146+i*.077,.8695,.0952,.0065*j,.0006,0)
   }
   for(const s of [-1,1])tube(nickel,[[-.064,.837,.178],[-.135,.844,.153+s*.01],[-.32,.835,.075+s*.022]],.004)
  }else recorder()
 }))
 flush(medical?'Pansuman arabası':'Kayıt arabası')

 // Makaralı kayıt cihazı
 function recorder(){
  const cx=-.076,cz=-.023,top=.963
  plank(wood,cx,.896,cz,.568,.128,.366,{c:.008})
  block(S.grey,cx,top,cz,.548,.007,.346,.002)
  for(const s of [-1,1])for(const t of [-1,1]){
   block(S.brass,cx+s*.2765,.845,cz+t*.1755,.022,.03,.022,.003);screw([cx+s*.262,top+.0035,cz+t*.161],Y,.0045)
  }
  const tape=new T.MeshStandardMaterial({color:0x2a150c,roughness:.34,envMap:k.patina.envMap,envMapIntensity:.4})
  for(const [u,full] of [[-.21,.092],[.047,.066]]){
   const w=-.053,o=.973
   lathe(S.bright,[u,top,w],Y,[[.03,0],[.03,.006],[.012,.008],[.012,.03],[0,.03]],24)
   lathe(tape,[u,o,w],Y,[[.034,0],[full,0],[full,.0075],[.034,.0075]],44)
   lathe(S.grey,[u,o-.001,w],Y,[[.012,0],[.034,0],[.034,.0095],[.012,.0095]],24)
   for(const y of [o-.0022,o+.0082]){
    const disc=new T.Shape();disc.absarc(0,0,.112,0,2*pi)
    const c=new T.Path();c.absarc(0,0,.011,0,2*pi);disc.holes.push(c)
    for(let j=0;j<3;j++){
     const a=j*2*pi/3+.4,b=.42,p=new T.Path();p.absarc(0,0,.094,a-b,a+b,false);p.absarc(0,0,.045,a+b*.75,a-b*.75,true);p.closePath();disc.holes.push(p)
    }
    plate(S.bright,disc,.0016,[u,y,w],{bevel:.0005,rx:-pi/2,curve:28,steps:1})
   }
   lathe(S.red,[u,o+.009,w],Y,[[.0165,0],[.0165,.006],[.0145,.009],[.006,.01],[.006,.015],[0,.0155]],20)
  }
  // Bant yolu: kılavuz pimler ve kafa kapağı
  block(S.grey,-.08,top+.018,.083,.108,.03,.034,.004);block(S.steel,-.08,top+.034,.083,.094,.003,.022,.001)
  for(const u of [-.2,-.155,-.005,.035])lathe(S.bright,[u,top+.003,.085],Y,[[.0065,0],[.0065,.003],[.0035,.004],[.0035,.018],[.006,.019],[.006,.022],[0,.0225]],14)
  const strip=(a,b)=>k.add(new T.BoxGeometry(Math.hypot(b[0]-a[0],b[1]-a[1]),.0065,.0005),tape,(a[0]+b[0])/2,.9767,(a[1]+b[1])/2,0,-Math.atan2(b[1]-a[1],b[0]-a[0]))
  strip([-.293,-.012],[-.2035,.085]);strip([-.2035,.0888],[.0385,.0888]);strip([.0385,.087],[.107,-.026])
  // Tuşlar, ses göstergesi, düğmeler
  for(let i=0;i<6;i++){const u=-.324+i*.031;block(S.dark,u,top+.0045,.132,.028,.003,.034,.0005);plank(i===4?red:ivory,u,top+.012,.132,.0255,.013,.03,{c:.003,rx:.12})}
  block(S.dark,-.05,top+.0125,.133,.072,.018,.03,.003)
  const vu=new T.MeshStandardMaterial({roughness:.6,emissive:0x6b4a1c,emissiveIntensity:.25,map:k.texture(256,100,c=>{
   c.fillStyle='#e6d3a0';c.fillRect(0,0,256,100);c.strokeStyle='#241a10';c.lineWidth=3;c.beginPath();c.arc(128,170,125,-2.35,-.8);c.stroke()
   c.strokeStyle='#8c1d10';c.lineWidth=7;c.beginPath();c.arc(128,170,125,-1.2,-.8);c.stroke()
   for(let i=0;i<11;i++){const a=-2.35+i*.155;c.lineWidth=2.4;c.strokeStyle=i>7?'#8c1d10':'#241a10';c.beginPath();c.moveTo(128+125*Math.cos(a),170+125*Math.sin(a));c.lineTo(128+140*Math.cos(a),170+140*Math.sin(a));c.stroke()}
   c.strokeStyle='#15100a';c.lineWidth=3;c.beginPath();c.moveTo(128,170);c.lineTo(62,52);c.stroke();c.font='bold 22px Arial';c.fillStyle='#241a10';c.textAlign='center';c.fillText('VU',128,88)
  })})
  k.add(new T.PlaneGeometry(.062,.0235),vu,-.05,top+.0218,.133,-pi/2)
  for(const [u,r] of [[.045,.0165],[.098,.0215],[.158,.0165]]){
   lathe(S.brass,[u,top+.003,.131],Y,[[r*1.15,0],[r*1.15,.002],[r,.003],[r*.95,.018],[r*.85,.0205],[0,.021]],26)
   for(let j=0;j<18;j++){const a=j*pi/9;block(S.dark,u+r*.985*Math.cos(a),top+.0135,.131+r*.985*Math.sin(a),.0016,.012,.0012,0,{ry:-a})}
   block(S.red,u,top+.0243,.131-r*.45,.0018,.0008,r*.75,0)
  }
  // Ön yüzdeki hoparlör
  block(S.dark,cx,.9,.1605,.42,.075,.003,0)
  for(let j=0;j<9;j++)block(S.brass,cx,.868+j*.008,.1625,.425,.0028,.004,.0006)
  // Yedek bant kutuları
  for(let i=0;i<5;i++){
   const u=.262+i*.0225,h=.226-.006*(i%3)
   block(i===2?S.red:S.dark,u,.8325+h/2,-.012,.0205,h,.19-.004*(i%2),.0012)
   box(ivory,u,.875,.0835-.002*(i%2),.0145,.06,.0006);box(trim,u,.99,.0835-.002*(i%2),.0145,.004,.0006)
  }
 }
}
