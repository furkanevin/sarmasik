import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

export async function stackBooks(scene){
 const loader=new GLTFLoader()
 const {scene:library}=window.embedded?await loader.parseAsync(window.embedded.volumes,''):await loader.loadAsync('/volumes.gltf')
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

