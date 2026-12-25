import * as T from 'three'
import {mergeGeometries} from './batches.js'
import {aged,dice,stamp,texture} from './kagit.js'
import {write} from './el-yazisi.js'
import {LAMP} from './loft.js'

// Bahçıvan'ın tezgâhının yanında, bağlı oyuncunun göz hizasındaki rafta yedi numune kavanozu. İlk altısı
// 1957'de kesilen altı kişiden (soldan sağa fotoğraf sırası) birer parça; yedincisi "Toprak"ın, yani
// oyuncunundur: ilk uyanışta temiz suyla bekler, sonra dolar (yalnız oyuncu baygınken, captive.begin).
// İçerik fotoğraftır ama düz durmaz: cam silindirde kırılan ışın, araclar/kavanoz-derin.py'nin çıkardığı
// kabartmada yürütülür. Sıvı, ışığı fenerden cismin durduğu yere kadar kendi içinde soğurur.
const PI=Math.PI,TAU=2*PI,{sin,cos,min,max}=Math,V=T.Vector3
const SHELF_Y=1.11,SHELF_X=-3.8,SHELF_D=.178,LEN=1.13,MID=-5.915,STEP=.156,Z0=MID+3*STEP,LIP=.036
// Birim kavanoz (metre), scale ile büyür. Dış taban → yan → omuz → dudak → iç cidar → kalın iç taban.
const JAR_PROF=[
 [0,.0018],[.0185,.0014],[.0262,0],[.0296,.0012],[.031,.0055],
 [.031,.0785],[.0303,.0835],[.0272,.0885],[.0249,.0915],[.0244,.0955],
 [.0262,.0972],[.0266,.1012],[.0252,.1034],[.0222,.1034],
 [.0214,.1008],[.0216,.093],[.024,.0885],[.0272,.083],[.0284,.077],
 [.0284,.0105],[.026,.0082],[0,.0076]
]
// Sıvı: dolu silindir gibi görünür (cam cidarı kırılmada kaybolur), o yüzden dış yüze yakın durur.
const R=.0303,DIP=.0092,LEVEL=.0776,HALF=.0212,TOP=.1034
// tile: atlastaki yeri. deep: kabartmanın derinliği (birim). dip: fotoğrafta tortunun başladığı yer.
// follow: bakana ne kadar döner (kalanı gerçek açı farkıdır). Göz bütünüyle, gecikerek döner.
const JARS=[
 {no:1,text:'1957',scale:1.86,deep:.0205,dip:.14,follow:.5,cap:'#a8987a',paper:'#d4c59e'},
 {no:2,text:'1957',scale:1.90,deep:.0085,dip:.097,en:.72,follow:.5,cap:'#96896b',paper:'#cfc097'},
 {no:3,text:'1957',scale:1.84,deep:.0082,dip:.08,en:.86,follow:.42,cap:'#a39470',paper:'#d2c299'},
 {no:4,text:'1957',scale:1.88,deep:.0135,dip:.165,follow:.5,cap:'#8d8068',paper:'#cbb98f'},
 {no:5,text:'1957',scale:1.80,deep:.0085,dip:.235,follow:.5,cap:'#a59672',paper:'#d6c7a0'},
 {no:6,text:'1957',scale:1.78,deep:.0128,dip:.08,follow:1,cap:'#988b70',paper:'#d1c29a'},
 {no:7,text:'Toprak',scale:1.88,deep:.0105,dip:.1,follow:.5,cap:'#c9bb96',paper:'#dfd4b4'}
]
const f=(x,n=4)=>x<0?`(${x.toFixed(n)})`:x.toFixed(n)

// mergeGeometries tüm parçalarda aynı öznitelik kümesini ister.
function norm(g,col){
 const n=g.attributes.position.count
 if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2))
 if(!g.attributes.normal)g.computeVertexNormals()
 if(col!==undefined){
  const a=new Float32Array(n*3),c=new T.Color(col)
  for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}
  g.setAttribute('color',new T.BufferAttribute(a,3))
 }
 return g
}
function pack(parts){
 if(!parts.length)return new T.BufferGeometry()
 const g=mergeGeometries(parts);g.computeBoundingBox();g.computeBoundingSphere();return g
}
function move(g,x,y,z,ry=0,s=1){
 if(s!==1)g.scale(s,s,s)
 if(ry)g.rotateY(ry)
 g.translate(x,y,z);return g
}
// Yarıçapı ve rengi boyunca değişen organik tüp (sicim ve beyaz kökler için).
function taperTube(pts,r0,r1,c0,c1,seg=10,rad=5){
 const curve=new T.CatmullRomCurve3(pts.map(p=>new V(...p)))
 const a0=new T.Color(c0),a1=new T.Color(c1),col=new T.Color()
 const pos=[],nor=[],uv=[],clr=[],ix=[]
 const T0=curve.getTangent(0).normalize(),N=new V(Math.abs(T0.y)<.9?0:1,Math.abs(T0.y)<.9?1:0,0).cross(T0).normalize(),B=new V()
 for(let i=0;i<=seg;i++){
  const t=i/seg,p=curve.getPoint(t),T1=curve.getTangent(t).normalize()
  N.addScaledVector(T1,-N.dot(T1));if(N.lengthSq()<1e-6)N.set(1,0,0);N.normalize();B.crossVectors(T1,N)
  const r=r0+(r1-r0)*t;col.lerpColors(a0,a1,t)
  for(let j=0;j<=rad;j++){
   const a=j/rad*TAU,ca=cos(a),sa=sin(a),nx=ca*N.x+sa*B.x,ny=ca*N.y+sa*B.y,nz=ca*N.z+sa*B.z
   pos.push(p.x+nx*r,p.y+ny*r,p.z+nz*r);nor.push(nx,ny,nz);uv.push(j/rad,t*6);clr.push(col.r,col.g,col.b)
  }
 }
 const row=rad+1
 for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*row+j,b=a+row;ix.push(a,a+1,b+1,a,b+1,b)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(clr,3));g.setIndex(ix)
 return g
}

