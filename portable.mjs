import { readFileSync as read, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
const files={}
for(const file of readdirSync('dist').filter(f=>f.endsWith('.jpg'))){
 files[file]='data:image/jpeg;base64,'+read('dist/'+file).toString('base64')
}
files.volumes=read('dist/volumes.gltf','utf8')
const html=read('dist/index.html','utf8').replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/,(_,path)=>{
 const script=read('dist'+path,'utf8').replace(/<\/script/gi,'<\\/script')
 return '<script type="module">window.embedded='+JSON.stringify(files)+';\n'+script+'</script>'
})
mkdirSync('output',{recursive:true})
writeFileSync('output/Sarmasik-Antre.html',html)
