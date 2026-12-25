import * as T from 'three'
import {mergeGeometries} from './batches.js'
import {aged,dice,stamp,texture} from './kagit.js'
import {write} from './el-yazisi.js'

// Bahçıvan'ın tezgâhının hemen yanında, bağlı oyuncunun baş hizasındaki dar rafta tek sıra yedi
// küçük cam kavanoz. İlk altısı 1957'de kesilen altı kişiye (soldan sağa fotoğraf sırası), yedincisi
// "Toprak"a aittir. Yedinci yalnız oyuncu baygınken (captive.begin) yakalanma sayısına göre dolar.
const PI=Math.PI,TAU=2*PI,{sin,cos,min,max}=Math,V=T.Vector3
const SHELF_Y=1.07,SHELF_X=-3.8,SHELF_D=.135,Z0=-5.575,STEP=.092
// Dış taban → yan → boyun boğumu → dudak → iç cidar → kalın iç taban (metre).
const JAR_PROF=[
 [0,.0018],[.0175,.0014],[.0252,0],[.0294,.0012],[.031,.0055],
 [.031,.067],[.0294,.075],[.0235,.082],[.0216,.086],[.0216,.0925],
 [.0242,.0945],[.0246,.0985],[.0232,.1004],[.0196,.1004],
 [.0188,.0978],[.019,.086],[.0204,.081],[.0268,.0735],[.0282,.0665],
 [.0282,.0105],[.0258,.0082],[0,.0076]
]
// Altı aile bireyi (fotoğraf sırası: dede, abla, amca, anne, oğlan, kız) ve yedinci (Toprak).
const JARS=[
 {no:1,text:'1957',scale:1.00,kind:'short',cols:['#dcd8cc','#b8b3a5','#928d82'],len:.050,n:56,curl:.25,bits:'nail',cap:'#c8b78c',paper:'#d4c59e'},
 {no:2,text:'1957',scale:1.03,kind:'long',cols:['#593b24','#3d2616','#28180d'],len:.076,n:68,curl:.85,bits:'nail',cap:'#b4a78a',paper:'#cfc097'},
 {no:3,text:'1957',scale:.98,kind:'straight',cols:['#25211f','#171514','#342e2a'],len:.052,n:58,curl:.12,bits:'nail',cap:'#c3b389',paper:'#d2c299'},
 {no:4,text:'1957',scale:1.01,kind:'grey',cols:['#cbc6b9','#443b31','#2e2721'],len:.064,n:64,curl:.62,bits:'nail',cap:'#aba084',paper:'#cbb98f'},
 {no:5,text:'1957',scale:.95,kind:'short',cols:['#8a6743','#64482c','#4a341f'],len:.048,n:56,curl:.42,bits:'tooth',cap:'#c5b68e',paper:'#d6c7a0'},
 {no:6,text:'1957',scale:.93,kind:'braid',cols:['#66482d','#49321e','#7c5b3d'],len:.066,n:54,curl:.3,bits:'tooth',cap:'#b8aa8c',paper:'#d1c29a',bow:true},
 {no:7,text:'Toprak',scale:1.00,kind:'short',cols:['#292019','#1a1410','#3c2e24'],len:.050,n:58,curl:.3,bits:'nail',cap:'#d3c6a3',paper:'#dfd4b4'}
]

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

// ── İnce tüp ve şeritler ──────────────────────────────────────────────────────────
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
// İnce saç şeridi: her tel kendi eğrisi ve bükümüyle tek bir şerit.
function ribbon(pts,w0,w1,spin0,spin1,c0,c1){
 const n=pts.length,a0=new T.Color(c0),a1=new T.Color(c1),col=new T.Color()
 const pos=[],nor=[],uv=[],clr=[],ix=[]
 const T0=new V().subVectors(pts[1],pts[0]);if(T0.lengthSq()<1e-10)T0.set(0,1,0);T0.normalize()
 const N=new V(Math.abs(T0.y)<.9?0:1,Math.abs(T0.y)<.9?1:0,0).cross(T0).normalize(),B=new V(),T1=new V(),side=new V(),fn=new V()
 for(let i=0;i<n;i++){
  const t=i/(n-1),p=pts[i]
  if(i===0)T1.subVectors(pts[1],pts[0]);else if(i===n-1)T1.subVectors(pts[n-1],pts[n-2]);else T1.subVectors(pts[i+1],pts[i-1])
  if(T1.lengthSq()<1e-10)T1.copy(T0);T1.normalize()
  N.addScaledVector(T1,-N.dot(T1));if(N.lengthSq()<1e-6)N.set(1,0,0);N.normalize();B.crossVectors(T1,N)
  const ang=spin0+(spin1-spin0)*t,w=(w0+(w1-w0)*t)*.5
  side.copy(N).multiplyScalar(cos(ang)).addScaledVector(B,sin(ang));fn.crossVectors(T1,side).normalize()
  col.lerpColors(a0,a1,t)
  for(const s of [-1,1]){pos.push(p.x+side.x*w*s,p.y+side.y*w*s,p.z+side.z*w*s);nor.push(fn.x,fn.y,fn.z);uv.push(s<0?0:1,t);clr.push(col.r,col.g,col.b)}
 }
 for(let i=0;i<n-1;i++){const a=i*2;ix.push(a,a+1,a+3,a,a+3,a+2)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(clr,3));g.setIndex(ix)
 return g
}

