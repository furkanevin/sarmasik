import * as T from 'three'

// Yaralıyken yere düşen damlalar: yürürken seyrek ve yönlü, dururken aynı yerde birikir. Bir buçuk dakikada diner.
const N=36,SURE=95
export function bloodTrail(scene){
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d')
 const g=(X,Y,r)=>{const q=x.createRadialGradient(X-r*.2,Y-r*.2,r*.1,X,Y,r);q.addColorStop(0,'#3a0505f5');q.addColorStop(.72,'#260303f0');q.addColorStop(.9,'#1a0202c0');q.addColorStop(1,'#1a020200');x.fillStyle=q;x.beginPath();x.arc(X,Y,r,0,7);x.fill()}
 g(64,64,30);for(let i=0;i<13;i++){const a=i*.483*Math.PI+Math.sin(i*7)*.3,d=33+14*Math.abs(Math.sin(i*3.1));g(64+Math.cos(a)*d,64+Math.sin(a)*d,2+3.4*Math.abs(Math.sin(i*5.3)))}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const m=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.22,polygonOffset:true,polygonOffsetFactor:-4}),N)
 m.name='Kan damlaları';m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.visible=false;scene.add(m)
 const o=new T.Object3D();let i=0,yol=0,dur=0,sure=0,px=0,pz=0
 function damla(a,b,h,r){o.position.set(a+(Math.random()-.5)*.16,h+.004+i%7*.0004,b+(Math.random()-.5)*.16);o.rotation.y=Math.random()*6.28;o.scale.set(r*(.8+.5*Math.random()),1,r);o.updateMatrix();m.setMatrixAt(i%N,o.matrix);m.instanceMatrix.needsUpdate=true;i++;m.count=Math.min(N,i);m.visible=true}
 return {update(dt,{x,z,h,hurt,on}){
  if(!hurt){sure=0;return}
  if(!on||!dt)return
  sure+=dt;const l=Math.hypot(x-px,z-pz);px=x;pz=z;if(sure>SURE||l>1)return
  const az=1-sure/SURE;yol+=l;dur=l<.004?dur+dt:0
  if(yol>1.1+1.6*(1-az)){yol=0;damla(x,z,h,.05+.05*az*Math.random())}
  if(dur>1.6){dur=0;damla(x,z,h,.05+.04*az)}
 }}
}
