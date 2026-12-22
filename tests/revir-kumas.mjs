// Revirdeki çarşaf, battaniye ve yastığın kıvrımlarını bir kez hesaplayıp
// infirmary-cloth.js dosyasına yazar. Oyun açılışta benzetim yapmaz.
//   node tests/revir-kumas.mjs
import {writeFileSync} from 'node:fs'
const t0=Date.now()
import {BED,mattressTop} from '../infirmary-mattress.js'

let seed=1957
const rnd=()=>(seed=seed*16807%2147483647)/2147483647
const mid=(BED.z0+BED.z1)/2,half=(BED.z1-BED.z0)/2,core=(BED.top+BED.low)/2,thick=(BED.top-BED.low)/2
const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
// Yuvarlatılmış kutu. Üst yüz çöküntüye göre kayar.
function mattress(x,y,z){
 const r=.043,dent=BED.top-mattressTop(x,z)
 y+=dent*step(BED.low,BED.top-.02,y)
 const a=Math.abs(x)-BED.x+r,b=Math.abs(y-core)-thick+r,c=Math.abs(z-mid)-half+r
 return Math.hypot(Math.max(a,0),Math.max(b,0),Math.max(c,0))+Math.min(Math.max(a,b,c),0)-r
}
const box=(x,y,z,cx,cy,cz,w,h,d)=>{
 const a=Math.abs(x-cx)-w,b=Math.abs(y-cy)-h,c=Math.abs(z-cz)-d
 return Math.hypot(Math.max(a,0),Math.max(b,0),Math.max(c,0))+Math.min(Math.max(a,b,c),0)
}
// Şilteyi taşıyan köşebent, ayakucu demiri ve zemin.
const frame=(x,y,z)=>Math.min(mattress(x,y,z),box(x,y,z,0,.375,1.128,1.02,.03,.006),x+.988,.988-x,y)

