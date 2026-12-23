// Bütün testlerin tarayıcısı buradan açılır. Bilgisayarda aynı anda tek Chrome çalışır: ikinci
// test (başka klasörden, başka ajandan da olsa) sırasını bekler. Test süreci ve açtığı Chrome
// düşük öncelikte, en çok altı iş parçacığında çalışır; bilgisayar kullanılabilir kalır.
// Profil saklanır: derlenmiş gölgelendiriciler önbellekten gelir, açılış kısalır.
import {chromium} from 'playwright-core'
import {execFileSync} from 'node:child_process'
import {closeSync,openSync,readFileSync,rmSync,writeSync} from 'node:fs'
import {cpus,tmpdir} from 'node:os'
import {join} from 'node:path'
const LOCK=join(tmpdir(),'sarmasik-tarayici.lock'),PROFILE=join(tmpdir(),'sarmasik-tarayici-profil'),sleep=ms=>new Promise(r=>setTimeout(r,ms))
let calm=false,mine=false
function quiet(){
 if(calm)return;calm=true
 if(process.platform!=='win32')return
 // Chrome ayarı bu süreçten devralır. Son altı mantıksal çekirdek.
 const n=cpus().length,mask=n>31?0x3f:n>6?63*2**(n-6):0
 try{execFileSync('powershell',['-NoProfile','-Command',`$p=Get-Process -Id ${process.pid};$p.PriorityClass='BelowNormal';${mask?`$p.ProcessorAffinity=${mask}`:''}`],{stdio:'ignore'})}
 catch{console.log('Öncelik düşürülemedi')}
}
const alive=pid=>{try{process.kill(pid,0);return true}catch(e){return e.code==='EPERM'}}
function take(){
 try{const f=openSync(LOCK,'wx');writeSync(f,process.pid+' '+process.argv.slice(1).join(' '));closeSync(f);return mine=true}
 catch(e){
  if(!['EEXIST','EPERM','EBUSY'].includes(e.code))throw e
  // Yarıda kesilmiş testin kilidi bekletmez.
  try{const pid=parseInt(holder());if(pid&&!alive(pid))rmSync(LOCK,{force:true})}catch{}
  return false
 }
}
const holder=()=>{try{return readFileSync(LOCK,'utf8')}catch{return ''}}
const drop=()=>{if(mine){mine=false;rmSync(LOCK,{force:true})}}
process.on('exit',drop)
export async function launch(options={}){
 quiet()
 for(let i=0;!take();i++){if(i===20)console.log('Tarayıcı kullanımda, sıra bekleniyor:',holder());await sleep(250+Math.random()*250)}
 try{
  const c=await chromium.launchPersistentContext(PROFILE,{channel:'chrome',viewport:null,...options})
  c.on('close',drop)
  // Testler tarayıcıyı newPage ve close ile kullanır; ayarlar sayfaya verilir.
  return {close:()=>c.close(),async newPage({viewport,...rest}={}){
   if(Object.keys(rest).length)throw Error('Desteklenmeyen sayfa ayarı: '+Object.keys(rest))
   const p=await c.newPage();if(viewport)await p.setViewportSize(viewport)
   await p.addInitScript(()=>{if(!sessionStorage.temiz){localStorage.clear();sessionStorage.temiz=1}});return p}}
 }catch(e){drop();throw e}
}
