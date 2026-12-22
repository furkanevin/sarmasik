import * as T from 'three'

// Altı kişilik aile fotoğrafı. cut: kesilip çıkarılan kişinin sırası (-1: eksiksiz asıl kopya).
export function familyPhoto(cut=-1){
 const c=document.createElement('canvas');c.width=256;c.height=180
 const x=c.getContext('2d'),w=256,h=180
 x.fillStyle='#b8a27a';x.fillRect(0,0,w,h);x.fillStyle='#8a7550';x.fillRect(0,h*.62,w,h)
 for(let k=0;k<6;k++){
  const px=28+k*40,py=k<2?60:k<4?72:92,s=k<2?1:k<4?.9:.7
  x.fillStyle='#4c3d2a';x.beginPath();x.arc(px,py,13*s,0,7);x.fill();x.fillRect(px-17*s,py+12*s,34*s,70*s)
  if(k===cut){x.fillStyle='#e9e2d0';x.beginPath();x.moveTo(px-22,py-18);x.lineTo(px+20,py-22);x.lineTo(px+22,h);x.lineTo(px-20,h);x.fill()}
 }
 x.strokeStyle='#e8dfc8';x.lineWidth=10;x.strokeRect(0,0,w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}

// Fotoğrafın arkası: el yazısıyla tarih ve not.
export function photoBack(){
 const c=document.createElement('canvas');c.width=256;c.height=180
 const x=c.getContext('2d')
 x.fillStyle='#e6dcc4';x.fillRect(0,0,256,180)
 for(let i=0;i<400;i++){x.fillStyle=i%2?'#8a744f12':'#ffffff18';x.fillRect(Math.random()*256,Math.random()*180,2,2)}
 x.fillStyle='#3a2d1f';x.font='italic 19px Georgia'
 x.fillText('Ağustos 1957',24,48)
 x.fillText('Sera kurulurken.',24,80)
 x.fillText('Hepimiz buradayız.',24,112)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
 return t
}
