import {pauseTheme,themeVolume} from './pause-theme.js'
import {volumeLevel} from './sound.js'
import {label} from './izler.js'

export function mainMenu(panel,{preview,camera}){
 const find=selector=>panel.querySelector(selector)
 const home=find('#home'),back=find('.back'),primary=find('button'),exit=find('[data-page=exit]')
 const options=[...panel.querySelectorAll('nav>*')]
 const settings=find('#settings'),comfort=find('#comfort'),stamp=find('#stamp'),loose=find('#loose'),dot=find('#dot'),volume=find('#volume')
 const storageKey='sarmasik.ayarlar'
 find('footer span').textContent=label()
 // Dosyadan açılan sürümde tarayıcı yerel depolamayı engelleyebilir.
 comfort.checked=matchMedia('(prefers-reduced-motion: reduce)').matches
 try{
  const saved=JSON.parse(localStorage.getItem(storageKey))
  comfort.checked=saved?.comfort??comfort.checked
  stamp.checked=saved?.stamp??true;loose.checked=saved?.loose??true;dot.checked=saved?.dot??true;volume.value=saved?.volume??100
 }catch{}
 function apply(){
  camera(comfort.checked,stamp.checked,loose.checked)
  volumeLevel(volume.value/100);themeVolume(volume.value/100)
 }
 function save(){
  apply()
  try{localStorage.setItem(storageKey,JSON.stringify({comfort:comfort.checked,stamp:stamp.checked,loose:loose.checked,dot:dot.checked,volume:volume.value}))}catch{}
 }
 apply()
 settings.oninput=save
 panel.classList.toggle('preview',preview)
 find('#lesson').hidden=!preview
 let selected=primary
 function select(item){
  selected.classList.remove('selected');selected=item;item.classList.add('selected')
 }
 function page(id){
  const exiting=id==='exit'
  panel.classList.toggle('sleep',exiting)
  pauseTheme(!exiting)
  for(const el of panel.querySelectorAll('section'))el.hidden=el.id!==id
  home.hidden=!!id;back.hidden=!id
  find('#menu').scrollTop=0
  if(id)(id==='settings'?volume:back).focus()
  else if(!panel.hidden)selected.focus()
 }
 for(const item of options){
  item.onpointerenter=item.onfocus=()=>select(item)
  if(item!==primary)item.onclick=()=>page(item.dataset.page)
 }
 back.onclick=()=>page()
 find('#restart').onclick=()=>location.reload()
 // Açılış: müzik hemen denenir. Tarayıcı izin vermezse menü kapalı bekler, ilk tuş ya da tıklama ikisini birden açar.
 const gate=find('#kapi')
 function wake(e){
  if(!panel.classList.contains('kapali'))return
  // Bu tuşlar tarayıcınındır ya da sesi açmaz.
  if(e.type==='keydown'&&(e.ctrlKey||e.altKey||e.metaKey||/^(F\d+|Escape|Tab|Shift|Control|Alt|AltGraph|Meta|CapsLock)$/.test(e.key)))return
  e.preventDefault();e.stopImmediatePropagation()
  panel.classList.remove('kapali');gate.hidden=true;pauseTheme(true);if(!primary.disabled)select(primary),primary.focus()
 }
 if(!preview)pauseTheme(true).then(plays=>{if(plays||panel.hidden)return;panel.classList.add('kapali');gate.hidden=false})
 for(const type of ['keydown','pointerdown'])window.addEventListener(type,wake,true)
 window.addEventListener('keydown',e=>{
  if(panel.hidden||preview||e.altKey||e.ctrlKey||e.metaKey)return
  if(home.hidden){if(e.key==='Escape')page();return}
  const dir=({ArrowDown:1,ArrowUp:-1,KeyW:1,KeyS:-1})[e.code]
  if(dir){
   e.preventDefault()
   const items=options.filter(o=>!o.disabled)
   items[(items.indexOf(selected)+dir+items.length)%items.length].focus()
  }else if(['Enter','Space'].includes(e.code)&&!e.repeat){
   e.preventDefault();selected.click()
  }
 })
 return {
  get dot(){return dot.checked},
  get asleep(){return panel.classList.contains('sleep')},
  toggleComfort(){comfort.checked=!comfort.checked;save()},
  toggleStamp(){stamp.checked=!stamp.checked;save()},
  show(ended,dead){
   panel.hidden=false;panel.classList.add('paused')
   primary.textContent=dead?'Baştan başla':ended?'Yeniden oyna':'Devam Et'
   exit.value='Ana Menü';exit.dataset.page='reset'
   select(primary);primary.focus()
  },
  error(msg){find('.error').textContent=msg}
 }
}
