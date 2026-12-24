import * as T from 'three'
import {scrawl} from './toy-horse.js'
import {write} from './el-yazisi.js'
import {today} from './izler.js'
import {dice} from './kagit.js'
import {shadow,snip} from './photo.js'

// Dört son. Seçilen resim halaysa ev bırakır: camın ardındakiler çekilir, telefon çalar ve hikâyeyi o
// ses kendi ağzından anlatır. Ne itiraf ne savunma: sevgisini anlatır, suçunu bilmez. Kareler oyuncunun
// evde gördüğü kâğıtlardır. Başka biri seçildiyse kayıt başa sarar; ev doğruyu söylemez, yalnız geri alır.
// Hepsi oyunun saatiyle ilerler: duraklatılınca bekler. Sesi olmayan söz altyazısı kadar sürer.
// Hazır görseller SANAT.md'de. ters-fotograf.jpg yoksa yerine düz sepya bir kart çizilir.
const W=1684,H=1080,PI=Math.PI
const load=name=>new Promise(done=>{const i=new Image();i.onload=()=>done(i);i.onerror=()=>done(null);i.src=window.embedded?.[name]||'/'+name})
const WRONG={amca:['olay-amca','Ben de buradaydım.',2.4],teyze:['olay-teyze','Ben o akşam trendeydim.',3],bahçıvan:['bahce-son-1','Ben yalnız keserim. Kim istedi, onu sor.',4.4]}
// [söz, kare, bakılan yer (% x, y), sonraki ara]. Kayıtlar olay-son-1 … olay-son-11; aralar onlara göredir.
const TALE=[
 ['O yaz sen bendeydin. Geceleri korkunca elimi tutardın.','at',[50,50],.6],
 ['Sonra ablandan mektup geldi. Bu yaz eve gel, diyordu. Sana okumadım. Ağlarsın diye.','mektup',[62,96],1.15],
 ['On bir ağustosta o eve tek başıma gittim. Ateşi var, dedim. Yine de sana çay koydular.','doktor',[40,50],.95],
 ['Hepsini serada yan yana dizdim. Gülümseyin, dedim.','foto',[50,62],1.05],
 ['Bahçıvan arkamda bekliyordu.','emir',[45,55],1.2],
 ['Gece döndüğümde uyuyordun. Saçını okşadım. Artık seni kimse benden alamazdı.','kesik',[50,50],1.02],
 ['Büyüdün. Bir gün bana anne dedin.','ip',[50,30],1.12],
 ['Bir kere o eve gittin. Yanlış ismi söyledin, yine bana döndün.','not94',[40,60],1.18],
 ['Keşke sormasaydın, filizim.','aile',[52,60],.84],
 ['Ben senden hiçbir şey saklamadım. Fotoğrafın arkasına bile yazdım.','arka',[20,30],1.16],
 ['Hepimiz buradayız.','arka',[20,30],0]]
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

