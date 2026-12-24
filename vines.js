import * as T from 'three'
import {mergeGeometries} from './batches.js'

// Kımıldayabilen kalın sarmaşık. Her dal birkaç duruş (eğri) taşır; ağırlıklarla karışır,
// ucundan köküne çekilebilir. Kabuk, dalla birlikte kayar. Dış kapıyı (exit-vines.js) ve
// sera perdesini (layout.js) aynı kod kurar.
const V=T.Vector3,{sin,cos,PI,min,max,round,hypot}=Math

// Yaprak: orta damarından kırık, sapı dahil. Orijini sapın dala değdiği yer, +y dışarı.
export function leafShape(curl,fine){
 const g=new T.PlaneGeometry(1,1,...(fine?[4,5]:[2,4])),a=g.attributes.position,colors=[]
 for(let j=0;j<a.count;j++){
  const u=a.getX(j),v=a.getY(j)-.312
  a.setXYZ(j,u,v*1.18-.16,.32*Math.abs(u)+curl*v*v+.07*sin(v*6+u*4))
  const k=.7-.64*v;colors.push(k,k,k)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 // Sap: yaprağın ana damarıyla aynı renkte ince bir şerit.
 const stem=new T.PlaneGeometry(.045,.19,1,2),uv=stem.attributes.uv,p=stem.attributes.position
 for(let j=0;j<uv.count;j++){uv.setXY(j,.5+(uv.getX(j)-.5)*.02,.45);p.setZ(j,.03*sin((p.getY(j)+.095)*8))}
 stem.translate(0,-.085,0);stem.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(uv.count*3).fill(.62),3));stem.computeVertexNormals()
 return mergeGeometries([g,stem])
}
export function vines(parent,{bark,leaf,seed=11,box,name='Sarmaşık',fine=true}){
 let state=seed
 const rnd=()=>(state=Math.imul(1664525,state)+1013904223>>>0)/4294967296
 const limbs=[],leaves=[]
 let mesh,foliage=[],pos,nor
 const tones=[0x829556,0xafbf78,0x647c50,0xe1b06c,0x618a64,0x809469].map(c=>new T.Color(c))
 // states: aynı dalın duruşları. r kökteki yarıçap, tip uçtaki pay, twist: üstüne sarılan ikinci dal.
 function limb({states,r,tip=.35,sides=8,n=40,leaf:density=0,size=.12,knots=1,twist=0,delay=0,sway=1,uv=.5,shrinks=true,face:look,grow:keep,clump=1}){
  const curves=states.map(pts=>new T.CatmullRomCurve3(pts.map(p=>p.isVector3?p:new V(...p)),false,'centripetal').getSpacedPoints(n))
  const phase=rnd()*7,rad=Array.from({length:n+1},(_,i)=>{
   const t=i/n
   return r*(1-(1-tip)*Math.pow(t,1.15))*(1+.13*knots*sin(i*.83+phase)*sin(i*.37+phase*2)+.16*knots*max(0,sin(i*.21+phase*3))**6)
  })
  let len=0;for(let i=1;i<=n;i++)len+=curves[0][i].distanceTo(curves[0][i-1])
  const it={curves,rad,n,sides,len,delay,sway,uv:len/uv,phase,shrinks,look,keep,at:Array.from({length:n+1},()=>new V()),side:Array.from({length:n+1},()=>new V()),up:Array.from({length:n+1},()=>new V()),grow:1,w:states.map((_,i)=>i?0:1)}
  limbs.push(it)
  const count=round(len*density)
  for(let i=0;i<count;i++){
   const t=min(.985,(i+rnd()*1.1)/count),a=(rnd()-.5)*2.6,s=(.55+rnd()*rnd()*1.35)*size
   // Yapraklar öbek öbek; aralarında dal çıplak kalır.
   if(clump&&sin(t*len*4.3+phase*2)+.7*sin(t*len*10.7+phase)<-.25-.5*rnd())continue
   leaves.push({it,t,a,s,spin:(i%2?1:-1)*(.3+rnd()*1.1),lean:(rnd()-.5)*1.3,dip:.15+rnd()*.7,kind:i%2,tone:tones[Math.floor(rnd()*6)],shade:.72+rnd()*.4,fall:rnd(),drop:rnd()})
  }
  if(twist){
   // İkinci dal birincinin çevresinde döner; aynı duruşlarla birlikte hareket eder.
   const turns=len*twist,off=rnd()*7
   limb({states:curves.map(c=>c.map((p,i)=>{
     const d=c[min(n,i+1)].clone().sub(c[max(0,i-1)]).normalize(),u=new V(0,0,1).cross(d).normalize(),w=d.clone().cross(u),a=off+i/n*turns*2*PI,q=rad[i]*1.22
     return p.clone().addScaledVector(u,cos(a)*q).addScaledVector(w,sin(a)*q)
    })),r:r*.42,tip,sides:max(5,sides-2),n,leaf:0,knots:.6,delay,sway,uv:uv*.7,shrinks,face:look,grow:keep})
  }
  return it
 }
 // Yere, kapının önüne serpilmiş ya da düşecek yapraklar (exit-vines.js düşen payı kullanır).
 const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),S=new V(),P=new V(),D=new V(),O=new V(),Up=new V(0,1,0),B=new T.Matrix4(),X=new V(),Yv=new V(),Z=new V(),C=new T.Color()
 function finish(){
  const vs=limbs.reduce((s,l)=>s+(l.n+1)*(l.sides+1),0),index=[],uv=new Float32Array(vs*2)
  pos=new Float32Array(vs*3);nor=new Float32Array(vs*3)
  let base=0
  for(const l of limbs){
   l.base=base
   for(let i=0;i<=l.n;i++)for(let j=0;j<=l.sides;j++){
    const e=base+i*(l.sides+1)+j
    if(i&&j){const d=e-l.sides-1;index.push(d-1,d,e-1,d,e,e-1)}
   }
   base+=(l.n+1)*(l.sides+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(index)
  g.boundingBox=box.clone();g.boundingSphere=box.getBoundingSphere(new T.Sphere())
  mesh=new T.Mesh(g,bark);mesh.name=name+' / dal';mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh)
  for(const kind of [0,1]){
   const own=leaves.filter(l=>l.kind===kind)
   if(!own.length)continue
   const m=new T.InstancedMesh(leafShape(kind?.23:-.08,fine),leaf,own.length)
   m.name=name+' / yaprak';m.castShadow=m.receiveShadow=true;m.userData.bounds=box
   m.boundingSphere=box.getBoundingSphere(new T.Sphere())
   own.forEach((l,i)=>{l.mesh=m;l.i=i;m.setColorAt(i,C.copy(l.tone).multiplyScalar(l.shade))})
   foliage.push(m);parent.add(m)
  }
  draw()
 }
 // floor: kopan yaprakların düştüğü yükseklik. jitter: küçük, sinirli titreme (m).
 function draw({time=0,jitter=0,loose=0}={}){
  const uv=mesh.geometry.attributes.uv.array
  for(const l of limbs){
   const {n,sides,curves,w,at,side,up,rad}=l
   for(let i=0;i<=n;i++){
    // Kökten uca t; dal kısalırken noktalar aynı yolun daha kısa parçasına dizilir.
    const f=max(0,i/n*l.grow*n),a=min(n-1,Math.floor(f)),k=f-a,p=at[i].set(0,0,0)
    for(let s=0;s<curves.length;s++)if(w[s])p.addScaledVector(curves[s][a],w[s]*(1-k)).addScaledVector(curves[s][a+1],w[s]*k)
    if(jitter){
     const free=sin(min(1,i/n*1.6)*PI*.5)*l.sway*jitter
     p.x+=free*sin(time*7.1+i*.31+l.phase*3);p.y+=free*.6*sin(time*8.7+i*.23+l.phase);p.z+=free*.7*(.5+.5*sin(time*6.3+i*.4+l.phase*2))
    }
   }
   for(let i=0;i<=n;i++){
    D.subVectors(at[min(n,i+1)],at[max(0,i-1)]);if(D.lengthSq()<1e-12)D.set(0,1,0);D.normalize()
    if(!i)side[0].set(.31,.17,.93).cross(D).normalize()
    else{side[i].copy(side[i-1]).addScaledVector(D,-side[i-1].dot(D));if(side[i].lengthSq()<1e-6)side[i].set(1,0,0).cross(D);side[i].normalize()}
    up[i].crossVectors(D,side[i])
    // Uç, kısalan dalda da sivri kalır.
    const left=(1-i/n)*l.grow*n,r=l.grow<.012?0:rad[min(n,round(i/n*l.grow*n))]*min(1,.12+left/5)
    for(let j=0;j<=sides;j++){
     const a=j/sides*2*PI,c=cos(a),s=sin(a),e=l.base+i*(sides+1)+j
     const x=side[i].x*c+up[i].x*s,y=side[i].y*c+up[i].y*s,z=side[i].z*c+up[i].z*s
     nor[e*3]=x;nor[e*3+1]=y;nor[e*3+2]=z
     pos[e*3]=at[i].x+x*r;pos[e*3+1]=at[i].y+y*r;pos[e*3+2]=at[i].z+z*r
     uv[e*2]=j/sides*max(.12,rad[0]*2*PI/.49);uv[e*2+1]=(i/n*l.grow+1-l.grow)*l.uv
    }
   }
  }
  for(const q of ['position','normal','uv'])mesh.geometry.attributes[q].needsUpdate=true
  for(const l of leaves){
   const {it,t}=l,gone=t>it.grow,i=min(it.n,max(0,round(min(t,it.grow)/max(.001,it.grow)*it.n)))
   P.copy(it.at[i]);O.copy(it.side[i]).multiplyScalar(cos(l.a+1.57)).addScaledVector(it.up[i],sin(l.a+1.57))
   // Yaprak odaya bakar, ucu aşağı sarkar.
   Z.copy(it.look??face).addScaledVector(O,.45).normalize();if(Z.y<-.4)Z.y=-.4
   X.crossVectors(Up,Z).normalize();Yv.crossVectors(Z,X)
   B.makeBasis(X,Yv,Z);Q.setFromRotationMatrix(B)
   E.set(-l.dip-(jitter?.3*jitter*40*sin(time*9+l.a*5):0)-loose*.5*l.drop,l.lean*.7,l.spin);Q.multiply(q2.setFromEuler(E))
   P.addScaledVector(Z,it.rad[i]*1.05+.004)
   const s=gone?0:l.s*min(1,(it.grow-t)*it.n/2+.25)
   if(l.fallen)l.fallen(P,Q,S.setScalar(l.s),gone);else S.setScalar(max(.0001,s))
   l.mesh.setMatrixAt(l.i,M.compose(P,Q,S))
  }
  for(const m of foliage)m.instanceMatrix.needsUpdate=true
 }
 const face=new V(0,0,1),q2=new T.Quaternion()
 return {limb,limbs,leaves,rnd,finish,draw,face,get meshes(){return [mesh,...foliage]}}
}
