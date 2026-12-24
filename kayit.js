// Kaydın kendisi: oyun sürerken ekrandan seyrek, küçük kareler saklanır. Yanlış sonda bant bunları
// tersten oynatarak başa sarar. Yer dolunca kareler seyrelir, bütün oyun hep aynı sayıda kareye sığar.
const W=320,MOST=72
export function rewindable(source){
 const frames=[];let wait=1.2,step=2.5,clock=0
 return {frames,get now(){return clock},
  // Kaydın o saniyesine en yakın karenin banttaki yeri: 0 son kare, 1 ilk kare.
  where(sec){let k=0;for(let i=1;i<frames.length;i++)if(Math.abs(frames[i].at-sec)<Math.abs(frames[k].at-sec))k=i;return frames.length>1?1-k/(frames.length-1):1},
  // Ancak çizimden hemen sonra çağrılır: tuvalin içi o an doludur.
  keep(dt){
   if(!dt)return
   clock+=dt;if((wait-=dt)>0)return
   wait=step;const c=document.createElement('canvas');c.width=W;c.height=Math.round(W*source.height/source.width);c.getContext('2d').drawImage(source,0,0,c.width,c.height);frames.push({c,at:clock})
   if(frames.length>MOST){step*=2;for(let i=frames.length-2;i>0;i-=2)frames.splice(i,1)}
  },
  // Bandı at: 0 son kare, 1 ilk kare. shake: takip hatasının gücü.
  draw(x,at,{shake=1,label='',stamp=''}={}){
   const {width:w,height:h}=x.canvas,f=frames[Math.max(0,Math.round((frames.length-1)*(1-at)))]
   x.globalAlpha=1;x.fillStyle='#06080a';x.fillRect(0,0,w,h)
   if(f){
    const rows=30,s=f.c.height/rows,t=at*37
    for(let i=0;i<rows;i++){
     // Yukarı akan iki geniş takip şeridi satırları yana çeker.
     const y=i/rows,band=Math.exp(-(((((y+t*.31)%1)-.5)/.07)**2))+.8*Math.exp(-(((((y+t*.47+.4)%1)-.5)/.045)**2)),dx=shake*(band*46*Math.sin(i*2.3+t*9)+3*Math.sin(i*.9+t*21))
     x.drawImage(f.c,0,i*s,f.c.width,s,dx,y*h,w,h/rows+1)
     if(band>.3){x.globalAlpha=Math.min(.5,band*.42)*(.4+.6*shake);x.fillStyle='#cfd6d2';for(let k=0;k<9;k++)x.fillRect((Math.sin(i*91+k*37+t*53)*.5+.5)*w,y*h+(k%3)*4,18+60*Math.abs(Math.sin(k*5+t*11)),1.6);x.globalAlpha=1}
    }
   }
   x.fillStyle='#06101830';x.fillRect(0,0,w,h);x.globalAlpha=.16;x.fillStyle='#000';for(let y=0;y<h;y+=4)x.fillRect(0,y,w,1.6);x.globalAlpha=1
   x.fillStyle='#e9ece2';x.font=`bold ${Math.round(h*.045)}px "Lucida Console",Consolas,monospace`;x.textAlign='left';x.fillText(label,w*.06,h*.13);x.textAlign='right';x.fillText(stamp,w*.94,h*.13)
  }}
}
