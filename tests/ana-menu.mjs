// node tests/ana-menu.mjs
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'

const {p,js,key,run,shot,errors,close}=await open({width:1280,height:720,dir:'tmp/ana-menu'})
const button=name=>p.getByRole('button',{name,exact:true})
const aim=()=>js(()=>{
 const dot=document.querySelector('#aim')
 return [!dot.hidden,dot.classList.contains('ready'),G.act.current?.label()??null]
})
// Aşağı bakan öne eğilir: göz yerine oturana dek bakış yeniden hedefe çevrilir.
const look=async(...xyz)=>{
 for(let i=0;i<4;i++){await js(args=>G.look(...args),xyz);await run(.16)}
}
try{
 // Ortak sınama düzeneği paneli saklıyor. Gerçek fareyi oyun penceresine kilitleme.
 await p.addStyleTag({content:'#panel:not([hidden]){display:block!important}'})
 await js(()=>{
  let el=null
  Object.defineProperty(document,'pointerLockElement',{get:()=>el})
  Element.prototype.requestPointerLock=function(){el=this;document.dispatchEvent(new Event('pointerlockchange'))}
  document.exitPointerLock=()=>{el=null;document.dispatchEvent(new Event('pointerlockchange'))}
  const draw=G.fx.render
  G.fx.render=(...args)=>{if(window.__draw!==false)draw(...args)}
 })
 await run(.25,{draw:true})
 await shot('sonra')
 await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter')
 assert.ok(await p.locator('#settings').isVisible())
 assert.ok(await p.getByLabel('Nişan noktası').isChecked())
 await p.keyboard.press('Escape')
 await button('Yeni Oyun').click()
 await run(3.35)
 assert.equal(await js(()=>G.P.time),0)
 assert.ok(await js(()=>G.sound.heard.includes('kaset-tak')))
 await shot('kaset')
 await js(()=>document.exitPointerLock());await run(.5)
 await button('Devam Et').click()
 assert.ok(await p.locator('#skip').isVisible())
 await run(2.4)
 assert.ok(await js(()=>G.torch.on))
 assert.deepEqual(await aim(),[true,false,null])
 await js(()=>document.exitPointerLock())
 assert.equal(await p.locator('#aim').isVisible(),false)
 await button('Devam Et').click()
 await js(()=>{G.breakerBox.skip();G.events.enabled=false;G.comfort(true);G.torch.toggle(false)})
 // Konsola yürü, duvar ışığını ve çekmeceyi yakından incele.
 await look(2.4,1.46,-1.49);await key('KeyW',3.05);await run(.55)
 await p.mouse.down({button:'right'});await look(3.6,2.04,-2.54);await run(.6)
 await shot('aplik')
 await look(3.02,.74,-1.49)
 assert.deepEqual(await aim(),[true,true,'Aç'])
 await shot('cekmece-yakin')
 await key('KeyE');await run(.9);await look(2.912,.702,-1.49)
 assert.deepEqual(await aim(),[true,true,'Aşı kartını al'])
 await shot('kart')
 await key('KeyE');await p.mouse.up({button:'right'});await run(.6)
 assert.equal(await js(()=>G.puzzle.lock.count),1)
 await key('KeyJ');await run(.1);assert.equal((await aim())[0],false);await key('KeyJ')
 // Kadranlar doğru dizilene kadar makas hedef olamaz.
 await js(()=>G.at(9.58,-8.9));await look(10.45,1.02,-8.9)
 assert.notEqual((await aim())[2],'Al')
 for(const [i,count] of [7,2,9,3].entries()){
  if(!i){await js(()=>G.at(9.42,-8.9));await look(10.128,1,-8.9);assert.equal((await aim())[2],'Kilidi incele');await key('KeyE');await run(.6)}
  for(let n=0;n<count;n++)await key('KeyW')
  await key('KeyD')
 }
 await run(.8)
 await run(1.4);await js(()=>G.at(9.58,-8.9));await look(10.45,1.02,-8.9)
 await p.mouse.down({button:'right'});await run(.6)
 assert.deepEqual(await aim(),[true,true,'Al'])
 await shot('makas-yakin')
 await key('KeyE');await run(.15)
 assert.ok(await js(()=>G.puzzle.state.shears))
 assert.deepEqual(await aim(),[true,true,'Kâğıdı oku']) // makasın altından çıkan kâğıt
 await js(()=>document.exitPointerLock())
 await button('Ayarlar').click()
 await p.getByLabel('Nişan noktası').uncheck()
 await p.keyboard.press('Escape')
 await button('Devam Et').click();await run(.1)
 assert.equal((await aim())[0],false)
 assert.deepEqual(errors,[])
 console.log('Ana menü, kaset geçişi, nişan noktası, çekmece ve makas tamam.')
}finally{await close()}
