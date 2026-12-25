import {defineConfig} from 'vite'
import {writeFileSync} from 'node:fs'

// Web (Cloudflare) yayını: sesler ?url olarak ayrı statik dosyalar hâlinde çıkar,
// böylece ana JS paketi <1 MB kalır ve ses/doku dosyaları CDN'de önbelleklenir.
// Varsayılan `npm run build` ve `npm run portable` etkilenmez.
const need=(code,re,to,id)=>{
 if(!re.test(code))throw Error('beklenen satır yok: '+id+' '+re)
 return code.replace(re,to)
}

export default defineConfig({
 base:'/',
 build:{
  outDir:'dist-web',
  emptyOutDir:true,
  assetsInlineLimit:0,
  chunkSizeWarningLimit:2000,
 },
 plugins:[
  {
   name:'web-audio-urls',
   enforce:'pre',
   transform(code,id){
    if(id.includes('node_modules')||!/\.js(\?|$)/.test(id)||id.includes('.mp3'))return
    if(id.endsWith('/sound.js')){
     code=need(code,/fx\/\*\.mp3',\{eager:true,query:'\?inline'/,"fx/*.mp3',{eager:true,query:'?url'",id)
     code=need(code,/voices\/\*\.mp3',\{eager:true,query:'\?inline'/,"voices/*.mp3',{eager:true,query:'?url'",id)
     return code
    }
    if(id.endsWith('/pause-theme.js')){
     return need(code,/sarmasik\.mp3\?inline/,'sarmasik.mp3?url',id)
    }
   },
  },
  {
   name:'web-cache-headers',
   closeBundle(){
    writeFileSync(
     'dist-web/_headers',
     '/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n',
     'utf8',
    )
   },
  },
 ],
})
