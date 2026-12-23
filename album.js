import * as T from 'three'
import {upholstery} from './upholstery.js'

// Hatıralar albümü. Gövdesi salonla birleşir, ön kapağı extras.js'teki menteşede ayrı döner.
// Yerel eksen: sırt −x yanında, sayfalar y yukarı; kapalıyken kapağın altı y=.4905.
const pi=Math.PI
function board(k,m,brass,w,h,d,y){
 const {soft}=upholstery(k)
 soft(m,[0,y,0],w,h,d,{r:h*.49,crown:h*.12,tile:.3,cell:.05})
 // Köşeleri saran pirinç üçgenler
 for(const b of [-1,1]){
  const s=new T.Shape(),e=.034;s.moveTo(0,0);s.lineTo(-e,0);s.quadraticCurveTo(-e*.42,-e*.42,0,-e);s.lineTo(0,0)
  const g=new T.ExtrudeGeometry(s,{depth:h+.0006,bevelThickness:.0008,bevelSize:.0008,bevelSegments:2,curveSegments:8}).translate(0,0,-h/2-.0003).rotateX(-pi/2)
  if(b>0){g.scale(1,1,-1);const p=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<p.length;i+=9)for(const q of [p,n])for(let j=0;j<3;j++){const t=q[i+3+j];q[i+3+j]=q[i+6+j];q[i+6+j]=t}}
  k.add(g,brass,w/2+.0004,y,b*(d/2+.0004))
  k.add(new T.SphereGeometry(.0022,10,6).scale(1,.6,1),brass,w/2-.0085,y+h/2+.001,b*(d/2-.0085))
 }
}
export function albumBody(k,photo){
 const {add,mat,surfaces:{leather},brass,ivory,dark}=k
 const hide=mat(0x9c4a38,.78,{map:leather.map,normalMap:leather.normalMap,roughnessMap:leather.roughnessMap}),leaf=mat(0x4b4034,.96),glassine=mat(0xcdbf9f,.7)
 board(k,hide,brass,.368,.0085,.262,.4505)
 // Kara karton yapraklar, aralarında pelür. Uçları tam hizalı durmaz.
 for(let i=0;i<11;i++){
  const thin=i%2,y=.4568+i*.0031,j=.0017*Math.sin(i*2.7),q=.0014*Math.cos(i*4.1)
  add(new T.BoxGeometry(.344,thin?.0008:.0024,.244),thin?glassine:leaf,.005+j,y,q,0,.0025*Math.sin(i*3.3))
 }
 add(new T.PlaneGeometry(.344,.244),leaf,.0055,.4893,0,-pi/2)
 add(new T.PlaneGeometry(.218,.168),ivory,.03,.4896,0,-pi/2,.02);add(new T.PlaneGeometry(.206,.157),photo,.03,.49,0,-pi/2,.02)
 for(const a of [-1,1])for(const b of [-1,1])add(new T.CircleGeometry(.02,3,pi/4).rotateZ(Math.atan2(b,a)-pi/4+pi/6-.26),dark,.03+a*.1,.4903,b*.076*-1,-pi/2,.02)
 // Yuvarlak deri sırt, iki delikten geçen kordon ve püskülü
 add(new T.CylinderGeometry(.0225,.0225,.262,18,1,false,pi,pi).scale(.62,1,1).rotateX(pi/2),hide,-.176,.4695,0)
 const cord=mat(0xb08a4a,.9),wire=(pts,r,n=30)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,7),cord)
 wire([[-.186,.476,-.07],[-.1905,.47,-.03],[-.1905,.47,.03],[-.186,.476,.07]],.0022)
 wire([[-.186,.476,.07],[-.194,.466,.1],[-.192,.455,.134],[-.182,.4495,.15],[-.165,.4485,.163]],.0022)
 for(let i=0;i<14;i++){const a=i/14*2*pi;wire([[-.165,.4495,.163],[-.157+.004*Math.cos(a),.4485+.0025*Math.abs(Math.sin(a)),.172],[-.143+.012*Math.sin(a),.4482,.184+.012*Math.cos(a)]],.0007,8)}
 // Eski gövdenin doku payı
 for(let i=0;i<5;i++)k.rnd()
}
// Kapak: menteşesi x=0'da, +x yönüne uzanır.
export function albumCover(service,pivot,archive){
 const {leather}=service.surfaces,parts=[]
 const add=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x+.181,y,z);const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;pivot.add(o);parts.push(o)}
 const hide=new T.MeshStandardMaterial({color:0x9c4a38,roughness:.78,map:leather.map,normalMap:leather.normalMap,roughnessMap:leather.roughnessMap})
 const brass=new T.MeshStandardMaterial({color:0xb98c46,roughness:.36,metalness:.6,envMap:service.patina.envMap,envMapIntensity:.8})
 board({add},hide,brass,.366,.0085,.262,.0005)
 // Yaldız baskı: deriye gömülü çizgi, yer yer dökülmüş
 const gilt=service.texture(1024,704,c=>{
  c.clearRect(0,0,1024,704);c.strokeStyle=c.fillStyle='#d9ab5c'
  c.lineWidth=7;c.strokeRect(46,46,932,612);c.lineWidth=2.5;c.strokeRect(64,64,896,576)
  for(const [x,y,a] of [[64,64,0],[960,64,1],[960,640,2],[64,640,3]]){
   c.save();c.translate(x,y);c.rotate(a*pi/2);c.lineWidth=4
   for(const [r,s] of [[74,0],[52,.12],[30,.2]]){c.beginPath();c.arc(0,0,r,s,pi/2-s);c.stroke()}
   for(let i=1;i<4;i++){c.save();c.rotate(i*pi/8);c.beginPath();c.ellipse(100,0,20,8,0,0,7);c.fill();c.restore()}c.restore()
  }
  c.textAlign='center';c.font='italic 124px Georgia';c.fillText('Hatıralar',512,350);c.font='50px Georgia';c.fillText('Ağustos  1957',512,446)
  c.lineWidth=3;c.beginPath();c.moveTo(382,384);c.lineTo(642,384);c.stroke();c.save();c.translate(512,384);c.rotate(pi/4);c.fillRect(-9,-9,18,18);c.restore()
  c.globalCompositeOperation='destination-out';for(let i=0;i<900;i++){c.globalAlpha=.25+(i*37%60)/100;c.beginPath();c.arc(i*389%1024,i*211%704,.8+i%4,0,7);c.fill()}
 })
 const print=new T.MeshStandardMaterial({map:gilt,color:0xffe2ae,roughness:.4,metalness:.45,envMap:service.patina.envMap,envMapIntensity:.7,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
 add(new T.PlaneGeometry(.352,.248),print,0,.0062,0,-pi/2)
 // İç yüz: ebru kâğıt ve yapışık aile fotoğrafı
 const paste=new T.MeshStandardMaterial({roughness:.95,map:service.texture(512,352,c=>{
  c.fillStyle='#5b4636';c.fillRect(0,0,512,352)
  for(let i=0;i<70;i++){c.strokeStyle=['#8a6a4a','#33423f','#a58d68','#472a22'][i%4];c.lineWidth=2+i%4;c.beginPath();for(let x=0;x<=512;x+=16)c.lineTo(x,i*5.4+9*Math.sin(x*.03+i*.55)+6*Math.sin(x*.071-i*.3));c.stroke()}
 })})
 const photo=new T.MeshBasicMaterial({map:archive,color:0xb9a88d}),border=new T.MeshStandardMaterial({color:0xd9ccb0,roughness:.8})
 add(new T.PlaneGeometry(.35,.246),paste,0,-.0045,0,pi/2);add(new T.PlaneGeometry(.279,.187),border,0,-.0049,0,pi/2);add(new T.PlaneGeometry(.267,.175),photo,0,-.0052,0,pi/2)
}