// ── Dokular ───────────────────────────────────────────────────────────────────────
// Cam: hafif yeşilimsi eski kavanoz; omuzda ve dipte toz ve kurumuş su lekesi, gövde penceresi temiz.
function glassMaps(){
 const r=dice(571)
 const map=texture(256,256,(c,w,h)=>{
  const bg=c.createLinearGradient(0,0,0,h)
  bg.addColorStop(0,'rgba(182,196,174,.52)');bg.addColorStop(.22,'rgba(174,194,172,.30)')
  bg.addColorStop(.52,'rgba(170,192,168,.21)');bg.addColorStop(.82,'rgba(176,192,168,.30)');bg.addColorStop(1,'rgba(156,174,148,.58)')
  c.fillStyle=bg;c.fillRect(0,0,w,h)
  for(let i=0;i<28;i++){
   const x=r()*w,y0=r()*h*.45,l=h*(.22+r()*.52),g=c.createLinearGradient(0,y0,0,y0+l)
   g.addColorStop(0,'rgba(205,208,186,0)');g.addColorStop(.3,'rgba(205,208,186,.16)');g.addColorStop(1,'rgba(184,186,162,.04)')
   c.fillStyle=g;c.fillRect(x,y0,1.2+r()*2.4,l)
  }
  for(let i=0;i<24;i++){
   const x=r()*w,y=r()<.6?r()*h*.32:h*.72+r()*h*.28,rad=4+r()*16
   c.strokeStyle='rgba(208,210,188,.18)';c.lineWidth=1+r()*1.5;c.beginPath();c.ellipse(x,y,rad,rad*(.6+.4*r()),r()*3,0,TAU);c.stroke()
  }
  for(let i=0;i<420;i++){c.fillStyle=i%2?'rgba(195,192,166,.12)':'rgba(90,104,84,.08)';c.fillRect(r()*w,r()*h,1+r()*2,1+r()*2)}
 })
 const rough=texture(256,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#9e9e9e');g.addColorStop(.22,'#2a2a2a');g.addColorStop(.78,'#222222');g.addColorStop(1,'#8a8a8a')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let i=0;i<60;i++){const x=r()*w,y=r()*h,q=4+r()*18;c.fillStyle='rgba(170,170,170,.28)';c.beginPath();c.arc(x,y,q,0,TAU);c.fill()}
 })
 map.wrapS=rough.wrapS=T.RepeatWrapping;map.wrapT=rough.wrapT=T.ClampToEdgeWrapping
 return {map,rough}
}
function hairMap(){
 return texture(64,128,(c,w,h)=>{
  const r=dice(311);c.fillStyle='#dad6ce';c.fillRect(0,0,w,h)
  for(let x=0;x<w;x+=2){const b=185+Math.floor(r()*68);c.fillStyle=`rgb(${b},${b-2},${b-6})`;c.fillRect(x,0,1.5,h)}
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(0,0,0,.22)');g.addColorStop(.45,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(0,0,0,.28)')
  c.fillStyle=g;c.fillRect(0,0,w,h)
 })
}
function clothMap(){
 return texture(128,128,(c,w,h)=>{
  const r=dice(88);c.fillStyle='#d2cbb8';c.fillRect(0,0,w,h)
  for(let i=0;i<w;i+=3){c.fillStyle=i%6?'#8d7c5c18':'#fff6de16';c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)}
  for(let i=0;i<360;i++){c.fillStyle=i%2?'#5b462a16':'#fff4d414';c.fillRect(r()*w,r()*h,1+r()*3,1+r()*3)}
 })
}
// 7 etiket tek atlasta: yıllanmış kâğıt, soluk sıra damgası ve Bahçıvan'ın el yazısı.
function labelAtlas(){
 const W=288,H=140
 return texture(W*7,H,ctx=>{
  JARS.forEach((j,i)=>{
   const sub=document.createElement('canvas');sub.width=W;sub.height=H;const c=sub.getContext('2d'),r=dice(1957+i*73)
   aged(c,W,H,{tone:j.paper,seed:57+i*19,stains:5})
   c.strokeStyle='#634b2e88';c.lineWidth=2.4;c.strokeRect(7,7,W-14,H-14)
   c.strokeStyle='#634b2e44';c.lineWidth=1.1;c.strokeRect(13,13,W-26,H-26)
   stamp(c,W/2,38,(r()-.5)*.09,'#6a2a1e',q=>{
    q.globalAlpha=.76;q.lineWidth=2.1;q.strokeRect(-45,-15,90,30)
    q.font='bold 22px Georgia';q.fillText('№ '+j.no,0,1)
   },11+i*5,40,[-50,-20,100,40])
   const size=j.no===7?48:50,x=j.no===7?40:64
   write(c,'bahce',j.text,x,110,size,{wide:W-74,seed:23+i*11})
   ctx.drawImage(sub,i*W,0)
  })
 })
}

