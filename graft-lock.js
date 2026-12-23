import {rings,trace,wrap,samples,specimen,teeth} from './graft.js'

const step=2*Math.PI/teeth,base=69,width=83
const start=[5,9,11,2]
function disc(c,r,fill,stroke,line=1){
 c.beginPath();c.arc(0,0,r,0,2*Math.PI)
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
}
function alloy(c,r,colors){
 const g=c.createLinearGradient(-r*.65,-r,r*.65,r)
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
 return g
}
function screw(c,x,y,r){
 c.save();c.translate(x,y);c.rotate((x+y)*.024)
 disc(c,r+3,'#131511','#977644',2)
 disc(c,r,alloy(c,r,['#f0d698','#836039','#251b15']))
 c.fillStyle='#241b12';c.fillRect(-r*.9,-r*.14,1.8*r,.28*r)
 c.restore()
}
// Sabit sac kapak ve dış bilezik. Halkaların altında aynı doku kalır.
function cover(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=960
 const c=canvas.getContext('2d');c.translate(480,480)
 c.fillStyle=alloy(c,480,['#a48457','#364740','#142c2a','#36423a','#12221f','#624831'])
 c.beginPath();c.roundRect(-477,-477,954,954,55);c.fill()
 for(const [inset,color] of [[475,'#a8895d'],[469,'#161f1a'],[452,'#97805b'],[447,'#0e1713']]){
  c.beginPath();c.roundRect(-inset,-inset,inset*2,inset*2,49);c.strokeStyle=color;c.lineWidth=3;c.stroke()
 }
 for(let k=0;k<4;k++){
  discSocket(c)
  for(let j=0;j<3;j++){
   c.strokeStyle='#baa06a80';c.lineWidth=2;c.beginPath();c.arc(432,432,74+j*9,Math.PI,1.5*Math.PI);c.stroke()
  }
  c.rotate(Math.PI/2)
 }
 disc(c,437,'#100f0c','#d5b678',3)
 disc(c,431,alloy(c,430,['#ffde95','#765332','#402c19','#be9c5c','#513b26']),'#41301d',4)
 disc(c,411,'#0b1412','#21150b',4)
 for(let i=0;i<96;i++){
  c.fillStyle=i%12?'#1a130caf':'#ffdc85'
  c.fillRect(-1.5,-427,3,i%12?7:12);c.rotate(Math.PI/48)
 }
 // Mandal, sağ kenarda.
 c.rotate(Math.PI/2)
 c.fillStyle='#211f15';c.strokeStyle='#dfbd7e';c.lineWidth=3
 c.beginPath();c.roundRect(-41,-470,82,64,9);c.fill();c.stroke()
 for(const x of [-29,29])screw(c,x,-447,6)
 c.fillStyle='#95784d';c.fillRect(-15,-464,30,59)
 for(let y=-456;y<-439;y+=6){c.fillStyle='#3b3020';c.fillRect(-13,y,26,3)}
 // Aşınma izleri her açılışta aynı yerde kalsın.
 c.resetTransform()
 let seed=57
 const random=()=>(seed=seed*16807%2147483647)/2147483647
 c.globalCompositeOperation='source-atop'
 for(let i=0;i<6500;i++){
  c.fillStyle=i%2?'#281c1370':'#f5d99d48'
  c.fillRect(random()*960,random()*960,1+random()**8*26,random()*2)
 }
 return canvas
}

function discSocket(c){
 c.save();c.translate(404,404)
 disc(c,32,'#111612','#977644',4);disc(c,22,'#030605','#4e3622',3)
 c.restore()
}

function channel(c,r,shift,mark,wet){
 // Dönüşün iki ucunda kısa radyal ağızlar. Baskılar olukların ortasında.
 const path=new Path2D()
 path.moveTo(0,-r)
 for(let i=0;i<=36;i++){
  const t=i/36,a=step*shift*(t*t*(3-2*t))
  path.lineTo(Math.sin(a)*(r+t*width),-Math.cos(a)*(r+t*width))
 }
 for(const [size,color] of [[21,'#b69b66'],[17,'#18160f'],[9,wet?'#ffad30':'#51442f'],[3,wet?'#fff8ac':'#221c15']]){
  c.lineWidth=size;c.strokeStyle=color;c.stroke(path)
 }
 c.save();c.rotate(step*shift*.5);c.translate(0,-r-width/2)
 disc(c,30,'#14130d','#d6b678',2)
 disc(c,26,wet?'#6f3714':'#19322f',wet?'#ffca57':'#8f7c57',3)
 specimen(c,mark,0,0,43,wet?'#fff3ad':'#e2cea0','#18221c')
 c.restore()
}