// ── Dokular ───────────────────────────────────────────────────────────────────────
// Camın kiri: dipte ve omuzda toz, sıvı hizasında yağlı halka, kurumuş damla yolları, silinmemiş parmak izleri.
// Renk ve alfa kirindir; camın kendisi neredeyse görünmez, onu kıyısındaki kararma ve yansıma gösterir.
function glassMaps(){
 const r=dice(571),W=1024,H=512,at=y=>H*(1-y/TOP)
 const map=texture(W,H,(c,w,h)=>{
  c.clearRect(0,0,w,h)
  const band=(y,s,a,col)=>{const g=c.createLinearGradient(0,at(y+s),0,at(y-s));g.addColorStop(0,col+'0)');g.addColorStop(.5,col+a+')');g.addColorStop(1,col+'0)');c.fillStyle=g;c.fillRect(0,at(y+s),w,at(y-s)-at(y+s))}
  // Dip ve omuz tozu
  for(const [y0,y1,a] of [[.0,.022,.34],[.098,.074,.4]]){const g=c.createLinearGradient(0,at(y0),0,at(y1));g.addColorStop(0,`rgba(150,132,98,${a})`);g.addColorStop(1,'rgba(150,132,98,0)');c.fillStyle=g;c.fillRect(0,min(at(y0),at(y1)),w,Math.abs(at(y1)-at(y0)))}
  // Yağlı halka: sıvı yıllarca eksilmiş, her hizada bir iz bırakmış
  for(const [y,s,a] of [[LEVEL+.0012,.0009,.75],[LEVEL+.0034,.0007,.4],[LEVEL+.0051,.0005,.28]]){
   c.save();c.beginPath();for(let x=0;x<=w;x+=8)c.lineTo(x,at(y+.0004*sin(x*TAU/w*3+y*900)+.0003*sin(x*TAU/w*11)));c.strokeStyle=`rgba(92,62,24,${a})`;c.lineWidth=s*2*H/TOP;c.stroke();c.restore()}
  band(LEVEL+.003,.004,.16,'rgba(120,86,36,')
  for(let i=0;i<30;i++){
   const x=r()*w,y0=at(.088-r()*.02),l=h*(.12+r()**2*.6),g=c.createLinearGradient(0,y0,0,y0+l),a=.05+.13*r()
   g.addColorStop(0,'rgba(170,156,120,0)');g.addColorStop(.25,`rgba(170,156,120,${a})`);g.addColorStop(.92,`rgba(170,156,120,${a*.8})`);g.addColorStop(1,`rgba(190,176,140,${a*1.7})`)
   c.strokeStyle=g;c.lineWidth=1+r()*2.6;c.beginPath();c.moveTo(x,y0);c.bezierCurveTo(x+r()*4-2,y0+l*.3,x+r()*6-3,y0+l*.6,x+r()*6-3,y0+l);c.stroke()
  }
  // Parmak izleri: kavanozu tutmuş bir elin dördü ve başparmağı, birkaç kez
  const print=(x,y,s,a,o)=>{
   c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.beginPath();c.ellipse(0,0,23,31,0,0,TAU);c.clip()
   c.fillStyle=`rgba(196,180,142,${o*.32})`;c.fillRect(-30,-40,60,80);c.strokeStyle=`rgba(206,190,150,${o})`;c.lineWidth=1.7
   for(let k=1;k<13;k++){c.beginPath();for(let t=0;t<=40;t++){const q=t/40*TAU,m=k*2.9*(1+.06*sin(q*3+k*.4));c.lineTo(m*.82*cos(q)+1.5*sin(k*.7),m*1.15*sin(q)-4)}c.stroke()}
   c.globalCompositeOperation='destination-out';for(let k=0;k<34;k++){c.fillStyle=`rgba(0,0,0,${.2+.6*r()})`;c.beginPath();c.ellipse(r()*60-30,r()*80-40,2+r()*13,1+r()*7,r()*3,0,TAU);c.fill()}
   c.restore()}
  for(const [x,y,o] of [[.36,.3,.42],[.7,.44,.3],[.06,.36,.36]]){for(let k=0;k<4;k++)print((x+k*.062)*w,(y+.05*sin(k*1.4))*h+k*6,1.02+.14*r(),.16*(k-1.5),o*(.18+.26*r()));print((x+.09)*w,(y+.36)*h,1.3,.5,o*.3)}
  for(let i=0;i<900;i++){const y=r();c.fillStyle=`rgba(${168+r()*40|0},${150+r()*36|0},${112+r()*30|0},${.06+.3*r()**3})`;c.fillRect(r()*w,y*h,1+r()*1.6,1+r()*1.6)}
 })
 map.wrapS=T.RepeatWrapping;return map
}
function clothMap(){
 return texture(128,128,(c,w,h)=>{
  const r=dice(88);c.fillStyle='#d2cbb8';c.fillRect(0,0,w,h)
  for(let i=0;i<w;i+=3){c.fillStyle=i%6?'#8d7c5c18':'#fff6de16';c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)}
  for(let i=0;i<360;i++){c.fillStyle=i%2?'#5b462a16':'#fff4d414';c.fillRect(r()*w,r()*h,1+r()*3,1+r()*3)}
 })
}
// Raf alnına çakılı yedi etiket tek atlasta: yıllanmış kâğıt, soluk sıra damgası ve Bahçıvan'ın el yazısı.
function labelAtlas(){
 const W=288,H=140
 return texture(W*7,H,ctx=>{
  JARS.forEach((j,i)=>{
   const sub=document.createElement('canvas');sub.width=W;sub.height=H;const c=sub.getContext('2d'),r=dice(1957+i*73)
   aged(c,W,H,{tone:j.paper,seed:57+i*19,stains:9})
   c.strokeStyle='#634b2e88';c.lineWidth=2.4;c.strokeRect(7,7,W-14,H-14)
   stamp(c,W/2,38,(r()-.5)*.09,'#6a2a1e',q=>{
    q.globalAlpha=.76;q.lineWidth=2.1;q.strokeRect(-45,-15,90,30)
    q.font='bold 22px Georgia';q.fillText('№ '+j.no,0,1)
   },11+i*5,40,[-50,-20,100,40])
   write(c,'bahce',j.text,j.no===7?40:64,112,j.no===7?52:56,{wide:W-70,seed:23+i*11})
   ctx.drawImage(sub,i*W,0)
  })
 })
}
// Sekiz fotoğraf ve kabartmaları. Fotoğraflar tek dokuda toplanır, yedi kavanoz tek çizimdir.
const DOSYA=['1','2','3','4','5','6','7a','7b'].map(n=>'kavanoz-'+n+'.jpg')
function photos(){
 const load=new T.ImageLoader(),c=document.createElement('canvas');c.width=2400;c.height=1600
 const x=c.getContext('2d');x.fillStyle='#1c1305';x.fillRect(0,0,2400,1600)
 const foto=new T.CanvasTexture(c);foto.colorSpace=T.SRGBColorSpace;foto.anisotropy=4
 let left=DOSYA.length
 DOSYA.forEach((file,i)=>load.load(window.embedded?.[file]||'/'+file,img=>{x.drawImage(img,i%4*600,(i>>2)*800,600,800);if(!--left)foto.needsUpdate=true}))
 const file='kavanoz-derin.jpg',derin=new T.TextureLoader().load(window.embedded?.[file]||'/'+file)
 derin.colorSpace=T.NoColorSpace;return {foto,derin}
}

