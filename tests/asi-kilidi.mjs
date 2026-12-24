import {launch} from './tarayici.mjs'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

// Antre görsel testi gibi, yalnız test tarayıcısında kamerayı sabitliyoruz.
// E, basılı tutma, hedef seçimi ve kilit girdileri oyunun kendi kodundan geçer.
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
const browser=await launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 await server.listen()
 const page=await browser.newPage({viewport:{width:1000,height:660}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/main.js*',async route=>{
  const r=await route.fetch()
  const body=(await r.text()).replace('fx.render(scene,t,comfort,exposure,shutter)',`
   active=true;panel.hidden=true
   window.testGame={layout,walk,puzzle,secim,
    aim(x,z,a,b,c,fov=58){
     cam.position.set(x,1.46,z);cam.lookAt(a,b,c);cam.fov=fov;cam.updateProjectionMatrix()
     cam.updateMatrixWorld();scene.updateMatrixWorld();act.update(puzzle.lock.active)
     return act.current?.label()
    },
    step(n){for(let i=0;i<n;i++){
     for(const m of moving)m.tick(.05)
     scene.updateMatrixWorld()
     act.update(puzzle.lock.active,.05)
     puzzle.update(.05,4,cam.position)
    }},
    get ended(){return ended}
   }
   return`)
  await route.fulfill({response:r,body})
 })
 await page.goto(server.resolvedUrls.local[0]+'#isikli',{timeout:90000})
 await page.waitForFunction(()=>window.testGame!=null,null,{timeout:45000})
 const results=await page.evaluate(async()=>{
  const {trace,teeth,rings,samples}=await import('/graft.js')
  const {aim,step,puzzle,layout,walk}=testGame
  const s=puzzle.state
  function check(ok,name){if(!ok)throw new Error(name+' '+JSON.stringify(s))}
  let connected=0,solutions=0,different=0
  const all=new Set(samples.map(s=>s.year))
  for(let n=0;n<teeth**4;n++){
   const turns=[0,1,2,3].map(i=>Math.floor(n/teeth**i)%teeth)
   const {opens,connected:ok,path}=trace(turns,all)
   if(ok)connected++
   if(ok&&new Set(path.map((j,i)=>rings[i][j][0])).size===4)different++
   if(opens){
    solutions++
    for(const year of all){
     const missing=new Set(all);missing.delete(year)
     check(!trace(turns,missing).opens,'Eksik pimle açılmamalı')
    }
   }
  }
  check(connected===1296&&different===360&&solutions===1,'Tek çözüm ve yanıltıcı bağlantılar')
  function press(code='KeyE',frames=1){
   window.dispatchEvent(new KeyboardEvent('keydown',{code}))
   step(frames)
   window.dispatchEvent(new KeyboardEvent('keyup',{code}))
   step(1)
  }
  function use(pose,label,frames=1){
   const actual=aim(...pose)
   check(actual===label,label+' beklenirken '+actual+' bulundu. Konum '+pose)
   press('KeyE',frames)
  }
  const root=[1.11,-17.26,2.2,.84,-18.7],tin=[1.11,-17.26,2.2,.62,-18.7]
  const door=[.35,3.75,.35,1.45,4.95],lock=[1.32,3.75,1.32,1.45,4.9]
  check(walk.inside(...root.slice(0,2)),'Serada durulabilir')
  use(door,'Dalları çek');check(!testGame.ended,'Kapı sarmaşıkla bağlı')
  use(root,'İncele',42);check(!s.root,'Basınç varken kesilmez')
  for(const c of layout.paintings)use([...c.stand,c.at[0],1.45,c.at[1]],'İncele')
  check(puzzle.lock.count===0,'Tablolardan kart çıkmamalı')
  const drawer=[2.57,-1.49,2.912,.702,-1.49],cabinet=[8.23,-.46,9.93,1.32,-.46]
  const bench=[9.49,-9.67,10.32,.908,-9.67],twig=[-8.28,-25.48,-8.28,1.67,-26.75]
  // Kapalı kapıların iç eşiğinden başlayarak her salonu 10 cm adımlarla tara.
  const {ROOMS,DOORS}=await import('/layout.js')
  const words={1950:'yedide',1970:'ikide',1990:'dokuzda',2010:'üçte'}
  check(layout.clocks.length===6&&layout.paintings.length===6,'Altı salon')
  for(const clock of layout.clocks){
   const {key,era}=clock,r=ROOMS[key],cx=r.x[0]+3.6,cz=r.z[0]+3.6
   const painting=layout.paintings.find(c=>c.key===key)
   const targets=[clock.stand,painting.stand]
   if(key==='B4')targets.push(twig,layout.salon.entry)
   for(const d of DOORS.filter(d=>d.id.split('-').includes(key))){
    const edge=d.axis==='x'?cx:cz
    const v=d.gate?edge+Math.sign(d.at-edge)*3.1:d.at
    targets.push(d.axis==='x'?[v,d.c]:[d.c,v])
   }
   const queue=[[0,0]],visited=new Set()
   for(const [i,j] of queue){
    const x=cx+i/10,z=cz+j/10
    if(Math.abs(i)>38||Math.abs(j)>38||visited.has(i+','+j))continue
    if(!walk.inside(x,z)&&!walk.passage(x,z))continue
    visited.add(i+','+j)
    queue.push([i-1,j],[i+1,j],[i,j-1],[i,j+1])
   }
   for(const [x,z] of targets){
    check((walk.inside(x,z)||walk.passage(x,z))&&visited.has(Math.round((x-cx)*10)+','+Math.round((z-cz)*10)),key+' erişimi '+[x,z])
   }
   use([...clock.stand,clock.at[0],2,clock.at[1]],'İncele')
   check(document.querySelector('#hint').textContent.includes(words[era]),key+' saati')
  }
  for(const pos of [bench,cabinet,twig])check(walk.inside(...pos.slice(0,2)),'Kart erişimi '+pos)
  const take=pos=>{
   use(pos,'Aşı kartını al')
   check(aim(...pos)!=='Aşı kartını al','Tekil kart')
  }
  check(aim(...drawer)!=='Aşı kartını al'&&aim(...cabinet)!=='Aşı kartını al','Kapalı dolap ve çekmece')
  use([2.57,-1.49,3.02,.74,-1.49],'Aç',12)
  take(drawer)
  take(bench)
  use(cabinet,'Aç',20)
  take(cabinet)
  check(puzzle.lock.count===3,'Üç kart alındı')
  // Kadranlar yakın planda çevrilir; doğru dizide kilit oyunun kendi karesinde düşer.
  use([9.42,-8.9,10.128,1,-8.9],'Kilidi incele');check(puzzle.lock.active,'Kutunun yakın planı')
  for(const digit of [7,2,9,3]){for(let j=0;j<digit;j++)puzzle.lock.input('KeyW');puzzle.lock.input('KeyD')}
  for(let i=0;i<80&&puzzle.lock.active;i++)await new Promise(r=>setTimeout(r,100))
  check(!puzzle.lock.active,'Kutu açılınca ekran kapanır');step(20)
  use([9.58,-8.9,10.45,.97,-8.9],'Al')
  check(s.shears&&s.pins===1,'Makas ve ilk pim')
  const valve=[9.2,-18.55,9.2,1.5,-19.8],feed=[9.6,-11.5,10.9,1.4,-11.5]
  use([5.94,-18.42,5.9,1.55,-19.83],'İncele')
  use([8.31,-18.42,8.2,1.55,-19.82],'İncele')
  // A–D–C halkası, pompa ve sera. Tezgâhın dört kenarından da geçilebilmeli.
  const pending=[[74,-88]],seen=new Set()
  for(const [i,j] of pending){
   if(seen.has(i+','+j))continue
   const x=i/10,z=j/10
   if(!walk.inside(x,z)&&!walk.passage(x,z))continue
   seen.add(i+','+j)
   pending.push([i-1,j],[i+1,j],[i,j-1],[i,j+1])
  }
  for(const [x,z] of [bench,cabinet,feed,valve,root,[5.6,-3.13],[8.7,-5.16],[7.4,-12.56],[3.7,-16.26],
   [3.98,1.5],[3.7,-8.86],[7.4,-19.96],[-1,-16.3],[2.97,-16.3],[1,-17.4],[1,-15.2]]){
   check(seen.has(Math.round(x*10)+','+Math.round(z*10)),'Yürüyüş yolu '+[x,z])
  }
  use(valve,'Tahliyeyi aç');check(s.sprayed,'Su geri püskürür')
  use(valve,'Tahliyeyi kapat')
  use(feed,'Kes',18);use(feed,'Beslemeyi kapat')
  use(valve,'Tahliyeyi aç');step(200);check(s.pressure>0,'Boşalma on saniyeden uzun');step(90)
  check(s.pins===2&&s.pressure===0,'İkinci pim')
  use(root,'Kes',10);check(!s.root,'Yarım kesim')
  use([-.6,-17.5,-2,1,-18.6],'Kes',42)
  check(!s.root&&s.wrong===1,'Yanlış kök')
  use(root,'Kes',42);check(s.root&&!s.key&&!s.unlocked,'Kutuda anahtar hâlâ kilitli')
  // Kutu, gövde yukarı çekilip ışık dönünce görünür ve o zaman açılabilir (kok.js).
  check(!aim(...tin),'Kopuş sürerken kutu istemi çıkmaz');step(40)
  use(tin,'Aşı kilidini incele')
  check(puzzle.lock.active,'Yakın plan açıldı')
  press('KeyJ');press('KeyJ');check(document.querySelector('#notes').hidden,'Günlük kapanır')
  const enter=keys=>{for(const k of keys)press('Key'+k,3)}
  enter('DDDSDDDDSAAASAAA')
  press('Space');check(!s.unlocked&&document.querySelector('#hint').textContent.includes('yuva'),'Doğru yol, eksik pim')
  press();check(!puzzle.lock.active,'Kutuyu bırak')
  take(twig)
  check(puzzle.lock.count===4,'Dört farklı kart')
  use(tin,'Aşı kilidini incele')
  enter('D')
  press('Space');check(!s.unlocked&&document.querySelector('#hint').textContent.includes('kesildi'),'Kopuk yol')
  enter('D')
  press('Space');check(!s.unlocked&&document.querySelector('#hint').textContent.includes('aşılar'),'Yanlış aşı')
  enter('AA')
  press('Space')
  check(!puzzle.lock.active&&s.unlocked&&!s.key,'Ayarlar korundu, mandal açıldı')
  step(20)
  use(tin,'Anahtarı al');check(s.key&&!aim(...tin),'Anahtar yalnız bir kere alınır')
  use(door,'Aç');check(!testGame.ended,'Dallar çekilmeden açılmaz');step(200)
  check(puzzle.vines.at===1,'Dallar kapıyı bırakır');use(door,'Aç');check(!testGame.ended,'Anahtarı çevirmeden çıkış yok')
  use(lock,'Anahtarı tak');check(s.turned,'Anahtar döndü')
  use(door,'Aç');check(!testGame.ended,'Seçim yapılmadan çıkış yok');testGame.secim.sec('amca')
  use(door,'Aç');check(testGame.ended,'Çıkış')
  return {connected,different,solutions,cards:puzzle.lock.count,exit:testGame.ended}
 })
 assert.deepEqual(errors,[])
 console.log(results)
}finally{await browser.close();await server.close()}