function dial(c,plate,angles,selected,pins,result,failed=false){
 c.save();c.translate(480,480)
 c.drawImage(plate,-480,-480)
 for(const s of samples){
  if(pins.has(s.year))screw(c,404,404,23)
  c.rotate(Math.PI/2)
 }
 // Çevresel kanal farklı çıkışlardan gelen reçineyi toplar.
 disc(c,406,null,'#15120e',11)
 disc(c,406,null,result?.connected?'#ffca57':'#816338',5)
 const brass=alloy(c,395,['#b19055','#644418','#b39663','#674523','#3c2f1e','#987341'])
 const bronze=alloy(c,370,['#37392a','#927044','#382b1a','#645036','#263832'])
 for(let i=rings.length-1;i>=0;i--){
  const r=base+i*width,active=i===selected
  disc(c,r+width-2,i%2?bronze:brass,'#0b0b08',5)
  if(active)disc(c,r+width/2,null,'#ffda843b',width-11)
  disc(c,r+width-7,null,active?'#fff1b1':'#c3a16d',active?5:1.5)
  disc(c,r+7,null,active?'#ffdd87':'#2b2415',active?4:2)
  c.save();c.rotate(angles[i]*step)
  for(let n=0;n<teeth*8;n++){
   c.fillStyle=n%8?'#1e1a157a':'#e1c792'
   c.fillRect(-1.5,-r-15,3,n%8?5:11);c.rotate(step/8)
  }
  for(const [n,[mark,shift]] of rings[i].entries()){
   channel(c,r,shift,mark,result?.path[i]===n)
   c.rotate(2*step)
  }
  c.restore()
 }
 // İnce torna çizgileri.
 for(let r=base+2;r<base+4*width;r+=3)disc(c,r,null,r%2?'#fff2c410':'#10080517')
 disc(c,base-2,'#10201e','#080b0b',6)
 disc(c,base-9,null,'#b39050',3)
 c.fillStyle='#ffc252';c.fillRect(-7,-base-2,14,34)
 const amber=c.createRadialGradient(-16,-19,3,0,0,48)
 amber.addColorStop(0,'#fffbd9');amber.addColorStop(.38,'#f3b535');amber.addColorStop(.9,'#a44b10');amber.addColorStop(1,'#442409')
 disc(c,45,amber,'#e7bd7c',3)
 c.fillStyle='#5f3310';c.fill(new Path2D('M0 27 Q-31 10 0 -26 Q31 10 0 27'))
 c.rotate(Math.PI/2);c.translate(0,-419)
 disc(c,14,failed?'#e85829':result?.connected?'#ffcf4d':'#0a100f','#a17b43',3)
 c.restore()
}

// Aynı yüzey hem dünyadaki kutuda hem yakın planda görünür.
export function graftLock({sfx,say,onOpen}){
 const panel=document.querySelector('#graft'),canvas=panel.querySelector('.dial')
 const c=canvas.getContext('2d'),plate=cover(),turns=start.slice(),angles=turns.slice()
 const pins=new Set()
 let selected=0,redraw=true,failed=0,result=null
 function paint(){
  dial(c,plate,angles,selected,pins,result,failed>0)
  redraw=false
 }
 paint()
 function collect(sample){
  pins.add(sample.year);paint()
 }
 function close(){
  panel.hidden=true;say('');failed=0;result=null
  angles.splice(0,angles.length,...turns)
  paint()
 }
 function input(code){
  if(code==='KeyE'){close();return}
  if(code==='Space'){
   const attempt=trace(turns,pins)
   if(!attempt.ready){
    sfx('locked');say('Boş yuvalardan hava kaçıyor. Aşı kartlarının pirinç pimleri eksik.',3800);return
   }
   result=attempt
   const {connected,opens}=attempt
   if(opens){
    close();sfx('open');onOpen();return
   }
   sfx('reject');sfx(connected?'hiss':'locked');failed=1.8
   say(connected?'Reçine mandala vardı ama aşılar tutmadı.':'Reçine yolda kesildi. Mandal kıpırdamıyor.',3000)
  }else{
   const direction={KeyD:1,ArrowRight:1,KeyA:-1,ArrowLeft:-1}[code]
   const ring={KeyS:1,ArrowDown:1,KeyW:-1,ArrowUp:-1}[code]
   if(direction){
    // Arka arkaya basışlarda dahi dönüş yönü korunur.
    angles[selected]=turns[selected]
    turns[selected]=wrap(turns[selected]+direction);sfx('step')
   }else if(ring){
    selected=(selected+ring+rings.length)%rings.length;sfx('button')
   }else return
   result=null;failed=0;say('')
  }
  redraw=true
 }
 function hint(){
  const missing=samples.find(s=>!pins.has(s.year))
  return missing?.hint??'Kütük içten dışa yaşlanır: ilk yıl özde, son yıl kabukta.'
 }
 return {canvas,collect,input,close,hint,
  get count(){return pins.size},
  get active(){return !panel.hidden},
  show(){
   panel.hidden=false;sfx('latch');redraw=true
   say(pins.size===samples.length?'Dört halka, dört yıl. J ile kartları yan yana aç.':'Köşe yuvalarındaki pimler  ·  '+pins.size+' / '+samples.length,4000)
  },
  update(dt){
   if(panel.hidden)return
   if(failed>0){failed=Math.max(0,failed-dt);if(!failed){result=null;redraw=true}}
   for(let i=0;i<turns.length;i++){
    if(angles[i]===turns[i])continue
    const diff=wrap(turns[i]-angles[i]+teeth/2)-teeth/2
    angles[i]=Math.abs(diff)<=dt*9?turns[i]:angles[i]+Math.sign(diff)*dt*9
    redraw=true
   }
   if(redraw)paint()
  }}
}