// ── Sıvı ──────────────────────────────────────────────────────────────────────────
const ortak=()=>`
#define KV_R ${f(R)}
#define KV_DIP ${f(DIP)}
const vec3 kvLamba=vec3(${LAMP.map(a=>f(a,3)).join()});
float kvHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float kvGurultu(vec2 p){vec2 i=floor(p),w=fract(p);w=w*w*(3.-2.*w);return mix(mix(kvHash(i),kvHash(i+vec2(1,0)),w.x),mix(kvHash(i+vec2(0,1)),kvHash(i+vec2(1,1)),w.x),w.y);}
// Üfleme cam: yüzeyi hafif dalgalı
vec3 kvDalga(vec3 n,vec3 p,float s){float a=atan(p.z,p.x);return normalize(n+.05*vec3(kvGurultu(vec2(a*2.2+s,p.y*60.))-.5,.35*(kvGurultu(vec2(a*3.+s,p.y*95.+7.))-.5),kvGurultu(vec2(a*2.2+s+9.,p.y*60.))-.5));}
`
const siviGLSL=()=>`${ortak()}
uniform sampler2D kvFoto,kvDerin,kvAhsap;uniform float kvSaat,kvGoz;uniform vec2 kvYedi;
varying vec4 kvC,kvT;varying vec3 kvK;
float kvLod;
vec2 kvAt(float n,vec2 q){q.x=abs(mod(q.x+1.,2.)-1.);q=clamp(q,vec2(.006),vec2(.994));return vec2((mod(n,4.)+q.x)*.25,1.-(floor(n*.25+.01)+1.-q.y)*.5);}
float kvBoy(float n,vec2 q){return textureLod(kvDerin,kvAt(n,q),max(0.,kvLod-1.)).r*kvK.x*smoothstep(kvK.y,kvK.y+.03,q.y);}
// Tortunun yüzü: arkaya doğru yükselen, yer yer oyulmuş çökelti
float kvDip(vec2 q,float H,float faz){return KV_DIP+kvK.y*H*(.62-.42*q.y/KV_R+(step(3.5,kvT.x)*step(kvT.x,4.5)>.5?.1:1.)*(.5*(kvGurultu(q*170.+faz)-.5)+.22*(kvGurultu(q*520.+faz)-.5)));}
// Taze kan ağır ağır iner: iki fazlı akış, tırnak yerinde kalır.
vec3 kvRenk(float n,vec2 q,float lod){
 vec3 o=textureLod(kvFoto,kvAt(n,q),lod).rgb;if(n<5.5||n>6.5)return o;
 vec2 k=(q-vec2(.497,.486))*vec2(1.,1.333);k=mat2(.94,-.34,.34,.94)*k;float ak=smoothstep(1.,1.7,length(k/vec2(.158,.075)));
 vec2 a=vec2(.55*(kvGurultu(q*vec2(5.,3.)+vec2(0.,kvSaat*.02))-.5),1.)*vec2(.09,.075)*ak*smoothstep(.02,.2,q.y);
 float f1=fract(kvSaat/26.),f2=fract(f1+.5),w=abs(f1*2.-1.);
 o=mix(textureLod(kvFoto,kvAt(n,q+a*(f1-.5)),lod).rgb,textureLod(kvFoto,kvAt(n,q+a*(f2-.5)),lod).rgb,w);return o;}
// Sıvının içindeki noktadan cama, fenere doğru yol
float kvYol(vec3 q,vec3 l){float a=dot(l.xz,l.xz),b=dot(q.xz,l.xz),c=dot(q.xz,q.xz)-KV_R*KV_R;return (-b+sqrt(max(0.,b*b-a*c)))/max(a,.02);}
struct Kv{vec3 renk,yayilan,n;};
Kv kvBak(vec3 loftP){
 Kv o;o.renk=o.yayilan=vec3(0.);o.n=vec3(1.,0.,0.);
 float S=kvC.w,yedi=step(5.5,kvT.x)*step(kvT.x,6.5),L=mix(${f(LEVEL)},kvYedi.x,yedi),n=mix(floor(kvT.x+.5),kvYedi.y,yedi),faz=kvT.y;
 vec3 C=kvC.xyz,goz=(cameraPosition-vec3(0.,KATY,0.)-C)/S,p=(loftP-C)/S,v=normalize(p-goz),Lp=(kvLamba-C)/S;
 float ust=step(.5,kvT.z);
 vec3 yan=normalize(vec3(p.x,0.,p.z)),nn=ust>.5?normalize(vec3(0.,1.,0.)+.02*yan):kvDalga(yan,p,faz);
 float kars=max(0.,-dot(v,nn)),px=length(fwidth(p));
 vec3 d=refract(v,nn,1./1.35);if(dot(d,d)<.1)d=v;
 kvLod=clamp(log2(px*${f(300/HALF,1)}+1e-4)-.9,0.,5.);
 vec3 l0=normalize(Lp-p);float l2=dot(Lp-p,Lp-p)*S*S;
 vec3 isik=vec3(7.6,4.35,1.9)*loftLamp*loftShade(loftP,kvLamba)/(.22+l2);
 float A=max(1e-4,dot(d.xz,d.xz)),B=dot(p.xz,d.xz),D=dot(p.xz,p.xz)-KV_R*KV_R,tc=(-B+sqrt(max(0.,B*B-A*D)))/A,tf=d.y<0.?(KV_DIP-p.y)/d.y:1e3;
 if(n<-.5){
  // Berrak su: arkasındaki duvarı ve rafı ters çevirip gösteren mercek
  float t=max(0.,min(tc,tf));vec3 x=p+d*t;if(x.y>L){x.y=2.*L-x.y;d.y=-d.y;}
  vec3 m=tf<tc?vec3(0.,1.,0.):-normalize(vec3(x.x,0.,x.z)),w=tf<tc?d:refract(d,m,1.35);if(dot(w,w)<.1)w=reflect(d,m);
  float duvar=(${f(SHELF_X)}-C.x)/S,td=w.x<-.001?(duvar-x.x)/w.x:1e3,tr=w.y<-.001?-x.y/w.y:1e3;vec3 h=x+w*min(min(td,tr),.4);vec2 g=td<tr?h.zy:h.xz;
  float is=kvGurultu(g*60.)*.6+kvGurultu(g*190.)*.4;
  o.renk=td<tr?vec3(.17,.14,.09)*(.55+.7*is)*smoothstep(-.02,.06,h.y):texture2D(kvAhsap,(C.zx+h.zx*S)*1.25).rgb*vec3(.58,.36,.19)*(.8+.4*is)*mix(.55,1.3,smoothstep(1.,1.25,length(h.xz)/KV_R));
  o.n=td<tr?vec3(1.,0.,0.):vec3(0.,1.,0.);
  o.renk*=mix(vec3(.62,.72,.62),vec3(1.),smoothstep(.0,.5,kars))*(1.-.55*smoothstep(.55,1.,length(p.xz)/KV_R)*ust);
  o.yayilan=isik*(vec3(.0035,.004,.0034)*(1.-kars)+vec3(.012,.01,.007)*ust*pow(1.-kars,2.));
  // Su yüzünün cama tırmandığı ince parlak çizgi
  o.yayilan+=isik*.05*smoothstep(.0008,.0,abs(p.y-L-.0004))*(1.-ust);
 }else{
 // Bakana göre düzlem: içerik, oyuncunun döndüğünden az döner. Göz (6) tam döner, gecikir.
 float a=n>4.5&&n<5.5?kvGoz:atan(goz.z,goz.x)*kvT.w;a+=.13*sin(kvSaat*${f(TAU)}/(24.+faz*2.1)+faz*2.)+.03*sin(kvSaat*.71+faz);
 vec3 F=vec3(cos(a),0.,sin(a)),K=vec3(F.z,0.,-F.x);
 vec3 q0=vec3(dot(p,K),p.y,dot(p,F)),qd=vec3(dot(d,K),d.y,dot(d,F));
 float geri=.17*KV_R,ts=qd.z<-.03?(-geri-q0.z)/qd.z:1e3,son=max(1e-4,min(tc,min(tf,ts))),H=L-KV_DIP,egim=ust>.5?0.:clamp(qd.y/min(qd.z,-.3),-.5,.5)*(n>4.5&&n<5.5?1.:.75),sal=.0006*sin(kvSaat*.23+faz*3.);
 #define KVQ(t) vec3 q=q0+qd*(t);if(q.y>L)q.y=2.*L-q.y;vec2 uv=vec2(q.x*kvK.z/${f(HALF)}*.5+.5,clamp((q.y-KV_DIP)/H*(1.39-.32*kvK.z),0.,1.));uv.y+=(sal-(q.z-.2*KV_R)*egim)/H*smoothstep(kvK.y,kvK.y+.2,uv.y);
 float t0=0.,t1=son;
 for(int i=1;i<=24;i++){float t=son*float(i)/24.;KVQ(t)if(q.z<-geri+kvBoy(n,uv)||q.y<KV_DIP+kvK.y*H*1.5&&q.y<kvDip(q.xz,H,faz)){t1=t;break;}t0=t;}
 for(int i=0;i<5;i++){float t=(t0+t1)*.5;KVQ(t)if(q.z<-geri+kvBoy(n,uv)||q.y<KV_DIP+kvK.y*H*1.5&&q.y<kvDip(q.xz,H,faz))t1=t;else t0=t;}
 KVQ(t1)
 vec3 ic0=p+d*t1;
 float bos=step(son-1e-5,t1)*step(min(tc,tf),ts),kenar=smoothstep(.96,1.12,abs(uv.x*2.-1.));
 vec3 c=kvRenk(n,uv,max(kvLod,4.*max(bos*step(kvK.y,uv.y),kenar)));
 // Tortu yukarıdan da görünür. Süt dişleri (4) tortunun üstüne serilidir, ötekilerde kumlu çökelti.
 float yd=kvDip(q.xz,H,faz),yer=smoothstep(.0009,-.0002,q.y-yd);
 if(yer>0.){
  float w=clamp((KV_R-q.z)/(1.9*KV_R)+(q.y-yd)*20.,0.,1.),dis=step(3.5,n)*step(n,4.5),kum=kvGurultu(ic0.xz*900.+ic0.y*700.)*.55+kvGurultu(ic0.xz*2300.+faz)*.45,topak=kvGurultu(ic0.xz*260.+faz*3.);
  float sira=floor(w*2.8+.1+.3*(kvGurultu(vec2(q.x*55.,faz))-.5)),v1=mix(w,fract(w*2.8+.1+.3*(kvGurultu(vec2(q.x*55.,faz))-.5)),dis);
  vec3 a=textureLod(kvFoto,kvAt(n,vec2(uv.x+.43*sira*dis,kvK.y*mix(.12+.86*v1,.36+.62*v1,dis))),mix(kvLod+2.5,kvLod,dis)).rgb;
  c=mix(c,a*mix((.45+1.1*kum)*(.55+.8*topak),1.,dis)*(.5+.5*smoothstep(-KV_R,KV_R*.6,q.z)),yer);}
 // Kabartmanın eğimi: el feneri cismin üstünde gezinir
 vec2 e=vec2(.006,0.);float hx=kvBoy(n,uv+e)-kvBoy(n,uv-e),hy=kvBoy(n,uv+e.yx)-kvBoy(n,uv-e.yx);
 vec3 kab=normalize(mix(F-K*hx/(.024*${f(HALF)})-vec3(0.,1.,0.)*hy/(.012*H),vec3(0.,1.,0.)+.5*F,yer));
 float ay=dot(c,vec3(.3,.55,.15)),cisim=smoothstep(.0003,.0012,kvBoy(n,uv))*(1.-yer);
 c=n>5.5&&n<6.5?c*vec3(.66,.52,.52)*mix(.34,1.25,smoothstep(.16,.5,ay)):c*vec3(.76,.96,1.7)*mix(mix(.3,.95,cisim),1.15,smoothstep(.015,.2,ay))*(n>.5&&n<1.5?1.+.9*cisim:1.);
 vec3 ic=p+d*t1;if(ic.y>L)ic.y=2.*L-ic.y;
 vec3 l=normalize(Lp-ic),em=n>5.5&&n<6.5?vec3(.16,.42,.42):vec3(.13,.3,.85);
 float yol=kvYol(ic,l)/KV_R,bakis=t1/KV_R;
 o.renk=c*(.2*exp(-em*bakis*.5)+.72*exp(-em*(yol*.7+bakis*.35)));
 o.n=normalize(mix(l,-v,.35)+kab*.75);
 // Bulanıklık: ışık yolda da saçılır, fenere bakan yanda daha çok
 vec3 sis=vec3(0.);for(int i=0;i<4;i++){float t=t1*(float(i)+.5)/4.;vec3 s=p+d*t;sis+=exp(-em*1.25*(kvYol(s,normalize(Lp-s))+t)/KV_R);}
 o.yayilan=isik*sis*.25*bakis*(n>5.5&&n<6.5?vec3(.0055,.0016,.001):vec3(.0098,.0064,.0018));
 // Asılı tortu: cisimden önde, kendi derinliğinde
 for(int i=0;i<3;i++){
  float z=KV_R*(.72-.3*float(i)),t=qd.z<-.05?(z-q0.z)/qd.z:-1.;if(t<0.||t>t1)continue;
  vec2 g=(q0.xy+qd.xy*t+vec2(.0011*sin(kvSaat*.05+float(i)*2.+faz),.0014*sin(kvSaat*.031+float(i)+faz)))*vec2(${f(240,1)},${f(205,1)})+float(i)*17.+faz*31.,w=floor(g);float h=kvHash(w);if(h<.8)continue;h=(h-.8)*5.;
  vec2 m=fract(g)-.5-.6*(vec2(kvHash(w+3.1),kvHash(w+7.7))-.5);float b=.018+.085*pow(kvHash(w+1.3),3.);m=mat2(cos(h*40.),sin(h*40.),-sin(h*40.),cos(h*40.))*m;m.x*=1.+2.5*kvHash(w+5.)*step(.05,b);
  o.renk+=(n>5.5&&n<6.5?vec3(.4,.16,.12):vec3(.46,.35,.18))*(.15+.4*h)*smoothstep(b+px*240.,b*.4,length(m))*b/(b+px*240.);
 }
 // Kıyı: cidara yaklaşan ışın sıvıyı boydan geçer, koyulaşır; en kıyıda ince parlak dönüş
 float ky=mix(smoothstep(.02,.62,kars),1.,ust);o.renk*=mix(vec3(.2,.13,.06),vec3(1.),ky);o.yayilan*=mix(.45,1.,ky);
 // Yüzey: cama tırmanan parlak çizgi, altında yağın gölgesi. Üstten bakınca ince yağ halkası.
 if(ust<.5){float y=p.y-L;o.renk*=1.-.6*smoothstep(-.0042,-.0006,y)*(1.-smoothstep(-.0006,.0002,y));o.yayilan+=isik*vec3(.13,.1,.05)*smoothstep(.0009,.0001,abs(y-.0005));}
 else{float r=length(p.xz)/KV_R,ya=kvGurultu(vec2(atan(p.z,p.x)*3.,r*9.+faz));o.renk=mix(o.renk*.6,vec3(.1,.07,.025),.45*smoothstep(.62,.95,r+.12*(ya-.5)));o.yayilan+=isik*vec3(.05,.036,.014)*smoothstep(.05,.0,abs(r-.8-.1*(ya-.5)))+isik*.035*pow(1.-kars,3.);}
 }
 return o;
}`

