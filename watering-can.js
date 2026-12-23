import * as T from 'three'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'

// Sulama kabı: galvanizli saç. Dikişi katlanmış gövde, yarım kapak, perçinli kulplar,
// lehimle oturtulmuş boru ve pirinç süzgeç. Köşe renkleri pas ile yosunu taşır.
const {sin,cos,abs,exp,min,max,sqrt,hypot,PI}=Math,V=T.Vector3
const sat=t=>min(1,max(0,t)),step=(a,b,t)=>{t=sat((t-a)/(b-a));return t*t*(3-2*t)}

export function wateringCan(k){
 const {mat,patina,texture,put}=k
 let seed=8123
 const r=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 // Çinko çiçeği: birbirine değen soluk kristaller
 const N=512,seeds=Array.from({length:230},()=>[r()*N,r()*N,r(),r()*PI])
 const spangle=texture(N,N,c=>{
  const img=c.createImageData(N,N),grid=new Map(),G=64,W=N/G
  seeds.forEach((s,i)=>{const key=(s[0]/G|0)+(s[1]/G|0)*W;(grid.get(key)??grid.set(key,[]).get(key)).push(i)})
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   let a=1e9,b=1e9,w=0
   const gx=x/G|0,gy=y/G|0
   for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)for(const q of grid.get((gx+i+W)%W+((gy+j+W)%W)*W)??[]){
    let dx=abs(x-seeds[q][0]),dy=abs(y-seeds[q][1]);dx=min(dx,N-dx);dy=min(dy,N-dy)
    const d=dx*dx+dy*dy;if(d<a){b=a;a=d;w=q}else if(d<b)b=d
   }
   const [,,t,an]=seeds[w],e=sat((sqrt(b)-sqrt(a))/3),streak=sin((x*cos(an)+y*sin(an))*.55)*5,v=172+30*t+streak*.7-9*(1-e)+(r()-.5)*12,o=(y*N+x)*4
   img.data[o]=v*.97;img.data[o+1]=v*1.0;img.data[o+2]=v*1.01;img.data[o+3]=255
  }
  c.putImageData(img,0,0)
  for(let i=0;i<70;i++){c.strokeStyle=i%3?'#e9efec3c':'#3a403e40';c.lineWidth=.6+r();const x=r()*N,y=r()*N;c.beginPath();c.moveTo(x,y);c.lineTo(x+(r()-.5)*90,y+(r()-.5)*40);c.stroke()}
 })
 spangle.wrapS=spangle.wrapT=T.RepeatWrapping
 const sheet=mat(0x8d9591,.5,{...patina,vertexColors:true,map:spangle,metalness:.42,envMapIntensity:.55,normalScale:new T.Vector2(.10,.10),side:T.DoubleSide})
 const brass=mat(0x977238,.42,{...patina,vertexColors:true,metalness:.55,envMapIntensity:.6,normalScale:new T.Vector2(.12,.12)})
 const TILE=.115
 // Nokta işlevinden örgü. paint(x,y,z,u,v) -> [r,g,b]
 function skin(m,nu,nv,at,paint=()=>[1,1,1],{size=[1,1],crease=0}={}){
  const pos=[],uv=[],ix=[]
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   pos.push(...at(i/nu,j/nv));uv.push(i/nu*size[0]/TILE,j/nv*size[1]/TILE)
   if(i&&j){const a=j*(nu+1)+i,b=a-nu-1;ix.push(b-1,b,a,b-1,a,a-1)}
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
  const n=g.attributes.normal,w=nu+1
  if(hypot(pos[0]-pos[nu*3],pos[1]-pos[nu*3+1],pos[2]-pos[nu*3+2])<1e-5)for(let j=0;j<=nv;j++){const a=j*w,b=a+nu,v=new V().fromBufferAttribute(n,a).add(new V().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)}
  if(crease)g=toCreasedNormals(g,crease)
  return tint(g,m,paint)
 }
 function tint(g,m,paint){
  const p=g.attributes.position,c=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++)c.set(paint(p.getX(i),p.getY(i),p.getZ(i)),i*3)
  g.setAttribute('color',new T.BufferAttribute(c,3));return put(g,m)
 }
 const RUST=[.62,.30,.14],MOSS=[.50,.62,.34],mixc=(c,q,t)=>c.map((v,i)=>v+(q[i]*v-v)*t)
 const speck=(a,h)=>.5+.5*sin(a*3.1+h*41+1.7*sin(a*7.3-h*67))*sin(a*5.7-h*23+2.1*sin(h*90+a*2))
 // Gövdenin pası: tabanda ve boğumlarda, ağızdan aşağı sızan akıntılar
 const weather=y0=>(x,y,z)=>{
  const a=Math.atan2(z,x),h=y-y0,n=speck(a,h)
  let c=[1,1,1].map(v=>v*(.80+.24*speck(a*1.7+2,h*.6)))
  c=mixc(c,RUST,sat(1.25*step(.052,.0,h+.030*n)+.65*exp(-(((h-.058)/.004)**2))*step(.35,.8,n)+.6*exp(-(((h-.164)/.004)**2))*step(.4,.9,n)))
  const run=Math.pow(sat(.5+.5*sin(a*9+1.3*sin(a*4))),9)*step(.02,.15,h);c=mixc(c,RUST,.55*run*(.4+.6*n))
  return mixc(c,MOSS,.55*step(.55,.95,n)*step(.11,.03,h)*sat(.4-cos(a-2.2)))
 }
 // Gövde: tabanda kıvrık çember, iki boğum, omuz. Bir yanından içeri göçmüş.
 const PROFILE=[[.0,.0055],[.079,.0055],[.0805,.001],[.0868,.0],[.0885,.0022],[.0885,.0050],[.0862,.0074],[.0856,.012],[.0856,.050],[.0866,.0528],[.0886,.0552],[.0892,.0580],[.0886,.0608],[.0866,.0632],[.0856,.066],[.0852,.100],[.0846,.140],[.0838,.1560],[.0850,.1586],[.0868,.1606],[.0872,.1630],[.0866,.1654],[.0846,.1672],[.0800,.1690]]
 const lens=[0];for(let i=1;i<PROFILE.length;i++)lens.push(lens[i-1]+hypot(PROFILE[i][0]-PROFILE[i-1][0],PROFILE[i][1]-PROFILE[i-1][1]))
 // Kesitin köşeleri örgünün satırlarına denk gelsin; uzun kenarlar bölünür.
 const rows=[];PROFILE.forEach((p,i)=>{if(i){const q=PROFILE[i-1],n=Math.ceil((lens[i]-lens[i-1])/.012);for(let j=1;j<=n;j++)rows.push([q[0]+(p[0]-q[0])*j/n,q[1]+(p[1]-q[1])*j/n])}else rows.push(p)})
 const dent=(a,h)=>{
  const d=(a0,h0,wa,wh,k)=>{let u=a-a0;u=Math.atan2(sin(u),cos(u));return k*exp(-((u/wa)**2)-(((h-h0)/wh)**2))}
  return d(1.15,.105,.34,.026,.0075)+d(1.42,.092,.16,.014,.0028)+d(-2.0,.028,.22,.013,.0035)+d(2.5,.120,.2,.018,.003)+.0005*sin(a*5+h*60)
 }
 const body=(a,h,R)=>R<.02?R:R-dent(a,h)*step(.07,.084,R)
 return (x,y,z)=>{
  const wx=weather(y),X=x,Z=z,rot=(q,b=0)=>[X+q[0],y+q[1],Z+q[2]]
  skin(sheet,72,rows.length-1,(u,v)=>{const [R,h]=rows[Math.round(v*(rows.length-1))],a=-u*2*PI,q=body(a,h,R);return rot([q*cos(a),h,q*sin(a)])},(px,py,pz)=>wx(px-X,py,pz-Z),{size:[.57,.30]})
  // Yarım kapak: spouta yakın yarı kubbeli saçla örtülü, arkası açık ağız
  const mouth=.012
  skin(sheet,40,12,(u,v)=>{const t=(.5-u)*PI*1.02,q=1-v,R=.0800*q;return rot([mouth+R*cos(t)-mouth,.1694+.0300*sqrt(max(0,1-q*q)),R*sin(t)])},(px,py,pz)=>wx(px-X,py-.03,pz-Z),{size:[.25,.09]})
  // Kapağın önündeki kıvrık dudak ve açık ağzın kenarı
  const lip=[];for(let i=0;i<=24;i++){const t=i/24*2-1;lip.push(new V(X+mouth-.0005,y+.1692+.0300*sqrt(max(0,1-t*t)),Z+.0800*t))}
  const rim=[];for(let i=0;i<=36;i++){const a=PI/2+i/36*PI;rim.push(new V(X+.0808*cos(a),y+.1694,Z+.0808*sin(a)))}
  const bar=(pts,rad,m=sheet,paint=(px,py,pz)=>wx(px-X,py,pz-Z),sides=10,flat)=>{
   const c=new T.CatmullRomCurve3(pts),n=max(12,Math.round(c.getLength()/.006)),f=c.computeFrenetFrames(n),P=[]
   for(let i=0;i<=n;i++)P.push([c.getPointAt(i/n),f.normals[i],f.binormals[i]])
   return skin(m,sides,n,(u,v)=>{const i=Math.round(v*n),[p,a,b]=P[i],t=u*2*PI,R=typeof rad==='function'?rad(v):rad
    const e=flat?[cos(t)*flat[0]*R,sin(t)*flat[1]*R]:[cos(t)*R,sin(t)*R];return [p.x+a.x*e[0]+b.x*e[1],p.y+a.y*e[0]+b.y*e[1],p.z+a.z*e[0]+b.z*e[1]]},paint,{size:[.05,c.getLength()]})
  }
  bar(lip,.0024);bar(rim,.0026)
  // İçi: koyu, dibinde pas tortusu
  skin(sheet,72,16,(u,v)=>{const a=u*2*PI,h=.167-.155*v,R=body(a,h,.0842)-.0012;return rot([R*cos(a),h,R*sin(a)])},(px,py)=>{const h=(py-y)/.167;return [.16+.22*h,.13+.21*h,.10+.19*h]},{size:[.5,.15]})
  // Gövdenin katlanmış dikişi arkada
  {const a=2.62;bar([.012,.05,.058,.066,.10,.152].map(h=>{const R=body(a,h,.0858+(h>.053&&h<.063?.0032:0))+.0006;return new V(X+R*cos(a),y+h,Z+R*sin(a))}),.0024,sheet,undefined,8)}
  // Boru: tabandan çıkar, incelerek yükselir. Dikişi altta, dibinde lehim boncuğu.
  const pipe=[[.066,.034],[.100,.047],[.150,.098],[.196,.158],[.232,.205]].map(([a,b])=>new V(X+a,y+b,Z)),pr=t=>.0215-.0118*Math.pow(t,.72)
  const pw=(px,py,pz)=>{const h=py-y,n=speck(px*22,h*1.4+pz*9);return mixc([1,1,1].map(v=>v*(.82+.2*n)),RUST,sat(.75*step(.085,.03,h+.02*n)+.5*step(.72,.95,n)))}
  bar(pipe,pr,sheet,pw,20)
  const solder=()=>[.62,.64,.62]
  {const c=new T.CatmullRomCurve3(pipe),pts=[];for(let i=0;i<=30;i++){const a=i/30*2*PI,q=.0225,w=q*sin(a),h=.0405+q*1.18*cos(a),R=sqrt(max(0,.0866**2-w*w));pts.push(new V(X+R,y+h,Z+w))}bar(pts,v=>.0032+.0008*sin(v*41),sheet,solder,8)}
  {const c=new T.CatmullRomCurve3(pipe);for(const t of [.46,.93]){const p=c.getPointAt(t),d=c.getTangentAt(t),g=new T.TorusGeometry(pr(t)+.0006,.0021,8,28);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,0,1),d)).translate(p.x,p.y,p.z);tint(g,sheet,pw)}}
  // Gergi: boruyu omuza bağlayan yassı çubuk, iki ucunda ezilmiş pabuç
  bar([[.082,.150],[.110,.152],[.150,.150],[.184,.146]].map(([a,b])=>new V(X+a,y+b,Z)),v=>.0050+.0030*(exp(-((v/.08)**2))+exp(-(((1-v)/.08)**2))),sheet,pw,10,[1,.42])
  const rivet=(px,py,pz,n)=>{const g=new T.SphereGeometry(.0042,12,6,0,2*PI,0,PI/2).scale(1,.55,1);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),new V(...n).normalize())).translate(X+px,y+py,Z+pz);tint(g,sheet,()=>[.78,.70,.62])}
  // Kulplar: yassı lamadan bükülmüş, kenarı kıvrık. Pabuçları gövdeye perçinli.
  const strap=(pts,w=.0088)=>bar(pts.map(([a,b])=>new V(X+a,y+b,Z)),v=>w*(1+.32*(exp(-((v/.07)**2))+exp(-(((1-v)/.07)**2)))),sheet,(px,py,pz)=>{const n=speck(px*17+pz*30,(py-y)*2);return mixc([1,1,1].map(v=>v*(.86+.22*n)),RUST,sat(step(.62,.95,n)*.8))},12,[1,.24])
  strap([[-.0845,.040],[-.0905,.046],[-.112,.054],[-.140,.082],[-.151,.122],[-.140,.160],[-.112,.176],[-.0890,.166],[-.0850,.152]])
  strap([[-.0700,.172],[-.0705,.186],[-.066,.214],[-.044,.240],[-.004,.250],[.030,.236],[.046,.212],[.0490,.194]])
  for(const [a,h] of [[PI-.055,.036],[PI+.055,.036],[PI-.055,.150],[PI+.055,.150]])rivet(.0862*cos(a),h,.0862*sin(a),[cos(a),0,sin(a)])
  // Üst kulbun ahşap tutamağı değil, telle sarılmış yeri: el kaymasın diye
  {const g=[];for(let i=0;i<=150;i++){const t=i/150,a=t*2*PI*13,px=-.036+.052*t,py=.2455+.0060*sin(t*PI)-.0020*(t-.5);g.push(new V(X+px+.0004*sin(a),y+py+.0040*cos(a),Z+.0104*sin(a)))}bar(g,.0011,brass,()=>[.42,.34,.26],5)}
  // Süzgeç: pirinç huni, bombeli delikli yüz
  const tip=new T.CatmullRomCurve3(pipe),end=tip.getPointAt(1),aim=tip.getTangentAt(1),turn=new T.Quaternion().setFromUnitVectors(new V(0,1,0),aim)
  const verd=(px,py,pz)=>{const n=speck(px*60+pz*45,(py-y)*3.4);return mixc([1,1,1].map(v=>v*(.72+.34*n)),[.55,1.15,.95],step(.45,.9,n)*.7)}
  const cone=[[.0104,-.016],[.0128,-.0155],[.0132,-.004],[.0118,-.002],[.0112,.002],[.0135,.012],[.0215,.030],[.0330,.045],[.0362,.0480],[.0368,.0508],[.0356,.0530],[.0330,.0532]]
  let g=new T.LatheGeometry(cone.map(p=>new T.Vector2(...p)),44);g=toCreasedNormals(g,.6);g.applyQuaternion(turn).translate(end.x,end.y,end.z);tint(g,brass,verd)
  g=new T.LatheGeometry(Array.from({length:12},(_,i)=>{const t=i/11;return new T.Vector2(.0336*(1-t),.0528+.0075*(1-(1-t)**2))}),44);g.applyQuaternion(turn).translate(end.x,end.y,end.z);tint(g,brass,(a,b,c)=>verd(a,b,c).map(v=>v*1.08))
  for(let i=0;i<58;i++){
   const t=2.39996*i,R=.0040*sqrt(i+.3),h=.0528+.0075*(1-(R/.0336)**2),tilt=2*.0075*R/(.0336**2)
   const q=new T.CircleGeometry(.00125,8).rotateX(-PI/2).rotateZ(-tilt).translate(R,h+.00035,0).rotateY(-t);q.applyQuaternion(turn).translate(end.x,end.y,end.z);tint(q,brass,()=>[.05,.04,.03])
  }
 }
}
