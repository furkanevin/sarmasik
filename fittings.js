import * as T from 'three'

// Tesisat ve bağlantı elemanları. Pompa odası ile atölye aynı parçaları kullanır:
// perçin, cıvata, flanş, döküm dirsek, te, kelepçe, askı, vana ve çark.
const V=T.Vector3,Y=new V(0,1,0),pi=Math.PI
const v3=p=>p.isVector3?p:new V(...p)

export function fittings(k){
 const mask=k.enamel.map
 // UV yerine üç eksenden örneklenen doku. Dirsek, küre ve mil aynı ölçüde paslanır,
 // hiçbir yüzeyde uzamaz. Pas maskesi boyalı sacın kendi fotoğrafından geliyor.
 function skin(color,{map=mask,size=.7,rust=.4,under=0x5b2d14,rough=.5,metal=.5,photo=0,env=.5,bump=1,...extra}={}){
  const m=new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,envMap:k.patina.envMap,envMapIntensity:env,...extra})
  const own={tri:{value:map},triSize:{value:1/size},rust:{value:rust},under:{value:new T.Color(under)},photo:{value:photo},bump:{value:bump*.0011}}
  m.customProgramCacheKey=()=>'asinma'
  m.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,own)
   sh.vertexShader='varying vec3 triP,triN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntriP=position;triN=normal;')
   sh.fragmentShader=`varying vec3 triP,triN;uniform sampler2D tri;uniform float triSize,rust,photo,bump;uniform vec3 under;float worn;\n`+sh.fragmentShader
    .replace('#include <map_fragment>',`
     vec3 tw=pow(abs(triN)+.001,vec3(5.));tw/=tw.x+tw.y+tw.z;vec3 tp=triP*triSize;
     vec3 tc=texture2D(tri,tp.zy).rgb*tw.x+texture2D(tri,tp.xz+.37).rgb*tw.y+texture2D(tri,tp.xy+.71).rgb*tw.z;
     float tl=dot(tc,vec3(.33)),chip=(tc.r-tc.b)/(tl*3.+.004);
     worn=smoothstep(-.12,.2,chip-.62+rust);
     float grime=clamp(tl/.105,.3,1.8);
     vec3 painted=mix(diffuseColor.rgb*(.5+.5*grime),diffuseColor.rgb*tc*3.,photo);
     diffuseColor.rgb=mix(painted,under*(.45+.75*grime),worn*(1.-photo*.7));`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.93,worn)+.1*(1.-smoothstep(.04,.13,tl));')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=metalness*(1.-.9*worn);')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     {vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition),a=cross(py,normal),b=cross(normal,px);
     float d=dot(px,a),hh=tl*3.-worn*.5;
     vec3 g=sign(d)*(dFdx(hh)*a+dFdy(hh)*b);normal=normalize(abs(d)*normal-bump*g);}`)
  }
  return m
 }
 const S={
  cast:skin(0x4a4a46,{rust:.36,rough:.6,metal:.5,env:.55}),
  steel:skin(0x7b7a73,{rust:.42,rough:.44,metal:.72,env:.62,size:.45}),
  tool:skin(0x4b4a46,{rust:.46,rough:.5,metal:.7,env:.5,size:.38,bump:.5}),
  bolt:skin(0x827c70,{rust:.55,rough:.5,metal:.65,env:.62,size:.31}),
  bright:skin(0x9d9c94,{rust:.2,rough:.36,metal:.8,env:.7,size:.55,bump:.35}),
  copper:skin(0x8d5a3c,{rust:.5,under:0x3f6a5b,rough:.42,metal:.7,env:.7,size:.62}),
  brass:skin(0xa87d3c,{rust:.17,under:0x4b3a1b,rough:.36,metal:.75,env:.8,size:.4}),
  red:skin(0x9a2617,{rust:.36,under:0x34241d,rough:.4,metal:.15,env:.45,size:.42}),
  grey:skin(0x5a675f,{rust:.4,rough:.52,metal:.2,env:.35,size:.8}),
  tank:skin(0xa1a99d,{photo:1,rust:.42,rough:.55,metal:.22,env:.34,size:1.15}),
  stud:skin(0x3f5148,{rust:.6,under:0x5a321b,rough:.55,metal:.4,env:.4,size:.33}),
  dark:skin(0x191b19,{rust:.12,rough:.72,metal:.2,env:.25}),
  rubber:skin(0x17181a,{rust:0,rough:.9,metal:0,env:.12}),
  concrete:skin(0x9a978a,{map:k.floors.C.map,photo:.85,rust:0,rough:.93,metal:0,env:0,size:1.5,bump:2.4}),
 }

 // Parçalar +Y boyunca kurulur, sonra istenen yöne çevrilir.
 const q=new T.Quaternion()
 function put(g,m,p=[0,0,0],n=Y,spin=0){
  if(spin)g.rotateY(spin)
  g.applyQuaternion(q.setFromUnitVectors(Y,v3(n).clone().normalize()))
  k.add(g,m,...(p.isVector3?p.toArray():p))
 }
 const flat=g=>{const f=g.index?g.toNonIndexed():g;f.computeVertexNormals();return f}

 // Torna: keskin kenarlarda ayrı normal, yuvarlak yerlerde ortak normal.
 function turned(profile,seg=28,from=0,arc=2*pi){
  const pos=[],nor=[],uv=[],ix=[],edge=[]
  for(let i=1;i<profile.length;i++){
   const [a,b]=[profile[i-1],profile[i]],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1
   edge.push([dy/l,-dx/l])
  }
  const near=(a,b)=>a&&b&&a[0]*b[0]+a[1]*b[1]>.8
  edge.forEach((e,i)=>{
   const ends=[near(edge[i-1],e)?edge[i-1]:e,near(edge[i+1],e)?edge[i+1]:e]
   const base=pos.length/3
   for(const j of [0,1]){
    const [r,y]=profile[i+j];let nx=e[0]+ends[j][0],ny=e[1]+ends[j][1];const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l
    for(let s=0;s<=seg;s++){
     const a=from+arc*s/seg,c=Math.cos(a),z=Math.sin(a)
     pos.push(r*c,y,r*z);nor.push(nx*c,ny,nx*z);uv.push(s/seg,y)
    }
   }
   for(let s=0;s<seg;s++){
    const a=base+s,b=a+seg+1
    if(profile[i+1][0]>1e-6)ix.push(a,b,b+1)
    if(profile[i][0]>1e-6)ix.push(a,b+1,a+1)
   }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
  return g
 }
 const lathe=(m,p,n,profile,seg=28)=>put(turned(profile,seg),m,p,n)
 const rod=(m,a,b,r,seg=10)=>{a=v3(a);b=v3(b);const d=b.clone().sub(a),l=d.length();lathe(m,a,d,[[0,0],[r,0],[r,l],[0,l]],seg)}

 // Basık perçin başı ve altı köşe cıvata. İkisi de yüzeye oturur, küre değildir.
 const rivet=(m,p,n,r=.011)=>put(turned([[r,0],[r*.93,r*.24],[r*.6,r*.5],[0,r*.6]],9),m,p,n)
 function bolt(p,n,r=.012,m=S.bolt,h=r*1.15,washer=true){
  const w=washer?r*.22:0
  if(washer)put(turned([[r*1.75,0],[r*1.75,w],[0,w]],14),m,p,n)
  const o=v3(p).clone().addScaledVector(v3(n).clone().normalize(),w)
  put(flat(turned([[r*1.12,0],[r*1.12,h*.8],[r*.93,h],[0,h]],6)),m,o,n,(p[0]??p.x)*37+(p[1]??p.y)*53)
 }
 // Somun ve ucundan çıkan saplama
 function nut(p,n,r=.012,m=S.bolt){
  bolt(p,n,r,m,r*.95)
  const o=v3(p).clone().addScaledVector(v3(n).clone().normalize(),r*1.1)
  put(turned([[r*.55,0],[r*.55,r*.55],[r*.45,r*.7],[0,r*.7]],8),m,o,n)
 }
 function screw(p,n,r=.008,m=S.bolt){
  put(turned([[r,0],[r*.9,r*.28],[r*.45,r*.44],[0,r*.46]],12),m,p,n)
  const s=v3(n).clone().normalize(),o=v3(p).clone().addScaledVector(s,r*.42)
  put(new T.BoxGeometry(r*1.5,r*.14,r*.24),S.dark,o,n,(p[0]??p.x)*91)
 }
 const ring=(p,n,R,count,fn,phase=0)=>{
  const a=v3(n).clone().normalize(),u=new V(Math.abs(a.y)<.9?0:1,Math.abs(a.y)<.9?1:0,0).cross(a).normalize(),w=a.clone().cross(u)
  for(let i=0;i<count;i++){
   const t=phase+2*pi*i/count,d=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w,Math.sin(t))
   fn(v3(p).clone().addScaledVector(d,R),d,i)
  }
 }
 // İki yakası, contası ve boydan boya cıvataları olan flanş. n boru ekseni.
 function flange(p,n,r,R=r*1.95,bolts=6,m=S.cast){
  const t=Math.max(.009,r*.2),a=v3(n).clone().normalize(),at=d=>v3(p).clone().addScaledVector(a,d)
  for(const s of [-1,1]){
   const d=a.clone().multiplyScalar(s)
   put(turned([[R*.97,0],[R,t*.12],[R,t*.85],[R*.95,t],[r*1.42,t],[r*1.2,t*1.5],[r*1.13,t*3.2],[r*.98,t*3.3]],32),m,at(s*.0016),d)
   ring(at(s*(t+.0016)),d,(R+r*1.42)/2,bolts,q=>(s>0?bolt:nut)(q,d,Math.max(.0055,r*.135)),pi/bolts)
  }
  put(turned([[R*.93,-.0018],[R*.93,.0018]],28),S.rubber,at(0),a)
 }
 // Döküm bağlantı ucundaki dudak
 const lip=(m,p,n,r,l=r*.62)=>lathe(m,p,n,[[r*.96,0],[r*1.36,l*.08],[r*1.42,l*.28],[r*1.42,l*.7],[r*1.34,l*.92],[r*1.16,l]],24)
 const union=(p,n,r,m=S.brass)=>{
  const a=v3(n).clone().normalize(),at=d=>v3(p).clone().addScaledVector(a,d)
  put(flat(turned([[r,-r*.5],[r*1.5,-r*.44],[r*1.62,-r*.3],[r*1.62,r*.3],[r*1.5,r*.44],[r,r*.5]],8)),m,p,a)
  for(const s of [-1,1])lathe(m,at(s*r*.48),a.clone().multiplyScalar(s),[[r*1.34,0],[r*1.34,r*.3],[r*1.2,r*.42],[r*.98,r*.45]],22)
 }
 // Köşeleri gerçek dirsekle dönen boru hattı. fit verilmezse aynı boru bükülmüş olur.
 function run(m,points,r,{R=r*1.9,fit=S.cast,seg=22,ends=false}={}){
  const pts=points.map(v3);let from=pts[0].clone()
  for(let i=1;i<pts.length;i++){
   const d1=pts[i].clone().sub(pts[i-1]).normalize()
   let to=pts[i]
   if(i<pts.length-1){
    const d2=pts[i+1].clone().sub(pts[i]).normalize(),phi=Math.acos(T.MathUtils.clamp(d1.dot(d2),-1,1)),L=R*Math.tan(phi/2)
    to=pts[i].clone().addScaledVector(d1,-L)
    const inward=d2.clone().addScaledVector(d1,-d1.dot(d2)).normalize(),c=to.clone().addScaledVector(inward,R)
    const g=new T.TorusGeometry(R,fit?r*1.18:r,fit?18:seg,fit?10:14,phi)
    g.applyMatrix4(new T.Matrix4().makeBasis(inward.clone().negate(),d1,inward.clone().negate().cross(d1)))
    k.add(g,fit||m,c.x,c.y,c.z)
    const out=pts[i].clone().addScaledVector(d2,L)
    if(fit){lip(fit,to,d1.clone().negate(),r);lip(fit,out,d2,r)}
    straight(m,from,to,r,seg);from=out
   }else straight(m,from,to,r,seg)
  }
  if(ends){lathe(m,pts[0],pts[1].clone().sub(pts[0]).negate(),[[r,0],[0,0]],seg)}
 }
 function straight(m,a,b,r,seg=22){
  const d=b.clone().sub(a),l=d.length();if(l<.002)return
  put(turned([[r,0],[r,l]],seg),m,a,d)
 }
 function tee(p,axis,branch,r,m=S.cast,b=r){
  const a=v3(axis).clone().normalize(),n=v3(branch).clone().normalize(),at=(u,w=0)=>v3(p).clone().addScaledVector(a,u).addScaledVector(n,w)
  put(turned([[r*1.18,-r*1.7],[r*1.22,0],[r*1.18,r*1.7]],24),m,p,a)
  put(turned([[b*1.2,0],[b*1.18,r*1.7]],22),m,p,n)
  for(const s of [-1,1])lip(m,at(s*r*1.68),a.clone().multiplyScalar(s),r)
  lip(m,at(0,r*1.68),n,b)
 }
 // Duvar kelepçesi: iki yarım bilezik, kulaklarında cıvata, duvarda ayak.
 function clamp(p,axis,wall,r,dist,m=S.steel){
  const a=v3(axis).clone().normalize(),w=v3(wall).clone().normalize(),side=a.clone().cross(w)
  const at=(x,y,z=0)=>v3(p).clone().addScaledVector(side,x).addScaledVector(w,y).addScaledVector(a,z)
  lathe(m,at(0,0,-.013),a,[[r+.0005,0],[r+.006,0],[r+.006,.026],[r+.0005,.026]],22)
  const mat=new T.Matrix4().makeBasis(side,w,a)
  for(const s of [-1,1]){
   const g=new T.BoxGeometry(.021,.013,.026);g.translate(s*(r+.013),0,0);g.applyMatrix4(mat);k.add(g,m,...v3(p).toArray())
   bolt(at(s*(r+.015),-.0065),w.clone().negate(),.0055);nut(at(s*(r+.015),.0065),w,.0055)
  }
  if(dist>r+.012){
   rod(m,at(0,r+.004),at(0,dist-.003),.0085,10)
   lathe(m,at(0,dist),w.clone().negate(),[[.034,0],[.034,.004],[.031,.0055],[.014,.007],[.0125,.02],[0,.02]],20)
   for(const s of [-1,1])screw(at(0,dist-.0052,s*.023),w.clone().negate(),.0055)
  }
 }
 // Tavan askısı: kirişe vidalı ayak, dişli çubuk ve borunun altından dönen lama.
 function hanger(p,axis,r,top,m=S.steel){
  const [x,y,z]=v3(p).toArray(),a=v3(axis).clone().normalize()
  lathe(m,[x,y,z],a,[[r+.0005,-.014],[r+.0045,-.014],[r+.0045,.014],[r+.0005,.014]],24)
  rod(m,[x,y+r+.002,z],[x,top-.004,z],.006,8)
  if(top-y-r>.03)bolt([x,y+r+.004,z],[0,1,0],.0105)
  lathe(m,[x,top,z],[0,-1,0],[[.03,0],[.03,.005],[.012,.006],[0,.006]],16)
 }
 // Borunun duvardan geçtiği yerdeki rozet
 const rosette=(p,n,r,m=S.cast)=>{
  lathe(m,p,n,[[r*2.05,0],[r*2.05,.004],[r*1.95,.008],[r*1.4,.013],[r*1.22,.024],[r*.98,.026]],30)
  ring(v3(p).clone().addScaledVector(v3(n).clone().normalize(),.0075),n,r*1.72,3,q=>screw(q,n,Math.min(.008,r*.14)),.6)
 }
 // Küresel vana gövdesi: akış ekseni, yaka cıvataları, salmastra kutusu ve diş açılmış mil.
 function valve(p,flow,face,r,{L=.15,stem=.27,m=S.cast}={}){
  const a=v3(flow).clone().normalize(),b=v3(face).clone().normalize(),c=a.clone().cross(b),at=(u,w,e=0)=>v3(p).clone().addScaledVector(a,u).addScaledVector(b,w).addScaledVector(c,e),s=r/.042
  put(turned([[r*1.1,-L],[r*1.16,-L*.76],[.054*s,-L*.52],[.069*s,-L*.3],[.077*s,-L*.1],[.077*s,L*.1],[.069*s,L*.3],[.054*s,L*.52],[r*1.16,L*.76],[r*1.1,L]],32),m,p,a)
  for(const e of [-1,1])flange(at(e*L,0),a,r,r*1.98,6,m)
  // Yaka
  lathe(m,at(0,.03*s),b,[[.052*s,0],[.05*s,.05*s],[.057*s,.056*s],[.07*s,.058*s],[.07*s,.068*s]],30)
  lathe(S.rubber,at(0,.098*s),b,[[.067*s,0],[.067*s,.003*s]],26)
  lathe(m,at(0,.101*s),b,[[.0705*s,0],[.0705*s,.01*s],[.066*s,.012*s],[.049*s,.014*s],[.036*s,.024*s],[.025*s,.039*s],[.0235*s,.058*s],[.027*s,.062*s],[.027*s,.07*s],[0,.07*s]],30)
  ring(at(0,.1125*s),b,.0605*s,6,q=>nut(q,b,.0062*s),.5)
  // Salmastra baskısı ve iki saplaması
  const press=new T.CylinderGeometry(.02*s,.02*s,.009*s,20)
  press.scale(1.95,1,.92);press.applyMatrix4(new T.Matrix4().makeBasis(c,b,c.clone().cross(b)));k.add(press,S.brass,...at(0,.186*s).toArray())
  for(const e of [-1,1]){rod(S.bolt,at(0,.168*s,e*.029*s),at(0,.204*s,e*.029*s),.0034*s,8);bolt(at(0,.1905*s,e*.029*s),b,.0062*s,S.bolt,.0062*s,false)}
  lathe(S.brass,at(0,.19*s),b,[[.0155*s,0],[.0145*s,.008*s],[0,.008*s]],18)
  // Mil ve dişleri
  const thread=[[.0088*s,.0]]
  const l=stem-.03-.196*s
  for(let i=0;i<Math.floor(l/.006);i++)thread.push([.0102*s,i*.006+.0015],[.0088*s,i*.006+.004])
  thread.push([.0088*s,l],[0,l])
  lathe(S.bright,at(0,.196*s),b,thread,14)
 }
 // Dökme el çarkı: yerel +Z yüzü. Kollar göbeğe doğru çukurlaşır.
 function wheel(R=.16,spokes=5,m=S.red){
  const r=R*.105
  k.add(new T.TorusGeometry(R,r,12,64),m)
  for(let i=0;i<spokes;i++){
   const a=2*pi*i/spokes+pi/2,c=Math.cos(a),s=Math.sin(a),pts=[[.022,-.012],[R*.35,-.015],[R*.68,-.006],[R*.97,0]].map(([u,z])=>new V(u,0,z))
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),10,1,10,false),at=g.attributes.position,curve=new T.CatmullRomCurve3(pts),o=new V()
   for(let j=0;j<=10;j++){
    curve.getPointAt(j/10,o)
    const w=T.MathUtils.lerp(R*.085,R*.058,j/10)+(j>8?R*.02*(j-8):0),h=R*.045
    for(let n=0;n<=10;n++){const id=j*11+n;at.setXYZ(id,o.x,o.y+(at.getY(id)-o.y)*w,o.z+(at.getZ(id)-o.z)*h)}
   }
   g.computeVertexNormals();k.add(g,m,0,0,0,0,0,a)
  }
  lathe(m,[0,0,-.028],[0,0,1],[[.017,0],[.027,.002],[.031,.012],[.031,.024],[.027,.031],[.017,.033],[0,.033]],24)
  lathe(S.bolt,[0,0,.004],[0,0,1],[[.017,0],[.017,.003],[0,.003]],16)
  nut([0,0,.0065],[0,0,1],.0105)
 }
 // Lamine kutu: kenarları kırık, damar uzun kenar boyunca.
 function plank(m,x,y,z,w,h,d,{rx=0,ry=0,rz=0,c=.004,size=1.28,seed=x*7.3+y*3.1+z*5.7}={}){
  const e=Math.min(c,w*.3,h*.3,d*.3),g=new T.BoxGeometry(w,h,d,1,1,1)
  const dims=[w,h,d],long=dims.indexOf(Math.max(...dims)),pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv
  for(let i=0;i<24;i++){
   const p=[pos.getX(i),pos.getY(i),pos.getZ(i)],n=[nor.getX(i),nor.getY(i),nor.getZ(i)],f=n.findIndex(v=>Math.abs(v)>.5)
   const rest=[0,1,2].filter(j=>j!==f&&j!==long),u=f===long?p[rest[0]]:p[rest[0]],v=f===long?p[rest[1]]*.2:p[long]
   uv.setXY(i,u/size+seed,v/size+seed*1.7)
  }
  if(e<.0015){k.add(g,m,x,y,z,rx,ry,rz);return}
  // Pah: altı yüz içeri alınır, kenar şeritleri aralarını doldurur.
  const P=[],N=[],U=[],push=(p,n,t)=>{P.push(...p);N.push(...n);U.push(...t)}
  const half=dims.map(v=>v/2)
  const quad=(a,b,cc,dd,n)=>{
   const ab=b.map((v,i)=>v-a[i]),ac=cc.map((v,i)=>v-a[i]),cr=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]]
   const flip=cr[0]*n[0]+cr[1]*n[1]+cr[2]*n[2]<0,order=flip?[a,cc,b,a,dd,cc]:[a,b,cc,a,cc,dd]
   const f=n.reduce((best,v,i)=>Math.abs(v)>Math.abs(n[best])+.01?i:best,0),rest=[0,1,2].filter(j=>j!==f&&j!==long)
   for(const p of order)push(p,n,[p[rest[0]]/size+seed,(f===long?p[rest[1]]*.2:p[long])/size+seed*1.7])
  }
  for(let f=0;f<3;f++){
   const [a,b]=[0,1,2].filter(j=>j!==f)
   for(const s of [-1,1]){
    const c4=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const p=[];p[f]=s*half[f];p[a]=i*(half[a]-e);p[b]=j*(half[b]-e);return p})
    const n=[0,0,0];n[f]=s;quad(...c4,n)
   }
   for(const s of [-1,1])for(const t of [-1,1]){
    const p=(l,i)=>{const o=[];o[f]=l*(half[f]-e);o[a]=s*(half[a]-(i?e:0));o[b]=t*(half[b]-(i?0:e));return o}
    const n=[0,0,0];n[a]=s*.7071;n[b]=t*.7071;quad(p(-1,0),p(1,0),p(1,1),p(-1,1),n)
   }
  }
  for(const i of [-1,1])for(const j of [-1,1])for(const l of [-1,1]){
   const s=[i,j,l],n=s.map(v=>v*.577),t=[0,1,2].map(f=>half.map((v,q)=>s[q]*(q===f?v:v-e)))
   if(i*j*l<0)t.reverse()
   for(const p of t)push(p,n,[p[0]/size+seed,p[1]/size])
  }
  const o=new T.BufferGeometry()
  o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setAttribute('uv',new T.Float32BufferAttribute(U,2))
  k.add(o,m,x,y,z,rx,ry,rz)
 }
 // Kenarı kırık sac ve döküm kutular aynı yolla.
 const block=(m,x,y,z,w,h,d,c=.004,extra={})=>plank(m,x,y,z,w,h,d,{c,...extra})
 // Çizilmiş bir kenarı kalınlaştır.
 function plate(m,shape,depth,p,{bevel=.0025,rx=0,ry=0,rz=0,curve=10,steps=2}={}){
  const g=new T.ExtrudeGeometry(shape,{depth:Math.max(.0002,depth-2*bevel),bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:steps,curveSegments:curve})
  g.translate(0,0,bevel-depth/2);k.add(g,m,...p,rx,ry,rz)
 }
 // Yüzeye yapışan saydam leke: pas akıntısı, kireç, nem.
 function stain(draw,w,h,p,{ry=0,rx=0,size=256}={}){
  const map=k.texture(size,Math.round(size*h/w),draw)
  const m=new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2})
  k.add(new T.PlaneGeometry(w,h),m,...p,rx,ry,0)
 }
 return {S,skin,put,flat,turned,lathe,rod,rivet,bolt,nut,screw,ring,flange,lip,union,run,tee,clamp,hanger,rosette,valve,wheel,plank,block,plate,stain}
}
