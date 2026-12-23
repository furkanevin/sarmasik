// Çalıştırma: node tests/performans.mjs etiket [proje-kökü] [kare/açı] [tekrar] [--fener]
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [name='sonra',root='.',count='60',loops='1']=process.argv.slice(2).filter(a=>!a.startsWith('--'))
const fener=process.argv.includes('--fener')
const dir='tmp/perf-'+name
mkdirSync(dir,{recursive:true})
const server=await createServer({root,server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
const browser=await chromium.launch({channel:'chrome'})
try{
 await server.listen()
 const p=await browser.newPage({viewport:{width:1920,height:1080}})
 const errors=[]
 p.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,350));errors.push(m.text())}})
 await p.route('**/main.js*',async route=>{
  const response=await route.fetch()
  const body=(await response.text()).replace('fx.render(scene,t,comfort,exposure,shutter)',`
   renderer.info.autoReset=false
   window.lab={renderer,scene,cam,fx,layout,act,glassDoor,parts,moving,shutter,puzzle,torch:typeof torch==='undefined'?null:torch}
   return`)
  await route.fulfill({response,body})
 })
 await p.goto(server.resolvedUrls.local[0]+'#isikli',{timeout:90000})
 await p.waitForFunction(()=>!!window.lab,null,{timeout:140000})
 await p.addStyleTag({content:'#panel,#hint,#logged,#act{display:none!important}'})
 const info=await p.evaluate(fener=>{
  const {torch,renderer:r,cam,scene,fx,layout,act,glassDoor,shutter,puzzle}=lab
  const gl=r.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
  const views=[
   ['A',.38,3.82,0,1.31,-4.98],['B1',0,-5.82,0,1.35,-12.1],['B2',-4.36,-8.86,-10.52,1.14,-8.6],
   ['B3',-7.4,-13.18,-4.18,1,-16.1],['B4',-7.4,-20.55,-7.44,1.36,-27],
   ['B5',2.97,-23.66,-1,1.26,-20.43],['B6',4.38,-23.66,10.26,1.28,-23.64],
   ['C',4.38,-8.85,10.9,1.33,-9.26],['D',4.5,1.58,7.8,1.27,-1.85],['F',7.4,-13.09,7.31,1.2,-19.75],
   ['E',0,-13.17,.15,1.56,-19.7],['kapi',0,-3.88,0,1.45,-6.8],
   ['cam',-5.69,-15.46,1.61,1.36,-16.5,60],['saat',-8.85,-26.1,-8.85,2,-27.16,44],
   ['kutu',9.49,-8.99,10.47,1.01,-8.87,44],['kök',.97,-17.33,1.83,.56,-18.04,58],
   ['vhs',-9.62,-8.62,-10.24,.29,-8.62,44],['esik',-3.7,-8.86,-5,1.38,-9.6,74],
   ['gunluk',2.38,-1.37,3.14,1,-1.43,49],['lamba',-7.4,-21.01,-7.4,2,-23.66,51]]
  const tick=()=>new Promise(requestAnimationFrame)
  const draw=(view,t,still=false)=>{
   const [,x,z,u,y,v,fov=79]=views[view],s=still?0:Math.sin(t*2*Math.PI)
   cam.position.set(x+.11*s,1.46+.012*s,z-.14*s)
   cam.lookAt(u+.79*s,y+.09*s,v);cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
   shutter.set(.0008*s,.0002*s)
   layout.salon.update(still?2:t,false);layout.labels.visible=false
   if(!still)act.update(false,.016)
   puzzle.update(still?0:.016,still?2:t,{x,z})
   // Fenerin gölgesi her karede yeniden çizilir; ölçülen budur.
   if(fener&&torch){torch.toggle(true);torch.update(still?1:.016,cam,{});torch.shadows(r,view===11&&!still)}
   fx.stamp(still?0:t,!still)
   r.info.reset()
   fx.render(scene,still?2:10+t,false,still?1.45:null,shutter)
  }
  const wait=async q=>{
   for(let i=0;i<240;i++){
    if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6
    await tick()
   }
   throw Error('GPU ölçüm süresi aşıldı')
  }
  window.sample=async(view,n)=>{
   const data=[],queries=[]
   for(let i=0;i<6;i++){draw(view,i/6);await tick()}
   let then=performance.now()
   for(let i=0;i<n;i++){
    const t=i/n
    if(view===11){
     if(i===0)glassDoor.toggle()
     if(glassDoor.tick(1.4/n))r.shadowMap.needsUpdate=true
    }
    if(ext){
     const q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);queries.push(q)
    }
    const start=performance.now()
    draw(view,t)
    const submit=performance.now()-start
    if(ext)gl.endQuery(ext.TIME_ELAPSED_EXT)
    const {calls,triangles}=r.info.render
    await tick()
    const now=performance.now()
    data.push({calls,triangles,submit,frame:now-then});then=now
   }
   for(let i=0;i<queries.length;i++){
    data[i].gpu=await wait(queries[i])
    gl.deleteQuery(queries[i])
   }
   if(ext&&gl.getParameter(ext.GPU_DISJOINT_EXT))throw Error("GPU zamanlayıcısı kesildi")
   return data
  }
  window.snap=i=>{
   draw(i,0,true)
   return r.domElement.toDataURL()
  }
  return {gpu,chrome:navigator.userAgent,timer:!!ext,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,lights:scene.children.filter(o=>o.isLight).length,views:views.map(v=>v[0])}
 },fener)
 console.log(info)
 const results={info,samples:[]}
 for(let i=0;i<info.views.length;i++){
  const png=await p.evaluate(j=>snap(j),i)
  writeFileSync(dir+'/'+info.views[i]+'.png',Buffer.from(png.split(',')[1],'base64'))
 }
 for(let pass=0;pass<Number(loops);pass++){
  for(let i=0;i<12;i++){
   const data=await p.evaluate(([j,n])=>sample(j,n),[i,Number(count)])
   const med=k=>data.map(x=>x[k]).sort((a,b)=>a-b)[Math.floor(data.length/2)]?.toFixed(2)
   console.log(pass,info.views[i],...['calls','triangles','submit','frame','gpu'].map(med))
   results.samples.push({pass,view:info.views[i],data})
   writeFileSync(dir+'/data.json',JSON.stringify(results))
  }
 }
 if(process.argv.includes('--gecit')){
  // Aynı sahneyi tüm katmanlarla ve geçit elemesiyle karşılaştır.
  const diff=await p.evaluate(async()=>{
   const {DOORS,GLASS}=await import('/layout.js')
   const {cam,renderer:r,fx,scene,shutter,glassDoor}=lab
   if(!glassDoor.open){glassDoor.toggle();glassDoor.tick(2);r.shadowMap.needsUpdate=true}
   // Antredeki toz performance.now() ile hareket eder. Yalnızca bu
   // karşılaştırmada iki kare arasında aynı konumda tut.
   scene.traverse(o=>{if(o.isPoints)o.onBeforeRender=()=>{}})
   const gl=r.getContext(),w=800,h=450
   r.setSize(w,h,false);fx.resize(w,h)
   shutter.set(0,0);fx.stamp(0,false);cam.fov=79;cam.updateProjectionMatrix()
   const a=new Uint8Array(w*h*4),b=a.slice(),results=[]
   function read(out){
    fx.render(scene,2,false,1.45,shutter)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,out)
   }
   for(const {axis,at,c,id} of [...DOORS,...GLASS.map(g=>({...g,c:(g.from+g.to)/2,id:'cam'+g.at}))]){
    for(const sign of [-1,1])for(const d of [.34,2.35]){
     if(axis==='x'){
      cam.position.set(at+d*sign,1.46,c+.26);cam.lookAt(at-sign,1.32,c-.43)
     }else{
      cam.position.set(c+.26,1.46,at+d*sign);cam.lookAt(c-.43,1.32,at-sign)
     }
     cam.layers.enable(1);read(a)
     cam.layers.disable(1);read(b)
     let changed=0
     for(let j=0;j<a.length;j+=4){
      if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>12)changed++
     }
     results.push({id,sign,d,changed})
    }
   }
   return results
  })
  console.log('Geçitler',diff.length,diff.filter(d=>d.changed))
  writeFileSync(dir+'/gecit.json',JSON.stringify(diff))
  assert.ok(diff.every(d=>d.changed<36),'Geçitte görüntünün en az %0,01 kadarı farklı')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
