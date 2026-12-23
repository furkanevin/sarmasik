import * as T from 'three'
import {mergeGeometries} from './batches.js'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'

// Eldeki fener: ev de yankı salonu da bu modeli kullanır, yalnız malzemeleri ayrıdır.
// Yerel eksen: gövde z boyunca, ışık -z'ye. El, kemiklerin etrafına örülen bir uzaklık
// alanından çıkar; parmaklar gövdeye gerçekten sarılır, avuç gövdeye yaslanır.
export const ROD=.0176,LENS=.159
// Eldeki nesne duvara yaklaşınca içine girmesin: bütün parçaların derinliği aynı oranda sıkışır.
export const NEAR='vec4 e=modelViewMatrix*vec4(position,1.),c=projectionMatrix*vec4(0.,0.,e.z*.42,1.);gl_Position=projectionMatrix*e;gl_Position.z=c.z/c.w*gl_Position.w;'
// Ön kolun ekseni: bilekten dirseğe. Kemer, manşet ve mont kolu bunu izler.
export const ARM={at:[.0365,-.0005,.090],dir:[.262,-.262,.929]}
const {sin,cos,abs,sqrt,max,min,exp,PI}=Math
const mix=(a,b,t)=>a+(b-a)*t,sat=t=>min(1,max(0,t)),step=(a,b,t)=>{t=sat((t-a)/(b-a));return t*t*(3-2*t)}
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*h*k/6}
function bone(x,y,z,b){
 const ax=b[0],ay=b[1],az=b[2],dx=b[3]-ax,dy=b[4]-ay,dz=b[5]-az
 const t=sat(((x-ax)*dx+(y-ay)*dy+(z-az)*dz)/(dx*dx+dy*dy+dz*dz)),u=x-ax-dx*t,v=y-ay-dy*t,w=z-az-dz*t
 return sqrt(u*u+v*v+w*w)-mix(b[6],b[7],t)
}
// Boğumlar gövdenin çevresinde açı ve uzaklıkla durur. Sağ el, avuç sola bakıyor.
const on=([a,d,z])=>[d*cos(a*PI/180),d*sin(a*PI/180),z]
const FINGERS=[
 [[15,.0445,-.0345],[-50,.0346,-.0405],[-112,.0325,-.0405],[-168,.0284,-.0362],.0113],
 [[7,.0462,-.0115],[-55,.0352,-.0176],[-118,.0329,-.0172],[-178,.0287,-.0124],.0116],
 [[-4,.0452,.0110],[-60,.0346,.0054],[-119,.0323,.0060],[-173,.0282,.0104],.0109],
 [[-17,.0420,.0320],[-65,.0324,.0276],[-115,.0301,.0282],[-158,.0270,.0318],.0097]
].map(f=>[...f.slice(0,4).map(on),f[4]])
const THUMB=[[.0275,.0165,.077],[.0072,.0335,.0385],[-.0012,.0322,.0040],[-.0022,.0298,-.0275]]
const CARPAL=[[.0405,.0125,.080],[.0425,.004,.082],[.0405,-.005,.083],[.0355,-.0125,.083]]
const fingers=FINGERS.map(([a,b,c,d,r])=>[[...a,...b,r*1.13,r*1.03],[...b,...c,r*1.03,r*.95],[...c,...d,r*.95,r*.84]])
const palm=[...FINGERS.map(([a],i)=>[...a,...CARPAL[i],.0137-.0006*i,.0145]),
 // Gövdeye yaslanan avuç içi ve serçe parmak altındaki yastık
 [.0300,.001,-.024,.0300,-.004,.052,.0128,.0142],[.0265,-.0165,.036,.0325,-.0115,.082,.0118,.0140]]
