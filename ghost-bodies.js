import * as T from 'three'

// 1957 fotoğrafındaki altı kişinin gövdeleri. Her biri kapalı, eklemli bir
// hacim: baskıdaki görünüş üç yönden bu hacmin üstüne düşer, böylece
// yanından geçerken de derinliği kalır.
export const BONES=['hips','chest','neck','head','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR']
export const PARENT=[-1,0,1,2,1,4,5,1,7,8,0,10,11,0,13,14]
const bone=Object.fromEntries(BONES.map((n,i)=>[n,i]))
const {sin,cos,abs,PI,max,min,sign,exp,sqrt,hypot}=Math
const S=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const hump=(x,y)=>exp(-x*x-y*y)

// Aşmayan kübik ara değer: etek ucu ve yaka gibi sert dönüşler taşmaz.
function sample(rows,t,k){
 const n=rows.length-1,i=min(n-1,Math.floor(t)),f=t-i
 const d=j=>rows[j+1][k]-rows[j][k]
 const slope=j=>{
  if(j<=0)return d(0)
  if(j>=n)return d(n-1)
  const a=d(j-1),b=d(j)
  return a*b<=0?0:2*a*b/(a+b)
 }
 const a=rows[i][k],b=rows[i+1][k],u=slope(i),v=slope(i+1),f2=f*f,f3=f2*f
 return a*(2*f3-3*f2+1)+b*(3*f2-2*f3)+u*(f3-2*f2+f)+v*(f3-f2)
}
function curve(keys,x){
 if(x<=keys[0][0])return keys[0][1]
 const n=keys.length-1
 if(x>=keys[n][0])return keys[n][1]
 let i=0;while(keys[i+1][0]<x)i++
 return sample(keys,i+(x-keys[i][0])/(keys[i+1][0]-keys[i][0]),1)
}

function builder(detail){
 const pos=[],nor=[],ids=[],wts=[],trait=[],index=[]
 const u=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3()
 // fn(i,j) → konum. i çevre boyunca, j boy boyunca.
 function surface(nu,nv,fn,{skin,look,flip=false,closed=true}){
  nu=max(6,Math.round(nu*detail));nv=max(2,Math.round(nv*detail))
  const base=pos.length/3,P=[]
  const cols=closed?nu:nu+1
  for(let j=0;j<=nv;j++)for(let i=0;i<cols;i++)P.push(fn(i/nu,j/nv,new T.Vector3()))
  const at=(i,j)=>P[(closed?(i+nu)%nu:min(nu,max(0,i)))+cols*min(nv,max(0,j))]
  const mid=[]
  for(let j=0;j<=nv;j++){
   const c=new T.Vector3()
   for(let i=0;i<cols;i++)c.add(P[i+cols*j])
   mid.push(c.divideScalar(cols))
  }
  for(let j=0;j<=nv;j++)for(let i=0;i<cols;i++){
   const p=P[i+cols*j]
   u.subVectors(at(i+1,j),at(i-1,j));v.subVectors(at(i,j+1),at(i,j-1));n.crossVectors(u,v)
   if(n.lengthSq()<1e-16)n.subVectors(p,mid[j<nv/2?min(nv,j+2):max(0,j-2)])
   n.normalize();if(flip&&u.lengthSq()>1e-12)n.negate()
   pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z)
   const w=skin(p,j/nv,i/nu).filter(a=>a[1]>.001).slice(0,4),sum=w.reduce((s,a)=>s+a[1],0)
   for(let k=0;k<4;k++){ids.push(w[k]?bone[w[k][0]]:0);wts.push(w[k]?w[k][1]/sum:0)}
   trait.push(...look(p,j/nv,i/nu))
  }
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
   const a=base+i+cols*j,b=base+(closed?(i+1)%nu:i+1)+cols*j,c=a+cols,d=b+cols
   if(flip)index.push(a,c,b,b,c,d);else index.push(a,b,c,b,d,c)
  }
 }
 // rows: [boy, x, z, yarım en, ön, arka, köşelilik]
 function loft(rows,{seg=20,sub=4,place,wave,...rest}){
  const down=rows.at(-1)[0]<rows[0][0],n=rows.length-1
  surface(seg,n*sub,(s,t,p)=>{
   const g=k=>sample(rows,t*n,k),a=s*2*PI,q=2/g(6),si=sin(a),co=cos(a),h=g(0)
   const w=wave?wave(h,a):1
   p.set(g(1)+g(3)*w*sign(si)*abs(si)**q,h,g(2)+(co>0?g(4):g(5))*w*sign(co)*abs(co)**q)
   if(place)place(p)
   return p
  },{...rest,flip:down!==!!rest.flip})
 }
 // Kaynaklı üst beden gibi hazır bir ağı ekler. verts: {p,n,w:[[kemik,ağırlık]],t:[bolluk,yan,yüz]}
 function mesh(verts,tris){
  const base=pos.length/3
  for(const {p,n,w,t} of verts){
   pos.push(p[0],p[1],p[2]);nor.push(n[0],n[1],n[2])
   const a=w.filter(e=>e[1]>.004).sort((x,y)=>y[1]-x[1]).slice(0,4),sum=a.reduce((q,e)=>q+e[1],0)
   for(let k=0;k<4;k++){ids.push(a[k]?bone[a[k][0]]:0);wts.push(a[k]?a[k][1]/sum:0)}
   trait.push(...t)
  }
  for(const i of tris)index.push(base+i)
 }
 function geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('skinIndex',new T.Uint8BufferAttribute(ids,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(wts,4))
  g.setAttribute('trait',new T.Float32BufferAttribute(trait,3))
  g.setIndex(index)
  return g
 }
 return {surface,loft,mesh,geometry,detail}
}

