import * as T from 'three'

// Bakım defteri: cildi kabarmış, sayfaları rutubetten dalgalanmış bir saha günlüğü.
// Kendi rastgele dizisi var; odanınki aşağıda, eskiden harcadığı kadar ilerletilir.
const {sin,cos,abs,exp,min,max,sqrt,PI}=Math
const W=.252,D=.170,CW=.262,CD=.180
// Kapağın altı ve üstü, sayfaların oturduğu yer. Açık defter sırtının üstünde durur: kapaklar
// ortada SPINE kadar yükselir, dış kenarda masaya değer.
const y0=.9522,y1=.9574,BASE=.9574,SPINE=.0075
const sat=t=>min(1,max(0,t)),step=(a,b,t)=>{t=sat((t-a)/(b-a));return t*t*(3-2*t)}

export function journal({add:raw,rand,leather,ivyMap}){
 function add(g,m,x,y,z,rx=0,ry=0,rz=0){
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z)
  const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+SPINE*max(0,1-abs(p.getX(i))/CW))
  raw(g,m,0,0,0)
 }
 for(let i=0;i<200946;i++)rand()
 let seed=60317
 const r=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 const canvas=(w,h,draw,color=true)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
 }
 // Bahçıvan'ın kalın kurşunu: evdeki öteki kâğıtlarında da aynı kahverengi (el-yazisi.js).
 const INK='#3a2a1a',PEN='"Segoe Print","Bradley Hand","Comic Sans MS",Georgia'

 // ── Kâğıt ──
 function sheet(c,w,h,gutter){
  c.fillStyle='#dccba4';c.fillRect(0,0,w,h)
  for(let i=0;i<14000;i++){c.fillStyle=i%2?'#6b471f12':'#fff2cc1c';c.fillRect(r()*w,r()*h,1+r()**6*16,1+r()*2)}
  for(let i=0;i<46;i++){
   const x=r()*w,y=r()*h,s=60+r()*300,g=c.createRadialGradient(x,y,0,x,y,s)
   g.addColorStop(0,i%3?'#7d56231a':'#fff0c426');g.addColorStop(1,'#7d562300');c.fillStyle=g;c.fillRect(x-s,y-s,2*s,2*s)
  }
  // Küf benekleri kenarlarda sıklaşır.
  for(let i=0;i<520;i++){
   const u=r(),v=r(),e=min(u,1-u,v,1-v);if(r()<e*5)continue
   c.fillStyle=['#7a4d1e30','#5e3a1626','#8f642c38'][i%3];c.beginPath();c.ellipse(u*w,v*h,1+r()**4*9,1+r()**4*8,r()*3,0,7);c.fill()
  }
  for(const [x0,y0,x1,y1,a] of [[0,0,90,0,.5],[w,0,w-90,0,.5],[0,0,0,70,.42],[0,h,0,h-110,.55]]){
   const g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,`rgba(104,68,30,${a})`);g.addColorStop(1,'rgba(104,68,30,0)');c.fillStyle=g;c.fillRect(0,0,w,h)
  }
  const g=c.createLinearGradient(gutter?w:0,0,gutter?w-170:170,0)
  g.addColorStop(0,'rgba(28,15,6,.92)');g.addColorStop(.12,'rgba(60,36,16,.55)');g.addColorStop(.5,'rgba(92,62,30,.16)');g.addColorStop(1,'rgba(92,62,30,0)')
  c.fillStyle=g;c.fillRect(0,0,w,h)
 }
 // Kurumuş suyun kenarı: içi açık, sınırı koyu
 function tide(c,x,y,rx,ry,a=.4){
  const pts=Array.from({length:70},(_,i)=>{const t=i/70*2*PI,k=1+.10*sin(t*3+x)+.055*sin(t*7+y)+.03*sin(t*13);return [x+cos(t)*rx*k,y+sin(t)*ry*k]})
  c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath()
  c.fillStyle=`rgba(120,84,40,${a*.32})`;c.fill()
  for(const [lw,k] of [[13,.10],[6,.20],[2.2,.52]]){c.lineWidth=lw;c.strokeStyle=`rgba(94,58,22,${a*k})`;c.stroke()}
 }
 function rules(c,w,h,x0,x1){
  c.lineWidth=1.3;c.strokeStyle='rgba(74,98,116,.32)'
  for(let y=170;y<h-50;y+=56){c.beginPath();c.moveTo(x0,y+r()*1.5);c.lineTo(x1,y+r()*1.5);c.stroke()}
 }
 // Harf harf yazılır: taban çizgisi oynar, mürekkep yer yer solar.
 function write(c,text,x,y,size,{color=INK,style='',slant=0,wide=9999}={}){
  c.save();c.translate(x,y);c.rotate(slant);c.font=`${style} ${size}px ${PEN}`;c.fillStyle=color
  const k=min(1,wide/c.measureText(text).width);c.scale(k,1)
  let u=0;const phase=r()*6
  for(const word of text.split(/(?<= )/)){
   c.globalAlpha=.80+.2*r();c.fillText(word,u,sin(u*.011+phase)*2.2+(r()-.5)*2.4);u+=c.measureText(word).width
  }
  c.restore()
 }
 const H=1376,L=1024
 const left=canvas(L,H,(c,w,h)=>{
  sheet(c,w,h,true);tide(c,120,1290,330,190,.55);tide(c,930,30,190,120,.35)
  write(c,'Hedera helix',300,140,64,{style:'bold'});write(c,'Araliaceae',420,196,34,{color:'#4a4236'})
  // Yaprağın çevresine alınmış notlar ve uçlarına giden çizgiler
  c.strokeStyle='#3f2f1fb0';c.lineWidth=2.4
  for(const [a,b,d,e,f,g] of [[208,420,270,440,330,500],[800,356,744,372,690,440],[826,820,770,810,700,770],[196,930,280,930,392,900]]){c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(d,e,f,g);c.stroke()}
  write(c,'beş dilim',70,408,32);write(c,'damar hâlâ',800,330,32);write(c,'yeşil!',800,372,32);write(c,'antre,',832,808,32);write(c,'alt sürgü',832,850,32);write(c,'tutunma kökü',40,914,31)
  // Kök tutunması: küçük mürekkep çizimi
  c.save();c.translate(300,1130);c.strokeStyle='#3d2d1d';c.lineCap='round';c.lineWidth=5
  c.beginPath();c.moveTo(-150,20);c.bezierCurveTo(-60,-34,60,40,250,-10);c.stroke()
  c.lineWidth=2
  for(let i=0;i<26;i++){const x=-140+i*15,y=12*sin(i*.7)-2,l=26+r()*34;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+4*sin(i),y+l*.6,x+(r()-.5)*18,y+l);c.stroke()}
  c.lineWidth=1.6;for(let i=0;i<34;i++){const x=-160+i*13;c.beginPath();c.moveTo(x,76);c.lineTo(x-16,98);c.stroke()}
  c.beginPath();c.moveTo(-166,75);c.lineTo(290,71);c.stroke();c.restore()
  write(c,'sıvaya böyle giriyor',330,1272,31,{slant:-.02});write(c,'14',86,1330,30,{color:'#4a4236'})
 })
 const right=canvas(L,H,(c,w,h)=>{
  sheet(c,w,h,false);rules(c,w,h,92,960);tide(c,930,1330,260,170,.5)
  c.strokeStyle='rgba(150,60,48,.35)';c.lineWidth=2;c.beginPath();c.moveTo(118,40);c.lineTo(118,h-30);c.stroke()
  // Bardak izi
  c.save();c.translate(800,214);for(const [q,a,b,k] of [[128,.2,5.1,.42],[123,.9,6.0,.22],[131,3.2,4.9,.3]]){c.lineWidth=7;c.strokeStyle=`rgba(96,56,20,${k})`;c.beginPath();c.arc(0,0,q,a,b);c.stroke()}c.restore()
  write(c,'Ağustos 1957',140,142,42,{style:'bold'})
  // Metin oyunun ipucu: sözcükleri değiştirme.
  const lines=['Duvarın nem tuttuğu yerde başlıyor.','Önce saç teli kadar ince, sonra bir','gecede parmak kalınlığında.','','Dün kapının dibinde kestiğim dal','bu sabah merdivenin altından çıktı.','Kökünü hâlâ bulamadım.','','Gece suyun sesini dinledim.','Evde açık bir musluk yok.','','Bir sonraki denemede önce','beslemeyi kes.']
  let y=276
  for(const [i,t] of lines.entries()){if(!t){y+=42;continue}write(c,t,140,y,i>10?50:43,{style:i>10?'bold':'',wide:800,slant:-.004});y+=i>10?78:72}
  c.strokeStyle='#8c2415';c.lineCap='round'
  for(const [a,b,k] of [[0,8,6],[14,20,4]]){c.lineWidth=k;c.beginPath();c.moveTo(136+a,y-58+a);c.bezierCurveTo(250,y-68+b,370,y-48+a,520,y-60+b);c.stroke()}
  for(let i=0;i<9;i++){c.fillStyle='#2c1f12c8';c.beginPath();c.arc(620+r()*220,y-90+r()*70,1.5+r()**3*9,0,7);c.fill()}
  write(c,'15',900,1330,30,{color:'#4a4236'})
 })
 const blank=canvas(256,344,(c,w,h)=>{c.fillStyle='#d6c49b';c.fillRect(0,0,w,h);for(let i=0;i<2600;i++){c.fillStyle=i%2?'#6b471f16':'#fff2cc1c';c.fillRect(r()*w,r()*h,1+r()*5,1+r()*2)}for(let y=44;y<h-12;y+=14){c.fillStyle='#4a62742c';c.fillRect(20,y,w-40,1)}})
 const paper=map=>new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.93,color:0xd6ccb4})
 const faces=[paper(left),paper(right)],loose=paper(blank)
 // Sayfa kenarları: tek örgüde süzülen doku; ayrı ayrı yapraklar uzaktan titriyordu.
 const edges=new T.MeshStandardMaterial({color:0xeadcbd,roughness:.95,map:canvas(256,512,(c,w,h)=>{
  c.fillStyle='#c9b48a';c.fillRect(0,0,w,h)
  for(let y=0;y<h;){const k=1+r()*3,v=r();c.fillStyle=v<.42?`rgba(84,56,26,${.10+r()*.22})`:`rgba(255,240,205,${r()*.3})`;c.fillRect(0,y,w,k);y+=k+r()*2}
  for(let i=0;i<9;i++){c.fillStyle='rgba(52,32,12,.34)';c.fillRect(0,r()*h,w,2)}
  for(let i=0;i<60;i++){const x=r()*w,s=8+r()*30,g=c.createRadialGradient(x,h,0,x,h,s*5);g.addColorStop(0,'#5b38165c');g.addColorStop(1,'#5b381600');c.fillStyle=g;c.fillRect(0,0,w,h)}
 })})

 // ── Yaprakların biçimi ──
 // u: cilt payından dışa 0..1, v: üstten alta -1..1, side: sol -1, sağ 1. thick: o yandaki kalınlık.
 const THICK={'-1':.021,1:.031}
 function top(u,v,side,k=1){
  const h=THICK[side]*k,rise=1-exp(-u*13)
  return BASE+.0022+h*rise*(1-.30*u**2.2)+.0055*exp(-(((u-.20)/.15)**2))*k
   +(.0011*sin(v*5.2+side*1.4+u*3)*u+.0007*sin(v*11+u*7+side))*rise+.0014*u**4*sin(v*3.1+side*2)
 }
 function leaf(side,{lift=0,k=1,w=W,d=D,shift=[0,0],turn=0,curl=()=>0,m,flip=false,N=44,M=22}){
  const pos=[],uv=[],ix=[]
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
   const u=i/N,v=j/M*2-1,torn=u===1?.0010*sin(v*37+side)+.0007*sin(v*91):0
   let x=u*(w+torn),z=v*d
   if(turn){const c=cos(turn),s=sin(turn);[x,z]=[x*c-z*s,x*s+z*c]}
   x+=shift[0]
   const q=sat(x/W)
   pos.push(side*x,top(q,(z+shift[1])/D,side,k)+lift+curl(u,v),z+shift[1]);uv.push(side>0?u:1-u,1-j/M)
   if(i&&j){const a=j*(N+1)+i,b=a-N-1;side>0?ix.push(b-1,a-1,a,b-1,a,b):ix.push(b-1,a,a-1,b-1,b,a)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
  add(g,m,0,0,0)
 }
 function block(side){
  // Üst yaprağın altındaki tomar: ön, arka ve dış kenar. Kenar hafifçe yelpaze gibi açılır.
  const pos=[],uv=[],ix=[],rows=9
  const wall=(n,at)=>{
   const s=pos.length/3
   for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
    const t=j/rows,[x,z,o]=at(i/n,t),q=sat(abs(x)/W),y=BASE+(top(q,z/D,side)-.0009-BASE)*t
    pos.push(x,y+.0004*sin(o*60+t*20)*t,z);uv.push(o,t)
    if(i&&j){const a=s+j*(n+1)+i,b=a-n-1;ix.push(b-1,b,a,b-1,a,a-1)}
   }
  }
  const fan=(t,z)=>-.0055*(1-t)+.0016*sin(t*9+z*14)*t-.0008*sin(t*31)
  const flip=a=>side>0?a:1-a
  wall(48,(a,t)=>{const u=flip(a);return [side*u*(W+fan(t,1)),D-.0016+.0010*sin(t*17+u*5),u*2]})
  wall(48,(a,t)=>{const u=flip(1-a);return [side*u*(W+fan(t,-1)),-D+.0016-.0010*sin(t*15+u*6),u*2+.4]})
  wall(30,(a,t)=>{const v=side>0?1-2*a:2*a-1;return [side*(W+fan(t,v)),v*(D-.0016),a*1.4+.2]})
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
  // Yaprak kenarı düz duvar değil; normaller yukarı eğilir ki lambanın rengini sayfa gibi alsın.
  const n=g.attributes.normal,p=new T.Vector3()
  for(let i=0;i<n.count;i++){p.fromBufferAttribute(n,i);p.y+=.55;p.normalize();n.setXYZ(i,p.x,p.y,p.z)}
  add(g,edges,0,0,0)
 }
 for(const [i,side] of [-1,1].entries()){
  block(side)
  // Alttan kaçan birkaç yaprak ve köşesi kıvrılmış üst sayfa
  leaf(side,{m:loose,lift:-.0007,shift:[.0030,.0014*side],turn:.005*side})
  leaf(side,{m:loose,lift:-.0002,shift:[.0012,-.0012],turn:-.005*side})
  leaf(side,{m:faces[i],lift:.0006,curl:(u,v)=>side>0?.0150*step(.80,1.06,u*.62+v*.44)**1.5+.0012*sin(v*4)*u*u:.0085*step(.86,1.08,u*.62-v*.44)**1.4})
 }
 // Araya konmuş, ucu taşan yırtık fiş
 leaf(1,{m:loose,lift:-.0018,w:.110,d:.046,shift:[.168,-.092],turn:.10})

 // ── Cilt ──
 const own=o=>{const m=leather.clone();m.onBeforeCompile=()=>{};m.customProgramCacheKey=()=>'defter';return Object.assign(m,o)}
 const hide=own({roughness:.86});hide.color.setHex(0x7a5238);hide.normalScale=new T.Vector2(.5,.5)
 const brass=new T.MeshStandardMaterial({color:0x9a7638,metalness:.55,roughness:.42})
 // Köşesi yuvarlak kapak. Kenarı içe kıvrılan deri yüzünden pahlı.
 function board(x0,x1,z,y0,y1,rad){
  const s=new T.Shape(),e=.0016;x0+=e;x1-=e;z-=e
  s.moveTo(x0+rad,-z);s.lineTo(x1-rad,-z);s.quadraticCurveTo(x1,-z,x1,-z+rad);s.lineTo(x1,z-rad);s.quadraticCurveTo(x1,z,x1-rad,z);s.lineTo(x0+rad,z);s.quadraticCurveTo(x0,z,x0,z-rad);s.lineTo(x0,-z+rad);s.quadraticCurveTo(x0,-z,x0+rad,-z)
  const g=new T.ExtrudeGeometry(s,{depth:y1-y0-2*e,bevelSize:e,bevelThickness:e,bevelSegments:3,curveSegments:6}).rotateX(-PI/2).translate(0,y0+e,0),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv
  for(let i=0;i<p.count;i++)abs(n.getY(i))>.6?uv.setXY(i,p.getX(i)*3.1,p.getZ(i)*3.1):uv.setXY(i,(p.getX(i)+p.getZ(i))*3.1,p.getY(i)*3.1)
  return g
 }
 add(board(-CW-.004,-.031,CD,y0,y1,.007),hide,0,0,0);add(board(.031,CW+.004,CD,y0,y1,.007),hide,0,0,0)
 // Sırt iki kapağın arasında kavis yapar; yanlarında menteşe oluğu, üstünde beş kabartma.
 // Dış yüz tek parça deridir: oluktan sırta kesintisiz döner.
 const RIBS=[-.76,-.38,0,.38,.76],rib=v=>RIBS.reduce((a,q)=>a+exp(-(((v-q)/.021)**4)),0)
 const outside=(x,v)=>{
  const q=abs(x)
  if(q>=.0225)return y0-.0004+.0036*sin(PI*sat((q-.0225)/.0110))**1.5+(q>.0335?-.0003*step(.0335,.040,q):0)
  const c=sqrt(max(0,1-(q/.0225)**2));return y0-.0004-(SPINE-.0021)*c-.0017*rib(v)*sat(c*2.2)+.0012*step(.95,1,abs(v))*c
 }
 // İç yüz: sayfaların arkasında kalan deri
 {
  const g=new T.PlaneGeometry(.075,2*CD-.006,14,2).rotateX(-PI/2);add(g,hide,0,y1-.0022,0)
 }
 // Şiraze: sırtın iki ucunda kırmızı beyaz örgü
 const band=new T.MeshStandardMaterial({color:0xffffff,roughness:.9,map:canvas(128,16,(c,w,h)=>{for(let x=0;x<w;x+=8){c.fillStyle=x%16?'#8a2f22':'#d6c49a';c.fillRect(x,0,8,h)}})})
 for(const s of [-1,1])add(new T.CapsuleGeometry(.0021,.030,4,8).rotateZ(PI/2),band,0,BASE+.0030,s*(D+.0012))
 // Pirinç köşebentler
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const s=new T.Shape();s.moveTo(-.006,0);s.lineTo(-.025,0);s.quadraticCurveTo(-.017,-.017,0,-.025);s.lineTo(0,-.006);s.quadraticCurveTo(0,0,-.006,0)
  const g=new T.ExtrudeGeometry(s,{depth:y1-y0+.0012,bevelSize:.0006,bevelThickness:.0006,bevelSegments:2,curveSegments:10}).rotateX(-PI/2)
  if(sx<0)g.scale(-1,1,1);if(sz<0)g.scale(1,1,-1)
  g.scale(1,1,-1)
  if(sx*sz>0){const ix=g.index;const p=g.attributes.position;if(!ix)for(let i=0;i<p.count;i+=3)for(const a of Object.values(g.attributes))for(let q=0;q<a.itemSize;q++){const t=a.array[(i+1)*a.itemSize+q];a.array[(i+1)*a.itemSize+q]=a.array[(i+2)*a.itemSize+q];a.array[(i+2)*a.itemSize+q]=t}}
  g.computeVertexNormals();add(g,brass,sx*(CW+.0046),y0-.0006,sz*(CD+.0006))
  add(new T.SphereGeometry(.0019,10,6).scale(1,.5,1),brass,sx*(CW-.004),y1+.0010,sz*(CD-.008))
 }

 // ── Araya konanlar ──
 // Bantla tutturulmuş gerçek dal: damarı kabarık kurumuş yapraklar ve kıvrılan sap
 const dried=new T.MeshStandardMaterial({map:ivyMap.isTexture?ivyMap:new T.CanvasTexture(ivyMap),alphaTest:.39,side:T.DoubleSide,roughness:.8,vertexColors:true})
 if(!ivyMap.isTexture)dried.map.colorSpace=T.SRGBColorSpace
 const onLeft=(x,z)=>top(sat(-x/W),z/D,-1)+.0012
 function ivy(x,z,s,a,tint){
  const g=new T.PlaneGeometry(1,1,16,18),p=g.attributes.position,col=[]
  for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=.312-p.getY(i),c=cos(a),q=sin(a),X=x+s*(u*c-v*1.1*q),Z=z+s*(u*q+v*1.1*c)
   const vein=exp(-((u/.022)**2)),curl=.0015+.0050*max(0,abs(u)-.26)*2+.0055*max(0,v-.5)+.0011*sin(u*19+v*13)+.0009*sin(v*26)
   p.setXYZ(i,X,onLeft(X,Z)+curl+.0008*vein,Z);const k=.62+.3*sin(u*5+v*7)**2+.2*abs(u);col.push(tint[0]*k,tint[1]*k,tint[2]*k)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()
  // Düzlem yere yatarken sarım yönü değişmesin diye normaller yukarı çevrilir.
  const n=g.attributes.normal;for(let i=0;i<n.count;i++)if(n.getY(i)<0)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i))
  add(g,dried,0,0,0)
 }
 const stem=[[-.105,.066],[-.117,.040],[-.123,.012],[-.121,-.016],[-.128,-.044],[-.132,-.066]]
 const twig=new T.MeshStandardMaterial({color:0x4a3520,roughness:.9})
 const thread=(pts,rad,n=26)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x,z,h=.0012])=>new T.Vector3(x,onLeft(x,z)+h,z))),n,rad,7),twig,0,0,0)
 thread(stem,.0014,40);thread([stem[1],[-.096,.030,.004]],.0008);thread([stem[2],[-.150,.004,.004]],.0008);thread([stem[4],[-.106,-.052,.003]],.0007)
 for(let i=0;i<14;i++){const [x,z]=stem[1+i%4],o=(r()-.5)*.02;thread([[x,z+o],[x+(i%2?1:-1)*(.004+r()*.005),z+o+.002,.0006]],.00028,4)}
 ivy(-.132,-.062,.088,PI-.12,[1.02,1.0,.62]);ivy(-.092,.028,.060,-1.15,[.92,1.02,.55]);ivy(-.154,.002,.066,1.32,[1.15,.92,.50]);ivy(-.104,-.050,.040,-1.8,[.85,.98,.5])
 const tape=new T.MeshStandardMaterial({color:0xffffff,transparent:true,roughness:.42,depthWrite:false,side:T.DoubleSide,map:canvas(128,64,(c,w,h)=>{
  c.fillStyle='rgba(205,164,86,.58)';c.beginPath();c.moveTo(3,0);for(let y=0;y<=h;y+=5)c.lineTo(y%10?1:5,y);for(let y=h;y>=0;y-=5)c.lineTo(y%10?w-1:w-5,y);c.fill()
  for(let i=0;i<60;i++){c.fillStyle=i%2?'rgba(255,236,180,.12)':'rgba(120,76,24,.12)';c.fillRect(r()*w,0,1+r()*5,h)}
 })})
 for(const [x,z,a] of [[-.110,.056,.25],[-.1225,-.012,-.12],[-.128,-.044,.35]]){
  const g=new T.PlaneGeometry(.040,.014,14,4),p=g.attributes.position
  for(let i=0;i<p.count;i++){const u=p.getX(i),v=-p.getY(i),X=x+u*cos(a)-v*sin(a),Z=z+u*sin(a)+v*cos(a);p.setXYZ(i,X,onLeft(X,Z)+.0006+.0026*exp(-((u/.0032)**2))+.0008*step(.016,.020,abs(u)),Z)}
  g.computeVertexNormals();add(g,tape,0,0,0)
 }
 // Kadife ayraç cildin içinden çıkar, alt kenardan sarkar.
 const ribbon=new T.MeshStandardMaterial({color:0x5c1712,roughness:.75,side:T.DoubleSide})
 {
  const n=60,pos=[],ix=[]
  for(let i=0;i<=n;i++){
   const t=i/n,z=-D+t*(2*D+.052),x=.011+.007*step(0,.5,t)+.003*sin(t*6),over=step(D-.004,D+.020,z),y=(z<D?top(sat(x/W),z/D,1)+.0017:0)
   const h=z<D?y:y1+.0008+(top(sat(x/W),1,1)+.0017-y1)*(1-over)**2-(.0125)*step(CD-.002,CD+.012,z)
   for(const s of [-1,1]){const cut=i===n?s*.003:0;pos.push(x+s*.0046,h+.0004*sin(t*30+s),z+cut)}
   if(i){const a=i*2;ix.push(a-2,a,a-1,a-1,a,a+1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();add(g,ribbon,0,0,0)
 }
 // Kapağın dış kenarındaki deri halkaya sokulu kurşun kalem
 {
  const x=CW+.0098,y=y0+.0046,wood=new T.MeshStandardMaterial({color:0x64231a,roughness:.5}),raw=new T.MeshStandardMaterial({color:0xc09a68,roughness:.9}),lead=new T.MeshStandardMaterial({color:0x24211f,roughness:.6})
  add(new T.CylinderGeometry(.0037,.0037,.140,6).toNonIndexed().rotateX(PI/2),wood,x,y,.010)
  add(new T.CylinderGeometry(.0013,.0037,.013,12).rotateX(-PI/2),raw,x,y,-.0665);add(new T.ConeGeometry(.0013,.0045,10).rotateX(-PI/2),lead,x,y,-.0752)
  add(new T.CylinderGeometry(.0039,.0039,.010,18).rotateX(PI/2),brass,x,y,.085);add(new T.CylinderGeometry(.0034,.0036,.007,16).rotateX(PI/2),wood,x,y,.0930)
  for(const z of [-.020,.052])add(new T.TorusGeometry(.0052,.0011,6,22).scale(1,1,7),hide,x,y,z)
 }
 // ── Dış yüz: ancak defter çevrilince görülür ──
 // Tuvalin solu sağ kapak (arka), sağı sol kapak (ön), ortası sırt.
 const TW=2048,TH=1400,px=x=>(.5-x/(2*CW))*TW,M=TW/(2*CW)
 const deco=(c,ink)=>{
  // Kapakların kenarını izleyen çift çizgi ve köşe süsleri
  for(const s of [1,-1]){
   const a=min(px(s*.044),px(s*(CW-.014))),b=max(px(s*.044),px(s*(CW-.014))),t=54,h=TH-108
   c.strokeStyle=ink;c.lineWidth=7;c.strokeRect(a,t,b-a,h);c.lineWidth=2.6;c.strokeRect(a+17,t+17,b-a-34,h-34)
   for(const [x,y,u,v] of [[a+17,t+17,1,1],[b-17,t+17,-1,1],[a+17,t+h-17,1,-1],[b-17,t+h-17,-1,-1]]){
    c.lineWidth=3.4;c.beginPath();c.moveTo(x+u*96,y);c.quadraticCurveTo(x+u*78,y+v*78,x,y+v*96);c.stroke()
    for(const k of [0,1,2]){c.beginPath();c.ellipse(x+u*(26+k*17),y+v*(60-k*17),14,6,u*v*-.8,0,7);c.stroke()}
   }
  }
 }
 const X=px(-(CW+.044)/2),title=(c,ink)=>{
  c.fillStyle=ink;c.strokeStyle=ink;c.textAlign='center'
  c.font='bold 92px Georgia';c.fillText('BAHÇE',X,392);c.fillText('BAKIM',X,496)
  c.lineWidth=4;c.beginPath();c.moveTo(X-190,548);c.lineTo(X+190,548);c.stroke();c.lineWidth=2;c.beginPath();c.moveTo(X-150,560);c.lineTo(X+150,560);c.stroke()
  c.font='46px Georgia';c.fillText('SERVİS DEFTERİ',X,632);c.font='bold 62px Georgia';c.fillText('4',X,1190)
  // Damga: üç yapraklı sarmaşık dalı
  c.lineWidth=5;c.beginPath();c.moveTo(X-12,1010);c.bezierCurveTo(X+44,930,X-46,860,X+8,740);c.stroke()
  const ivy=new Path2D('M0 -46 Q-14 -60 -36 -58 Q-28 -40 -30 -28 Q-46 -24 -60 -30 Q-46 4 -20 8 Q-12 34 0 54 Q12 34 20 8 Q46 4 60 -30 Q46 -24 30 -28 Q28 -40 36 -58 Q14 -60 0 -46Z')
  for(const [x,y,a,k] of [[8,722,Math.PI,1.12],[74,850,1.9,.95],[-70,916,-1.9,.95]]){c.save();c.translate(X+x,y);c.rotate(a);c.scale(k,k);c.fill(ivy);c.restore()}
 }
 const spineArt=(c,ink)=>{
  c.fillStyle=ink;const s=px(0),w=.0215*M
  for(const v of RIBS)for(const o of [-34,34])c.fillRect(s-w,(.5+v*(CD-.003)/(2*CD))*TH+o-2,2*w,4)
  c.save();c.translate(s,(.5+.19*(CD-.003)/(2*CD))*TH);c.rotate(PI/2);c.textAlign='center';c.font='bold 40px Georgia';c.fillText('1957',0,14);c.restore()
  c.save();c.translate(s,(.5-.19*(CD-.003)/(2*CD))*TH);c.rotate(PI/2);c.textAlign='center';c.font='bold 52px Georgia';c.fillText('4',0,18);c.restore()
 }
 // Deri taneleri: aynı dizi hem renge hem kabartmaya basılır.
 const grain=Array.from({length:15000},()=>[r()*TW,r()*TH,2.2+r()*4.2,1.6+r()*2.8,r()*3,r()])
 const scars=Array.from({length:64},()=>{const x=r()*TW,y=r()*TH;return [x,y,x+(r()-.5)*260,y+(r()-.5)*90,r()]})
 const skinMap=canvas(TW,TH,(c,w,h)=>{
  c.fillStyle='#4b2d1c';c.fillRect(0,0,w,h)
  for(let i=0;i<60;i++){const x=r()*w,y=r()*h,s=90+r()*330,g=c.createRadialGradient(x,y,0,x,y,s);g.addColorStop(0,i%2?'#2a160b42':'#7d4f3040');g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(x-s,y-s,2*s,2*s)}
  for(const [x,y,a,b,t,v] of grain){c.fillStyle=v<.5?'#1f0f0730':'#9a6a4626';c.beginPath();c.ellipse(x,y,a,b,t,0,7);c.fill()}
  deco(c,'#21100785')
  // Oluklar kir tutar, sırtın tepesi ve kabartmalar elde tutulmaktan açılmıştır.
  for(const s of [-1,1]){const x=px(s*.028),g=c.createLinearGradient(x-30,0,x+30,0);g.addColorStop(0,'#12080300');g.addColorStop(.5,'#120803b0');g.addColorStop(1,'#12080300');c.fillStyle=g;c.fillRect(x-30,0,60,h)}
  {const x=px(0),g=c.createLinearGradient(x-60,0,x+60,0);g.addColorStop(0,'#a8734b00');g.addColorStop(.5,'#a8734b52');g.addColorStop(1,'#a8734b00');c.fillStyle=g;c.fillRect(x-60,0,120,h)}
  for(const v of RIBS){const y=(.5+v*(CD-.003)/(2*CD))*h;c.fillStyle='#b27f5440';c.fillRect(px(0)-66,y-13,132,26)}
  // Yaldız yer yer dökülmüş
  const gilt=document.createElement('canvas');gilt.width=w;gilt.height=h
  const q=gilt.getContext('2d');title(q,'#c29a52');spineArt(q,'#b99049');q.globalCompositeOperation='destination-out'
  for(let i=0;i<5200;i++){q.fillStyle='rgba(0,0,0,'+(.25+r()*.6)+')';q.beginPath();q.ellipse(r()*w,r()*h,1+r()**3*13,1+r()**2*5,r()*3,0,7);q.fill()}
  c.drawImage(gilt,0,0)
  for(const [x,y,a,b,v] of scars){c.strokeStyle=v<.6?'#b98a6440':'#1c0d0660';c.lineWidth=.8+v*2;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+a)/2+20*v,(y+b)/2-14,a,b);c.stroke()}
  // Kenarlarda soyulan deri, altından karton görünür
  for(let i=0;i<1500;i++){const e=r()<.5,x=e?(r()<.5?r()**3*46:w-r()**3*46):r()*w,y=e?r()*h:(r()<.5?r()**3*40:h-r()**3*40);c.fillStyle=['#a9805a66','#c7a57a4a','#8a603f70'][i%3];c.beginPath();c.ellipse(x,y,1+r()**2*9,1+r()*2.4,r()*3,0,7);c.fill()}
  tide(c,330,1130,300,190,.95);tide(c,250,1210,170,110,.8)
  // Arka kapaktaki kurşun kalem notu
  const n=px((CW+.044)/2);c.textAlign='left'
  for(const [t,y,o] of [['Duvarlar',520,-190],['gençleşiyorsa',606,-250],['doğru yoldasın.',716,-262]])write(c,t,n+o,y,74,{color:'#ddceab',style:'bold',slant:-.03})
  c.strokeStyle='#ddceab';c.lineWidth=4;c.beginPath();c.moveTo(n-240,752);c.quadraticCurveTo(n,730,n+270,744);c.stroke()
 })
 const skinBump=canvas(1024,700,(c,w,h)=>{
  c.scale(w/TW,h/TH);c.fillStyle='#8c8c8c';c.fillRect(0,0,TW,TH)
  for(const [x,y,a,b,t,v] of grain){c.fillStyle=v<.5?'#6a6a6a66':'#b4b4b466';c.beginPath();c.ellipse(x,y,a,b,t,0,7);c.fill()}
  deco(c,'#2c2c2c');title(c,'#4a4a4a');spineArt(c,'#555555')
  for(const [x,y,a,b] of scars){c.strokeStyle='#5a5a5a';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
 },false)
 {
  const skin=new T.MeshStandardMaterial({map:skinMap,bumpMap:skinBump,bumpScale:1.6,roughness:.74,color:0xeadfd2})
  // Oluk ve sırtta sık, kapaklarda seyrek sütun
  const xs=[-CW+.0006,-.20,-.12,-.05];for(let i=0;i<=52;i++)xs.push((i/52*2-1)*.037);xs.push(.05,.12,.20,CW-.0006)
  const rows=120,pos=[],uv=[],ix=[],n=xs.length
  for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
   const v=j/rows*2-1,z=v*(CD-.0022),x=xs[i];pos.push(x,outside(x,v),z);uv.push(.5-x/(2*CW),.5-z/(2*CD))
   if(i&&j){const a=j*n+i,b=a-n-1;ix.push(b,b+1,a,b,a,a-1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();add(g,skin,0,0,0)
  // Sırt derisinin alt ve üst ağzı: içe kıvrılan dudak
  for(const s of [-1,1]){
   const e=[];for(let i=0;i<=22;i++){const x=(i/22*2-1)*.033;e.push(new T.Vector3(x,outside(x,s)+.0008,s*(CD-.0026)))}
   add(new T.TubeGeometry(new T.CatmullRomCurve3(e),44,.0012,7),hide,0,0,0)
  }
 }
}
