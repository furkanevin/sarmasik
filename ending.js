import {scrawl} from './toy-horse.js'
import {write} from './el-yazisi.js'
import {today} from './izler.js'
import {dice} from './kagit.js'
import {shadow} from './photo.js'

// Dört son. Seçilen resim halaysa ev bırakır: camın ardındakiler çekilir, telefon çalar, aynı fotoğraf
// bir de öbür yandan görülür. Başka biriyse kayıt başa sarar; ev doğruyu söylemez, yalnız geri alır.
// Hepsi oyunun saatiyle ilerler: duraklatılınca bekler. Sesi olmayan söz altyazısı kadar sürer.
// Hazır görseller SANAT.md'de. ters-fotograf.jpg yoksa yerine düz sepya bir kart çizilir.
const W=1684,H=1080,PI=Math.PI
const load=name=>new Promise(done=>{const i=new Image();i.onload=()=>done(i);i.onerror=()=>done(null);i.src=window.embedded?.[name]||'/'+name})
const WRONG={amca:['olay-amca','Ben de buradaydım.',2.4],teyze:['olay-teyze','Ben o akşam trendeydim.',3],bahçıvan:['bahce-son-1','Ben yalnız keserim. Kim istedi, onu sor.',4.4]}
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

export function endings({stage:g,kayit,sound,pose,look,done,again}){
 const fade=document.querySelector('#fade'),[title,length]=[fade.querySelector('div'),fade.querySelector('p')],hint=document.querySelector('#hint')
 const picture=document.createElement('canvas'),tape=document.createElement('canvas');picture.width=W;picture.height=H;tape.width=768;tape.height=480;tape.id='sar'
 const style=document.createElement('style');style.textContent=`#fade.film{transition:none}#fade.film>div,#fade.film>p{opacity:0;transition:opacity 1.6s}#fade.film.bitti>div{opacity:1}#fade.film.bitti>p{opacity:.7}
#fade.film canvas{margin:0;transition:none;width:min(74vw,112vh)}#fade.film>div,#fade.film>p{position:absolute;top:46%}#fade.film>p{top:50%}
#sar{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;transform:none!important;opacity:0}#isik{position:fixed;inset:0;background:#fff8e6;opacity:0;pointer-events:none}`;document.head.append(style)
 const flash=document.createElement('i');flash.id='isik';fade.append(flash)
 const x=picture.getContext('2d'),family=load('son-fotograf.jpg'),mirror=load('ters-fotograf.jpg')
 let gen=null,need=null,left=0,dt=0,comfort=false,finished=false,scene='',lines=[]
 const paint=(img,after)=>{picture.width=W;picture.height=H;if(img)x.drawImage(img,0,0,W,H);after?.()}
 // Aile fotoğrafı: ön planda, baştan beri orada olan gölge.
 const cast=()=>{x.save();x.beginPath();x.rect(23,23,W-46,H-46);x.clip();shadow(x,1010,H-23,232,.42);x.restore()}
 const whole=img=>paint(img,()=>{if(img)cast()})
 function reverse(img){
  if(img){paint(img);return}
  const r=dice(8);paint(null,()=>{x.fillStyle='#d5c29e';x.fillRect(0,0,W,H);x.fillStyle='#8c7654';x.fillRect(23,23,W-46,H-46);const v=x.createRadialGradient(W/2,H*.45,H*.1,W/2,H/2,W*.62);v.addColorStop(0,'#c3a97c');v.addColorStop(1,'#4b3a24');x.fillStyle=v;x.fillRect(23,23,W-46,H-46);for(let i=0;i<4200;i++){x.fillStyle=i%2?'#2a1d1018':'#fff6de16';x.fillRect(r()*W,r()*H,1+r()*3,1+r()*3)}})
 }
 // Çocuğun yeri makasla kesilmiş; altında bizim elimiz.
 function snipped(img){
  const r=dice(94),low=250;picture.width=W;picture.height=H+low;x.fillStyle='#d9cba6';x.fillRect(0,0,W,H+low);for(let i=0;i<2600;i++){x.fillStyle=i%2?'#8a744f16':'#fff6de1c';x.fillRect(r()*W,H+r()*low,2+r()*9,2)}
  if(img){x.drawImage(img,0,0,W,H);cast()}
  const cut=[[764,H-20],[771,860],[757,640],[762,480],[806,436],[818,372],[862,346],[912,352],[944,392],[952,440],[1000,492],[1003,660],[985,850],[992,H-20]]
  const path=(a=0,b=0)=>{x.beginPath();cut.forEach(([u,v])=>x.lineTo(u+a,v+b));x.closePath()}
  x.save();path();x.fillStyle='#15100b';x.fill();x.clip();x.shadowColor='#000';x.shadowBlur=26;x.shadowOffsetX=9;x.shadowOffsetY=11;x.lineWidth=16;x.strokeStyle='#0a0705';path(-6,-7);x.stroke();x.restore()
  path();x.strokeStyle='#efe4c6';x.lineWidth=3.4;x.stroke()
  x.strokeStyle=x.fillStyle='#23263af0';const u=scrawl(x,'YİNE GELDİM',120,H+66,112,r,11);write(x,'biz',today(),u+90,H+168,74)
 }
 const show=(v,len=0)=>{picture.style.transition=len?`opacity ${len}s`:'none';picture.style.opacity=v},black=(v,len=0)=>{fade.style.transition=len?`opacity ${len}s`:'none';fade.style.opacity=v}
 const say=(text,ms)=>{hint.textContent=text;lines.push(text);g.say(text,ms)}
 // Kayıt varsa bitişi, yoksa altyazının süresi beklenir.
 const speak=(name,text,least,o={})=>{const v=sound.voice(name,{volume:.95,...o});let t=0;say('“'+text+'”',least*1000+(v?1200:400));return ()=>{t+=dt;return t>=least&&(!v||v.done||t>least+6)}}
 function*anim(len,f){let t=0;while(t<len){t+=dt;f(ease(t/len),Math.min(1,t/len));yield 0}}
 function*face(yaw,pitch,len){const a=g.P.yaw,b=g.P.pitch,d=wrap(yaw-a);yield* anim(len,e=>look(a+d*e,lerp(b,pitch,e)))}

 function*home(open){
  scene='veda';const {glass}=g,fig=glass.fig
  sound.sfx('latch');yield .5
  // Kilit boşaldı; ses arkadan gelir.
  sound.at('cam-kayma',[-.3,1.3,-4.85],{volume:.85,near:2.4});yield* face(g.P.x*-.02,-.03,comfort?2.6:1.7)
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
  yield 1.4;scene='telefon';sound.sfx('phone');yield 2.7;sound.sfx('phone');yield 1.9;sound.sfx('pick');yield .7
  yield speak('olay-mesaj-son','Fotoğrafı buldun mu, filizim?',2.6);yield .5;hint.textContent=''
  // Aynı an, iki yandan
  scene='fotoğraf';whole(pictures[0]);show(1,comfort?2:1.5);yield 4.6
  sound.at('deklansor',null,{volume:1});flash.style.transition='none';flash.style.opacity=comfort?.35:.95;show(0);yield .09;scene='ters';reverse(pictures[1]);show(1);flash.style.transition='opacity .7s';flash.style.opacity=0
  yield* anim(5.2,(e,t)=>{picture.style.transform=`rotate(${lerp(-1.2,-.7,t)}deg) scale(${1+.035*t})`})
  yield speak('olay-sekiz','Sekiz.',1.15,{pos:null});show(0);picture.style.transform='';scene='sekiz';hint.textContent='';yield 1.6
 }
 function*rewind(who,open,time){
  scene='kapı';sound.sfx('latch');yield .25;sound.sfx('creak');open();yield* face(PI,-.02,.7);const a=[g.P.x,g.P.z]
  yield* anim(1.5,e=>pose(lerp(a[0],0,e),lerp(a[1],Math.max(a[1],4.1),e),g.P.yaw,g.P.pitch));yield .35
  // Dışarı çıkılmaz: bant durur, ilk kareye kadar geri sarar.
  scene='geri sarma';sound.at('kaset-gecis',null,{volume:.8});sound.sfx('kaset-sar');const t=tape.getContext('2d'),stamp=q=>`${Math.floor(q/60)}:${String(Math.floor(q%60)).padStart(2,'0')}`
  black(1);tape.style.opacity=1;let again_=0
  yield* anim(4.6,(e,q)=>{if((again_+=dt)>2.1){again_=0;sound.sfx('kaset-sar')}const at=Math.min(1,.25*q+.75*q*q);kayit.draw(t,at,{shake:comfort?.12:1,label:'◄◄ GERİ',stamp:stamp(time*(1-at))})})
  sound.sfx('step');yield .5;tape.style.opacity=0;yield 1.1
  const [name,text,least]=WRONG[who]??WRONG.amca;scene='ses';yield speak(name,text,least);yield .6;hint.textContent=''
  scene='kesik';snipped(pictures[0]);show(1,comfort?2.2:1.6);yield 6.4;show(0,1.4);yield 1.7
 }
 let pictures=[null,null];family.then(i=>pictures[0]=i);mirror.then(i=>pictures[1]=i)
 function*run(who,open,time){
  fade.classList.add('film');fade.prepend(tape,picture);show(0);black(0)
  if(who==='hala')yield* home(open);else{again(who);yield* rewind(who,open,time)}
  length.textContent=`Kayıt süresi ${Math.floor(time/60)}:${String(Math.floor(time%60)).padStart(2,'0')}`;black(1);scene+=' · son';fade.classList.add('bitti');yield 3.2
 }
 return {picture,tape,get done(){return finished},get scene(){return scene},get lines(){return lines},get ready(){return pictures.map(p=>!!p)},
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
