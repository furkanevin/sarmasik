import * as T from 'three'
import {mergeGeometries as merge} from 'three/addons/utils/BufferGeometryUtils.js'

// Three tüm parçalar için aynı indeks düzenini istiyor. Paylaşılan köşeleri
// çoğaltmak yerine yalnızca indeksi olmayan parçaya sıralı bir indeks ekle.
export function mergeGeometries(parts){
 for(const g of parts){
  if(g.index)continue
  const n=g.attributes.position.count
  const ix=n>65535?new Uint32Array(n):new Uint16Array(n)
  for(let i=0;i<n;i++)ix[i]=i
  g.setIndex(new T.BufferAttribute(ix,1))
 }
 return merge(parts)
}

// Büyük sabit gruplarda tek bir sandalye bütün odayı altı küp gölge
// yüzüne taşımasın. Saydam yüzeylerin çizim sırasına dokunma.
export function batches(groups){
 const result=[]
 for(const [m,parts] of groups){
  if(m.transparent||parts.reduce((n,g)=>n+g.attributes.position.count,0)<12000){
   result.push([m,parts]);continue
  }
  const bins=new Map(),p=new T.Vector3()
  for(const g of parts){
   g.computeBoundingBox()
   g.boundingBox.getCenter(p)
   const key=Math.round(p.x/2.5)+','+Math.round(p.z/2.5)
   if(!bins.has(key))bins.set(key,[])
   bins.get(key).push(g)
  }
  for(const bin of bins.values())result.push([m,bin])
 }
 return result
}
