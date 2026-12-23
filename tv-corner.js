import * as T from 'three'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {forms} from './forms.js'

// 1990'ların televizyon köşesi: kaplama sehpa, tüplü televizyon, video, kasetler, ev telefonu
// ve kumanda. Ekranın malzemesi (k.tv), yüzeyi ve yeri değişmez: kaset (tape.js) ve etkileşim
// kutuları (extras.js) onlara bağlı.
const pi=Math.PI,{sin,cos,abs,sign,min,max,hypot}=Math,V=T.Vector3
const shared=new WeakMap()
function set(k){
 if(shared.has(k))return shared.get(k)
 const f=forms(k),vc={vertexColors:true},{surfaces,patina}=k,env=e=>({envMap:patina.envMap,envMapIntensity:e})
 // İnce kumlanmış plastik: uzakta düz, yakında tanecikli.
 const grain=k.texture(256,256,(c,w,h)=>{const d=c.createImageData(w,h);let n=41;for(let i=0;i<w*h;i++){n=Math.imul(n,48271)>>>0;const v=112+(n%61);d.data.set([v,v,v,255],i*4)}c.putImageData(d,0,0)})
 grain.colorSpace=T.NoColorSpace
 const abs_=(c,r,e=.3)=>f.tiled(k.mat(c,r,{...vc,...env(e),bumpMap:grain,bumpScale:.16}),.09)
 const m={
  f,
  veneer:f.tiled(k.mat(0x9a6a45,.46,{...vc,...env(.22),map:surfaces.oak.map,normalMap:surfaces.oak.normalMap,normalScale:new T.Vector2(.35,.35)}),1.15),
  edge:f.tiled(k.mat(0x7d5438,.5,{...vc,...env(.2),map:surfaces.trim.map,normalMap:surfaces.trim.normalMap,normalScale:new T.Vector2(.3,.3)}),1.2),
  shell:abs_(0x2b2927,.6),bezel:abs_(0x353230,.5,.36),gloss:abs_(0x121212,.22,.6),grey:abs_(0x5d5a54,.48),cream:abs_(0xb9ab8c,.44,.34),
  sheet:f.tiled(k.mat(0x33353a,.5,{...vc,...env(.35),metalness:.35,bumpMap:grain,bumpScale:.1}),.1),
  metal:k.mat(0x8d8a80,.34,{...vc,...env(.8),metalness:.75}),brass:k.mat(0xa9803f,.36,{...vc,...env(.75),metalness:.7}),
  rubber:k.mat(0x0d0d0d,.9,vc),led:k.lit(1.2,.09,.03),red:abs_(0x8c1f16,.4,.4)
 }
 shared.set(k,m);return m
}
// Aynı sayıda noktalı kapalı halkaları birbirine diker.
function skin(loops,{cap=false,back=false,crease=.6}={}){
 const n=loops[0].length,pos=[],uv=[],ix=[]
 loops.forEach((l,i)=>l.forEach((p,j)=>{pos.push(p.x,p.y,p.z);uv.push(j/n,i);if(i){const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;ix.push(a,b,a+n,b,b+n,a+n)}}))
 const close=(l,base,s)=>{const c=new V();for(const p of l)c.add(p);c.divideScalar(n);const o=pos.length/3;pos.push(c.x,c.y,c.z);uv.push(.5,.5);for(let j=0;j<n;j++)s?ix.push(o,base+j,base+(j+1)%n):ix.push(o,base+(j+1)%n,base+j)}
 if(cap)close(loops.at(-1),(loops.length-1)*n,true)
 if(back)close(loops[0],0,false)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
 return toCreasedNormals(g,crease)
}
// Birim karenin çevresi; köşelere yakın sıklaşır.
const EDGE=(()=>{const a=[],n=14;for(let s=0;s<4;s++)for(let i=0;i<n;i++){const t=-cos(pi*i/n);a.push(s===0?[t,-1]:s===1?[1,t]:s===2?[-t,1]:[-1,-t])}return a})()
const rounded=(a,b,r,z,cx=0,cy=0)=>EDGE.map(([u,v])=>{
 let x=u*a,y=v*b;const dx=abs(x)-(a-r),dy=abs(y)-(b-r)
 if(dx>0&&dy>0){const l=hypot(dx,dy);x=sign(x)*(a-r+dx/l*r);y=sign(y)*(b-r+dy/l*r)}
 return new V(cx+x,cy+y,z)
})
// Üst yüzlerde biriken toz, alt kenarlarda koyuluk
const dust=(f,list,level=1.7)=>f.stain(list,(x,y,z,nx,ny)=>{const u=max(0,ny);if(u<.5)return null;const n=.8+.2*sin(x*41+z*23)*sin(z*57-x*13),q=1+(level-1)*u*u*n;return [q*1.04,q,q*.92]})