const thumb=[[...THUMB[0],...THUMB[1],.0178,.0150],[...THUMB[1],...THUMB[2],.0138,.0124],[...THUMB[2],...THUMB[3],.0124,.0098]]
// Başparmakla işaret parmağı arasındaki deri
const web=[[...THUMB[1],...FINGERS[0][0],.0088,.0100],[.0155,.0255,.056,.0420,.0100,.012,.0125,.0130]]
const F=ARM.dir,A=ARM.at,out=(s,y)=>[A[0]+F[0]*s,A[1]+F[1]*s+y,A[2]+F[2]*s]
const wrist=[-1,1].map(k=>[...out(-.012,k*.0098),...out(.062,k*.0075),.0208,.0262])
const along=(x,y,z)=>(x-A[0])*F[0]+(y-A[1])*F[1]+(z-A[2])*F[2]
// Düzenli dalga mumya sargısına benziyor; deri birkaç yerinden, eşit olmayan aralıkla kırılır.
const wave=(x,y,z)=>sin(x*310+1.7*sin(z*190))*sin(y*270+1.3*sin(x*210+2.))+.5*sin(z*430+2.1*sin(y*330))
function crease(p,a,j,b,list){
 // Boğumun iç yüzünde toplanan deri: a-j-b açısının iç yanı
 const ux=j[0]-a[0],uy=j[1]-a[1],uz=j[2]-a[2],vx=b[0]-j[0],vy=b[1]-j[1],vz=b[2]-j[2]
 const lu=Math.hypot(ux,uy,uz),lv=Math.hypot(vx,vy,vz),tx=ux/lu+vx/lv,ty=uy/lu+vy/lv,tz=uz/lu+vz/lv,l=Math.hypot(tx,ty,tz)
 const ix=vx/lv-ux/lu,iy=vy/lv-uy/lu,iz=vz/lv-uz/lu,li=Math.hypot(ix,iy,iz)
 const x=p[0]-j[0],y=p[1]-j[1],z=p[2]-j[2],s=(x*tx+y*ty+z*tz)/l,inner=(x*ix+y*iy+z*iz)/li
 let d=0
 for(const [at,w,h] of list){const e=(s-at-.0012*sin(z*600+at*900))/w;d+=h*exp(-e*e)}
 return d*step(-.0065,.006,inner)
}
const JOINT=[[-.0042,.0011,.0011],[.0009,.0013,.0016],[.0060,.0010,.0009]]
function hand(x,y,z){
 const P=[x,y,z]
 let f=9
 for(let i=0;i<4;i++){
  const q=fingers[i]
  let d=smin(smin(bone(x,y,z,q[0]),bone(x,y,z,q[1]),.006),bone(x,y,z,q[2]),.005)
  if(d<.005){
   const J=FINGERS[i]
   d+=crease(P,J[0],J[1],J[2],JOINT)+.8*crease(P,J[1],J[2],J[3],JOINT)
   // Parmak ucuna dikilen parça
   const t=J[3],u=J[2],l=Math.hypot(t[0]-u[0],t[1]-u[1],t[2]-u[2]),s=((x-u[0])*(t[0]-u[0])+(y-u[1])*(t[1]-u[1])+(z-u[2])*(t[2]-u[2]))/l
   d+=.0007*exp(-(((s-.011)/.0008)**2))-.0004*step(.0105,.0125,s)
  }
  f=smin(f,d,.0032)
 }
 let p=9
 for(const b of palm)p=smin(p,bone(x,y,z,b),.013)
 let t=smin(smin(bone(x,y,z,thumb[0]),bone(x,y,z,thumb[1]),.010),bone(x,y,z,thumb[2]),.006)
 if(t<.006){
  t+=.75*crease(P,THUMB[0],THUMB[1],THUMB[2],JOINT)
  // Başparmak eklemi üstte: deri orada gerilir, iki küçük kırık kalır.
  const s=z-THUMB[2][2];t+=(.0008*exp(-(((s-.004-.06*x)/.0011)**2))+.0007*exp(-(((s+.0015+.05*x)/.001)**2)))*step(.026,.040,y)
  t+=.0007*exp(-(((z+.0165)/.0008)**2))
 }
 for(const b of web)p=smin(p,bone(x,y,z,b),.016)
 let d=smin(smin(f,p,.010),t,.011)
 const s=along(x,y,z),w=smin(bone(x,y,z,wrist[0]),bone(x,y,z,wrist[1]),.03)
 d=smin(d,w,.018)
 if(d<.006){
  d+=.00020*wave(x,y,z)*step(-.045,.0,z)*(1-step(.004,.012,s))
  // Bileğin üstünde bükülen deri, kemer ve büzgülü ağız
  const n=.0022*sin(y*190+x*90)
  d+=.0015*exp(-(((s+.0115+n)/.0016)**2))+.0017*exp(-(((s+.0045-n*.7)/.0014)**2))+.0010*exp(-(((s+.0190-n*1.4)/.0018)**2))
  d-=.0021*step(.0005,.0018,s)*(1-step(.0205,.0218,s))
  if(s>.0218)d+=.0009*sin((s-.0218)*980)*step(.0218,.025,s)
 }
 return max(d,ROD+.0002-sqrt(x*x+y*y),s-.056)
}
// Dikişin işaretli uzaklığı: parmakların iki yanında ve başparmağın dış yanında.
// Köşelere yazılan değer sıfırdan geçtiği yerde gölgelendirici ince bir çizgi bulur.
function seam(x,y,z){
 let best=9,value=.01
 const see=(b,v)=>{const d=bone(x,y,z,b);if(d<best){best=d;value=v(b)}}
 const off=(b,i,o)=>{const l=(b[3]-b[0])**2+(b[4]-b[1])**2+(b[5]-b[2])**2,t=sat(((x-b[0])*(b[3]-b[0])+(y-b[1])*(b[4]-b[1])+(z-b[2])*(b[5]-b[2]))/l);return abs(o-mix(b[i],b[i+3],t))}
 for(const f of fingers)f.forEach((b,i)=>see(b,b=>i?off(b,2,z)-.0078:.01))
 for(const b of thumb)see(b,b=>off(b,0,x)-.0092)
 for(const b of [...palm,...web,...wrist])see(b,()=>.01)
 return value
}
// Yüzey ağı: işaret değiştiren her hücreye bir köşe, her kenara bir dörtgen.
function polygonise(f,lo,hi,h,cutAt=seam,contact=(x,y,z)=>z<.09?Math.hypot(x,y)-ROD:9){
 const n=lo.map((a,i)=>Math.ceil((hi[i]-a)/h)+1),[X,Y,Z]=n,at=(i,j,k)=>i+X*(j+Y*k)
 const v=new Float32Array(X*Y*Z).fill(1),B=5
 // Uzak blokları tek örnekle geç.
 for(let k=0;k<Z;k+=B)for(let j=0;j<Y;j+=B)for(let i=0;i<X;i+=B){
  if(f(lo[0]+(i+2)*h,lo[1]+(j+2)*h,lo[2]+(k+2)*h)>B*h)continue
  for(let c=k;c<min(Z,k+B);c++)for(let b=j;b<min(Y,j+B);b++)for(let a=i;a<min(X,i+B);a++)v[at(a,b,c)]=f(lo[0]+a*h,lo[1]+b*h,lo[2]+c*h)
 }
 const id=new Int32Array(X*Y*Z).fill(-1),pos=[],ix=[],E=[]
 for(let e=0;e<12;e++){const ax=e>>2,u=e&1,w=e>>1&1,p=ax===0?[0,u,w]:ax===1?[u,0,w]:[u,w,0],q=p.slice();q[ax]=1;E.push([p,q,at(...p),at(...q)])}
 for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){
  const o=at(i,j,k)
  let sx=0,sy=0,sz=0,m=0
  for(const [p,q,po,qo] of E){
   const a=v[o+po],b=v[o+qo]
   if(a<0===b<0)continue
   const t=a/(a-b);sx+=mix(p[0],q[0],t);sy+=mix(p[1],q[1],t);sz+=mix(p[2],q[2],t);m++
  }
  if(!m)continue
  id[o]=pos.length/3
  pos.push(lo[0]+(i+sx/m)*h,lo[1]+(j+sy/m)*h,lo[2]+(k+sz/m)*h)
 }
 const d=[at(1,0,0),at(0,1,0),at(0,0,1)]
 for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){
  const o=at(i,j,k),s=v[o]<0
  for(let a=0;a<3;a++){
   if(s===v[o+d[a]]<0)continue
   const u=d[(a+1)%3],w=d[(a+2)%3],q=[id[o-u-w],id[o-w],id[o],id[o-u]]
   if(!s)q.reverse()
   ix.push(q[0],q[1],q[2],q[0],q[2],q[3])
  }
 }
 const N=[],ao=[],cut=[],e=h*.5
 for(let i=0;i<pos.length;i+=3){
  const x=pos[i],y=pos[i+1],z=pos[i+2]
  let a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e)
  const l=Math.hypot(a,b,c)||1;a/=l;b/=l;c/=l
  N.push(a,b,c)
  let open=1
  for(const r of [.002,.007,.018]){
   const px=x+a*r,py=y+b*r,pz=z+c*r
   open-=.62*max(0,r-min(f(px,py,pz),contact(px,py,pz)))/r/1.6
  }
  ao.push(max(.12,open));cut.push(cutAt(x,y,z))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
 g.setAttribute('ao',new T.Float32BufferAttribute(ao,1));g.setAttribute('cut',new T.Float32BufferAttribute(cut,1));g.setIndex(ix)
 return g
}

