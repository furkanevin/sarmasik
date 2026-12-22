// node tests/basibos.mjs
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
const browser=await chromium.launch({channel:'chrome'})
try{
 await server.listen()
 const page=await browser.newPage({viewport:{width:1200,height:800}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(server.resolvedUrls.local[0]+'basibos.html')
 const report=await page.evaluate(async()=>{
  const {createBasibos}=await import('/basibos.js')
  const actor=await createBasibos()
  const mesh=actor.root.getObjectByName('Bahçıvan')
  const {position,skinWeight}=mesh.geometry.attributes
  const ankles=['R','L'].map(s=>actor.root.getObjectByName('Foot.'+s))
  const v=actor.root.position.clone()
  const sole=[[],[]]
  for(let i=0;i<position.count;i++){
   const total=skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)
   if(Math.abs(total-1)>1e-5)throw Error('Ağırlık '+i)
   if(position.getY(i)<=20)sole[+(position.getX(i)>0)].push(i)
  }
  const rows=[]
  for(const speed of [0,.6,1.35,2.1,2.6,3.45,4]){
   actor.reset(speed)
   let low=Infinity,gap=0,step=0,slide=0
   const last=[null,null]
   for(let n=0;n<300;n++){
    actor.update(1/120,speed)
    actor.root.updateMatrixWorld(true)
    for(const [i,ankle] of ankles.entries()){
     const p=ankle.getWorldPosition(v.clone())
     let floor=Infinity
     for(const k of sole[i]){
      mesh.getVertexPosition(k,v).applyMatrix4(mesh.matrixWorld)
      floor=Math.min(floor,v.y)
     }
     const {grounded:contact,pitch,pivot}=actor.feet[i]
     // Topuk veya ön taban dönerken ayak bileği ilerler, temas noktası sabittir.
     const anchor=p.z-.00185*(74*Math.sin(pitch)+pivot*(1-Math.cos(pitch)))
     low=Math.min(low,floor)
     if(contact)gap=Math.max(gap,Math.abs(floor))
     if(last[i]){
      step=Math.max(step,p.distanceTo(last[i].p))
      if(contact&&last[i].contact)slide=Math.max(slide,Math.abs(anchor-last[i].anchor+speed/120))
     }
     last[i]={p,contact,anchor}
    }
   }
   rows.push({speed,low,gap,step,slide})
  }
  const blade=actor.root.getObjectByName('Billhook')
  const tips=[]
  for(let i=0;i<=240;i++){
   actor.attack(i/120)
   actor.root.updateMatrixWorld(true)
   tips.push(blade.localToWorld(v.clone().set(219,-74,1)))
  }
  if(!(tips[78].x<-.4&&tips[124].x>.4&&tips[78].y>tips[124].y+.3))throw Error('Savuruş yayı')
  if(tips.some((p,i)=>i&&p.distanceTo(tips[i-1])>.21))throw Error('Savuruşta sıçrama')
  actor.dispose()
  return rows
 })
 console.table(report.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,+v.toFixed(6)]))))
 for(const row of report){
  assert(row.low>-.001&&row.gap<.001,'Taban teması '+row.speed)
  assert(row.slide<.0001,'Ayak kayması '+row.speed)
  assert(row.step<.105,'Adım sürekliliği '+row.speed)
 }
 await page.goto(pathToFileURL('output/Basibos.html').href)
 await page.waitForFunction(()=>document.querySelector('button').onclick!==null)
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 for(const name of ['Bekle','Yüz','Tam boy','Yürü','Koş','Duraklat','Devam et','Hamle']){
  await click(name);await page.waitForTimeout(100)
 }
 const frames=[]
 for(let i=0;i<2;i++){
  await page.getByText('Devam et',{exact:true}).waitFor({timeout:10000})
  frames.push(await page.screenshot())
  if(i===0)await click('Hamle')
 }
 assert(frames[0].equals(frames[1]),'Hamle tekrarı')
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
 await server.close()
}