// ── Raftaki ışık ──────────────────────────────────────────────────────────────────
// Tek ek yüzey: rafın üstü ve arkadaki duvar. Fener ile nokta arasına giren kavanoz kapağıyla gölge,
// sıvısıyla kehribar leke düşürür; silindir mercek ışığı ortada toplar. Çarpan olarak çizilir.
const lekeGLSL=spots=>`${ortak()}
uniform vec2 kvYedi;
const vec4 kvJ[7]=vec4[7](${spots.map(s=>`vec4(${f(s.x)},${f(s.z)},${f(s.scale,3)},${f(s.phase,3)})`).join()});
vec3 kvLeke(vec3 P){
 vec3 o=vec3(1.),D=kvLamba-P;float dd=dot(D.xz,D.xz),raf=step(P.y,${f(SHELF_Y+.004)})*step(${f(SHELF_Y-.004)},P.y);
 for(int i=0;i<7;i++){
  vec4 j=kvJ[i];vec2 to=j.xy-P.xz;float t=dot(to,D.xz)/dd,S=j.z,r=KV_R*S,s=dot(to,vec2(D.z,-D.x)/sqrt(dd))/r,y=(P.y+D.y*t-${f(SHELF_Y)})/S,uz=max(0.,t)*sqrt(dd);
  float b=.05+uz*.9,yan=1.-smoothstep(1.-b,1.+b,abs(s)),ic=length(to)/r;
  if(raf>.5)o*=1.-.62*smoothstep(1.32,.92,ic);
  if(t<0.||yan<.001)continue;
  float L=i==6?kvYedi.x:${f(LEVEL)},by=.003+uz*.05/S,sivi=smoothstep(-by,by,y)*(1.-smoothstep(L-by,L+by,y)),bas=smoothstep(L-by,L+by,y)*(1.-smoothstep(${f(TOP+.003)}-by,${f(TOP+.003)}+by,y));
  float od=.055/(.055+abs(uz-.05)),tepe=exp(-s*s*(5.+22.*od));
  vec3 renk=vec3(1.,.5,.09);float say=1.;
  if(i==6){renk=kvYedi.y<0.?vec3(1.,1.,.94):kvYedi.y<6.5?vec3(1.,.13,.08):vec3(1.,.48,.1);if(kvYedi.y<0.)say=1.5;}
  vec3 g=renk*(.24+1.75*tepe*say*(.45+.9*od));
  float kapak=i==6&&kvYedi.y<0.?.8:.2;
  o*=mix(vec3(1.),mix(vec3(1.),g,sivi)*mix(1.,kapak,bas),yan);
 }
 // Rafın kendi gölgesi duvara
 if(raf<.5){float t=(${f(SHELF_Y-.011)}-P.y)/D.y;if(t>0.){vec2 q=P.xz+D.xz*t;float b=.006+.05*t;o*=1.-.72*smoothstep(-b,b,q.x-${f(SHELF_X)}+.02)*(1.-smoothstep(-b,b,q.x-${f(SHELF_X+SHELF_D)}))*smoothstep(-b,b,q.y-${f(MID-LEN/2)})*(1.-smoothstep(-b,b,q.y-${f(MID+LEN/2)}));}}
 float kopuk=smoothstep(${f(MID-LEN/2-.14)},${f(MID-LEN/2-.05)},P.z);
 return mix(vec3(1.),o,min(1.,loftLamp)*kopuk);
}`

