// node basibos-portable.mjs — çevrimdışı karakter incelemesi
import {build} from 'vite'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'

const {output}=await build({publicDir:false,build:{
 write:false,target:'esnext',minify:true,
 rollupOptions:{input:'basibos-preview.js'}
}})
const files={}
for(const file of ['basibos-govde.jpg','basibos-yuz.jpg','basibos-malzeme.jpg']){
 files[file]='data:image/jpeg;base64,'+readFileSync('public/'+file).toString('base64')
}
const html=readFileSync('basibos.html','utf8').replace(
 '<script type="module" src="/basibos-preview.js"></script>',
 ()=>'<script type="module">window.embedded='+JSON.stringify(files)+';\n'+
 output[0].code.replace(/<\/script/gi,'<\\/script')+'</script>')
mkdirSync('output',{recursive:true})
writeFileSync('output/Basibos.html',html)
