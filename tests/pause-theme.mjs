import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:640,height:400}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  window.tracks=[]
  window.Audio=class extends Audio{constructor(...args){super(...args);tracks.push(this)}}
  window.AudioContext=class extends AudioContext{constructor(){super();window.gameAudio=this}}
 })
 await p.goto(server.resolvedUrls.local[0],{timeout:90000})
 const btn=p.locator('#panel button')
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
