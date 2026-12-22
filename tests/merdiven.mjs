// Merdiven, üst kapı ve konsoldaki portre: oyunun kendi döngüsü ve klavyesiyle sınanır.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='tmp/merdiven';mkdirSync(dir,{recursive:true})
const s=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await s.listen()
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1200,height:750}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.route('**/main.js*',async route=>{
  const r=await route.fetch()
  await route.fulfill({response:r,body:(await r.text()).replace('fx.render(scene,t,comfort,exposure,shutter)',`
   window.game??={parts,scene,cam,clear,act,glassDoor,T,
    get p(){return {x,z,yaw,pitch,y:cam.position.y,active}},
    at(a,b,c,d,zoom=false){x=a;z=b;yaw=c;pitch=d;vx=vz=0;inspecting=zoom},
    turn(c,d=pitch){yaw=c;pitch=d}}
   fx.render(scene,t,comfort,exposure,shutter)`)})
 })
 await p.goto(s.resolvedUrls.local[0])
 await p.waitForFunction(()=>window.game,null,{timeout:160000})
 await p.click('#panel button')
 await p.waitForFunction(()=>game.p.active,null,{timeout:9000})
 const pos=()=>p.evaluate(()=>game.p),wait=ms=>p.waitForTimeout(ms)
 // Tuşa basılı tutup oyuncunun geçtiği her karede gövde ve tavan boşluğunu ölç.
 async function walk(key,done,ms=16000){
  await p.evaluate(()=>{
   const {scene,cam,T}=game,ray=new T.Raycaster();ray.layers.enableAll()
   const meshes=[];scene.traverse(o=>{if(o.isMesh&&o.visible&&!o.material.transparent)meshes.push(o)})
   window.track=[];window.watch=setInterval(()=>{
    const q=game.p,gap=[]
    for(const d of [[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]){
     ray.set(cam.position,new T.Vector3(...d));ray.far=3
     gap.push(ray.intersectObjects(meshes,false)[0]?.distance??9)
    }
    track.push([q.x,q.y,q.z,...gap])
   },60)
  })
  await p.keyboard.down(key)
  const from=Date.now();let q
  do{await wait(50);q=await pos()}while(!done(q)&&Date.now()-from<ms)
  await p.keyboard.up(key);await wait(350)
  const t=await p.evaluate(()=>{clearInterval(watch);return track})
  return {end:await pos(),ok:done(q),t}
 }
 const range=(t,i)=>[Math.min(...t.map(v=>v[i])),Math.max(...t.map(v=>v[i]))].map(v=>+v.toFixed(2))
 await p.evaluate(()=>game.at(-2.8,2.2,0,-.05))
 const up=await walk('KeyW',q=>q.z<-4.35)
 console.log('Çıkış',up.end,'tavan',range(up.t,3),'zemin',range(up.t,4),'yan',range(up.t,5),range(up.t,6))
 assert.ok(up.ok,'Sahanlığa çıkılamadı');assert.ok(up.end.y>4.2)
 assert.ok(range(up.t,3)[0]>.35,'Kamera tavana giriyor')
 assert.ok(range(up.t,4)[0]>1.1&&range(up.t,4)[1]<1.75,'Basamak yüksekliği tutmuyor')
 for(const i of [5,6,7,8])assert.ok(range(up.t,i)[0]>.12,'Kamera bir yüzeye değiyor '+i)
 // Sahanlıkta korkuluğa ve duvarlara yaslanınca düşülmemeli.
 for(const [yaw,limit] of [[-Math.PI/2,-2.1],[Math.PI/2,-1],[0,-1]]){
  await p.evaluate(a=>game.turn(a),yaw)
  const r=await walk('KeyW',()=>false,1500)
  assert.ok(r.end.y>4.2&&r.end.x<limit,'Sahanlıktan çıkıldı');for(const i of [5,6,7,8])assert.ok(range(r.t,i)[0]>.12,'Sahanlıkta yüzeye değiyor '+i)
 }
 // Kilitli kapı
 await p.evaluate(()=>game.at(-2.72,-4.2,.06,-.42))
 await wait(700)
 assert.equal(await p.evaluate(()=>game.act.current?.label()),'Aç')
 const texts=[]
 for(let j=0;j<3;j++){
  // Süreyi değil oyunun durumunu bekle: yavaş karede oyun saati duvar saatinden geri kalır.
  await p.waitForFunction(()=>game.act.current,null,{timeout:20000})
  await p.keyboard.press('KeyE')
  await p.waitForFunction(()=>game.parts.upper.handle.rotation.z>.3,null,{timeout:4000,polling:'raf'})
  await p.screenshot({path:`${dir}/kapi${j}.jpg`,quality:94})
  texts.push(await p.textContent('#hint'))
  for(const k of [0,1,2,3]){await wait(j<2?1550:400);if(j<2)await p.screenshot({path:`${dir}/kapi${j}-${k}.jpg`,quality:94})}
 }
 await p.waitForFunction(()=>game.act.current,null,{timeout:20000})
 console.log(texts)
 const shut=await p.evaluate(()=>({r:game.parts.upper.door.rotation.y,h:game.parts.upper.handle.rotation.z,lit:game.parts.upper.glow.lit.value,through:game.clear(-2.8,-4.9)}))
 console.log(shut);assert.deepEqual(shut,{r:0,h:0,lit:0,through:false})
 // Alt kattaki cam kapı yukarıdan, üst kapı aşağıdan hedef olmamalı.
 const cross=await p.evaluate(()=>{
  const {cam,act,T}=game,hits=new Set()
  for(const from of [[-2.2,4.29,-4.3],[-2.2,4.29,-3.4]])for(let a=0;a<6.3;a+=.12)for(let b=-1.4;b<.2;b+=.1){
   cam.position.set(...from);cam.rotation.set(b,a,0,'YXZ');cam.updateMatrixWorld();act.update(false);if(act.current)hits.add(act.current.targets.some(t=>game.parts.door.includes(t.parent))?'cam kapı':act.current.label())
  }
  return [...hits]
 })
 assert.deepEqual(cross,['Aç'],'Sahanlıktan başka hedefler: '+cross)
 await p.evaluate(()=>game.at(-1.42,-4.3,.9,.9));await wait(600)
 assert.notEqual(await p.evaluate(()=>game.act.current?.label()),'Aç','Üst kapı alttan hedefleniyor')
 // Dönüp in
 await p.evaluate(()=>game.at(-2.7,-4.2,Math.PI,-.25))
 const down=await walk('KeyW',q=>q.z>2.1)
 console.log('İniş',down.end,'tavan',range(down.t,3),'zemin',range(down.t,4))
 assert.ok(down.ok&&down.end.y<1.6,'Aşağı inilemedi')
 // Portre: beş bakış, her birinde başta ve sonda kare. Göz kaçırınca duruş değişir.
 const states=[]
 for(let n=0;n<5;n++){
  await p.evaluate(()=>game.at(1.75,-1.2,-Math.PI/2-.02,.335,true));await wait(420)
  const a=await p.evaluate(()=>({...game.parts.portrait.now,...game.parts.portrait.state}))
  await p.screenshot({path:`${dir}/portre${n}-a.jpg`,quality:95})
  if(n===3)for(const k of [0,1]){await wait(k?500:1330);await p.screenshot({path:`${dir}/portre${n}-t${k}.jpg`,quality:95})}
  await p.waitForFunction(s=>game.parts.portrait.state.dwell>=s,n===4?11.5:9,{timeout:60000})
  const c=await p.evaluate(()=>({...game.parts.portrait.now,...game.parts.portrait.state}))
  await p.screenshot({path:`${dir}/portre${n}-b.jpg`,quality:95})
  states.push([a,c])
  await p.evaluate(()=>game.at(1.75,-1.2,Math.PI/2,0))
  await p.waitForFunction(k=>game.parts.portrait.state.step>k,n,{timeout:20000})
 }
 for(const [a,c] of states)console.log(a.step,a.scene,a.dwell.toFixed(1)+' → '+c.dwell.toFixed(1),['ex','ey','lid','yaw','tilt','lean','smile','curl'].map(k=>k+' '+a[k].toFixed(2)+'→'+c[k].toFixed(2)).join('  '))
 assert.deepEqual(states.map(v=>v[0].step),[0,1,2,3,4])
 assert.ok(states[0][0].yaw===0&&states[0][0].ex===0,'İlk bakışta özgün resim görünmeli')
 assert.ok(states[2][0].lid>.9&&states[2][1].lid<.05)
 // Kadraj dışındayken duruş ilerlemez, süre de.
 const idle=await p.evaluate(()=>game.parts.portrait.state.dwell);await wait(700)
 assert.equal(await p.evaluate(()=>game.parts.portrait.state.dwell),idle)
 assert.deepEqual(errors,[])
 console.log('Merdiven, kapı ve portre sınandı')
}finally{await b.close();await s.close()}
