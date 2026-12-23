// Evdeki eller. Font aynı, el başka: her kişi aynı harfleri kendi eğimi, baskısı ve mürekkebiyle
// yazar. Oyun bunu hiçbir yerde söylemez; iki kâğıdı yan yana koyan oyuncu görür.
//  slant: eğim (+ sola yatık, − sağa). wide: harf eni. track: harf aralığı. press: kalemin baskısı.
//  ring: i noktası yerine boş halka. belt: yedinin beli çizgili. tail: son harfin uzayan kuyruğu.
// Font bulunmazsa Georgia'ya düşer; eğim, renk, halka, kuşak ve kuyruk yine kalır.
export const PEN='"Segoe Print","Bradley Hand",Georgia'
export const HANDS={
 // Kopya kalemi: kuru yazar, ıslandığı yerde koyulaşır. Bu renk evde başka hiçbir yazıda yoktur.
 hala:{ink:'#7d4fa6',wet:'#3b1266',slant:.31,wide:.95,track:1.03,press:.016,ring:true,belt:true,tail:true,sway:1.1},
 abla:{ink:'#24324f',slant:-.1,wide:1.07,track:1.03,press:.006,sway:.9},
 amca:{ink:'#16357e',slant:.06,wide:.84,track:1.13,press:.052,caps:true,sway:.35},
 teyze:{ink:'#1d3a2c',slant:-.44,wide:.76,track:.95,press:0,sway:.7},
 // Kalın kurşun
 bahce:{ink:'#3a2a1a',slant:-.2,wide:1,track:1,press:.03,dry:true,sway:1},
 doktor:{ink:'#26282c',slant:-.7,wide:.6,track:.98,press:0,sway:2.1},
 biz:{ink:'#23263a',slant:0,wide:1,track:1,press:0,sway:1}
}
const dice=s=>()=>(s=s*16807%2147483647)/2147483647
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>{const p=parseInt(a.slice(i,i+2),16),q=parseInt(b.slice(i,i+2),16);return Math.round(p+(q-p)*t).toString(16).padStart(2,'0')}).join('')

// Tek satır yazar, kapladığı eni döndürür. wide: satır bundan uzunsa enine sıkışır. end: satır sonu
// kuyruğu (yazan el uzatıyorsa). ink: aynı elin başka kalemi.
export function write(c,who,text,x,y,size,{wide=Infinity,seed=0,end=true,ink}={}){
 const h=HANDS[who],r=dice(1+seed+Math.round(x*7+y*13)+text.length*101),line=h.caps?text.toLocaleUpperCase('tr'):text
 c.save();c.translate(x,y)
 c.font=`${h.style??''} ${size}px ${h.face??PEN}`;c.textAlign='left';c.textBaseline='alphabetic';c.lineCap=c.lineJoin='round'
 const glyph=ch=>h.ring?ch==='i'?'ı':ch==='İ'?'I':ch:ch
 let long=0;for(const ch of line)long+=c.measureText(glyph(ch)).width*h.track
 const k=h.wide*Math.min(1,wide/(long*h.wide))
 c.transform(k,0,h.slant,1,0,0)
 const low=c.measureText('ı').actualBoundingBoxAscent||size*.5,high=c.measureText('I').actualBoundingBoxAscent||size*.75,phase=r()*6
 let u=0,damp=0
 for(const ch of line){
  const g=glyph(ch),w=c.measureText(g).width
  // Islaklık harften harfe sürer, sözcüğün ortasında birdenbire değişmez.
  if(h.wet)damp=Math.max(0,Math.min(1,damp+(r()-.5)*.62-(ch===' '?.12:0)))
  const tone=ink??(h.wet?mix(h.ink,h.wet,.18+.82*damp):h.ink)
  c.fillStyle=c.strokeStyle=tone;c.globalAlpha=h.dry?.72+.2*r():.86+.14*r()
  c.save();c.translate(u,Math.sin(u*.012+phase)*size*.045*h.sway+(r()-.5)*size*.05*h.sway);c.rotate((r()-.5)*.05*h.sway)
  c.fillText(g,0,0)
  if(h.press){c.lineWidth=size*h.press*(1+.8*damp);c.strokeText(g,0,0)}
  if(h.ring&&(ch==='i'||ch==='İ')){
   const top=ch==='i'?low:high,q=size*.094
   c.lineWidth=size*.042;c.beginPath();c.ellipse(w*.52+size*.02,-top-size*.2,q*1.08/Math.max(.5,k),q,r()*.6-.3,0,Math.PI*2);c.stroke()
  }
  if(h.belt&&ch==='7'){c.lineWidth=size*.05;c.beginPath();c.moveTo(w*.08,-high*.5);c.lineTo(w*.86,-high*.55);c.stroke()}
  c.restore();u+=w*h.track
 }
 // Kalemi kaldırmadan çekilen son çizgi
 if(h.tail&&end&&/[\p{L}]\W?$/u.test(line)){
  // Noktayla biten satırda kuyruk noktanın altından geçer.
  const s=size/Math.max(.5,k),a=u-(/[^\p{L}]$/u.test(line)?c.measureText('.').width*h.track:0)-size*.1
  c.globalAlpha=.9;c.lineWidth=size*.06;c.beginPath();c.moveTo(a,-size*.05);c.bezierCurveTo(a+s*.12,size*.16,a+s*.62,size*.2,a+s*1.05,-size*.1);c.stroke()
 }
 c.restore();return u*k
}
// Satırlar: aralarında gap kadar boşluk; boş satır yarım iner. Son satırın altını döndürür.
export function lines(c,who,list,x,y,size,gap,o={}){
 list.forEach((t,i)=>{if(t)write(c,who,t,x,y,size,{seed:i*17,...o});y+=t?gap:gap*.5})
 return y
}
