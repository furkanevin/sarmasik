import * as T from 'three'
import * as sound from './sound.js'

// Bayılma ve uyanma: göz kapakları, kalp, boğulan ses, oturan odak. Bütün sahne tek saatle (t) yürür, saat
// wound.js'ten gelen dt'dir: duraklatınca kapak da ses de durur.
//  bayil  darbeden AT'ye kadar ortak: kapak iki kez düşer, ses boğulur, kalp öne çıkıp yavaşlar.
//  ilk    ilk yakalanış. Karanlıkta kalp ağırlaşır, makas görüntüden önce duyulur. İnce yarık, yarım, tam açılış.
//  sonra  sonraki yakalanışlar: iki açılış.
//  bag    odada yeniden bağlanırken tek kırpma. Saati sıfırdan başlar.
//  olum   yaralıyken yakalanmak: aynı kalp, ama sıradaki vuruş hiç gelmez.
// Kalbin ritmi: kovalamacadan hızlı gelir, bayılırken ağırlaşır (oyuncu ölüp ölmediğini bilmez), göz ışığı görünce
// hızlanır. Uyandığını hızlanan kalp söyler; ölümde aynı yavaşlama sürer ve kesilir.
export const AT=2
const {min,max,abs,exp,log,sin,random}=Math
const FALL={lids:[[0,1.3],[.14,1.05],[.4,.3],[.62,.5],[1,0]],blur:[[0,0],[.1,.45],[.9,1]],split:[[0,0],[.12,1],[1,1]],hz:[[0,9000],[.22,420],[1.7,420],[2.45,2200]],beats:[.4,.76,1.18,1.7]}
const after=(a,b)=>a.concat(b),SOFTLY=[[0,1.3],[1,0]]
const SCRIPTS={
 ilk:{
  lids:after(FALL.lids,[[3.92,0],[4.10,.10],[4.22,.05],[4.40,.15],[4.62,0],[5.30,0],[5.75,.44],[6.05,.36],[6.30,.42],[6.44,0],[6.95,0],[7.12,.12],[7.22,0],[7.55,0],[8.15,.80],[8.45,.84],[8.60,.10],[8.95,.92],[9.6,1.3]]),
  calm:after(SOFTLY,[[3.92,0],[5.1,.42],[5.7,.42],[6.5,0],[7,0],[8.8,1.3]]),
  blur:after(FALL.blur,[[4,1],[6.6,.8],[7.4,.72],[8.6,.34],[10.4,0]]),
  split:after(FALL.split,[[5.3,1],[6.4,.85],[8.0,.62],[8.7,.34],[10.2,0]]),
  hz:after(FALL.hz,[[3.9,2800],[6.6,4000],[7.8,8000],[9.4,18000]]),
  roll:[[AT,.34],[5.2,.3],[6.6,.22],[8.8,0]],
  beats:after(FALL.beats,[2.34,3.12,3.98,4.74,5.4,6.02,6.6,7.12,7.6,8.08,8.56,9.06,9.6,10.2,10.9,11.7]),loud:[[0,.6],[1.2,1],[7.1,1],[8,.25],[11.9,.08]],
  glare:[[3.98,9],[5.5,8],[7.7,6]],light:[[AT,0],[3.4,1]],awake:8.6,end:12,head:[3.4,4.4],ara:6.4,duy:[[.15,'y-merdiven',.95,900],[.7,'y-ip',0,0],[5.0,'y-ip',1,1700]],nefes:3.86},
 sonra:{
  lids:after(FALL.lids,[[2.95,0],[3.10,.12],[3.22,.03],[3.55,.42],[3.80,.36],[3.94,0],[4.25,0],[4.85,.80],[5.05,.82],[5.17,.10],[5.45,.92],[6.0,1.3]]),
  calm:after(SOFTLY,[[2.95,0],[4.8,1.3]]),
  blur:after(FALL.blur,[[3,1],[4.2,.7],[5.2,.34],[6.6,0]]),
  split:after(FALL.split,[[3,1],[4.3,.7],[5.2,.4],[6.6,0]]),
  hz:after(FALL.hz,[[3,3200],[4.6,8000],[6,18000]]),
  roll:[[AT,.26],[3.4,.2],[5.4,0]],
  beats:after(FALL.beats,[2.3,3,3.62,4.2,4.72,5.24,5.8,6.42,7.1]),loud:[[0,.6],[1.2,1],[4.3,1],[5.5,.22],[7.2,.1]],
  glare:[[2.95,5.5],[4.2,5]],light:[[AT,0],[2.8,1]],awake:5.4,end:7.4,head:[.9,3.4],ara:3.4,duy:[[.1,'y-ip',1,1300]],nefes:2.9},
 bag:{
  lids:[[0,1.3],[.34,0],[2.1,0],[2.5,.5],[2.66,.46],[2.82,0],[3.02,0],[3.95,1.3]],
  calm:[[0,1.3],[.7,0],[2.1,0],[3.7,1.3]],
  blur:[[0,0],[.3,.8],[2.1,.8],[3.2,.35],[4.4,0]],split:[[0,0],[.3,.7],[2.1,.7],[3.8,0]],
  hz:[[0,9000],[.3,700],[1.6,900],[2.3,4000],[4,18000]],roll:[[0,0],[.7,.2],[2.4,.16],[4,0]],
  beats:[.12,.62,1.24,1.96,2.6,3.12,3.66,4.26],loud:[[0,.8],[2.6,.85],[4.4,.15]],glare:[[2.1,4],[3.02,4]],light:[[.7,1],[4,1]],awake:3.5,end:4.4},
 olum:{lids:FALL.lids,calm:SOFTLY,blur:FALL.blur,split:FALL.split,hz:[[0,9000],[.22,420],[4.3,420],[4.5,18000]],roll:[[0,0]],
  beats:[.4,.8,1.32,2.04,2.98],loud:[[0,.6],[1.2,1],[2.04,.85],[2.98,.5]],glare:[],light:[[0,0]],awake:1e9,end:4.6}
}
function track(keys,t,mix=(a,b,e)=>a+(b-a)*e){
 let i=0;while(i<keys.length&&keys[i][0]<=t)i++
 if(!i)return keys[0][1];if(i===keys.length)return keys[i-1][1]
 const [a,p]=keys[i-1],[b,q]=keys[i],e=(t-a)/(b-a);return mix(p,q,e*e*(3-2*e))
}
const octave=(a,b,e)=>a*(b/a)**e,step=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)}

