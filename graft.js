// Her halka altı kanal ve on iki diş taşır. Dış bilezik her çıkışı mandala bağlar.
// Her çift, kanaldaki baskı ile dış kenara ulaşana kadar yaptığı sapma.
export const rings=[
 [['leaf',-1],['berry',0],['flower',1],['thorn',0],['fern',-1],['acorn',0]],
 [['thorn',1],['flower',0],['berry',-1],['leaf',0],['acorn',1],['fern',0]],
 [['berry',0],['thorn',1],['flower',0],['leaf',-1],['fern',1],['acorn',0]],
 [['thorn',-1],['berry',1],['leaf',0],['flower',0],['acorn',-1],['fern',0]]
]
export const teeth=rings[0].length*2
export const names={flower:'çiçek',thorn:'dikenli dal',leaf:'çift yaprak',berry:'üç meyve',fern:'eğrelti',acorn:'palamut'}
export const samples=[
 {year:1957,marks:['flower','fern'],place:'Antre',hint:'Konsolun iki çekmecesi vardı.'},
 {year:1974,marks:['thorn','flower'],place:'Revir',hint:'Revirdeki dolabın içinde pirinç bir şey parlıyordu.'},
 {year:1992,marks:['thorn','leaf'],place:'Bakalit saatli oda',hint:'En eski saatin yanındaki daldan bir şey sarkıyordu.'},
 {year:2011,marks:['leaf','berry'],place:'Atölye',hint:'Atölye tezgâhında makas kutusunun yanında ne vardı?'}
]
export const scar=['acorn','berry']
export const describe=marks=>marks.map(m=>names[m]).join(' ve ')
export const wrap=n=>((n%teeth)+teeth)%teeth
// Her aşıdan sonraki kayda geçen tek iz. Son kayıt, kesilen gövdenin kesiti.
const survivors=samples.map(({marks},i)=>{
 const next=samples[i+1]?.marks??scar
 const common=marks.filter(m=>next.includes(m))
 if(common.length!==1)throw new Error('Her aşıdan tek iz kalmalı')
 return common[0]
})

export function trace(turns,pins){
 let tooth=0
 const path=[]
 for(const [i,ring] of rings.entries()){
  const channel=wrap(tooth-turns[i])/2
  if(!Number.isInteger(channel))break
  path.push(channel)
  tooth=wrap(tooth+ring[channel][1])
 }
 const connected=path.length===rings.length
 const ready=samples.every(s=>pins.has(s.year))
 const opens=ready&&connected&&path.every((channel,i)=>rings[i][channel][0]===survivors[i])
 return {path,connected,ready,opens}
}

// Aynı kalıp kartta baskı, kapakta kakma ve kütükte yara izi olur.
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
 }else if(mark==='acorn'){
  fill('M-14 -3 L14 -3 Q15 16 0 23 Q-15 16 -14 -3 M-18 -6 Q-16 -25 16 -15 L18 -6 Z')
  line('M0 -16 L5 -23',4)
  line('M-8 2 Q-8 11 -3 14',2,ground)
 }else if(mark==='fern'){
  line('M0 23 L0 -21')
  for(let i=0;i<4;i++)for(const k of [-1,1]){
   line('M0 '+(16-9*i)+' l'+k*(18-3*i)+' -10',4)
  }
 }else if(mark==='berry'){
  line('M-13 1 Q-11 -10 3 -18 L8 -24 M3 -18 L13 0 M3 -18 L0 10')
  for(const [a,b] of [[-13,0],[13,0],[0,15]]){dot(a,b,9,ink);dot(a-3,b-3,2,ground)}
 }
 c.restore()
}

export function card(c,sample,stock){
 // Her yıl için farklı, her yüklemede aynı yırtık kenar ve mürekkep lekeleri.
 let seed=sample.year
 const rnd=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 c.save();c.scale(c.canvas.width/160,c.canvas.height/100)
 const edge=new Path2D()
 edge.moveTo(6,2)
 for(let i=6;i<155;i+=.45)edge.lineTo(i,1.1+rnd()*1.3+.42*Math.sin(i*.64))
 edge.lineTo(158,7)
 for(let i=7;i<96;i+=.48)edge.lineTo(159-rnd()-.65*Math.sin(i*.36)-Math.max(0,7-2*Math.abs(i-67)),i)
 edge.lineTo(153,98)
 for(let i=153;i>11;i-=.43)edge.lineTo(i,98.7-rnd()*1.8-Math.max(0,4-Math.abs(i-45)))
 edge.lineTo(2,90)
 for(let i=90;i>7;i-=.43)edge.lineTo(1.6+rnd()*1.5+Math.sin(i*.4)+Math.max(0,5-Math.abs(i-32)),i)
 edge.closePath();c.clip(edge)
 c.save()
 if(sample.year%2){c.translate(160,0);c.scale(-1,1)}
 if(sample.year<1980){c.translate(0,100);c.scale(1,-1)}
 c.drawImage(stock,0,0,160,100);c.restore()
 c.strokeStyle='#53250699';c.lineWidth=1.5;c.stroke(edge)
 c.globalCompositeOperation='multiply';c.strokeStyle='#79402165';c.lineWidth=.32
 for(let y=24;y<94;y+=13){c.beginPath();c.moveTo(5,y);c.lineTo(155,y-.9);c.stroke()}
 for(let i=0;i<130;i++){
  c.fillStyle=rnd()>.5?'#6c2c132b':'#913d1124'
  c.beginPath();c.arc(160*rnd(),100*rnd(),rnd()**4*1.8,0,7);c.fill()
 }
 // Yaprak damarları ve çiçek ortası baskıda boş kalır.
 const stamp=document.createElement('canvas')
 stamp.width=stamp.height=256
 const ink=stamp.getContext('2d')
 sample.marks.forEach((mark,i)=>{
  ink.clearRect(0,0,256,256)
  specimen(ink,mark,128,128,224,'#291b14','#ffffff')
  c.save();c.translate(45+i*70,41+rnd()*3);c.rotate((rnd()-.5)*.29)
  c.globalAlpha=.9;c.drawImage(stamp,-26,-26,52,52);c.restore()
 })
 c.translate(80,82);c.rotate(-.063);c.transform(1,0,-.14,1,0,0)
 c.fillStyle='#342420';c.textAlign='center';c.font='bold 20px "Segoe Print", Georgia'
 c.fillText(sample.year,0,0)
 c.beginPath();c.moveTo(-25,4);c.quadraticCurveTo(-4,2.1,23,4.5);c.strokeStyle='#382018b5';c.lineWidth=.75;c.stroke()
 c.restore()
}
