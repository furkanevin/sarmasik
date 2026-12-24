import {defineConfig} from 'vite'
import {renameSync} from 'node:fs'
// Artifact sürümü: sesler ve görseller ayrı dosya, bütün yollar göreli. Kaynak dosyalar değişmez.
const need=(code,re,to,id)=>{if(!re.test(code))throw Error('beklenen satır yok: '+id+' '+re);return code.replace(re,to)}
export default defineConfig({base:'./',build:{outDir:'tmp/artifact',emptyOutDir:true,assetsInlineLimit:0,modulePreload:false,chunkSizeWarningLimit:9e9,
 rollupOptions:{output:{entryFileNames:'oyun.js',assetFileNames:a=>/\.mp3$/.test(a.names?.[0]??a.name??'')?'ses/[name][extname]':'varlik/[name][extname]'}}},
 plugins:[{name:'artifact',enforce:'pre',
  transform(code,id){
   if(id.includes('node_modules')||!/\.js(\?|$)/.test(id)||id.includes('.mp3'))return
   if(id.endsWith('/sound.js'))code=need(need(code,/fx\/\*\.mp3',\{eager:true,query:'\?inline'/,"fx/*.mp3',{eager:true,query:'?url'",id),/voices\/\*\.mp3',\{eager:true,query:'\?inline'/,"voices/*.mp3',{eager:true,query:'?url'",id)
   if(id.endsWith('/pause-theme.js'))code=need(code,/sarmasik\.mp3\?inline/,'sarmasik.mp3?url',id)
   // Kitap modeli: tarayıcı gömülü veriye fetch yaptırmaz, .bin herkese açık bağlantıda verilmez. Veri JSON'dan okunup GLB'ye çevrilir.
   if(id.endsWith('/books.js'))code=need(code,/await loader\.loadAsync\('\/volumes\.gltf'\)/,"await loader.parseAsync(await kitap(),'./')",id)+`
async function kitap(){
 const [j,{veri}]=await Promise.all(['./volumes.json','./kitap.json'].map(u=>fetch(u).then(r=>r.json()))),b=Uint8Array.from(atob(veri),c=>c.charCodeAt(0))
 const t=new TextEncoder().encode(JSON.stringify(j)),pad=n=>(4-n%4)%4,J=t.length+pad(t.length),B=b.length+pad(b.length),out=new ArrayBuffer(28+J+B),v=new DataView(out),u=new Uint8Array(out)
 ;[0x46546C67,2,28+J+B,J,0x4E4F534A].forEach((n,i)=>v.setUint32(i*4,n,true));u.fill(32,20,20+J);u.set(t,20);v.setUint32(20+J,B,true);v.setUint32(24+J,0x004E4942,true);u.set(b,28+J);return out
}`
   return code.replace(/'\/'\+(name|file|atlasFile|id)/g,"'./'+$1").replace(/'\/([\w-]+\.jpg)'/g,"'./$1'")
  },
  transformIndexHtml:h=>h.replace('<title>Sarmaşık — Antre</title>','<title>Sarmaşık</title><meta name="claude:search" content="Sarmaşık, tarayıcıda oynanan Türkçe, birinci şahıs bir korku oyunu. Göğüs kamerasından görülen karanlık bir evde fenerle dolaşılır, bulmacalar çözülür, eski kasetler izlenir ve evin Bahçıvan’ından saklanılır. Klavye, fare ve kulaklıkla bilgisayarda oynanır. Bodycam horror game, escape room, 3D WebGL.">')},
 {name:'son',closeBundle(){renameSync('tmp/artifact/volumes.gltf','tmp/artifact/volumes.json')}}]})