// ── Kapaklar ──────────────────────────────────────────────────────────────────────
// Göze yapışık duran her şey gibi netsizdir: küçük bir tuvale piksel piksel çizilir, büyütülünce yumuşar.
// Üst kapak çok, alt kapak az yürür; kapanınca aşağı kavisli tek çizgide birleşirler.
// Tek bir badem değil, iki gözün birleşik görüşü: kapak kenarı ekranı boydan boya geçer, köşesi hiç görünmez. Göz
// kapağı burnun dibindedir; kenarı yumuşak bir karartıdır, kirpik yalnız belli belirsiz bir tarama bırakır.
const AREA=60000,SOFT=.30
function lids(){
 const el=document.createElement('canvas'),x=el.getContext('2d');el.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:auto;display:none'
 // Kirpik sırası: köke göre koyuluk ve boy. Her kapakta iki sıra vardır, ayrı yönlere kıvrılıp birbirini keserler.
 const N=1024,row=(n,wide,deep,fan,bend)=>{
  const d=new Float32Array(N),l=new Float32Array(N).fill(.5)
  for(let i=0;i<n;i++){
   const at=(i+.5+1.5*(random()-.5))/n,w=wide*(.55+.9*random()),h=deep*(.4+.6*random()),len=.35+.65*random()**.7
   for(let k=max(0,Math.floor((at-w*3)*N));k<min(N,(at+w*3)*N);k++){const g=h*exp(-(((k/N-at)/w)**2));if(g>d[k])l[k]=len;d[k]=max(d[k],g)}
  }
  // s: kökten uca. Uca doğru dışa açılır, incelir ve seyrelir.
  return (u,s)=>{const k=((u*(1-fan*s)+bend*s*s)*.5+.5)*N|0,q=max(0,s)/l[k];return k<0||k>=N||q>=1.3?0:d[k]**(1+1.6*q)*(1-step(.35,1.3,q))}
 }
 const up=[row(34,.0072,.85,.075,.022),row(27,.006,.7,.035,-.03)],down=[row(26,.0058,.55,.03,-.012),row(19,.005,.45,.012,.016)],noise=Float32Array.from({length:4096},()=>random()-.5)
 let img=null,W=0,H=0,last='',on=false,top,low,warm
 return {el,
  // open: 0 kapalı, 1.3 görüntünün dışında. lamp: fenerin ekrandaki yeri; glow: kapağın ardından sızan ışığı.
  draw(open,lamp,glow){
   if(open>=1.28){if(on){on=false;el.style.display='none'};last='';return}
   if(!on){on=true;el.style.display='block'}
   const ratio=min(5,max(.2,innerWidth/max(1,innerHeight))),w0=Math.round(Math.sqrt(AREA*ratio)),h0=Math.round(w0/ratio)
   if(w0!==W||h0!==H){W=el.width=w0;H=el.height=h0;img=x.createImageData(W,H);last='';[top,low,warm]=[0,0,0].map(()=>new Float32Array(W))}
   const key=[open,lamp.x,lamp.y,glow].map(v=>v.toFixed(3)).join();if(key===last)return;last=key
   const d=img.data,lash=.42+.12*min(1,open),lashLow=.24
   for(let i=0;i<W;i++){
    // Burun köprüsü iki gözün ortasında kenarı hafifçe indirir; sol ve sağ göz aynı anda ama birebir aynı açılmaz.
    const u=(i+.5)/W*2-1,bas=.055*exp(-((u/.30)**2)),kay=.050*u*(1-min(1,open)),mid=-.12-.05*(1-u*u)
    top[i]=mid+open*(1.56-.16*u*u)-bas*open+kay-SOFT*.86;low[i]=mid-open*(1.06-.10*u*u)+.5*kay+SOFT*.80;warm[i]=glow*exp(-1.5*(u-lamp.x)**2)
   }
   for(let j=0,o=0;j<H;j++){
    const y=1-(j+.5)/H*2,heat=exp(-1.5*(.62*(y-lamp.y))**2)
    for(let i=0;i<W;i++,o+=4){
     const u=(i+.5)/W*2-1,a=top[i]-y,b=y-low[i],r=noise[(i*7+j*131)&4095]
     let t=a<=-SOFT||b<=-SOFT?0:step(-SOFT,SOFT,a)*step(-SOFT,SOFT,b)
     if(t>0){
      const s=(a+SOFT*.7)/lash,z=(b+SOFT*.7)/lashLow
      if(s<1.3)t*=(1-.34*up[0](u,s))*(1-.30*up[1](u,s))
      if(z<1.3)t*=(1-.26*down[0](u,z))*(1-.22*down[1](u,z))
     }
     // Işık ince kenardan ve kapalı kapaktan koyu kızıl geçer.
     const deep=max(-a,-b)-SOFT*.4,c=t===1?0:warm[i]*heat*(.6+(open>0&&deep<.5?.6*min(1,open*3)*exp(-9*max(0,deep)):0))
     d[o]=4+56*c+r*1.6;d[o+1]=2.2+13*c+r*1.2;d[o+2]=2.2+7*c+r;d[o+3]=255*(1-t)+r*(t>0&&t<1?1.5:0)
    }
   }
   x.putImageData(img,0,0)
  }}
}

