import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const {assets}=JSON.parse(readFileSync('voices/flow.json','utf8'))
const files=readdirSync('fx').filter(f=>f.endsWith('.mp3')).map(f=>f.slice(0,-4))
const effects=files.filter(k=>!['room','foot','foot2','stairs','stairs2'].includes(k))
for(const name of effects)assert.ok(assets[name]?.sessions.length,name)
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']})
try{
 const page=await browser.newPage()
 await page.route('**/audio-test.html',route=>route.fulfill({contentType:'text/html',body:'<div id="call"></div>'}))
 await page.goto(server.resolvedUrls.local[0]+'audio-test.html',{timeout:90000})
 const stats=await page.evaluate(async([effects,total])=>{
  const sound=await import('/sound.js')
  const {telephone}=await import('/calls.js')
  const {TALKS}=await import('/conversations.js')
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  let decoded=0,starts=0
  const recordings=new WeakSet()
  AudioContext.prototype.createOscillator=()=>{throw Error('Sentezlenen ses')}
  const decode=AudioContext.prototype.decodeAudioData
  AudioContext.prototype.decodeAudioData=async function(bytes){
   const buffer=await decode.call(this,bytes)
   if(buffer.duration>0){decoded++;recordings.add(buffer)}
   return buffer
  }
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   if(!recordings.has(this.buffer))throw Error('Kayıtsız ses kaynağı')
   starts++;return start.apply(this,args)
  }
  sound.audio(true)
  for(let i=0;i<100&&decoded<total;i++)await wait(50)
  for(const key of effects)sound.sfx(key)
  const tape=sound.sfx('kaset')
  tape.level(1);tape.mood(.5,.3,false)
  tape.step(true);tape.breath(1,true);tape.whisper(1);tape.click();tape.shutter()
  await wait(20)
  tape.stop()
  for(const key of ['kol','arkasi','portre','tirnak'])sound.at(key,[0,1,-2])
  for(const stairs of [true,false])for(const side of [-1,1])sound.foot(1,stairs,side)
  sound.audio(false)
  const clips=[]
  window.Audio=class extends Audio{
   constructor(url){super(url);this.muted=true;this.playbackRate=8;clips.push(this)}
  }
  // Görüşmeler yan yana sınanır; her biri kendi telefonunda sonuna dek çalar.
  const talk=async key=>{
   const calls=telephone({sfx(){}})
   calls.play(key)
   for(let i=0;i<1600&&calls.active;i++){await wait(25);calls.update(.12)}
   if(calls.active)throw Error(key)
  }
  for(let i=0;i<TALKS.length;i+=5)await Promise.all(TALKS.slice(i,i+5).map(t=>talk(t.id)))
  return {decoded,starts,ended:clips.filter(x=>x.ended).length,lines:TALKS.reduce((n,t)=>n+t.lines.length,0),repeat:clips.filter(x=>x.src===clips[0].src).length===2}
 },[effects,files.length])
 const {lines,...rest}=stats
 assert.deepEqual(rest,{decoded:files.length,starts:effects.length+4+5+8+4,ended:lines,repeat:true},'Her satırın kaydı sonuna dek çalmalı')
 console.log(stats)
}finally{
 await browser.close()
 await server.close()
}
