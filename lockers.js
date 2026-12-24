import * as T from 'three'
import {motion} from './interact.js'
import * as sound from './sound.js'

// Atölyenin batı duvarındaki beş soyunma dolabı: boyalı sac, preslenmiş havalandırma
// yarıkları, köşebent ayaklar. Her kapak gerçekten açılır; yarıklar gerçek deliktir, içeriden
// oda onların arasından görünür. Yerel eksen: x sıra boyunca, z odaya doğru.
const pi=Math.PI,X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
const N=5,W=.41,D=.49,LOW=.12,H=1.8,T0=.0125
const AT=[3.812,-6.46]
// Kapak: menteşe solda, kanat +x yönünde.
const DW=W-.03,DH=H-.07,TURN=1.95
// Dolabın dünyadaki ortası (z). 0 kapıya en uzak olan.
export const LOCKERS=Array.from({length:N},(_,i)=>({x:AT[0]+D,z:AT[1]-(i-(N-1)/2)*W}))
const slots=[...Array.from({length:8},(_,i)=>1.292+i*.036),...Array.from({length:4},(_,i)=>.24+i*.036)]

export function lockerRow(k,scene){
 const {start,flush,place,contact,block:solid,fit}=k,{S,lathe,rod,screw,rivet,block,plate}=fit
 const paint=fit.skin(0x5f6d62,{rust:.47,rough:.5,metal:.24,env:.32,size:.95,photo:.3})
 const inner=fit.skin(0x343b36,{rust:.4,rough:.7,metal:.15,env:.12,size:.8})
 const top=LOW+H,half=N*W/2
 start(()=>place(...AT,pi/2,()=>{
  solid(0,D/2,N*W,D);contact(0,D/2+.03,N*W*1.2,D*1.9)
  // Bölmeler, sırt, taban ve tavan
  for(let i=0;i<=N;i++){
   const x=-half+i*W,edge=i===0||i===N
   block(edge?paint:inner,x+(i===0?T0/2:i===N?-T0/2:0),LOW+H/2,D/2,T0,H,D-.004,.001)
   block(paint,x+(i===0?.011:i===N?-.011:0),LOW+H/2,D-.008,.022,H,.016,.0015)
   for(const z of [.045,D-.045]){block(S.cast,x*.985,LOW/2,z,.034,LOW,.034,.002);block(S.cast,x*.985,.004,z,.062,.008,.062,.001)}
  }
  block(inner,0,LOW+H/2,.006,N*W-.02,H-.01,.008,0)
  block(paint,0,top-.006,D/2,N*W+.012,.012,D+.012,.002);block(inner,0,LOW+.012,D/2,N*W-.02,.012,D-.02,0)
  for(const y of [LOW+.017,top-.029])block(paint,0,y,D-.008,N*W,.034,.0165,.0015)
  for(let i=0;i<N;i++){
   const x=-half+(i+.5)*W
   // Şapka rafı, askı çubuğu, iki kanca
   block(inner,x,top-.17,D/2-.02,W-.03,.008,D-.09,0);block(inner,x,top-.182,D-.068,W-.03,.026,.006,0)
   rod(S.steel,[x-W/2+.012,top-.225,D*.42],[x+W/2-.012,top-.225,D*.42],.007,8)
   for(const s of [-1,1])screw([x+s*W*.32,top-.027,D],Z,.0045)
  }
  // Üstünde unutulmuş iki teneke
  for(const [x,z,r,h] of [[.62,.2,.052,.12],[.76,.27,.04,.09]])lathe(S.grey,[x,top,z],Y,[[0,0],[r,0],[r,.004],[r*.97,.007],[r*.97,h-.008],[r,h-.005],[r,h],[r*.86,h-.001],[r*.84,h-.006],[0,h-.006]],24)
 }))
 flush('Soyunma dolapları')

 const digits=new T.MeshStandardMaterial({color:0xcfc9b4,roughness:.6,map:k.texture(640,96,(c,w,h)=>{
  c.fillStyle='#ded6bd';c.fillRect(0,0,w,h);c.textAlign='center';c.font='bold 76px Arial';c.fillStyle='#22241f'
  for(let i=0;i<N;i++)c.fillText(String(i+1),64+i*128,76)
  for(let i=0;i<260;i++){c.fillStyle=i%3?'#5a30182c':'#2a1a1050';c.beginPath();c.ellipse(i*137%w,i*61%h,1+i%6,1+i%4,i,0,7);c.fill()}
 })})
 const doors=LOCKERS.map(({z},i)=>{
  // Her kapağın pası ayrı yerde olsun diye parça kaydırılmış kurulur, örgü geri çekilir.
  const leaf=new T.Group(),skin=new T.Group(),off=[1.7*i,.61*i,.9*i]
  leaf.name='Dolap kapağı '+(i+1);leaf.position.set(AT[0]+D+.001,LOW+.036,z+DW/2);leaf.rotation.y=pi/2;skin.position.set(-off[0],-off[1],-off[2]);leaf.add(skin);scene.add(leaf)
  start(()=>place(off[0],off[2],0,()=>face(i),off[1]));flush(leaf.name,skin)
  const m=motion({speed:2.2,move:e=>{leaf.rotation.y=pi/2-TURN*e}})
  return {leaf,motion:m,get open(){return m.open},
   set(v,o={}){if(m.open===v)return;m.toggle();if(!o.silent)sound.at(v?'dolap-sac-ac':'dolap-sac-kapat',[AT[0]+D,1.2,z],{volume:v?.8:.75,delay:v?0:.16,near:1.7,...o})},
   reset(){m.open=false;m.t=0;leaf.rotation.y=pi/2}}
 })
 return {doors}

 // Kapak başına dört malzeme: beş kapak bir bakışta çok çizim çağrısı etmesin.
 function face(i){
  const x=DW/2,s=new T.Shape(),y0=LOW+.036
  s.moveTo(0,0);s.lineTo(DW,0);s.lineTo(DW,DH);s.lineTo(0,DH);s.closePath()
  for(const y of slots){
   // Uçları yuvarlak yarık
   const h=new T.Path(),a=.104,r=.0088,v=y-y0;h.moveTo(x-a,v-r);h.absarc(x-a,v,r,-pi/2,pi/2,true);h.lineTo(x+a,v+r);h.absarc(x+a,v,r,pi/2,-pi/2,true);h.closePath();s.holes.push(h)
   block(paint,x,v+.0125,.0052,.214,.0035,.011,.001,{rx:.55})
  }
  plate(paint,s,.0016,[0,0,0],{bevel:0,curve:6});plate(inner,s,.0008,[0,0,-.0016],{bevel:0,curve:6})
  // Kenardaki bükümler ve sırt kuşağı
  for(const u of [.006,DW-.006])block(inner,u,DH/2,-.0095,.012,DH,.016,.001)
  for(const v of [.006,DH-.006])block(inner,x,v,-.0095,DW,.012,.016,.001)
  block(inner,x,.83,-.006,DW-.03,.05,.01,.001)
  for(const v of [.16,DH-.16])for(let j=0;j<3;j++)lathe(S.steel,[0,v-.033+j*.022,.004],Y,[[0,0],[.0062,0],[.0066,.001],[.0066,.021],[.0062,.022],[0,.022]],10)
  // Kol yuvası, mandal, asma kilit halkası
  block(inner,DW-.052,.845,.0014,.044,.12,.002,0);for(const u of [-1,1])block(S.steel,DW-.052+u*.024,.845,.004,.005,.13,.008,.001)
  block(S.steel,DW-.052,.915,.004,.052,.006,.008,.001);block(S.steel,DW-.052,.775,.004,.052,.006,.008,.001)
  block(S.steel,DW-.052,.862,.0105,.018,.06,.011,.003,{rx:-.12});rod(S.steel,[DW-.063,.82,.006],[DW-.041,.82,.006],.0042,8)
  // Emaye numara
  block(S.steel,x,1.075,.0022,.086,.062,.003,.001)
  const g=new T.PlaneGeometry(.076,.052),uv=g.attributes.uv;for(let j=0;j<4;j++)uv.setXY(j,(uv.getX(j)*.62+.19+i)/N,uv.getY(j));k.add(g,digits,x,1.075,.0043)
  for(const u of [-1,1])rivet(S.steel,[x+u*.0405,1.075,.0037],Z,.0032)
 }
}