// ── Tekil parça üreteçleri ────────────────────────────────────────────────────────
function glassJar(turned,s){
 const g=turned(JAR_PROF,28),p=g.attributes.position,u=g.attributes.uv,c=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){
  const y=p.getY(i);u.setY(i,min(1,max(0,y/.1004)))
  // Kalın cam dip ve ağız dudağı koyu şişe yeşiline döner; gövde ortası saydam kalır.
  const base=y<.0115?1-y/.0115:0,lip=y>.091?(y-.091)/.0095:0,k=max(base*.78,lip*.58)
  c[i*3]=.92-.48*k;c[i*3+1]=.96-.36*k;c[i*3+2]=.89-.44*k
 }
 g.setAttribute('color',new T.BufferAttribute(c,3));if(s!==1)g.scale(s,s,s);return g
}
// Kavanozun ön (+x) yüzüne sarılı hafif eğik kâğıt etiket. Soldan sağa (+z → -z) düz okunur.
function labelPatch(i,r,y0,y1,seed){
 const q=dice(seed),tilt=(q()-.5)*.05,arc=.72,nu=14,nv=4,u0=i/7+.003,u1=(i+1)/7-.003
 const pos=[],nor=[],uv=[],ix=[]
 for(let j=0;j<=nv;j++)for(let s=0;s<=nu;s++){
  const a=s/nu,b=j/nv,th=arc*(1-2*a),y=y0+(y1-y0)*b+(a-.5)*tilt*.036
  const lift=.0005*max(0,Math.abs(a-.5)*2-.7)**2*8
  const rr=r+lift,cx=cos(th),sz=sin(th)
  pos.push(rr*cx,y,rr*sz);nor.push(cx,0,sz);uv.push(u0+(u1-u0)*a,b)
 }
 const row=nu+1
 for(let j=0;j<nv;j++)for(let s=0;s<nu;s++){const a=j*row+s,b=a+row;ix.push(a,a+1,b+1,a,b+1,b)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g
}
// Bez / mumlu kâğıt kapak: ağız tepesinden boyun boğumuna büzülüp pileli etek gibi sarkar.
function closedCap(seed,hex){
 const q=dice(seed),ph=q()*TAU,folds=7+Math.floor(q()*3),nu=34,nv=10
 const base=new T.Color(hex),dark=base.clone().multiplyScalar(.74),col=new T.Color()
 const pos=[],uv=[],clr=[],ix=[]
 const prof=[[0,.1025],[.015,.102],[.0245,.1008],[.026,.098],[.0252,.094],[.0228,.0885],[.0255,.0845],[.0285,.08],[.0308,.0755],[.032,.0725],[.0325,.0705]]
 for(let j=0;j<=nv;j++){
  const v=j/nv,[r0,y0]=prof[j],skirt=max(0,(v-.5)/.5)
  for(let i=0;i<=nu;i++){
   const u=i/nu,a=u*TAU
   const wave=skirt*(.0038*sin(a*folds+ph)+.002*cos(a*(folds-2)-ph*1.4))
   const r=r0+wave,y=y0+skirt*.0024*sin(a*folds+ph+.7)
   col.lerpColors(base,dark,max(0,min(1,skirt*.35-wave*40+(v>.45&&v<.58?.22:0))))
   pos.push(r*cos(a),y,r*sin(a));uv.push(u*2,v);clr.push(col.r,col.g,col.b)
  }
 }
 const row=nu+1
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*row+i,b=a+row;ix.push(a,a+1,b+1,a,b+1,b)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(clr,3));g.setIndex(ix);g.computeVertexNormals();return g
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
// Kavanoz boynuna 3 tur sarılı sicim ve önde iki sarkan ucu.
function neckCord(seed){
 const q=dice(seed),parts=[],pts=[]
 for(let i=0;i<=48;i++){
  const t=i/48,a=t*TAU*3.1+q()*.2,r=.0236+.0006*sin(a*5+t*9),y=.0872+t*.0032+.0005*sin(a*3)
  pts.push([r*cos(a),y,r*sin(a)])
 }
 parts.push(taperTube(pts,.00115,.00115,0xf2e8d4,0xd8cab0,44,5))
 const ka=(q()-.5)*.45,kx=.0245*cos(ka),kz=.0245*sin(ka)
 parts.push(norm(new T.SphereGeometry(.0024,7,6).translate(kx,.0888,kz),0xe4d7be))
 for(const s of [-1,1])parts.push(taperTube([[kx,.0888,kz],[kx+.005,.081,kz+s*.006],[kx+.0065,.071-q()*.005,kz+s*.011]],.00105,.0007,0xeee2cc,0xc9b99c,8,5))
 return parts
}
function looseCord(){
 const pts=[];for(let i=0;i<=24;i++){const t=i/24,a=t*TAU*1.35+.5,r=.015+.007*sin(t*4.5);pts.push([r*cos(a),.0018+.001*sin(t*9),r*sin(a)])}
 return [taperTube(pts,.0011,.0008,0xeee2cc,0xc9b99c,24,5)]
}

// ── Saç tutamları, kurdele, tırnak/diş ve beyaz kökler ───────────────────────────
// Bağlı tutam: ortasından sicimle sıkılı, iki ucu camın içinde doğal kıvrılır.
function hairLock(spec,seed,tied=true){
 const q=dice(seed),parts=[],seg=10,lean=(q()-.5)*.22,yaw=(q()-.5)*.7
 const cx=cos(yaw),sz=sin(yaw),rot=(x,y,z)=>[x*cx-z*sz,y,x*sz+z*cx]
 const pick=()=>spec.cols[Math.floor(q()*spec.cols.length)]
 if(spec.kind==='braid'){
  // Küçük kızın ince örgüsü: 3 kol sinüsle birbirinin içinden geçer, uçta püskül açılır.
  const per=Math.round(spec.n/3)
  for(let k=0;k<3;k++){
   const ph=k*TAU/3
   for(let s=0;s<per;s++){
    const a0=q()*TAU,r0=.0012+q()*.0022,c0=pick(),c1=pick(),pts=[]
    for(let i=0;i<=seg;i++){
     const t=i/seg,y=.011+t*spec.len,fray=max(0,(t-.76)/.24)
     const bx=(.0044*(1-fray*.5))*cos(t*PI*5.2+ph)+(.005*fray)*cos(a0)
     const bz=(.0044*(1-fray*.5))*sin(t*PI*5.2+ph)+(.005*fray)*sin(a0)
     const arc=.007*sin(t*PI)
     const [px,py,pz]=rot(bx+cos(a0)*r0-.004+arc,y,bz+sin(a0)*r0+.003*(t-.5))
     const rad=Math.hypot(px,pz),lim=.0245/max(.0245,rad)
     pts.push(new V(px*lim,py,pz*lim))
    }
    parts.push(ribbon(pts,.0014,.0011,q()*PI,q()*PI+2,c0,c1))
   }
  }
  return {hair:parts,waist:rot(-.004+.007*sin(.76*PI),.011+.76*spec.len,.003*.26)}
 }
 if(!tied){
  // Count 2: henüz bağlanmamış, taze kesilip kavanoz dibine ve çeperine yaslanmış kısa koyu tutam.
  for(let s=0;s<spec.n;s++){
   const cl=s%4,ang=cl*1.55+.35+(q()-.5)*.9,rad=.003+q()*.015,c0=pick(),c1=pick(),pts=[]
   const sx=cos(ang)*rad,sz0=sin(ang)*rad,dir=ang+PI*.55+(q()-.5)*.8,l=.028+q()*.018
   for(let i=0;i<=7;i++){
    const t=i/7,bend=sin(t*PI)*.007
    const px=sx+cos(dir)*l*t+cos(dir+1.5)*bend,pz=sz0+sin(dir)*l*t+sin(dir+1.5)*bend
    const y=.009+t*.024*(.45+.75*q())+max(0,Math.hypot(px,pz)-.018)*1.1
    const r=Math.hypot(px,pz),lim=.025/max(.025,r)
    pts.push(new V(px*lim,min(.050,y),pz*lim))
   }
   parts.push(ribbon(pts,.0014,.001,q()*PI,q()*PI+1.4,c0,c1))
  }
  return {hair:parts,waist:null}
 }
 // Bağlı tutam (№ 1..5 ve № 7 count >= 3); sicim bağı etiketin üstünden seçilir.
 const waistT=.54,top=min(.058,spec.len),waistY=.012+top*waistT
 for(let s=0;s<spec.n;s++){
  const a0=q()*TAU,r0=.001+q()*.0038,c0=pick(),c1=pick(),w0=.0012+q()*.0007
  const phase=q()*TAU,amp=.0025+.004*spec.curl*(.5+q()),pts=[]
  const coil=spec.kind==='long'
  for(let i=0;i<=seg;i++){
   const t=i/seg,pinch=.24+.76*min(1,Math.abs(t-waistT)*2.4)**1.15
   const spread=r0*(.4+2.4*pinch)
   let x=cos(a0)*spread+lean*(t-.45)*.022+amp*sin(t*PI*(coil?3.2:1.8)+phase)
   let z=sin(a0)*spread+amp*cos(t*PI*(coil?2.8:1.5)+phase)*.8
   let y=.012+t*top
   if(coil&&t<.32){const k=(.32-t)/.32;x+=.014*cos(k*2.4+a0*.25)*k;z+=.014*sin(k*2.4+a0*.25)*k;y=.0105+(.022*t/.32)}
   const [px,py,pz]=rot(x-.002,y,z)
   const rad=Math.hypot(px,pz),lim=.0248/max(.0248,rad)
   pts.push(new V(px*lim,py,pz*lim))
  }
  parts.push(ribbon(pts,w0,w0*.72,q()*PI,q()*PI+1.8,c0,c1))
 }
 return {hair:parts,waist:rot(-.002,waistY,0)}
}
function lockTie(at){
 const pts=[];for(let i=0;i<=18;i++){const t=i/18,a=t*TAU*2.1;pts.push([at[0]+.0055*cos(a),at[1]+(t-.5)*.002,at[2]+.0055*sin(a)])}
 return [taperTube(pts,.00085,.00075,0xf2e7d2,0xd5c6ab,18,5)]
}
// Kızın örgüsündeki soluk kurdele: düğüm, iki küçük fiyonk halkası ve iki sarkan uç.
function bowGeo(at){
 const [x,y,z]=at,parts=[],col=0xbf8c8a,dark=0x9c6e6c
 const band=[];for(let i=0;i<=16;i++){const a=i/16*TAU;band.push(new V(x+.0062*cos(a),y,z+.0062*sin(a)))}
 parts.push(ribbon(band,.0034,.0034,0,0,col,dark))
 for(const s of [-1,1]){
  const loop=[[0,0,0],[.005,.003,s*.006],[.007,.001,s*.013],[.005,-.003,s*.007],[0,0,0]].map(p=>new V(x+p[0],y+p[1],z+p[2]))
  parts.push(ribbon(loop,.0032,.0028,.3,.5,col,dark))
  const tail=[[0,0,0],[.004,-.006,s*.005],[.005,-.014,s*.009],[.003,-.02,s*.011]].map(p=>new V(x+p[0],y+p[1],z+p[2]))
  parts.push(ribbon(tail,.003,.0022,.2,.4,col,dark))
 }
 return parts
}
// Kırpık tırnak: küçük kavisli hilal plak (kemik/boynuz tonu).
function nailGeo(seed,s=1){
 const q=dice(seed),l=(.0064+q()*.0024)*s,w=(.0023+q()*.0008)*s,t=.00045*s
 const pos=[],uv=[],clr=[],ix=[],nu=6,nv=2,c0=new T.Color(0xcab993),c1=new T.Color(0xe5dab9),col=new T.Color()
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  const u=i/nu,v=j/nv,a=(u-.5)*1.45,r=l*.65+v*w*(1-.38*(u-.5)*(u-.5)*4)
  const x=sin(a)*r,z=cos(a)*r-l*.65,y=t*sin(u*PI)*sin(v*PI*.85)+v*.0005*s
  col.lerpColors(c0,c1,v);pos.push(x,y,z);uv.push(u,v);clr.push(col.r,col.g,col.b)
 }
 const row=nu+1
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*row+i,b=a+row;ix.push(a,b,b+1,a,b+1,a+1,a,b+1,b,a,a+1,b+1)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(clr,3));g.setIndex(ix);g.computeVertexNormals();return g
}
// Küçük süt dişi: yuvarlak fildişi taç ve kısa iki kök ucu.
function toothGeo(s=1){
 const crown=norm(new T.SphereGeometry(.0028*s,8,7).scale(1.15,.95,.82).translate(0,.003*s,0),0xe8e0c9)
 const r1=norm(new T.ConeGeometry(.0013*s,.0034*s,6).rotateX(PI).translate(-.0011*s,.0008*s,0),0xc9b991)
 const r2=norm(new T.ConeGeometry(.0012*s,.0032*s,6).rotateX(PI).translate(.0011*s,.0009*s,0),0xc9b991)
 return mergeGeometries([crown,r1,r2])
}
// Kavanoz dibindeki tırnak kırpıkları / süt dişleri: üst-ön açıdan net görünecek yerlere konur.
function bottomBits(kind,seed){
 const q=dice(seed),parts=[]
 if(kind==='tooth'){
  for(let i=0;i<2;i++){
   const g=toothGeo(.95+q()*.18);g.rotateX(PI/2+(q()-.5)*.4);g.rotateY(q()*TAU)
   const a=-.8+i*1.4+(q()-.5)*.3,r=.012+q()*.007;g.translate(cos(a)*r,.0105,sin(a)*r);parts.push(g)
  }
  const n=nailGeo(seed+9,.85);n.rotateY(q()*TAU);n.translate(.016,.0092,(q()-.5)*.012);parts.push(n)
 }else{
  for(let i=0;i<4;i++){
   const g=nailGeo(seed+i*7,.9+q()*.25);g.rotateZ((q()-.5)*.4);g.rotateY(q()*TAU)
   const a=-1.1+i*.72+(q()-.5)*.2,r=.01+q()*.01;g.translate(cos(a)*r,.0092+.0005*(i%2),sin(a)*r);parts.push(g)
  }
 }
 return parts
}
// Count 4+: Toprak'ın saçının ucundan çıkıp camın iç çeperine tutunan ince beyaz kökler.
function whiteRoots(){
 const q=dice(404),parts=[],R=.0271
 for(let i=0;i<14;i++){
  const a0=-1.55+i*.24+(q()-.5)*.14,h=.038+q()*.04,pts=[[cos(a0)*.005,.011+q()*.006,sin(a0)*.005]]
  pts.push([cos(a0)*.017,.0092,sin(a0)*.017])
  const steps=6
  for(let k=0;k<=steps;k++){
   const t=k/steps,a=a0+.35*sin(t*PI*1.6+i)+.18*(q()-.5)*t,y=.0105+t*h
   const rr=y>.066?R-(y-.066)*.18:R
   pts.push([cos(a)*rr,y,sin(a)*rr])
  }
  parts.push(taperTube(pts,.00095,.00032,0xcfc6aa,0xf0ede0,14,5))
  for(let b=0;b<2;b++){
   const at=pts[3+b*2],ab=Math.atan2(at[2],at[0]),dir=b?1:-1,sub=[at]
   for(let k=1;k<=3;k++){
    const a=ab+dir*k*(.14+q()*.08),y=at[1]+k*(.0045+q()*.005)
    sub.push([cos(a)*R,min(.078,y),sin(a)*R])
   }
   parts.push(taperTube(sub,.00048,.0002,0xded8c4,0xf2f0e6,6,4))
  }
 }
 // Saçın üst ucundan çıkıp camın üst iç omzuna tutunan birkaç kılcal kök
 for(let i=0;i<5;i++){
  const a=-1.0+i*.52+(q()-.5)*.2,y0=.054+q()*.007
  parts.push(taperTube([[cos(a)*.006,y0,sin(a)*.006],[cos(a)*.017,y0+.005,sin(a)*.017],[cos(a+.15)*R,y0+.01,sin(a+.15)*R],[cos(a+.32)*(R-.003),min(.078,y0+.019),sin(a+.32)*(R-.003)]],.00075,.00022,0xd4cbb2,0xf2f0e6,9,4))
 }
 return parts
}

