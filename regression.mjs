import {launch} from './tests/tarayici.mjs'
import jpeg from 'jpeg-js'
import {createServer} from 'vite'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const update=process.argv.includes('--update')
const dir='tmp/after'
const refs='tests/antre'
if(update)mkdirSync(refs,{recursive:true})
const failures=[]
function compare(name,bytes){
 const ref=refs+'/'+name+'.jpg'
 if(update){writeFileSync(ref,bytes);return}
 const a=jpeg.decode(readFileSync(ref)),b=jpeg.decode(bytes)
 assert.equal(a.width,b.width);assert.equal(a.height,b.height)
 let changes=0
 for(let i=0;i<a.data.length;i+=4){
  const err=Math.abs(a.data[i]-b.data[i])+Math.abs(a.data[i+1]-b.data[i+1])+Math.abs(a.data[i+2]-b.data[i+2])
  if(err>72)changes++
 }
 const fraction=changes/(a.width*a.height)
 if(fraction>.008)failures.push(name+' '+(100*fraction).toFixed(2)+'%')
}
mkdirSync(dir,{recursive:true})
const shots=[
 ['aplik',2.57,-.21,-2.19,.578,44],
 ['kulp',.39,-4.41,.66,-.47,40],
 ['vazo',2.32,-1.18,-1.102,-.01,64],
 ['abajur',1.82,2.48,-1.79,-.32,52],
 ['avize',.52,3.83,.112,.469,25],
 ['bavul',-1.68,2.79,1.98,-.54,47],
 ['tablo',-1.1,1.38,1.76,.2,59],
 ['antre',.38,3.82,.024,-.035,79],
 ['masa',1.88,-.98,-1.57,.16,75],
 ['kapi',-.27,3.96,2.66,-.39,46]
]
const browser=await launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
try{
await server.listen()
const p=await browser.newPage({viewport:{width:960,height:600}}),errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.route('**/main.js*',async route=>{
 const r=await route.fetch()
 const code=(await r.text()).replace('fx.render(scene,t,comfort,exposure,shutter)',`
 window.capture=([x,z,yaw,pitch,fov])=>{
 cam.position.set(x,1.46,z);cam.rotation.set(pitch,yaw,0,'YXZ')
 cam.fov=fov;cam.updateProjectionMatrix()
 fx.stamp(0,false);fx.render(scene,4,false,1,new T.Vector2())
 }
 // Döngü artık gameFrame'in dışında sürüyor: durdurulmazsa her karede bu açıya geri döner.
 window.capture([.38,3.82,.024,-.035,79]);window.requestAnimationFrame=()=>0;return`)
 await route.fulfill({response:r,body:code})
})
await p.goto(server.resolvedUrls.local[0]+'#isikli')
await p.waitForFunction(()=>window.capture!=null,null,{timeout:90000})
await p.addStyleTag({content:'#panel,#osd{display:none}'})
for(const [name,...pose] of shots){
 await p.evaluate(a=>window.capture(a),pose)
 compare(name,await p.screenshot({path:dir+'/'+name+'.jpg',quality:96}))
}
assert.deepEqual(errors,[])
assert.deepEqual(failures,[],"Changed views: "+failures.join(", "))
console.log(shots.length,'views rendered without errors')
}finally{await server.close();await browser.close()}

