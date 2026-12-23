import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import jpeg from 'jpeg-js'
const [folder='odalar',filter='']=process.argv.slice(2).filter(a=>a!=='--video')
const out='tmp/'+folder
mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const s=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
try{
 await s.listen()
 const p=await b.newPage({viewport:{width:1000,height:625}})
 const errors=[]
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
 await p.route('**/main.js*',async route=>{
  const r=await route.fetch()
  await route.fulfill({response:r,body:(await r.text()).replace('fx.render(scene,t,comfort,exposure,shutter)',`
   window.shot=([a,b,c,d,e,f,time])=>{
    cam.position.set(a,1.46+.009*Math.sin(9*time),b);cam.lookAt(c,d,e);cam.fov=f;cam.updateProjectionMatrix()
    layout.salon.update(time,false);layout.labels.visible=false;fx.stamp(0,false)
    fx.render(scene,time,false,1.45,new T.Vector2())
    return walk.inside(a,b)||walk.passage(a,b)
   }
   return`)})
 })
 await p.goto(s.resolvedUrls.local[0]+'#isikli',{timeout:90000});await p.waitForFunction(()=>!!window.shot,null,{timeout:100000})
 await p.addStyleTag({content:'#panel,#hint,#act,#logged{display:none}'})
 const poses=[
 ['kasa',-3.04,-8.46,-3.74,1.41,-9.11,60],['esik',-7.8,-13.1,-7.13,1.29,-12.15,66],
 ['vhs',-9.62,-8.62,-10.24,.29,-8.62,44],['cay',-7.52,-8.22,-7.49,.53,-7.43,44],
 ['telefon',-9.38,-8.12,-10.46,.84,-7.9,44],['sehpa',-7.1,-8.81,-7.4,.6,-7.47,52],
 ['plak',-5.29,-16.2,-4.34,.95,-16.24,44],['koltuk',-7.29,-16.76,-10.18,.83,-16.18,57],
 ['pc',2.15,-2.8-8.86,3.2,.99,-10.71,48],['dosya',-1.24,-9.69,-3.16,.84,-10.46,56],
 ['C',4.38,-8.85,10.9,1.33,-9.26,74],['Cters',9.3,-10.94,4.17,1.32,-8.6,72],
 ['Ckutu',9.49,-8.99,10.47,1.01,-8.87,44],['Ccark',9.72,-11.29,10.9,1.4,-11.5,45],
 ['D',4.5,1.58,7.8,1.27,-1.85,72],['Dters',8.68,-4.48,6.74,1.13,1.43,73],
 ['Dmasa',5.6,-3.15,5.57,.89,-4.31,46],['Ddolap',7.1,-.51,8.82,1.2,-.46,66],
 ['F',7.4,-13.09,7.31,1.2,-19.75,76],['Fters',7.4,-19.31,8.48,1.32,-13.6,77],
 ['Fvana',8.69,-18.48,8.7,1.47,-19.86,46],['Fmotor',6.88,-16.29,5.72,.71,-17.43,58],
 ['E',3.12,-16.31,-2,1.43,-16.58,76],['Eters',0,-13.03,.15,1.68,-19.7,74],
 ['Ebank',1.11,-17.26,2.2,.65,-18.7,52],['Eipucu',.97,-17.33,1.83,.56,-18.04,58],['Ekova',-.69,-17.62,-1.98,1.04,-18.58,56],
 ['Eagiz',-1.24,-15.24,-2.5,.98,-14.2,50],['Ecam',-5.69,-15.46,1.61,1.36,-16.5,66]]
 async function capture(name,pose,t=0){
  const ok=await p.evaluate(args=>window.shot(args),[...pose,t])
  if(!ok)errors.push(name+' kamera engelde')
  return p.screenshot({path:out+'/'+name+'.jpg',quality:95})
 }
 for(const [n,...pose] of poses)if(new RegExp(filter).test(n))await capture(n,pose)
 if(process.argv.includes('--video')){
  const routes={
   kapi:t=>[-2.43-2.31*t,-8.54-.38*t,-4.42-2.31*t,1.37,-10.38+1.57*t,69],
   atolye:t=>[4.53+t*2.06,-8.85,10.71,1.36,-11.28+4.21*t,69],
   revir:t=>[4.59+t*1.87,1.49-1.38*t,5.35+t*4.15,1.36,-4.51+4.26*t,69],
   pompa:t=>[7.39,-13.17-t*2.17,5.2+4.84*t,1.41,-18.94,69],
   sera:t=>[.02+.69*t,-13.18-1.98*t,-2.2+4.59*t,1.42,-18.97,69]
  }
  for(const [name,route] of Object.entries(routes)){
   if(!new RegExp(filter).test(name))continue
   const means=[]
   let peak=0
   for(let i=0;i<48;i++){
    const t=i/47,pose=route(.5-.5*Math.cos(Math.PI*t))
    pose[3]+=(name==='kapi'?.26:1.15)*Math.sin(t*Math.PI)
    const {data}=jpeg.decode(await capture(name+i,pose,2*t))
    let y=0,high=0
    for(let j=0;j<data.length;j+=16){
     const lum=.213*data[j]+.715*data[j+1]+.072*data[j+2]
     y+=lum;if(lum>243)high++
    }
    means.push(y*16/data.length)
    peak=Math.max(peak,high*16/data.length)
   }
   const delta=Math.max(...means.slice(1).map((a,i)=>Math.abs(a-means[i])))
   console.log(name,'kare farkı',delta.toFixed(2),'beyaz alan %',(100*peak).toFixed(2))
   assert.ok(peak<.055&&delta<14&&Math.min(...means)>12,name+' ışık')
  }
 }
 console.log(out,'yakın planlar',errors)
 assert.deepEqual(errors,[])
}finally{await b.close();await s.close()}
