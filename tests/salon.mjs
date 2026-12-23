import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import jpeg from 'jpeg-js'

// Sabit pozlama, oyun kamerasının lensi ve aynı yürüyüş. Eskiden ampulle birlikte
// bütün reflektör beyaza doyuyordu. Eşikleri yalnız bu çözünürlük ve kadrajda kullan.
const folder='tmp/salon'
mkdirSync(folder,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 await server.listen()
 const page=await browser.newPage({viewport:{width:832,height:560}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/main.js*',async route=>{
  const r=await route.fetch()
  const body=(await r.text()).replace('fx.render(scene,t,comfort,exposure,shutter)',`
   window.salonShot=([x,z,u,y,v,fov,time=0])=>{
    cam.position.set(x-7.4,1.46,z-23.66)
    cam.lookAt(u-7.4,y,v-23.66);cam.fov=fov;cam.updateProjectionMatrix()
    layout.salon.update(time,false);layout.labels.visible=false
    fx.stamp(0,false);fx.render(scene,time,false,1.45,new T.Vector2())
   }
   return`)
  await route.fulfill({response:r,body})
 })
 await page.goto(server.resolvedUrls.local[0]+'#salon-1950',{timeout:90000})
 await page.waitForFunction(()=>!!window.salonShot,null,{timeout:60000})
 await page.addStyleTag({content:'#panel,#hint,#logged,#act{display:none}'})
 async function shoot(name,pose){
  await page.evaluate(p=>window.salonShot(p),pose)
  return page.screenshot({path:folder+'/'+name+'.jpg',quality:94})
 }
 for(const [name,...pose] of [
  ['radyo',.32,-1.97,.37,.96,-3.36,44],
  ['vitrin',1.83,-2.6,3.28,1.22,-2.03,54],
  ['kart',-.88,-1.94,-.98,1.912,-3.1,48],
  ['sehpa',-.875,.247,-1.567,.535,.182,44],
  ['mektup',-.9,-.287,-1.56,.5,-.2,44]
 ])await shoot(name,pose)
 const bright=[]
 for(let i=0;i<=16;i++){
  const f=i/16,a=-Math.cos(Math.PI*f),z=2.98-.86*(1-a*a)
  const frame=await shoot('isik-'+String(i).padStart(2,'0'),[.65*a,z,1.18*a,2.08+.07*Math.sin(95*f*.064),0,53,95*f/30])
  const {width,data}=jpeg.decode(frame)
  let count=0
  for(let p=196*width*4;p<340*width*4;p+=4){
   if(data[p]>244&&data[p+1]>231&&data[p+2]>196)count++
  }
  bright.push(count)
 }
 assert.deepEqual(errors,[])
 console.log('Lamba çevresindeki parlak piksel sayıları',bright)
 assert.ok(Math.min(...bright)>260&&Math.max(...bright)<2250,'Ampul ve cam ayrı seçilmeli')
 for(let i=1;i<bright.length;i++){
  assert.ok(Math.abs(bright[i]-bright[i-1])<370,'Parlama aniden değişti, kare '+i)
 }
 console.log('Yakın planlar ve hareket dizisi',folder)
}finally{await browser.close();await server.close()}
