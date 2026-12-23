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
 // Başsız Chrome da Windows'un gerçek faresini pencere boyutunda bir kutuya kapatır: kilidi taklit et.
 await p.addInitScript(()=>{
  let on=null
  const set=e=>{on=e;document.dispatchEvent(new Event('pointerlockchange'))}
  Object.defineProperty(Document.prototype,'pointerLockElement',{get:()=>on})
  Element.prototype.requestPointerLock=async function(){set(this)}
  Document.prototype.exitPointerLock=()=>set(null)
 })
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.route('**/main.js*',async route=>{
  const r=await route.fetch()
  await route.fulfill({response:r,body:(await r.text()).replace('fx.render(scene,t,comfort,exposure,shutter)',`
   events.enabled=false
   window.game??={parts,scene,cam,clear,act,glassDoor,T,
    get p(){return {x,z,yaw,pitch,y:cam.position.y,active}},
    at(a,b,c,d,zoom=false){x=a;z=b;yaw=c;pitch=d;vx=vz=0;inspecting=zoom},
    turn(c,d=pitch){yaw=c;pitch=d}}
   fx.render(scene,t,comfort,exposure,shutter)`)})
 })
 await p.goto(s.resolvedUrls.local[0]+'#isikli',{timeout:90000})
 await p.waitForFunction(()=>window.game,null,{timeout:160000})
 await p.click('#panel button')
 await p.waitForFunction(()=>game.p.active,null,{timeout:9000})
 const pos=()=>p.evaluate(()=>game.p),wait=ms=>p.waitForTimeout(ms)
 // Tuşa basılı tutup oyuncunun geçtiği her karede gövde ve tavan boşluğunu ölç.
 async function walk(key,done,ms=45000){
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
 // Portre: beş bakış, 3 ve 2 metreden, yakınlaştırmadan. Göz kaçırınca duruş değişir.
 const PARTS=['ex','lid','yaw','tilt','weep','hair','hollow','jaw','sway','smile','gone']
 async function looks(tag,count,pg){
  const states=[],see=(d,z=-1.05,zoom=false)=>pg.evaluate(([d,z,zoom])=>game.at(3.745-d,z,-Math.PI/2+Math.atan2(z+1.05,d),d>2.5?.17:.24,zoom),[d,z,zoom])
  const read=()=>pg.evaluate(()=>({...game.parts.portrait.now,...game.parts.portrait.state}))
  const snap=async n=>pg.screenshot({path:`${dir}/${n}.jpg`,quality:95})
  const until=s=>pg.waitForFunction(s=>game.parts.portrait.state.dwell>=s,s,{timeout:90000})
  for(let n=0;n<count;n++){
   await see(3);await pg.waitForFunction(()=>game.parts.portrait.state.dwell>.05,null,{timeout:20000})
   const a=await read();await snap(`${tag}${n}-3m-a`)
   await see(2);await pg.waitForTimeout(90);await snap(`${tag}${n}-2m-a`)
   if(n===0||n===2)for(const s of n?[4,6,8]:[2,3,4]){await until(s);await snap(`${tag}${n}-${s}s`)}
   await until(n===2?10.5:n===3?4:6.5)
   const c=await read();await snap(`${tag}${n}-2m-b`)
   await see(3);await pg.waitForTimeout(120);await snap(`${tag}${n}-3m-b`)
   await see(2,-1.05,true);await pg.waitForTimeout(700);await snap(`${tag}${n}-yakin`)
   if(n===0)for(const [k,z] of [['sol',-3.1],['sag',.9]]){
    await see(2.4,z);await pg.waitForTimeout(3200);const q=await read();await snap(`${tag}0-${k}`)
    assert.ok(k==='sol'?q.ex< -.3:q.ex>.3,'Yürüyen oyuncu izlenmiyor '+k+' '+q.ex)
    assert.ok(Math.abs(q.yaw)<.02&&Math.abs(q.sway)<.02,'İlk sahnede yalnız gözler oynar')
   }
   states.push([a,c])
   await pg.evaluate(()=>game.at(1.75,-1.05,Math.PI/2,0))
   if(n<count-1)await pg.waitForFunction(k=>game.parts.portrait.state.step>k,n,{timeout:20000})
  }
  for(const [a,c] of states)console.log(tag,a.step,a.scene,c.dwell.toFixed(1)+' sn',PARTS.map(k=>k+' '+a[k].toFixed(2)+'→'+c[k].toFixed(2)).join('  '))
  assert.deepEqual(states.map(v=>v[0].scene),[0,1,2,3,4].slice(0,count))
  assert.ok(['ex','lid','yaw','tilt','weep','hair','hollow','jaw','sway','gone'].every(k=>Math.abs(states[0][0][k])<.02),'İlk bakışta özgün resim görünmeli')
  assert.ok(states[1][0].yaw< -1.3&&states[1][1].yaw> -.3,'Baş kapıdan oyuncuya dönmedi')
  assert.ok(states[2][0].hair>.9&&states[2][0].jaw<.02&&Math.abs(states[2][0].tilt)<.05,'Dorukta önce başın arkası görünmeli')
  assert.ok(states[2][1].hair<.05&&states[2][1].hollow>.95&&states[2][1].jaw>.9&&states[2][1].tilt< -.55&&states[2][1].weep>.85,'Doruk tamamlanmadı')
  if(count>3)assert.ok(states[3][0].gone===1&&states[3][1].gone===1)
  return states
 }
 await looks('portre',5,p)
 // Kadraj dışındayken duruş ilerlemez, süre de.
 await wait(1700)
 const idle=await p.evaluate(()=>game.parts.portrait.state.dwell);await wait(700)
 assert.equal(await p.evaluate(()=>game.parts.portrait.state.dwell),idle)
 // Konfor modu: aynı sıra, küçülmüş duruşlar.
 await p.reload();await p.waitForFunction(()=>window.game,null,{timeout:160000})
 await p.click('#panel button');await p.waitForFunction(()=>game.p.active,null,{timeout:9000})
 await p.keyboard.press('KeyC')
 await looks('konfor',3,p)
 assert.deepEqual(errors,[])
 console.log('Merdiven, kapı ve portre sınandı')
}finally{await b.close();await s.close()}