// Kafa birimi: çene 0, tepe .225.
const wide=[[0,.024],[.012,.039],[.03,.0525],[.06,.0645],[.1,.0715],[.135,.0755],[.17,.0725],[.2,.056],[.217,.031],[.225,.0]]
const front=[[0,.064],[.012,.077],[.03,.081],[.055,.082],[.08,.081],[.115,.079],[.14,.084],[.17,.08],[.2,.058],[.217,.031],[.225,0]]
const back=[[0,-.012],[.012,.006],[.03,.046],[.06,.078],[.1,.098],[.14,.101],[.17,.09],[.2,.062],[.217,.033],[.225,0]]
function face(x,y,o){
 const e=.116,tip=.079,t=(e+.009-y)/(e+.009-tip),ax=abs(x)
 const ridge=t<0?.003*exp(-((t*4)**2)):t<1?.003+.0205*t**1.25:.0235*exp(-(((t-1)*3.6)**2))
 const s=.0062+.0055*min(1,max(0,t))
 let z=ridge*o.nose*exp(-((x/s)**2))
 z+=.0075*hump((ax-.0125)/.0062,(y-.0785)/.0062)
 z-=.0105*hump((ax-.031)/.0165,(y-.115)/.0115)
 z+=.0045*hump((ax-.031)/.0105,(y-.1155)/.0068)
 z+=.0052*hump((ax-.027)/.024,(y-.134)/.0072)*o.brow
 z+=.004*hump((ax-.043)/.018,(y-.089)/.017)
 z-=.003*hump((ax-.045)/.013,(y-.05)/.02)*o.gaunt
 z+=.0062*hump(x/.0195,(y-.0568)/.0046)+.0068*hump(x/.0165,(y-.0462)/.0052)
 z-=.0036*hump(x/.022,(y-.0514)/.0021)
 z-=.0035*hump(x/.018,(y-.034)/.0062)
 z+=.006*hump(x/.0185,(y-.017)/.012)
 z+=.0062*o.lip*hump(x/.0235,(y-.0655)/.0052)
 return z
}
// Yüzün açıklığı bir oval. Dışına taşan mesafe saçın ya da örtünün başladığı yer.
const oval=(a,y,w=1.04,top=.093,low=.2)=>hypot(a/w,(y-.09)/(y>.09?top:low))-1
const hair={
 short:(a,y)=>max(.0095*S(1.18,1.5,a)*S(.094,.13,y+.05*S(1.9,2.7,a)),.0125*S(.165,.2,y+.012*S(.5,1.2,a))),
 bob:(a,y)=>(.026+.0032*sin(y*190+a*3)+.0018*sin(a*17+y*60))*S(-.04,.2,oval(a,y))*(1-.35*S(.19,.225,y)),
 curls:(a,y)=>(.022+.0042*sin(y*230+a*5)+.0026*sin(a*23))*S(-.04,.18,oval(a,y))*(1-.35*S(.19,.225,y)),
 scarf:(a,y)=>(.0145+.002*sin(a*9+y*44)*S(1.2,1.7,a))*S(-.04,.09,oval(a,y,.98,.09,.115))
}
function head(b,o){
 const k=o.head/.225,skin=()=>[['head',1]],X=.0,place=p=>p.multiplyScalar(k).add(new T.Vector3(X,o.chin,o.headZ))
 const opt=loose=>({skin,look:()=>[loose,1,1]})
 const shape=hair[o.hair],full=o.full||1
 b.surface(76,58,(s,t,p)=>{
  const q=s*2*PI-PI,a=q-.46*sin(q),aa=abs(a),y=.225*(.5-.5*cos(PI*(t*.86+.07*(1-cos(PI*t)))))
  const c=cos(a),si=sin(a),w=curve(wide,y)*full,e=c>0?curve(front,y):curve(back,y)
  p.set(w*sign(si)*abs(si)**.92,y,e*sign(c)*abs(c)**.92)
  if(c>0)p.z+=face(p.x/full,y,o)*S(.05,.5,c)
  const h=shape(aa,y),r=hypot(p.x,p.z)||1
  p.x+=p.x/r*h;p.z+=p.z/r*h;p.y+=h*S(.15,.225,y)*.8
  return place(p)
 },opt(.12))
 if(o.hair==='short')for(const s of [-1,1])b.surface(12,10,(u,v,p)=>{
  const a=u*2*PI,f=PI*v
  const e=sqrt(sin(f))
  p.set(.0062*e*cos(a)-s*.0055*e*sin(a),-.0285*cos(f)*(1-.14*sin(a)),.0165*e*sin(a))
  p.x+=s*(.0755*full+.0035);p.y+=.104;p.z-=.014
  return place(p)
 },{...opt(.1),flip:true})
 if(o.hair==='bob'||o.hair==='curls'){
  // Ense ve kulak hizasında başın altına sarkan saç.
  const low=o.hair==='bob'?-.028:-.012
  b.surface(44,14,(u,v,p)=>{
   const a=.86+u*(2*PI-1.72),y=.13-(.13-low)*v,q=1-.5*S(.72,1,v)
   const lump=1+.045*sin(v*13+a*3)+.03*sin(a*13)
   p.set(sin(a)*(max(.054,curve(wide,y))+.026*S(0,.4,v))*q*lump*full,y,cos(a)*(cos(a)>0?.062:.118)*q*lump-.004)
   return place(p)
  },{...opt(.4),closed:false,flip:true})
 }
 if(o.fez){
  b.loft([[.153,0,-.004,.0865,.0925,.108,2],[.156,0,-.004,.089,.095,.11,2],[.2,0,-.004,.0855,.0905,.1,2],[.252,0,-.006,.079,.083,.089,2],[.262,0,-.006,.0775,.0815,.087,2],[.266,0,-.006,.074,.078,.083,2],[.267,0,-.006,.03,.03,.03,2],[.267,0,-.006,.0,.0,.0,2]],{seg:40,sub:3,place,...opt(.1)})
  b.loft([[.272,.008,-.02,.0,.0,.0,2],[.268,.02,-.05,.004,.004,.004,2],[.258,.034,-.092,.0035,.0035,.0035,2],[.2,.037,-.106,.0055,.0055,.0055,2],[.168,.037,-.108,.008,.008,.008,2],[.163,.037,-.108,0,0,0,2]],{seg:8,sub:4,place,...opt(.7)})
 }
 if(o.bow){
  for(const s of [-1,1])b.surface(16,12,(u,v,p)=>{
   const a=u*2*PI,x=v*.052,r=(.007+.024*S(0,.75,v))*sqrt(max(0,1-S(.8,1,v)*.98))
   p.set(s*x,r*cos(a)*(1+.1*sin(a*3)),r*.62*sin(a))
   p.applyAxisAngle(new T.Vector3(0,0,1),.16)
   return place(p.add(new T.Vector3(-.034,.247,.022)))
  },{...opt(.3),flip:s<0})
  b.surface(12,8,(u,v,p)=>{const a=u*2*PI,f=PI*v;p.set(.0095*sin(f)*sin(a)-.034,-.011*cos(f)+.247,.013*sin(f)*cos(a)+.026);return place(p)},opt(.2))
 }
 if(o.hair==='scarf'){
  // Çene altından omuzlara inen örtü, düğüm ve iki uç.
  const drape=(loose)=>({skin:p=>{const h=S(-.06,.04,(p.y-o.chin)/k);return [['head',h],['chest',1-h]]},look:()=>[loose,1,1]})
  b.loft([[-.118,0,-.022,.17,.108,.126,2],[-.104,0,-.02,.158,.112,.13,2],[-.07,0,-.016,.122,.104,.12,2],[-.035,0,-.01,.09,.092,.106,2],[.0,0,-.006,.071,.083,.098,2],[.03,0,-.01,.066,.052,.082,2],[.06,0,-.014,.055,.02,.062,2]],
   {seg:36,sub:4,place,wave:(y,a)=>1+.035*sin(a*7+1)*S(.02,-.06,y),...drape(.35)})
  b.surface(14,10,(u,v,p)=>{const a=u*2*PI,f=PI*v;p.set(.021*sin(f)*sin(a),-.017*cos(f)-.034,.018*sin(f)*cos(a)+.094);return place(p)},drape(.2))
  for(const s of [-1,1])b.loft([[-.03,s*.004,.094,.012,.009,.009,2],[-.07,s*.019,.109,.02,.009,.007,2.4],[-.12,s*.024,.126,.029,.008,.006,2.6],[-.17,s*.028,.143,.031,.006,.005,2.6],[-.2,s*.024,.151,.016,.005,.004,2.6],[-.212,s*.02,.153,.002,.002,.002,2]],{seg:16,sub:4,place,...drape(.45)})
 }
}

