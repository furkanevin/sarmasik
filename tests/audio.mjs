import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const {assets}=JSON.parse(readFileSync('voices/flow.json','utf8'))
const files=readdirSync('fx').filter(f=>f.endsWith('.mp3')).map(f=>f.slice(0,-4))
const effects=Object.keys(assets).filter(k=>files.includes(k)&&!k.includes('-'))
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']})
try{
 const page=await browser.newPage()
 await page.route('**/audio-test.html',route=>route.fulfill({contentType:'text/html',body:'<div id="call"></div>'}))
 await page.goto(server.resolvedUrls.local[0]+'audio-test.html')
 const stats=await page.evaluate(async([effects,total])=>{
  const sound=await import('/sound.js')
  const {telephone}=await import('/calls.js')
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  let decoded=0,starts=0
  const decode=AudioContext.prototype.decodeAudioData
  AudioContext.prototype.decodeAudioData=async function(bytes){
   const buffer=await decode.call(this,bytes)
   if(buffer.duration>0)decoded++
   return buffer
  }
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){starts++;return start.apply(this,args)}
  sound.audio(true)
  for(let i=0;i<100&&decoded<total;i++)await wait(50)
  for(const key of effects)if(!['room','foot','stairs'].includes(key))sound.sfx(key)
  for(const stairs of [true,false])for(const side of [-1,1])sound.foot(1,stairs,side)
  sound.audio(false)
  const clips=[]
  window.Audio=class extends Audio{
   constructor(url){super(url);this.muted=true;this.playbackRate=8;clips.push(this)}
  }
  const calls=telephone({note(){},sfx(){}})
  for(const key of ['ev','salon','donus']){
   calls.answer(key)
   for(let i=0;i<400&&calls.active;i++){await wait(25);calls.update(.12)}
   if(calls.active)throw Error(key)
  }
  return {decoded,starts,ended:clips.filter(x=>x.ended).length,repeat:clips[0].src===clips[8].src}
 },[effects,files.length])
 assert.deepEqual(stats,{decoded:files.length,starts:effects.length+6,ended:10,repeat:true})
 console.log(stats)
}finally{
 await browser.close()
 await server.close()
}
