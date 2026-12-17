import * as T from 'three'

// Curved leaves, uneven fore-edges and a stitched gutter for the open folio.
export function journal({add,rand,leather,box,ivyMap}){
 const page=document.createElement('canvas')
 page.width=1536;page.height=1024
 const c=page.getContext('2d')
 const g=c.createLinearGradient(0,0,1536,0)
 for(const [i,col] of [[0,'#a4845e'],[.08,'#ded0ab'],[.38,'#e1cba5'],[.485,'#b2956e'],[.5,'#3d2815'],[.53,'#c9ad7e'],[.64,'#e6d3ac'],[.92,'#dcc69c'],[1,'#ac8658']])g.addColorStop(i,col)
 c.fillStyle=g;c.fillRect(0,0,1536,1024)
 for(let j=0;j<50000;j++){
  c.fillStyle=j%2?'#5e391216':'#f3dfa420'
  c.fillRect(rand()*1536,rand()*1024,1+rand()**5*13,rand()*6)
 }
 for(let j=0;j<300;j++){
  c.fillStyle='#64411910'
  c.beginPath();c.arc(rand()*1536,rand()*1024,rand()**4*29,0,7);c.fill()
 }
 c.strokeStyle='#82643d';c.fillStyle='#332819';c.textAlign='center'
 for(let i=0;i<2;i++){
  c.strokeRect(53+i*768,55,662,917)
  c.font='22px Georgia'
  c.fillText(i?'F L O R A    D O M E S T I C A':'T A B U L A    X I V',384+i*768,112)
  c.fillText(142+i,384+i*768,941)
 }
 c.font='italic 58px Georgia';c.fillText('Hedera helix',1152,214)
 c.font='italic 32px Georgia';c.fillText('Araliaceae',384,872)
 c.save()
 c.translate(387,408);c.rotate(-.27);c.drawImage(ivyMap,-253,-211,513,568);c.restore()
 c.lineWidth=8;c.strokeStyle='#574226';c.beginPath();c.moveTo(355,303);c.bezierCurveTo(246,205,143,698,433,787);c.stroke()
 c.textAlign='left';c.fillStyle='#271b12'
 const lines=['Duvarın nem tuttuğu yerde başlıyor.','Önce saç teli kadar ince, sonra bir','gecede parmak kalınlığında.','','Dün kapının dibinde kestiğim dal','bu sabah merdivenin altından çıktı.','Kökünü hâlâ bulamadım.','','Gece suyun sesini dinledim.','Evde açık bir musluk yok.','','Bir sonraki denemede önce','beslemeyi kes.']
 c.font='bold italic 32px Georgia'
 lines.forEach((line,i)=>c.fillText(line,877,308+i*43,552))
 c.lineWidth=3;c.strokeStyle='#7a2912';c.beginPath();c.moveTo(875,834);c.lineTo(1070,830);c.stroke()
 const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const face=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.89})
 // The page block is one solid with a filtered edge texture. Stacked sheets seen edge-on
 // shimmered as the camera breathed.
 const edge=document.createElement('canvas')
 edge.width=8;edge.height=512
 const e=edge.getContext('2d')
 // Its own generator: the shared seed must reach the vines in the same state as before.
 let edgeSeed=9187
 const r=()=>(edgeSeed=Math.imul(1664525,edgeSeed)+1013904223>>>0)/4294967296
 const fade=e.createLinearGradient(0,0,0,512)
 fade.addColorStop(0,'#b49d76');fade.addColorStop(.12,'#e2d2ad');fade.addColorStop(.85,'#ddcca4');fade.addColorStop(1,'#c9b58c')
 e.fillStyle=fade;e.fillRect(0,0,8,512)
 for(let y=0;y<512;y+=3+Math.floor(r()*4)){
  e.fillStyle=r()<.5?'#7a64403a':'#fff4d830'
  e.fillRect(0,y,8,1+Math.floor(r()*2))
 }
 // Signatures leave slightly darker seams every few dozen leaves.
 for(let y=30+r()*20;y<500;y+=38+r()*22){e.fillStyle='#6b56364d';e.fillRect(0,y,8,2)}
 const edgeMap=new T.CanvasTexture(edge);edgeMap.colorSpace=T.SRGBColorSpace;edgeMap.anisotropy=8
 const pages=new T.MeshStandardMaterial({map:edgeMap,color:0xf4e2c6,roughness:.9})
 // The board edge is plain leather: the grain maps shimmered on a 14 mm face.
 const board=new T.MeshStandardMaterial({color:0x3b2a1d,roughness:.68})
 box(board,0,.959,0,.532,.014,.363)
 const W=.256,D=.172,base=.966
 const top=x=>{const u=Math.abs(x)*3.91;return base+.028+.039*(1-Math.exp(-u*10))-.022*u*u-.014}
 for(let i=0;i<=14;i++){
  // Draw in the original order so the seeded layout that follows is unchanged.
  const dx=rand()*.002,dz=rand()*.003,ry=rand()*.012
  if(i<14)continue
  const geo=new T.PlaneGeometry(2*W,2*D,48,3)
  geo.rotateX(-Math.PI/2)
  const a=geo.attributes.position
  for(let j=0;j<a.count;j++)a.setY(j,top(a.getX(j)))
  geo.computeVertexNormals()
  add(geo,face,dx,0,dz,0,ry)
  // Head, tail and fore-edges; v runs from the board to the top leaf so the lines follow the curve.
  const pos=[],uv=[],idx=[]
  function wall(points){
   const start=pos.length/3
   points.forEach(([x,z,t],k)=>{
    const h=top(x)-.0008
    pos.push(x,base,z, x,h,z);uv.push(t,0, t,1)
    if(k)idx.push(start+2*k-2,start+2*k,start+2*k-1, start+2*k-1,start+2*k,start+2*k+1)
   })
  }
  for(const z of [D,-D])wall(Array.from({length:65},(_,k)=>{const x=-W+2*W*k/64;return [z>0?x:-x,z,k/64*6]}))
  for(const x of [W,-W])wall([[x,x>0?D:-D,0],[x,x>0?-D:D,4]])
  const block=new T.BufferGeometry()
  block.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  block.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  block.setIndex(idx);block.computeVertexNormals()
  // Leaf edges are not a flat wall: each sheet curls slightly toward the light above,
  // so the normals lean upward and the edge takes the lamp's colour like the pages do.
  const nrm=block.attributes.normal,n=new T.Vector3()
  for(let j=0;j<nrm.count;j++){n.fromBufferAttribute(nrm,j);n.y+=.75;n.normalize();nrm.setXYZ(j,n.x,n.y,n.z)}
  add(block,pages,dx,0,dz,0,ry)
 }
}