// ── Kalp ──────────────────────────────────────────────────────────────────────────
// Kayıt (fx/kalp.mp3, 0,9 sn) tek atıştır: 0,21 ve 0,49'da iki vuruş. Enerjisinin %97'si 80 Hz'in altındadır; küçük
// hoparlör onu hiç vermez. Doyurulmuş kopyası aynı vuruşu 90-420 Hz'e taşır. Boğulan evin süzgecinden geçmez.
const ONSET=.2,DUB=.28
let chest=null
function thud(delay,volume,rate){
 if(import.meta.env.DEV)sound.heard.push('kalp')
 const io=sound.inner(),clip=sound.clip('kalp');if(!io||!clip)return
 const {ctx,out}=io
 if(!chest){
  chest=ctx.createGain();chest.gain.value=.62;const drive=ctx.createWaveShaper(),hi=ctx.createBiquadFilter(),lo=ctx.createBiquadFilter(),body=ctx.createGain()
  drive.curve=Float32Array.from({length:1025},(_,i)=>{const v=i/512-1;return Math.tanh(9*v+.5)-Math.tanh(.5)});drive.oversample='2x'
  hi.type='highpass';hi.frequency.value=90;lo.type='lowpass';lo.frequency.value=420;body.gain.value=.27
  chest.connect(out);chest.connect(drive).connect(hi).connect(lo).connect(body).connect(out)
 }
 const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=clip;s.playbackRate.value=rate;g.gain.value=volume;s.connect(g).connect(chest);s.start(ctx.currentTime+max(0,delay),ONSET-.03)
}

