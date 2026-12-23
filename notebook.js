import {CLOCKS} from './layout.js'
import {card,samples} from './graft.js'

// Kamera günlüğü (J). Yalnız bulmacaya gereken şeyler: toplanan kartların kendisi yıl
// sırasında yan yana, görülen saatler küçük kadranlarla, çözülmemiş işler tek satırla.
// Çözülen bulmacanın bilgisi kendiliğinden kalkar. Altında, bulunan her kâğıdın kendi görüntüsü:
// ← → büyük gösterir, ↓ birini sabitler ki öteki yanına gelsin. Yorum yoktur; bağı oyuncu kurar.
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
#notes .kagitlar div{columns:auto;display:flex;flex-wrap:wrap;gap:9px;align-items:flex-end}
#notes .kagitlar figure{height:74px;border:1px solid #f2f0e626;background:#0006}#notes .kagitlar canvas{height:100%;width:auto}
#notes .kagitlar .yeni{border-color:#dfc68ecc}
#notes .kagitlar p,#oku footer{padding-top:8px;font:13px Arial;color:#b9b195}#notes kbd,#oku kbd{font:700 12px Arial;border:1px solid #b9b19580;border-radius:3px;padding:1px 6px;margin:0 6px 0 12px;color:#e9e4d2}#notes kbd:first-child,#oku kbd:first-child{margin-left:0}
#oku{position:absolute;inset:6vh 4vw 5vh;z-index:1;display:grid;grid-template:minmax(0,1fr) auto auto/minmax(0,1fr);gap:1.6vh;padding:2.4vh 2vw 1.6vh;background:#0b0d0cf2;border:1px solid #f2f0e640;color:#e9e4d2;letter-spacing:0}#oku[hidden]{display:none}
#oku main{display:flex;justify-content:center;gap:2.4vw;min-height:0}#oku main figure{margin:0;flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.2vh}
#oku main canvas{position:static;inset:auto;z-index:auto;width:auto;height:auto;max-width:100%;max-height:calc(100% - 4vh);min-height:0;box-shadow:0 6px 26px #000c}
#oku figcaption{font:15px Georgia;color:#c9c2ab;text-align:center}#oku .sabit figcaption::before{content:'Sabit · ';color:#dfc68e}
#oku .serit{display:flex;justify-content:center;gap:7px;height:8.4vh}#oku .serit canvas{position:static;inset:auto;z-index:auto;width:auto;height:100%;max-width:calc(100%/var(--n) - 7px);object-fit:contain;opacity:.5;border:2px solid transparent}#oku .serit .bu{opacity:1;border-color:#f2f0e6}#oku .serit .sabit{opacity:1;border-color:#dfc68e}
#oku footer{text-align:center;padding:0}body:has(#oku:not([hidden])) #notes{display:none}
body:has(#panel:not([hidden])) #oku,.gunluk:has(#graft:not([hidden])) :is(#notes section,#oku){display:none}`;document.head.append(style)
 // Kâğıtlar: her biri [ad, yüzler]. Okuma sayfası bütün ekranı kullanır, günlük kapanınca kapanır.
 const papers=[],shelf=document.createElement('section'),page=document.createElement('div');shelf.className='kagitlar';shelf.hidden=true;page.id='oku';page.hidden=true;root.append(shelf);root.after(page)
 const small=new Map(),thumb=c=>{const o=small.get(c)??document.createElement('canvas'),h=160;o.height=h;o.width=Math.round(c.width*h/c.height);o.getContext('2d').drawImage(c,0,0,o.width,h);small.set(c,o);return o}
 const copy=c=>{const o=document.createElement('canvas');o.width=c.width;o.height=c.height;o.getContext('2d').drawImage(c,0,0);return o}
 let at=-1,from=-1,pin=-1,unread=new Set()
 const sides=()=>papers.flatMap((p,i)=>p.pages.map((c,k)=>({c,i,k,title:p.title+(k?' · arkası':'')})))
 function shelve(){
  shelf.hidden=!papers.length;if(shelf.hidden)return
  const h=document.createElement('h3'),d=document.createElement('div'),p=document.createElement('p');h.textContent='KÂĞITLAR  '+papers.length
  d.append(...papers.map(q=>{const f=document.createElement('figure');if(unread.has(q.id))f.className='yeni';f.append(copy(thumb(q.pages[0])));return f}));p.innerHTML='<kbd>←</kbd><kbd>→</kbd>Kâğıtları büyüt';shelf.replaceChildren(h,d,p)
 }
 function show(){
  const all=sides(),here=all[at];page.hidden=!here;if(!here)return
  unread.delete(papers[here.i].id)
  const big=(q,cls)=>{const f=document.createElement('figure'),t=document.createElement('figcaption');f.className=cls;t.textContent=q.title;f.append(copy(q.c),t);return f}
  const main=document.createElement('main'),strip=document.createElement('div'),foot=document.createElement('footer');strip.className='serit'
  if(pin>=0&&pin!==at)main.append(big(all[pin],'sabit'));main.append(big(here,pin===at?'sabit':''))
  strip.style.setProperty('--n',all.length);strip.append(...all.map((q,i)=>{const c=copy(thumb(q.c));c.className=(i===at?'bu ':'')+(i===pin?'sabit':'');return c}))
  foot.innerHTML=`<kbd>←</kbd><kbd>→</kbd>Gez <kbd>↓</kbd>${pin===at?'Bırak':'Sabitle, yanına başkasını getir'} <kbd>↑</kbd>Bulmacalar <kbd>J</kbd>Kapat`
  page.replaceChildren(main,strip,foot)
 }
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
  toggle(v=root.hidden){root.hidden=!v;page.hidden=true;document.body.classList.toggle('gunluk',v);if(v){render();shelve()}else{if(at>=0)from=at;at=-1}},
  // pages: kâğıdın yüzleri (tuval). Aynı kâğıt ikinci kez eklenmez.
  paper({id,title,pages}){if(papers.some(p=>p.id===id))return;papers.push({id,title,pages});unread.add(id);if(!root.hidden)shelve();toast()},
  // Yön tuşları yalnız günlük açıkken kâğıtlarda gezer. Tuş kullanıldıysa true.
  input(code){
   const n=sides().length;if(root.hidden||!n||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(code))return false
   if(code==='ArrowLeft'||code==='ArrowRight'){
    // İlk açılışta en son bulunan, yoksa en son bakılan kâğıttan başlar.
    const d=code==='ArrowRight'?1:-1,fresh=sides().findLastIndex(q=>q.k===0&&unread.has(papers[q.i].id))
    at=at<0?fresh>=0?fresh:Math.max(0,from):(at+d+n)%n;if(at===pin&&n>1)at=(at+d+n)%n
   }
   else if(code==='ArrowDown'){if(at<0)at=0;else pin=pin===at?-1:at}
   else{from=at;at=-1}
   show();if(at<0)shelve();return true
  },
  get papers(){return papers.map(p=>p.id)},get reading(){return page.hidden?null:{at:sides()[at]?.title??null,pin:sides()[pin]?.title??null}},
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
