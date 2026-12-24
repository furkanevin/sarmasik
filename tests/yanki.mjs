import {launch} from './tarayici.mjs'
import {createServer} from 'vite'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const before=process.argv.includes('--once'),dir='tmp/yanki-'+(before?'once':'sonra')
mkdirSync(dir,{recursive:true})
const s=await createServer({root:before?'tmp/yankionce':'.',server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await s.listen()
const b=await launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1104,height:690}})
 const errors=[]
 p.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,320))}})
 await p.route('**/main.js*',async route=>{
  const r=await route.fetch()
  await route.fulfill({response:r,body:(await r.text()).replace('fx.render(scene,t,comfort,exposure,shutter)',`
   window.game={fx,act,layout,cam,scene,glassDoor,renderer,puzzle,walk,moving,T,
    ${before?'':'echo,extras,soz,'}
    shot([x,z,u,y,v,fov=68,h=1.46]){
     cam.position.set(x,h,z);cam.lookAt(u,y,v);cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
     layout.labels.visible=false;layout.salon.update(2,false);scene.updateMatrixWorld()
     act.update(false);fx.stamp(0,false);fx.render(scene,2,false,1.36,new T.Vector2())
     return act.current?.label()||'-'
    }}
   return`)})
 })
 await p.goto(s.resolvedUrls.local[0]+'#isikli',{timeout:90000})
 await p.waitForFunction(()=>window.game,null,{timeout:160000})
 await p.addStyleTag({content:'#panel,#osd,#hint,#act,#logged{display:none!important}'})
 const shot=async(name,...pos)=>{
  const hit=await p.evaluate(pos=>game.shot(pos),pos)
  console.log(name,hit)
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:97})
  return hit
 }
 await shot('arka',0,-7.88,0,1.28,-5,57)
 await shot('on',.74,-1.34,-.12,1.57,-4.9,59)
 await shot('masa',1.29,-10.86,2.96,1.09,-10.89,63)
 await shot('telefon',2.19,-11.37,2.888,.799,-11.472,44)
 await shot('koltuk',.98,-9.39,2.16,.71,-9.76,51)
 await shot('kanepe',.98,-7.19,2.93,.58,-6.84,56)
 await shot('oda',-.13,-5.98,.16,1.13,-12.3)
 await shot('pikap',-5.49,-16.36,-4.22,.924,-16.36,52)
 await shot('plak',-7.38,-13.41,-7.72,.83,-16.78,73)
 await shot('vana',8.6,-18.32,9.2,1.49,-19.71,53)
 await p.evaluate(()=>{
  const g=game
  g.puzzle.state.drain=g.puzzle.state.sprayed=true
  for(let j=0;j<122;j++)g.puzzle.update(1/60,j/60,{x:8.56,z:-18.5})
 })
 await shot('su',7.67,-17.55,9.06,.788,-18.81,64)
 await shot('su2',9.81,-17.13,9.23,.53,-18.62,66)
 await p.evaluate(()=>{game.glassDoor.toggle()})
 for(const n of [0,1,2,3,4]){
  await p.evaluate(()=>{game.glassDoor.tick(.27);game.renderer.shadowMap.needsUpdate=true})
  await shot('acik'+n,-.39,-7.16,.48,1.18,-4.77,72)
 }
 await shot('esik',-.51,-4.71,.94,1.18,-4.23,71)
 await shot('yan',-2.97,-8.51,-4.08,1.34,-9,74)
 if(!before){
  // Ad: konum, bakış, kovalayanın yeri, görüş açısı ve o karede oyunun kendi seçtiği pozlama. El feneri her açıda oturmuş hâliyle.
  const views=[['salon',0,-48,0,-59],['fener-sol',0,-48,-7,-53.4],['fener-sag',0,-48,7,-53.8],['gecit',-6,-53,-7.2,-58],
   ['iz',-6.4,-55,-6.9,-58,.1],['duman',-7,-61.4,0,-63.8],['tehdit',0,-52,0,-44],['tehdit-yakin',0,-51,.2,-47.6,1.2,[.3,-47.8]],
   ['kapi-8m',-3.6,-77.8,-3.6,-85.8],['kapi-4m',-3.6,-81.8,-3.6,-85.8],['son',-3.4,-84.2,-3.65,-85.8,1.3],['kapi-kol',-3.55,-84.4,-3.6,-85.8,1.03,[0,-60],36,1.44]]
  for(const [n,x,z,u,v,y=1.39,foe=n==='tehdit'?[0,-44]:[0,-60],fov=79,gain=2.4] of views){
   const light=await p.evaluate(([x,z,u,v,y,[a,b],fov,gain])=>{
    const {cam,fx,echo,T,renderer}=game
    cam.position.set(x,1.45,z);cam.rotation.set(Math.atan2(y-1.45,Math.hypot(u-x,v-z)),Math.atan2(x-u,z-v),0,'YXZ');cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
    if(!echo.active)echo.enter({x:0,z:-7,yaw:0,pitch:0})
    echo.chaser.position.set(a,0,b)
    echo.update(.001,x,z);echo.look(9,cam,{phase:1,bob:0,comfort:false})
    fx.render(echo.scene,2,false,gain,new T.Vector2())
    // Kare simsiyah da aydınlık da olmamalı.
    const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,d=new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,d)
    let sum=0,dark=0,hot=0
    for(let i=0;i<d.length;i+=4){const l=d[i]*.21+d[i+1]*.72+d[i+2]*.07;sum+=l;dark+=l<4;hot+=l>240}
    return [sum,dark,hot].map(a=>+(a/w/h).toFixed(3))
   },[x,z,u,v,y,foe,fov,gain])
   if(n==='salon')await p.waitForTimeout(930)
   await p.screenshot({path:dir+'/'+n+'.jpg',quality:96})
   console.log(n,'ortalama/siyah/yanık',...light)
   assert.ok(light[0]>8&&light[0]<90&&light[1]<.35&&light[2]<.06,n+' pozlaması')
  }
  // El, sabit hızla dönen bakışı yaklaşık 80 ms geriden izliyor; konforda daha yakından.
  const lag=await p.evaluate(()=>[false,true].map(comfort=>{
   const {cam,echo}=game
   cam.rotation.set(0,0,0,'YXZ');cam.updateMatrixWorld();echo.look(9,cam,{comfort})
   for(let i=1;i<=60;i++){cam.rotation.y=i/60*1.6;cam.updateMatrixWorld();echo.look(1/60,cam,{comfort})}
   return (cam.rotation.y-echo.torch.lag)/1.6*1000
  }))
  console.log('Fener gecikmesi, ms',lag.map(Math.round))
  assert.ok(Math.abs(lag[0]-80)<12&&lag[1]<60)
 }
 if(!before){
  const result=await p.evaluate(()=>{
   const {act,extras,soz,echo,shot,walk,layout,puzzle}=game
   echo.chaser.position.set(0,0,-40.8)
   // Son iki saniye yakalanma anı: ışık söner, aile fotoğraftaki sırayla dizilir.
   for(let j=0;j<760&&echo.active;j++)echo.update(.02,0,-48)
   if(echo.active||echo.escaped)throw Error('Beklerken yakalanmadı')
   const hits={}
   for(const [id,x,z,u,y,v] of [
    ['telefon',2.19,-11.37,2.888,.799,-11.472],
    ['kamera',1.74,-10.66,3.18,1.14,-10.85],
    ['makara',-.18,-8.22,-1.24,1,-8.37],
    ['fis',-1.91,-10.69,-2.85,1.38,-10.7],
    ['radyo',-7.01,-25.67,-7.068,1.12,-26.77],
    ['kaset',-9.36,-8.62,-10.32,.31,-8.62],
    ['tv',-9.36,-8.62,-10.24,1.07,-8.62],
    ['kumanda',-7.76,-8.71,-7.84,.489,-7.35],
    ['album',-6.87,-8.72,-6.925,.49,-7.39],
    ['ahize',-7.84,-16.25,-8.69,.58,-16.17],
    ['plak',-7.23,-17.24,-6.292,.421,-17.21],
    ['pansuman',6.41,-2.56,6.43,.932,-1.44],
    ['igne',5.6,-3.13,5.6,.89,-4.19],
    ['afis',6.03,-6.59,6.02,1.62,-5.32],
    ['pompa',6.96,-17.4,5.81,1.04,-17.4],
    ['ikiz',.14,-21.69,.035,.94,-20.57],
    ['pikap',-5.49,-16.36,-4.22,.924,-16.36]
   ]){
    const hit=shot([x,z,u,y,v])
    hits[id]=[hit,walk.inside(x,z)]
    if(id!=='ikiz'){
     // Bu test 30 saniyeyi eşzamanlı geçiriyor. Gerçek oynatma tests/audio.mjs içinde.
     const AudioClass=window.Audio
     if(id==='telefon'||id==='ahize'){
      window.Audio=class {ended=true;async play(){} pause(){}}
     }
     act.use()
     if(id==='telefon'||id==='ahize'){
      if(!extras.calls.active)throw Error(id)
      for(let j=0;j<600;j++){extras.update(.05,x,z);soz.update(.05)}
      window.Audio=AudioClass
      if(extras.calls.active)throw Error('Telefon kapanmadı')
     }
    }
   }
   for(let j=0;j<17;j++)act.update(false,.05)
   if(!echo.active)throw Error('Pikap tetiklenmedi')
   let x=0,z=-48
   for(const [u,v] of [[-7.2,-48],[-7.2,-62.4],[7.2,-62.4],[7.2,-73.2],[-3.6,-73.2],[-3.6,-84.85]]){
    const n=Math.ceil(Math.hypot(u-x,v-z)/.061),dx=(u-x)/n,dz=(v-z)/n
    for(let i=0;i<n;i++){
     x+=dx;z+=dz
     if(!echo.clear(x,z))throw Error('Geçit kapalı '+x+' '+z)
     if(echo.active)echo.update(.022,x,z)
    }
   }
   return {escaped:echo.escaped,active:echo.active,hits}
  })
  console.log(result)
  assert.ok(result.escaped&&!result.active)
  for(const [id,[hit,reachable]] of Object.entries(result.hits))assert.ok(hit!=='-'&&reachable,id)
 }
 // Her pozu aynı saatle iki kez çiz. Eşit derinlikteki parçaların
 // kazananı değişince ortaya çıkan renk farkı üst üste yüzeyleri gösterir.
 const scores=await p.evaluate(async()=>{
 const {renderer,scene,cam,T,shot,glassDoor}=game
 const {DOORS}=await import('/layout.js')
 const gl=renderer.getContext(),w=1104,h=690,base=new Uint8Array(w*h*4),data=base.slice()
 const materials=new Set(),scores=[]
 // Camın ardındaki salon önce derinliğini, sonra rengini yazar: eşit derinlik orada bilerek var.
 scene.traverse(o=>{if(o.isMesh&&!o.userData.cell&&o.material.depthWrite&&!o.material.transparent)materials.add(o.material);if(o.isPoints)o.onBeforeRender=()=>{}})
 function render(a,pose,func){
  for(const m of materials)m.depthFunc=func
  shot(pose)
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a)
 }
 for(const open of [true,false]){
  if(open!==glassDoor.open){glassDoor.toggle();glassDoor.tick(2);renderer.shadowMap.needsUpdate=true}
  for(const {id,axis,at,c} of DOORS){
   if(open&&id!=='A-B1')continue
   for(const s of [-1,1])for(const d of [.82,2.2]){
    const pose=axis==='x'?[at+s*d,c-.38,at,1.2,c+.3,76]:[c-.38,at+s*d,c+.3,1.2,at,76]
    render(base,pose,T.LessEqualDepth);render(data,pose,T.LessDepth)
    let n=0,x=0,y=0
    for(let i=0;i<data.length;i+=4)if(Math.abs(data[i]-base[i])+Math.abs(data[i+1]-base[i+1])+Math.abs(data[i+2]-base[i+2])>48){
     n++;x+=i/4%w;y+=h-Math.floor(i/(4*w))
    }
    scores.push([id,s,d,open,n,Math.round(x/n),Math.round(y/n)])
   }
  }
 }
 return scores
 })
 const total=scores.reduce((sum,a)=>sum+a[4],0)
 console.log('Derinlik karşılaştırması',scores.length,total,scores.filter(a=>a[4]>=100).join(' | '))
 if(!before)assert.ok(scores.every(a=>a[4]<100),'Aynı düzlemde yüzey şüphesi')
 assert.deepEqual(errors,[])
}finally{await b.close();await s.close()}