// ── Parçalar ──────────────────────────────────────────────────────────────────────
function glassJar(turned,s,u){
 const g=turned(JAR_PROF,44),p=g.attributes.position,t=g.attributes.uv,c=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){
  const y=p.getY(i);t.setXY(i,t.getX(i)+u,min(1,max(0,y/TOP)))
  // Kalın cam dip ve ağız dudağı koyu şişe yeşiline döner.
  const base=y<.0115?1-y/.0115:0,lip=y>.0955?(y-.0955)/.008:0,k=max(base*.8,min(1,lip)*.6)
  c[i*3]=.9-.5*k;c[i*3+1]=.96-.36*k;c[i*3+2]=.86-.46*k
 }
 g.setAttribute('color',new T.BufferAttribute(c,3));return g.scale(s,s,s)
}
// Sıvı: yan yüz ve üst yüz. Cama değdiği yerde yukarı tırmanır. Işın yürütme gerisini gölgelendiricide kurar.
function siviGeo(j,no){
 const n=56,pos=[],nor=[],c=[],t=[],k=[],ix=[],yan=[[R*.965,DIP-.0009],[R*.995,DIP+.0006],[R,DIP+.003],[R,LEVEL-.004],[R,LEVEL+.0012]],ust=[[R,LEVEL+.0012],[R*.975,LEVEL+.0002],[R*.93,LEVEL-.0001],[R*.5,LEVEL-.0002],[0,LEVEL-.0002]]
 const halka=(prof,top)=>{
  const b=pos.length/3
  for(const [r,y] of prof)for(let i=0;i<=n;i++){const a=PI+i/n*TAU;pos.push(r*cos(a),y,r*sin(a));nor.push(...(top?[0,1,0]:[cos(a),0,sin(a)]));c.push(j.x,SHELF_Y,j.z,j.scale);t.push(no,j.phase,top,j.follow);k.push(j.deep,j.dip,j.en??1)}
  for(let q=0;q<prof.length-1;q++)for(let i=0;i<n;i++){const a=b+q*(n+1)+i,d=a+n+1;ix.push(a,d,d+1,a,d+1,a+1)}
 }
 halka(yan,0);halka(ust,1)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 g.setAttribute('kavC',new T.Float32BufferAttribute(c,4));g.setAttribute('kavT',new T.Float32BufferAttribute(t,4));g.setAttribute('kavK',new T.Float32BufferAttribute(k,3));g.setIndex(ix)
 return g.scale(j.scale,j.scale,j.scale).translate(j.x,SHELF_Y,j.z)
}
// Rafın alnına çakılı kâğıt; köşesi kalkmış.
function labelStrip(i,z,seed){
 const q=dice(seed),w=.062,h=.0292,tilt=(q()-.5)*.07,nu=10,nv=3,pos=[],uv=[],ix=[],x0=SHELF_X+SHELF_D+.0006,y0=SHELF_Y-LIP/2-.0015
 for(let j=0;j<=nv;j++)for(let s=0;s<=nu;s++){
  const a=s/nu-.5,b=j/nv-.5,k=max(0,Math.abs(a)*2-.62)
  pos.push(x0+.011*k*k*(a>0?1:.35)*(b<0?1.5:.6),y0+b*h-a*w*tilt,z-a*w-b*h*tilt);uv.push(i/7+.003+(1/7-.006)*(a+.5),b+.5)
 }
 for(let j=0;j<nv;j++)for(let s=0;s<nu;s++){const a=j*(nu+1)+s,b=a+nu+1;ix.push(a,a+1,b+1,a,b+1,b)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g
}
// Kapak: ağza gerilmiş, kuruyunca içeri çökmüş zar. Sicimin altında kısa, yırtık bir payı kalır.
function closedCap(seed,hex){
 const q=dice(seed),ph=q()*TAU,nu=72,base=new T.Color(hex),dark=base.clone().multiplyScalar(.36),yag=new T.Color('#4a3216'),col=new T.Color()
 const pos=[],uv=[],clr=[],ix=[],prof=[[0,.1016],[.005,.1016],[.009,.1018],[.013,.1021],[.0165,.1026],[.0195,.1031],[.022,.1037],[.0254,.1041],[.0272,.1032],[.0278,.101],[.0276,.0982],[.0264,.0955],[.0256,.0938],[.0262,.0922],[.0279,.0905],[.0292,.0889]],nv=prof.length
 const kenar=Array.from({length:nu+1},(_,i)=>i===nu?0:q());kenar[nu]=kenar[0]
 for(let j=0;j<nv;j++)for(let i=0;i<=nu;i++){
  const a=i/nu*TAU,[r0,y0]=prof[j],et=max(0,(j-12)/3),bog=j>9&&j<14?1:0,kiv=sin(a*13+ph)+.6*sin(a*23+ph*2)
  const r=r0+(bog?.00035:.0009*et)*kiv+(j===nv-1?.0012*(kenar[i]-.5):0),y=y0+(j&&j<7?.00035*sin(a*2+j+ph):0)-et*(.0016*sin(a*3+ph)+.0022*kenar[i]*(j===nv-1))
  col.lerpColors(base,dark,max(0,min(1,(bog?.42:.0)+.22*kiv*(j>7)*.5+.1*(j<8))))
  // Ortası yıllarca buğudan sararmış
  col.lerp(yag,.24+.2*et+.4*max(0,1-r0/.021)*(j<8)+.1*sin(a*3+ph)*(r0/.02)*(j<8))
  pos.push(r*cos(a),y,r*sin(a));uv.push(r*cos(a)*26,(r*sin(a)+(.104-y)*(j>8))*26);clr.push(col.r,col.g,col.b)
 }
 const row=nu+1
 for(let j=0;j<nv-1;j++)for(let i=0;i<nu;i++){const a=j*row+i,b=a+row;ix.push(a,a+1,b+1,a,b+1,b)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(clr,3));g.setIndex(ix);g.computeVertexNormals()
 // Dikişteki iki sıra aynı normali paylaşsın
 const n=g.attributes.normal;for(let j=0;j<nv;j++){const a=j*row,b=a+nu,v=new V().fromBufferAttribute(n,a).add(new V().fromBufferAttribute(n,b)).normalize();if(!j)v.set(0,1,0);n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);if(!j)for(let i=0;i<=nu;i++)n.setXYZ(i,0,1,0)}
 return g
}
// Açık kavanozun yanına bırakılmış buruşuk mumlu kâğıt / bez parçası.
function looseCap(hex){
 const nu=16,nv=16,base=new T.Color(hex),dark=base.clone().multiplyScalar(.78),col=new T.Color()
 const pos=[],uv=[],clr=[],ix=[]
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  const u=i/nu,v=j/nv,x=(u-.5)*.05,z=(v-.5)*.05,d=Math.hypot(x,z)/.025
  const y=.002+.006*max(0,d-.35)**1.4*(.6+.4*sin(Math.atan2(z,x)*5+.8))+.0022*sin(x*130+z*90)
  col.lerpColors(base,dark,min(1,d*.35));pos.push(x,y,z);uv.push(u,v);clr.push(col.r,col.g,col.b)
 }
 const row=nu+1
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*row+i,b=a+row;ix.push(a,b,b+1,a,b+1,a+1)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(clr,3));g.setIndex(ix);g.computeVertexNormals();return g
}
// Kavanoz boynuna sarılı sicim ve önde iki sarkan ucu.
function neckCord(seed){
 const q=dice(seed),parts=[],pts=[]
 for(let i=0;i<=60;i++){
  const t=i/60,a=t*TAU*3.1+.2*q(),r=.0268+.0003*sin(a*5+t*9),y=.0924+t*.0030+.0004*sin(a*3)
  pts.push([r*cos(a),y,r*sin(a)])
 }
 parts.push(taperTube(pts,.00095,.00095,0xb9a680,0x9a8560,58,5))
 const ka=(q()-.5)*.9,kx=.0279*cos(ka),kz=.0279*sin(ka)
 parts.push(norm(new T.SphereGeometry(.0021,7,6).translate(kx,.094,kz),0xb39f78))
 for(const s of [-1,1])parts.push(taperTube([[kx,.094,kz],[kx+.0032,.0895,kz+s*.004],[kx+.0052,.0835-q()*.004,kz+s*.0065]],.0009,.0006,0xb39f78,0x8d7852,8,5))
 return parts
}
function looseCord(){
 const pts=[];for(let i=0;i<=24;i++){const t=i/24,a=t*TAU*1.35+.5,r=.015+.007*sin(t*4.5);pts.push([r*cos(a),.0018+.001*sin(t*9),r*sin(a)])}
 return [taperTube(pts,.0011,.0008,0xb9a680,0x9a8560,24,5)]
}

