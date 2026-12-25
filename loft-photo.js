import * as T from 'three'

// Oyuncunun gözleri kapalıyken, odaya taşınmadan önce yalnız bir poz.
export function printPhoto(g,print){
 const {renderer:r,scene,gardener}=g,p=gardener?.passed
 print.visible=false
 if(!p?.eye||!p.at||!r)return
 const w=320,h=400,cam=new T.PerspectiveCamera(67,w/h,.045,30)
 cam.position.fromArray(p.eye);cam.lookAt(...p.at)
 const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
 const back=r.getRenderTarget(),shadows=r.shadowMap.needsUpdate,actor=gardener.body().group,seen=actor.visible
 const data=new Uint8Array(w*h*4)
 try{
  actor.visible=false;r.shadowMap.needsUpdate=false;r.setRenderTarget(target)
  g.torch.hide(()=>r.render(scene,cam))
  r.readRenderTargetPixels(target,0,0,w,h,data)
 }finally{
  actor.visible=seen;r.setRenderTarget(back);r.shadowMap.needsUpdate=shadows;target.dispose()
 }
 // Gece çekiminde tek bir lamba baskının kalanını karartmasın.
 const bins=new Uint32Array(256)
 for(let i=0;i<data.length;i+=4){
  const gray=Math.round(.3*data[i]+.59*data[i+1]+.11*data[i+2])
  bins[gray]++;data[i]=gray
 }
 let white=0,n=0
 while(white<255&&(n+=bins[white])<w*h*.96)white++
 const map=print.material.map,c=map.image.getContext('2d'),img=c.createImageData(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(x+y*w),v=data[4*(x+(h-y-1)*w)]/Math.max(8,white)
  const shade=1-.23*((x/w-.5)**2+(y/h-.5)**2)
  const l=34+Math.min(1,v**.8)*179*shade+12*(Math.random()-.5)
  img.data[i]=l;img.data[i+1]=l;img.data[i+2]=l;img.data[i+3]=255
 }
 c.putImageData(img,14,16);map.needsUpdate=true;print.visible=true
}
