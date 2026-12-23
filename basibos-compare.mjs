// node basibos-compare.mjs ../korku-basibos-neon
import {build} from 'vite'
import {resolve} from 'node:path'
import {readFileSync as read,writeFileSync} from 'node:fs'
const other=process.argv[2]
if(!other)throw Error('Neon çalışma dizini gerekli')
const {output}=await build({
 publicDir:false,
 resolve:{dedupe:['three'],alias:{'neon-model':resolve(other,'basibos.js')}},
 build:{target:'esnext',write:false,rollupOptions:{input:'basibos-compare.js'}}
})
const files={}
for(const name of ['govde','yuz','malzeme']){
 const file='basibos-'+name+'.jpg'
 const data=read('public/'+file)
 if(!data.equals(read(resolve(other,'public',file))))throw Error('Ortak doku değişmiş: '+file)
 files[file]='data:image/jpeg;base64,'+data.toString('base64')
}
const html=read('basibos-compare.html','utf8').replace('<!--bundle-->',()=>
 '<script type="module">window.embedded='+JSON.stringify(files)+';\n'+output[0].code.replace(/<\/script/gi,'<\\/script')+'</script>')
writeFileSync('output/Basibos-Karsilastir.html',html)
