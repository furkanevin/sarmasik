// Kayıt bittikten sonra ekranda kalan son kare: 1957 fotoğrafı. Bu kez ortadaki boşlukta
// göğsünde kamerasıyla biri duruyor; elinde tekeri eksik tahta at var.
import {sketchHorse} from './toy-horse.js'
export function lastPhoto(portrait){
 const c=document.createElement('canvas');c.width=842;c.height=540
 const x=c.getContext('2d'),gap=122,at=390
 const sheet=new Image();sheet.src=window.embedded?.['kaset.jpg']||'/kaset.jpg'
 Promise.all([portrait,sheet.decode()]).then(([photo])=>{
  // Sıra ortadan açılır. Aradaki sera, fotoğrafın başsız kalan yerlerinden yamanır.
  x.drawImage(photo,0,0,at,540,0,0,at,540);x.drawImage(photo,at,0,720-at,540,at+gap,0,720-at,540)
  const patch=document.createElement('canvas');patch.width=gap+24;patch.height=540
  const q=patch.getContext('2d'),w0=gap+24
  q.drawImage(photo,486,12,130,96,0,0,w0,200);q.drawImage(photo,20,150,60,130,0,190,w0,250)
  q.drawImage(photo,130,508,150,20,0,425,w0,115)
  q.globalCompositeOperation='destination-in';const g=q.createLinearGradient(0,0,w0,0)
  g.addColorStop(0,'#0000');g.addColorStop(.16,'#000');g.addColorStop(.84,'#000');g.addColorStop(1,'#0000');q.fillStyle=g;q.fillRect(0,0,w0,540)
  x.drawImage(photo,at-4,0,4,540,at,0,gap/2,540);x.drawImage(photo,at,0,4,540,at+gap/2,0,gap/2,540)
  x.drawImage(patch,at-12,0)
  // Kasetteki yedinci kesme: yüzü olmayan, kapüşonlu.
  const w=183,h=468,f=document.createElement('canvas');f.width=w;f.height=h
  const p=f.getContext('2d');p.drawImage(sheet,Math.round(6*640/3.5),966,w,h,0,0,w,h)
  const d=p.getImageData(0,0,w,h),a=d.data
  for(let i=0;i<a.length;i+=4){
   const v=a[i]/255,on=Math.min(1,Math.max(0,(v-.055)/.06)),t=.04+.7*Math.pow(Math.max(0,(v-.135)/.865),.9)
   a[i]=255*(t*.86+.09);a[i+1]=255*(t*.75+.07);a[i+2]=255*(t*.58+.05);a[i+3]=255*on
  }
  p.putImageData(d,0,0);x.filter='blur(.7px)';x.drawImage(f,at+gap/2-86,72,172,440);x.filter='none'
  x.filter='blur(.7px)';sketchHorse(x,at+gap/2+65,363,3.4);x.filter='none'
  x.strokeStyle='#d5c29e';x.lineWidth=22;x.strokeRect(0,0,842,540)
 })
 return c
}
