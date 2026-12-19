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
mkdirSync('output/hazir',{recursive:true})
writeFileSync('output/hazir/Salon-1950.html',html.replace('<title>Sarmaşık — Antre</title>',
 '<title>Sarmaşık — 1950’ler salonu</title><script>location.hash="salon-1950"</script>'))
writeFileSync('output/hazir/Donem-Salonlari.html',html.replace('<title>Sarmaşık — Antre</title>',
 '<title>Sarmaşık — Dönem salonları</title><script>location.hash="donemler"</script>'))
writeFileSync('output/hazir/Odalar.html',html.replace('<title>Sarmaşık — Antre</title>',
 '<title>Sarmaşık — Oda turu</title><script>location.hash="odalar"</script>'))