// fx: mercek (dream, adapt). lamp: uyanılan odanın ışığı, dünya konumu.
export function consciousness({fx,lamp}){
 const eye=lids(),spot=new T.Vector3()
 let kind='',s=null,t=0,calm=false,fresh=false,beat=0,hot=0,since=9,hz=0,ara=0,arada=0,atis=0,disi=1.3,soludu=false
 let haul=null
 function quiet(){
  if(!haul)return
  haul.hum?.stop();haul.drag?.stop();haul=null
 }
 const dull=v=>{if(hz?abs(log(v/hz))>.04:v<17000){hz=v;sound.veil(v)}}
 function stop(){quiet();if(!s)return;s=null;kind='';if(hz){hz=0;sound.veil(0)}fx.dream(0,0);eye.draw(9,spot,0)}
 function play(name,from){
  s=SCRIPTS[name];kind=name;t=from;fresh=true;since=9
  beat=s.beats.findIndex(b=>b>=t);if(beat<0)beat=1e9;hot=0;while(s.glare[hot]?.[0]<t)hot++;ara=0;arada=0;atis=.2;soludu=false
 }
 return {el:eye.el,
  // Darbe anı. last: yaralıydı, uyanmayacak.
  // closed: yakalanış sahnesi gözü zaten kapattı.
  faint(last,closed=false){quiet();play(last?'olum':'ilk',closed?1.02:0)},
  // Sahnenin kendi kapağı (yakala.js): 0 kapalı, 1.3 açık.
  goz(v){disi=v;if(!s)eye.draw(v,spot,0)},
  // Yerde başlayan sürüklenme aynı kayıtla karanlığa taşar.
  carry(hum,drag){
   haul={hum:hum({volume:.78,muffle:1800}),drag:drag||sound.at('bahce-suruk-1',null,{volume:.68})||null}
  },
  // Karanlıkta yeri değişti. Başın kalkışı ({bekle, sür}) döner.
  wake(name){quiet();play(name,name==='bag'?0:AT);ara=calm?.5*(s.ara??0):s.ara??0;return s.head&&[s.head[0]+ara,s.head[1]]},
  stop,
  // Kapaklar oyuncu odayı görecek kadar açılana dek: söz, ip ve istem bekler.
  get asleep(){return !!s&&t<s.awake},get kind(){return kind},
  update(dt,cam,comfort){
   if(!s)return
   if(fresh){fresh=false;calm=comfort}
   since+=dt
   // Karanlık: nereye götürüldüğümüzü yalnız duyarız. Saat burada durur, kalp ağır ağır sürer.
   if(ara>0&&t>=AT+.35){
    const was=arada;arada+=dt;for(const [an,ad,v,m] of s.duy??[])if(v&&was<an&&arada>=an)sound.at(ad,null,{volume:v,muffle:m})
    if((atis-=dt)<=0){atis=1.16;thud(0,.62,.96);since=0}
    if(arada<ara){eye.draw(0,spot,.10*min(1,arada));dull(420);fx.dream(1,0);return}
    ara=0
   }
   t+=dt;if(s.nefes&&!soludu&&t>=s.nefes){soludu=true;sound.at('y-uyan',null,{volume:.95})}
   if(t>=s.end){stop();return}
   if(haul){
    haul.hum?.volume(.78*(1-step(.12,1.94,t)))
    if(t>=AT)quiet()
   }
   while(s.beats[beat]<t+.03){
    const b=s.beats[beat],next=s.beats[beat+1]??b+.9;beat++
    thud(b-t,track(s.loud,b),min(1.24,max(.96,.66/(next-b))))
    since=t-b
   }
   while(s.glare[hot]?.[0]<=t){const [,ev]=s.glare[hot++];if(!calm)fx.adapt(ev)}
   const bump=u=>u<0?0:min(1,u/.045)*exp(-u/.11),pulse=(bump(since)+.7*bump(since-DUB))*track(s.loud,t)*(comfort?.25:1),k=comfort?.35:1
   const open=track(calm?s.calm:s.lids,t),blur=track(s.blur,t)*(comfort?.45:1),split=track(s.split,t)*(comfort?0:1)
   dull(track(s.hz,t,octave))
   fx.dream(blur>0?min(1,blur*(1+.12*pulse)):0,split*.046*(1+.22*sin(t*1.9)+.10*sin(t*5.3)))
   const roll=track(s.roll,t)*k
   cam.rotation.z+=roll+.004*pulse;cam.rotation.x-=.35*abs(roll)+.007*pulse;cam.updateMatrixWorld()
   spot.set(...lamp).project(cam);if(spot.z>1)spot.set(0,1.2,0);spot.x=min(1.5,max(-1.5,spot.x));spot.y=min(1.7,max(-1.5,spot.y))
   eye.draw(open>.02&&open<1.2?open+.012*pulse+(comfort?0:.006*sin(t*31)*sin(t*7.3)):open,spot,track(s.light,t)*(.62+.38*pulse))
  },
  get durum(){return {kind,t:+t.toFixed(2),open:s?+track(calm?s.calm:s.lids,t).toFixed(2):null,hz:Math.round(hz)}}}
}