// Montun kolu: dikişli manşet bandı, cırt şeridi ve dirseğe doğru yer yer kırılan kumaş.
const axis=new T.Vector3(...F).normalize(),side=new T.Vector3(0,1,0).cross(axis).normalize(),over=axis.clone().cross(side)
const HEM=.034
let seed=77
const rnd=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
const folds=Array.from({length:26},(_,i)=>({s:HEM+.014+i*.0096+.010*rnd(),a:rnd()*6.28,k:(rnd()<.5?-1:1)*(.012+.040*rnd()),h:.0014+.0040*rnd()**1.5,w:.0042+.0070*rnd(),r:.02+rnd()*.34}))
function clothRadius(s,a,off=0){
 // s manşet ağzından geriye metre
 const t=sat(s/.27)
 let r=.0372+.0205*t+off,crest=0
 const loose=step(HEM-.004,HEM+.016,s)
 for(const f of folds){
  const u=a-f.a,x=(s-f.s-f.k*sin(u))/f.w
  if(abs(x)>4)continue
  const c=sat(cos(u)*.5+.5+f.r-.35),k=f.h*c*c*exp(-x*x*(x>0?.55:1.1));r+=k*loose;crest+=k/f.h*c
 }
 r+=loose*(.0016*sin(a*2+s*21+.6)+.0010*sin(a*3-s*47))
 // Manşet bandının iki dikişi ve bandın kalınlığı
 if(s<HEM)r+=.0013*step(-.001,.0008,s)*(1-step(HEM-.0026,HEM,s))-.0006*(exp(-(((s-.0032)/.0006)**2))+exp(-(((s-HEM+.0052)/.0006)**2)))+.0006*sin(a*4+1)*sin(s*90)
 return [r,crest]
}
function cloth(s,a,off){
 const [r,crest]=clothRadius(s,a,off)
 const p=new T.Vector3(...out(.036+s,0)).addScaledVector(side,cos(a)*r*.96).addScaledVector(over,sin(a)*r*1.05)
 return [p,crest]
}
function weave(N,M,at,shade){
 const pos=[],uv=[],ao=[],ix=[]
 for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
  const [p,u,v,o]=at(i,j);pos.push(p.x,p.y,p.z);uv.push(u,v);ao.push(o)
  if(i&&j){const q=i*(M+1)+j,b=q-M-1;ix.push(b-1,b,q,b-1,q,q-1)}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('ao',new T.Float32BufferAttribute(ao,1));g.setIndex(ix);g.computeVertexNormals()
 return g
}
function sleeve(at=cloth,dir=axis){
 const M=72,row=[-3,-2,-1]
 for(let s=0;s<HEM+.004;s+=.0011)row.push(s)
 for(let s=HEM+.004;s<.3;s+=.0024)row.push(s)
 const g=weave(row.length-1,M,(i,j)=>{
  const a=j/M*2*PI
  // İlk üç halka ağzın içe dönen payı
  if(i<3){const [p]=at(0,a,[-.0085,-.0050,-.0018][i]);return [p.addScaledVector(dir,[.030,.004,.0002][i]),a*.045,-.01+i*.004,[.12,.3,.6][i]]}
  const s=row[i],[p,c]=at(s,a)
  return [p,a*.045,s,(s<HEM?.86:sat(.70+.32*c))*(1-.45*exp(-(((s-HEM-.0006)/.0016)**2)))]
 })
 // Boydaki dikişte iki kenarın normali aynı olsun.
 const n=g.attributes.normal,R=M+1
 for(let i=0;i<n.count/R;i++){const p=i*R,q=p+M,v=new T.Vector3().fromBufferAttribute(n,p).add(new T.Vector3().fromBufferAttribute(n,q)).normalize();n.setXYZ(p,v.x,v.y,v.z);n.setXYZ(q,v.x,v.y,v.z)}
 // Manşeti sıkan şerit: elin üstünden dolanır, ucu yuvarlak.
 const strap=weave(16,46,(i,j)=>{
  const u=j/46,v=i/16*2-1,a=mix(.35,2.75,u),tip=u>.93?sqrt(max(0,1-((u-.93)/.07)**2)):1
  const edge=max(abs(v)**6,u<.02?1:0,u>.985?1:0),[p]=at(HEM*.5+v*.0098*tip,a,.0004+.0021*(1-edge))
  return [p,a*.045+.2,v*.0098+.3,mix(1.05,.5,edge)]
 })
 return mergeGeometries([g,strap])
}

