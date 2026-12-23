import * as T from 'three'

// Üstte taşınanlar: 1 toplu tabanca, 2 şişe. İkisi birlikte taşınır, elde biri olur. Tuşa basınca
// eldeki iner, öteki çıkar; aynı tuşa yeniden basınca kılıfa ya da çantaya döner. Ne yaptıkları
// defense.js'te; burada yalnız düzen, geçiş ve sol alttaki gösterge var.
const clamp=T.MathUtils.clamp
const ICON={
 tabanca:'<svg viewBox="0 0 64 34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M61 7H36V5.5H22l-3-2-4 1 2 4c-4 2-6 6-7 11L6.5 31l8 1.5L19 20h4.5M61 7v4.5H41l-3 5.5H22.5M23 8.5h12.5v7H23zM23 12h12.5M23 17c0 6 2 7.500 6 7.500s6.500-2.500 6.500-7.500M28.500 17c-.5 2 0 3.500 1.200 4.500"/></svg>',
 sise:'<svg viewBox="0 0 64 34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M8 13v8M8 12.500h3v9H8zM11 14.500h11c5 0 6-5.500 12-5.500h20c2 0 3 1.500 3 3.500v9c0 2-1 3.500-3 3.500H34c-6 0-7-5.500-12-5.500H11zM37 9v16M49 9v16"/></svg>'}
// slots: {id:{key,verb(),has(),count?(),size?,up?,down?}}; up ve down ele alma ile koymanın hızı (1/sn). on.draw(id), on.put(id): ele alma ve kılıfa koyma sesleri.
export function inventory(slots,{draw,put}={}){
 const style=document.createElement('style');style.textContent=`
#envanter{position:absolute;left:4%;bottom:14%;display:flex;flex-wrap:wrap;gap:8px 7px;width:170px;pointer-events:none;font:600 14px Arial;letter-spacing:.05em;color:#f2f0e6;text-shadow:0 1px 4px #000;opacity:0;transition:opacity .45s}
#envanter .yuva{position:relative;width:74px;height:44px;border-radius:3px;border:1px solid #f2f0e63d;background:#070c0a80;color:#f2f0e68c;transition:color .2s,border-color .2s,background .2s}
#envanter .yuva svg{position:absolute;left:18px;top:7px;width:48px;filter:drop-shadow(0 1px 1px #000)}
#envanter .yuva b{position:absolute;left:5px;top:3px;font-size:11px}
#envanter .yuva i{position:absolute;left:5px;bottom:6px;display:flex;flex-direction:column-reverse;gap:2px}
#envanter .yuva u{width:4px;height:4px;border-radius:50%;box-shadow:0 0 0 1px currentColor}#envanter .yuva u.dolu{background:currentColor}
#envanter .yuva.elde{color:#fffbe9;border-color:#f2f0e6d0;background:#10181480}
#envanter .yuva.bos{border-style:dashed;border-color:#f2f0e626;background:none;color:#f2f0e640}#envanter .yuva.bos svg{display:none}
#envanter span{order:-1;flex:0 0 100%;white-space:nowrap}#envanter span:empty{display:none}
#envanter kbd{display:inline-block;padding:1px 6px;margin-right:8px;border:1px solid #f2f0e6a0;border-radius:3px;font:inherit}
body:has(#panel:not([hidden])) #envanter{display:none}`;document.head.append(style)
 const root=document.createElement('div');root.id='envanter'
 const cells=Object.fromEntries(Object.entries(slots).map(([id,s])=>{const c=document.createElement('div');c.className='yuva bos';c.dataset.id=id;c.innerHTML=`<b>${s.key.at(-1)}</b>${ICON[id]}<i></i>`;root.append(c);return [id,c]}))
 const tip=document.createElement('span');root.append(tip);document.body.append(root)
 // want: istenen, now: modeli görünen. raise 0 iken el kadrajın altındadır.
 let want=null,now=null,raise=0,shown=0,seen='',alpha='0'
 function paint(){
  const key=Object.entries(slots).map(([id,s])=>[s.has()?1:0,s.count?.()??'',want===id?1:0].join(':')).join()+(want?slots[want].verb():'')
  if(key===seen)return;seen=key
  for(const [id,s] of Object.entries(slots)){
   const c=cells[id],n=s.count?.();c.className='yuva'+(s.has()?'':' bos')+(want===id?' elde':'')
   if(n!==undefined)c.querySelector('i').innerHTML=s.has()?Array.from({length:s.size},(_,i)=>`<u${i<n?' class="dolu"':''}></u>`).join(''):''
  }
  const verb=want&&slots[want].verb();tip.innerHTML=!want?'':verb?'<kbd>Sol tık</kbd>'+verb:'Boş'
 }
 function select(id){if(id&&!slots[id].has())return false;if(id!==want){want=id;shown=5}return true}
 return {root,select,
  get want(){return want},get now(){return now},get raise(){return raise},get shown(){return shown>0},show(s=5){shown=Math.max(shown,s)},
  // Elinden çıkan (fırlatılan, düşen) beklemeden boşalır.
  lose(){want=now=null;raise=0},
  // 1 ya da 2'ye basıldı. Kullanıldıysa true.
  press(code){
   const id=Object.keys(slots).find(k=>slots[k].key===code);if(!id)return false
   shown=5;if(!slots[id].has())return true
   select(want===id?null:id);return true
  },
  // busy: eller başka işte; eşya iner ama elde sayılır, iş bitince geri gelir. near: tehlike yakın.
  update(dt,{busy=false,hidden=false,near=false}={}){
   if(want&&!slots[want].has())want=null
   if(!busy&&now!==want&&raise===0){now=want;if(now)draw?.(now)}
   const up=!busy&&now!==null&&now===want,was=raise
   raise=clamp(raise+(up?dt*(slots[now].up??2.6):-dt*(busy?3.6:slots[now]?.down??3.6)),0,1)
   if(was===1&&raise<1&&!busy&&now!==want)put?.(now)
   if(!busy&&now!==want&&raise===0){now=want;if(now)draw?.(now)}
   if(shown>0&&!busy)shown-=dt
   paint()
   const any=Object.values(slots).some(s=>s.has()),v=any&&!hidden&&(shown>0||near&&want)?'1':'0';if(v!==alpha)root.style.opacity=alpha=v
  }}
}