function cloth({nu,nv,w,d,start,links=[1,2],stiff=[1,.35],damp=.988}){
 const n=nu*nv,p=new Float64Array(n*3),q=new Float64Array(n*3),rest=[],s=[w/(nu-1),d/(nv-1)]
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)start(i/(nu-1),j/(nv-1)).forEach((v,c)=>{p[(j*nu+i)*3+c]=q[(j*nu+i)*3+c]=v})
 const link=(i,j,a,b,k)=>{if(a<0||b<0||a>=nu||b>=nv)return;rest.push([j*nu+i,b*nu+a,Math.hypot((a-i)*s[0],(b-j)*s[1]),k])}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
  link(i,j,i+1,j,1);link(i,j,i,j+1,1);link(i,j,i+1,j+1,stiff[0]*.55);link(i,j,i-1,j+1,stiff[0]*.55)
  link(i,j,i+2,j,stiff[1]);link(i,j,i,j+2,stiff[1]);link(i,j,i+4,j,stiff[1]*.35);link(i,j,i,j+4,stiff[1]*.35)
 }
 return {nu,nv,n,p,q,rest,s,damp}
}
function solve(c,{field,skin,grip=.6,gravity=9.8,passes=14,extra,self=0,dt=1/90}){
 const {p,q,rest,n}=c
 const old=Float64Array.from(p)
 const m=c.ends??=Int32Array.from(rest.flatMap(r=>[r[0]*3,r[1]*3])),l0=c.lens??=Float64Array.from(rest.flatMap(r=>[r[2],r[3]]))
 for(let i=0;i<n;i++)for(let k=0;k<3;k++){
  const a=i*3+k,v=(p[a]-q[a])*c.damp;q[a]=p[a];p[a]+=v-(k===1?gravity*dt*dt:0)
 }
 extra?.(p,q)
 for(let pass=0;pass<passes;pass++){
  for(let e=0;e<m.length;e+=2){
   const a=m[e],b=m[e+1],x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],len=Math.sqrt(x*x+y*y+z*z)||1e-9
   const f=(len-l0[e])/len*.5*l0[e+1]
   p[a]+=x*f;p[a+1]+=y*f;p[a+2]+=z*f;p[b]-=x*f;p[b+1]-=y*f;p[b+2]-=z*f
  }
  if(self&&pass%5===2)apart(c,self)
  for(let i=0;i<n;i++){
   const a=i*3,h=field(p[a],p[a+1],p[a+2])-skin
   if(h>=0)continue
   const e=.002,x=p[a],y=p[a+1],z=p[a+2]
   let gx=field(x+e,y,z)-field(x-e,y,z),gy=field(x,y+e,z)-field(x,y-e,z),gz=field(x,y,z+e)-field(x,y,z-e)
   const g=Math.hypot(gx,gy,gz)||1;gx/=g;gy/=g;gz/=g
   p[a]-=gx*h;p[a+1]-=gy*h;p[a+2]-=gz*h
   // Duran kumaş durur: küçük kaymayı tümüyle, büyüğünü sürtünme kadar geri al.
   const dx=p[a]-old[a],dy=p[a+1]-old[a+1],dz=p[a+2]-old[a+2],on=dx*gx+dy*gy+dz*gz
   const tx=dx-on*gx,ty=dy-on*gy,tz=dz-on*gz,len=Math.hypot(tx,ty,tz),back=Math.min(1,grip*.0011/(len||1))
   p[a]-=tx*back;p[a+1]-=ty*back;p[a+2]-=tz*back
  }
 }
}
// Kumaşın katları birbirinin içinden geçmesin.
function apart({p,n,nu,s},gap){
 const cell=gap,map=new Map(),key=(x,y,z)=>x*73856093^y*19349663^z*83492791
 for(let i=0;i<n;i++){
  const h=key(Math.floor(p[i*3]/cell),Math.floor(p[i*3+1]/cell),Math.floor(p[i*3+2]/cell))
  if(!map.has(h))map.set(h,[]);map.get(h).push(i)
 }
 const near=gap/Math.min(...s)+1
 for(let i=0;i<n;i++){
  const x=Math.floor(p[i*3]/cell),y=Math.floor(p[i*3+1]/cell),z=Math.floor(p[i*3+2]/cell)
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++)for(const j of map.get(key(x+a,y+b,z+c))||[]){
   if(j<=i||Math.abs(i%nu-j%nu)<=near&&Math.abs(Math.floor(i/nu)-Math.floor(j/nu))<=near)continue
   const dx=p[j*3]-p[i*3],dy=p[j*3+1]-p[i*3+1],dz=p[j*3+2]-p[i*3+2],l=Math.hypot(dx,dy,dz)
   if(l>gap||l<1e-7)continue
   const f=(gap-l)/l*.4
   p[i*3]-=dx*f;p[i*3+1]-=dy*f;p[i*3+2]-=dz*f;p[j*3]+=dx*f;p[j*3+1]+=dy*f;p[j*3+2]+=dz*f
  }
 }
}