// ── Dar duvar rafı ────────────────────────────────────────────────────────────────
function woodBox(w,h,d,x,y,z,rz=0){
 const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv,s=.8
 for(let i=0;i<24;i++)uv.setXY(i,uv.getX(i)*(i<8?d:w)/s,uv.getY(i)*(i>=8&&i<16?d:h)/s)
 if(rz)g.rotateZ(rz)
 g.translate(x,y,z);return norm(g)
}
function shelfGeo(){
 const thick=.022,parts=[]
 parts.push(woodBox(SHELF_D-.014,thick,LEN,SHELF_X+(SHELF_D-.014)/2,SHELF_Y-thick/2,MID))
 parts.push(woodBox(.014,LIP,LEN,SHELF_X+SHELF_D-.007,SHELF_Y-LIP/2,MID))
 parts.push(woodBox(.014,.034,LEN-.02,SHELF_X+.007,SHELF_Y-thick-.017,MID))
 for(const z of [MID-.36,MID+.36]){
  parts.push(woodBox(.024,.125,.024,SHELF_X+.012,SHELF_Y-thick-.0625,z))
  parts.push(woodBox(.02,.15,.022,SHELF_X+.068,SHELF_Y-thick-.052,z,-.72))
 }
 return pack(parts)
}

// ── Kurulum ───────────────────────────────────────────────────────────────────────
export function kavanozlar(root,{k,old,linen,rope,FLOOR}){
 const group=new T.Group();group.name='Kavanozlar';group.position.y=FLOOR;root.add(group)
 const {turned}=k.fit,r=dice(1957)
 // Soldan sağa: kuzeyden güneye, tezgâha doğru.
 const spots=JARS.map((j,i)=>({...j,phase:i*.9+r(),x:SHELF_X+.092+(r()-.5)*.012,z:Z0-i*STEP+(r()-.5)*.006,ry:(r()-.5)*.5}))
 const s7=spots[6],U={kvFoto:{value:null},kvDerin:{value:null},kvAhsap:{value:old.map},kvSaat:{value:0},kvGoz:{value:0},kvYedi:{value:new T.Vector2(.045,-1)}}
 const {foto,derin}=photos();U.kvFoto.value=foto;U.kvDerin.value=derin
 const own=(sh,o)=>{for(const n of Object.keys(o))sh.uniforms[n]=o[n]}

 const shelfMesh=new T.Mesh(shelfGeo(),old);shelfMesh.name='Kavanoz rafı';shelfMesh.castShadow=shelfMesh.receiveShadow=true

 const siviMat=new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,envMapIntensity:0})
 siviMat.onBeforeCompile=sh=>{
  own(sh,U)
  sh.vertexShader='attribute vec4 kavC,kavT;attribute vec3 kavK;varying vec4 kvC,kvT;varying vec3 kvK;uniform vec2 kvYedi;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   kvC=kavC;kvT=kavT;kvK=kavK;
   if(kavT.x>5.5){float y=(transformed.y-kavC.y)/kavC.w;if(y>${f(LEVEL-.005)})transformed.y+=(kvYedi.x-${f(LEVEL)})*kavC.w;if(kvYedi.y>6.5)kvK=vec3(.0092,.12,.94);}`)
  sh.fragmentShader=siviGLSL().replace('KATY',f(FLOOR,3))+'\n'+sh.fragmentShader
   .replace('#include <map_fragment>','#include <map_fragment>\nKv kv=kvBak(loftP);diffuseColor.rgb=max(vec3(0.),kv.renk);')
   .replace('#include <normal_fragment_maps>','normal=normalize(mat3(viewMatrix)*kv.n);')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=max(vec3(0.),kv.yayilan);')
   .replace('#include <opaque_fragment>','outgoingLight-=reflectedLight.directSpecular+reflectedLight.indirectSpecular;\n#include <opaque_fragment>')
 }
 siviMat.customProgramCacheKey=()=>'kavanoz-sivi'
 const siviMesh=new T.Mesh(pack(spots.map((s,i)=>siviGeo(s,i))),siviMat);siviMesh.name='Kavanoz sıvıları';siviMesh.castShadow=true

 // Cam: kendi yüzü görünmez, yalnız kiri, kıyısı ve üstüne düşen ışık görünür. Parlama alfayla kısılmaz.
 const glassMat=new T.MeshStandardMaterial({color:0xffffff,map:glassMaps(),roughness:.1,metalness:0,envMap:k.patina.envMap,envMapIntensity:3.4,transparent:true,depthWrite:false,vertexColors:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor})
 glassMat.onBeforeCompile=sh=>{
  sh.fragmentShader=ortak()+sh.fragmentShader
   .replace('#include <color_fragment>','float kir=diffuseColor.a;vec3 camRengi=vColor.rgb;')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.62,min(1.,kir*2.2));')
   .replace('#include <normal_fragment_maps>',`{vec3 wn=normal*mat3(viewMatrix);wn=normalize(wn+.07*vec3(kvGurultu(loftP.yz*vec2(38.,24.))-.5,.6*(kvGurultu(loftP.yz*vec2(61.,33.)+5.)-.5),kvGurultu(loftP.yz*vec2(38.,24.)+9.)-.5));normal=normalize(mat3(viewMatrix)*wn);}
    float yanCam=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2);
    diffuseColor.rgb=mix(camRengi*vec3(.09,.12,.08),diffuseColor.rgb,kir);
    diffuseColor.a=max(kir*.8,mix(mix(.03,.5,1.-camRengi.r),.62,yanCam));`)
   .replace('#include <opaque_fragment>',`vec3 parla=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
    {vec3 l=kvLamba-loftP,wn=normal*mat3(viewMatrix),wv=normalize(vViewPosition)*mat3(viewMatrix),h=normalize(normalize(l)+wv);float d2=dot(l,l),yn=max(1e-3,length(wn.xz));
     float ser=pow(max(0.,dot(normalize(h.xz),wn.xz/yn)),1400.)*.8+pow(max(0.,dot(normalize(h.xz),wn.xz/yn)),90.)*.035;
     parla+=vec3(7.6,4.8,2.6)*loftLamp*loftShade(loftP,kvLamba)/(.22+d2)*ser*exp(-pow(abs(h.y-wn.y)*1.7,2.))*(1.-.75*min(1.,kir*3.))*(.35+.9*kvGurultu(loftP.yz*vec2(46.,9.)))*.1/(1.+700.*length(fwidth(loftP)));}gl_FragColor=vec4((outgoingLight-parla)*diffuseColor.a+parla,diffuseColor.a);`)
 }
 glassMat.customProgramCacheKey=()=>'kavanoz-cam'
 const glassMesh=new T.Mesh(pack(spots.map((s,i)=>move(glassJar(turned,s.scale,r()),s.x,SHELF_Y,s.z,s.ry))),glassMat)
 glassMesh.name='Kavanoz camları';glassMesh.renderOrder=2

 // Rafın üstü ve duvar: gölge ve kehribar leke
 const quad=(a,b,c,d,n)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3));g.setAttribute('normal',new T.Float32BufferAttribute([...n,...n,...n,...n],3));g.setIndex([0,1,2,0,2,3]);return g}
 const zA=MID+LEN/2,zB=MID-LEN/2,xA=SHELF_X+.0012,xB=SHELF_X+SHELF_D-.001,yA=SHELF_Y+.0009,zC=-5.334,zD=zB-.14
 const lekeMat=new T.MeshStandardMaterial({color:0xffffff,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,polygonOffset:true,polygonOffsetFactor:-1})
 lekeMat.onBeforeCompile=sh=>{own(sh,{kvYedi:U.kvYedi});sh.fragmentShader=lekeGLSL(spots)+'\n'+sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor=vec4(kvLeke(loftP),1.);')}
 lekeMat.customProgramCacheKey=()=>'kavanoz-leke'
 const lekeMesh=new T.Mesh(pack([
  quad([xA,yA,zA],[xB,yA,zA],[xB,yA,zB],[xA,yA,zB],[0,1,0]),
  quad([xA,SHELF_Y-.42,zC],[xA,SHELF_Y-.42,zD],[xA,SHELF_Y+.34,zD],[xA,SHELF_Y+.34,zC],[1,0,0])
 ]),lekeMat);lekeMesh.name='Kavanoz ışığı';lekeMesh.renderOrder=1

 const labelMat=new T.MeshStandardMaterial({color:0x7f7768,map:labelAtlas(),roughness:.95,side:T.DoubleSide})
 const labelMesh=new T.Mesh(pack(spots.map((s,i)=>labelStrip(i,s.z,90+i*17))),labelMat);labelMesh.name='Kavanoz etiketleri';labelMesh.receiveShadow=true

 const loc=(s,g)=>move(g,s.x,SHELF_Y,s.z,s.ry,s.scale),bez=[],ip=[]
 for(let i=0;i<6;i++){bez.push(loc(spots[i],closedCap(500+i*19,spots[i].cap)));ip.push(...neckCord(700+i*29).map(g=>loc(spots[i],g)))}
 const lx=s7.x+.03,lz=s7.z-.078,copy=a=>a.map(g=>g.clone())
 const clothGeos={open:pack([...copy(bez),move(looseCap(s7.cap),lx,SHELF_Y,lz,.4,1.1)]),kapali:pack([...copy(bez),loc(s7,closedCap(777,s7.cap))])}
 const cordGeos={open:pack([...copy(ip),...looseCord().map(g=>move(g,lx+.004,SHELF_Y+.004,lz-.004,.2))]),kapali:pack([...copy(ip),...neckCord(779).map(g=>loc(s7,g))])}
 const clothMat=new T.MeshStandardMaterial({color:0xffffff,map:clothMap(),roughness:.94,roughnessMap:linen.roughnessMap,side:T.DoubleSide,vertexColors:true})
 // Yedincinin kapağına alttan sızmış kan; üçüncü uyanışta kurumuş, kahverengi.
 clothMat.onBeforeCompile=sh=>{own(sh,{kvYedi:U.kvYedi});sh.fragmentShader=ortak()+'uniform vec2 kvYedi;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  if(kvYedi.y>0.){vec3 k=(loftP-vec3(${f(s7.x)},${f(SHELF_Y)},${f(s7.z)}))/${f(s7.scale)};float g=kvGurultu(k.xz*170.),i=kvGurultu(k.xz*620.+k.y*500.),d=length(vec3(k.x-.0205,(k.y-.1045)*1.5,k.z-.0085))+.0075*(g-.5)+.0025*(i-.5);
   float leke=smoothstep(.0142,.0128,d),ak=smoothstep(.0016,.0006,abs(k.z-.0125-.0012*sin(k.y*420.)))*step(.012,k.x)*smoothstep(.0885,.092,k.y);
   float n=max(leke*(.72+.28*smoothstep(.0085,.0135,d)),ak*.8);
   diffuseColor.rgb=mix(diffuseColor.rgb,(kvYedi.y<6.5?vec3(.075,.006,.004):vec3(.085,.032,.014))*(.8+.4*i),n);}`)}
 clothMat.customProgramCacheKey=()=>'kavanoz-kapak'
 const cordMat=rope.clone();cordMat.vertexColors=true
 const clothMesh=new T.Mesh(clothGeos.open,clothMat);clothMesh.name='Kavanoz kapakları';clothMesh.castShadow=clothMesh.receiveShadow=true
 const cordMesh=new T.Mesh(cordGeos.open,cordMat);cordMesh.name='Kavanoz sicimleri'

 // Kapağı sonradan bağlanan kavanoz ilk kutunun dışında kalıp elenmesin (visibility.js).
 const sinir=(m,gs)=>{const b=new T.Box3();for(const g of gs){g.computeBoundingBox();b.union(g.boundingBox)}m.userData.bounds=b}
 sinir(clothMesh,Object.values(clothGeos));sinir(cordMesh,Object.values(cordGeos))
 group.add(shelfMesh,siviMesh,clothMesh,cordMesh,labelMesh,lekeMesh,glassMesh)

 // Altıncıdaki göz oyuncuyu izler: yavaş ve gecikerek, en çok yanlara kadar.
 let last=0,goz=null
 siviMesh.onBeforeRender=(_,__,cam)=>{
  const now=performance.now()/1000,dt=min(.1,max(0,now-last));last=now;U.kvSaat.value+=dt
  const s=spots[5],e=cam.matrixWorld.elements,a=Math.atan2(e[14]-s.z,e[12]-s.x)
  goz=max(a-.42,min(a+.42,goz===null?a:goz+(a-goz)*(1-Math.exp(-dt*.9))));U.kvGoz.value=goz
 }

 let cur=1
 function set(count){
  // İğne tek olduğundan oyuncu en çok üç kez uyanır: temiz su, taze kan, kök.
  cur=max(1,min(3,count))
  U.kvYedi.value.set(cur===1?.045:LEVEL,cur===1?-1:cur===2?6:7)
  clothMesh.geometry=cur===1?clothGeos.open:clothGeos.kapali
  cordMesh.geometry=cur===1?cordGeos.open:cordGeos.kapali
 }
 return {group,set,get state(){return cur},spots,shelfY:SHELF_Y,saat:U.kvSaat}
}
