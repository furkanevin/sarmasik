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
 return {surface,loft,geometry}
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
 // Boyun
 b.loft([[-.085,0,-.014,.064,.055,.062,2],[-.05,0,-.012,.055,.05,.06,2],[0,0,-.008,.0505,.048,.062,2],[.045,0,-.012,.044,.038,.05,2]].map(r=>[r[0],r[1],r[2],r[3]*o.neck,r[4]*o.neck,r[5]*o.neck,2]),
  {seg:22,sub:4,place,skin:p=>{const h=S(-.05,.03,(p.y-o.chin)/k);return [['head',h],['chest',1-h]]},look:()=>[.08,1,1]})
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
  },{...opt(.3),flip:s>0})
  b.surface(12,8,(u,v,p)=>{const a=u*2*PI,f=PI*v;p.set(.0095*sin(f)*sin(a)-.034,-.011*cos(f)+.247,.013*sin(f)*cos(a)+.026);return place(p)},opt(.2))
 }
 if(o.hair==='scarf'){
  // Çene altından omuzlara inen örtü, düğüm ve iki uç.
  const drape=(loose)=>({skin:p=>{const h=S(-.06,.04,(p.y-o.chin)/k);return [['head',h],['chest',1-h]]},look:()=>[loose,1,1]})
  b.loft([[-.075,0,-.02,.124,.1,.118,2],[-.06,0,-.018,.112,.098,.115,2],[-.03,0,-.01,.082,.086,.1,2],[.0,0,-.006,.066,.079,.094,2],[.03,0,-.01,.064,.05,.08,2],[.06,0,-.014,.055,.02,.062,2]],
   {seg:36,sub:4,place,wave:(y,a)=>1+.035*sin(a*7+1)*S(.02,-.06,y),...drape(.35)})
  b.surface(14,10,(u,v,p)=>{const a=u*2*PI,f=PI*v;p.set(.021*sin(f)*sin(a),-.017*cos(f)-.034,.018*sin(f)*cos(a)+.084);return place(p)},drape(.2))
  for(const s of [-1,1])b.loft([[-.03,s*.004,.084,.012,.009,.009,2],[-.07,s*.019,.092,.02,.009,.007,2.4],[-.12,s*.024,.099,.029,.008,.006,2.6],[-.17,s*.028,.106,.031,.006,.005,2.6],[-.2,s*.024,.108,.016,.005,.004,2.6],[-.212,s*.02,.108,.002,.002,.002,2]],{seg:16,sub:4,place,...drape(.45)})
 }
}

