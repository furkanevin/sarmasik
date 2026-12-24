import * as T from 'three'
import {ARM,bone,smin,wave,polygonise,JOINT,handTorch} from './hand-torch.js'
import {KIND} from './celik.js'

// Amcanın toplu tabancası: altı yuvalı, 1930'lardan kalma, Eibar işi bir Smith & Wesson benzeri. Aynı örgü hem
// çekmecede hem elde. Yerel eksen: namlu -z'ye bakar, namlunun ortası y=0, topun arkası z=0.
// Gövde, top, horoz ve tetik ayrı döner; topta kalan fişeklerin dipleri arkadan görünür.
const {sin,cos,abs,max,min,sqrt,hypot,sign,ceil,floor,PI}=Math
const mix=(a,b,t)=>a+(b-a)*t,sat=t=>min(1,max(0,t)),step=(a,b,t)=>{t=sat((t-a)/(b-a));return t*t*(3-2*t)}
export const MUZZLE=.162
// Gez ve arpacığın üstü [u,v]: nişan duruşu ikisini aynı çizgiye getirir (defense.js).
export const SIGHTS={gez:[-.006,.0129],arpacik:[.1424,.016]}
const AXIS=-.012,RING=.012,HAMMER=[-.014,-.015],TRIGGER=[.0135,-.036]

