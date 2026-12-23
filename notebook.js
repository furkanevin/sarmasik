import {CLOCKS} from './layout.js'
import {card,samples} from './graft.js'

// Kamera günlüğü (J). Yalnız bulmacaya gereken şeyler: toplanan kartların kendisi yıl
// sırasında yan yana, görülen saatler küçük kadranlarla, çözülmemiş işler tek satırla.
// Çözülen bulmacanın bilgisi kendiliğinden kalkar.
const ERAS=[1950,1970,1990,2010]
const LINES=[
 ['pano','Elektrik kesik. Duvardaki kablo borusu merdivenin altına iniyor.',s=>s.power],
 ['su','Servis defteri: “Önce beslemeyi kes.”',s=>s.pressure===0],
 ['hat','Besleme çarkı atölyede. Tahliye vanası ve gösterge pompa odasında.',s=>s.pressure===0],
 ['bag','Besleme çarkını ince bir dal tutuyor. Elle kopmuyor.',s=>s.vine],
 ['fidan','1957’nin fidanı: pirinç halkalı saksı, yanında demir kollu bank.',s=>s.root],
 ['kural','İlk yıl özde. Her yeni yıl bir dış halkada.',s=>s.unlocked],
 ['cekmece','Seradaki bakım çekmecesi su basıncıyla kilitli.',s=>s.dart||s.pressure===0&&s.root],
 ['kapi','Dış kapı: iki pim, bir anahtar. Kanadı sarmaşık sarmış.',s=>s.turned]
]
function face(c,era){
 const {hour,rim}=CLOCKS[era],w=c.canvas.width,r=w/2
 c.clearRect(0,0,w,w);c.save();c.translate(r,r)
 c.fillStyle='#'+rim.toString(16).padStart(6,'0');c.beginPath();c.arc(0,0,r-1,0,7);c.fill()
 c.fillStyle='#e9dfc4';c.beginPath();c.arc(0,0,r*.78,0,7);c.fill()
 c.strokeStyle=c.fillStyle='#1c1712';c.lineCap='round'
 for(let i=0;i<12;i++){c.save();c.rotate(i*Math.PI/6);c.fillRect(-1.5,-r*.74,3,i%3?r*.08:r*.17);c.restore()}
 const hand=(a,l,t)=>{c.lineWidth=t;c.beginPath();c.moveTo(0,0);c.lineTo(Math.sin(a)*l,-Math.cos(a)*l);c.stroke()}
 hand(hour/6*Math.PI,r*.42,r*.11);hand(0,r*.62,r*.065);c.beginPath();c.arc(0,0,r*.08,0,7);c.fill();c.restore()
}
export function notebook(root,{stationery,state,toast}){
 const cards=new Set(),clocks=new Set(),known=new Set(),row=root.querySelector('.cards'),faces=root.querySelector('.clocks'),list=root.querySelector('ul')
 let stock=null,box=false
 // İlk uyarıdan sonra açılan bölüm: oda oda saklanacak yerler. Kilit açıkken yer kaplamaz.
 const refuge=document.createElement('section');refuge.hidden=true;root.append(refuge)
 const style=document.createElement('style');style.textContent=`#notes section{margin-top:16px}#notes section div{columns:2;column-gap:28px}
#notes section p{margin:0;padding:5px 0;font:15px/1.45 Georgia;letter-spacing:0;color:#e9e4d2;break-inside:avoid}#notes section b{font-weight:400;color:#b9b195}
.gunluk:has(#graft:not([hidden])) #notes section{display:none}`;document.head.append(style)
 const pictures=new Map(samples.map(s=>{const c=document.createElement('canvas');c.width=512;c.height=320;return [s.year,c]}))
 const paint=year=>{if(stock)card(pictures.get(year).getContext('2d'),samples.find(s=>s.year===year),stock)}
 stationery.then(image=>{stock=image;for(const year of cards)paint(year);render()})
 function render(){
  const s=state()
  row.replaceChildren(...samples.map(({year})=>{
   const slot=document.createElement('figure')
   if(cards.has(year))slot.append(pictures.get(year));else slot.className='bos'
   return slot
  }))
  row.previousElementSibling.textContent=`AŞI KARTLARI  ${cards.size}/${samples.length}`
  const show=!s.pins&&(clocks.size||box)
  faces.hidden=faces.previousElementSibling.hidden=!show
  // Kutu görüldüyse kadranlar onun sırasında durur; görülmeyen saat boş çerçevedir.
  if(show)faces.replaceChildren(...ERAS.filter(e=>box||clocks.has(e)).map(era=>{
   const f=document.createElement('figure'),c=document.createElement('canvas');c.width=c.height=112
   if(clocks.has(era))face(c.getContext('2d'),era)
   else{f.className='bos yuvarlak';f.style.borderColor='#'+CLOCKS[era].rim.toString(16).padStart(6,'0')}
   f.append(c);return f
  }))
  list.replaceChildren(...LINES.filter(([id,,solved])=>known.has(id)&&!solved(s)).map(([id,text])=>{
   const li=document.createElement('li');li.dataset.id=id;li.textContent=text
   if(id==='kapi')li.textContent+=`  Pim ${s.pins}/2`
   return li
  }))
 }
 const fresh=(set,v)=>{if(set.has(v))return;set.add(v);render();toast()}
 return {
  get open(){return !root.hidden},
  toggle(v=root.hidden){root.hidden=!v;document.body.classList.toggle('gunluk',v);if(v)render()},
  know:id=>fresh(known,id),clock:era=>fresh(clocks,era),
  box(){if(!box){box=true;render();toast()}},
  card(year){if(cards.has(year))return;cards.add(year);paint(year);render();toast()},
  // list: [oda, yer] çiftleri
  hides(list){
   if(!refuge.hidden)return;refuge.hidden=false
   const h=document.createElement('h3'),d=document.createElement('div');h.textContent='SAKLANACAK YERLER'
   d.append(...list.map(([room,place])=>{const p=document.createElement('p'),b=document.createElement('b');b.textContent=room+' · ';p.append(b,place);return p}))
   refuge.replaceChildren(h,d);toast()
  },
  refresh(){if(!root.hidden)render()},
  has:id=>known.has(id)||cards.has(id)||clocks.has(id)}
}
