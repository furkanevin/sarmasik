import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'

const pi=Math.PI,V=T.Vector3

// Yakından bakılan modeller için parçalar: pahlı levha, köşesi dönülmüş boru, gönyeli
// pervaz, torna işi ve kumaş. UV'ler metre cinsindendir; doku uzun boruda esnemez.
// Köşe renkleri settle() ile dar aralıkların gölgesini taşır. Bu odalarda gölge atan ışık yok.
export function forms(k){
 // Ortak sayaca dokunma: k.rnd'yi tüketmek sonraki odaların sarmaşıklarını kaydırır.
 let seed=1974
 const rnd=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 const tiles=new Map(),made=[]
 const tileOf=m=>tiles.get(m)??1
 function tiled(m,size){tiles.set(m,size);return m}
 function put(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  if(!g.attributes.color)g.setAttribute('color',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3))
  k.add(g,m,x,y,z,rx,ry,rz)
  made.push(g)
  return g
 }
 // Her üçgeni baktığı eksene izdüşür. Lif, parçanın uzun kenarını izler.
 function project(g,m,along){
  if(g.index)g=g.toNonIndexed()
  const p=g.attributes.position,uv=g.attributes.uv,s=tileOf(m),o=rnd(),q=rnd()
  const a=new V(),b=new V(),c=new V()
  if(along===undefined){
   g.computeBoundingBox();g.boundingBox.getSize(a)
   along=a.x>=a.y&&a.x>=a.z?0:a.y>=a.z?1:2
  }
  for(let i=0;i<p.count;i+=3){
   a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a)
   b.cross(c)
   const n=[Math.abs(b.x),Math.abs(b.y),Math.abs(b.z)],axis=n.indexOf(Math.max(...n))
   const v=axis===along?(along+1)%3:along,u=3-axis-v
   for(let j=i;j<i+3;j++)uv.setXY(j,p.getComponent(j,u)/s+o,p.getComponent(j,v)/s+q)
  }
  return g
 }
 const slab=(m,x,y,z,w,h,d,r=.004,rx=0,ry=0,rz=0,soft=1)=>
  put(project(new RoundedBoxGeometry(w,h,d,soft,Math.min(r,w/2.01,h/2.01,d/2.01)),m),m,x,y,z,rx,ry,rz)
 // Köşeleri r yarıçapıyla dönülmüş çizgi.
 function bend(points,r=.05,steps=6){
  const pts=points.map(p=>new V(...p)),out=[pts[0]]
  for(let i=1;i<pts.length-1;i++){
   const a=pts[i-1].clone().sub(pts[i]),b=pts[i+1].clone().sub(pts[i])
   const cut=Math.min(r,a.length()*.49,b.length()*.49)
   a.setLength(cut).add(pts[i]);b.setLength(cut).add(pts[i])
   for(let j=0;j<=steps;j++){
    const t=j/steps
    out.push(a.clone().multiplyScalar((1-t)**2).addScaledVector(pts[i],2*t*(1-t)).addScaledVector(b,t*t))
   }
  }
  out.push(pts.at(-1))
  return out
 }
 const smooth=(points,n)=>new T.CatmullRomCurve3(points.map(p=>new V(...p))).getSpacedPoints(n)
 // Çizgiyi izleyen yuvarlak kesit. r sayı ya da t'ye bağlı işlev; flat kesiti yassılaştırır.
 function sweep(path,r,sides=9,{closed=false,cap=true,flat=1,tile=1}={}){
  const n=path.length,rings=closed?n+1:n,pos=[],nor=[],uv=[],ix=[]
  const at=i=>path[closed?(i+n)%n:Math.min(n-1,Math.max(0,i))]
  const dir=new V(),old=new V(),side=new V(),up=new V(),q=new T.Quaternion(),axis=new V()
  let len=0
  const shift=rnd(),drift=rnd()
  for(let i=0;i<rings;i++){
   dir.copy(at(i+1)).sub(at(i-1)).normalize()
   if(!i){
    side.set(Math.abs(dir.y)>.8?1:0,Math.abs(dir.y)>.8?0:1,0).cross(dir).normalize()
   }else{
    axis.crossVectors(old,dir)
    if(axis.lengthSq()>1e-12){q.setFromAxisAngle(axis.normalize(),Math.acos(Math.min(1,old.dot(dir))));side.applyQuaternion(q)}
    len+=at(i).distanceTo(at(i-1))
   }
   old.copy(dir);up.crossVectors(dir,side)
   const c=at(i),rad=typeof r==='function'?r(i/(rings-1)):r,around=Math.max(1,Math.round(2*pi*rad/tile*4))/4
   for(let j=0;j<=sides;j++){
    const a=j/sides*2*pi,x=Math.cos(a),y=Math.sin(a)
    const n0=side.clone().multiplyScalar(x*flat).addScaledVector(up,y)
    pos.push(c.x+n0.x*rad,c.y+n0.y*rad,c.z+n0.z*rad)
    n0.copy(side).multiplyScalar(x).addScaledVector(up,y*flat).normalize()
    nor.push(n0.x,n0.y,n0.z);uv.push(shift+j/sides*(tile<.9?around:2*pi*rad/tile),drift+len/tile)
    if(i&&j){const e=i*(sides+1)+j,d=e-sides-1;ix.push(d-1,d,e,d-1,e,e-1)}
   }
  }
  if(cap&&!closed)for(const [ring,s] of [[0,-1],[rings-1,1]]){
   const first=pos.length/3,base=ring*(sides+1),d=at(ring+(s<0?1:0)).clone().sub(at(ring-(s<0?0:1))).normalize().multiplyScalar(s)
   pos.push(at(ring).x,at(ring).y,at(ring).z);nor.push(d.x,d.y,d.z);uv.push(0,0)
   for(let j=0;j<=sides;j++){
    pos.push(...pos.slice((base+j)*3,(base+j)*3+3));nor.push(d.x,d.y,d.z);uv.push(.01*Math.cos(j),.01*Math.sin(j))
    if(j)s>0?ix.push(first,first+j,first+j+1):ix.push(first,first+j+1,first+j)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
  return g
 }
 const rod=(m,path,r,sides=9,o={})=>put(sweep(path[0].isVector3?path:path.map(p=>new V(...p)),r,sides,{tile:tileOf(m),...o}),m)
 const wire=(m,pts,r,n=16,sides=6)=>rod(m,smooth(pts,n),r,sides)
 // Torna: profilin sert kenarları keskin kalır.
 function turn(m,x,y,z,pts,rx=0,rz=0,n=28,crease=.55){
  let g=new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n)
  const uv=g.attributes.uv,s=tileOf(m),r=Math.max(...pts.map(p=>p[0]))
  let len=0
  const run=pts.map((p,i)=>len+=i?Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]):0),o=rnd()
  for(let i=0;i<=n;i++)for(let j=0;j<pts.length;j++)uv.setXY(i*pts.length+j,i/n*2*pi*r/s+o,run[j]/s)
  g=toCreasedNormals(g,crease)
  return put(g,m,x,y,z,rx,0,rz)
 }
 const disk=(m,x,y,z,r,h,rx=0,rz=0,n=24,e=Math.min(.002,h*.25,r*.25))=>{
  const g=new T.LatheGeometry([[0,-h/2],[r-e,-h/2],[r,-h/2+e],[r,h/2-e],[r-e,h/2],[0,h/2]].map(p=>new T.Vector2(...p)),n)
  return put(project(toCreasedNormals(g,.55),m),m,x,y,z,rx,0,rz)
 }
 // Geniş yatay yüzey. Ara köşeleri kenar gölgesinin bütün tepsiyi karartmasını önler.
 const plate=(m,x,y,z,w,h,d)=>put(project(new T.BoxGeometry(w,h,d,Math.ceil(w/.05),Math.ceil(h/.05),Math.ceil(d/.05)),m),m,x,y,z)
 const ring=(m,x,y,z,r,t,rx=pi/2,n=28,ry=0,arc=2*pi)=>{
  const path=Array.from({length:arc<6.28?n+1:n},(_,i)=>new V(r*Math.cos(i/n*arc),r*Math.sin(i/n*arc),0))
  return put(sweep(path,t,7,{closed:arc>=6.28,tile:tileOf(m)}),m,x,y,z,rx,ry)
 }
 const knob=(m,x,y,z,r)=>put(new T.SphereGeometry(r,16,10),m,x,y,z)
 // Cıvata: pul, altıgen baş ve dişin ucu. dir: 'x','y','z' ya da '-x' gibi.
 function bolt(m,x,y,z,r,dir='z'){
  const s=dir[0]==='-'?-1:1,a=dir.at(-1),rx=a==='z'?s*pi/2:a==='y'&&s<0?pi:0,rz=a==='x'?-s*pi/2:0
  const g=toCreasedNormals(new T.LatheGeometry([[0,0],[r*1.5,0],[r*1.5,r*.18],[r*1.02,r*.2]].map(p=>new T.Vector2(...p)),12),.5)
  put(g,m,x,y,z,rx,0,rz)
  const h=toCreasedNormals(new T.CylinderGeometry(r*.88,r,r*.72,6).translate(0,r*.54,0).rotateY(rnd()*2),.4)
  put(h,m,x,y,z,rx,0,rz)
 }
 // Yarıklı bombe başlı vida.
 function screw(m,x,y,z,r,dir='z'){
  const s=dir[0]==='-'?-1:1,a=dir.at(-1),rx=a==='z'?s*pi/2:a==='y'&&s<0?pi:0,rz=a==='x'?-s*pi/2:0
  put(new T.LatheGeometry([[r,0],[r*.9,r*.22],[r*.55,r*.4],[0,r*.46]].map(p=>new T.Vector2(...p)),10),m,x,y,z,rx,0,rz)
 }
 // Gönyeli çerçeve. profile: içten dışa [taşma, derinlik] çokgeni. sides: üst, sağ, alt, sol.
 function frame(m,x,y,z,w,h,profile,sides=[1,1,1,1]){
  const s=tileOf(m),q=(a,b,[o,d])=>[a*(w/2+o),b*(h/2+o),d]
  const corners=[[-1,1],[1,1],[1,-1],[-1,-1]]
  corners.forEach((c,i)=>{
   if(!sides[i])return
   const e=corners[(i+1)%4],pos=[],uv=[],shift=rnd()
   let run=0
   for(let j=0;j<profile.length;j++){
    const a=profile[j],b=profile[(j+1)%profile.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])
    const [p0,p1,p2,p3]=[q(...c,a),q(...e,a),q(...e,b),q(...c,b)]
    pos.push(...p0,...p1,...p2,...p0,...p2,...p3)
    const u=i%2?1:0
    for(const [p,v] of [[p0,run],[p1,run],[p2,run+l],[p0,run],[p2,run+l],[p3,run+l]])uv.push(v/s+shift,p[u]/s+shift)
    run+=l
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.computeVertexNormals()
   put(toCreasedNormals(g,.62),m,x,y,z)
  })
 }
 // Izgaradan kalınlığı olan kumaş: üst yüz, alt yüz ve kenar dikişi.
 // point(i,j) konumu verir. tint(i,j) isteğe bağlı koyuluk.
 function fabric(m,nu,nv,w,d,point,thick=.003,tint){
  const n=nu*nv,s=tileOf(m),flat=new T.BufferGeometry(),pos=new Float32Array(n*3),uv=new Float32Array(n*2),ix=[]
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
   const p=point(i,j),e=j*nu+i
   pos.set(p,e*3);uv[e*2]=i/(nu-1)*w/s;uv[e*2+1]=j/(nv-1)*d/s
   if(i&&j)ix.push(e-nu-1,e-1,e-nu,e-nu,e-1,e)
  }
  flat.setAttribute('position',new T.BufferAttribute(pos,3));flat.setAttribute('uv',new T.BufferAttribute(uv,2));flat.setIndex(ix)
  flat.computeVertexNormals()
  const nor=flat.attributes.normal.array,back=new Float32Array(n*3)
  for(let i=0;i<n*3;i++)back[i]=pos[i]-nor[i]*thick
  const rim=[]
  for(let i=0;i<nu-1;i++)rim.push([i,i+1]),rim.push([n-1-i,n-2-i])
  for(let j=0;j<nv-1;j++)rim.push([(j+1)*nu,j*nu]),rim.push([j*nu+nu-1,(j+1)*nu+nu-1])
  const P=[...pos,...back],N=[...nor,...Array.from(nor,v=>-v)],U=[...uv,...uv],I=[...ix]
  for(let i=0;i<ix.length;i+=3)I.push(ix[i]+n,ix[i+2]+n,ix[i+1]+n)
  const a=new V(),b=new V(),c=new V()
  for(const [e,f] of rim){
   const o=P.length/3
   a.fromArray(pos,e*3);b.fromArray(pos,f*3).sub(a);c.fromArray(nor,e*3);b.cross(c).normalize()
   for(const [src,id] of [[pos,e],[pos,f],[back,f],[back,e]]){P.push(src[id*3],src[id*3+1],src[id*3+2]);N.push(b.x,b.y,b.z);U.push(uv[id*2],uv[id*2+1])}
   I.push(o,o+2,o+1,o,o+3,o+2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I)
  if(tint){
   const col=new Float32Array(P.length).fill(1)
   for(let i=0;i<n;i++){const v=tint(i%nu,Math.floor(i/nu));for(let q=0;q<3;q++)col[i*3+q]=col[(i+n)*3+q]=v}
   g.setAttribute('color',new T.BufferAttribute(col,3))
  }
  return put(g,m)
 }
 // Kurulan parçaların birbirine, zemine ve duvara düşürdüğü yumuşak karanlık.
 // Parçalar kaba bir ızgaraya işlenir, her köşeden kısa ışınlar yürütülür.
 const dirs=Array.from({length:20},(_,i)=>{const y=1-(2*i+1)/20,r=Math.sqrt(1-y*y);return [r*Math.cos(i*2.4),y,r*Math.sin(i*2.4)]})
 function settle({cell=.014,reach=.24,low=.2,floor=0,walls=[],only}={}){
  const list=only??made,box=new T.Box3(),b=new T.Box3()
  for(const g of list){g.computeBoundingBox();box.union(b.copy(g.boundingBox))}
  const o=box.min,nx=Math.ceil((box.max.x-o.x)/cell)+1,ny=Math.ceil((box.max.y-o.y)/cell)+1,nz=Math.ceil((box.max.z-o.z)/cell)+1
  const solid=new Uint8Array(nx*ny*nz)
  for(const g of list){
   const p=g.attributes.position.array,ix=g.index?.array,count=ix?ix.length:p.length/3
   for(let i=0;i<count;i+=3){
    const a=(ix?ix[i]:i)*3,c=(ix?ix[i+1]:i+1)*3,d=(ix?ix[i+2]:i+2)*3
    const ux=p[c]-p[a],uy=p[c+1]-p[a+1],uz=p[c+2]-p[a+2],vx=p[d]-p[a],vy=p[d+1]-p[a+1],vz=p[d+2]-p[a+2]
    const nu=Math.ceil(Math.hypot(ux,uy,uz)/cell/.8),nv=Math.ceil(Math.hypot(vx,vy,vz)/cell/.8)
    for(let e=0;e<=nu;e++)for(let f=0;f<=nv;f++){
     const s=e/(nu||1),t=f/(nv||1);if(s+t>1.001)continue
     const x=(p[a]+ux*s+vx*t-o.x)/cell|0,y=(p[a+1]+uy*s+vy*t-o.y)/cell|0,z=(p[a+2]+uz*s+vz*t-o.z)/cell|0
     solid[(z*ny+y)*nx+x]=1
    }
   }
  }
  const steps=Math.ceil(reach/cell/1.25),seen=new Map()
  for(const g of list){
   const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color.array
   for(let i=0;i<p.length;i+=3){
    // 2,5 mm'lik yer ve kaba yön tek sayıda. Metin anahtarı açılışı uzatıyordu.
    const key=(((Math.floor(p[i]*400)+8192)*16384+Math.floor(p[i+1]*400)+8192)*16384+Math.floor(p[i+2]*400)+8192)*343
     +(Math.round(n[i]*3)+3)*49+(Math.round(n[i+1]*3)+3)*7+Math.round(n[i+2]*3)+3
    let v=seen.get(key)
    if(v===undefined){
     let hit=0,all=0
     const X=p[i]+n[i]*cell*1.8,Y=p[i+1]+n[i+1]*cell*1.8,Z=p[i+2]+n[i+2]*cell*1.8
     for(const [a,b0,d] of dirs){
      const dot=a*n[i]+b0*n[i+1]+d*n[i+2],s=dot<0?-1:1,w=Math.abs(dot);all+=w
      for(let j=0;j<steps;j++){
       const t=(j+.4)*cell*1.25*s,x=X+a*t,y=Y+b0*t,z=Z+d*t
       let on=y<floor
       for(const [q,at,sign] of walls)if(((q==='x'?x:z)-at)*sign<0)on=true
       if(!on){
        const e=(x-o.x)/cell|0,f=(y-o.y)/cell|0,h=(z-o.z)/cell|0
        on=x>=o.x&&y>=o.y&&z>=o.z&&e<nx&&f<ny&&h<nz&&solid[(h*ny+f)*nx+e]
       }
       if(on){hit+=w*(1-j/steps*.75);break}
      }
     }
     v=low+(1-low)*Math.pow(1-hit/all,1.25);seen.set(key,v)
    }
    c[i]*=v;c[i+1]*=v;c[i+2]*=v
   }
  }
  made.length=0
 }
 // Pas akıntısı, el kiri gibi yere bağlı renkler. fn(x,y,z,nx,ny,nz) -> [r,g,b] çarpanı
 function stain(list,fn){
  for(const g of list){
   const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color.array
   for(let i=0;i<p.length;i+=3){
    const v=fn(p[i],p[i+1],p[i+2],n[i],n[i+1],n[i+2]);if(!v)continue
    c[i]*=v[0];c[i+1]*=v[1];c[i+2]*=v[2]
   }
  }
 }
 return {...k,rnd,made,tiled,knob,put,project,slab,plate,bend,smooth,sweep,rod,wire,turn,disk,ring,bolt,screw,frame,fabric,settle,stain}
}
export function unpack({nu,nv,xyz}){
 const raw=Uint8Array.from(atob(xyz),c=>c.charCodeAt(0)),a=new Int16Array(raw.buffer)
 return {nu,nv,point:(i,j)=>{const e=(j*nu+i)*3;return [a[e]/10000,a[e+1]/10000,a[e+2]/10000]}}
}
