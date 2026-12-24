// Ekran boyu değişince (F11, pencere, monitör) görüntü hattı sağlam kalır. node tests/ekran.mjs
// Oyun yamasız, kendi döngüsüyle açılır: hata yüklenirken gelen F11'deydi, sonradan boy değiştirerek görünmez.
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch} from './tarayici.mjs'
const dir='tmp/ekran',errors=[],SMALL=[1280,720],FULL=[1920,1080];mkdirSync(dir,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'});await server.listen()
const browser=await launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required','--mute-audio']})
try{
 const p=await browser.newPage({viewport:{width:SMALL[0],height:SMALL[1]}}),js=(f,a)=>p.evaluate(f,a)
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{const t=m.text();if(['error','warning'].includes(m.type())&&!/GL Driver Message/.test(t))errors.push(t.replace(/^\[\.WebGL-\w+\]\s*/,''))})
 await p.addInitScript(()=>{
  // Gerçek fareyi kilitleme.
  let el=null;Object.defineProperty(document,'pointerLockElement',{get:()=>el})
  Element.prototype.requestPointerLock=function(){el=this;document.dispatchEvent(new Event('pointerlockchange'))}
  document.exitPointerLock=()=>{el=null;document.dispatchEvent(new Event('pointerlockchange'))}
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(t,o){const c=get.call(this,t,o);if(t==='webgl2')window.gl??=c;return c}
  // Çizilen karenin 32×18 küçüğü: oyunun döngüsünden sonra, tuval temizlenmeden okunur.
  window.kare=(wait=2)=>new Promise(done=>{const c=document.createElement('canvas');c.width=32;c.height=18;const x=c.getContext('2d',{willReadFrequently:true})
   const step=()=>requestAnimationFrame(()=>{if(wait-->0)return step();x.drawImage(gl.canvas,0,0,32,18);const d=x.getImageData(0,0,32,18).data,rgb=[];for(let i=0;i<d.length;i++)if(i%4<3)rgb.push(d[i]);done({w:gl.canvas.width,h:gl.canvas.height,rgb,m:window.fx.metering})});step()})
 })
 const size=(w,h)=>p.setViewportSize({width:w,height:h})
 const luma=rgb=>Array.from({length:rgb.length/3},(_,i)=>.3*rgb[i*3]+.59*rgb[i*3+1]+.11*rgb[i*3+2])
 const like=(a,b)=>{const u=luma(a),v=luma(b),m=u.reduce((s,x)=>s+x,0)/u.length,n=v.reduce((s,x)=>s+x,0)/v.length;let p=0,q=0,r=0;for(let i=0;i<u.length;i++){p+=(u[i]-m)*(v[i]-n);q+=(u[i]-m)**2;r+=(v[i]-n)**2}return p/Math.sqrt(q*r||1)}
 const save=async name=>writeFileSync(dir+'/'+name+'.jpg',await p.screenshot({type:'jpeg',quality:90}))
 const say=(name,k,c)=>{const n=k.rgb.length/3,a=[0,1,2].map(j=>(k.rgb.filter((_,i)=>i%3===j).reduce((s,v)=>s+v,0)/n).toFixed(0));console.log(name.padEnd(30),k.w+'x'+k.h,'renk',a.join(),c===undefined?'':'benzerlik '+c.toFixed(3),'poz',k.m.exposure.toFixed(2))}
 async function same(name,ref,min=.93){const k=await js(()=>kare()),c=like(ref.rgb,k.rgb);say(name,k,c);if(!(c>min))await save('bozuk');assert.ok(c>min,name+': görüntü bozuldu, benzerlik '+c.toFixed(3));assert.ok(Number.isFinite(k.m.exposure)&&k.m.wb.every(Number.isFinite),name+': pozlama ya da beyaz dengesi sayı değil');return k}

 // 1. Furkan'ın yaptığı: sayfa açılır, yüklenirken F11'e basılır, bir daha boy değişmez.
 await p.goto(server.resolvedUrls.local[0],{waitUntil:'commit',timeout:90000})
 await p.waitForFunction(()=>window.fx,null,{timeout:60000,polling:20})
 // Hata yalnız ev derlendikten sonra, yankı salonu derlenmeden gelen boyda çıkıyordu; o an burada beklenir.
 await js(()=>{const own=fx.prepare;let n=0;fx.prepare=async s=>{if(++n===2){window.arada=true;await new Promise(r=>addEventListener('resize',()=>setTimeout(r),{once:true}))}return own(s)}})
 await p.waitForFunction(()=>window.arada,null,{timeout:90000,polling:20});await size(...FULL)
 await p.waitForFunction(()=>{const b=document.querySelector('#menu button');return b&&!b.disabled},null,{timeout:90000})
 await p.waitForTimeout(400);const first=await js(()=>kare());say('yüklenirken F11',first);await save('ilk-f11')
 await size(...SMALL);await js(()=>kare());await size(...FULL);const menu=await js(()=>kare());say('iki F11 sonrası',menu);await save('menu')
 const c=like(first.rgb,menu.rgb);console.log('ilk F11 ile sonrası benzerlik',c.toFixed(3),errors.length?'· '+errors.length+' uyarı: '+errors[0]:'')
 assert.ok(c>.93,'Yüklenirken gelen F11 görüntüyü bozdu')

 // 2. Menüde, açılış filminde ve oyunda art arda boylar: hepsi aynı görüntüyü verir.
 const cdp=await p.context().newCDPSession(p),scaled=(width,height,deviceScaleFactor)=>cdp.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor,mobile:false})
 const burst=()=>js(()=>{const own=Object.fromEntries(['innerWidth','innerHeight'].map(k=>[k,Object.getOwnPropertyDescriptor(window,k)])),fake=(w,h)=>{for(const [k,v] of [['innerWidth',w],['innerHeight',h]])Object.defineProperty(window,k,{value:v,configurable:true});window.onresize()}
  // Aynı karede birkaç boy, sonra simge durumundaki sıfır boy.
  for(const s of [[1919,947],[641,361],[1280,3],[0,0],[1280,0],[1367,769],[0,0]])fake(...s)
  for(const k in own)Object.defineProperty(window,k,own[k]);window.onresize()})
 async function sweep(name){
  await size(...FULL);const ref=await js(()=>kare());say(name,ref)
  await size(...SMALL);await same(name+' küçük',ref)
  await size(1919,1079);await same(name+' tek sayılı',ref)
  for(const r of [1.25,1.5]){await scaled(Math.round(1920/r),1080/r,r);const k=await same(name+' ölçek '+r,ref);assert.deepEqual([k.w,k.h],FULL)}
  await scaled(...FULL,1);await size(...SMALL);await size(...FULL);await burst();await same(name+' art arda',ref)
 }
 await sweep('menü')
 await js(()=>document.querySelector('#menu button').click());await p.waitForTimeout(500)
 for(const s of [SMALL,FULL]){await size(...s);const k=await js(()=>kare());say('film',k);assert.ok(luma(k.rgb).reduce((a,b)=>a+b,0)/576>20,'Film karardı')}
 await js(()=>{oyun.events.enabled=false;oyun.bahce.enabled=false});await p.waitForTimeout(5500);await sweep('oyun')
 // Derinlik dokusu yine de yanlış boyda ayrılırsa ilk karede fark edilip baştan ayrılır.
 const ref=await js(()=>kare());await js(()=>{window.eksik=0;gl.texStorage2D=function(t,n,f,w,h){if(f===gl.DEPTH_COMPONENT24&&!eksik++)w=h=8;return WebGL2RenderingContext.prototype.texStorage2D.call(this,t,n,f,w,h)}})
 await size(...SMALL);await same('eksik çerçeve',ref);assert.ok(await js(()=>{delete gl.texStorage2D;return eksik>1}),'Eksik çerçeve denenmedi');await size(...FULL)

 // 3. Kayıt yazısı: solda süre ve pil, sağda tarih ve birim; H hepsini kaldırır. Pil yalnız azalır, hiç bitmez.
 const corner=()=>js(()=>new Promise(done=>requestAnimationFrame(()=>{const w=gl.canvas.width,c=document.createElement('canvas');c.width=w;c.height=120;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(gl.canvas,0,0);const lit=a=>{const d=x.getImageData(a,0,480,120).data;let n=0;for(let i=0;i<d.length;i+=4)if(Math.min(d[i],d[i+1],d[i+2])>150)n++;return n};done([lit(0),lit(w-480)])})))
 const on=await corner();await save('yazi');await p.keyboard.press('KeyH');await p.waitForTimeout(120);const off=await corner();await p.keyboard.press('KeyH')
 assert.ok(on.every(n=>n>800),'Yazı yok '+on);assert.ok(off.every((n,i)=>n<on[i]*.1),'H yazıyı kaldırmadı '+off)
 const drop=await js(async()=>{const {battery}=await import('/lens.js');return Array.from({length:400},(_,i)=>battery(i*60))})
 assert.ok(drop.every((v,i)=>v>=1&&(!i||v<=drop[i-1])),'Pil doldu ya da bitti');console.log('yazı',on.join(),'· H ile',off.join(),'· pil 0/30/60/120 dk',[0,30,60,120].map(i=>drop[i]).join())
 assert.deepEqual(errors,[]);console.log('ekran tamam')
}finally{await browser.close();await server.close()}