export function endings({stage:g,renderer,kayit,sound,pose,look,done,again}){
 const fade=document.querySelector('#fade'),[title,length]=[fade.querySelector('div'),fade.querySelector('p')],hint=document.querySelector('#hint'),pass=document.querySelector('#skip')
 const picture=document.createElement('canvas'),tape=document.createElement('canvas');picture.width=W;picture.height=H;tape.width=768;tape.height=480;tape.id='sar'
 const style=document.createElement('style');style.textContent=`#fade.film>div,#fade.film>p{position:absolute;opacity:0;transition:opacity 1.6s;top:46%}#fade.film>p{top:50%}#fade.film.bitti>div{opacity:1}#fade.film.bitti>p{opacity:.7}
#fade.film canvas{margin:0 0 7vh;transition:none;width:auto;height:auto;max-width:76vw;max-height:74vh;transform:none}
#fade.film #sar{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;opacity:0}#isik{position:fixed;inset:0;background:#fff8e6;opacity:0;pointer-events:none}
.film #hint{bottom:7.5%;font:400 clamp(16px,2.7vh,27px)/1.45 Georgia;letter-spacing:.01em;color:#efe9d8;padding:0 14vw;text-wrap:balance}.film #skip{z-index:2;opacity:.6}`;document.head.append(style)
 const flash=document.createElement('i');flash.id='isik';fade.append(flash)
 const x=picture.getContext('2d');let pictures=[null,null];load('son-fotograf.jpg').then(i=>pictures[0]=i);load('ters-fotograf.jpg').then(i=>pictures[1]=i)
 let gen=null,need=null,left=0,dt=0,comfort=false,finished=false,scene='',lines=[],telling=false,jump=false,voice=null
 const size=(w,h)=>{picture.width=w;picture.height=h},copy=(c,trim=0)=>{size(c.width-2*trim,c.height-2*trim);x.drawImage(c,-trim,-trim)}
 // Aile fotoğrafı: ön planda, baştan beri orada olan gölge.
 const cast=()=>{x.save();x.beginPath();x.rect(23,23,W-46,H-46);x.clip();shadow(x,648,H-23,236,.42);x.restore()}
 const whole=()=>{size(W,H);if(pictures[0]){x.drawImage(pictures[0],0,0,W,H);cast()}}
 function reverse(){
  size(W,H);if(pictures[1]){x.drawImage(pictures[1],0,0,W,H);return}
  const r=dice(8),v=x.createRadialGradient(W/2,H*.45,H*.1,W/2,H/2,W*.62);x.fillStyle='#d5c29e';x.fillRect(0,0,W,H);v.addColorStop(0,'#c3a97c');v.addColorStop(1,'#4b3a24');x.fillStyle=v;x.fillRect(23,23,W-46,H-46);for(let i=0;i<4200;i++){x.fillStyle=i%2?'#2a1d1018':'#fff6de16';x.fillRect(r()*W,r()*H,1+r()*3,1+r()*3)}
 }
 // Çocuğun yeri makasla kesilmiş; altında bizim elimiz.
 function snipped(){
  const r=dice(94),low=250;whole();const o=document.createElement('canvas');o.width=W;o.height=H;o.getContext('2d').drawImage(picture,0,0)
  size(W,H+low);x.fillStyle='#d9cba6';x.fillRect(0,0,W,H+low);for(let i=0;i<2600;i++){x.fillStyle=i%2?'#8a744f16':'#fff6de1c';x.fillRect(r()*W,H+r()*low,2+r()*9,2)}x.drawImage(o,0,0)
  const cut=[[764,H-20],[771,860],[757,640],[762,480],[806,436],[818,372],[862,346],[912,352],[944,392],[952,440],[1000,492],[1003,660],[985,850],[992,H-20]],path=(a=0,b=0)=>{x.beginPath();cut.forEach(([u,v])=>x.lineTo(u+a,v+b));x.closePath()}
  x.save();path();x.fillStyle='#15100b';x.fill();x.clip();x.shadowColor='#000';x.shadowBlur=26;x.shadowOffsetX=9;x.shadowOffsetY=11;x.lineWidth=16;x.strokeStyle='#0a0705';path(-6,-7);x.stroke();x.restore();path();x.strokeStyle='#efe4c6';x.lineWidth=3.4;x.stroke()
  x.strokeStyle=x.fillStyle='#23263af0';const u=scrawl(x,'YİNE GELDİM',120,H+66,112,r,11);write(x,'biz',today(),u+50,H+166,72,{wide:W-u-110})
 }
 // Tahta at: evdekinin kendisi, tek lambanın altında bir kez çizilir.
 let horse=null
 function toy(){
  if(horse)return horse
  const w=1200,h=800,room=new T.Scene(),o=g.toy.horse.clone(),cam=new T.PerspectiveCamera(24,w/h,.05,4),lamp=new T.DirectionalLight(0xffd9a6,3.6),rim=new T.DirectionalLight(0x9fb6d8,.7)
  o.traverse(m=>{m.visible=true;m.layers.set(0);m.renderOrder=0;m.castShadow=false});o.position.set(0,0,0);o.rotation.set(.1,PI-.5,0);lamp.position.set(-.5,.9,.8);rim.position.set(.8,.4,-.7);room.add(o,lamp,rim,new T.AmbientLight(0xffe6c4,.32));cam.position.set(0,.05,.62);cam.lookAt(0,-.004,0);room.updateMatrixWorld(true)
  const target=new T.WebGLRenderTarget(w,h,{samples:4,type:T.FloatType}),data=new Float32Array(w*h*4),old=renderer.getRenderTarget(),clear=renderer.getClearAlpha();renderer.setClearAlpha(0);renderer.setRenderTarget(target);renderer.clear();renderer.render(room,cam);renderer.readRenderTargetPixels(target,0,0,w,h,data);renderer.setRenderTarget(old);renderer.setClearAlpha(clear);target.dispose()
  horse=document.createElement('canvas');horse.width=w;horse.height=h;const c=horse.getContext('2d'),glow=c.createRadialGradient(w*.46,h*.52,20,w*.5,h*.55,w*.5);glow.addColorStop(0,'#2a2117');glow.addColorStop(1,'#000');c.fillStyle=glow;c.fillRect(0,0,w,h)
  const soft=document.createElement('canvas');soft.width=w;soft.height=h;const s=soft.getContext('2d'),px=s.createImageData(w,h);for(let y=0;y<h;y++)for(let i=0;i<w;i++){const a=((h-1-y)*w+i)*4,b=(y*w+i)*4;for(let k=0;k<3;k++)px.data[b+k]=255*Math.min(1,data[a+k]/(1+.25*data[a+k]))**(1/2.2);px.data[b+3]=255*data[a+3]}
  s.putImageData(px,0,0);c.fillStyle='#0008';c.filter='blur(14px)';c.beginPath();c.ellipse(w*.5,h*.8,w*.3,h*.035,0,0,7);c.fill();c.filter='none';c.drawImage(soft,0,0);return horse
 }
 const paper=(id,k=0)=>g.izler.items[id].paper.pages[k]??g.izler.items[id].paper.pages[0]
 const SHOW={at:()=>copy(toy()),mektup:()=>copy(paper('mektup')),doktor:()=>copy(paper('doktor')),foto:()=>copy(g.izler.photo.pages[0]),emir:()=>copy(paper('emir')),kesik:()=>copy(g.izler.photo.pages[0]),ip:()=>copy(paper('ip')),not94:()=>copy(paper('not94')),aile:whole,arka:()=>copy(g.izler.photo.pages[1])}
 const show=(v,len=0)=>{picture.style.transition=len?`opacity ${len}s`:'none';picture.style.opacity=v},black=(v,len=0)=>{fade.style.transition=len?`opacity ${len}s`:'none';fade.style.opacity=v}
 const say=(text,ms)=>{lines.push(text);g.say(text,ms)},hush=()=>{hint.textContent=''}
 // Kayıt varsa bitişi, yoksa altyazının süresi beklenir.
 const speak=(name,text,least,{plain=false,...o}={})=>{const v=voice=sound.voice(name,{volume:.95,...o});let t=0;say(plain?text:'“'+text+'”',least*1000+(v?9000:900));return ()=>{t+=dt;return jump||(v?v.done&&t>.4||t>least+9:t>=least)}}
 function*anim(len,f){let t=0;while(t<len){t+=dt;f(ease(t/len),Math.min(1,t/len));yield 0}}
 function*face(yaw,pitch,len){const a=g.P.yaw,b=g.P.pitch,d=wrap(yaw-a);yield* anim(len,e=>look(a+d*e,lerp(b,pitch,e)))}

 function*home(open){
  scene='veda';const {glass}=g,fig=glass.fig
  sound.sfx('latch');yield .5
  // Kilit boşaldı; ses arkadan gelir.
  sound.at('cam-kayma',[-.3,1.3,-4.85],{volume:.85,near:2.4});yield* face(0,-.03,comfort?2.6:1.7)
  for(const [n,i] of [2,0,4,1,3,5].entries()){
   const f=fig[i],x0=f.x,w0=f.w,z0=f.z,hand=glass.palm[n>>1],h0=hand.y,side=x0<0?-1:1
   if(n%2===0&&hand.w)sound.at('cam-kayma',[hand.x,1.3,-4.85],{volume:.4,near:2})
   yield* anim(i===5?1.5:.95,e=>{if(n%2===0){hand.y=h0-.12*e;hand.w=.95*(1-e)}f.x=x0+side*.16*e;f.z=lerp(z0,.42,e);f.w=w0*(1-e)})
   sound.at('adim-su2',[x0,.1,-5.8],{volume:.22,muffle:1200});yield i===5?.2:.12
  }
  // Yalnız o kaldı. Bir süre durur, sonra kancasını indirir.
  yield 1.5;sound.at('bahce-kanca',[.74,1.1,-5],{volume:.35,near:2,muffle:900});yield* anim(1.7,e=>{glass.kanca.value=e});yield 1.1
  open();sound.at('sarmasik-cekil',[0,1.5,4.8],{volume:.18});yield .4
  yield* face(PI,-.02,comfort?3:2.2);const a=[g.P.x,g.P.z];black(1,3.4)
  yield* anim(3.4,e=>pose(lerp(a[0],0,e),lerp(a[1],Math.max(a[1],4.2),e),g.P.yaw,g.P.pitch))
  document.body.classList.add('film');yield 1.4;scene='telefon';sound.sfx('phone');yield 2.7;sound.sfx('phone');yield 1.9;sound.sfx('pick');yield .7
  yield speak('olay-mesaj-son','Fotoğrafı buldun mu, filizim?',2.6);yield .9;hush()
  yield* tale()
  // Aynı an, öbür yandan.
  sound.at('deklansor',null,{volume:1});flash.style.transition='none';flash.style.opacity=comfort?.35:.95;picture.style.transform='none';hush();yield .09
  scene='ters';reverse();show(1);flash.style.transition='opacity .7s';flash.style.opacity=0
  yield* anim(4.6,(e,t)=>{picture.style.transformOrigin='54% 42%';picture.style.transform=`scale(${1+.035*t})`})
  yield speak('olay-sekiz','Sekiz.',1.15);show(0);picture.style.transform='none';scene='sekiz';hush();yield 1.6
 }
 function*tale(){
  telling=true;pass.hidden=false;let last=''
  for(let i=0;i<TALE.length;i++){
   if(jump&&i<TALE.length-1){last='';continue}
   const [text,page,at,gap]=TALE[i];if(i===TALE.length-1){telling=jump=false;pass.hidden=true}
   scene='anlatı '+(i+1);let clock=0,cuts=0
   if(page!==last){
    SHOW[page]();picture.style.transformOrigin=at.map(v=>v+'%').join(' ')
    // İlk söz karanlıkta başlar.
    if(i)show(1,comfort?1.6:1.15)
   }
   last=page
   const heard=speak('olay-son-'+(i+1),text,1.1+text.length*.068);let over=false,rest=0
   yield ()=>{
    clock+=dt;if(!i&&clock>2.1&&clock-dt<=2.1)show(1,2)
    // Kâğıt belli belirsiz yaklaşır.
    picture.style.transform=`scale(${(1+(comfort?.015:.05)*Math.min(1,clock/14)).toFixed(4)})`
    if(page==='kesik'&&cuts<6&&clock>.95+cuts*1.12){snip(x,cuts++);sound.at('snip',null,{volume:.34,rate:.82+.05*cuts})}
    // Kâğıt iki sözün arasında, aranın içinde kararır: söylenen aralar uzamaz.
    if(!over){over=heard();if(over&&!jump&&i<TALE.length-1&&TALE[i+1][1]!==page)show(0,gap*.8)}else rest+=dt
    return jump&&telling||over&&rest>=gap&&(page!=='kesik'||cuts===6)
   }
   if(jump){voice?.stop();hush();show(0,.3);last='';yield .35}
  }
  telling=false;pass.hidden=true
 }
 function*rewind(who,open,time){
  scene='kapı';sound.sfx('latch');yield .25;sound.sfx('creak');open();yield* face(PI,-.02,.7);const a=[g.P.x,g.P.z]
  yield* anim(1.5,e=>pose(lerp(a[0],0,e),lerp(a[1],Math.max(a[1],4.1),e),g.P.yaw,g.P.pitch));yield .35
  // Dışarı çıkılmaz: bant durur, ilk kareye kadar geri sarar.
  scene='geri sarma';document.body.classList.add('film');sound.at('kaset-gecis',null,{volume:.8});sound.sfx('kaset-sar');const t=tape.getContext('2d'),stamp=q=>`${Math.floor(q/60)}:${String(Math.floor(q%60)).padStart(2,'0')}`
  black(1);tape.style.opacity=1;let wind=0
  yield* anim(4.6,(e,q)=>{if((wind+=dt)>2.1){wind=0;sound.sfx('kaset-sar')}const at=Math.min(1,.25*q+.75*q*q);kayit.draw(t,at,{shake:comfort?.12:1,label:'◄◄ GERİ',stamp:stamp(time*(1-at))})})
  sound.sfx('step');yield .5;tape.style.opacity=0;yield 1.1
  const [name,text,least]=WRONG[who]??WRONG.amca;scene='ses';yield speak(name,text,least);yield .6;hush()
  scene='kesik';snipped();show(1,comfort?2.2:1.6);yield 6.4;show(0,1.4);yield 1.7
 }
 function*run(who,open,time){
  fade.classList.add('film');fade.prepend(tape,picture);show(0);black(0)
  if(who==='hala')yield* home(open);else{again(who);yield* rewind(who,open,time)}
  length.textContent=`Kayıt süresi ${Math.floor(time/60)}:${String(Math.floor(time%60)).padStart(2,'0')}`;black(1);scene+=' · son';fade.classList.add('bitti');yield 3.2
 }
 return {picture,tape,title,get done(){return finished},get scene(){return scene},get lines(){return lines},get ready(){return pictures.map(p=>!!p)},
  // Yalnız anlatı atlanır; son söz ve son kare her zaman gelir.
  get telling(){return telling},skip(){if(telling)jump=true},
  // who: çerçevedeki resim. open: dış kapıyı açar. time: kaydın süresi.
  start(who,open,time){gen=run(who,open,time)},
  update(d,calm){
   if(!gen||finished||!d)return
   dt=d;comfort=calm
   for(let i=0;i<40;i++){
    if(need){if(!need())return;need=null}
    else if(left>0){left-=dt;if(left>0)return}
    const {value,done:end}=gen.next()
    if(end){finished=true;done();return}
    if(typeof value==='function')need=value
    else{left=value;if(value<=0)return}
   }
  }}
}