// Kol omuzdan aşağı kurulur, sonra gövdeden açılır.
const OPEN=.3
function arm(b,o,s){
 const [sx,sy]=o.shoulder,n=s>0?'L':'R',U=o.upper,F=o.fore,L=U+F,k=o.hand*.95
 const axis=new T.Vector3(0,0,1),base=new T.Vector3(s*sx,sy,-.008)
 const place=p=>p.applyAxisAngle(axis,s*OPEN).add(base)
 const along=p=>{const q=p.clone().sub(base).applyAxisAngle(axis,-s*OPEN);return -q.y}
 const skin=p=>{
  const y=along(p),up=S(-.045,.05,y),el=S(U-.045,U+.045,y),wr=S(L-.025,L+.025,y)
  return [['chest',1-up],['arm'+n,up*(1-el)],['fore'+n,el*(1-wr)],['hand'+n,wr]]
 }
 // El: baş parmak önde, avuç gövdeye dönük.
 const skinHand=()=>[['hand'+n,1]],H={seg:14,sub:3,skin:p=>skin(p),look:()=>[.05,0,0]}
 const lay=p=>place(p.multiplyScalar(k).add(new T.Vector3(0,-L,.004)))
 b.loft([[.03,0,0,.021,.026,.026,2],[0,0,0,.02,.0275,.0275,2],[-.03,s*.001,0,.0185,.037,.034,2.3],[-.065,s*.001,0,.0165,.0415,.039,2.5],[-.09,s*0,0,.0135,.041,.038,2.6],[-.1,-s*.002,0,.006,.034,.032,2.4],[-.102,-s*.002,0,0,0,0,2]].map(r=>[r[0],r[1],r[2],r[3],r[4],r[5],r[6]]),{...H,place:lay})
 for(let i=0;i<4;i++){
  const z=.0305-.0202*i,len=[.073,.082,.076,.06][i],r=[.0092,.0095,.009,.008][i],curl=.32+.07*i,rows=[]
  for(let j=0;j<=6;j++){
   const t=j/6,a=curl*t*1.5
   rows.push([-.088-len*(sin(a+.001)/(curl*1.5)),-s*len*(1-cos(a))/(curl*1.5)-s*.001,z+(.004-.0035*i)*t,r*(1-.22*t)*(1+.09*cos(t*12.5)),r*(1-.2*t),r*(1-.2*t),2])
  }
  const e=rows.at(-1);rows.push([e[0]-.005,e[1]-s*.002,e[2],r*.45,r*.45,r*.45,2],[e[0]-.0062,e[1]-s*.002,e[2],0,0,0,2])
  b.loft(rows,{seg:9,sub:1,place:lay,skin:skinHand,look:()=>[.06,0,0]})
 }
 b.loft([[-.012,-s*.002,.018,.01,.012,.012,2],[-.035,-s*.007,.036,.0125,.0135,.0135,2],[-.06,-s*.012,.049,.0105,.011,.011,2],[-.082,-s*.015,.055,.009,.0095,.0095,2],[-.095,-s*.016,.057,.006,.006,.006,2],[-.0985,-s*.016,.057,0,0,0,2]],{seg:10,sub:2,place:lay,skin:skinHand,look:()=>[.06,0,0]})
}