export function tvStand(k){
 const {f,veneer,edge,brass,rubber,metal}=set(k),{slab,turn,frame,screw,disk,rod,bend,settle}=f
 const w=2.224,h=.636,d=.52,x0=w/2,ym=.165
 k.block(0,0,w,.53);k.contact(0,0,w*1.31,1.06)
 // Konik ayaklar, pirinç pabuçlar
 for(const s of [-1,1])for(const z of [-.19,.19]){
  turn(edge,s*(x0-.14),0,z,[[.0135,.032],[.024,.13],[.0265,ym-.012],[.034,ym-.008],[.034,ym+.002],[0,ym+.002]],0,0,22)
  turn(brass,s*(x0-.14),0,z,[[0,.0],[.0135,.0],[.0145,.004],[.0148,.034],[.0135,.037]],0,0,20)
 }
 slab(veneer,0,ym+.011,0,w-.02,.026,d-.02,.004)
 for(const s of [-1,1])slab(veneer,s*(x0-.013),(ym+h)/2,0,.026,h-ym-.026,d-.01,.004)
 for(const s of [-1,1])slab(veneer,s*.362,(ym+h)/2,-.006,.022,h-ym-.05,d-.045,.003)
 slab(edge,0,(ym+h)/2,-.235,w-.06,h-ym-.05,.012,.002)
 // Tabla: masif kenar çıtası, kaplama ortası
 slab(edge,0,h-.014,0,w+.026,.028,d+.03,.011,0,0,0,3);slab(veneer,0,h-.0005,0,w-.02,.004,d-.016,.0015)
 slab(edge,0,h-.034,.008,w-.004,.014,d-.004,.004)
 // Göbekli iki kapak
 for(const s of [-1,1]){
  const a=.38,b=x0-.032,cx=s*(a+b)/2,cw=b-a,y0=ym+.03,y1=h-.046,cy=(y0+y1)/2,ch=y1-y0,z=.238
  frame(veneer,cx,cy,z,cw-.13,ch-.13,[[0,-.011],[0,.004],[.006,.008],[.012,.0105],[.063,.0105],[.065,.008],[.065,-.011]])
  slab(veneer,cx,cy,z-.004,cw-.124,ch-.124,.008,.001)
  frame(edge,cx,cy,z,cw-.23,ch-.23,[[.034,.0],[.028,.006],[.012,.0085],[.004,.007],[0,.0045]])
  slab(veneer,cx,cy,z+.0022,cw-.228,ch-.228,.0055,.002)
  // Kulp: aynalı pirinç, ortası boğumlu; dönem malı
  const px=s*(a+.034),pz=z+.0105
  slab(brass,px,cy+.01,pz+.001,.018,.118,.0025,.001);for(const e of [-1,1]){screw(brass,px,cy+.01+e*.05,pz+.002,.0032);turn(brass,px,cy+.01+e*.034,pz+.002,[[.0062,0],[.0062,.002],[.0036,.004],[.0034,.017]],pi/2,0,14)}
  rod(brass,bend([[px,cy-.03,pz+.019],[px,cy+.05,pz+.019]],.01,2),t=>.0035+.0017*Math.exp(-(((t-.5)/.2)**2)),12)
  turn(brass,px,cy-.075,pz+.0005,[[.0068,0],[.0068,.0015],[.005,.0022],[0,.0022]],pi/2,0,16);slab(rubber,px,cy-.077,pz+.0026,.0014,.006,.0004,.0001)
  for(const e of [-1,1])for(let i=0;i<3;i++)turn(brass,s*(b+.002),cy+e*ch*.34-.018+i*.0125,z+.012,[[0,0],[.0038,0],[.0038,.0118],[0,.0118]],0,0,10)
 }
 // Orta göz: videonun rafı, altında kablo ve boş kasetler
 slab(veneer,0,.236,-.01,.70,.018,d-.06,.003);slab(brass,0,.236,.2215,.70,.0035,.0015,.0004)
 rod(rubber,f.smooth([[-.05,.36,-.215],[-.13,.2,-.19],[-.2,.19,-.05],[-.1,.186,.05],[.02,.187,-.02],[-.06,.188,-.12],[-.18,.187,-.03],[-.02,.186,.09],[.12,.2,-.1],[.2,.4,-.21]],70),.0032,6)
 for(let i=0;i<3;i++)cassette(k,.17+.012*i,.193+.027*i,.05,.12-.16*i,null)
 settle({cell:.015,reach:.2,low:.16})
}
// VHS kaset: iki yarım gövde, kapak, sırt etiketi
function cassette(k,x,y,z,ry,title,sleeve=0x2a2622){
 const {f,shell,gloss}=set(k),{slab,made}=f
 const from=made.length
 k.place(x,z,ry,()=>{
  if(title){
   // Karton kılıf; sırtı öne bakar
   const card=k.mat(sleeve,.82,{vertexColors:true})
   slab(card,0,0,0,.198,.0268,.108,.0012);slab(shell,0,0,.0537,.189,.0232,.002,.0006)
   k.add(new T.PlaneGeometry(.162,.0165),label(k,title),0,.0005,.0549)
  }else{slab(shell,0,-.0062,0,.188,.0122,.104,.0016);slab(shell,0,.0062,0,.188,.0122,.104,.0016);slab(gloss,0,0,.0505,.186,.0225,.004,.001)}
 },y)
 return made.slice(from)
}
function label(k,text){
 return k.art(k.texture(512,52,(c,w,h)=>{
  c.fillStyle='#cdc3a2';c.fillRect(0,0,w,h);c.fillStyle='#8a2a1c';c.fillRect(0,0,58,h);c.fillStyle='#e8dfc4';c.font='bold 25px Arial';c.fillText('E180',3,35,52)
  c.strokeStyle='#8f8a7666';c.beginPath();c.moveTo(70,h-9);c.lineTo(w-10,h-9);c.stroke()
  c.fillStyle='#22305c';c.font='italic bold 36px "Segoe Print","Comic Sans MS",Georgia';c.fillText(text,82,38,410)
  for(let i=0;i<60;i++){c.fillStyle='#4a331b22';c.beginPath();c.arc(i*97%w,i*31%h,1+i%6,0,7);c.fill()}
 }),.05)
}

