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
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()==='log')console.log(m.text())})
 await page.goto(server.resolvedUrls.local[0]+'basibos.html',{timeout:90000})
 const report=await page.evaluate(async()=>{
  const {distanceToStrike}=await import('/basibos-gait.js')
  const {createBasibos}=await import('/basibos.js')
  const actor=await createBasibos()
  const mesh=actor.root.getObjectByName('Bahçıvan')
  const {position,skinWeight}=mesh.geometry.attributes
  const ankles=['R','L'].map(s=>actor.root.getObjectByName('Foot.'+s))
  const v=actor.root.position.clone()
  const sole=[[],[]]
  for(let i=0;i<position.count;i++){
   const total=skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i)
   if(Math.abs(total-1)>1e-5)throw Error('Ağırlık '+i)
   if(position.getY(i)<=20)sole[+(position.getX(i)>0)].push(i)
  }
  const rows=[]
  // Taban geometrisinden gerçek temas noktası. İleri itişte tarak, inişte topuk.
  const markers=sole.map(ids=>ids.filter(k=>position.getY(k)===0))
  function supportPoint(i){
   const pitch=actor.feet[i].pitch
   const candidates=markers[i].filter(k=>pitch>0?position.getZ(k)>72:position.getZ(k)<0)
   const k=candidates.reduce((a,b)=>position.getZ(a)<position.getZ(b)?a:b)
   return mesh.getVertexPosition(k,v).applyMatrix4(mesh.matrixWorld).z-position.getZ(k)*.00185
  }
  for(const speed of [0,.08,.6,1.35,2.1,2.6,3.45,4]){
   actor.reset(speed)
   let roll=0,low=Infinity,gap=0,step=0,slide=0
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
     const anchor=supportPoint(i)
     if(contact)roll=Math.max(roll,pitch)
     low=Math.min(low,floor)
     if(contact)gap=Math.max(gap,Math.abs(floor))
     if(last[i]){
      step=Math.max(step,p.distanceTo(last[i].p))
      if(contact&&last[i].contact)slide=Math.max(slide,Math.abs(anchor-last[i].anchor+speed/120))
     }
     last[i]={p,contact,anchor}
    }
   }
   rows.push({speed,roll,low,gap,step,slide})
  }
  actor.reset(.6)
  let rampSlide=0,velocity=.6
  const anchors=[]
  for(let i=0;i<360;i++){

   const target=.6+2.85*Math.sin(Math.PI*i/360)**2
   velocity=target+(velocity-target)*Math.exp(-11/120)
   actor.update(1/120,target)
   actor.root.updateMatrixWorld(true)
   for(const [j,foot] of actor.feet.entries()){
    if(!foot.grounded){anchors[j]=undefined;continue}
    const p=supportPoint(j)
    if(anchors[j]!==undefined)rampSlide=Math.max(rampSlide,Math.abs(p-anchors[j]+velocity/120))
    anchors[j]=p
   }
  }
  if(rampSlide>.001)throw Error('Rampa '+rampSlide)
  const blade=actor.root.getObjectByName('Billhook')
  const tips=[],rolls=[],directions=[]
  const keys=actor.root.getObjectByName('Keys')
  const links=keys.children.slice(1)
  const skirt=[]
  const skin=mesh.geometry.attributes.skinIndex
  for(let i=0;i<position.count;i++){
   if(mesh.skeleton.bones[skin.getY(i)].name.startsWith('Apron')&&position.getZ(i)>0)skirt.push(i)
  }
  let spacing=Infinity,bladeGap=Infinity
  const local=v.clone()
  function clearance(){
   const probes=links.map(key=>key.localToWorld(v.clone().set(0,-51,0)))
   const bladePoints=[85,145,190,219].map(x=>blade.localToWorld(v.clone().set(x,x===219?-74:0,0)))
   for(const index of skirt){
    mesh.getVertexPosition(index,local).applyMatrix4(mesh.matrixWorld)
    for(const p of probes)spacing=Math.min(spacing,p.distanceToSquared(local))
    for(const p of bladePoints)bladeGap=Math.min(bladeGap,p.distanceToSquared(local))
   }
  }
  const locks=[]
  let maxSlide=0
  for(let i=0;i<=240;i++){
   actor.attack(i/120)
   actor.root.updateMatrixWorld(true)
   for(let j=0;j<2;j++){
    const z=supportPoint(j)-distanceToStrike(i/120)
    if(!actor.feet[j].grounded)locks[j]=undefined
    else if(locks[j]===undefined)locks[j]=z
    else maxSlide=Math.max(maxSlide,Math.abs(locks[j]-z))
   }
   if(i%3===0)clearance()
   rolls.push(blade.parent.rotation.z)
   directions.push(v.clone().set(0,-1,0).transformDirection(blade.matrixWorld))
   tips.push(blade.localToWorld(v.clone().set(219,-74,1)))
  }
  const alignment=tips.slice(96,108).map((p,i)=>directions[i+96].dot(p.clone().sub(tips[i+95]).normalize()))
  const rotation=Math.max(...rolls.slice(1).map((r,i)=>Math.abs(r-rolls[i])))
  if(Math.min(...alignment)<.85||rotation>.16)throw Error('Kesici kenar yönü veya bilek dönüşü')
  const last=mesh.skeleton.bones.map(b=>b.getWorldPosition(v.clone()))
  actor.update(0,0)
  const jump=Math.max(...mesh.skeleton.bones.map((b,i)=>b.getWorldPosition(v.clone()).distanceTo(last[i])))
  if(jump>.001||maxSlide>.001)throw Error('Hamle geçişi '+JSON.stringify({jump,maxSlide}))
  if(!(tips[78].x<-.4&&tips[124].x>.4&&tips[78].y>tips[124].y+.3))throw Error('Savuruş yayı')
  if(tips.some((p,i)=>i&&p.distanceTo(tips[i-1])>.21))throw Error('Savuruşta sıçrama')
  for(const speed of [1.35,3.45])for(let i=0;i<36;i++){
   actor.reset(speed,i/36)
   actor.root.updateMatrixWorld(true)
   clearance()
  }
  console.log(JSON.stringify({rampSlide,maxSlide,jump,rotation,minimumAlignment:Math.min(...alignment),keyClearance:Math.sqrt(spacing),bladeClearance:Math.sqrt(bladeGap)}))
  if(spacing<.008**2||bladeGap<.025**2)throw Error('Önlük açıklığı')
  actor.dispose()
  return rows
 })
 console.table(report.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,+v.toFixed(6)]))))
 for(const row of report){
  if(row.speed>=1)assert(row.roll>.25)
  assert(row.low>-.001&&row.gap<.001,'Taban teması '+row.speed)
  assert(row.slide<.0001,'Ayak kayması '+row.speed)
  assert(row.step<.105,'Adım sürekliliği '+row.speed)
 }
 await page.goto(pathToFileURL('output/Basibos.html').href)
 await page.waitForFunction(()=>document.querySelector('button').onclick!==null)
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 for(const name of ['Yavaş çekim','Yavaş çekim','Bekle','Yüz','Tam boy','Yürü','Koş','Duraklat','Devam et','Hamle']){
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