function leg(b,o,s){
 const n=s>0?'L':'R',x=s*o.hip,K=o.knee,A=.075
 const skin=p=>{const l=S(o.crotch+.02,o.crotch-.16,p.y),kn=S(K+.05,K-.05,p.y),f=S(A+.03,A-.02,p.y)
  return [['hips',1-l],['leg'+n,l*(1-kn)],['shin'+n,kn*(1-f)],['foot'+n,f]]}
 const look=p=>[.16+.25*S(.6,.1,p.y),.6,0],opt={seg:20,sub:4,skin,look}
 const R=(rows,q)=>b.loft(rows.map(r=>[r[0],x+s*(r[1]||0),r[2],r[3],r[4],r[5],2]),{...opt,...q})
 if(o.trousers){
  const [a,k,h]=o.trousers
  R([[.045,0,-.012,h*.97,h*1.2,h*1.02],[.05,0,-.012,h,h*1.24,h*1.06],[.16,0,-.01,h,h*1.12,h*1.08],[K,0,0,k,k*1.08,k*1.04],[K+.18,0,0,(a+k)/2,(a+k)/2*1.12,(a+k)/2*1.1],[o.crotch-.05,-.002,0,a,a*1.12,a*1.18],[o.crotch+.02,-.008,0,a*.92,a*.92,a*1.02],[o.crotch+.13,-.025,0,a*.8,a*.8,a*.9]])
 }else{
  const [t,k,c,m]=o.calf
  R([[.05,0,-.018,m*1.05,m*1.3,m*1.25],[.09,0,-.018,m,m*1.12,m*1.2],[.16,0,-.018,m*1.2,m*1.2,m*1.5],[K*.68,0,-.016,c,c*.95,c*1.24],[K-.06,0,-.004,k*.95,k,k*1.05],[K,0,.002,k,k*1.1,k],[K+.07,0,0,k*1.08,k*1.1,k*1.1],[o.crotch,0,0,t,t*1.1,t*1.15]])
  if(o.sock)R([[o.sock-.035,0,-.018,c*1.04,c*1.0,c*1.27],[o.sock,0,-.016,c*1.07,c*1.03,c*1.3],[o.sock+.004,0,-.015,c*.98,c*.95,c*1.18]])
  if(o.shorts){const [a,h]=o.shorts;R([[h+.002,0,0,a*.8,a*.85,a*.85],[h,0,0,a*1.02,a*1.1,a*1.1],[h+.012,0,0,a*1.03,a*1.12,a*1.12],[o.crotch,-.004,0,a,a*1.15,a*1.2],[o.crotch+.13,-.02,0,a*.96,a*1.1,a*1.15]])}
 }
 // Ayakkabı: topuktan burna doğru kesitler.
 const q=o.foot/.27,w=o.heel?.86:1,lift=o.heel||0
 const shoe=[[-.085,0,.03,0,0,0,2],[-.08,0,.03,.02,.022,.022,2],[-.06,0,.034,.031,.028,.034,2.3],[-.02,0,.038,.034,.032,.038,2.4],[.03,s*.002,.037,.037,.036,.037,2.5],[.08,s*.004,.027,.046,.027,.027,2.6],[.13,s*.003,.021,.044,.022,.021,2.6],[.168,0,.018,.03,.017,.018,2.4],[.182,0,.017,.0,.0,.0,2]]
 b.loft(shoe.map(r=>[r[0]*q,x+r[1],r[2]*q+lift*S(.09,-.05,r[0])*.9,r[3]*q*w,r[4]*q,r[5]*q,r[6]]),{seg:18,sub:3,flip:true,skin:()=>[['foot'+n,1]],look:()=>[.2,.8,0],
  place:p=>p.set(p.x,p.z,p.y-.012)})
 if(o.heel)b.loft([[0,x,-.062,.011,.011,.011,2],[lift*.6,x,-.064,.012,.012,.012,2],[lift+.02,x,-.062,.021,.021,.021,2]],{seg:10,sub:2,skin:()=>[['foot'+n,1]],look:()=>[.2,.8,0]})
}