// ── Örgü ── Buradan kabzadaki ele kadar ölçüler milimetredir: x sağ, u ileri (-z), v yukarı (y).
// Yığın, parçaları tek ağda toplar. Köşe rengi renk değil bilgidir: [aşınma, kir, cins] (celik.js).
function heap(){
 const P=[],N=[],U=[],C=[],I=[];let kind=0
 const add=(x,y,z,a,b,c,wear=0,dirt=0,u=0,v=0)=>{P.push(x/1000,y/1000,z/1000);N.push(a,b,c);U.push(u,v);C.push(wear,dirt,kind);return P.length/3-1}
 // Yüzün dönüşü köşe normallerine uyar.
 const face=(a,b,c)=>{
  const p=i=>[P[i*3],P[i*3+1],P[i*3+2]],[x,y,z]=p(a),[d,e,f]=p(b),[g,h,k]=p(c),ux=d-x,uy=e-y,uz=f-z,vx=g-x,vy=h-y,vz=k-z
  const s=(uy*vz-uz*vy)*(N[a*3]+N[b*3]+N[c*3])+(uz*vx-ux*vz)*(N[a*3+1]+N[b*3+1]+N[c*3+1])+(ux*vy-uy*vx)*(N[a*3+2]+N[b*3+2]+N[c*3+2]);if(s)s>0?I.push(a,b,c):I.push(a,c,b)
 }
 // Izgara: at(i,j) → [x,y,z,aşınma,kir,u,v]. Yumuşak yerde normal ortaktır, keskin kırıkta ayrılır.
 function grid(n,m,at,{wrap=false,crease=.6,flip=false}={}){
  const R=m+1,p=[],q=new Float64Array(n*m*3),s=flip?-1:1,edge=cos(crease)
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)p.push(at(i,j))
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const a=p[i*R+j],b=p[i*R+j+1],c=p[i*R+R+j+1],d=p[i*R+R+j],ux=c[0]-a[0],uy=c[1]-a[1],uz=c[2]-a[2],vx=d[0]-b[0],vy=d[1]-b[1],vz=d[2]-b[2],o=(i*m+j)*3
   q[o]=s*(uy*vz-uz*vy);q[o+1]=s*(uz*vx-ux*vz);q[o+2]=s*(ux*vy-uy*vx)
  }
  const made=p.map(()=>null)
  const corner=(i,j,qi,qj)=>{
   const o=(qi*m+qj)*3,l=hypot(q[o],q[o+1],q[o+2]);let x=0,y=0,z=0
   for(let a=max(0,i-1);a<=i&&a<n;a++)for(let b=j-1;b<=j;b++){
    const c=wrap?(b+m)%m:b;if(c<0||c>=m)continue
    const k=(a*m+c)*3,e=hypot(q[k],q[k+1],q[k+2]);if(!e||(q[k]*q[o]+q[k+1]*q[o+1]+q[k+2]*q[o+2])<edge*e*l)continue
    x+=q[k];y+=q[k+1];z+=q[k+2]
   }
   const e=hypot(x,y,z)||1;x/=e;y/=e;z/=e
   const v=p[i*R+j],known=made[i*R+j]??=[];for(const h of known)if(h[1]*x+h[2]*y+h[3]*z>.9995)return h[0]
   const id=add(v[0],v[1],v[2],x,y,z,v[3],v[4],v[5]??j/m,v[6]??i/n);known.push([id,x,y,z]);return id
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const o=(i*m+j)*3;if(hypot(q[o],q[o+1],q[o+2])<1e-6)continue
   const a=corner(i,j,i,j),b=corner(i,j+1,i,j),c=corner(i+1,j+1,i,j),d=corner(i+1,j,i,j);if(flip)I.push(a,c,b,a,d,c);else I.push(a,b,c,a,c,d)
  }
 }
 // Torna: profil [yarıçap, u, aşınma, kir]. Dış kenarlar aşınır, iç köşelerde kir kalır. to: parçayı başka eksene taşır.
 function turn(profile,{n=40,y=0,to,wear=.8,dirt=0,shape,crease=.6}={}){
  const loop=[...profile,[0,profile.at(-1)[1]],[0,profile[0][1]]];let area=0;loop.forEach((p,i)=>{const q=loop[(i+1)%loop.length];area+=p[0]*q[1]-q[0]*p[1]})
  let flip=area>0
  if(to){const o=to(0,0,0),[a,b,c]=[[1,0,0],[0,1,0],[0,0,1]].map(e=>to(...e).map((v,k)=>v-o[k]));if(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])>0)flip=!flip}
  const pts=[],e=.45,s=area>0?1:-1
  profile.forEach((p,i)=>{
   const a=profile[i-1],b=profile[i+1],l=a?hypot(p[0]-a[0],p[1]-a[1]):0,r=b?hypot(b[0]-p[0],b[1]-p[1]):0,k=l&&r?s*((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]))/(l*r):0,t=p[2]??0,d=p[3]??dirt
   if(l>3*e)pts.push([mix(p[0],a[0],e/l),mix(p[1],a[1],e/l),t,d]);pts.push([p[0],p[1],p[2]??(k>.2?wear*min(1,k*1.3):0),p[3]??dirt+(k<-.4?.35:0)]);if(r>3*e)pts.push([mix(p[0],b[0],e/r),mix(p[1],b[1],e/r),t,d])
  })
  grid(pts.length-1,n,(i,j)=>{const a=j/n*2*PI,[r,u,t,d]=pts[i],q=shape?shape(r,j,u):r,o=to?to(q*cos(a),q*sin(a),u):[q*cos(a),y+q*sin(a),-u];return [...o,t,d]},{wrap:true,crease,flip})
 }
 // Kapak: aynı düzlemdeki halkalardan ilki dış çizgi, ötekiler delik.
 function lid(rings,nor,flat,wear=0,dirt=0){
  const c=rings.map(r=>r.map(p=>new T.Vector2(...flat(p)))),id=rings.flat().map(p=>add(...p,...nor,wear,dirt))
  for(const [a,b,d] of T.ShapeUtils.triangulateShape(c[0],c.slice(1)))face(id[a],id[b],id[d])
 }
 // Döküm: yan çizgisi verilen, x boyunca a'dan b'ye uzanan parça. Kenarı r yarıçapla yuvarlanır, normaller hesaptan gelir.
 // Çizgi, köşelerde buluşan eğri dizileridir; noktanın üçüncü sayısı o yerdeki pahın payıdır. data(u,v) → [aşınma çarpanı, kir]
 function cast(runs,{a,b,r=1,ra=r,rb=r,K=4,holes=[],wear=.7,da=0,db=0,data}={}){
  const A=[],B=[]
  for(const [hole,loop] of [runs,...holes].entries()){
   const c=[];for(const run of loop)for(const p of run){const l=c.at(-1);if(!l||hypot(l[0]-p[0],l[1]-p[1])>.05)c.push(p)}
   if(hypot(c[0][0]-c.at(-1)[0],c[0][1]-c.at(-1)[1])<.05)c.pop()
   const L=c.length;let area=0;c.forEach((p,i)=>{const q=c[(i+1)%L];area+=p[0]*q[1]-q[0]*p[1]})
   const s=(area>0?1:-1)*(hole?-1:1),n=c.map((p,i)=>{const q=c[(i+1)%L],l=hypot(q[0]-p[0],q[1]-p[1]);return [s*(q[1]-p[1])/l,-s*(q[0]-p[0])/l]}),col=[],inset=[]
   c.forEach((p,i)=>{
    const e=n[(i+L-1)%L],f=n[i],d=e[0]*f[0]+e[1]*f[1],k=1/max(.35,1+d),m=[(e[0]+f[0])*k,(e[1]+f[1])*k],l=hypot(...m);inset.push(m)
    if(d<.86)col.push([p,m,e],[p,m,f]);else col.push([p,m,[m[0]/l,m[1]/l]])
   });col.push(col[0])
   const rows=[];for(let k=0;k<=K;k++)rows.push([a,1,ra,PI/2*(1-k/K)]);for(let k=0;k<=K;k++)rows.push([b,-1,rb,PI/2*k/K])
   const id=rows.map(([x,s,r,t])=>col.map(([p,m,e])=>{
    const q=r*(p[2]??1),o=q*(1-cos(t)),u=p[0]-m[0]*o,v=p[1]-m[1]*o,[w=1,g=0]=data?.(u,v)??[]
    return add(x+s*q*(1-sin(t)),v,-u,-s*sin(t),e[1]*cos(t),-e[0]*cos(t),w*wear*sin(2*t)**(q>1.2?2:.7),g)
   }))
   for(let i=0;i<id.length-1;i++)for(let j=0;j<col.length-1;j++)if(col[j][0]!==col[j+1][0]){const p=id[i][j],q=id[i+1][j+1];face(p,id[i][j+1],q);face(p,q,id[i+1][j])}
   const ring=(x,r)=>c.map((p,i)=>{const o=r*(p[2]??1);return [x,p[1]-inset[i][1]*o,-(p[0]-inset[i][0]*o)]});A.push(ring(a,ra));B.push(ring(b,rb))
  }
  lid(A,[-1,0,0],p=>[p[2],p[1]],0,da);lid(B,[1,0,0],p=>[p[2],p[1]],0,db)
 }
 // Lama: yol boyunca giden yassı kesit. half(t) → [yarı en, yarı kalınlık]; look(t,c,s) → [aşınma, kir]; bump(t,x,s): yüze eklenen pay.
 function strap(path,half,{n=20,p=.6,look=()=>[],bump}={}){
  const l=path.length-1
  grid(l,n,(i,j)=>{
   const a=path[max(0,i-1)],b=path[min(l,i+1)],d=hypot(b[0]-a[0],b[1]-a[1]),tu=(b[0]-a[0])/d,tv=(b[1]-a[1])/d,w=j/n*2*PI,c=cos(w),s=sin(w),t=i/l,[hw,hh]=half(t)
   const x=hw*sign(c)*abs(c)**p,y=hh*sign(s)*abs(s)**p+(bump?.(t,x,s)??0);return [x,path[i][1]+tu*y,tv*y-path[i][0],...look(t,c,s)]
  },{wrap:true,crease:.9,flip:true})
 }
 return {grid,turn,lid,cast,strap,of(k){kind=KIND[k];return this},
  // grey: ağaçta aşınma payı düz gri tondur.
  build(grey){if(grey)for(let i=0;i<C.length;i+=3)C[i+1]=C[i+2]=C[i];const g=new T.BufferGeometry();for(const [k,a,n] of [['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));g.setIndex(I);return g}}
}
// Verilen noktalardan geçen yumuşak çizgi; d: örnek aralığı
const curve=(pts,d=1.7)=>{const c=new T.CatmullRomCurve3(pts.map(([u,v,k=1])=>new T.Vector3(u,v,k)),false,'centripetal');return c.getPoints(max(2,ceil(c.getLength()/d))).map(p=>[p.x,p.y,p.z])}
const across=(pts,t)=>{t=sat(t)*(pts.length-1);const i=min(pts.length-2,floor(t)),f=t-i;return [mix(pts[i][0],pts[i+1][0],f),mix(pts[i][1],pts[i+1][1],f)]}

// ── Çizgiler ── W: çerçevenin yarı kalınlığı
const W=7.6
// Sırt: gezin arkasından horozun iki yanından iner, tümsekten kabzaya geçer. CUT: horoz oluğunun dibi.
const SPINE=curve([[-3.6,12.3],[-6.8,10.9],[-9.3,7],[-11.2,2.2],[-13.6,-2.6],[-18.4,-6.6],[-24,-9.6],[-29.6,-13],[-35.4,-18],[-39.8,-25],[-42.8,-34.5],[-45.6,-48],[-50.2,-67],[-56.6,-88],[-61.8,-104],[-63.6,-109.6]],1.6)
const CUT=SPINE.findIndex(p=>p[0]<-23.4)
const BELLY=curve([[52.6,9.4,.6],[53.7,5,.55],[53.8,-3,.55],[53.3,-13,.7],[52.2,-20.6],[49.8,-27.2],[45.8,-32.4],[39.6,-35.8],[30,-37.3],[17,-38.4],[4,-39.9],[-3.4,-42.4],[-8.2,-46.8],[-11,-53],[-14.2,-61.6],[-18.9,-73],[-24.5,-86.2],[-29.8,-98.6],[-34.4,-109.6],[-36.4,-112.8],[-40,-113.9]])
const HEEL=curve([[-40,-113.9],[-50,-113.3],[-59.4,-112.5],[-62.6,-111.7],[-63.6,-109.6]],1.6)
const WINDOW=[[[43,7.4,.2],[43,-29.2,.22]],curve([[43,-29.2,.22],[42.5,-30.8,.22],[41,-31.4,.22]],.8),[[41,-31.4,.22],[.6,-31.4,.22]],curve([[.6,-31.4,.22],[-1,-30.9,.22],[-1.6,-29.4,.22]],.8),[[-1.6,-29.4,.22],[-1.6,7.4,.2],[43,7.4,.2]]]
const GUARD=curve([[41.6,-24],[44.6,-30.4],[45.7,-37.4],[44.4,-46],[40.2,-54],[33.6,-59.8],[24,-62.7],[13,-62.9],[3,-60.9],[-4.6,-57],[-10.4,-52],[-14.6,-48]])
// Kabza yanağının ön ve arka çizgisi: iki yanda kabza demiri açıkta kalır.
const FRONT=curve([[-5.4,-32],[-10.6,-43.6],[-14,-53.8],[-17.2,-62.4],[-21.8,-73.8],[-27.4,-87.2],[-32.6,-99.6],[-36.4,-109.4]],2)
const BACK=curve([[-36.2,-19.6],[-39.6,-30],[-42.2,-41],[-45.2,-54],[-49.4,-70.4],[-55.2,-89.4],[-60.8,-106.8]],2)
// Yanağın yüzeyi: k önden arkaya, t yukarıdan aşağıya. Üst ucu yarım dairedir, dibe doğru genişler.
function cheek(k,t){
 const a=across(FRONT,t),b=across(BACK,t),c=.5+(k-.5)*sqrt(1-(1-min(1,t/.17))**2),e=abs(2*k-1)
 return [W-.2+(1.3+(4.7+1.3*sin(t*PI*.95)+1.6*t**3)*(1-e**2.7)**.55*min(1,sqrt(t/.09)))*min(1,sqrt(max(0,1-t)/.05)),mix(a[1],b[1],c),-mix(a[0],b[0],c),c]
}

let built
export function revolverParts(){
 if(built)return built
 const g=heap().of('mavi'),near=(u,v,a,b,r)=>max(0,1-hypot(u-a,v-b)/r)
 // ── Çerçeve ── Siper, ön parça ve kabza demiri tek döküm; topun penceresi iki yana açıktır, horozun oluğu sırttan girer.
 g.cast([[[-3.2,8.8,.1],[52.6,8.8,.1]],BELLY,HEEL,SPINE.slice(CUT).reverse(),[[SPINE[CUT][0],SPINE[CUT][1],.2],[-4.2,-12,.1],[-3.2,-11,.1],[-3.2,8.8,.1]]],
  {a:-W,b:W,r:2.5,K:5,holes:[WINDOW],data:(u,v)=>[u>-2&&u<44&&v>-32?.6:u>48?1.3:1,.6*near(u,v,46,-33,6)+.5*near(u,v,-9,-50,8)+(u>-23&&u<-3&&v>-12.5?.8:0)]})
 // Horozun iki yanındaki yanaklar: aralarında karanlık bir oluk kalır.
 {const o=[SPINE.slice(0,CUT+4),[[SPINE[CUT+3][0],SPINE[CUT+3][1],.12],[-24,-22,.12],[-1.8,-22,.12],[-1.8,11.6,.12],[-3.6,12.3,.12]]]
  for(const s of [-1,1])g.cast(o,{a:s<0?-W:3.7,b:s<0?-3.7:W,ra:s<0?2.5:.35,rb:s<0?.35:2.5,da:s<0?0:.75,db:s<0?.75:0,K:5,wear:.85})}
 // Üst köprü: kenarları yuvarlak, ortasında geze inen oluk.
 {const arc=Array.from({length:6},(_,i)=>{const a=PI/2*i/5;return [W-2.5*(1-cos(a)),-2.5*(1-sin(a)),.75*sin(2*a)]})
  const section=u=>{
   const h=mix(12.9,11.7,(u+6)/60),d=1.75*step(46,20,u),q=[[0,7],[W-.4,7],[W,7.4],...arc.map(([x,v,w])=>[x,h+v,w]),[1.72,h,.25],[1.62,h-.1,.5],[1.6,h-d,0,.45],[0,h-d,0,.45]]
   return [...q,...q.slice(0,-1).reverse().map(([x,v,w,k])=>[-x,v,w,k])]
  }
  // [u, uçta içe çekilme, kenar aşınması]
  const rows=[[53.7,3.4],[53.7,1.1,.9],[53.3,.4,.9],[52.4,0],[46,0],[38,0],[30,0],[20,0],[8,0],[-5.2,0],[-6.1,.12,.8],[-6.4,.5,.7],[-6.4,3.4]],all=rows.map(r=>section(r[0]))
  g.grid(rows.length-1,all[0].length-1,(i,j)=>{const [u,e,t=0]=rows[i],[x,v,w=0,k=0]=all[i][j],f=1-e/3.4;return [x*mix(.45,1,f),9+(v-9)*f,-u,max(w,v>9?t:0),k]},{wrap:true,crease:.5})}
 // Siperin yuvarlağı: fişek diplerinin yarısı iki yanda açıkta kalır.
 g.turn([[0,-1.5],[9.3,-1.5],[10.3,-1.9],[10.7,-3],[10.6,-4.8],[9.8,-7],[8.4,-9.2],[6.6,-10.8]],{n:44,y:-12})
 // Tetik korkuluğu: ortası dar ve ince, iki kökü çerçeveye yayılır.
 g.strap(GUARD,t=>{const e=max(1-t/.2,0)**2,f=max((t-.76)/.24,0)**1.6;return [4.1+2.6*e+3*f,1.3+1.5*e+1.9*f]},{n:22,look:(t,c,s)=>[abs(c)>.55&&abs(c)<.97?.75*(1-.7*abs(2*t-1)):s<0?.3:.1,.5*max(0,1-t/.1,(t-.85)/.15)]})

 // ── Namlu ── Uca doğru incelir; ağzı taçlı, içi gerçekten boş ve beş yivli.
 g.turn([[5,43.6],[5,40.5],[7.2,40.4],[7.8,40.9],[7.8,53.4],[9.7,53.5],[9.8,54.7],[9.2,55.6],[8.95,60,0],[8.3,96,0],[7.8,128,.05],[7.45,154,.32],[7.3,159.6,.6],[6.85,161.1,.95],[6.1,161.9,.8],[5.2,161.75,.4],[4.75,161.1,.6]],{n:56})
 g.grid(5,60,(i,j)=>{const a=j/60*2*PI,u=[161.1,160.3,157,152,146,138][i],f=((j/12+u*.011)%1+1)%1,r=4.74-(i?.36*step(.40,.52,f)*step(1,.88,f):0);return [r*cos(a),r*sin(a),-u,i<2?.35:0,min(1,.35+i*.2)]},{wrap:true,flip:true,crease:.8})
 g.turn([[4.9,138,0,1],[0,138,0,1]],{n:24})
 // Arpacık: yarım ay, tabanı namluyla tek parça.
 g.cast([curve([[126,6.2],[127.6,7.9],[131.4,8.8],[140,8.7],[149.6,8.4],[152.6,7.5],[153.6,6]],1.6),[[153.6,6],[126,6.2]]],{a:-2.3,b:2.3,r:.9,wear:.6})
 g.cast([curve([[128.6,7.6],[130.2,10.4],[133.6,13.4],[138,15.3],[142.4,16],[146.4,15.2],[149.2,12.8],[150.7,9.8],[151,7.6]],1.1),[[151,7.6],[128.6,7.6]]],{a:-1.02,b:1.02,r:.32,K:3,wear:1})
 // Milin ucunu tutan yatak
 g.cast([curve([[103.4,-5.6],[103.3,-10],[103.4,-14.4],[104.4,-15.7],[107.6,-15.9],[111.4,-14.4],[116.4,-10.6],[121.6,-7.8],[125,-5.6]],1.3),[[125,-5.6],[103.4,-5.6]]],{a:-3.7,b:3.7,r:1.5})

 const on=([u,v])=>[u,v,W]
 // Yan kapağın ve top kolunun ek yeri: ince bir oluk, iki dudağı parlamış. Üçüncü sayı yüzeyin x'i.
 const seam=(s,pts)=>g.grid(pts.length-1,3,(i,j)=>{
  const a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1]),o=[-.36,-.15,.15,.36][j],[u,v,x]=pts[i];return [s*(x+.035),v+(b[0]-a[0])/l*o,-(u-(b[1]-a[1])/l*o),j%3?0:.5,j%3?1:.1]
 },{flip:s>0})
 seam(1,[[21.2,-38.2,W-2.4],[21.6,-37.4,W-.75],[21.9,-36.5,W-.2],...curve([[22.3,-35.4],[21.6,-31.6],[17.4,-28.6],[10,-27.2],[3.4,-25.4],[.2,-20.4],[-2.6,-14.4],[-9,-11.4],[-17,-12.2],[-25,-15.8],[-31,-21.4],[-34,-28]],1.4).map(on)])
 for(const s of [-1,1])seam(s,[...curve([[43.5,-6.4],[46.6,-6.9],[49.4,-9],[51,-12.4]],1).map(on),[51.9,-14.4,W-.05],[52.5,-15.8,W-.3],[53,-17,W-1.2]])

 // ── Çelik işler ── çıkarıcı mil, vidalar, pimler, mandal, dipteki halka
 g.of('celik').turn([[2.6,53.6],[4.4,53.6],[4.6,54.6],[4,55.4],[2.55,55.5],[2.55,93.6],[3,94.1],[3.15,95]],{n:22,y:-12,wear:.6})
 g.turn([[3.15,95,.5],[3.15,101.4,.6],[2.5,102.7,.7],[1.2,103.2,.4],[0,103.2]],{n:40,y:-12,shape:(r,j,u)=>u<102?r+.17*(j%2):r,crease:.3})
 const stud=(s,u,v,r,h,x=W)=>g.turn([[r,-.4],[r,h*.12],[r*.88,h*.6],[r*.5,h*.95],[0,h]],{n:20,wear:.5,to:(a,b,c)=>[s*(x+c),v+b,-u-a]})
 const slot=(s,u,v,x,r,a)=>g.grid(1,1,(i,j)=>{const p=(i?r:-r),q=j?.38:-.38;return [s*x,v+p*sin(a)+q*cos(a),-(u+p*cos(a)-q*sin(a)),0,1]},{flip:s>0})
 for(const [u,v,r,a] of [[-29.4,-19.8,2.7,.5],[17.4,-33.4,2.5,-.8],[-2.4,-37.6,2.5,1.2]]){stud(1,u,v,r,.8);slot(1,u,v,W+.84,r*.9,a)}
 for(const s of [-1,1])stud(s,49.4,8.5,.85,.2)
 g.of('mavi');stud(-1,-14,-15,1.9,.45);stud(-1,13.5,-34.6,1.7,.4);stud(-1,26,-34.2,1.4,.35);g.of('celik')
 g.cast([curve([[-3,-7],[-4.6,-5],[-8.6,-4.4],[-14,-5.4],[-19.4,-8],[-21.4,-10.4],[-20.2,-12.6],[-16,-13],[-9,-12.2],[-4,-10.4],[-3,-7]],1.2)],{a:-10.7,b:-7.2,ra:1.1,rb:.1,wear:.9})
 for(let i=0;i<6;i++)g.cast([[[-18+i*1.9,-11.2],[-16.8+i*1.9,-11.2],[-16.2+i*1.9,-6.8],[-17.4+i*1.9,-6.8],[-18+i*1.9,-11.2]]],{a:-11.05,b:-10.4,r:.42,K:2,wear:.8})
 g.turn([[0,1],[3.6,1],[3.6,.4],[3.2,-1.6],[2.3,-2.4],[2.2,-4.4],[1.2,-5],[0,-5]],{n:20,to:(a,b,c)=>[a,-113.4+c,49.6+b],wear:.5})
 g.grid(28,9,(i,j)=>{const a=i/28*2*PI,b=j/9*2*PI,r=6.1+1.15*cos(b),x=r*sin(a),z=1.15*sin(b);return [x*.9+z*.44,-122.6+r*cos(a),49.6-x*.44+z*.9,.35+.5*max(0,cos(a))]},{wrap:true})

 // ── Kabza ── iki ceviz yanak, pirinç bilezikli vida ve göbek pulu
 const wood=heap(),down=[...Array.from({length:10},(_,i)=>.17*(1-cos(PI/2*i/10))),...Array.from({length:23},(_,i)=>.17+.78*i/22),.967,.98,.992,1]
 for(const s of [-1,1])wood.grid(down.length-1,26,(i,j)=>{
  const t=down[i],rim=j===0||j===26,k=rim?j/26:.5-.5*cos(PI*(j-1)/24),[x,y,z,c]=cheek(k,t);return [s*(rim?W-.4:x),y,z,mix(.42,1,min(1,min(k,1-k)*9,t*16,(1-t)*22)),0,c,t]
 },{flip:s<0,crease:.7})
 for(const s of [-1,1]){
  const badge=(t,r,sink=0)=>{
   const o=cheek(.5,t),e=cheek(.56,t),f=cheek(.44,t),h=cheek(.5,t+.03),l=cheek(.5,t-.03),a=[0,1,2].map(i=>e[i]-f[i]),b=[0,1,2].map(i=>h[i]-l[i]),c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
   const unit=(v,w=1)=>{const l=hypot(...v)*w;return v.map(k=>k/l)},n=unit(c,sign(c[0])),p=unit(b),q=[n[1]*p[2]-n[2]*p[1],n[2]*p[0]-n[0]*p[2],n[0]*p[1]-n[1]*p[0]]
   return (x,y,z)=>[s*(o[0]+q[0]*x*r+p[0]*y*r+n[0]*(z+sink)),o[1]+q[1]*x*r+p[1]*y*r+n[1]*(z+sink),o[2]+q[2]*x*r+p[2]*y*r+n[2]*(z+sink)]
  }
  g.of('pirinc').turn([[1,-1],[1,.18],[.93,.34],[.80,.36],[.74,.16],[.66,.14],[.5,.3],[0,.42]],{n:28,to:badge(.145,4.3),dirt:.12,crease:.4})
  g.turn([[1,-1],[1,.1],[.94,.3],[.72,.3],[.68,-.1]],{n:26,to:badge(.52,4),dirt:.1})
  g.of('celik').turn([[.70,-.3],[.68,.1],[.58,.34],[.3,.46],[0,.5]],{n:22,to:badge(.52,4)})
  const b=badge(.52,1);g.grid(1,1,(i,j)=>[...b((i?2.4:-2.4)*.8+(j?.36:-.36)*.6,(i?2.4:-2.4)*.6-(j?.36:-.36)*.8,.55),0,1],{flip:s<0})
 }

 // ── Top ── Örgü oluğun kenarını izler: dilim başına on sekiz sütun, yuva ekseninden yuva eksenine.
 const d=heap().of('mavi'),R=18.4,L=40,half=PI/6*R,FL=[5.4,3.1,12.4,8.2],rows=[[L,R-1.1,1,.5],[L-.9,R,1,.85],[L-1.5,R,1,.3]]
 for(const e of [1,.8,.61,.44,.29,.16,.07,.02,0])rows.push([FL[2]+FL[3]*e,R,sqrt(1-(1-e)**2),.06])
 rows.push([10.4,R,0,0],[9.2,R,0,.35],[9.05,R,0,.2,1],[7.6,R,0,.1,1],[7.2,R,0,.6,1],[6.3,R,0,.6,1],[6,R,0,.1,1],[4.55,R,0,.2,1],[4.4,R,0,.35],[1.4,R,0,.1],[.5,R-.12,0,.7],[0,R-.75,0,.6])
 d.grid(rows.length-1,108,(i,j)=>{
  const [u,r,open,t,lock]=rows[i],c=j%18,k=c<9?c:18-c,w=FL[0]*open,rim=half-w,deep=FL[1]*open**1.2,q=k>5?[.82,.55,.28,0][k-6]:0
  const o=k<3?[0,1.45,1.72][k]:k===3?mix(1.72,rim,.5):k===4?rim-min(.5,.2*w):half-w*(k===5?1:q),a=(PI/2+floor(j/18)*PI/3)+(c<9?o:2*half-o)/R,inside=lock&&k<2
  const e=k<5?(inside?R-1.3:r):min(r,R-deep*(1-(k===5?1:q)**2));return [e*cos(a),e*sin(a),-u,inside?.1:lock&&k===2?.55:open&&k===5?max(t,.7):k>5?t*.4:t,inside?.6:k>5?.12+.35*(1-open):0]
 },{wrap:true,crease:.45})
 const hole=k=>{const a=PI/2+k*PI/3;return [12*cos(a),12*sin(a)]},ring=(x,y,r,z,n=24)=>Array.from({length:n},(_,i)=>{const a=i/n*2*PI;return [x+r*cos(a),y+r*sin(a),z]})
 for(const [z,s,r] of [[-L,-1,R-1.1],[0,1,R-.75]]){
  const outer=[];for(let j=0;j<108;j++){const c=j%18,k=c<9?c:18-c,w=s<0?FL[0]:0,q=k>5?[.82,.55,.28,0][k-6]:1;if(!w&&k>4)continue;const o=k<3?[0,1.45,1.72][k]:k===3?mix(1.72,half-w,.5):k===4?half-w-min(.5,.2*w):half-w*q,a=PI/2+floor(j/18)*PI/3+(c<9?o:2*half-o)/R,e=w&&k>4?min(r,R-FL[1]*(1-q*q)):r;outer.push([e*cos(a),e*sin(a),z])}
  d.lid([outer,...Array.from({length:6},(_,k)=>ring(...hole(k),4.9,z))],[0,0,s],p=>[p[0],p[1]],s<0?.05:.32,s<0?.4:.1)
 }
 for(let k=0;k<6;k++){const [x,y]=hole(k);d.grid(4,24,(i,j)=>{const a=j/24*2*PI,r=i%4?4.86:4.9;return [x+r*cos(a),y+r*sin(a),-[L,L-1,20,1,0][i],0,[.75,.9,1,.9,.75][i]]},{wrap:true,flip:true})}
 d.of('celik').turn([[2.6,L],[5,L],[5,L+1.3],[4.6,L+1.7],[2.6,L+1.7]],{n:24});d.turn([[6.7,0],[6.5,-.35],[4,-.4],[3.8,-1.2],[0,-1.2]],{n:24,dirt:.15})

 // ── Horoz ve tetik ── kendi millerinin çevresinde örülür
 const local=(pts,[u,v])=>pts.map(p=>[p[0]-u*1000,p[1]-v*1000,...p.slice(2)]),h=heap().of('celik')
 h.cast([local(curve([[-7.6,-17],[-7.5,-6],[-7.5,4.4]],3),HAMMER),local(curve([[-7.5,4.4,.6],[-8.6,6.6,.6],[-11.4,7.3],[-15,6.2],[-17.2,3],[-17.8,-3],[-18.6,-10],[-20.4,-16],[-17.6,-20.4],[-11,-20.6],[-7.6,-17]],1.3),HAMMER)],{a:-3.25,b:3.25,r:.7,wear:.8})
 h.turn([[0,3.4],[.9,3],[1.25,0],[1.25,-2]],{n:12,to:(a,b,c)=>[a,15.6+b,-(6.3+c)]})
 // Mahmuz: arkaya uzanır, üstü tırtıklıdır.
 h.strap(local(curve([[-11.6,3.6],[-15,5.2],[-19,6.6],[-23.4,8.2],[-27.4,9.4],[-30.6,9.5],[-32.8,8.4],[-33.6,7.6]],.55),HAMMER),t=>{const e=sqrt(max(.02,1-max(0,(t-.80)/.2)**2));return [(3.1+1.9*step(.2,.72,t))*e,(2.7-1.5*step(0,.5,t))*mix(.5,1,e)]},
  {n:36,p:.7,look:(t,c,s)=>[s<0?.25:.62,s<0?.2:0],bump:(t,x,s)=>s<-.35&&t>.36&&t<.9?-.24*abs(sin(t*PI*19+x*1.25))*abs(sin(t*PI*19-x*1.25)):0})
 const t=heap().of('celik')
 t.strap(local(curve([[12.4,-31.4],[14,-36.4],[16.2,-43],[17.5,-48.4],[19.6,-53.2],[22.8,-57.2],[24.6,-58.7]],1.1),TRIGGER),t=>{const e=sqrt(max(.03,1-max(0,(t-.9)/.1)**2));return [3.5*e,mix(3.1,1.55,t**.7)*mix(.6,1,e)]},{n:24,p:.75,look:(t,c,s)=>[s>0?.75:.35,.4*max(0,1-t/.3)]})

 // ── Fişek ── Boşalanın kapsülü çökük, kurşunu yoktur.
 const round=spent=>{
  const r=heap().of('pirinc'),k=spent?.3:0;r.turn([[2.35,-.95],[2.5,-1.3],[3.5,-1.33],[3.6,-1.2],[3.75,-1.2],[3.85,-1.34],[4.95,-1.36],[5.5,-1.1],[5.55,-.8],[5.5,-.12],[4.72,-.02],[4.72,2]],{n:28,wear:.5,dirt:k,crease:.4})
  r.of('bakir').turn(spent?[[2.35,-.9],[2.1,-1.16],[1.15,-1.2],[.8,-.8],[0,-.62,0,.9]]:[[2.35,-.9],[2.15,-1.16],[1.5,-1.24],[0,-1.26]],{n:20,wear:.4,dirt:k})
  if(!spent)r.of('kursun').turn([[4.6,28],[4.6,32],[4.2,34.4],[3.3,36.6],[1.9,38],[0,38.5]],{n:20,crease:.9})
  const q=r.build();q.computeBoundingBox();return q // atılınca örgü değişir; oda elemesi kutusunu ister (visibility.js)
 }
 return built={govde:{metal:g.build(),agac:wood.build(true)},top:d.build(),horoz:h.build(),tetik:t.build(),dolu:round(false),bos:round(true)}
}

// mats: {metal,agac}. Dönen: grup ve oynayan yerleri.
// Altı yuvanın üçü boştur: 90°, 150° ve 210°. Sıradaki dolu yuva sağ üstten gelir.
export function revolver(mats,{held=false}={}){
 const p=revolverParts(),group=new T.Group(),drum=new T.Group(),hammer=new T.Group(),trigger=new T.Group()
 const put=(parent,g,name,m=mats.metal)=>{const o=new T.Mesh(g,m);o.name=(held?'Elde / ':'')+name;o.castShadow=!held;o.receiveShadow=true;if(held)o.frustumCulled=false;parent.add(o);return o}
 put(group,p.govde.metal,'gövde');put(group,p.govde.agac,'kabza',mats.agac);put(drum,p.top,'top')
 drum.position.y=AXIS;hammer.position.set(0,HAMMER[1],-HAMMER[0]);trigger.position.set(0,TRIGGER[1],-TRIGGER[0]);group.add(drum,hammer,trigger)
 put(hammer,p.horoz,'horoz');put(trigger,p.tetik,'tetik')
 const rounds=[0,1,2].map(i=>{const a=PI/2-(i+1)*PI/3,o=put(drum,p.dolu,'fişek');o.position.set(RING*cos(a),RING*sin(a),0);return o})
 return {group,drum,hammer,trigger,
  // n: kalan fişek. turn: topun dönüşü (yuva). cock: horoz 0-1. pull: tetik 0-1.
  set(n,turn=3-n,cock=0,pull=0){rounds.forEach((o,i)=>{o.geometry=i<3-n?p.bos:p.dolu});drum.rotation.z=turn*PI/3;hammer.rotation.x=.82*cock;trigger.rotation.x=-.3*max(pull,cock*.55)}}
}

// ── Kabzadaki el ────────────────────────────────────────────────────────────────
// Sağ el olarak örülür, takan yer x'te aynalar. Boğumlar kabzanın çevresinde açı ve uzaklıkla durur.
const DOWN=[0,-.949,.316],FORE=[0,-.316,-.949],GRIP=[0,-.055,.0305],HX=.0150,HW=.0180
const on=(deg,off,s)=>{const a=deg*PI/180,x=(HX+off)*cos(a),f=(HW+off)*sin(a);return [x,GRIP[1]+DOWN[1]*s+FORE[1]*f,GRIP[2]+DOWN[2]*s+FORE[2]*f]}
const FINGERS=[
 [[.0355,-.0335,.0300],[.0285,-.0425,-.0135],[.0125,-.0495,-.0300],[-.0085,-.0500,-.0290],.0106],
 [on(-4,.0215,.0035),on(56,.0126,.0050),on(121,.0116,.0065),on(184,.0106,.0045),.0113],
 [on(-7,.0205,.0240),on(55,.0120,.0250),on(122,.0110,.0262),on(182,.0101,.0240),.0107],
 [on(-11,.0185,.0432),on(52,.0108,.0436),on(118,.0100,.0444),on(172,.0092,.0425),.0095]]
const THUMB=[[.0050,-.0530,.1080],[-.0150,-.0395,.0660],[-.0262,-.0345,.0310],[-.0235,-.0345,.0015]]
const WRIST=[.0175,-.0610,.1270],FOREARM=new T.Vector3(.27,-.37,.889).normalize()
const F=new T.Vector3(...ARM.dir).normalize(),turnTo=new T.Quaternion().setFromUnitVectors(FOREARM,F),turnBack=turnTo.clone().invert()
// Elin kendi ekseni (fener elinin ön koluyla aynı) → tabancanın ekseni
export const GRASP=new T.Matrix4().compose(new T.Vector3(...ARM.at).applyQuaternion(turnBack).negate().add(new T.Vector3(...WRIST)),turnBack,new T.Vector3(1,1,1))
const M=GRASP.elements
const fingers=FINGERS.map(([a,b,c,d,r])=>[[...a,...b,r*1.12,r*1.02],[...b,...c,r*1.02,r*.95],[...c,...d,r*.95,r*.82]])
const CARPAL=[[.0205,-.0490,.1150],[.0235,-.0565,.1175],[.0215,-.0650,.1190],[.0155,-.0720,.1190]]
const palm=[...FINGERS.map(([a],i)=>[...a,...CARPAL[i],.0134-.0006*i,.0148]),
 // Kabzanın arkasına ve sağ yanağına oturan ayalar
 [.0060,-.0560,.0700,.0100,-.0640,.1080,.0165,.0172],[.0190,-.0760,.0560,.0170,-.0750,.1100,.0140,.0150],[.0240,-.0500,.0500,.0200,-.0560,.1050,.0130,.0150]]
const thumb=[[...THUMB[0],...THUMB[1],.0180,.0150],[...THUMB[1],...THUMB[2],.0139,.0122],[...THUMB[2],...THUMB[3],.0122,.0094]]
// Başparmakla işaret parmağı arası: kabzanın sırtına dayanır.
const web=[[-.0130,-.0370,.0680,.0100,-.0290,.0640,.0118,.0100],[.0100,-.0290,.0640,.0330,-.0320,.0350,.0100,.0112],[-.0060,-.0460,.0740,.0220,-.0420,.0620,.0125,.0120]]
// Kırışığın eklemden çıkan değişmezleri bir kez hesaplanır; örgü yüz binlerce kez sorar (crease'in hızlısı).
export const fold=(a,j,b)=>{
 const l=(p,q)=>{const d=q.map((v,i)=>v-p[i]),n=hypot(...d);return d.map(v=>v/n)},u=l(a,j),v=l(j,b),t=l([0,0,0],u.map((c,i)=>c+v[i])),n=l([0,0,0],v.map((c,i)=>c-u[i]));return [...j,...t,...n]
}
export function creased(q,x,y,z){
 x-=q[0];y-=q[1];z-=q[2];const s=x*q[3]+y*q[4]+z*q[5];if(s<-.013||s>.015)return 0
 const k=step(-.0065,.006,x*q[6]+y*q[7]+z*q[8]);if(!k)return 0
 let d=0;for(const [at,w,h] of JOINT){const e=(s-at-.0012*sin(z*600+at*900))/w;d+=h*Math.exp(-e*e)}
 return d*k
}
// Kemiğin hesabı hazır hâli: başı, yönü, 1/boy², yarıçapı ve farkı. bone ile aynı sonucu bölmesiz verir.
export const lean=b=>{const x=b[3]-b[0],y=b[4]-b[1],z=b[5]-b[2];return new Float64Array([b[0],b[1],b[2],x,y,z,1/(x*x+y*y+z*z),b[6],b[7]-b[6]])}
export function limb(x,y,z,q){
 x-=q[0];y-=q[1];z-=q[2];let t=(x*q[3]+y*q[4]+z*q[5])*q[6];t=t<0?0:t>1?1:t
 x-=q[3]*t;y-=q[4]*t;z-=q[5]*t;return sqrt(x*x+y*y+z*z)-q[7]-q[8]*t
}
// Kemik öbeğini saran küre: [x,y,z,yarıçap]. Uzaktaki parmak hiç hesaplanmaz.
export const kure=list=>{const c=[0,1,2].map(i=>list.reduce((s,b)=>s+b[i]+b[i+3],0)/list.length/2);return [...c,max(...list.flatMap(b=>[hypot(b[0]-c[0],b[1]-c[1],b[2]-c[2])+b[6],hypot(b[3]-c[0],b[4]-c[1],b[5]-c[2])+b[7]]))]}
export const beyond=(q,x,y,z,d)=>{x-=q[0];y-=q[1];z-=q[2];d+=q[3];return d>0&&x*x+y*y+z*z>d*d}
const folds=[...FINGERS,THUMB].map(J=>[fold(J[0],J[1],J[2]),fold(J[1],J[2],J[3])]),balls=fingers.map(kure)
const out=(s,y)=>[ARM.at[0]+ARM.dir[0]*s,ARM.at[1]+ARM.dir[1]*s+y,ARM.at[2]+ARM.dir[2]*s]
const wrist=[-1,1].map(k=>[...out(-.012,k*.0098),...out(.062,k*.0075),.0208,.0262])
// Tabancanın elin değdiği kabası: kabza, çerçeve, korkuluk
const boxy=(x,y,z,[a,b,c],[u,v,w],r)=>{const p=abs(x-a)-u+r,q=abs(y-b)-v+r,s=abs(z-c)-w+r;const i=max(p,0),j=max(q,0),k=max(s,0);return sqrt(i*i+j*j+k*k)+min(max(p,q,s),0)-r}
function solid(x,y,z){
 const v=y-GRIP[1],w=z-GRIP[2],s=v*DOWN[1]+w*DOWN[2],f=v*FORE[1]+w*FORE[2],e=sqrt(x*x/(HX*HX)+f*f/(HW*HW)),k=e>1.4||e<.6?e:((abs(x)/HX)**2.6+(abs(f)/HW)**2.6)**(1/2.6) // yanağın dolgun köşesi
 const grip=max((k-1)*min(HX,HW),-s-.034,s-.062)
 return min(grip,boxy(x,y,z,[0,-.018,-.008],[.0078,.021,.044],.002),abs(x)<.0052?boxy(x,y,z,[0,-.0628,-.018],[.0042,.0014,.02],.001):9)
}
const L={fingers:fingers.map(f=>f.map(lean)),palm:palm.map(lean),thumb:thumb.map(lean),web:web.map(lean),wrist:wrist.map(lean)}
function hand(X,Y,Z){
 const x=M[0]*X+M[4]*Y+M[8]*Z+M[12],y=M[1]*X+M[5]*Y+M[9]*Z+M[13],z=M[2]*X+M[6]*Y+M[10]*Z+M[14]
 let f=9
 for(let i=0;i<4;i++){
  if(beyond(balls[i],x,y,z,f+.004))continue
  const q=L.fingers[i];let d=smin(smin(limb(x,y,z,q[0]),limb(x,y,z,q[1]),.006),limb(x,y,z,q[2]),.005)
  if(d<.005){
   const J=FINGERS[i];d+=creased(folds[i][0],x,y,z)+.8*creased(folds[i][1],x,y,z)
   const t=J[3],u=J[2],l=sqrt((t[0]-u[0])**2+(t[1]-u[1])**2+(t[2]-u[2])**2),s=((x-u[0])*(t[0]-u[0])+(y-u[1])*(t[1]-u[1])+(z-u[2])*(t[2]-u[2]))/l
   d+=.0007*Math.exp(-(((s-.011)/.0008)**2))-.0004*step(.0105,.0125,s)
  }
  f=smin(f,d,i===1?.0018:.0032)
 }
 let p=9;for(const b of L.palm)p=smin(p,limb(x,y,z,b),.013)
 let t=smin(smin(limb(x,y,z,L.thumb[0]),limb(x,y,z,L.thumb[1]),.010),limb(x,y,z,L.thumb[2]),.006)
 if(t<.006){t+=.75*creased(folds[4][0],x,y,z)+.5*creased(folds[4][1],x,y,z)+.0007*Math.exp(-(((z-.0125)/.0008)**2))}
 for(const b of L.web)p=smin(p,limb(x,y,z,b),.016)
 let d=smin(smin(f,p,.010),t,.011)
 const s=(X-ARM.at[0])*ARM.dir[0]+(Y-ARM.at[1])*ARM.dir[1]+(Z-ARM.at[2])*ARM.dir[2]
 d=smin(d,smin(limb(X,Y,Z,L.wrist[0]),limb(X,Y,Z,L.wrist[1]),.03),.018)
 if(d<.006){
  if(s<.012&&z>-.035)d+=.00020*wave(x,y,z)*step(-.035,.01,z)*(1-step(.004,.012,s))
  if(s>-.036&&s<.012){const n=.0022*sin(Y*190+X*90)
  d+=.0015*Math.exp(-(((s+.0115+n)/.0016)**2))+.0017*Math.exp(-(((s+.0045-n*.7)/.0014)**2))+.0010*Math.exp(-(((s+.0190-n*1.4)/.0018)**2))}
  d-=.0021*step(.0005,.0018,s)*(1-step(.0205,.0218,s))
  if(s>.0218)d+=.0009*sin((s-.0218)*980)*step(.0218,.025,s)
 }
 return max(d,.0003-solid(x,y,z),s-.046) // gerisi manşetin içinde
}
// Dikiş: parmakların sırtla iç yüzü ayıran iki yanında
function seam(X,Y,Z){
 const x=M[0]*X+M[4]*Y+M[8]*Z+M[12],y=M[1]*X+M[5]*Y+M[9]*Z+M[13],z=M[2]*X+M[6]*Y+M[10]*Z+M[14]
 let best=9,value=.01
 const see=(b,v)=>{const d=bone(x,y,z,b);if(d<best){best=d;value=v}}
 fingers.forEach((f,k)=>f.forEach((b,i)=>{
  const l=(b[3]-b[0])**2+(b[4]-b[1])**2+(b[5]-b[2])**2,t=sat(((x-b[0])*(b[3]-b[0])+(y-b[1])*(b[4]-b[1])+(z-b[2])*(b[5]-b[2]))/l)
  const o=(y-mix(b[1],b[4],t))*DOWN[1]+(z-mix(b[2],b[5],t))*DOWN[2];see(b,i?abs(o)-.0076:.01)}))
 for(const b of thumb){const l=(b[3]-b[0])**2+(b[4]-b[1])**2+(b[5]-b[2])**2,t=sat(((x-b[0])*(b[3]-b[0])+(y-b[1])*(b[4]-b[1])+(z-b[2])*(b[5]-b[2]))/l);see(b,abs(x-mix(b[0],b[3],t))-.0092)}
 for(const b of [...palm,...web])see(b,.01)
 return value
}
let glove
export function gunHand(){
 if(glove)return glove
 const deri=polygonise(hand,[-.026,-.073,-.085],[.084,.044,.151],.0018,seam,(X,Y,Z)=>solid(M[0]*X+M[4]*Y+M[8]*Z+M[12],M[1]*X+M[5]*Y+M[9]*Z+M[13],M[2]*X+M[6]*Y+M[10]*Z+M[14]))
 const ao=deri.attributes.ao,c=new Float32Array(ao.count*3);for(let i=0;i<ao.count;i++)c[i*3]=c[i*3+1]=c[i*3+2]=ao.getX(i)
 deri.setAttribute('color',new T.BufferAttribute(c,3))
 return glove={deri,kumas:handTorch().kumas}
}
