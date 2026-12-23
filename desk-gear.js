import * as T from 'three'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'

// B1 masasının üstü ve altı: iki monitör, Türkçe Q klavye, fare, telefon, kayıt cihazı, modem,
// kablolar ve bilgisayar kasası. Ölçüler gerçek; plastiklerin rengi köşelerde taşınır ki
// bunca parça tek malzemede çizilsin.
const {sin,cos,abs,min,max,sqrt,hypot,PI}=Math,V=T.Vector3
const sat=t=>min(1,max(0,t)),step=(a,b,t)=>{t=sat((t-a)/(b-a));return t*t*(3-2*t)},ex=(t,w)=>Math.exp(-((t/w)**2))
const hex=h=>{const c=new T.Color(h);return [c.r,c.g,c.b]}
const BLACK=hex(0x17191a),SOFT=hex(0x222526),GREY=hex(0x4a4f50),DEEP=hex(0x060707),PALE=hex(0xb9bbb4),STEEL=hex(0x8e918d)

export function deskGear(k,{archive}){
 const {add,place,contact,mat,texture,lit,art}=k
 let seed=20107
 const r=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 const finish=(rough,metalness=0,env=.35)=>mat(0xffffff,rough,{...k.patina,envMapIntensity:env,normalScale:new T.Vector2(.05,.05),metalness,vertexColors:true})
 const plastic=finish(.66),gloss=finish(.30,0,.6),metal=finish(.46,.7,.55)
 const led=lit(.118,1.04,.666),blue=lit(.042,.357,.565),amber=lit(.9,.42,.08)
 // Rengi ve metre ölçekli dokusuyla sahneye koyar. at: [x,y,z,rx,ry,rz]
 function put(g,m,color,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  const n=g.attributes.position.count
  if(color){
   if(!g.attributes.color){const c=new Float32Array(n*3);for(let i=0;i<n;i++)c.set(color,i*3);g.setAttribute('color',new T.BufferAttribute(c,3))}
   const uv=g.attributes.uv??g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2)).attributes.uv,p=g.attributes.position,q=g.attributes.normal
   for(let i=0;i<n;i++){const a=abs(q.getX(i)),b=abs(q.getY(i)),c=abs(q.getZ(i));b>a&&b>c?uv.setXY(i,p.getX(i)*3,p.getZ(i)*3):a>c?uv.setXY(i,p.getZ(i)*3,p.getY(i)*3):uv.setXY(i,p.getX(i)*3,p.getY(i)*3)}
  }
  add(g,m,x,y,z,rx,ry,rz);return g
 }
 function outline(w,h,q){
  const s=new T.Shape(),a=w/2,b=h/2;q=min(q,a*.999,b*.999)
  s.moveTo(-a+q,-b);s.lineTo(a-q,-b);s.absarc(a-q,-b+q,q,-PI/2,0);s.lineTo(a,b-q);s.absarc(a-q,b-q,q,0,PI/2);s.lineTo(-a+q,b);s.absarc(-a+q,b-q,q,PI/2,PI);s.lineTo(-a,-b+q);s.absarc(-a+q,-b+q,q,PI,1.5*PI)
  return s
 }
 // Köşesi yuvarlak, kenarı pahlı levha; yüzü +z'ye. hole: ortasında açıklık [w,h,q,x,y]
 function slab(w,h,d,q,e=.0012,hole,segs=5){
  const s=outline(w-2*e,h-2*e,max(.0002,q-e))
  if(hole)s.holes.push(new T.Path(outline(hole[0]+2*e,hole[1]+2*e,hole[2]+e).getPoints(segs).map(p=>p.add(new T.Vector2(hole[3]??0,hole[4]??0)))))
  return toCreasedNormals(new T.ExtrudeGeometry(s,{depth:max(.0001,d-2*e),bevelSize:e,bevelThickness:e,bevelSegments:3,curveSegments:segs}).translate(0,0,-d/2+e),.6)
 }
 const flat=g=>g.rotateX(-PI/2)
 const cyl=(a,b,h,n=24)=>new T.CylinderGeometry(a,b,h,n)
 function cable(pts,rad,color=BLACK,n=60){put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V(...p))),n,rad,8),plastic,color)}
 const TOP=.780

 // ── Monitörler ──
 const screen=k.screen=art(archive,.62);screen.emissive.setHex(0xa1f4ed)
 const pixels=texture(512,512,c=>{
  c.clearRect(0,0,512,512)
  c.fillStyle='#00152758';for(let i=0;i<512;i+=4)c.fillRect(0,i,512,1)
  c.fillStyle='#112323a3';c.fillRect(0,450,512,62)
  c.fillStyle='#cceadf';c.font='bold 22px monospace';c.fillText('KAMERA 03    /    SERA',23,488)
  c.fillStyle='#f27642';c.fillRect(476,470,15,15)
 })
 const overlay=k.overlay=new T.MeshBasicMaterial({map:pixels,transparent:true,depthWrite:false})
 // Kapalıyken camda görünen toz ve parmak izi; ışık yandan vurunca okunur.
 const film=mat(0xdfe6e4,.5,{transparent:true,depthWrite:false,opacity:.5,map:texture(512,292,(c,w,h)=>{
  c.clearRect(0,0,w,h)
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(205,205,190,.10)');g.addColorStop(.75,'rgba(205,205,190,.02)');g.addColorStop(1,'rgba(205,205,190,.20)');c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let i=0;i<900;i++){c.fillStyle='rgba(225,225,210,'+(.05+r()*.13)+')';c.fillRect(r()*w,r()*h,1+r(),1+r())}
  for(const [x,y,a] of [[380,90,.5],[402,112,.3],[96,214,-.4],[250,40,1.1]])for(let i=0;i<5;i++){c.strokeStyle='rgba(220,222,214,.07)';c.lineWidth=1.3;c.beginPath();c.ellipse(x,y,3+i*2.1,5+i*2.6,a,0,7);c.stroke()}
 })})
 const W=.613,H=.35,CY=1.169
 for(let i=0;i<2;i++)place(i?.253:-.409,-.163,i?-.261:.208,()=>{
  contact(0,.012,.40,.30,TOP+.0012)
  // Ayak: eğimli levha, kablo deliği ve arkadaki boyun
  put(flat(slab(.255,.205,.012,.028,.004)),plastic,BLACK,0,TOP+.0062,.006);put(flat(slab(.236,.186,.003,.022,.0012)),gloss,SOFT,0,TOP+.0128,.006)
  put(slab(.086,.330,.030,.012,.005,[.040,.044,.020,0,-.055]),plastic,SOFT,0,TOP+.175,-.046,.045);put(slab(.052,.300,.006,.006,.002),metal,STEEL,0,TOP+.185,-.0280,.045)
  put(cyl(.021,.021,.094,28),plastic,BLACK,0,CY-.040,-.030,0,0,PI/2);put(slab(.120,.120,.016,.010,.003),plastic,SOFT,0,CY-.02,-.016)
  // Gövde: ince çerçeve, içe kademe, arkada incelen kabuk
  put(slab(.652,.396,.022,.012,.0032,[W-.0006,H-.0006,.002,0,.0065]),gloss,BLACK,0,CY-.0065,.0482)
  put(slab(W+.004,H+.004,.004,.001,.0004),plastic,DEEP,0,CY,.0490)
  put(slab(.646,.390,.016,.016,.006),plastic,SOFT,0,CY-.0065,.031);put(slab(.520,.270,.030,.030,.013),plastic,SOFT,0,CY-.012,.012)
  for(let j=0;j<22;j++)put(new T.BoxGeometry(.0040,.026,.0020),plastic,DEEP,-.21+j*.020,CY+.085,-.0030)
  add(new T.PlaneGeometry(W,H),i?screen:art(k.night,.59),0,CY,.0535)
  if(i)add(new T.PlaneGeometry(W,H),overlay,0,CY,.0545)
  add(new T.PlaneGeometry(W,H),film,0,CY,.0556)
  // Alt kenar: marka plakası, dokunmatik tuş izleri ve güç ışığı
  put(slab(.040,.0060,.0010,.002,.0003),metal,PALE,0,CY-.1935,.0594)
  for(let j=0;j<4;j++)put(slab(.0090,.0022,.0010,.001,.0003),plastic,GREY,.196+j*.021,CY-.1935,.0592)
  put(slab(.0085,.0085,.0012,.0042,.0004),plastic,GREY,.292,CY-.1935,.0592);add(new T.CircleGeometry(.0014,12),led,.292,CY-.1935,.0600)
  // Kablolar ayaktaki delikten geçip masanın arkasından iner.
  const s=i?-1:1
  cable([[.030,CY-.03,-.012],[.040,CY-.16,-.060],[.006,TOP+.120,-.070],[.010,TOP+.030,-.088],[.030*s,TOP+.006,-.125],[.050*s,TOP+.004,-.178],[.052*s,TOP+.004,-.236],[.052*s,TOP-.010,-.250],[.052*s,TOP-.10,-.252]],.0034)
  cable([[-.034,CY-.03,-.012],[-.044,CY-.15,-.066],[-.004,TOP+.118,-.076],[.000,TOP+.028,-.092],[.016*s,TOP+.005,-.130],[.034*s,TOP+.004,-.180],[.038*s,TOP+.003,-.236],[.038*s,TOP-.010,-.249],[.038*s,TOP-.10,-.251]],.0026,SOFT)
 })
 // Sol monitörün köşesine yapıştırılmış, ucu kıvrık not kâğıdı
 place(-.409,-.163,.208,()=>{
  const g=new T.PlaneGeometry(.052,.052,8,8),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=.5-p.getY(i)/.052;p.setZ(i,.0006+.010*Math.pow(sat(v-.25),2)+.004*Math.pow(sat(v-.4),2)*(p.getX(i)/.026))}
  g.computeVertexNormals()
  add(g,mat(0xffffff,.9,{side:T.DoubleSide,map:texture(256,256,(c,w,h)=>{c.fillStyle='#d9c25c';c.fillRect(0,0,w,h);const q=c.createLinearGradient(0,0,0,h);q.addColorStop(0,'#8c74204a');q.addColorStop(.3,'#8c742000');c.fillStyle=q;c.fillRect(0,0,w,h);c.fillStyle='#2b2f3c';c.font='bold 46px "Segoe Print","Bradley Hand",Georgia';c.fillText('yedek',44,112);c.fillText('al!',84,176);c.lineWidth=4;c.strokeStyle='#2b2f3c';c.beginPath();c.moveTo(70,196);c.quadraticCurveTo(130,186,176,198);c.stroke()})}),-.285,CY-.176,.0597,0,0,.06)
 })

 // ── Klavye ── tuş birimi 19 mm; tepeleri çukur, satırlar kademeli eğimli
 place(-.142,.215,.081,()=>{
  const U=.0190,COLS=12,ROWS=10,keys=[]
  const row=(z,x,list)=>{for(const [t,w=1,o={}] of list){if(t!==null)keys.push({t,w,x:x+w/2,z,...o});x+=w}}
  const S=t=>t.split(' ').map(q=>[q])
  row(0,0,[['Esc'],[null,1],...S('F1 F2 F3 F4'),[null,.5],...S('F5 F6 F7 F8'),[null,.5],...S('F9 F10 F11 F12')])
  row(1.35,0,[...S('" 1 2 3 4 5 6 7 8 9 0 * -'),['←',2]])
  row(2.35,0,[['Tab',1.5],...S('Q W E R T Y U I O P Ğ Ü'),['',1.5]])
  row(3.35,0,[['Caps',1.75],...S('A S D F G H J K L Ş İ ,'),['↵',1.25]])
  row(4.35,0,[['⇧',1.25],...S('< Z X C V B N M Ö Ç .'),['⇧',2.75]])
  row(5.35,0,[['Ctrl',1.25],['⊞',1.25],['Alt',1.25],['',6.25],['AltGr',1.25],['⊞',1.25],['▤',1.25],['Ctrl',1.25]])
  row(0,15.25,S('PrtSc ScrLk Pause'));row(1.35,15.25,S('Ins Home PgUp'));row(2.35,15.25,S('Del End PgDn'));row(4.35,16.25,S('↑'));row(5.35,15.25,S('← ↓ →'))
  row(1.35,18.5,S('Num / * -'));row(2.35,18.5,S('7 8 9'));row(3.35,18.5,S('4 5 6'));row(4.35,18.5,S('1 2 3'));row(5.35,18.5,[['0',2],[',']])
  keys.push({t:'+',w:1,x:22,z:2.85,d:2},{t:'↵',w:1,x:22,z:4.85,d:2})
  const caps=mat(0xffffff,.62,{...k.patina,envMapIntensity:.22,normalScale:new T.Vector2(.04,.04),map:texture(COLS*96,ROWS*96,c=>{
   c.fillStyle='#1b1e1f';c.fillRect(0,0,COLS*96,ROWS*96)
   keys.forEach((q,n)=>{
    const x=n%COLS*96,y=(n/COLS|0)*96
    // Çok basılan tuşların üstü parlamış, harfi silinmeye yüz tutmuş.
    const used='EARİNLKDS'.includes(q.t)&&q.t
    if(used||!q.t&&q.w>5){const g=c.createRadialGradient(x+48,y+48,0,x+48,y+48,44);g.addColorStop(0,'#3a3e3f');g.addColorStop(1,'#1b1e1f');c.fillStyle=g;c.fillRect(x+2,y+2,92,92)}
    c.fillStyle=used?'#b9b9a8b0':'#d6d5c6';c.textAlign='center'
    const long=q.t.length>1;c.font=`${long?'':'bold '}${long?q.t.length>4?21:25:42}px Arial`;c.fillText(q.t,x+48,y+(long?56:62),84)
    for(let i=0;i<10;i++){c.fillStyle='#8d8c8018';c.fillRect(x+r()*92,y+r()*92,1+r()*4,1+r()*2)}
   })
  })})
  const ox=-11.25*U,oz=-3.05*U,slope=.105,y0=TOP+.0165
  const lift=z=>-z*slope
  function cap(q,n){
   const w=q.w*U-.0012,d=(q.d??1)*U-.0012,N=5,pos=[],uv=[],ix=[],T0=[[0,0,1],[.0008,.0038,.98],[.0024,.0074,.9],[.0032,.0081,.84]]
   const cu=(n%COLS+.5)/COLS,cv=1-((n/COLS|0)+.5)/ROWS,sq=(a,e)=>{const m=max(abs(cos(a)),abs(sin(a)));return [cos(a)/m,sin(a)/m]}
   const M=4*N
   for(const [inset,h] of T0)for(let i=0;i<=M;i++){
    const a=i/M*2*PI+PI/4,[sx,sz]=sq(a),cut=.0010,x=sx*(w/2-inset)-Math.sign(sx)*(abs(sx)>.95&&abs(sz)>.95?cut:0),z=sz*(d/2-inset)-Math.sign(sz)*(abs(sx)>.95&&abs(sz)>.95?cut:0)
    pos.push(x,h,z);uv.push(cu+(h>.0078?x/U*.80/COLS:.46/COLS),cv-(h>.0078?z/U*.80/ROWS:.46/ROWS))
   }
   for(let j=1;j<T0.length;j++)for(let i=1;i<=M;i++){const a=j*(M+1)+i,b=a-M-1;ix.push(b-1,a-1,a,b-1,a,b)}
   // Tepe: parmağın oturduğu çukur; boşluk tuşu tersine bombeli.
   const s=pos.length/3,G=4,tw=w/2-.0032,td=d/2-.0032
   for(let j=0;j<=G;j++)for(let i=0;i<=G;i++){const a=i/G*2-1,b=j/G*2-1,x=a*tw,z=b*td,big=q.w>1.2
    pos.push(x,.0081-(q.w>5?-.0005*(1-b*b):.0007*(1-a*a)*(1-.3*b*b)),z);uv.push(cu+(big?sat(abs(x)/U*.8)*Math.sign(x)*min(1,.5*U/tw):x/U*.80)/COLS,cv-(q.d?z/U*.4:z/U*.80)/ROWS)
    if(i&&j){const c=s+j*(G+1)+i,e=c-G-1;ix.push(e-1,c-1,c,e-1,c,e)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
   g.computeVertexNormals();const f=toCreasedNormals(g,.7)
   add(f,caps,ox+q.x*U,y0+lift(oz+q.z*U)-.0004*r(),oz+q.z*U,slope+(r()-.5)*.01,0,(r()-.5)*.012)
  }
  keys.forEach(cap)
  contact(0,0,.50,.21,TOP+.0010)
  // Gövde: arkaya doğru kalınlaşan tepsi, ön kenarı yuvarlak
  const g=new T.ExtrudeGeometry((()=>{const s=new T.Shape();s.moveTo(-.072,.003);s.quadraticCurveTo(-.077,.004,-.077,.008);s.quadraticCurveTo(-.077,.0125,-.070,.0125);s.lineTo(.070,.0270);s.quadraticCurveTo(.079,.0280,.080,.022);s.lineTo(.080,.006);s.quadraticCurveTo(.080,.003,.076,.003);s.lineTo(-.072,.003);return s})(),{depth:.446,bevelSize:.002,bevelThickness:.002,bevelSegments:3,curveSegments:8}).translate(0,0,-.223).rotateY(PI/2)
  put(toCreasedNormals(g,.6),plastic,BLACK,0,TOP-.0005,0)
  for(const [x,z] of [[-.20,-.066],[.20,-.066],[-.20,.066],[.20,.066]])put(cyl(.008,.008,.004,16),plastic,DEEP,x,TOP+.002,z)
  for(let i=0;i<3;i++){const x=ox+(19+i*1.15)*U,z=oz;put(slab(.0050,.0022,.0006,.001,.0002),plastic,GREY,x,y0+.0052+lift(z),z-.004,-PI/2+slope);add(new T.CircleGeometry(.0011,10),i?blue:led,x,y0+.0050+lift(z+.006),z+.005,-PI/2+slope)}
  cable([[.02,TOP+.016,-.081],[.03,TOP+.010,-.105],[.08,TOP+.004,-.150],[.15,TOP+.003,-.21],[.19,TOP+.003,-.32],[.20,TOP+.003,-.46],[.20,TOP+.003,-.590],[.20,TOP-.010,-.606],[.20,TOP-.10,-.608]],.0022)
 })

 // ── Fare ve altlığı ──
 {
  const pad=mat(0xffffff,.97,{map:texture(512,400,(c,w,h)=>{
   c.fillStyle='#1c1f21';c.fillRect(0,0,w,h);for(let i=0;i<26000;i++){c.fillStyle=i%2?'#ffffff0b':'#00000022';c.fillRect(r()*w,r()*h,2,1)}
   const g=c.createRadialGradient(w*.46,h*.52,20,w*.46,h*.52,190);g.addColorStop(0,'#6a6c6638');g.addColorStop(1,'#6a6c6600');c.fillStyle=g;c.fillRect(0,0,w,h)
   for(let i=0;i<70;i++){c.fillStyle='#b8ae9020';c.beginPath();c.arc(r()*w,r()*h,1+r()**4*12,0,7);c.fill()}
   c.setLineDash([5,4]);c.strokeStyle='#59605e';c.lineWidth=3;c.strokeRect(7,7,w-14,h-14)
  })})
  const g=slab(.250,.205,.0032,.012,.0010),p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);uv.setXY(i,x/.25+.5,y/.205+.5);p.setZ(i,p.getZ(i)+.0075*Math.pow(sat((x-y*1.05-.155)/.075),1.6))}
  g.computeVertexNormals();contact(.449,.191,.29,.245,TOP+.0008);add(flat(g),pad,.449,TOP+.0018,.191,0,.05)
 }
 place(.437,.198,-.13,()=>{
  const L=.116,BASE=TOP+.0036,end=t=>Math.pow(max(0,1-Math.pow(abs(2*t-1),4.2)),.42)
  const half=t=>.0315*end(t)*(1-.09*ex(t-.46,.17)),high=t=>(.0205+.0195*step(0,.58,t)-.0200*step(.62,1.12,t))*Math.pow(end(t),.75)
  // t: önden (−z) arkaya, a: sağdan sola yarım çember
  const at=(t,a,o=0)=>{const w=half(t)+o,h=high(t)+o,c=cos(a),s=sin(a);return [Math.sign(c)*Math.pow(abs(c),.74)*w,BASE+.002+Math.pow(max(0,s),.80)*h,(t-.5)*L]}
  const N=54,M=40,pos=[],ix=[],col=[]
  for(let j=0;j<=N;j++)for(let i=0;i<=M;i++){
   const t=.5-.5*cos(j/N*PI),a=i/M*PI,p=at(t,a);pos.push(...p)
   const side=1-step(.30,.52,sin(a)),c=side>.5?SOFT:BLACK,k0=.85+.3*step(.55,.9,t)*step(.6,1,sin(a));col.push(...c.map(v=>v*k0))
   if(i&&j){const e=j*(M+1)+i,f=e-M-1;ix.push(f-1,f,e,f-1,e,e-1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();put(g,gloss,BLACK)
  contact(0,0,.105,.165,TOP+.0044)
  // Tuşların arasındaki yarık, avuç içini ayıran çizgi, yan tuşlar
  const line=(f,n,rad=.00055)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:n},(_,i)=>new V(...f(i/(n-1))))),n*2,rad,5),plastic,DEEP)
  line(u=>at(.03+.42*u,PI/2,-.0001),16);line(u=>at(.45+.03*sin(u*PI),.42+(PI-.84)*u,-.0001),22);line(u=>at(.03+.92*u,.36,-.0001),26);line(u=>at(.03+.92*u,PI-.36,-.0001),26)
  for(const t of [.42,.56]){const p=at(t,PI-.20,.0004);put(slab(.0135,.0050,.0024,.0024,.0008),plastic,GREY,p[0],p[1]+.004,p[2],0,-PI/2,0)}
  // Tekerlek: yuvasında, dişli kauçuk
  const w=at(.21,PI/2);put(new T.SphereGeometry(1,20,10).scale(.0050,.0022,.0125),plastic,DEEP,0,w[1]-.0006,w[2])
  const wheel=cyl(.0086,.0086,.0062,40),q=wheel.attributes.position;for(let i=0;i<q.count;i++){const a=Math.atan2(q.getZ(i),q.getX(i)),d=hypot(q.getX(i),q.getZ(i))>.004?1-.07*(.5+.5*cos(a*20)):1;q.setX(i,q.getX(i)*d);q.setZ(i,q.getZ(i)*d)}
  wheel.computeVertexNormals();put(wheel,plastic,GREY,0,w[1]-.0046,w[2],0,0,PI/2)
  put(cyl(.0024,.0034,.012,14),plastic,DEEP,0,BASE+.0075,-.0615,PI/2)
 })
 cable([[.445,TOP+.0110,.132],[.452,TOP+.0100,.112],[.470,TOP+.0040,.060],[.512,TOP+.0032,-.020],[.560,TOP+.0032,-.090],[.590,TOP+.0032,-.210],[.602,TOP+.0030,-.374],[.603,TOP-.010,-.390],[.604,TOP-.10,-.392]],.0019,BLACK,90)

 // ── Telefon ── köşeleri yuvarlak kauçuk kılıf, krom çerçeve ve çatlak cam
 place(-.679,.214,.345,()=>{
  contact(0,0,.135,.225,TOP+.0010)
  const w=.082,h=.162
  put(flat(slab(w+.007,h+.007,.0112,.0150,.0030)),plastic,SOFT,0,TOP+.0060,0)
  put(flat(slab(w+.0016,h+.0016,.0044,.0122,.0007,[w-.0036,h-.0036,.0096])),metal,STEEL,0,TOP+.0100,0);put(flat(slab(w-.002,h-.002,.0030,.0100,.0006)),gloss,DEEP,0,TOP+.0104,0)
  for(const z of [-.044,-.026])put(slab(.0125,.0036,.0020,.0014,.0006),plastic,GREY,-w/2-.0040,TOP+.0066,z,0,-PI/2)
  put(slab(.0105,.0036,.0020,.0014,.0006),plastic,GREY,w/2+.0040,TOP+.0066,-.040,0,PI/2)
  // Ahize ızgarası, ön kamera, ana tuş
  put(flat(slab(.0140,.0020,.0004,.0009,.0001)),plastic,GREY,0,TOP+.0121,-.0735)
  put(new T.CircleGeometry(.0021,18).rotateX(-PI/2),gloss,hex(0x101a26),.0170,TOP+.0122,-.0735);put(new T.RingGeometry(.0021,.0027,20).rotateX(-PI/2),metal,GREY,.0170,TOP+.0122,-.0735)
  put(flat(slab(.0170,.0056,.0008,.0026,.0003,[.0148,.0034,.0016])),metal,STEEL,0,TOP+.0121,.0735)
  const incoming=texture(512,864,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,h)
   g.addColorStop(0,'#123335');g.addColorStop(.65,'#0b1821');g.addColorStop(1,'#314741')
   c.fillStyle=g;c.fillRect(0,0,w,h)
   c.fillStyle='#e6eee7';c.textAlign='center';c.font='25px Arial'
   c.fillText('SERVİS YOK                              03:07',256,43)
   c.beginPath();c.arc(256,452,92,0,7);c.fillStyle='#24474a';c.fill();c.fillStyle='#7fa09c';c.beginPath();c.arc(256,424,34,0,7);c.fill();c.beginPath();c.ellipse(256,512,60,44,0,PI,0);c.fill()
   c.fillStyle='#e6eee7';c.font='28px Arial';c.fillText('GELEN ARAMA',256,161)
   c.font='bold 73px Georgia';c.fillText('Ev',256,258)
   c.font='31px Arial';c.fillText('Dahili   1957',256,316)
   for(const s of [-1,1]){
    c.save();c.translate(256+s*118,727);c.fillStyle=s>0?'#438956':'#973e33'
    c.beginPath();c.arc(0,0,57,0,7);c.fill()
    c.rotate(s>0?-.76:0);c.strokeStyle='#f0ebcf';c.lineCap='round';c.lineWidth=12
    c.beginPath();c.moveTo(-26,8);c.quadraticCurveTo(0,-13,26,8);c.stroke()
    for(const a of [-1,1]){c.beginPath();c.moveTo(a*25,6);c.lineTo(a*24,15);c.stroke()}
    c.restore()
   }
   // Sağ üst köşeden yayılan kırık: ışınlar ve onları bağlayan halkalar
   const O=[470,70],rays=Array.from({length:11},(_,i)=>{const a=1.45+i*.20+(r()-.5)*.1,l=120+r()*330,p=[O];for(let j=1;j<7;j++)p.push([O[0]+cos(a+(r()-.5)*.09)*l*j/6,O[1]+sin(a+(r()-.5)*.09)*l*j/6]);return p})
   for(const p of rays){c.strokeStyle='#d3e2dc9a';c.lineWidth=.9+r()*.9;c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke()}
   for(let i=1;i<rays.length;i++)for(const j of [1,2,4])if(r()<.7){c.strokeStyle='#d3e2dc70';c.lineWidth=.8;c.beginPath();c.moveTo(...rays[i-1][j]);c.lineTo(...rays[i][j]);c.stroke()}
   c.fillStyle='#e8f0ec66';c.beginPath();c.arc(...O,9,0,7);c.fill()
  })
  k.phone=new T.MeshBasicMaterial({map:incoming})
  add(new T.PlaneGeometry(.0755,.1330),k.phone,0,TOP+.01215,0,-PI/2)
 })

 // ── Kayıt cihazı ve üstündeki modem ──
 place(.84,-.082,-.05,()=>{
  contact(0,0,.37,.30,TOP+.0010)
  const face=mat(0xffffff,.6,{...k.patina,envMapIntensity:.25,normalScale:new T.Vector2(.04,.04),map:texture(1024,176,(c,w,h)=>{
   c.fillStyle='#17191a';c.fillRect(0,0,w,h);c.fillStyle='#22262799';c.fillRect(0,0,w,12)
   c.fillStyle='#c9ccc3';c.font='bold 34px Arial';c.fillText('KAYIT',44,64);c.font='22px Arial';c.fillStyle='#8f948d';c.fillText('8 KANAL  ·  H.264',44,98)
   c.font='17px Arial';c.fillStyle='#a5a99f';['GÜÇ','DİSK','AĞ','ALARM'].forEach((t,i)=>{c.textAlign='center';c.fillText(t,430+i*74,132)});c.fillText('USB',896,132)
   for(let i=0;i<150;i++){c.fillStyle='#cfc9b012';c.fillRect(r()*w,r()*h,2+r()*24,1)}
  })})
  put(flat(slab(.300,.215,.058,.004,.0018)),metal,hex(0x2b2e2f),0,TOP+.0350,0)
  put(slab(.302,.053,.006,.005,.0016),plastic,BLACK,0,TOP+.0350,.1080);add(new T.PlaneGeometry(.296,.0475),face,0,TOP+.0350,.1112)
  for(const [i,m] of [led,led,led,amber].entries())add(new T.CircleGeometry(.0018,12),m,-.148+(430+i*74)/1024*.296,TOP+.0400,.1116)
  put(slab(.0140,.0062,.0010,.0008,.0003),plastic,DEEP,-.148+896/1024*.296,TOP+.0402,.1114);put(slab(.0090,.0020,.0012,.0003,.0002),plastic,PALE,-.148+896/1024*.296,TOP+.0408,.1116)
  for(const s of [-1,1])for(let i=0;i<11;i++)put(new T.BoxGeometry(.0008,.030,.0042),plastic,DEEP,s*.1503,TOP+.036,-.066+i*.0125)
  for(const [x,z] of [[-.13,-.09],[.13,-.09],[-.13,.09],[.13,.09]])put(cyl(.010,.009,.0065,18),plastic,DEEP,x,TOP+.0032,z)
  // Modem: omuzu yuvarlak kasa, üstte havalandırma, mafsallı iki anten
  const Y=TOP+.066
  put(flat(slab(.232,.150,.026,.020,.0070)),plastic,SOFT,.004,Y+.0150,-.004,0,.09)
  for(let i=0;i<14;i++)put(flat(slab(.0030,.062,.0010,.0014,.0002)),plastic,DEEP,-.074+i*.012,Y+.0281,-.020-i*.0010,0,.09)
  put(flat(slab(.030,.0100,.0006,.002,.0002)),metal,PALE,.010,Y+.0283,.044,0,.09)
  for(let i=0;i<6;i++){const a=.09,x=-.070+i*.020,z=.0752;add(new T.PlaneGeometry(.0050,.0018),i===4?amber:led,.004+x*cos(a)+z*sin(a),Y+.0150,-.004-x*sin(a)+z*cos(a),0,a)}
  for(const [x,t] of [[-.090,.16],[.094,-.10]]){
   put(cyl(.0070,.0070,.016,18),plastic,BLACK,x,Y+.017,-.090,PI/2);put(cyl(.0062,.0062,.014,18),plastic,BLACK,x,Y+.022,-.097,0,0,PI/2)
   const g=slab(.0125,.165,.0085,.0042,.0026),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=sat(p.getY(i)/.165+.5);p.setX(i,p.getX(i)*(1-.22*u))}
   g.translate(0,.083,0);put(g,plastic,BLACK,x,Y+.024,-.097,-.10,0,t)
  }
  // Arkadan çıkan ağ ve güç kabloları
  for(const [i,c] of [hex(0x2c5a86),hex(0xa9a694),hex(0xa9a694),BLACK].entries())cable([[-.05+i*.028,Y+.010,-.080],[-.05+i*.028,Y+.006,-.110],[-.06+i*.024,TOP+.030,-.150],[-.07+i*.020,TOP+.006,-.185],[-.09+i*.012,TOP+.004,-.294],[-.09+i*.012,TOP-.010,-.309],[-.10+i*.009,TOP-.10,-.311]],i===3?.0022:.0027,c,50)
 })

 // ── Kasa ── masanın altında: delikli ön yüz, sürücü, ışıklı güç halkası
 place(.803,-.030,.045,()=>{
  const w=.196,h=.430,d=.440,y=.018+h/2,z=d/2
  contact(0,0,.40,.66)
  put(new T.BoxGeometry(w,h,d-.02),metal,hex(0x1d2021),0,y,-.012)
  for(const s of [-1,1]){
   put(slab(d-.034,h-.016,.0022,.004,.0008),metal,hex(0x26292a),s*(w/2+.0010),y,-.014,0,s*PI/2)
   for(let j=0;j<7;j++)for(let i=0;i<9;i++)put(new T.CircleGeometry(.0030,8),plastic,DEEP,s*(w/2+.0023),y-.100+j*.011,-.075+i*.011,0,s*PI/2)
  }
  put(slab(w+.004,h+.004,.036,.010,.0045),plastic,BLACK,0,y,z-.018)
  // Ön ızgara: gerçek delik yerine koyu yuva ve önünde altıgen tel
  const mesh=mat(0xffffff,.7,{map:texture(256,512,(c,W,H)=>{
   c.fillStyle='#050606';c.fillRect(0,0,W,H);c.strokeStyle='#2f3435';c.lineWidth=3.2
   const q=9;for(let j=-1;j<H/(q*1.5)+1;j++)for(let i=-1;i<W/(q*1.732)+1;i++){const X=i*q*1.732+(j%2?q*.866:0),Y=j*q*1.5;c.beginPath();for(let e=0;e<=6;e++){const a=PI/6+e*PI/3;c.lineTo(X+q*cos(a),Y+q*sin(a))}c.stroke()}
   for(let i=0;i<1500;i++){c.fillStyle='rgba(170,164,146,'+(.05+r()*.22)+')';c.fillRect(r()*W,H-r()**1.7*H,1+r()*4,1+r()*2)}
  })})
  put(slab(.160,.246,.004,.006,.0014),plastic,DEEP,0,y-.076,z);add(new T.PlaneGeometry(.154,.240),mesh,0,y-.076,z+.0024)
  put(slab(.150,.0400,.0045,.003,.0012),plastic,SOFT,0,y+.176,z+.0008);put(slab(.132,.0022,.0010,.0008,.0002),plastic,DEEP,0,y+.180,z+.0032);put(slab(.0110,.0042,.0016,.0012,.0004),plastic,GREY,.056,y+.166,z+.0034)
  put(slab(.150,.0300,.0035,.003,.0010),plastic,SOFT,0,y+.132,z+.0004)
  put(cyl(.0098,.0098,.0040,28),gloss,GREY,.056,y+.086,z+.0010,PI/2);add(new T.TorusGeometry(.0116,.0011,8,36),blue,.056,y+.086,z+.0012)
  for(let i=0;i<2;i++){put(slab(.0135,.0060,.0010,.0008,.0003),metal,STEEL,-.052+i*.022,y+.086,z+.0004);put(slab(.0112,.0040,.0014,.0004,.0002),plastic,DEEP,-.052+i*.022,y+.086,z+.0006)}
  for(let i=0;i<2;i++)put(new T.TorusGeometry(.0026,.0008,8,18),metal,i?hex(0x6da06b):hex(0xb06a7a),-.004+i*.012,y+.086,z+.0004)
  add(new T.PlaneGeometry(.022,.022),mat(0xffffff,.5,{map:texture(128,128,(c,W,H)=>{const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#2a5b86');g.addColorStop(1,'#0f2438');c.fillStyle=g;c.fillRect(0,0,W,H);c.strokeStyle='#cfd8d8';c.lineWidth=3;c.strokeRect(5,5,W-10,H-10);c.fillStyle='#e8ecea';c.font='bold 40px Arial';c.textAlign='center';c.fillText('x64',64,64);c.font='17px Arial';c.fillText('işlemci',64,94);c.fillStyle='#b9b3a066';c.fillRect(84,0,44,20)})}),-.062,y+.057,z+.0024)
  for(const [a,b] of [[-.075,-.17],[.075,-.17],[-.075,.17],[.075,.17]])put(cyl(.013,.012,.018,18),plastic,DEEP,a,.009,b)
  // Arkadan çıkan demet yukarı, masanın kenarına toplanır.
  for(let i=0;i<5;i++)cable([[-.05+i*.022,y-.05-i*.030,-d/2+.004],[-.05+i*.022,y-.06-i*.028,-d/2-.030],[-.06+i*.012,y+.05,-d/2-.055],[-.07+i*.006,y+.25,-d/2-.075-i*.004],[-.10-i*.010,.70,-d/2-.100]],i%2?.0034:.0026,i===2?hex(0x2c5a86):BLACK,40)
  put(new T.TorusGeometry(.017,.0022,6,20).rotateX(PI/2),plastic,PALE,-.058,y+.25,-d/2-.083)
 })
}