// 1 · Çarşaf: başucunda bir köşesi kurtulmuş. Kalkan gövde kumaşı odaya doğru sürüklemiş.
const sheet=cloth({nu:104,nv:70,w:1.84,d:1.24,stiff:[1,.06],start:(u,v)=>{
 // Kumaş başta biraz sıkışık serilir. Fazlası oturunca kırışır.
 const x=(u-.5)*1.84*.945-.022,z=(v-.5)*1.24*.95+.835,a=-.045
 return [x*Math.cos(a)-(z-.7)*Math.sin(a)+rnd()*.002,.53+.012*Math.sin(x*17+z*9)*Math.sin(z*21-x*6)+rnd()*.012,.7+x*Math.sin(a)+(z-.7)*Math.cos(a)]
}})
for(let t=0;t<620;t++){
 solve(sheet,{field:frame,skin:.0035,grip:.8,extra(p,q){
  if(t<160||t>420)return
  for(let i=0;i<sheet.n;i++){
   const x=p[i*3],z=p[i*3+2]-mid
   if(p[i*3+1]<.42)continue
   // Omuzdan ve kalçadan çekilen kumaş gövdenin arkasında toplanır.
   const a=Math.exp(-(((x-.12)/.34)**2)-((z+.02)/.2)**2),b=Math.exp(-(((x+.45)/.3)**2)-((z-.1)/.13)**2)
   p[i*3]-=a*.0009;p[i*3+2]+=a*.0021+b*.0013
   p[i*3]+=.0011*Math.exp(-(((x+.8)/.18)**2))-.0009*Math.exp(-(((x-.72)/.2)**2))
  }
 }})
}
// 2 · Battaniye: baş ucundan geriye atılmış, ön köşesi yere sarkmış.
const top=new Map(),grid=.016
for(let i=0;i<sheet.n;i++){
 const key=Math.round(sheet.p[i*3]/grid)+','+Math.round(sheet.p[i*3+2]/grid)
 if(sheet.p[i*3+1]>.4)top.set(key,Math.max(top.get(key)??0,sheet.p[i*3+1]))
}
const under=(x,z)=>top.get(Math.round(x/grid)+','+Math.round(z/grid))??0
const covered=(x,y,z)=>{
 const f=Math.min(mattress(x,y,z)-(z>1.06?.012:.004),x+.984,box(x,y,z,0,.36,1.128,1.02,.03,.02),y)
 return y>.44&&z<1.1?Math.min(f,(y-under(x,z))*.8):f
}
const wool=cloth({nu:84,nv:96,w:1.42,d:1.62,stiff:[1,.75],damp:.982,start:(u,v)=>[u*1.42*.96-.94+rnd()*.003,.60+.014*Math.sin(v*13+u*7)*Math.sin(u*11-v*3)+rnd()*.008,v*1.62*.97+.33]})
for(let t=0;t<900;t++){
 solve(wool,{field:covered,skin:.007,grip:.7,passes:16,self:t>90?.019:0,extra(p,q){
  // Kenarı tutan görünmez el: önce kaldırır, sonra ayakucuna doğru bırakır.
  if(t>330)return
  const s=step(110,330,t)
  if(t<110)return
  for(let j=0;j<wool.nv;j++)for(let i=wool.nu-3;i<wool.nu;i++){
   const v=j/(wool.nv-1),a=(j*wool.nu+i)*3,grab=Math.exp(-(((v-.1)/.2)**2))
   if(grab<.3)continue
   const x=.46-(.72+.1*v)*s,y=.55+.34*Math.sin(Math.PI*s)*grab+.05*s,z=.34+v*1.62+.13*s
   p[a]+=(x-p[a])*.17*grab;p[a+1]+=(y-p[a+1])*.17*grab;p[a+2]+=(z-p[a+2])*.17*grab
   q[a]=p[a];q[a+1]=p[a+1];q[a+2]=p[a+2]
  }
 }})
}
// 3 · Yastık: şişirilmiş kapalı kese. Baş izi benzetim boyunca basılı kalır.
const PU=46,PV=34,PW=.63,PD=.43,yaw=.11,at=[.685,.66]
const pillow=cloth({nu:PU,nv:PV*2,w:PW,d:PD*2,stiff:[.8,.16],damp:.96,start:(u,v)=>{
 const side=v<.5?1:-1,t=side>0?v*2:2-v*2
 return [0,0,0]
}})
{
 // İki yüzü ayrı ızgara olarak kur, kenarlarını tek noktaya bağla.
 const {p,q}=pillow
 pillow.rest.length=0
 const id=(i,j,s)=>s*PU*PV+j*PU+i,a=PW/(PU-1),b=PD/(PV-1)
 for(let s=0;s<2;s++)for(let j=0;j<PV;j++)for(let i=0;i<PU;i++){
  const u=(i/(PU-1)-.5)*PW,v=(j/(PV-1)-.5)*PD,n=id(i,j,s)*3
  const x=at[0]+v*Math.cos(yaw)+u*Math.sin(yaw),z=at[1]-v*Math.sin(yaw)+u*Math.cos(yaw)
  const edge=Math.min(i,j,PU-1-i,PV-1-j)?1:0
  const y=.60+(s?-.012:.012)*edge+rnd()*.002
  ;[x,y,z].forEach((c,k)=>{p[n+k]=q[n+k]=c})
  for(const [di,dj,k] of [[1,0,1],[0,1,1],[1,1,.4],[-1,1,.4],[2,0,.3],[0,2,.3],[4,0,.08],[0,4,.08]]){
   const c=i+di,d=j+dj
   if(c<0||c>=PU||d>=PV)continue
   pillow.rest.push([id(i,j,s),id(c,d,s),Math.hypot(di*a,dj*b),k])
  }
  if(s&&!edge)pillow.rest.push([id(i,j,0),id(i,j,1),0,1])
 }
}
const bedTop=(x,y,z)=>Math.min(mattress(x,y,z)-.004,(y-under(x,z))*.8,box(x,y,z,1.02,.7,mid,.03,.6,.5))
const headAt=[at[0]-.02,.80,at[1]+.03]
for(let t=0;t<520;t++){
 const {p}=pillow
 solve(pillow,{field:(x,y,z)=>{
  const h=Math.hypot((x-headAt[0])*1.1,y-headAt[1]+.03*step(200,320,t),(z-headAt[2])*.86)-.17
  return t>200?Math.min(bedTop(x,y,z),h*.9):bedTop(x,y,z)
 },skin:.003,grip:.6,passes:14,gravity:t<120?1:5,extra(p){
  // Kuş tüyü sabit hacim istemez: basınç, yüzeyler uzaklaştıkça düşer.
  for(let s=0;s<2;s++)for(let j=1;j<PV-1;j++)for(let i=1;i<PU-1;i++){
   const n=s*PU*PV+j*PU+i,o=(1-s)*PU*PV+j*PU+i,gap=Math.hypot(p[n*3]-p[o*3],p[n*3+1]-p[o*3+1],p[n*3+2]-p[o*3+2])
   const e=Math.min(i,PU-1-i)/9,f=Math.min(j,PV-1-j)/7,want=.15*Math.sqrt(Math.min(1,e))*Math.sqrt(Math.min(1,f))
   if(gap<want)p[n*3+1]+=(s?-1:1)*Math.min(.009,(want-gap)*.3)
  }
 }})
}
const lift=(p,n,on,gap)=>{for(let i=0;i<n;i++){
 const x=p[i*3],z=p[i*3+2],h=on.get(Math.round(x/grid)+','+Math.round(z/grid))
 if(h!==undefined&&p[i*3+1]>.42&&p[i*3+1]>h-gap)p[i*3+1]=h-gap
}}
// Üstte kalan kumaş alttakinin kırışığını delmesin.
const lower=new Map()
for(const c of [wool,pillow])for(let i=0;i<c.n;i++){
 const y=c.p[i*3+1];if(y<.42)continue
 for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
  const key=Math.round(c.p[i*3]/grid)+a+','+(Math.round(c.p[i*3+2]/grid)+b)
  lower.set(key,Math.min(lower.get(key)??9,y))
 }
}
lift(sheet.p,sheet.n,lower,.006)

const pack=({p,nu,nv})=>{
 const a=Int16Array.from(p,v=>Math.round(v*10000))
 return `{nu:${nu},nv:${nv},xyz:'${Buffer.from(a.buffer).toString('base64')}'}`
}
pillow.nu=PU;pillow.nv=PV*2
writeFileSync('infirmary-cloth.js',`// tests/revir-kumas.mjs üretir, elle düzenleme. Onda bir milimetre, Int16 xyz.
export const sheet=${pack(sheet)}
export const wool=${pack(wool)}
export const pillow=${pack(pillow)}
`)
for(const [n,c] of Object.entries({sheet,wool,pillow})){
 const b=[9,9,9,-9,-9,-9];for(let i=0;i<c.n*3;i++){b[i%3]=Math.min(b[i%3],c.p[i]);b[i%3+3]=Math.max(b[i%3+3],c.p[i])}
 console.log(Date.now()-t0,n,c.n,b.map(v=>v.toFixed(3)).join(' '))
}
