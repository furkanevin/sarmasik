import * as T from 'three'

// Bulmacaların üç işareti. Panel, kutu düğmeleri, saksı dipleri ve dış kapı kilidi
// aynı çizimi kullanır; oyuncu işareti bir yerde görünce öbür yerde tanır.
export const NAMES={damla:'damla',goz:'göz',yaprak:'yaprak'}

export function drawSymbol(c,name,x,y,s,fill,line=fill){
 c.save();c.translate(x,y);c.scale(s/100,s/100);c.fillStyle=fill;c.strokeStyle=line;c.lineWidth=7;c.lineCap=c.lineJoin='round'
 if(name==='damla'){
  c.beginPath();c.moveTo(0,-44);c.bezierCurveTo(22,-12,34,6,34,20);c.arc(0,20,34,0,Math.PI);c.bezierCurveTo(-34,6,-22,-12,0,-44);c.fill()
 }
 if(name==='goz'){
  c.beginPath();c.moveTo(-46,0);c.quadraticCurveTo(0,-38,46,0);c.quadraticCurveTo(0,38,-46,0);c.stroke()
  c.beginPath();c.arc(0,0,14,0,7);c.fill()
 }
 if(name==='yaprak'){
  c.beginPath();c.moveTo(0,-46);c.bezierCurveTo(38,-26,34,22,0,44);c.bezierCurveTo(-34,22,-38,-26,0,-46);c.fill()
  c.globalCompositeOperation='destination-out';c.beginPath();c.moveTo(0,-30);c.lineTo(0,36);c.lineWidth=5;c.stroke()
 }
 c.restore()
}

// Kabartma: açık renkli yüz, altında koyu gölge. Duvar panellerinde ve kilitte kullanılır.
export function relief(c,name,x,y,s,face='#d9c9a0',shade='#00000070'){
 drawSymbol(c,name,x+s*.05,y+s*.06,s,shade)
 drawSymbol(c,name,x,y,s,face)
}

export function canvasTexture(w,h,draw){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h)
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