// Kolçaktaki eldiven de aynı eklem, yüzey ağı ve mont kalıbını kullanır.
export {bone,smin,wave,crease,JOINT,polygonise,clothRadius,weave,sleeve}

let built
// {deri,kumas,siyah,tirtik,celik,kaucuk,ayna,led,cam}: her malzeme için tek örgü. ao köşe gölgesi,
// metalde aşınmış kenarı da taşır (1'in üstü).
export function handTorch(){
 if(built)return built
 const parts={}
 const add=(slot,g,shade=1)=>{
  if(!g.attributes.ao)g.setAttribute('ao',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(shade),1))
  ;(parts[slot]??=[]).push(g);return g
 }
 // Profil: [yarıçap, z]. z arkadan öne azalır. Köşelerin dibi koyu, sırtı aşınmış olsun diye
 // her kenarın iki ucuna birer ara nokta eklenir.
 function turn(slot,profile,{n=72,bend,worn=.8}={}){
  const pts=[],tone=[],e=.0005
  profile.forEach((p,i)=>{
   const a=profile[i-1],b=profile[i+1]
   let k=0
   if(a&&b){
    const ux=p[0]-a[0],uy=p[1]-a[1],vx=b[0]-p[0],vy=b[1]-p[1]
    k=-(ux*vy-uy*vx)/(Math.hypot(ux,uy)*Math.hypot(vx,vy)||1)
   }
   const l=a?Math.hypot(p[0]-a[0],p[1]-a[1]):0,r=b?Math.hypot(b[0]-p[0],b[1]-p[1]):0
   if(l>3*e){pts.push([mix(p[0],a[0],e/l),mix(p[1],a[1],e/l)]);tone.push(1)}
   pts.push(p);tone.push(k>.2?1+worn*k:k<-.2?1+.62*k:1)
   if(r>3*e){pts.push([mix(p[0],b[0],e/r),mix(p[1],b[1],e/r)]);tone.push(1)}
  })
  const g=new T.LatheGeometry(pts.map(([r,z])=>new T.Vector2(r,-z)),n).rotateX(-PI/2),uv=g.attributes.uv,p=g.attributes.position,ao=[]
  for(let i=0;i<uv.count;i++){
   uv.setXY(i,uv.getX(i),p.getZ(i));ao.push(tone[i%pts.length])
   if(bend){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,y),a=Math.atan2(y,x),[q,w]=bend(r,z,a);p.setXYZ(i,cos(a)*q,sin(a)*q,w)}
  }
  g.setAttribute('ao',new T.Float32BufferAttribute(ao,1));g.computeVertexNormals()
  return add(slot,toCreasedNormals(g,.5))
 }
 // Kuyruk: gömük kauçuk düğme, tırtıklı kapak, dişi görünen dar boşluk
 turn('kaucuk',[[0,.1098],[.0045,.1095],[.0078,.1082],[.0092,.1062]],{n:28})
 turn('siyah',[[.0092,.1050],[.0104,.1052],[.0108,.1108],[.0118,.1118],[.0155,.1118],[.0170,.1105],[.0176,.1088],[.0176,.0975],[.0168,.0966],[.0168,.0940],[.0176,.0932],[.0176,.0880],[.0166,.0872],[.0166,.0846]],
  {n:120,bend:(r,z,a)=>[r-(r>.0172&&z>.0980?.0010*Math.pow(.5+.5*cos(a*12),3):0),z]})
 turn('tirtik',[[.0166,.0846],[.0172,.0838],[.0172,.0240],[.0167,.0232]])
 turn('siyah',[[.0167,.0232],[.0163,.0226],[.0163,.0210],[.0172,.0202],[.0172,.0102],[.0163,.0094],[.0163,.0078],[.0167,.0072]])
 turn('tirtik',[[.0167,.0072],[.0172,.0064],[.0172,-.0452],[.0167,-.0460]])
 turn('siyah',[[.0167,-.0460],[.0163,-.0466],[.0163,-.0484],[.0179,-.0496],[.0181,-.0510],[.0181,-.0800],[.0190,-.0812],[.0200,-.0836],[.0232,-.0886],[.0246,-.0900]])
 // Soğutma kanatları: gerçek derinlikte
 const fins=[[.0246,-.0900]]
 for(let i=0;i<5;i++){const z=-.0906-i*.0062;fins.push([.0266,z],[.0272,z-.0006],[.0272,z-.0027],[.0266,z-.0033],[.0226,z-.0036],[.0226,z-.0059])}
 fins.push([.0280,-.1222],[.0296,-.1246],[.0302,-.1262],[.0302,-.1440],[.0294,-.1452],[.0288,-.1453])
 turn('siyah',fins,{n:120,bend:(r,z,a)=>[r-(r>.0290&&z<-.1255&&z>-.1445?.0013*Math.pow(.5+.5*cos(a*12),2):0),z]})
 // Çelik başlık: önünde sekiz diş
 const tooth=a=>step(-.35,.05,cos(a*8))
 turn('celik',[[.0288,-.1453],[.0288,-.1462],[.0304,-.1466],[.0310,-.1478],[.0310,-.1570],[.0305,-.1590],[.0294,-.1596],[.0282,-.1590],[.0276,-.1572],[.0274,-.1500]],
  {n:160,worn:.5,bend:(r,z,a)=>[r,z<-.1530?mix(-.1530,z,.35+.65*tooth(a)):z]})
 turn('ayna',Array.from({length:18},(_,i)=>{const t=i/17;return [.0040+.0232*t,-.1220-.0285*t*t]}).reverse(),{worn:0})
 add('siyah',new T.CylinderGeometry(.0046,.0046,.002,20).rotateX(PI/2).translate(0,0,-.1222),.6)
 add('led',new T.BoxGeometry(.0034,.0034,.0008).translate(0,0,-.1238))
 add('cam',new T.CircleGeometry(.0274,48).rotateY(PI).translate(0,0,-.1518))
 // Başparmağın ucundaki anahtar: çerçeve, kubbeli kauçuk, üç çıkıntı, iki yanında vidalar
 const pad=(r,l,h,y,slot,shade)=>add(slot,new T.CapsuleGeometry(r,l,8,28).rotateX(PI/2).scale(1,h/r,1).translate(0,y,-.0655),shade)
 pad(.0082,.0098,.0026,.0177,'siyah',1.25);pad(.0070,.0092,.0024,.0184,'siyah',.35);pad(.0063,.0088,.0030,.0186,'kaucuk',1)
 for(const k of [-1,0,1])add('kaucuk',new T.CapsuleGeometry(.00055,.0060,4,8).rotateZ(PI/2).translate(0,.0215-.0003*abs(k),-.0655+k*.0034),1.3)
 for(const [x,z] of [[.0118,-.0555],[-.0118,-.0555],[.0118,-.0752],[-.0118,-.0752]]){
  const a=Math.atan2(x,.0137),g=new T.CylinderGeometry(.0016,.0016,.0012,14).translate(0,.0181,0).rotateZ(-a).translate(0,0,z);add('celik',g,.8)
  add('siyah',new T.CylinderGeometry(.0008,.0008,.0003,6).translate(0,.01872,0).rotateZ(-a).translate(0,0,z),.2)
 }
 // Kuyruktaki halka ve bileğe dönen örgü ip
 add('celik',new T.TorusGeometry(.0046,.0008,8,24).rotateY(PI/2).rotateX(.3).translate(0,-.0205,.0912))
 const cord=new T.CatmullRomCurve3([[0,-.0245,.0915],[-.002,-.044,.096],[.004,-.066,.107],[.018,-.080,.121],[.034,-.078,.134],[.041,-.060,.137],[.040,-.040,.132]].map(p=>new T.Vector3(...p)))
 const rope=add('kaucuk',new T.TubeGeometry(cord,150,.0016,10)),rp=rope.attributes.position,rn=rope.attributes.normal,ra=rope.attributes.ao
 for(let i=0;i<rp.count;i++){const r=i/11|0,j=i%11,h=.00028*sin(j/10*4*PI+r*.9)*sin(j/10*2*PI-r*.9);rp.setXYZ(i,rp.getX(i)+rn.getX(i)*h,rp.getY(i)+rn.getY(i)*h,rp.getZ(i)+rn.getZ(i)*h);ra.setX(i,1+h*1400)}
 add('deri',polygonise(hand,[-.045,-.053,-.056],[.092,.056,.152],.0017))
 add('kumas',sleeve())
 built={}
 for(const [slot,gs] of Object.entries(parts)){
  const g=gs.length>1?mergeGeometries(gs):gs[0],ao=g.attributes.ao,c=new Float32Array(ao.count*3)
  for(let i=0;i<ao.count;i++)c[i*3]=c[i*3+1]=c[i*3+2]=ao.getX(i)
  g.setAttribute('color',new T.BufferAttribute(c,3));built[slot]=g
 }
 return built
}