// Üst beden: gövde, boyun ve iki kol tek kapalı yüzeydir. Kesitlerden bir uzaklık alanı
// kurulur, omuzda yumuşak birleştirilir ve ızgaradan tek ağ çıkarılır. Omuz eğimi boyundan
// kola kesintisiz akar; kol kalkınca da inince de arada derz açılmaz.
// Satırlar: [boy, x, z, yarım en, ön, arka, köşelilik]. Tablo 2 mm'de bir hazır değer verir.
export function table(rows,step=.002){
 const y0=rows[0][0],y1=rows.at(-1)[0],n=Math.ceil((y1-y0)/step)+1,a=new Float32Array(n*7)
 let i=0
 for(let j=0;j<n;j++){
  const y=min(y1,y0+j*step);while(i<rows.length-2&&rows[i+1][0]<y)i++
  const t=i+(y-rows[i][0])/(rows[i+1][0]-rows[i][0])
  for(let k=0;k<6;k++)a[j*7+k]=sample(rows,min(rows.length-1.0001,max(0,t)),k+1)
 }
 // Omuz gibi yatık yerlerde yatay uzaklık gerçeğinden büyüktür; kesitin eğimiyle düzeltilir.
 let slope=new Float32Array(n)
 for(let j=0;j<n;j++){
  const u=max(0,j-5)*7,v=min(n-1,j+5)*7,l=(v-u)/7*step;let m=0
  for(let k=2;k<5;k++)m+=((a[v+k]-a[u+k])/l)**2
  slope[j]=1/sqrt(1+m*.6)
 }
 // Düzeltme sıçramasın: yoksa omuzda ince bir kırışık çizgisi kalıyor.
 for(let pass=0;pass<3;pass++){const next=new Float32Array(n);for(let j=0;j<n;j++){let q=0;for(let e=-9;e<=9;e++)q+=slope[min(n-1,max(0,j+e))];next[j]=q/19}slope=next}
 for(let j=0;j<n;j++)a[j*7+6]=slope[j]
 return {y0,y1,n,a,step}
}
export function away({y0,y1,n,a,step},x,y,z){
 const f=min(n-1.001,max(0,(y-y0)/step)),i=f|0,t=f-i,e=i*7,g=k=>a[e+k]+(a[e+7+k]-a[e+k])*t
 const u=x-g(0),v=z-g(1),w=max(.0005,g(2)),d=max(.0005,v>0?g(3):g(4)),q=g(5)
 const r=sqrt(u*u+v*v),k=q<2.02?sqrt(u*u/(w*w)+v*v/(d*d)):((abs(u)/w)**q+(abs(v)/d)**q)**(1/q)
 const side=(k<1e-5?-min(w,d):r>1e-6?r*(1-1/k):-min(w,d))*g(6),end=max(y-y1,y0-y)
 return end>0?(side>0?sqrt(side*side+end*end):end):max(side,end)
}
export const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25}
// Uzaklık alanından kapalı ağ: d(x,y,z) eksi olan yer içeridir. vertex(P,n) her köşe için bir kez,
// sırayla çağrılır; dönen dizi üçgenlerin köşe numaralarıdır. N, B'nin katıdır.
export function net({lo,N,h,field,vertex,skin=.02}){
 const B=4,nx=N[0]+1,ny=N[1]+1,nz=N[2]+1
 const F=new Float32Array(nx*ny*nz).fill(NaN),V=new Int32Array(N[0]*N[1]*N[2]).fill(-1),blocks=[]
 for(let c=0;c<N[2];c+=B)for(let j=0;j<N[1];j+=B)for(let i=0;i<N[0];i+=B){
  const d=field(lo[0]+(i+B/2)*h,lo[1]+(j+B/2)*h,lo[2]+(c+B/2)*h)
  if(abs(d)>h*B*1.25+skin)continue
  blocks.push([i,j,c])
  for(let e=c;e<=c+B;e++)for(let f=j;f<=j+B;f++)for(let g=i;g<=i+B;g++){const id=(e*ny+f)*nx+g;if(F[id]!==F[id])F[id]=field(lo[0]+g*h,lo[1]+f*h,lo[2]+e*h)}
 }
 const tris=[],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],val=new Float32Array(8),e=h*.42
 const grad=(x,y,z)=>{const a=field(x+e,y-e,z-e),c=field(x-e,y-e,z+e),d=field(x-e,y+e,z-e),g=field(x+e,y+e,z+e);return [a-c-d+g,-a-c+d+g,-a+c-d+g].map(v=>v/(4*e))}
 let count=0
 for(const [bi,bj,bc] of blocks)for(let c=bc;c<bc+B;c++)for(let j=bj;j<bj+B;j++)for(let i=bi;i<bi+B;i++){
  let mask=0
  for(let m=0;m<8;m++){val[m]=F[((c+(m>>2))*ny+j+(m>>1&1))*nx+i+(m&1)];if(val[m]<0)mask|=1<<m}
  if(!mask||mask===255)continue
  let x=0,y=0,z=0,n=0
  for(const [p,r] of E){
   if((mask>>p&1)===(mask>>r&1))continue
   const t=val[p]/(val[p]-val[r]);n++
   x+=(p&1)+((r&1)-(p&1))*t;y+=(p>>1&1)+((r>>1&1)-(p>>1&1))*t;z+=(p>>2)+((r>>2)-(p>>2))*t
  }
  const P=[lo[0]+(i+x/n)*h,lo[1]+(j+y/n)*h,lo[2]+(c+z/n)*h]
  // Köşeyi gerçek yüzeye çek; normal alanın eğiminden gelir, parçalar arasında kırılmaz.
  const d=field(...P);let G=grad(...P),l=hypot(...G)||1;const step=max(-h*.6,min(h*.6,d/l))
  for(let a=0;a<3;a++)P[a]-=G[a]/l*step
  G=grad(...P);l=hypot(...G)||1;field(...P)
  V[(c*N[1]+j)*N[0]+i]=count++
  vertex(P,G.map(v=>v/l))
 }
 const cell=(i,j,c)=>i<0||j<0||c<0||i>=N[0]||j>=N[1]||c>=N[2]?-1:V[(c*N[1]+j)*N[0]+i]
 const quad=(a,e,f,g,flip)=>{if(a<0||e<0||f<0||g<0)return;if(flip)tris.push(a,f,e,a,g,f);else tris.push(a,e,f,a,f,g)}
 const at=(i,j,c)=>F[(c*ny+j)*nx+i]
 for(const [bi,bj,bc] of blocks)for(let c=bc;c<bc+B;c++)for(let j=bj;j<bj+B;j++)for(let i=bi;i<bi+B;i++){
  const a=at(i,j,c)<0
  if(at(i+1,j,c)<0!==a)quad(cell(i,j-1,c-1),cell(i,j,c-1),cell(i,j,c),cell(i,j-1,c),!a)
  if(at(i,j+1,c)<0!==a)quad(cell(i-1,j,c-1),cell(i-1,j,c),cell(i,j,c),cell(i,j,c-1),!a)
  if(at(i,j,c+1)<0!==a)quad(cell(i-1,j-1,c),cell(i,j-1,c),cell(i,j,c),cell(i-1,j,c),!a)
 }
 return tris
}
// Ağ kollar daha açıkken kurulur: koltuk altı kapanmaz, kol öne uzanınca kumaş gövdeden kopmaz.
// Köşeler ağırlıklarının tersiyle bağlanma duruşuna (OPEN) indirilir; baskı oradan düşer.
const WIDE=.62
function weld(b,o){
 const [sx,sy]=o.shoulder,k=o.head/.225,U=o.upper,L=U+o.fore,[r0,r1,r2]=o.sleeve,q=o.puff,co=cos(WIDE),si=sin(WIDE)
 // Yaka boynu sarar; önü çenenin altında açılır.
 const neck=[[-.115,0,-.016,.066,.058,.066,2],[-.075,0,-.014,.0595,.053,.061,2],[-.035,0,-.011,.053,.0495,.0605,2],[0,0,-.008,.0495,.0475,.061,2],[.05,0,-.012,.043,.037,.049,2]].map(r=>[r[0]*k+o.chin,r[1],o.headZ+r[2]*k,r[3]*o.neck*k,r[4]*o.neck*k,r[5]*o.neck*k,2])
 const body=o.torso.filter((r,i,a)=>i===0?a[1][0]>r[0]:r[0]>max(...a.slice(0,i).map(e=>e[0]))).map(r=>[...r])
 // Yaka çenenin altında biter; kulak hizasına kadar çıkan bir bilezik olmasın.
 const lip=o.chin-.034*k;while(body.at(-2)[0]>lip-.012)body.pop();if(body.at(-1)[0]>lip)body.at(-1)[0]=lip
 for(const r of body)if(r[0]>o.chin-.05){const c=neck[1];r[3]=min(r[3],c[3]*1.05+.004);r[4]=min(r[4],c[4]*1.03+.004);r[5]=min(r[5],c[5]*1.03+.004);r[2]=(r[2]+c[2])/2}
 // Kol, omuz çizgisinin altında yuvarlanarak başlar. Dirsek arkada biraz çıkıntılı, bilek ince.
 // Ceketin omzu kesitlerden değil, boyundan inen kastan ve kolun başından gelir.
 for(const r of body)r[3]*=1-(.1*S(sy-.07,sy,r[0])+.25*S(sy-.01,sy+.045,r[0]))*S(o.chin-.03*k,o.chin-.09*k,r[0])
 const cap=(r,l)=>[[-.024,-.032,0,.004,.004,.004],[-.018,-.029,0,r*.38,r*.48,r*.48],[0,-.021,0,r*.64,r*.79,r*.81],[.032,-.01,0,r*.87,r*.98,r],[l,0,0,r,r*1.05,r*1.06]]
 const arms=q?[
  [...cap(r0*.98,q*.42),[q*.75,.001,0,r0*1.07,r0*1.12,r0*1.12],[q*.93,0,0,r0*.94,r0*.97,r0*.97],[q,0,0,r1*1.14,r1*1.16,r1*1.16]],
  [[q-.05,0,0,r1*1.04,r1*1.06,r1*1.06],[U*.75,0,0,r1,r1,r1*1.02],[U,0,-.003,r1*.9,r1*.9,r1*.98],[U+o.fore*.26,0,0,r1*.95,r1*.98,r1*.95],[U+o.fore*.7,0,.001,r2*1.12,r2*1.16,r2*1.16],[L-.015,0,.002,r2*.82,r2*1.0,r2*.98],[L+.03,0,.003,r2*.62,r2*.92,r2*.86]]
 ]:[[...cap(r0,.07),[U*.55,0,-.001,r0*.93,r0*.96,r0*.99],[U,0,-.006,r1*1.0,r1*1.0,r1*1.12],[U+o.fore*.45,0,.001,r1*.93,r1*.97,r1*.94],[L-.02,0,.004,r2*1.02,r2*1.12,r2*1.08],[L-.002,0,.004,r2*1.0,r2*1.1,r2*1.06]]]
 const TB=table(body),TN=table(neck),TA=arms.map(r=>table(r.map(e=>[...e,2])))
 const local=(x,y)=>{const u=abs(x)-sx,v=y-sy;return [u*co+v*si,u*si-v*co]}
 // Boynun yanından omuz ucuna inen kas (trapez) ve kumaşın çekme kırışıkları.
 const K0=[.036*k,o.chin-.092*k],K1=[sx*.98,sy-.036],KX=K1[0]-K0[0],KY=K1[1]-K0[1],KL=KX*KX+KY*KY,fine=b.detail>=.9
 const slope=(X,y,z)=>{const t=min(1,max(0,((X-K0[0])*KX+(y-K0[1])*KY)/KL)),tx=X-K0[0]-KX*t,ty=y-K0[1]-KY*t,tz=(z+.018-.006*t)/1.35
  return sqrt(tx*tx+ty*ty+tz*tz)-(.035*k+(r0*.76-.035*k)*t)}
 function folds(x,y,z,u,v,m){
  const s=x<0?1.9:0,turn=Math.atan2(u,z),px=abs(x)-sx+.012,py=y-sy+.085
  const fan=sin(Math.atan2(py,px)*7+s+(z>0?0:2.2))*exp(-(((hypot(px,py)/sx-.5)/.24)**2))*(1-m)*S(.008,.04,abs(z))*S(sy+.01,sy-.05,y)
  const seam=exp(-(((((abs(x)-sx)*.86+(sy-y)*.5)-.004)/.017)**2))*S(-.02,.02,u)
  if(q)return .0014*fan+.0032*sin(turn*10+s)*S(-.02,.03,v)*(1-S(q*.72,q*.9,v))*S(-.02,.02,u)
  const w=v*52+2.1*cos(turn-.6)+s,twist=(sin(w)+.45*sin(1.7*w+turn*2+1))*(.6+.4*sin(turn*2+v*17+s))
  return .003*fan+.0012*seam+.0026*twist*m*S(.05,.13,v)*(1-S(L-.07,L-.02,v))
 }
 // d: birleşik uzaklık; yanında hangi parçaya ait olduğu.
 const part=[0,0,0]
 function field(x,y,z){
  const X=abs(x),zf=y>sy?.034*S(sy,sy+.05,y)*S(0,.05,z-o.headZ):0
  const dT=smin(away(TB,x,y+zf,z),slope(X,y,z),.03),[u,v]=local(x,y)
  let dA=away(TA[0],u,v,z+.008);if(TA[1])dA=smin(dA,away(TA[1],u,v,z+.008),.004)
  const dN=y>o.chin-.16?away(TN,x,y,z):1
  part[0]=dT;part[1]=dA;part[2]=dN
  const near=S(sy-.17,sy-.04,y),f=smin(smin(dT,dA,.012+.06*near),dN,.016+.03*S(.02,-.03,z-o.headZ))
  return !fine||f>.03||f<-.04?f:f-folds(x,y,z,u,v,S(-.01,.02,dT-dA))
 }
 const h=b.detail<.9?.027:.0118,x1=sx+si*(L+.03)+.09,lo=[-x1,min(body[0][0],sy-co*(L+.04))-.03,-.2],B=4
 const N=[Math.ceil(2*x1/h/B)*B,Math.ceil((o.chin+.06*k-lo[1])/h/B)*B,Math.ceil(.42/h/B)*B]
 const verts=[]
 const tris=net({lo,N,h,field,vertex(P,n){
  const [dT,dA,dN]=part,[,v]=local(P[0],P[1]),s=P[0]>0?'L':'R'
  const arm=S(-.03,.036,dT-dA)*(1-S(.0,.03,dT-dN)*S(sy,sy+.05,P[1])),nk=S(-.008,.02,min(dT,dA)-dN)*S(o.chin-.12*k,o.chin-.05*k,P[1])
  const el=S(U-.05,U+.05,v),wr=S(L-.025,L+.025,v)
  // Omuzda ağırlık dikişe dik, on yedi santimde dağılır; koltuk altının altında yalnız kolun kendisi döner.
  const low=S(sy-.02,sy-.09,P[1]),own=S(-.05,.045,dT-dA),A0=S(-.072,.1,(abs(P[0])-sx)*.86+(sy-P[1])*.5)*(own*low+1-low)*(1-nk)
  const A=A0+(1-A0)*.1*S(sx*.5,sx,abs(P[0]))*S(sy-.17,sy,P[1])*(1-nk)
  const hp=S(o.waist-.06,o.waist+.14,P[1]),hd=nk*S(-.06,.03,(P[1]-o.chin)/k),rest=(1-A)*(1-hd)
  // Koltuk altının dibi yana ve arkaya baksın: kol öne uzanınca oradaki kumaş gerilir, kenar sanılıp dağılmaz.
  const web=3*own*(1-own)*low*S(-.75,-.15,P[0]<0?-n[0]:n[0]);n=[n[0]+(P[0]<0?-web:web),n[1],n[2]-.6*web*S(.02,-.02,P[2])]
  // Bağlanma duruşuna indir: kemik karışımı düzlemde bir karmaşık sayı, tersi bölmedir.
  const e=P[0]<0?-1:1,re=1-A+A*cos(WIDE-OPEN),im=e*A*sin(WIDE-OPEN),k2=re*re+im*im,dx=P[0]-e*sx,dy=P[1]-sy
  P[0]=e*sx+(dx*re+dy*im)/k2;P[1]=sy+(dy*re-dx*im)/k2
  const n0=(n[0]*re+n[1]*im)/k2,n1=(n[1]*re-n[0]*im)/k2,nl=hypot(n0,n1,n[2])||1;n=[n0/nl,n1/nl,n[2]/nl]
  verts.push({p:P,n,w:[['head',(1-A)*hd],['hips',rest*(1-hp)],['chest',rest*hp],['arm'+s,A*(1-el)],['fore'+s,A*el*(1-wr)],['hand'+s,A*el*wr]],
   t:[(1-arm)*(.12+.3*S(o.waist,o.waist-.3,P[1]))*(1-nk)+arm*(q?(v<q+.01?.24:.08):.18)+nk*.06,(.9-.1*arm)*(q&&v>q-.004?1-arm:1)*(1-nk)+nk,nk]})
 }})
 b.mesh(verts,tris)
}

