import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import jpeg from 'jpeg-js'

const dir='tmp/donem'
mkdirSync(dir,{recursive:true})
const frames=process.argv.includes('--video')?64:17
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 await server.listen()
 const page=await browser.newPage({viewport:{width:960,height:600}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/main.js*',async route=>{
  const r=await route.fetch()
  const body=(await r.text()).replace('fx.render(scene,t,comfort,exposure,shutter)',`
   window.shoot=([x,z,u,y,v,fov,time])=>{
    cam.position.set(x,1.46+.009*Math.sin(time*9),z)
    cam.lookAt(u,y,v);cam.fov=fov;cam.updateProjectionMatrix()
    layout.salon.update(time,false);layout.labels.visible=false
    fx.stamp(0,false);fx.render(scene,time,false,1.45,new T.Vector2())
    return walk.inside(x,z)||walk.passage(x,z)
   }
   return`)
  await route.fulfill({response:r,body})
 })
 await page.goto(server.resolvedUrls.local[0]+'#donemler',{timeout:90000})
 await page.waitForFunction(()=>!!window.shoot,null,{timeout:90000}).catch(e=>{
  throw errors.length?new Error(errors.join('\n')):e
 })
 const ROOMS=await page.evaluate(async()=>(await import('/layout.js')).ROOMS)
 await page.addStyleTag({content:'#panel,#hint,#logged,#act{display:none}'})
 for(const id of ['B1','B2','B3','B5','B6']){
  const r=ROOMS[id],c=Math.round(Math.cos(r.rot)),s=Math.round(Math.sin(r.rot))
  const at=(x,z)=>[r.x[0]+3.6+c*x+s*z,r.z[0]+3.6-s*x+c*z]
  const modern=r.era===2010,tv=r.era===1990
  const shoot=async(name,[x,z,u,y,v,fov=44],time=0)=>{
   const [a,b]=at(u,v)
   const reachable=await page.evaluate(p=>window.shoot(p),[...at(x,z),a,y,b,fov,time])
   assert.ok(reachable,id+' '+name+' kamera engelin içinde '+x+','+z)
   return page.screenshot({path:dir+'/'+id+'-'+name+'.jpg',quality:94})
  }
  await shoot('cihaz',modern?[2.04,-2.79,3.2,1.06,-1.95]:tv?[-1.38,.1,-3.2,1.04,.24]:[1.96,.12,3.13,.96,.05])
  if(modern)await shoot('klavye',[2.25,-2.62,2.89,.82,-2.105])
  await shoot('esya',modern?[-1.42,-.71,-3.17,1.14,-1.57]:tv?[.17,.44,.02,.53,1.4]:[-.444,.048,-1.34,.53,.08])
  await shoot('saat',[-1.45,-2.68,-1.45,2,-3.5])
  await shoot('tablo',[-2.65,modern?-2.78:-2.51,-2.65,1.45,-3.53,58])
  await shoot('aile',[2.18,-2.635,2.2,1.55,-3.53,52])
  const values=[]
  for(let i=0;i<frames;i++){
   const t=i/(frames-1),f=.5-.5*Math.cos(Math.PI*t)
   const y=1.62+.81*Math.sin(t*Math.PI)
   // Yerel eksende adımlarla ilerlerken floresan veya glob kamera merkezini geçer.
   const pose=modern?[.14*f,3.08-1.86*f,-1.2+4.53*f,y,-1.96,68]:
     tv?[3.09-2.18*f,-.07-.29*f,-2.6+1.72*f,y,(id==='B2'?1:-1)*(-1.39+4.21*f),68]:
     [.14,3.09-1.77*f,(id==='B3'?1:-1)*(-1.83+5.01*f),y,-2.4+2.5*f,68]
   const frame=jpeg.decode(await shoot('yuru'+i,pose,2.56*t))
   let sum=0,white=0
   for(let j=0;j<frame.data.length;j+=16){
    const a=frame.data,y=.2126*a[j]+.7152*a[j+1]+.0722*a[j+2]
    sum+=y;if(y>243)white++
   }
   const samples=frame.data.length/16
   values.push([sum/samples,white/samples])
  }
  const avg=values.map(v=>v[0]),peak=Math.max(...values.map(v=>v[1]))
  const jump=Math.max(...avg.slice(1).map((x,i)=>Math.abs(x-avg[i])))
  console.log(id,frames,'kare, en büyük ortalama parlaklık farkı',jump.toFixed(2),'en yüksek beyaz alan %',(100*peak).toFixed(2))
  assert.ok(Math.min(...avg)>12&&peak<.055&&jump<14,id+' pozlama veya ışık sıçraması')
 }
 assert.deepEqual(errors,[])
}finally{await server.close();await browser.close()}
