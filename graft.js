// Bir diş 45°. Kanallar her halkanın iç kenarında iki diş arayla başlar.
// Her çift, kanaldaki baskı ile dış kenara ulaşana kadar yaptığı sapma.
export const rings=[
 [['leaf',-1],['berry',0],['flower',1],['thorn',0]],
 [['thorn',1],['flower',0],['berry',-1],['leaf',0]],
 [['berry',0],['thorn',1],['flower',0],['leaf',-1]],
 [['thorn',-1],['berry',1],['leaf',0],['flower',0]]
]
export const samples=[
 {year:1957,mark:'flower',name:'beş yapraklı çiçek'},
 {year:1974,mark:'thorn',name:'dikenli dal'},
 {year:1992,mark:'leaf',name:'çift yaprak'},
 {year:2011,mark:'berry',name:'üç meyve'}
]
export const latch=2
export const wrap=n=>((n%8)+8)%8

// Reçine herhangi bir kesintisiz yolu izler. Mandal yalnız doğru aşıları tanır.
// Oyuncunun gördüğü kartlar burada kontrol edilmez, bilgi yeterlidir.
export function trace(turns){
 let tooth=0
 const path=[]
 for(const [i,ring] of rings.entries()){
  const channel=wrap(tooth-turns[i])/2
  if(!Number.isInteger(channel))break
  path.push(channel)
  tooth=wrap(tooth+ring[channel][1])
 }
 const connected=path.length===rings.length&&tooth===latch
 const opens=connected&&path.every((channel,i)=>rings[i][channel][0]===samples[i].mark)
 return {path,connected,opens}
}

// Aynı bitki kalıbı, tabloda kurutulmuş örnek ve pirinç kapakta kakma olur.
export function specimen(c,mark,x,y,size,ink,ground){
 c.save();c.translate(x,y);c.scale(size/50,size/50)
 c.lineJoin=c.lineCap='round'
 const line=(d,w=3,color=ink)=>{c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(d))}
 const fill=d=>{c.fillStyle=ink;c.fill(new Path2D(d))}
 const dot=(a,b,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.fill()}
 if(mark==='flower'){
  for(let i=0;i<5;i++){
   fill('M0 0 C-30 -24 30 -34 0 0')
   c.rotate(2*Math.PI/5)
  }
  dot(0,0,6,ground);dot(0,0,3,ink)
 }else if(mark==='leaf'){
  fill('M-1 10 Q-25 10 -24 -16 Q-2 -15 -1 10 M0 4 Q-2 -20 23 -22 Q23 0 0 4')
  line('M-2 21 Q3 8 -5 5 M-1 9 L4 -1')
  line('M-15 -6 L-5 6 M14 -12 L4 0',2,ground)
 }else if(mark==='thorn'){
  line('M-9 21 Q2 5 7 -22',5)
  fill('M-7 15 L-20 0 L-2 6 M-4 9 L19 -4 L-1 1 M3 -3 L-13 -19 L6 -12 M6 -12 L20 -20 L7 -17')
 }else if(mark==='berry'){
  line('M-13 1 Q-11 -10 3 -18 L8 -24 M3 -18 L13 0 M3 -18 L0 10')
  for(const [a,b] of [[-13,0],[13,0],[0,15]]){dot(a,b,9,ink);dot(a-3,b-3,2,ground)}
 }
 c.restore()
}

export function card(c,sample,x,y,scale,tilt){
 c.save();c.translate(x,y);c.rotate(tilt);c.scale(scale,scale)
 c.shadowColor='#140c05b0';c.shadowBlur=7;c.shadowOffsetY=4
 const paper=c.createLinearGradient(-38,-40,36,44)
 paper.addColorStop(0,'#d4be90');paper.addColorStop(.4,'#f3e6c1');paper.addColorStop(1,'#b69968')
 c.fillStyle=paper;c.fillRect(-38,-42,76,86);c.shadowColor='transparent'
 c.strokeStyle='#67552d70';c.strokeRect(-34,-38,68,78)
 c.fillStyle='#ceb986ba';c.fillRect(-18,-48,36,15)
 specimen(c,sample.mark,0,-8,47,'#43321c','#eee1bb')
 c.fillStyle='#43321c';c.textAlign='center';c.font='italic bold 19px Georgia'
 c.fillText(sample.year,0,34)
 c.restore()
}
