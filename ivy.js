import * as T from 'three'

// Each leaf is bent along its midrib. The stem meets the notch at the top.
function ivySkin(rand){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 const shape=new Path2D('M256 96 Q183 21 96 21 Q130 103 123 155 Q68 174 9 147 Q66 283 175 299 Q207 427 256 507 Q296 389 345 296 Q441 267 505 149 Q450 168 394 148 Q383 100 418 16 Q307 48 256 96Z')
 c.clip(shape)
 const g=c.createRadialGradient(255,132,14,242,187,300)
 g.addColorStop(0,'#465422');g.addColorStop(.53,'#778347');g.addColorStop(1,'#a6a45c')
 c.fillStyle=g;c.fillRect(0,0,512,512)
 for(let j=0;j<8000;j++){
  c.fillStyle=rand()<.5?'#26361019':'#d7dd9e18'
  c.beginPath();c.arc(rand()*512,rand()*512,rand()**3*12,0,7);c.fill()
 }
 function vein(x,y,u,v,w){
  c.lineWidth=w*1.37;c.strokeStyle=w>2?'#e6d984bd':'#decf8e66'
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(u-x)*.58,y+(v-y)*.44,u,v);c.stroke()
  if(w>2)for(let j=1;j<9;j++){
   const t=j/10,k=j%2?1:-1,px=x+(u-x)*t,py=y+(v-y)*t
   vein(px,py,px+(u-x)*.15-k*(v-y)*.15,py+(v-y)*.16+k*(u-x)*.15,1.42)
  }
 }
 for(const [x,y] of [[15,150],[105,27],[412,19],[500,152],[256,498]])vein(256,96,x,y,4)
 c.strokeStyle='#b79b52';c.lineWidth=5;c.stroke(shape)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map,alphaTest:.39,vertexColors:true,side:T.DoubleSide,roughness:.56})
}
export function growIvy({rand,add,surface}){
 const leaf=ivySkin(rand),bark=surface('bark_willow',0x85735d,1)
 const tones=[0x829556,0xafbf78,0x647c50,0xe1b06c,0x618a64,0x809469]
 function foliage(pt,s,angle,k,floor){
  const g=new T.PlaneGeometry(1,1,4,5),a=g.attributes.position,colors=[]
  const tint=new T.Color(tones[Math.floor(rand()*tones.length)])
  const curl=rand()*.34-.11
  for(let j=0;j<a.count;j++){
   const u=a.getX(j),v=a.getY(j)-.312
   a.setXYZ(j,u*s,v*s*1.18,s*(.32*Math.abs(u)+curl*v*v+.07*Math.sin(v*6+u*4)))
   const shade=.70-.64*v
   colors.push(tint.r*shade,tint.g*shade,tint.b*shade)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
  g.rotateY((rand()-.5)*1.65).rotateX(-rand()*.75).rotateZ(angle)
  if(floor)g.rotateX(-Math.PI/2)
  add(g,leaf,pt.x,pt.y,pt.z)
 }
 function stalk(points,r){
  const curve=new T.CatmullRomCurve3(points)
  const steps=points.length*2,rings=6
  const tube=new T.TubeGeometry(curve,steps,r,rings)
  const a=tube.attributes.position,uv=tube.attributes.uv,len=curve.getLength()
  for(let i=0;i<=steps;i++){
   const center=curve.getPointAt(i/steps)
   for(let j=0;j<=rings;j++){
    const n=i*(rings+1)+j
    const p=new T.Vector3().fromBufferAttribute(a,n).lerp(center,.83*i/steps)
    a.setXYZ(n,p.x,p.y,p.z);uv.setXY(n,j/rings*.41,i*len/steps/.49)
   }
  }
  add(tube,bark,0,0,0)
 }
 function trail(x,y,z,dx,dy,dz,r,order=0,floor=false){
  const len=Math.hypot(dx,dy,dz)
  if(len<.18)return
  const count=Math.max(4,Math.round(len/.112)),pts=[]
  const phi=rand()*6.28
  for(let j=0;j<=count;j++){
   const t=j/count,bend=Math.sin(t*7+phi)*.094+Math.sin(t*16+phi)*.04
   const lift=.018*Math.sin(t*11+phi)+.013*rand()
   const p=new T.Vector3(x+t*dx+bend*dy/len,y+t*dy+(floor?Math.abs(lift): -bend*dx/len),z+dz*t+(floor?bend:lift))
   if(order===1&&j===0)p.set(x,y,z)
   pts.push(p)
   if(j>0&&rand()<(floor ? .19 : order ? .89 : .76)){
    const k=j%2?1:-1,angle=k*(.36+rand()*1.18),size=(.09+rand()*.124)*(1-.36*t)*(floor ? .7 : 1)
    const end=p.clone().add(new T.Vector3(.045*Math.sin(angle),floor ? .018:-.036,floor ? .024:.039))
    foliage(end,size,angle,k,floor)
    stalk([p,p.clone().lerp(end,.45),end],.003)
   }
   if(!floor&&!order&&j>2&&j<count-2&&rand()<.14){
    trail(p.x,p.y,p.z,(rand()-.5)*.97,dy<0?-.36-rand()*.62:.53,.035,.005,1)
   }
  }
  stalk(pts,r)
 }
return {vine:trail,ivyMap:leaf.map.image,bark,leaf}
}
