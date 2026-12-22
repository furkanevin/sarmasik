// Televizyondaki kasetin atlasını (public/kaset.jpg) yeniden üretir. 1990'lar salonunun
// plakaları oyunun kendi motorundan, ışık kaynağı başına ayrı ayrı ve derinlikleriyle çıkar.
// Salon modelleri değişirse `node kaset-atlas.mjs` yeterli: kişiler eski atlastan alınır.
// Kişileri de yenilemek için: node kaset-atlas.mjs <on.jpg, arka.jpg ve izleyen.jpg klasörü>
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'

const people=process.argv[2],uri=(f,type)=>`data:image/${type};base64,`+readFileSync(f).toString('base64')
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:640,height:480}})
 page.on('pageerror',e=>console.log(e.message))
 page.on('console',m=>{if(m.type()!=='debug'&&!m.text().startsWith('[vite'))console.log(m.text())})
 await page.route('**/main.js*',async route=>{
  const r=await route.fetch()
  await route.fulfill({response:r,body:(await r.text()).replace('fx.render(scene,t,comfort,exposure,shutter)','window.game={T,scene,renderer,layout,ROOMS};return')})
 })
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>window.game,null,{timeout:160000})
 const jpg=await page.evaluate(async({images,old})=>{
  const {PLATES,TILE,COLS,ROWS,FAR,NEAR}=await import('/tape-scenes.js')
  const {T,scene,renderer,layout,ROOMS}=game,[w,h]=TILE,S=2
  layout.labels.visible=false
  const r=ROOMS.B2,cx=(r.x[0]+r.x[1])/2,cz=(r.z[0]+r.z[1])/2
  const world=(u,y,v)=>new T.Vector3(cx+u,y,cz+v)
  // Kare tek ışıkla çizilir: tavan, abajur, televizyon ya da kameranın kendi lambası.
  const lights=[],p=new T.Vector3(),glows=new Map(),fills=new Map()
  const screen=layout.salon.devices.B2.tv
  let room
  scene.traverse(o=>{
   if(o.isLight){o.getWorldPosition(p);lights.push([o,o.intensity,p.clone()]);o.castShadow=false}
   const m=o.material
   if(!m)return
   const c=renderer.properties.get(m).uniforms?.bounceColor?.value
   if(c&&!fills.has(c))fills.set(c,c.map(v=>v.clone()))
   if(c&&o.name.startsWith('B2 /'))room=c
   if(m===screen||m.emissiveIntensity===1.32)o.castShadow=false
   if(m.isMeshBasicMaterial&&m.depthWrite)glows.set(m,m.color.clone())
   else if(m.emissive)glows.set(m,m.emissiveIntensity)
  })
  const shine=(hex,power,at,far)=>{
   const l=new T.PointLight(hex,power,far,2)
   l.position.copy(world(...at));l.castShadow=true;l.shadow.mapSize.set(1024,1024)
   l.shadow.camera.near=.05;l.shadow.bias=-.003;l.shadow.radius=3;l.shadow.camera.layers.enable(1)
   scene.add(l);return l
  }
  const own={abajur:shine(0xffb067,7,[1.973,1.5,2.7],9),tv:shine(0x86b8ff,6.5,[-2.62,1.07,.24],12),el:shine(0xfff0d6,5,[0,0,0],16)}
  function set(kind,eye){
   for(const [l,power,at] of lights)l.intensity=kind==='tavan'?power*(Math.abs(at.x-cx)<3.7&&Math.abs(at.z-cz)<3.7?1:.55):0
   // Kendi ışığı olan yüzeyler ve dolgu ışığı yalnız sahibi yanıyorsa görünür.
   const rest={tavan:1,el:.12,abajur:.02,tv:.02}[kind]
   for(const [m,v] of glows){
    if(v.isColor)m.color.copy(v).multiplyScalar(rest)
    else m.emissiveIntensity=v*(m===screen?(kind==='tv'?.55:0):v===1.32?+(kind==='abajur'):rest)
   }
   for(const [now,first] of fills)now.forEach((q,i)=>q.copy(first[i]).multiplyScalar(
    kind==='tavan'?.6:now!==room?0:kind==='abajur'&&i===1?1.1:kind==='tv'&&i===0?.8:kind==='el'?.1:0))
   for(const [k,l] of Object.entries(own))l.intensity=k===kind?{abajur:7,tv:6.5,el:5}[k]:0
   if(kind==='el')own.el.position.copy(eye).add(new T.Vector3(.02,.12,.05))
   renderer.shadowMap.needsUpdate=true
  }
  const target=new T.WebGLRenderTarget(w*S,h*S,{type:T.FloatType,depthTexture:new T.DepthTexture(w*S,h*S,T.FloatType)})
  const depth=new T.WebGLRenderTarget(w*S,h*S,{type:T.FloatType})
  const cam=new T.PerspectiveCamera(60,w/h,.04,30),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const quad=new T.Scene();quad.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{d:{value:target.depthTexture}},
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 v;uniform sampler2D d;void main(){gl_FragColor=vec4(1.2/(30.-texture2D(d,v).r*29.96));}'})))
  const sheet=document.createElement('canvas');sheet.width=COLS*w;sheet.height=ROWS*h
  const c=sheet.getContext('2d',{willReadFrequently:true});c.fillRect(0,0,sheet.width,sheet.height)
  const buf=new Float32Array(w*h*S*S*4),spot=i=>[(i%COLS)*w,Math.floor(i/COLS)*h]
  function put(tile,shade){
   const img=c.createImageData(w,h)
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let k=0;k<3;k++){
    let sum=0
    for(let b=0;b<S;b++)for(let a=0;a<S;a++)sum+=shade(buf[(((h-1-y)*S+b)*w*S+x*S+a)*4+k])
    img.data[(y*w+x)*4+k]=255*Math.min(1,Math.max(0,sum/S/S))
   }
   for(let i=3;i<img.data.length;i+=4)img.data[i]=255
   c.putImageData(img,...spot(tile))
  }
  const log=[]
  for(const plate of Object.values(PLATES)){
   const [x,y,z]=plate.eye,[u,v,q]=plate.look
   cam.position.copy(world(x,y,z));cam.lookAt(world(u,v,q));cam.fov=plate.fov
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   for(const [kind,[tile,gain]] of Object.entries(plate.light)){
    set(kind,cam.position)
    // İlk çizim malzemeleri derler ve gölgeleri kurar, ikincisi okunur.
    for(let i=0;i<2;i++){renderer.setRenderTarget(target);renderer.render(scene,cam)}
    renderer.readRenderTargetPixels(target,0,0,w*S,h*S,buf)
    let peak=0,mean=0
    for(let i=0;i<buf.length;i+=4){peak=Math.max(peak,buf[i]);mean+=buf[i]}
    log.push([kind,tile,peak.toFixed(2),(mean/buf.length*4).toFixed(4)].join(' '))
    put(tile,l=>Math.pow(Math.max(0,l)*gain,1/2.2))
   }
   if(plate.depth===undefined)continue
   renderer.setRenderTarget(depth);renderer.render(quad,flat)
   renderer.readRenderTargetPixels(depth,0,0,w*S,h*S,buf)
   put(plate.depth,z=>Math.log(z/NEAR)/Math.log(FAR/NEAR))
  }
  console.log(log.join('\n'))
  const load=src=>new Promise((yes,no)=>{const i=new Image();i.onload=()=>yes(i);i.onerror=no;i.src=src})
  // Kişiler: yedi eşit sütunluk iki şerit. Siyah zemin maske yerine geçer, giysilerin en
  // koyusu bile zeminden bir kademe açıktır.
  const [ox,oy]=spot(8),[bx,by]=spot(10)
  if(images){
   // Göz çukurları gölgede kalsın. Yatay ve dikey yerleri on.jpg'nin oranı olarak.
   const EYES=[[.1213,.1325],[.1457,.1325],[.2775,.168],[.302,.168],[.426,.103],[.4515,.103],[.587,.1895],[.6085,.1895],[.7365,.225],[.7565,.225],[.8675,.315],[.8875,.315]]
   const cut=async(src,count,eyes=[])=>{
    const i=await load(src),d=document.createElement('canvas');d.width=i.width;d.height=i.height
    const g=d.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0)
    for(const [x,y] of eyes){
     const r=d.width*.0095,q=g.createRadialGradient(x*d.width,y*d.height,0,x*d.width,y*d.height,r)
     q.addColorStop(0,'#000000a8');q.addColorStop(.5,'#00000080');q.addColorStop(1,'#00000000')
     g.fillStyle=q;g.fillRect(x*d.width-r,y*d.height-r,2*r,2*r)
    }
    const px=g.getImageData(0,0,d.width,d.height),a=px.data
    for(let j=0;j<a.length;j+=4){
     const key=a[j+1]-Math.max(a[j],a[j+2]),alpha=1-Math.min(1,Math.max(0,(key-14)/46))
     const l=.3*a[j]+.59*Math.min(a[j+1],Math.max(a[j],a[j+2])+6)+.11*a[j+2]
     a[j]=a[j+1]=a[j+2]=alpha>.02?34+221*Math.pow(l/255,.82):0;a[j+3]=255*alpha
    }
    g.putImageData(px,0,0)
    // Bitişik lekeleri ayır: kolu komşusunun hizasına taşan kişiler sütunla bölünemiyor.
    const w=d.width,label=new Uint8Array(w*d.height),found=[]
    for(let n=0;n<label.length;n++){
     if(label[n]||a[n*4+3]<150)continue
     const id=found.length%250+1,part={id,n:0,x0:w,x1:0,y0:1e9,y1:0},stack=[n];label[n]=id
     while(stack.length){
      const j=stack.pop(),x=j%w,y=(j-x)/w
      part.n++;part.x0=Math.min(part.x0,x);part.x1=Math.max(part.x1,x);part.y0=Math.min(part.y0,y);part.y1=Math.max(part.y1,y)
      for(const k of [j-1,j+1,j-w,j+w])if(k>=0&&k<label.length&&!label[k]&&a[k*4+3]>12){label[k]=id;stack.push(k)}
     }
     if(part.n>3000)found.push(part)
     else for(let k=0;k<label.length;k++)if(label[k]===id)label[k]=255
    }
    return found.sort((p,q)=>q.n-p.n).slice(0,count).sort((p,q)=>p.x0-q.x0).map(({id,x0,x1,y0,y1})=>{
     const W=x1-x0+1,H=y1-y0+1,one=document.createElement('canvas');one.width=W;one.height=H
     const o=one.getContext('2d'),part=g.getImageData(x0,y0,W,H)
     for(let j=0;j<W*H;j++)if(label[(y0+Math.floor(j/W))*w+x0+j%W]!==id)part.data[j*4+3]=0
     o.putImageData(part,0,0);return one
    })
   }
   const front=await cut(images.on,6,EYES),back=await cut(images.arka,6),[pf,pb]=await cut(images.izleyen,2)
   const col=2*w/7
   for(const [list,X,Y] of [[[...front,pf],ox,oy],[[...back,pb],bx,by]]){
    c.fillStyle='#000';c.fillRect(X,Y,2*w,h)
    list.forEach((f,i)=>{
     // Boy her zaman 468 piksel; enine sığmayan sıkışmasın diye rapora yaz.
     const s=468/f.height,W=f.width*s
     if(W>col-2)console.log('geniş',i,W.toFixed(0))
     const k=Math.min(1,(col-2)/W)
     c.drawImage(f,X+col*(i+.5)-W*k/2,Y+6,W*k,468)
    })
   }
  }else if(old){
   const i=await load(old)
   for(const [x,y] of [[ox,oy],[bx,by]])c.drawImage(i,x,y,2*w,h,x,y,2*w,h)
  }
  return sheet.toDataURL('image/jpeg',.86)
 },{
  images:people&&Object.fromEntries(['on','arka','izleyen'].map(n=>[n,uri(people+'/'+n+'.jpg','jpeg')])),
  old:existsSync('public/kaset.jpg')?uri('public/kaset.jpg','jpeg'):null})
 const file=Buffer.from(jpg.split(',')[1],'base64')
 writeFileSync('public/kaset.jpg',file)
 console.log('public/kaset.jpg',(file.length/1024).toFixed(0)+' KB')
}finally{await browser.close();await server.close()}