export function television(k){
 const S=set(k),{f,shell,bezel,gloss,grey,metal,rubber,led}=S,{slab,turn,rod,put,project,settle,screw,smooth,made,sweep,disk}=f
 k.contact(0,0,1.2,.72,.6385)
 const oy=1.046,A=.4565,B=.333
 // Döner ayak
 turn(shell,0,.639,.02,[[0,0],[.2,0],[.212,.006],[.212,.014],[.17,.026],[.15,.03],[.15,.06]],0,0,56);slab(shell,0,.703,.03,.56,.026,.36,.012)
 // Tüpün kenarı ve çevresindeki derin pah
 const tube=(q,z)=>EDGE.map(([u,v])=>new V(q*u*.35*(1-.066*v**6),1.07+q*v*.255*(1-.077*u**6),z))
 const face=.327
 const mask=skin([tube(1.004,.262),tube(.985,.3005),tube(.992,.304),rounded(.366,.271,.05,.3155,0,1.07),rounded(.3745,.2795,.055,face-.002,0,1.07),rounded(.378,.283,.057,face,0,1.07)].reverse())
 put(project(mask,gloss),gloss)
 const rows=[rounded(.378,.283,.057,face,0,1.07),rounded(A-.012,B-.012,.03,face,0,oy),rounded(A-.0035,B-.0035,.036,face-.0035,0,oy),rounded(A,B,.038,face-.012,0,oy),rounded(A,B,.038,.17,0,oy),rounded(A-.004,B-.004,.036,.1665,0,oy),rounded(A-.004,B-.004,.036,.162,0,oy),rounded(A,B,.038,.158,0,oy),rounded(A,B,.038,-.02,0,oy),rounded(A-.012,B-.01,.05,-.036,0,oy)]
 const front=skin(rows.reverse(),{crease:.5});put(project(front,bezel),bezel)
 // Arka kapak: huniye doğru daralır
 const rear=skin([rounded(.13,.1,.03,-.285,0,oy+.01),rounded(.19,.16,.05,-.28,0,oy+.01),rounded(.27,.225,.07,-.235,0,oy+.005),rounded(.36,.275,.07,-.15,0,oy),rounded(.42,.305,.06,-.075,0,oy),rounded(A-.016,B-.014,.05,-.036,0,oy)],{back:true,crease:.7});put(project(rear,shell),shell)
 for(let i=0;i<13;i++)for(const s of [-1,1])slab(rubber,s*.21,oy+B-.0002,-.012+i*.0135,.3,.0012,.0052,.0004)
 for(let i=0;i<12;i++)for(const s of [-1,1])slab(rubber,s*(A-.0002),oy-.13+i*.018,.055,.0012,.0065,.15,.0004)
 // Hoparlör ızgaraları: gömük panelde yatay dilimler
 for(const s of [-1,1]){
  slab(rubber,s*.4165,1.07,face-.0005,.039,.45,.0022,.0006)
  for(let i=0;i<38;i++)slab(bezel,s*.4165,.851+i*.01185,face+.0008,.0395,.0052,.0042,.0012)
 }
 // Kumanda şeridi: açılır kapak, tuşlar, alıcı gözü. Baskı önden izdüşen tek resimden gelir.
 const print=k.art(k.texture(2048,256,(c,w,h)=>{
  c.clearRect(0,0,w,h);c.fillStyle='#b9b4a6';c.font='bold 30px Arial'
  c.fillText('STEREO  ·  TELETEXT',1330,96);c.font='24px Arial';c.fillStyle='#8f8b80'
  c.fillText('STANDBY',222,204);c.fillText('POWER',1826,204);c.fillText('P  –     P  +       VOL  –   VOL  +        AV        MENU',700,204)
 }),.03);print.transparent=true;print.depthWrite=false
 k.add(new T.PlaneGeometry(.88,.11),print,0,.768,face+.0045)
 slab(bezel,0,.757,face+.0012,.42,.044,.005,.002);slab(rubber,0,.7345,face+.0012,.42,.0012,.0052,.0003);slab(rubber,0,.7795,face+.0012,.42,.0012,.0052,.0003)
 slab(grey,.0,.7385,face+.0045,.05,.0045,.0025,.0012)
 for(let i=0;i<5;i++)slab(gloss,-.12+i*.06,.7575,face+.0035,.036,.0125,.004,.0025)
 slab(gloss,-.31,.757,face+.0008,.075,.03,.003,.0035);disk(led,-.275,.757,face+.003,.0026,.002,pi/2)
 turn(gloss,.375,.757,face-.001,[[.0185,0],[.0185,.003],[.0165,.0045],[.0155,.0035],[.0155,.009],[.0135,.0108],[0,.0112]],pi/2,0,30)
 // Kabartma marka levhası
 const badge=k.art(k.texture(384,96,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#c9c6bb');g.addColorStop(.5,'#8d8a80');g.addColorStop(1,'#b5b2a6');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#1a1917';c.font='bold italic 74px Georgia';c.textAlign='center';c.fillText('Duru',w/2,72)}),.05)
 slab(metal,0,.796,face+.001,.074,.0195,.0032,.0012);k.add(new T.PlaneGeometry(.07,.0165),badge,0,.796,face+.0029)
 // Mağazadan kalan etiket
 const foil=k.art(k.texture(256,160,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#b8a25e');g.addColorStop(.5,'#e0cf95');g.addColorStop(1,'#9c8443');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#3a1510';c.textAlign='center';c.font='bold 50px Arial';c.fillText('63 cm',w/2,66);c.font='bold 25px Arial';c.fillText('RENKLİ EKRAN',w/2,106);c.fillText('2 YIL GARANTİ',w/2,138);c.fillStyle='#2e211566';for(let i=0;i<40;i++)c.fillRect(i*67%w,i*41%h,2+i%9,1)}),.04)
 k.add(new T.PlaneGeometry(.05,.031),foil,-.345,1.3605,face+.0004,0,0,.02)
 // Oda anteni: ağır taban, iç içe geçen çubuklar
 const top=oy+B
 turn(shell,.02,top,-.01,[[0,0],[.062,0],[.066,.006],[.06,.017],[.034,.03],[.03,.042],[0,.046]],0,0,36);turn(grey,.045,top+.016,.035,[[.012,0],[.012,.012],[.01,.014],[0,.014]],.5,0,20)
 for(const s of [-1,1]){
  const a=new V(.02+s*.012,top+.038,-.012),d=new V(s*(s>0?.72:.52),1,s>0?-.34:-.18).normalize(),L=s>0?.5:.58
  put(new T.SphereGeometry(.0078,14,10),metal,...a.toArray())
  for(const [u,v,r] of [[0,.36,.0031],[.36,.7,.0023],[.7,1,.0016]])rod(metal,[a.clone().addScaledVector(d,L*u).toArray(),a.clone().addScaledVector(d,L*v).toArray()],r,8)
  put(new T.SphereGeometry(.0042,10,8),metal,...a.clone().addScaledVector(d,L).toArray())
 }
 rod(rubber,smooth([[.03,top+.01,-.07],[.06,top+.004,-.12],[.1,1.2,-.3],[.08,.8,-.36],[.02,.66,-.33]],36),.0028,6)
 dust(f,made.slice(),1.9)
 settle({cell:.013,reach:.12,low:.3,floor:.636})

 // Tüp: satırlar camın UV'sine sabit. Parazit zamana göre yanıp sönmez.
 const signal=k.texture(960,720,(c,w,h)=>{
  let n=93
  const rand=()=> (n=Math.imul(n,48271)>>>0)/4294967296
  const pixels=c.createImageData(w,h)
  for(let j=0;j<h;j++){
   const bar=(j%3===0?.7:1)*(.71+.18*Math.sin(.021*j)+.16*rand())
   for(let i=0;i<w;i++){
    const t=(j*w+i)*4,r=(2*i/w-1)**2+(2*j/h-1)**2
    const l=(.28+.82*rand())*bar*(1.2-.44*r)
    pixels.data.set([158*l,217*l,255*l,255],t)
   }
  }
  c.putImageData(pixels,0,0)
  c.font='bold 49px Courier New';c.fillStyle='#a8eebe';c.fillText('AV  1',75,93)
  for(const y of [522,532,563])c.fillRect(0,y,w,2)
 })
 const g=new T.PlaneGeometry(.7,.51,44,30),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const u=p.getX(i)/.35,v=p.getY(i)/.255
  p.setXYZ(i,u*.35*(1-.066*v**6),v*.255*(1-.077*u**6),.054*(1-.53*u*u-.42*v*v))
 }
 g.computeVertexNormals()
 k.tv=k.mat(0x67869b,.29,{map:signal,emissiveMap:signal,emissive:0x96d4ff,emissiveIntensity:.98,envMap:k.patina.envMap,envMapIntensity:.56})
 k.add(g,k.tv,0,1.07,.267)
 recorder(k);things(k)
}

// Video: sac kapak, plastik ön yüz. Yazılar ve düğme renkleri önden izdüşen baskıda.
function recorder(k){
 const {f,sheet,shell,gloss,grey,metal,rubber,led,brass,red}=set(k),{slab,turn,screw,disk,settle,made,rod,smooth}=f
 const y=.3095,h=.116,w=.52,z=.03,d=.36,F=z+d/2
 for(const s of [-1,1])for(const q of [-.13,.13])turn(rubber,s*.215,.2455,z+q,[[0,0],[.016,0],[.018,.003],[.018,.0065],[0,.0065]],0,0,18)
 slab(sheet,0,y+.003,z-.012,w,h-.008,d-.02,.0035)
 for(const s of [-1,1])for(let i=0;i<15;i++)slab(rubber,s*.13,y+h/2-.0012,z-.13+i*.0125,.16,.0012,.0042,.0004)
 for(const s of [-1,1])for(const q of [-.1,.06])screw(metal,s*(w/2-.0002),y+.02,z+q,.0042,s>0?'x':'-x')
 slab(shell,0,y,F-.014,w+.004,h,.024,.004)
 slab(gloss,0,y+.021,F-.0015,w-.012,.061,.004,.0015)
 slab(rubber,0,y-.0125,F-.0012,w-.004,.0016,.003,.0004)
 // Kaset ağzı: yaylı kapak, içinde pencere
 slab(gloss,-.105,y+.022,F+.0012,.204,.0345,.0035,.0016);slab(rubber,-.105,y+.0032,F+.0012,.204,.0012,.0035,.0003);slab(rubber,-.105,y+.0405,F+.0012,.204,.0012,.0035,.0003)
 const face=k.art(k.texture(2048,460,(c,W,H)=>{
  c.clearRect(0,0,W,H)
  c.fillStyle='#d6d1c0';c.font='bold italic 58px Georgia';c.fillText('Duru',46,92)
  c.font='bold 25px Arial';c.fillStyle='#a9a598';c.fillText('VIDEO CASSETTE RECORDER',46,138);c.fillText('VR – 415',46,172)
  c.save();c.translate(662,150);c.strokeStyle='#8c887b';c.lineWidth=4;c.strokeRect(-62,-28,124,56);c.font='bold 46px Arial';c.textAlign='center';c.fillStyle='#8c887b';c.fillText('VHS',0,17);c.restore()
  // Vakum floresan gösterge
  c.fillStyle='#04100e';c.fillRect(1130,46,560,190)
  c.fillStyle='#7dffd6';c.font='bold 120px Consolas,monospace';c.fillText('0:12:48',1232,186,430)
  c.font='bold 33px Arial';c.fillText('SP',1160,96);c.fillText('▶',1160,140);c.fillStyle='#2b6a5a';c.fillText('LP',1160,190)
  c.fillStyle='#ff6a3a';c.font='bold 27px Arial';c.fillText('OTR',1610,84)
  c.fillStyle='#9d998c';c.font='bold 26px Arial';c.textAlign='center'
  for(const [t,x] of [['EJECT',830],['REW',964],['PLAY',1098],['FF',1232],['STOP',1366],['PAUSE',1500],['REC',1634]])c.fillText(t,x,398)
  c.fillText('POWER',96,398);c.fillText('VIDEO',300,398);c.fillText('L – AUDIO – R',462,398);c.fillText('TRACKING',1862,398)
  c.fillStyle='#8a8678';c.font='bold 30px Arial';c.fillText('HQ',1772,92);c.fillText('PAL',1862,92);c.fillText('SECAM',1862,132)
 }),.62);face.transparent=true;face.depthWrite=false
 k.add(new T.PlaneGeometry(w,h),face,0,y,F+.0042)
 const at=px=>(px/2048-.5)*w,by=y-.0295
 for(const [px,m,bw] of [[830,grey,.026],[964,grey,.026],[1098,metal,.029],[1232,grey,.026],[1366,grey,.026],[1500,grey,.026],[1634,red,.026]])slab(m,at(px),by,F+.0008,bw,.0145,.007,.0022)
 slab(gloss,at(96),by,F+.0008,.03,.0145,.007,.003);disk(led,at(96)+.024,by+.001,F-.001,.0019,.004,pi/2)
 for(const [px,m] of [[300,k.ivory],[430,metal],[494,red]]){turn(brass,at(px),by,F-.003,[[.0072,0],[.0072,.0085],[.0056,.0085],[.0056,.004]],pi/2,0,18);turn(m===k.ivory?grey:m,at(px),by,F-.003,[[.0056,.0062],[.0024,.0062],[.0024,.0095],[0,.0095]],pi/2,0,14)}
 turn(grey,at(1862),by+.0045,F-.002,[[.0135,0],[.0135,.0105],[.0118,.0125],[0,.0125]],pi/2,0,34);slab(gloss,at(1862),by+.0135,F+.0108,.0013,.0055,.0006,.0002)
 rod(rubber,smooth([[-.2,.31,-.16],[-.22,.29,-.2],[-.16,.42,-.232],[-.05,.52,-.232]],20),.0034,6)
 dust(f,made.slice(),1.7)
 settle({cell:.011,reach:.09,low:.32,floor:.245})
}

// Sehpanın sağındaki kasetler ve ev telefonu, solunda vazo
function things(k){
 const {f,cream,shell,gloss,grey,rubber}=set(k),{slab,settle,rod,smooth,made,put,project,turn}=f,top=.6385
 k.place(-.766,0,0,()=>k.accessories.vase(0,0),.637-.952*.55,.55)
 for(const [i,[t,c,r]] of [['YAZLIK  1993',0x3b4a55,.1],['DÜĞÜN',0x6b2a22,-.06],['KASIM 94',0x2f2b27,.13],['BAYRAM',0x8a7a4e,.02],['SÜNNET  (üstüne çekme)',0x3e4a35,-.12]].entries())cassette(k,.645+.006*sin(i*3),top+.0136+i*.0272,.02+.007*cos(i*2),r,t,c)
 k.contact(.645,.02,.34,.24,top+.0006)
 settle({cell:.008,reach:.08,low:.3,floor:top})
 // Tuşlu ev telefonu: öne eğimli gövde, yatağında ahize
 k.contact(.93,.03,.36,.36,top+.0006)
 k.place(.93,.03,-.2,()=>{
  const body=[[0,.092,.108,.02],[.004,.0945,.1105,.022],[.02,.0945,.1105,.022]].map(([y,a,b,r])=>rounded(a,b,r,0).map(p=>new V(p.x,y,-p.y)))
  const slope=(z)=>.03+.028*(1-(z+.11)/.22),wedge=(q,lift)=>rounded(.0945*q,.1105*q,.022,0).map(p=>new V(p.x,slope(-p.y)+lift,-p.y))
  body.push(wedge(1,-.004),wedge(.985,0),wedge(.95,.0015))
  put(project(skin(body,{cap:true,back:true,crease:.5}),cream),cream)
  // Tuş takımı eğime oturur
  const tilt=Math.atan(.028/.22)
  k.place(0,0,0,()=>{
   const pad=k.art(k.texture(384,512,(c,w,h)=>{
    c.fillStyle='#bdb193';c.fillRect(0,0,w,h);c.fillStyle='#2a261f';c.textAlign='center'
    ;[...'123456789*0#'].forEach((t,i)=>{const x=64+i%3*128,y=64+Math.floor(i/3)*128;c.font='bold 62px Arial';c.fillText(t,x,y+12);c.font='bold 19px Arial';c.fillText(['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ','','',''][i],x,y+40)})
   }),.02)
   for(let i=0;i<12;i++){
    const x=.012+(i%3)*.0245,z=-.012+Math.floor(i/3)*.0222,y=slope(z)+.0035
    slab(grey,x,y,z,.0192,.007,.0165,.0024,tilt)
    const q=new T.PlaneGeometry(.0165,.014),uv=q.attributes.uv;for(let e=0;e<4;e++)uv.setXY(e,(i%3+uv.getX(e))/3,(3-Math.floor(i/3)+uv.getY(e))/4)
    k.add(q,pad,x,y+.0037,z,-pi/2+tilt)
   }
   // Ahize yatağı, kancalar
   for(const s of [-1,1]){slab(cream,-.052,slope(s*.066)+.006,s*.066,.05,.02,.052,.008,tilt);slab(rubber,-.052,slope(s*.066)+.0166,s*.066,.036,.0012,.036,.0005,tilt)}
   slab(gloss,.0365,slope(-.066)+.0015,-.066,.07,.004,.026,.0015,tilt)
  })
  // Ahize: iki kapsülü birbirine bağlayan eğri sap, tek parça
  const path=Array.from({length:25},(_,i)=>{const t=i/24*2-1;return new V(-.052,.082+.0125*(1-t*t)-.019*Math.pow(abs(t),5),t*.098)})
  const rings=path.map((p,i)=>{const t=abs(i/24*2-1),a=.0165+.0085*T.MathUtils.smoothstep(t,.55,.8),b=.0095+.0035*T.MathUtils.smoothstep(t,.5,.8),e=t>.97?.72:1;return EDGE.map(([u,v],j)=>{const q=rounded(a*e,b*e,.0085*e,0)[j];return new V(p.x+q.x,p.y+q.y,p.z)})})
  put(project(skin(rings,{cap:true,back:true,crease:.8}),cream),cream)
  for(const s of [-1,1]){turn(cream,-.052,.0545,s*.07,[[0,0],[.0215,0],[.0232,.003],[.022,.02],[.018,.028]],0,0,28);turn(rubber,-.052,.0538,s*.07,[[.0165,0],[0,0]],pi,0,20)}
  const cord=Array.from({length:240},(_,i)=>{const t=i/239,a=i*1.05;return new V(-.052-.075*sin(t*pi)+.0055*cos(a),.05-.042*sin(min(1,t*1.6)*pi/2)+.0055*sin(a)*.8,.1+.055*sin(t*pi)-.03*t+.0006*i*(t-.5))})
  rod(shell,cord,.0013,5)
  rod(rubber,smooth([[.03,.01,-.11],[.05,.004,-.16],[.12,.003,-.22],[.1,-.05,-.262]],24),.0021,6)
  dust(f,made.slice(),1.12)
 },top)
 settle({cell:.0075,reach:.07,low:.28,floor:top})
}

// Kumanda: kenarı pahlı ince gövde, kauçuk tuşlar. Renk ve yazılar üstten izdüşen tek baskıdan.
export function remote(k){
 const {f,shell,gloss,rubber}=set(k),{put,project,slab,settle,made,disk}=f
 const W=.0265,L=.098,base=.4425,top=.0205
 const keys=[]
 const K=(x,z,w,d,col,ink,text,size=1,h=.0026)=>keys.push({x,z,w,d,col,ink,text,size,h})
 K(-.0165,-.081,.0105,.0068,'#a32a1c','#f0dccb','',1);K(.0165,-.081,.0105,.0068,'#77736a','#111','AV',.8)
 for(let i=0;i<10;i++)K((i<9?i%3-1:0)*.0165,-.064+Math.floor(i/3)*.0118,.0115,.0074,'#c9c3b0','#1b1a17',String((i+1)%10),1.15)
 K(-.0165,-.0286,.0115,.0074,'#77736a','#16140f','-/--',.62);K(.0165,-.0286,.0115,.0074,'#77736a','#16140f','⟲',.9)
 for(const [i,c] of ['#a5271b','#2f7a3c','#c79a28','#2a4f94'].entries())K(-.0177+i*.0118,-.0135,.0086,.0052,c,'#fff','')
 K(-.0125,.0045,.0135,.0115,'#8d897e','#15130f','+',1.3,.0034);K(-.0125,.0195,.0135,.0115,'#8d897e','#15130f','–',1.3,.0034)
 K(.0125,.0045,.0135,.0115,'#8d897e','#15130f','▲',1,.0034);K(.0125,.0195,.0135,.0115,'#8d897e','#15130f','▼',1,.0034)
 for(const [i,t] of ['◀◀','▶','▶▶','●','■','❚❚'].entries())K((i%3-1)*.0165,.0395+Math.floor(i/3)*.0112,.0118,.0068,t==='●'?'#8c2016':'#4c4a46','#e6e0cf',t,.72)
 const S=4096/.2,map=k.texture(1152,4096,(c,w,h)=>{
  c.fillStyle='#232120';c.fillRect(0,0,w,h)
  let n=3;const r=()=>(n=Math.imul(n,48271)>>>0)/4294967296
  for(let i=0;i<9000;i++){c.fillStyle=i%2?'#ffffff07':'#00000018';c.fillRect(r()*w,r()*h,2+r()*5,2+r()*5)}
  // Avuçta parlamış boya, çizikler
  for(let i=0;i<70;i++){c.strokeStyle=i%3?'#8f8a7e2c':'#0a0a0a66';c.lineWidth=.8+r()*2.5;const x=r()*w,y=r()*h;c.beginPath();c.moveTo(x,y);c.lineTo(x+(r()-.5)*160,y+(r()-.5)*160);c.stroke()}
  const X=x=>w/2+x*S,Y=z=>h/2+z*S
  c.fillStyle='#17160f';c.fillRect(X(-.0225),Y(-.0135)-90,.045*S,180)
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#a8a294'
  c.font='bold 62px Arial';for(const [t,x,z] of [['VOL',-.0125,-.0045],['P',.0125,-.0045],['TV',0,-.081],['VCR',0,.0335]])c.fillText(t,X(x),Y(z))
  c.font='bold italic 170px Georgia';c.fillText('Duru',X(0),Y(.071));c.font='52px Arial';c.fillText('RC – 63',X(0),Y(.0785))
  c.strokeStyle='#5d5a52';c.lineWidth=5;c.beginPath();c.moveTo(X(-.021),Y(.0275));c.lineTo(X(.021),Y(.0275));c.stroke()
  for(const q of keys){
   c.fillStyle=q.col;c.fillRect(X(q.x-q.w/2)-14,Y(q.z-q.d/2)-14,q.w*S+28,q.d*S+28)
   const g=c.createRadialGradient(X(q.x),Y(q.z),10,X(q.x),Y(q.z),q.w*S*.6);g.addColorStop(0,'#ffffff1c');g.addColorStop(1,'#00000030');c.fillStyle=g;c.fillRect(X(q.x-q.w/2)-14,Y(q.z-q.d/2)-14,q.w*S+28,q.d*S+28)
   c.fillStyle=q.ink;c.font=`bold ${Math.round(112*q.size)}px Arial`;c.fillText(q.text,X(q.x),Y(q.z)+6)
  }
 })
 const paint=k.mat(0xffffff,.55,{vertexColors:true,map,envMap:k.patina.envMap,envMapIntensity:.3})
 const flat=g=>{const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)*S/1152,.5-p.getZ(i)*S/4096);return g}
 k.place(-.462,.102,.463,()=>{
  k.contact(0,0,.1,.26,.0006)
  const loop=(a,b,r,y,lift=0)=>rounded(a,b,r,0).map(p=>new V(p.x,y+lift*(p.y/L),-p.y))
  const g=skin([loop(W-.004,L-.004,.008,.0),loop(W-.0008,L-.0008,.009,.0028),loop(W,L,.0095,.006),loop(W,L,.0095,.0105),loop(W-.0004,L-.0004,.0093,.011),loop(W-.0004,L-.0004,.0093,.0114),loop(W,L,.0095,.0119),loop(W-.001,L-.001,.009,top-.0028,.0012),loop(W-.0035,L-.0035,.0075,top,.0012)],{cap:true,back:true,crease:.45})
  put(flat(g),paint)
  for(const q of keys)put(flat(new RoundedBoxGeometry(q.w,q.h+.0012,q.d,2,.0012).translate(q.x,top-.0012*q.z/L+q.h/2-.0008,q.z)),paint)
  slab(gloss,0,.0135,-L-.0002,.031,.0085,.002,.0008)
 },base)
 settle({cell:.004,reach:.03,low:.45,floor:base})
}
