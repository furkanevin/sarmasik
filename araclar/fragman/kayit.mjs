// Fragman kaydı: oyunu başsız tarayıcıda, sabit 1/30 sn adımla oynatır ve oyunun kendi
// tuvalinden kare kare görüntü alır. Oyun dosyaları değişmez; ekler yalnız bu tarayıcıda yaşar.
//   node araclar/fragman/kayit.mjs                → açık kalır, http://127.0.0.1:5391/<dosya> isteğiyle çekim çalıştırır
//   node araclar/fragman/kayit.mjs cekimler.mjs   → verilen çekim dosyasını baştan sona çalıştırıp kapanır
// Her çekim tmp/fragman/kare/<ad>.mp4 ve o sırada çalan seslerin listesi <ad>.json olur.
import {launch} from '../../tests/tarayici.mjs'
import {createServer} from 'vite'
import http from 'node:http'
import {spawn} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const OUT='tmp/fragman/kare';mkdirSync(OUT,{recursive:true})
export const W=1920,H=1080,FPS=30
let sink=null
const plugin={name:'kare',configureServer(s){s.middlewares.use('/__kare',(q,r)=>{const b=[];q.on('data',d=>b.push(d));q.on('end',async()=>{await sink?.(Buffer.concat(b));r.end('ok')})})}}
const server=await createServer({plugins:[plugin],server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'});await server.listen()
const browser=await launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required','--mute-audio','--ignore-gpu-blocklist']})
const swap=(code,from,to)=>{if(!code.includes(from))throw Error('Oyun değişmiş: '+from);return code.replace(from,to)}
const errors=[]
async function game(hash=''){
 const p=await browser.newPage({viewport:{width:W,height:H}})
 p.on('pageerror',e=>{errors.push(e.message);console.log('HATA',e.message,(e.stack??'').slice(0,500))})
 p.on('console',m=>{if(m.type()==='error')console.log('konsol',m.text().slice(0,300))})
 await p.route('**/main.js*',async r=>{
  const f=await r.fetch();let c=await f.text()
  c=swap(c,'const t=performance.now()/1000,dt=Math.min(.05,t-elapsed);elapsed=t','const t=(window.__t=(window.__t??0)+(window.__dt??0)),dt=window.__dt??0;elapsed=t')
  c=swap(c,'requestAnimationFrame(loop)','window.__loop=loop')
  c=swap(c,'if(echo.cine){vx=-s*echo.cine.walk;vz=-c*echo.cine.walk}','if(echo.cine){vx=-s*echo.cine.walk;vz=-c*echo.cine.walk}\n if(window.__git&&!echo.cine){vx=window.__git[0];vz=window.__git[1]}')
  c=swap(c,'const targetFov=inspecting?44:79','const targetFov=window.__fov??(inspecting?44:79)')
  c=swap(c,'fx.render(scene,t,comfort,exposure,shutter)}',`if(window.__draw!==false)fx.render(scene,t,comfort,window.__poz??exposure,shutter)}
   window.G??={T,scene,cam,fx,layout,parts,puzzle,echo,extras,walk,glassDoor,cabinet,moving,renderer,act,power,torch,events,doors,notes,keys,clear,upper,held,P,cctv,glass,props,sound,breakerBox,blockers,intro,
    at(a,b,c=yaw,d=0){x=a;z=b;yaw=c;pitch=d;vx=vz=0;phase=0},view(a,b){yaw=a;pitch=b},
    look(a,b,c){const h=cam.position.y,dx=a-x,dz=c-z;yaw=Math.atan2(-dx,-dz);pitch=Math.atan2(b-h,Math.hypot(dx,dz))},
    clock(v){time=v},comfort(v){comfort=v},energy(v){energy=v},
    get hint(){return hint.textContent},get pos(){return {x,z,yaw,pitch,active,ended,room:P.room}},
    start(){active=true;started=true;panel.hidden=true;intro?.stop?.();audio(true)}}`)
  await r.fulfill({response:f,body:c})
 })
 // Oyunun çaldığı her ses, saati ve yeriyle yazılır; miks aynı anlara oturur.
 await p.route('**/sound.js*',async r=>{
  const f=await r.fetch();let c=await f.text()
  const put=s=>`window.__ses?.push({t:window.__t,m:Array.from(window.G.cam.matrixWorld.elements),...${s}});`
  c=swap(c,'export function sfx(name){','export function sfx(name){'+put(`{tur:'sfx',ad:name,v:levels[name]??.42}`))
  c=swap(c,'export function foot(speed,stairs,side,soft){','export function foot(speed,stairs,side,soft){'+put(`{tur:'adim',ad:soft?'adim-hali-'+(side>0?2:1):(stairs?'stairs':'foot')+(side>0?'2':''),v:soft?.1+Math.min(speed,4)*.022:(stairs?.2:.165)+Math.min(speed,4)*.024,pan:side*.15}`))
  c=swap(c,'if(!has(name))return false',put(`{tur:'yer',ad:name,pos,v:(o.volume??.8)*(levels[name]??.42),rate,delay,near:o.near??1.4,roll:o.roll??1.15,muffle:o.muffle??0}`)+'if(!has(name))return false')
  c=swap(c,"const url=speech['./voices/'+name+'.mp3']","const url=speech['./voices/'+name+'.mp3'];"+put(`{tur:'soz',ad:name,pos,v:volume*(speechLevels[name]??1),near:o.near??1.4,roll:o.roll??1.15,muffle:o.muffle??0}`))
  await r.fulfill({response:f,body:c})
 })
 await p.goto(server.resolvedUrls.local[0]+hash,{timeout:120000})
 for(let i=0;i<500&&!await p.evaluate(()=>!!window.__loop);i++)await p.waitForTimeout(300)
 await p.evaluate(()=>{window.__dt=0;__loop()})
 for(let i=0;i<100&&!await p.evaluate(()=>{if(!window.G){__loop()}return !!window.G});i++)await p.waitForTimeout(200)
 await p.addStyleTag({content:'#panel{display:none!important}'})
 await p.addScriptTag({url:'/araclar/fragman/kameraman.js',type:'module'})
 await p.waitForFunction(()=>!!window.cek)
 await p.evaluate(()=>{G.start();G.layout.labels.visible=false});await p.waitForTimeout(2500)
 const js=(f,a)=>p.evaluate(f,a)
 const run=(sec,dt=1/30)=>js(async([sec,dt])=>{window.__dt=dt;const n=Math.max(1,Math.round(sec/dt));for(let i=0;i<n;i++){window.__draw=i>=n-1;__loop();if(i%60===0)await new Promise(r=>setTimeout(r))}window.__dt=0;window.__draw=true},[sec,dt])
 const key=async(code,hold=0)=>{await js(c=>window.dispatchEvent(new KeyboardEvent('keydown',{code:c})),code);if(hold)await run(hold);await js(c=>window.dispatchEvent(new KeyboardEvent('keyup',{code:c})),code)}
 const still=async(ad,q=.92)=>{let buf;sink=b=>{buf=b};await js(q=>cek.kare(q,true),q);sink=null;writeFileSync(`${OUT}/${ad}.jpg`,buf)}
 // sec: süre. plan: sayfada çalışan kamera ve oyun yönergesi (kameraman.js).
 async function shot(ad,sec,plan,arg,{dom=false,half=false}={}){
  const t0=Date.now(),file=`${OUT}/${ad}.mp4`
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',FPS,'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','9','-pix_fmt','yuv420p','-threads','4',file],{stdio:['pipe','inherit','inherit']})
  const push=b=>new Promise(r=>ff.stdin.write(b,()=>r()));sink=push
  await js(([src,arg])=>cek.basla(src,arg),[plan.toString(),arg])
  const n=Math.round(sec*FPS)
  if(dom)for(let i=0;i<n;i++){await js(()=>cek.adim(false));await push(await p.screenshot({type:'jpeg',quality:96}))}
  else for(let i=0;i<n;i+=30)await js(async k=>{for(let i=0;i<k;i++)await cek.adim(true)},Math.min(30,n-i))
  const ses=await js(()=>cek.bitir());sink=null
  ff.stdin.end();await new Promise(r=>ff.on('close',r));writeFileSync(`${OUT}/${ad}.json`,JSON.stringify(ses))
  console.log(ad,sec+' sn',((Date.now()-t0)/n).toFixed(0)+' ms/kare',ses.length+' ses')
 }
 return {p,js,run,key,still,shot,close:()=>p.close()}
}
// Oyun dışı, tuvale çizilen sahne (isim): kare(sn) işlevi olan sayfa
async function draw(ad,url,sec,still=null){
 const p=await browser.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('HATA',e.message));await p.goto(server.resolvedUrls.local[0]+url);await p.evaluate(()=>hazir)
 if(still!==null){for(const t of still){sink=b=>writeFileSync(`${OUT}/${ad}-${t}.jpg`,b);await p.evaluate(t=>kare(t),t)}}
 else{const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',FPS,'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','9','-pix_fmt','yuv420p','-threads','4',`${OUT}/${ad}.mp4`],{stdio:['pipe','inherit','inherit']})
  sink=b=>new Promise(r=>ff.stdin.write(b,()=>r()));for(let i=0,n=Math.round(sec*FPS);i<n;i+=30)await p.evaluate(async([i,k])=>{for(let j=0;j<k;j++)await kare((i+j)/30)},[i,Math.min(30,n-i)]);ff.stdin.end();await new Promise(r=>ff.on('close',r))}
 sink=null;await p.close();console.log(ad,'çizildi')
}
const close=async()=>{await browser.close();await server.close();process.exit(0)}
let current=null
const ctx={game,draw,get g(){return current},set g(v){current=v},close}
const play=async file=>{const m=await import(pathToFileURL(resolve(file)).href+'?'+Date.now());return m.default(ctx)}
if(process.argv[2]){try{await play(process.argv[2])}finally{await close()}}
else http.createServer(async(q,r)=>{
 const file=decodeURIComponent(q.url.slice(1));if(file==='kapat'){r.end('tamam');await close()}
 const say=console.log,lines=[];console.log=(...a)=>{lines.push(a.map(v=>typeof v==='string'?v:JSON.stringify(v)).join(' '));say(...a)}
 try{const v=await play(file);r.end(lines.join('\n')+'\n'+(v===undefined?'':JSON.stringify(v,null,1))+'\n')}catch(e){r.end(lines.join('\n')+'\nHATA '+e.stack+'\n')}finally{console.log=say}
}).listen(5391,'127.0.0.1',()=>console.log('hazır'))
