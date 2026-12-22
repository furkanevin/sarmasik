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
  const {distanceToStrike}=await import('/basibos-gait.js')
  const actor=await createBasibos()
  const mesh=actor.root.getObjectByName('Bahçıvan')
  const {position,skinWeight}=mesh.geometry.attributes
  const ankles=['R','L'].map(s=>actor.root.getObjectByName('Foot.'+s))
  const hips=actor.root.getObjectByName('Pelvis')
  const keysObj=actor.root.getObjectByName('Anahtarlik')
  const v=actor.root.position.clone()
  const sole=[[],[]]
  for(let i=0;i<position.count;i++){
   const w0=skinWeight.getX(i),w1=skinWeight.getY(i),w2=skinWeight.getZ(i),w3=skinWeight.getW(i)
   if(w0<-1e-6||w1<-1e-6||w2<-1e-6||w3<-1e-6||Math.abs(w0+w1+w2+w3-1)>1e-5)throw Error('Ağırlık '+i)
   if(position.getY(i)<=20)sole[+(position.getX(i)>0)].push(i)
  }
  function footFloor(i){
   let floor=Infinity
   for(const k of sole[i]){
    mesh.getVertexPosition(k,v).applyMatrix4(mesh.matrixWorld)
    floor=Math.min(floor,v.y)
   }
   return floor
  }
  function keyRadial(){
   const kl=hips.worldToLocal(keysObj.getWorldPosition(v.clone()))
   return {x:kl.x,r:Math.hypot(kl.x,kl.z)}
  }

  const rows=[]
  let runMaxPitch=-Infinity,runMinPitch=Infinity,walkToeClear=0,minKeyR=Infinity
  for(const speed of [0,.15,.6,1.35,2.1,2.6,3.45,4]){
   actor.reset(speed)
   let low=Infinity,gap=0,step=0,slide=0
   const last=[null,null]
   for(let n=0;n<300;n++){
    actor.update(1/120,speed)
    actor.root.updateMatrixWorld(true)
    if(speed===1.35)minKeyR=Math.min(minKeyR,keyRadial().r)
    for(const [i,ankle] of ankles.entries()){
     const p=ankle.getWorldPosition(v.clone())
     const floor=footFloor(i)
     const {grounded:contact,pitch,pivot,clearance=0}=actor.feet[i]
     if(speed===3.45&&contact){
      runMaxPitch=Math.max(runMaxPitch,pitch)
      runMinPitch=Math.min(runMinPitch,pitch)
     }
     if(speed===1.35&&contact&&pitch>.25)walkToeClear=Math.max(walkToeClear,clearance)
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

  // Sürekli hız rampası (0 -> 1.35 -> 3.45 -> 0) süreklilik kontrolü.
  actor.reset(0)
  let rampLow=Infinity,rampGap=0,rampStep=0
  const rampLast=[null,null]
  for(let n=0;n<480;n++){
   const target=n<120?1.35:n<300?3.45:0
   actor.update(1/120,target)
   actor.root.updateMatrixWorld(true)
   for(const [i,ankle] of ankles.entries()){
    const p=ankle.getWorldPosition(v.clone())
    const floor=footFloor(i)
    rampLow=Math.min(rampLow,floor)
    if(actor.feet[i].grounded)rampGap=Math.max(rampGap,Math.abs(floor))
    if(rampLast[i])rampStep=Math.max(rampStep,p.distanceTo(rampLast[i]))
    rampLast[i]=p
   }
  }

  // Hamle yaklaşması, frenleme, vuruş ve toparlanma boyunca dünya uzayında temas/kayma kontrolü.
  let atkLow=Infinity,atkGap=0,atkStep=0,atkSlide=0
  const atkLast=[null,null]
  for(let k=0;k<=372;k++){
   const t=-1.1+k/120
   actor.root.position.z=-distanceToStrike(t)
   actor.attack(t)
   actor.root.updateMatrixWorld(true)
   if(t>=.6&&t<=1.2)minKeyR=Math.min(minKeyR,keyRadial().r)
   for(const [i,ankle] of ankles.entries()){
    const p=ankle.getWorldPosition(v.clone())
    const floor=footFloor(i)
    const {grounded:contact,pitch,pivot}=actor.feet[i]
    const anchor=p.z-.00185*(74*Math.sin(pitch)+pivot*(1-Math.cos(pitch)))
    atkLow=Math.min(atkLow,floor)
    if(contact)atkGap=Math.max(atkGap,Math.abs(floor))
    if(atkLast[i]){
     atkStep=Math.max(atkStep,p.distanceTo(atkLast[i].p))
     if(contact&&atkLast[i].contact)atkSlide=Math.max(atkSlide,Math.abs(anchor-atkLast[i].anchor))
    }
    atkLast[i]={p,contact,anchor}
   }
  }

  // Hamle bitiminde Bekle/Yürü geçişinde sıçrama olmadığını doğrula.
  let exitJump=0
  for(const nextSpeed of [0,1.35]){
   actor.root.position.z=0
   actor.attack(2)
   actor.root.updateMatrixWorld(true)
   const before=[hips,...ankles].map(o=>o.getWorldPosition(v.clone()))
   actor.update(1/120,nextSpeed)
   actor.root.updateMatrixWorld(true)
   const after=[hips,...ankles].map(o=>o.getWorldPosition(v.clone()))
   for(let j=0;j<before.length;j++)exitJump=Math.max(exitJump,before[j].distanceTo(after[j]))
  }

  // Bıçak savuruş yayı, keskin ağız yönelimi, ileri menzil ve toparlanma açıklığı.
  actor.root.position.z=0
  const blade=actor.root.getObjectByName('Billhook')
  const tips=[],edges=[]
  for(let i=0;i<=240;i++){
   actor.attack(i/120)
   actor.root.updateMatrixWorld(true)
   tips.push(blade.localToWorld(v.clone().set(219,-74,1)))
   const o=blade.localToWorld(v.clone().set(0,0,0))
   const e=blade.localToWorld(v.clone().set(0,-1,0)).sub(o).normalize()
   edges.push(e)
  }
  if(!(tips[78].x<-.4&&tips[124].x>.4&&tips[78].y>tips[124].y+.3))throw Error('Savuruş yayı')
  if(tips.some((p,i)=>i&&p.distanceTo(tips[i-1])>.21))throw Error('Savuruşta sıçrama')
  let alignSum=0,alignCount=0,maxReachZ=-Infinity
  for(let i=86;i<=108;i++){
   const vel=tips[i+1].clone().sub(tips[i-1]).normalize()
   alignSum+=edges[i].dot(vel)
   alignCount++
  }
  for(let i=84;i<=126;i++)maxReachZ=Math.max(maxReachZ,tips[i].z)
  const edgeAlign=alignSum/alignCount
  const recoverTipX=tips[240].x

  actor.dispose()
  return {
   rows,runMaxPitch,runMinPitch,walkToeClear,minKeyR,
   ramp:{low:rampLow,gap:rampGap,step:rampStep},
   attack:{low:atkLow,gap:atkGap,step:atkStep,slide:atkSlide,exitJump},
   blade:{edgeAlign,maxReachZ,recoverTipX}
  }
 })
 console.table(report.rows.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,+v.toFixed(6)]))))
 for(const row of report.rows){
  assert(row.low>-.001&&row.gap<.001,'Taban teması '+row.speed)
  assert(row.slide<.0001,'Ayak kayması '+row.speed)
  assert(row.step<.105,'Adım sürekliliği '+row.speed)
 }
 assert(report.runMaxPitch>.25&&report.runMinPitch<-.03,'Koşuda ayak eğimi')
 assert(report.walkToeClear<1e-4,'Parmak ucu temas gölgesi açıklığı')
 assert(report.minKeyR>125,'Anahtarlık-önlük açıklığı')
 assert(report.ramp.low>-.002&&report.ramp.gap<.002&&report.ramp.step<.105,'Hız rampası sürekliliği')
 assert(report.attack.low>-.002&&report.attack.gap<.002,'Hamle taban teması')
 assert(report.attack.slide<.001,'Hamle frenlemede ayak kayması')
 assert(report.attack.step<.105,'Hamle adım sürekliliği')
 assert(report.attack.exitJump<.03,'Hamle çıkışı sürekliliği')
 assert(report.blade.edgeAlign>.45,'Bıçak ağzı yönelimi '+report.blade.edgeAlign.toFixed(3))
 assert(report.blade.maxReachZ>.50,'Bıçak ileri menzili')
 assert(report.blade.recoverTipX<-.24,'Toparlanmada bıçak açıklığı')

 await page.goto(pathToFileURL('output/Basibos.html').href)
 await page.waitForFunction(()=>document.querySelector('button').onclick!==null)
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 const slowBtn=page.getByRole('button',{name:'Yavaş çekim',exact:true})
 await slowBtn.click()
 assert.equal(await slowBtn.getAttribute('aria-pressed'),'true','Yavaş çekim açılmalı')
 await slowBtn.click()
 assert.equal(await slowBtn.getAttribute('aria-pressed'),'false','Yavaş çekim kapanmalı')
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
