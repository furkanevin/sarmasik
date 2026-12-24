import {launch} from './tarayici.mjs'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
// 1990'lar salonundaki kaseti baştan sona oynatır: `npm run test:kaset`. Kareler oyunun
// içinden, televizyona bakan kamerayla ve otomatik pozlamayla tmp/kaset/serit altına yazılır.
const dir='tmp/kaset/serit'
mkdirSync(dir,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'})
const browser=await launch({channel:'chrome'})
try{
 await server.listen()
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text())})
 await page.route('**/main.js*',async route=>{
  const r=await route.fetch()
  await route.fulfill({response:r,body:(await r.text()).replace('fx.render(scene,t,comfort,exposure,shutter)',`
   let now=0
   window.captions??=new Set();window.game={act,soz,extras,layout,scene,T,ROOMS,walk,
    // Bir oyun karesi: hikâye ilerler, kamera (u,w) yerel konumundan ekrana bakar.
    step(id,u,w,dt=1/30,fov=44,look=[-3.2,1.04,.24],comfort=false,draw=true){
     const r=ROOMS[id],c=Math.cos(r.rot),cx=(r.x[0]+r.x[1])/2,cz=(r.z[0]+r.z[1])/2
     const X=cx+u*c,Z=cz+w*c
     extras.update(dt,X,Z,comfort);soz.update(dt)
     const said=document.querySelector('#call').textContent;if(said)captions.add(said)
     if(!draw)return
     now+=1/30
     cam.position.set(X,1.46,Z);cam.lookAt(cx+look[0]*c,look[1],cz+look[2]*c);cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
     layout.labels.visible=false;layout.salon.update(now,false);act.update(false)
     fx.stamp(0,false);fx.render(scene,now,comfort,null,new T.Vector2())
     return [walk.inside(X,Z),act.current?.label()]
    }}
   return`)})
 })
 await page.goto(server.resolvedUrls.local[0]+'#isikli',{timeout:90000})
 await page.waitForFunction(()=>window.game,null,{timeout:160000})
 await page.addStyleTag({content:'#panel,#osd,#hint,#act,#logged{display:none!important}'})
 const run=(f,a)=>page.evaluate(f,a)
 // Bekleyen okumalar (otomatik pozlama) tamamlansın diye arada tarayıcıya dön.
 const roll=(seconds,id='B2',u=-1.45,w=.2,comfort=false)=>run(async([n,id,u,w,comfort])=>{
  for(let i=0;i<n;i++){game.step(id,u,w,1/30,44,undefined,comfort);if(i%6===0)await new Promise(requestAnimationFrame)}
  return game.extras.kaset.state
 },[Math.round(seconds*30),id,u,w,comfort])
 const shot=name=>page.screenshot({path:dir+'/'+name+'.jpg',quality:92})
 await roll(1);await shot('00-parazit')
 const [walkable,label]=await run(()=>game.step('B2',-1.45,.2))
 assert.ok(walkable);assert.equal(label,'Kaseti oynat')
 // Bakış ve basış aynı karede: arada oyunun kendi karesi girerse hedef boşalıyordu.
 await run(()=>{game.step('B2',-1.45,.2);game.act.use()})
 assert.equal(await run(()=>game.step('B2',-1.45,.2)[1]),'Kaseti durdur')
 // Tuşun yazısı bir iki saniye sonra ekrandan çekilir; tuş çalışmayı sürdürür, kıpırdayınca yazı döner.
 const faded=await run(()=>{
  const look=(n,u)=>{for(let i=0;i<n;i++){game.step('B2',u,.2);game.act.update(false,1/30)}return [game.act.faded,game.act.current?.label()]}
  return [look(20,-1.45),look(45,-1.45),look(2,-1.75)]
 })
 assert.deepEqual(faded,[[false,'Kaseti durdur'],[true,'Kaseti durdur'],[false,'Kaseti durdur']],'Tuşun yazısı')
 const lengths=await run(async()=>(await import('/tape-scenes.js')).SCENES.map(s=>s.len))
 const total=lengths.reduce((a,b)=>a+b);console.log('Süre',total.toFixed(1),'sn')
 assert.ok(total>=60&&total<=100)
 // Duraklatma: dt 0 iken hikâye ilerlemez. Odadan çıkınca da bekler.
 const before=await run(()=>JSON.stringify(game.extras.kaset.state))
 await run(()=>{for(let i=0;i<60;i++)game.step('B2',-1.45,.2,0)})
 await run(()=>{for(let i=0;i<60;i++)game.extras.update(1/30,0,-23,false)})
 assert.equal(await run(()=>JSON.stringify(game.extras.kaset.state)),before)
 // Baştan sona, sahne başına iki üç kare. Son gecede oyuncu iki adım yürür.
 const marks=[[2.9],[3.5],[3],[4.6,8],[3,8.2],[2.2,6,9],[3,8,12.6],[2.6,10],[2.8,8.2],[3,6,8.4,10.8,14.6,18]]
 let count=0
 for(const [i,list] of marks.entries())for(const t of [...list,null]){
  const s=await run(()=>game.extras.kaset.state)
  if(s.mode!=='oynuyor')break
  assert.equal(s.index,i)
  const move=i===9&&s.s>4?[-1.1,-.25]:[-1.45,.2]
  if(t===null){await roll(lengths[i]-s.s+.04,'B2',...move);continue}
  await roll(t-s.s,'B2',...move);await shot(String(++count).padStart(2,'0')+'-'+i+'-'+t)
 }
 await roll(2.5);await shot(String(++count).padStart(2,'0')+'-iz')
 const end=await run(()=>[game.extras.kaset.state.mode,game.step('B2',-1.45,.2)[1],game.extras.kaset.glow,[...captions].join('|'),game.extras.kaset.finished,document.querySelector('#call').hidden])
 assert.equal(end[0],'bitti');assert.equal(end[1],'Kaseti başa sar');assert.ok(end[2]<.3);assert.equal(end[4],1);assert.ok(end[5])
 for(const text of ['Birinci gece','altı kişi var','Ben yapmadım','Buradaydı','Arkaları dönük','Altısı da çıktı','Bunu ben çekmedim','Yedinci gece','Hepimiz buradayız'])assert.ok(end[3].includes(text),text)
 // İkiz odadaki televizyonda da aynı iz var. İleri sarma sonraki sahneye, durdurma ize döner.
 await roll(1.2,'B6');await shot(String(++count).padStart(2,'0')+'-ikiz')
 const flow=await run(()=>{
  const k=game.extras.kaset,go=n=>{for(let i=0;i<n;i++)game.step('B6',-1.45,.2)}
  k.skip();go(40);const a=k.state;k.skip();go(40);const b=k.state;k.toggle();go(3);return [a,b,k.state]
 })
 assert.deepEqual(flow.map(s=>s.mode),['oynuyor','oynuyor','bitti']);assert.equal(flow[1].index,1)
 // Konfor modunda da kesintisiz oynar; oyuncu burnunu dayasa bile son sahne okunur.
 await run(()=>{game.extras.kaset.seek(9,13)})
 await roll(1.4,'B6',-2.15,.24,true);await shot(String(++count).padStart(2,'0')+'-ikiz-konfor')
 await roll(6,'B6',-2.15,.24,true)
 assert.equal(await run(()=>game.extras.kaset.state.mode),'bitti')
 assert.deepEqual(errors,[]);console.log(count,'kare')
}finally{await browser.close();await server.close()}