// ── Dar duvar rafı ────────────────────────────────────────────────────────────────
function woodBox(w,h,d,x,y,z,rz=0){
 const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv,s=.8
 for(let i=0;i<24;i++)uv.setXY(i,uv.getX(i)*(i<8?d:w)/s,uv.getY(i)*(i>=8&&i<16?d:h)/s)
 if(rz)g.rotateZ(rz)
 g.translate(x,y,z);return norm(g)
}
function shelfGeo(){
 const L=.73,zc=-5.87,thick=.022,parts=[]
 parts.push(woodBox(SHELF_D,thick,L,SHELF_X+SHELF_D/2,SHELF_Y-thick/2,zc))
 parts.push(woodBox(.014,.034,L-.02,SHELF_X+.007,SHELF_Y-thick-.017,zc))
 for(const z of [zc-.27,zc+.27]){
  parts.push(woodBox(.024,.105,.024,SHELF_X+.012,SHELF_Y-thick-.0525,z))
  parts.push(woodBox(.02,.125,.022,SHELF_X+.058,SHELF_Y-thick-.045,z,-.68))
 }
 return pack(parts)
}

// ── Kurulum ───────────────────────────────────────────────────────────────────────
export function kavanozlar(root,{k,old,linen,rope,FLOOR}){
 const group=new T.Group();group.name='Kavanozlar';group.position.y=FLOOR;root.add(group)
 const {turned}=k.fit,r=dice(1957)
 // 7 kavanozun raf üstündeki konumları (soldan sağa: güneyden kuzeye).
 const spots=JARS.map((j,i)=>({
  ...j,
  x:SHELF_X+.074+(r()-.5)*.008,
  z:Z0-i*STEP+(r()-.5)*.004,
  ry:(r()-.5)*.14
 }))

 // Sabit raf, camlar (tek mesh) ve etiketler (tek mesh).
 const shelfMesh=new T.Mesh(shelfGeo(),old);shelfMesh.name='Kavanoz rafı';shelfMesh.castShadow=shelfMesh.receiveShadow=true
 const {map:gMap,rough:gRough}=glassMaps()
 const glassMat=new T.MeshStandardMaterial({color:0xb8ccb5,map:gMap,roughnessMap:gRough,roughness:1,metalness:.06,envMap:k.patina.envMap,envMapIntensity:1.6,transparent:true,depthWrite:false,vertexColors:true})
 const glassMesh=new T.Mesh(pack(spots.map(s=>move(glassJar(turned,s.scale),s.x,SHELF_Y,s.z,s.ry))),glassMat)
 // Cam yüzüne bakınca açılır, kıyısında koyulaşır: içindeki saç buğunun ardında kaybolmasın.
 glassMat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  diffuseColor.a*=mix(.2,1.,pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),1.6));`)}
 glassMesh.name='Kavanoz camları';glassMesh.renderOrder=2;glassMesh.castShadow=false

 const labelMat=new T.MeshStandardMaterial({color:0xcfc5b2,map:labelAtlas(),roughness:.95})
 const labelMesh=new T.Mesh(pack(spots.map((s,i)=>move(labelPatch(i,.0317*s.scale,.011*s.scale,.033*s.scale,90+i*17),s.x,SHELF_Y,s.z,s.ry))),labelMat)
 labelMesh.name='Kavanoz etiketleri';labelMesh.receiveShadow=true

 // İlk 6 kavanozun sabit içleri, saçları, kapakları ve sicimleri.
 const baseHair=[],baseCloth=[],baseCord=[],baseBits=[]
 for(let i=0;i<6;i++){
  const s=spots[i],loc=g=>move(g,s.x,SHELF_Y,s.z,s.ry,s.scale)
  const lock=hairLock(s,300+i*41,true)
  baseHair.push(...lock.hair.map(loc))
  baseCloth.push(loc(closedCap(500+i*19,s.cap)))
  if(s.bow&&lock.waist)baseCloth.push(...bowGeo(lock.waist).map(loc))
  baseCord.push(...neckCord(700+i*29).map(loc))
  if(!s.bow&&lock.waist)baseCord.push(...lockTie(lock.waist).map(loc))
  baseBits.push(...bottomBits(s.bits,900+i*37).map(loc))
 }

 // Yedinci kavanozun (Toprak) dört yakalanış hâli için hazır birleştirilmiş geometriler.
 const s7=spots[6],loc7=g=>move(g,s7.x,SHELF_Y,s7.z,s7.ry,s7.scale)
 const lx=s7.x+.012,lz=s7.z-.062
 const h2=hairLock(s7,772,false),h3=hairLock(s7,773,true)
 const hairGeos={
  1:pack(baseHair.map(g=>g.clone())),
  2:pack([...baseHair.map(g=>g.clone()),...h2.hair.map(loc7)]),
  3:pack([...baseHair.map(g=>g.clone()),...h3.hair.map(loc7)])
 }
 const clothGeos={
  open:pack([...baseCloth.map(g=>g.clone()),move(looseCap(s7.cap),lx,SHELF_Y,lz,.4)]),
  sealed:pack([...baseCloth.map(g=>g.clone()),loc7(closedCap(777,s7.cap))])
 }
 const looseC=looseCord().map(g=>move(g,lx+.016,SHELF_Y,lz-.008,.2))
 const tie7=lockTie(h3.waist).map(loc7),seal7=neckCord(779).map(loc7)
 const cordGeos={
  open:pack([...baseCord.map(g=>g.clone()),...looseC.map(g=>g.clone())]),
  tied:pack([...baseCord.map(g=>g.clone()),...looseC.map(g=>g.clone()),...tie7.map(g=>g.clone())]),
  sealed:pack([...baseCord.map(g=>g.clone()),...tie7.map(g=>g.clone()),...seal7])
 }
 const bits7=bottomBits('nail',977).map(loc7),roots7=whiteRoots().map(loc7)
 const bitGeos={
  empty:pack(baseBits.map(g=>g.clone())),
  nails:pack([...baseBits.map(g=>g.clone()),...bits7.map(g=>g.clone())]),
  roots:pack([...baseBits.map(g=>g.clone()),...bits7.map(g=>g.clone()),...roots7])
 }

 const hairMat=new T.MeshStandardMaterial({color:0xffffff,map:hairMap(),roughness:.62,metalness:.04,side:T.DoubleSide,vertexColors:true})
 const clothMat=new T.MeshStandardMaterial({color:0xffffff,map:clothMap(),roughness:.94,roughnessMap:linen.roughnessMap,side:T.DoubleSide,vertexColors:true})
 const cordMat=rope.clone();cordMat.vertexColors=true
 const bitMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.54,metalness:.02,vertexColors:true})

 const hairMesh=new T.Mesh(hairGeos[1],hairMat);hairMesh.name='Kavanoz saçları'
 const clothMesh=new T.Mesh(clothGeos.open,clothMat);clothMesh.name='Kavanoz kapakları';clothMesh.castShadow=clothMesh.receiveShadow=true
 const cordMesh=new T.Mesh(cordGeos.open,cordMat);cordMesh.name='Kavanoz sicimleri'
 const bitMesh=new T.Mesh(bitGeos.empty,bitMat);bitMesh.name='Kavanoz içleri'

 // İçi sonradan dolan kavanoz ilk kutunun dışında kalıp elenmesin (visibility.js).
 const sinir=(m,...gs)=>{const b=new T.Box3();for(const g of gs)if(g){g.computeBoundingBox();if(!g.boundingBox.isEmpty())b.union(g.boundingBox)}m.userData.bounds=b}
 sinir(hairMesh,...Object.values(hairGeos));sinir(bitMesh,...Object.values(bitGeos));sinir(clothMesh,...Object.values(clothGeos));sinir(cordMesh,...Object.values(cordGeos))
 group.add(shelfMesh,hairMesh,bitMesh,clothMesh,cordMesh,labelMesh,glassMesh)

 let cur=1
 function set(count){
  // İğne tek olduğundan oyuncu en çok üç kez uyanır: ikincide bağlanmış saç, üçüncüde kök.
  cur=count>=3?4:count===2?3:1
  hairMesh.geometry=cur===1?hairGeos[1]:cur===2?hairGeos[2]:hairGeos[3]
  clothMesh.geometry=cur>=4?clothGeos.sealed:clothGeos.open
  cordMesh.geometry=cur>=4?cordGeos.sealed:cur===3?cordGeos.tied:cordGeos.open
  bitMesh.geometry=cur>=4?bitGeos.roots:cur===3?bitGeos.nails:bitGeos.empty
 }
 return {group,set,get state(){return cur},spots,shelfY:SHELF_Y}
}