// Kol omuzdan aşağı kurulur, sonra gövdeden açılır.
const OPEN=.3
function arm(b,o,s){
 const [sx,sy]=o.shoulder,n=s>0?'L':'R',U=o.upper,F=o.fore,L=U+F,k=o.hand
 const axis=new T.Vector3(0,0,1),base=new T.Vector3(s*sx,sy,-.008)
 const place=p=>p.applyAxisAngle(axis,s*OPEN).add(base)
 const along=p=>{const q=p.clone().sub(base).applyAxisAngle(axis,-s*OPEN);return -q.y}
 const skin=p=>{
  const y=along(p),up=S(-.045,.05,y),el=S(U-.045,U+.045,y),wr=S(L-.025,L+.025,y)
  return [['chest',1-up],['arm'+n,up*(1-el)],['fore'+n,el*(1-wr)],['hand'+n,wr]]
 }
 const sleeve=(rows,loose=.22,seg=20)=>b.loft(rows.map(r=>[-r[0],r[1]*s,r[2],r[3],r[4],r[5],2]),{seg,sub:4,place,skin,look:()=>[loose,0,0]})
 const [r0,r1,r2]=o.sleeve
 if(o.puff){
  const q=o.puff
  sleeve([[-.05,-.03,0,.0,.0,.0],[-.046,-.022,0,.03,.034,.034],[-.015,-.002,0,r0*1.12,r0*1.2,r0*1.2],[q*.4,.004,0,r0*1.3,r0*1.32,r0*1.32],[q*.8,.002,0,r0*1.18,r0*1.2,r0*1.2],[q*.94,0,0,r0*.9,r0*.92,r0*.92],[q,0,0,r0*.92,r0*.94,r0*.94],[q+.006,0,0,r1,r1,r1]],.3,28)
  sleeve([[q-.04,0,0,r1*1.06,r1*1.06,r1*1.06],[U*.75,0,0,r1,r1,r1],[U,0,-.002,r1*.9,r1*.9,r1*.95],[U+F*.25,0,0,r1*.92,r1*.95,r1*.92],[U+F*.7,0,0,r2*1.08,r2*1.12,r2*1.12],[L-.02,0,0,r2*.86,r2*1.02,r2*1.02],[L+.008,0,.002,r2*.7,r2*.95,r2*.95],[L+.03,0,.002,r2*.55,r2*.9,r2*.9]],.12)
 }else sleeve([[-.058,-.045,0,0,0,0],[-.055,-.038,0,.03,.034,.034],[-.03,-.012,0,r0*.86,r0*.95,r0*.95],[.05,0,0,r0,r0*1.04,r0*1.04],[U*.7,0,0,r0*.88,r0*.9,r0*.93],[U,0,-.004,r1,r1,r1*1.07],[U+F*.5,0,.002,r1*.94,r1*.97,r1*.95],[L-.012,0,.004,r2*1.06,r2*1.15,r2*1.12],[L-.002,0,.004,r2*1.06,r2*1.15,r2*1.12],[L-.001,0,.004,r2*.8,r2*.9,r2*.9]])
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

function torso(b,o){
 const [sx,sy]=o.shoulder
 const skin=p=>{const c=S(o.waist-.06,o.waist+.14,p.y),a=.42*S(sx*.62,sx*1.05,abs(p.x))*S(sy-.12,sy,p.y)
  return [['hips',1-c],['chest',c*(1-a)],['arm'+(p.x>0?'L':'R'),c*a]]}
 b.loft(o.torso,{seg:44,sub:5,skin,look:p=>[.12+.3*S(o.waist,o.waist-.3,p.y),.9,0]})
 if(o.skirt){
  const n=o.pleats,hem=o.skirt[0][0],top=o.waist
  b.loft(o.skirt,{seg:n*8,sub:5,skin:()=>[['hips',1]],
   look:p=>[.2+.8*S(top,hem,p.y),.9,0],
   wave:(y,a)=>{const t=S(top-.03,hem,y);return 1+(.048*cos(a*n+1.2*sin(a*2+1))+.03*sin(a*3+.8))*t}})
 }
}

export const FAMILY=[
 {name:'dede',chin:1.44,head:.226,headZ:.018,hair:'short',fez:true,nose:1.1,brow:1.25,gaunt:1,lip:1.15,neck:1.1,
  shoulder:[.182,1.335],upper:.285,fore:.25,hand:1.02,sleeve:[.068,.056,.044],waist:1.02,
  torso:[[.735,0,.004,.17,.12,.11,2.3],[.733,0,.004,.214,.152,.136,2.3],[.75,0,.004,.217,.156,.14,2.3],[.95,0,.012,.205,.166,.132,2.3],[1.1,0,.012,.198,.16,.128,2.3],[1.24,0,.004,.2,.138,.13,2.3],[1.335,0,-.006,.186,.112,.122,2.3],[1.395,0,-.012,.136,.082,.1,2.1],[1.428,0,-.01,.08,.066,.078,2],[1.452,0,-.004,.0655,.062,.07,2],[1.45,0,-.004,.05,.045,.05,2]],
  hip:.1,knee:.47,crotch:.79,trousers:[.098,.074,.068],foot:.275},
 {name:'abla',chin:1.375,head:.215,headZ:.02,hair:'bob',nose:.85,brow:.6,gaunt:.3,lip:0,neck:.86,
  shoulder:[.148,1.27],upper:.265,fore:.235,hand:.9,sleeve:[.058,.041,.029],puff:.135,waist:1.02,
  torso:[[.96,0,0,.13,.098,.1,2.1],[1.0,0,0,.121,.09,.094,2.1],[1.045,0,0,.121,.092,.092,2.1],[1.13,0,.01,.142,.118,.094,2.1],[1.2,0,.012,.15,.122,.1,2.2],[1.275,0,-.002,.148,.092,.1,2.3],[1.325,0,-.01,.112,.07,.084,2.1],[1.352,0,-.01,.07,.055,.066,2],[1.352,0,-.01,.045,.04,.045,2]],
  skirt:[[.372,0,-.01,.25,.22,.23,2],[.37,0,-.01,.286,.25,.262,2],[.4,0,-.01,.282,.246,.258,2],[.6,0,-.006,.24,.2,.215,2],[.8,0,-.004,.196,.152,.17,2],[.93,0,-.002,.158,.118,.13,2],[1.0,0,0,.124,.093,.098,2.1],[1.028,0,0,.123,.093,.097,2.1],[1.03,0,0,.1,.08,.08,2]],pleats:11,
  hip:.075,knee:.45,crotch:.77,calf:[.075,.054,.05,.031],foot:.235,heel:.045},
 {name:'amca',chin:1.565,head:.23,headZ:.02,hair:'short',nose:1.05,brow:1,gaunt:.8,lip:.8,neck:1.02,
  shoulder:[.195,1.45],upper:.31,fore:.27,hand:1.06,sleeve:[.066,.053,.042],waist:1.12,
  torso:[[.792,0,0,.17,.1,.1,2.3],[.79,0,0,.2,.124,.13,2.3],[.81,0,0,.202,.126,.132,2.3],[.98,0,.004,.186,.125,.122,2.3],[1.12,0,.004,.171,.118,.112,2.3],[1.3,0,.004,.2,.133,.128,2.3],[1.44,0,-.006,.2,.112,.122,2.3],[1.505,0,-.012,.148,.08,.1,2.1],[1.545,0,-.012,.08,.064,.078,2],[1.572,0,-.006,.063,.06,.069,2],[1.57,0,-.006,.048,.045,.05,2]],
  hip:.095,knee:.52,crotch:.86,trousers:[.092,.069,.066],foot:.285},
 {name:'anne',chin:1.355,head:.222,headZ:.022,hair:'scarf',full:1.09,nose:1,brow:.8,gaunt:0,lip:0,neck:1.05,
  shoulder:[.176,1.255],upper:.27,fore:.235,hand:.95,sleeve:[.07,.057,.043],waist:.99,
  torso:[[.9,0,0,.17,.14,.14,2.2],[.96,0,0,.182,.15,.146,2.2],[1.03,0,.006,.18,.152,.14,2.2],[1.13,0,.018,.196,.17,.138,2.2],[1.2,0,.012,.196,.152,.138,2.2],[1.265,0,-.004,.176,.112,.128,2.2],[1.318,0,-.012,.128,.082,.104,2.1],[1.345,0,-.01,.08,.064,.08,2],[1.346,0,-.01,.05,.045,.05,2]],
  skirt:[[.232,0,-.01,.21,.19,.2,2],[.23,0,-.01,.254,.226,.24,2],[.26,0,-.01,.252,.224,.238,2],[.5,0,-.006,.236,.205,.22,2],[.72,0,-.002,.222,.186,.2,2],[.88,0,0,.204,.166,.17,2.1],[.965,0,0,.186,.154,.15,2.2],[1.0,0,0,.184,.154,.148,2.2],[1.003,0,0,.16,.13,.13,2.2]],pleats:9,
  hip:.085,knee:.44,crotch:.74,calf:[.08,.058,.054,.036],foot:.245},
 {name:'oğlan',chin:1.245,head:.215,headZ:.018,hair:'short',nose:.8,brow:.45,gaunt:.2,lip:0,neck:.82,
  shoulder:[.146,1.145],upper:.24,fore:.21,hand:.84,sleeve:[.054,.044,.036],waist:.89,
  torso:[[.642,0,0,.13,.09,.09,2.3],[.64,0,0,.158,.108,.112,2.3],[.66,0,0,.16,.11,.114,2.3],[.8,0,.004,.147,.106,.104,2.3],[.89,0,.004,.139,.1,.096,2.3],[1.03,0,.004,.152,.108,.104,2.3],[1.14,0,-.004,.148,.092,.1,2.3],[1.19,0,-.01,.108,.068,.084,2.1],[1.222,0,-.01,.064,.054,.066,2],[1.246,0,-.004,.054,.054,.06,2],[1.244,0,-.004,.04,.038,.04,2]],
  hip:.076,knee:.41,crotch:.68,calf:[.06,.047,.044,.031],sock:.345,shorts:[.076,.47],foot:.235},
 {name:'kız',chin:1.05,head:.207,headZ:.018,hair:'curls',bow:true,full:1.02,nose:.65,brow:.3,gaunt:0,lip:0,neck:.74,
  shoulder:[.112,.965],upper:.2,fore:.175,hand:.72,sleeve:[.048,.032,.025],puff:.105,waist:.775,
  torso:[[.72,0,0,.106,.088,.086,2.1],[.77,0,0,.103,.086,.083,2.1],[.85,0,.002,.11,.09,.084,2.2],[.92,0,.002,.115,.088,.086,2.2],[.968,0,-.002,.112,.076,.082,2.2],[1.006,0,-.008,.084,.058,.07,2.1],[1.026,0,-.008,.056,.046,.056,2],[1.027,0,-.008,.036,.032,.036,2]],
  skirt:[[.422,0,-.004,.2,.18,.18,2],[.42,0,-.004,.232,.208,.212,2],[.44,0,-.004,.23,.206,.21,2],[.58,0,-.002,.192,.168,.172,2],[.7,0,0,.142,.12,.12,2],[.766,0,0,.108,.09,.088,2.1],[.79,0,0,.107,.089,.086,2.1],[.792,0,0,.09,.07,.07,2.1]],pleats:12,
  hip:.055,knee:.335,crotch:.56,calf:[.048,.038,.036,.026],sock:.155,foot:.19}
]

// detail: arkada kalan izler aynı gövdenin seyrek ağıyla çizilir.
export function body(o,detail=1){
 const b=builder(detail)
 torso(b,o);head(b,o)
 for(const s of [-1,1]){arm(b,o,s);leg(b,o,s)}
 const g=b.geometry()
 const [sx,sy]=o.shoulder,L=(s,d)=>[s*(sx+sin(OPEN)*d),sy-cos(OPEN)*d,-.008]
 // Kemik başlangıçları, BONES sırasıyla.
 const joints=[[0,o.crotch+.1,0],[0,o.waist,0],[0,o.chin-.06,-.014],[0,o.chin+.03,-.005]]
 for(const s of [1,-1])joints.push(L(s,0),L(s,o.upper),L(s,o.upper+o.fore))
 for(const s of [1,-1])joints.push([s*o.hip,o.crotch+.02,0],[s*o.hip,o.knee,0],[s*o.hip,.08,-.02])
 return {geometry:g,joints}
}
