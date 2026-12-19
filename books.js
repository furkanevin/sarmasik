import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export async function stackBooks(scene,shelves){
 const loader=new GLTFLoader()
 const {scene:library}=window.embedded?await loader.parseAsync(window.embedded.volumes,''):await loader.loadAsync('/volumes.gltf')
 fillShelves(scene,library,shelves)
 let base=.952
 const books=[
  [3,1.74,.07,-.47,3.34],[11,1.65,-.09,-.45,3.36],
  [14,1.54,.26,-.495,3.32],[6,1.49,.18,-.45,3.31],
  [17,1.32,-.21,-.465,3.29]
 ]
 for(const [index,scale,angle,z,x] of books){
  const book=library.children.slice().find(o=>o.name.endsWith("book"+String(index+1).padStart(2,"0")))
  book.scale.setScalar(scale)
  book.rotation.set(0,-Math.PI/2+angle,-Math.PI/2,'YXZ')
  book.position.set(0,0,0)
  const bounds=new T.Box3().setFromObject(book,true)
  const mid=bounds.getCenter(new T.Vector3())
  book.position.set(x-mid.x,base-bounds.min.y,z-mid.z)
  base+=bounds.max.y-bounds.min.y-.001
  book.traverse(o=>{
   if(!o.isMesh)return
   o.castShadow=o.receiveShadow=true
   o.material=o.material.clone()
   if(o.material.map)o.material.map.anisotropy=8
   o.material.color.setHex(o.material.name.includes('cover')?[0xc4afa0,0xa5bcac,0xcb9678,0xb6a192,0xbfc9b3][books.findIndex(b=>b[0]===index)]:0xc4b399)
  })
  scene.add(book)
 }
}

// Aynı cilt ve kâğıt dokularını paylaşan kitaplar her raf için birlikte çizilir.
function fillShelves(scene,library,shelves){
 const materials=new Map(),tints=[0xb79781,0x788579,0xc59476,0xa77963,0x838ba1]
 let i=0
 for(const {matrix,width} of shelves){
  const groups=new Map()
  let x=0
  while(x<width){
   const book=library.children[(i*7+3)%library.children.length]
   const height=.92+.22*Math.sin(i*.45)**2+.09*Math.cos(i*1.9)
   const scale=1.32+.34*Math.cos(i*.88)
   const w=new T.Box3().setFromObject(book,true).getSize(new T.Vector3()).x*scale
   if(x+w>width)break
   const pose=new T.Matrix4().makeRotationY(.038*Math.sin(i*8)).scale(new T.Vector3(scale,height,height))
   pose.setPosition(x+w/2,0,.016*Math.sin(i*4.06)).premultiply(matrix)
   book.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry.clone().applyMatrix4(pose)
    const tint=new T.Color(o.material.name.includes('cover')?tints[Math.floor(i/4)%tints.length]:0xb9a782)
    tint.multiplyScalar(.88+.12*Math.sin(i*3.8))
    const rgb=new Float32Array(g.attributes.position.count*3)
    for(let k=0;k<rgb.length;k+=3)tint.toArray(rgb,k)
    g.setAttribute('color',new T.BufferAttribute(rgb,3))
    if(!groups.has(o.material))groups.set(o.material,[])
    groups.get(o.material).push(g)
   })
   x+=w+.001;i++
  }
  for(const [source,parts] of groups){
   if(!materials.has(source)){
    const material=source.clone();material.vertexColors=true
    materials.set(source,material)
   }
   const m=new T.Mesh(mergeGeometries(parts),materials.get(source))
   m.castShadow=m.receiveShadow=true;scene.add(m)
  }
 }
}
