import * as T from 'three'
import {drumShape} from './puzzle-models.js'
import {tumbler,digitBand,digitSheet} from './tambur.js'
import {brassKey} from './lock-plate.js'
import {specimen} from './graft.js'

// Kapının yanına vidalı anahtar dolabı. Dört tamburun üstünde dört bitki işareti durur; rakamı
// aynı işaretli levhadaki kesik sayısı verir. Doğru dizide dil düşer, kapak kendiliğinden aralanır.
// Tamburlar yakın planda çevrilir (tambur.js); view oraya kameranın ve ışığın yerini verir.
export const MARKS=['flower','thorn','leaf','berry']
const pi=Math.PI,SIZE=.55,GAP=.073
export function keyCabinet(k,parent,{at,yaw=0}){
 const {S,lathe,screw,rivet,block,rod,skin}=k.fit
 const box=new T.Group(),lid=new T.Group(),key=new T.Group();box.name='Anahtar dolabı';box.position.set(...at);box.rotation.y=yaw;parent.add(box);box.add(lid,key)
 const paint=skin(0x56604a,{rust:.38,under:0x4a2b18,rough:.62,metal:.12,env:.2,size:.42}),dark=S.dark
 const w=.34,h=.46,d=.094,cut=-.072
 k.start(()=>{
  // Sac gövde: arkalık, dört yan, tambur yuvası
  block(paint,0,0,.002,w,h,.004,.001);for(const s of [-1,1])block(paint,s*(w/2-.002),0,d/2,.004,h,d,.0015);block(paint,0,h/2-.002,d/2,w,.004,d,.0015);block(paint,0,-h/2+.002,d/2,w,.004,d,.0015)
  block(paint,0,cut,d/2,w-.006,.004,d-.004,.001);block(dark,0,(h/2+cut)/2,.0045,w-.01,h/2-cut-.01,.0012,0);block(dark,0,(-h/2+cut)/2,.012,w-.01,h/2+cut-.01,.001,0);block(paint,0,cut-.027,d,w,.05,.005,.0015)
  // Tamburların önündeki döküm çerçeve; pencerede öndeki rakamın üstündeki ve altındaki de görünür.
  // Uçtaki dikmeler dardır: dört pencere eşittir, dört tamburun da iki halkası görünür.
  const y=-.175,f=d+.002
  block(S.cast,0,y+.0405,f,w,.018,.012,.002);block(S.cast,0,y-.042,f,w,.021,.012,.002)
  for(let i=0;i<5;i++){const e=i===0||i===4;block(S.cast,e?(i-2)/2*(w/2-.0176):(i-2)*GAP,y,f,e?.0352:.0225,.067,.012,.002)}
  for(let i=0;i<4;i++)for(const s of [-1,1]){const p=new T.Shape(),x=(i-1.5)*GAP;p.moveTo(-s*.0058,.0042);p.lineTo(s*.0008,0);p.lineTo(-s*.0058,-.0042);p.closePath();k.fit.plate(S.brass,p,.0012,[x-s*.0298,y,f+.0068],{bevel:0})}
  for(const s of [-1,1])for(const e of [-1,1])screw([s*(w/2-.012),y+e*.0412-.0006,f+.006],[0,0,1],.0042)
  // Duvara dört vida, iç kancalar ve boş künyeler
  for(const s of [-1,1])for(const e of [.18,-.06])screw([s*.14,e,.0052],[0,0,1],.006)
  block(S.steel,0,.128,.0075,.27,.022,.004,.001)
  for(let i=0;i<5;i++){const x=-.108+i*.054;k.tube(S.brass,[[x,.13,.009],[x,.126,.026],[x,.116,.032],[x,.114,.04],[x,.122,.044]],.0021,14);lathe(S.brass,[x,.155,.0045],[0,0,1],[[.0105,0],[.0105,.0016],[0,.0018]],22);if(i!==3)for(const q of [-1,1])k.ball(dark,x+q*.002,.108,.0075,.0012,.0016,.0008)}
  // Menteşe
  for(let i=0;i<7;i++)lathe(i%2?S.steel:S.cast,[-w/2-.002,-.066+i*.038,d+.003],[0,1,0],[[0,0],[.0046,0],[.005,.001],[.005,.036],[.0046,.037],[0,.037]],12)
 })
 // Duvara vuran temas gölgesi
 k.start(()=>k.fit.stain((c,a,b)=>{c.filter='blur(16px)';c.fillStyle='#0c0805b0';c.fillRect(34,34,a-68,b-68)},w+.13,h+.13,[0,-.012,.0004]))
 k.flush('Anahtar dolabı',box)
 // Kapak: sol kenardan açılır. Üstünde yalnız mandal; yazı yok.
 lid.position.set(-w/2,0,d+.003)
 const lh=h/2-cut-.004,ly=(h/2+cut)/2+.001
 k.start(()=>{
  block(paint,w/2,ly,0,w-.002,lh,.005,.0015);for(const s of [-1,1]){block(paint,w/2,ly+s*(lh/2-.018),.0035,w-.05,.006,.004,.0015);block(paint,w/2+s*(w/2-.026),ly,.0035,.006,lh-.036,.004,.0015)}
  block(S.steel,w-.03,ly-.02,.005,.03,.064,.004,.001);for(const e of [-1,1])rivet(S.steel,[w-.03,ly-.02+e*.025,.007],[0,0,1],.004)
  lathe(S.brass,[w-.03,ly-.02,.006],[0,0,1],[[.012,0],[.012,.004],[.0065,.007],[.0065,.016],[.0135,.02],[.0135,.026],[.011,.029],[0,.03]],26)
  // Kapağın içinde silinmiş bir liste
  k.add(new T.PlaneGeometry(.2,.21),k.mat(0xd8caa6,.95,{side:T.DoubleSide,map:k.texture(256,268,(c,a,b)=>{c.fillStyle='#c4b288';c.fillRect(0,0,a,b);c.fillStyle='#3d2d1b';c.font='italic 21px "Segoe Print", Georgia';['Sera','Pompa','Servis','Merdiven','Oda   (yedek)'].forEach((t,i)=>{c.fillText(t,26,48+i*44);if(i<4)c.fillRect(20,42+i*44,100+i*9,2)})})}),w/2,ly,-.0036,0,pi)
 })
 k.flush('Anahtar dolabının kapağı',lid)
 // İşaret şeridi: pirince kazınmış dört bitki
 const plate=new T.Mesh(new T.PlaneGeometry(.31,.0465),new T.MeshStandardMaterial({color:0xa89c84,roughness:.55,metalness:.2,map:k.texture(1240,186,(c,a,b)=>{
  c.fillStyle='#b2905a';c.fillRect(0,0,a,b);for(let i=0;i<900;i++){c.fillStyle=i%2?'#5b431c1e':'#e8cf9a1e';c.fillRect(i*137%a,i*61%b,2+i%46,1)}
  c.strokeStyle='#4b3413';c.lineWidth=5;c.strokeRect(8,8,a-16,b-16);MARKS.forEach((m,i)=>specimen(c,m,a/2+(i-1.5)*GAP/.31*a,b/2+4,142,'#2a1a0a','#b2905a'))})}))
 plate.position.set(0,cut-.028,d+.0032);plate.name='Dört işaret';box.add(plate)
 const digits=new T.MeshStandardMaterial({color:0xcfc7b2,roughness:.55,map:digitSheet([{paper:'#e6dfc6',ink:'#1b1814',font:'bold 194px "Times New Roman",serif',wear:1.2}])})
 const rim=new T.MeshStandardMaterial({color:0x94713a,roughness:.38,metalness:.5}),band=digitBand(),shape=drumShape()
 const drums=MARKS.map((_,i)=>{
  const g=new T.Group();g.position.set((i-1.5)*GAP,-.175,d-.031);g.rotation.y=pi/2;g.scale.setScalar(SIZE);box.add(g)
  const drum=new T.Mesh(shape,rim),face=new T.Mesh(band,digits);drum.castShadow=drum.receiveShadow=face.receiveShadow=true;drum.add(face);g.add(drum)
  return tumbler(drum)
 })
 // Dört tambur ve damgalar tek hedeftir.
 const hitDials=new T.Mesh(new T.BoxGeometry(w,.17,.05),rim);hitDials.visible=false;hitDials.position.set(0,-.15,d);box.add(hitDials)
 // Kancadaki yedek anahtar
 key.position.set(.054,.112,.039);key.rotation.set(0,0,-pi/2);brassKey(k,key,{at:[.0645,0,0],scale:.62,yaw:0});key.rotation.x=pi/2;key.rotation.order='ZXY'
 const hitKey=new T.Mesh(new T.BoxGeometry(.12,.2,.08),rim);hitKey.visible=false;hitKey.position.set(.054,.05,.05);box.add(hitKey)
 const hitLid=new T.Mesh(new T.BoxGeometry(w,lh,.02),rim);hitLid.visible=false;hitLid.position.set(w/2,ly,0);lid.add(hitLid)

 const code=[0,0,0,0];let open=0,want=0,shake=0
 return {box,lid,key,drums,hits:{lid:hitLid,key:hitKey,dials:hitDials},code,
  view:{frame:box,eye:[0,-.112,d+.372],look:[0,-.147,d],lamp:[-.42,.36,1.15],fov:47,power:120,axis:0,out:.009,shade:.7,warm:.1,drums:MARKS.map((_,i)=>({at:[(i-1.5)*GAP,-.175,d+.004],rise:.0335}))},
  get open(){return want>0},get wide(){return open>.85},
  set(digits){digits.forEach((n,i)=>{code[i]=n;drums[i].set(n)});want=open=0;lid.rotation.y=0;key.visible=true},
  spin(i,n=1){drums[i].spin(n);code[i]=drums[i].value},
  release(){want=1},rattle(){shake=1},
  tick(dt){
   let moved=false
   for(const d of drums)if(d.tick(dt))moved=true
   if(shake>0){shake=Math.max(0,shake-dt*2.4);lid.rotation.y=-.012*Math.sin(shake*31)*shake;moved=true}
   else if(open!==want){open=Math.min(want,open+dt*1.35);lid.rotation.y=-1.95*open*open*(3-2*open);moved=true}
   return moved
  }}
}
