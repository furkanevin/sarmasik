// Oyunu başsız tarayıcıda, kendi döngüsü ve klavyesiyle çalıştıran ortak düzen. Saat testin
// elindedir: run(saniye) oyunu ilerletir, arada kareler atlanabildiği için dakikalar saniyelere iner.
import {launch} from './tarayici.mjs'
import {createServer} from 'vite'
import {mkdirSync} from 'node:fs'
export async function open({hash='',width=1280,height=800,dir='tmp/gerilim'}={}){
 mkdirSync(dir,{recursive:true})
 const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'})
 await server.listen()
 const browser=await launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required','--mute-audio']})
 const p=await browser.newPage({viewport:{width,height}}),errors=[]
 let fatal=false
 p.on('pageerror',e=>{fatal=true;errors.push(e.message);console.log('HATA',e.message,e.stack.slice(0,700))})
 p.on('console',m=>{if(!['error','warning'].includes(m.type()))return
  const t=m.text();if(/GL Driver Message/.test(t))return
  errors.push(t);console.log(m.type(),t.slice(0,700))})
 const swap=(code,from,to)=>{if(!code.includes(from))throw Error('main.js değişmiş: '+from);return code.replace(from,to)}
 await p.route('**/main.js*',async r=>{
  const f=await r.fetch();let code=await f.text()
  code=swap(code,'const t=performance.now()/1000,dt=Math.min(.05,t-elapsed);elapsed=t','const t=(window.__t=(window.__t??0)+(window.__dt??0)),dt=window.__dt??0;elapsed=t')
  code=swap(code,'requestAnimationFrame(loop)','window.__loop=loop')
  code=swap(code,'fx.render(scene,t,comfort,exposure,shutter)}',`if(window.__draw!==false)fx.render(scene,t,comfort,exposure,shutter)}
   window.G??={T,scene,cam,fx,layout,parts,puzzle,echo,extras,walk,glassDoor,cabinet,moving,renderer,act,power,torch,events,doors,notes,keys,clear,upper,held,P,cctv,glass,props,sound,breakerBox,blockers,
    at(a,b,c=yaw,d=0){x=a;z=b;yaw=c;pitch=d;vx=vz=0},
    // Yön ayaktan, eğim gözden hesaplanır: eğilen oyuncunun gözü ayaklarının önündedir. Yeni ışınlanmışsa göz henüz eski yerdedir.
    look(a,b,c){const p=cam.position,dx=a-x,dz=c-z,own=Math.hypot(p.x-x,p.z-z)<.35;yaw=Math.atan2(-dx,-dz);pitch=Math.atan2(b-p.y,own?Math.hypot(a-p.x,c-p.z):Math.hypot(dx,dz))},
    zoom(v){inspecting=v},comfort(v){comfort=v},
    get hint(){return hint.textContent},get pos(){return {x,z,yaw,pitch,active,ended,room:P.room}},
    start(){active=true;panel.hidden=true;audio(true)},pause(){active=false;audio(false)}}`)
  await r.fulfill({response:f,body:code})
 })
 const close=async()=>{await browser.close();await server.close()}
 await p.goto(server.resolvedUrls.local[0]+hash,{timeout:90000})
 for(let i=0;i<300&&!fatal&&!await p.evaluate(()=>!!window.G);i++)await p.waitForTimeout(300)
 if(!await p.evaluate(()=>!!window.G)){await close();throw Error('Oyun yüklenmedi: '+errors.join(' | '))}
 await p.addStyleTag({content:'#panel{display:none!important}'})
 const js=(f,a)=>p.evaluate(f,a)
 const run=(sec,{draw=false,dt=1/30}={})=>js(async([sec,draw,dt])=>{
  window.__dt=dt;const n=Math.max(1,Math.round(sec/dt))
  for(let i=0;i<n;i++){window.__draw=draw||i>=n-1;__loop();if(i%(draw?4:90)===0)await new Promise(r=>setTimeout(r))}
  window.__dt=0
 },[sec,draw,dt])
 const key=async(code,hold=0)=>{
  await js(c=>window.dispatchEvent(new KeyboardEvent('keydown',{code:c})),code);if(hold)await run(hold)
  await js(c=>window.dispatchEvent(new KeyboardEvent('keyup',{code:c})),code)
 }
 return {p,js,run,key,errors,close,shot:name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:92})}
}