function skirt(b,o){
 if(!o.skirt)return
 const n=o.pleats,hem=o.skirt[0][0],top=o.waist,r=o.skirt.at(-2)
 // Bel kuşağı içeri dönerek gövdeye girer; ışık alan düz bir dudak kalmaz.
 b.loft([...o.skirt.slice(0,-1),[r[0]+.016,r[1],r[2],r[3]*.9,r[4]*.9,r[5]*.9,r[6]]],{seg:n*8,sub:5,skin:()=>[['hips',1]],
  look:p=>[.2+.8*S(top,hem,p.y),.9,0],
  wave:(y,a)=>{const t=S(top-.03,hem,y);return 1+(.048*cos(a*n+1.2*sin(a*2+1))+.03*sin(a*3+.8))*t}})
}

export const FAMILY=[
 {name:'dede',chin:1.44,head:.226,headZ:.018,hair:'short',fez:true,nose:1.1,brow:1.25,gaunt:1,lip:1.15,neck:1.1,
  shoulder:[.17,1.335],upper:.285,fore:.25,hand:1.02,sleeve:[.068,.056,.044],waist:1.02,
  torso:[[.735,0,.004,.17,.12,.11,2.3],[.733,0,.004,.214,.152,.136,2.3],[.75,0,.004,.217,.156,.14,2.3],[.95,0,.012,.205,.166,.132,2.3],[1.1,0,.012,.198,.16,.128,2.3],[1.24,0,.004,.2,.138,.13,2.3],[1.335,0,-.006,.186,.112,.122,2.3],[1.395,0,-.012,.136,.082,.1,2.1],[1.428,0,-.01,.08,.066,.078,2],[1.452,0,-.004,.0655,.062,.07,2],[1.45,0,-.004,.05,.045,.05,2]],
  hip:.1,knee:.47,crotch:.79,trousers:[.098,.074,.068],foot:.275},
 {name:'abla',chin:1.375,head:.215,headZ:.02,hair:'bob',nose:.85,brow:.6,gaunt:.3,lip:0,neck:.86,
  shoulder:[.139,1.27],upper:.265,fore:.235,hand:.9,sleeve:[.058,.041,.029],puff:.135,waist:1.02,
  torso:[[.96,0,0,.13,.098,.1,2.1],[1.0,0,0,.121,.09,.094,2.1],[1.045,0,0,.121,.092,.092,2.1],[1.13,0,.01,.142,.118,.094,2.1],[1.2,0,.012,.15,.122,.1,2.2],[1.275,0,-.002,.148,.092,.1,2.3],[1.325,0,-.01,.112,.07,.084,2.1],[1.352,0,-.01,.07,.055,.066,2],[1.352,0,-.01,.045,.04,.045,2]],
  skirt:[[.372,0,-.01,.25,.22,.23,2],[.37,0,-.01,.286,.25,.262,2],[.4,0,-.01,.282,.246,.258,2],[.6,0,-.006,.24,.2,.215,2],[.8,0,-.004,.196,.152,.17,2],[.93,0,-.002,.158,.118,.13,2],[1.0,0,0,.124,.093,.098,2.1],[1.028,0,0,.123,.093,.097,2.1],[1.03,0,0,.1,.08,.08,2]],pleats:11,
  hip:.075,knee:.45,crotch:.77,calf:[.075,.054,.05,.031],foot:.235,heel:.045},
 {name:'amca',chin:1.565,head:.23,headZ:.02,hair:'short',nose:1.05,brow:1,gaunt:.8,lip:.8,neck:1.02,
  shoulder:[.18,1.45],upper:.31,fore:.27,hand:1.06,sleeve:[.066,.053,.042],waist:1.12,
  torso:[[.792,0,0,.17,.1,.1,2.3],[.79,0,0,.2,.124,.13,2.3],[.81,0,0,.202,.126,.132,2.3],[.98,0,.004,.186,.125,.122,2.3],[1.12,0,.004,.171,.118,.112,2.3],[1.3,0,.004,.2,.133,.128,2.3],[1.44,0,-.006,.2,.112,.122,2.3],[1.505,0,-.012,.148,.08,.1,2.1],[1.545,0,-.012,.08,.064,.078,2],[1.572,0,-.006,.063,.06,.069,2],[1.57,0,-.006,.048,.045,.05,2]],
  hip:.095,knee:.52,crotch:.86,trousers:[.092,.069,.066],foot:.285},
 {name:'anne',chin:1.355,head:.222,headZ:.022,hair:'scarf',full:1.09,nose:1,brow:.8,gaunt:0,lip:0,neck:1.05,
  shoulder:[.165,1.255],upper:.27,fore:.235,hand:.95,sleeve:[.07,.057,.043],waist:.99,
  torso:[[.9,0,0,.17,.14,.14,2.2],[.96,0,0,.182,.15,.146,2.2],[1.03,0,.006,.18,.152,.14,2.2],[1.13,0,.018,.196,.17,.138,2.2],[1.2,0,.012,.196,.152,.138,2.2],[1.265,0,-.004,.176,.112,.128,2.2],[1.318,0,-.012,.128,.082,.104,2.1],[1.345,0,-.01,.08,.064,.08,2],[1.346,0,-.01,.05,.045,.05,2]],
  skirt:[[.232,0,-.01,.21,.19,.2,2],[.23,0,-.01,.254,.226,.24,2],[.26,0,-.01,.252,.224,.238,2],[.5,0,-.006,.236,.205,.22,2],[.72,0,-.002,.222,.186,.2,2],[.88,0,0,.204,.166,.17,2.1],[.965,0,0,.186,.154,.15,2.2],[1.0,0,0,.184,.154,.148,2.2],[1.003,0,0,.16,.13,.13,2.2]],pleats:9,
  hip:.085,knee:.44,crotch:.74,calf:[.08,.058,.054,.036],foot:.245},
 {name:'oğlan',chin:1.245,head:.215,headZ:.018,hair:'short',nose:.8,brow:.45,gaunt:.2,lip:0,neck:.82,
  shoulder:[.135,1.145],upper:.24,fore:.21,hand:.84,sleeve:[.054,.044,.036],waist:.89,
  torso:[[.642,0,0,.13,.09,.09,2.3],[.64,0,0,.158,.108,.112,2.3],[.66,0,0,.16,.11,.114,2.3],[.8,0,.004,.147,.106,.104,2.3],[.89,0,.004,.139,.1,.096,2.3],[1.03,0,.004,.152,.108,.104,2.3],[1.14,0,-.004,.148,.092,.1,2.3],[1.19,0,-.01,.108,.068,.084,2.1],[1.222,0,-.01,.064,.054,.066,2],[1.246,0,-.004,.054,.054,.06,2],[1.244,0,-.004,.04,.038,.04,2]],
  hip:.076,knee:.41,crotch:.68,calf:[.06,.047,.044,.031],sock:.345,shorts:[.076,.47],foot:.235},
 {name:'kız',chin:1.05,head:.207,headZ:.018,hair:'curls',bow:true,full:1.02,nose:.65,brow:.3,gaunt:0,lip:0,neck:.74,
  shoulder:[.106,.965],upper:.2,fore:.175,hand:.72,sleeve:[.048,.032,.025],puff:.105,waist:.775,
  torso:[[.72,0,0,.106,.088,.086,2.1],[.77,0,0,.103,.086,.083,2.1],[.85,0,.002,.11,.09,.084,2.2],[.92,0,.002,.115,.088,.086,2.2],[.968,0,-.002,.112,.076,.082,2.2],[1.006,0,-.008,.084,.058,.07,2.1],[1.026,0,-.008,.056,.046,.056,2],[1.027,0,-.008,.036,.032,.036,2]],
  skirt:[[.422,0,-.004,.2,.18,.18,2],[.42,0,-.004,.232,.208,.212,2],[.44,0,-.004,.23,.206,.21,2],[.58,0,-.002,.192,.168,.172,2],[.7,0,0,.142,.12,.12,2],[.766,0,0,.108,.09,.088,2.1],[.79,0,0,.107,.089,.086,2.1],[.792,0,0,.09,.07,.07,2.1]],pleats:12,
  hip:.055,knee:.335,crotch:.56,calf:[.048,.038,.036,.026],sock:.155,foot:.19}
]

// detail: arkada kalan izler aynı gövdenin seyrek ağıyla çizilir.
// Yankı salonu ile ana evdeki görünmeler aynı gövdeyi paylaşır.
const built=new Map()
export function body(o,detail=1){
 const key=o.name+detail
 if(!built.has(key))built.set(key,build(o,detail))
 return built.get(key)
}
function build(o,detail){
 const b=builder(detail)
 weld(b,o);skirt(b,o);head(b,o)
 for(const s of [-1,1]){arm(b,o,s);leg(b,o,s)}
 const g=b.geometry()
 const [sx,sy]=o.shoulder,L=(s,d)=>[s*(sx+sin(OPEN)*d),sy-cos(OPEN)*d,-.008]
 // Kemik başlangıçları, BONES sırasıyla.
 const joints=[[0,o.crotch+.1,0],[0,o.waist,0],[0,o.chin-.06,-.014],[0,o.chin+.03,-.005]]
 for(const s of [1,-1])joints.push(L(s,0),L(s,o.upper),L(s,o.upper+o.fore))
 for(const s of [1,-1])joints.push([s*o.hip,o.crotch+.02,0],[s*o.hip,o.knee,0],[s*o.hip,.08,-.02])
 return {geometry:g,joints}
}
