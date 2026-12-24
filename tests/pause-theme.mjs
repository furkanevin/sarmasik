import {launch} from './tarayici.mjs'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'})
await server.listen()
const browser=await launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:960,height:600}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  // Sahte fare kilidi: başsız Chrome gerçek kilitte bilgisayarın faresini pencereye hapseder.
  let el=null;Object.defineProperty(Document.prototype,'pointerLockElement',{get:()=>el})
  const say=()=>document.dispatchEvent(new Event('pointerlockchange'))
  Element.prototype.requestPointerLock=async function(){el=this;say()};Document.prototype.exitPointerLock=()=>{el=null;say()}
  window.tracks=[]
  window.Audio=class extends Audio{constructor(...args){super(...args);tracks.push(this)}}
  window.AudioContext=class extends AudioContext{constructor(){super();window.gameAudio=this}}
 })
 await p.goto(server.resolvedUrls.local[0],{timeout:90000})
 const btn=p.locator('#panel button')
 // Tarayıcı ses izni vermiyor: menü kapalı bekler. İlk tuş menüyü ve müziği birlikte açar; Ayarlar'a girmek gerekmez.
 await p.locator('#kapi').waitFor({state:'visible',timeout:90000});assert.equal(await p.locator('#menu nav').isVisible(),false)
 mkdirSync('tmp/tema',{recursive:true});await p.waitForFunction(()=>!document.querySelector('#panel button').disabled,null,{timeout:100000});await p.waitForTimeout(600);await p.screenshot({path:'tmp/tema/kapi.jpg',quality:92})
 await p.keyboard.press('Escape');assert.ok(await p.locator('#kapi').isVisible(),'Escape sesi açmaz, menüyü de açmamalı')
 await p.keyboard.press('k')
 await p.waitForFunction(()=>tracks.some(t=>t.loop&&!t.paused&&t.volume>.33&&t.currentTime>.3),null,{timeout:8000})
 assert.ok(await p.locator('#menu nav').isVisible());assert.equal(await p.locator('#kapi').isVisible(),false);await p.waitForTimeout(300);await p.screenshot({path:'tmp/tema/menu.jpg',quality:92});console.log('menü müziği ilk tuşta başladı')
 await btn.click({timeout:100000})
 await p.waitForFunction(()=>document.pointerLockElement&&window.gameAudio?.state==='running')
 await p.keyboard.down('w');await p.waitForTimeout(1700);await p.keyboard.up('w')
 console.log(await p.evaluate(()=>[oyun.sound.beats('top',[]),oyun.sound.beats('dolap-icinden',[])]))
 for(let i=0;i<2;i++){
  await p.evaluate(()=>document.exitPointerLock())
  await p.waitForFunction(()=>gameAudio.state==='suspended'&&tracks.some(t=>t.loop&&!t.paused&&t.volume>.33&&t.currentTime>.65))
  const info=await p.evaluate(()=>tracks.filter(t=>t.loop).map(t=>[t.duration,t.currentTime,t.volume]))
  console.log(info);assert.equal(info.length,1);assert.ok(Math.abs(info[0][0]-52)<.1)
  await btn.click()
  await p.waitForFunction(()=>gameAudio.state==='running'&&tracks.every(t=>!t.loop||t.paused&&t.volume===0))
  await p.waitForTimeout(1300)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
