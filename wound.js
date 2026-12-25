import * as T from 'three'
import * as sound from './sound.js'
import {consciousness,AT} from './uyanis.js'
import {FLOOR,LAMP} from './loft.js'

// Oyuncunun sağlığı: sağlam → yaralı → son. İlk yakalanışta kolu sarılı uyanır ve sağlam sayılır;
// sonrakinde yaralı uyanır, yaralıyken yakalanmak oyunu bitirir. Yara hareketi yavaşlatmaz; kırık bir halkadan okunur, ilk
// yarım dakikada ağır nefes de duyulur. Revirdeki iğne bir kez iyileştirir.
const BREATH=30
// Tek sefer çizilir. Uçlar inceldikçe yolları sapar, yan kökler giderek kısalır.
function damarlar(){
 const el=document.createElement('canvas'),c=el.getContext('2d')
 const w=el.width=1800,h=el.height=1100
 el.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:auto;opacity:0'
 let seed=3721
 const r=()=> (seed=seed*16807%2147483647)/2147483647
 function kok(x,y,a,len,width,n){
  const yon=a,adim=len/16
  c.lineCap='round'
  for(let i=0;i<16;i++){
   a+=.26*(yon-a)+.54*(r()-.5)
   const u=x+adim*Math.cos(a),v=y+adim*Math.sin(a),b=width*(1-i/16)**1.15
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
   c.strokeStyle='#4a0f0a30';c.lineWidth=2.6*b+1.4;c.stroke()
   c.strokeStyle=n===2?'#1a0604f2':'#260a06d9';c.lineWidth=b+.6;c.stroke()
   // Kökün ıslak sırtı: koyu odada da seçilsin.
   c.beginPath();c.moveTo(x-b*.18,y-b*.18);c.lineTo(u-b*.18,v-b*.18);c.strokeStyle='#a5654c70';c.lineWidth=b*.18+.25;c.stroke()
   if(n&&i>0&&i<13&&r()<.32)kok(u,v,a+(r()<.5?-1:1)*(.48+.62*r()),len*(1-i/16)*(.38+.4*r()),b*.45,n-1)
   x=u;y=v
  }
 }
 function kenar(boy,en,yerler){
  const g=c.createLinearGradient(0,0,en*.2,0)
  g.addColorStop(0,'#1e0302d0');g.addColorStop(.5,'#420d0846');g.addColorStop(1,'#3c100800')
  c.fillStyle=g;c.fillRect(0,0,en*.2,boy)
  for(const p of yerler){
   const a=(r()-.5)*1.15
   kok(0,p*boy,a,en*(.155+r()*.05),7+5*r(),2)
   kok(0,p*boy+12,a-.58,en*.11,4.4,1)
  }
 }
 kenar(h,w,[.045,.17,.33,.63,.71,.92])
 c.setTransform(-1,0,0,1,w,0);kenar(h,w,[.09,.26,.49,.77,.86,.97])
 c.setTransform(0,1,1,0,0,0);kenar(w,h,[.08,.21,.58,.8,.88])
 c.setTransform(0,-1,1,0,0,h);kenar(w,h,[.07,.32,.71,.83,.94])
 return el
}

export function wounds({torch,fx,ekran,say=()=>{}}){
 const root=document.createElement('div');root.id='yara'
 root.style.cssText='position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:1'
 root.innerHTML=`<i style="position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 38% 46%,#0000 34%,#3a0503b8 78%,#1c0201e6)"></i>
  <svg viewBox="0 0 48 48" style="position:absolute;left:3.4%;bottom:8.5%;width:44px;opacity:0;transition:opacity 1.1s;filter:drop-shadow(0 1px 3px #000)">
   <path d="M23 5a19 19 0 0 0-14 7.5M6 17a19 19 0 0 0 3 19l6-5 3 7M23 43a19 19 0 0 0 19-15l-7-2 5-7M40 14A19 19 0 0 0 28 5.4" fill="none" stroke="#d8c9b4" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
   <path d="M17 30l6-9 3 5 6-10" fill="none" stroke="#a8261b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
  <b style="position:absolute;inset:0;background:#020302;opacity:0;display:flex;align-items:center;justify-content:center;font:400 19px Georgia;letter-spacing:.02em;color:#d8d4c6"></b>`
 document.body.append(root)
 const [red,ring,dark]=root.children,mind=consciousness({fx,lamp:[LAMP[0],FLOOR+LAMP[1],LAMP[2]]});dark.before(mind.el)
 const ag=damarlar();red.before(ag)
 if(ekran)ekran.style.transition='filter 1s'
 const kick=new T.Vector3(),speed=new T.Vector3()
 let breaths=0,acik=0,at=0,kalp=null,soluk=null,sonraki=0,once=7,ince=0,titreme=0,bildi=false
 let hurt=0,healed=false,shown=0,breath=0,ache=0,flash=0,shade=0,down=0,moved=false,pulls=0,puffs=0,after=null,last=false
 const put=new Map(),set=(el,v)=>{v=+v.toFixed(3);if(put.get(el)!==v){put.set(el,v);el.style.opacity=v}}
 function cekil(){
  hurt=shown=titreme=0
  kalp?.stop?.();kalp=null;soluk?.stop?.();soluk=null
  if(ekran)ekran.style.filter=''
 }
 function nabiz(dt,run,comfort,quiet){
  if(!hurt&&!acik)return
  const canli=hurt&&!down&&!mind.kind&&!quiet
  let vur=0
  if(canli){
   const hiz=comfort?1:run?1.32:1
   at-=dt*hiz
   if(at<=0){at=.92;kalp=sound.at('kalp',null,{volume:.17,rate:hiz})}
   // Kaydın iki vuruşu 0,21 ve 0,49'da.
   if(!comfort){
    const t=.92-at
    vur=Math.exp(-((t-.21)**2)/.005)+.62*Math.exp(-((t-.49)**2)/.004)
   }
  }
  acik=T.MathUtils.clamp(acik+dt*(hurt?2.9:-.71),0,1)
  const buyu=.1*Math.exp(-ache/115),olcek=1+buyu+.46*(1-acik)**2-.004*vur
  ag.style.transform='scale('+olcek.toFixed(4)+')'
  set(ag,acik*(.84+.065*vur))
  titreme=0
  if(canli&&torch.on&&!comfort){
   ince-=dt
   if(ince<0)ince=10+Math.random()*17
   if(ince<.55)titreme=.036*Math.sin(ince*39)*Math.sin(ince*Math.PI/.55)
  }
 }
 // Yorgunluk ve yara aynı ağzı kullanır. Tükenme anında bir önceki soluk kesilir.
 function nefes(dt,energy){
  const az=energy<2.45,bitti=!energy&&once>0,yara=hurt&&ache<BREATH
  sonraki-=dt;breath-=dt;once=energy
  if(!bitti&&(sonraki>0||!az&&(!yara||breath>0)))return
  if(bitti)soluk?.stop?.()
  const e=Math.max(0,1-energy/2.45),name='yara-nefes-'+(1+puffs++%3)
  const volume=Math.max(bitti?.93:.22+.37*e,yara?.9*Math.max(.34,shown/6):0),rate=.97+.16*e+.04*Math.random()
  soluk=sound.at(name,null,{volume,rate});if(yara)breaths++
  sonraki=Math.max((sound.clip(name)?.duration??1.68)/rate+.04,az?2.25-.86*e:1.7)
  breath=shown>0?2.1:7.5
 }
 return {
  get titreme(){return titreme},get breaths(){return breaths},
  get hurt(){return hurt},get healed(){return healed},get down(){return down>0},
  get ready(){return hurt>0&&!healed},
  // Göz kapakları (uyanis.js). captive.js uyandırır; asleep: oyuncu odayı daha görmedi.
  wake:mind.wake,rise:mind.stop,get asleep(){return mind.asleep},get uyanis(){return mind},
  // yaw: darbenin geldiği yön, bakışa göre. ends: ekran kararınca çağrılır; taken ilk, dead son yakalanış.
  hit(yaw,ends={}){
   if(down)return
   speed.set(-1.9*Math.cos(yaw),2.6*Math.sin(yaw),3.4*(Math.sin(yaw)<0?-1:1));flash=1;pulls=.34;torch.sag(1)
   last=hurt>0;after=last?ends.dead:ends.taken;hurt=1;shown=6;breath=1.2;ache=at=0;ince=4.5
   if(ekran)ekran.style.filter='saturate(.62)'
   if(after){down=1e-6;moved=false;mind.faint(last)}
  },
  heal(){if(!hurt||healed)return;cekil();healed=true;sound.at('igne-vur',null,{volume:.7});say('İğne işini gördü. Elim titremiyor artık.',3000)},
  // İlk yakalanışta yarası sarılmış uyanır (captive.js): yaralı sayılmaz, iğne de harcanmaz.
  bind(){cekil();breath=9},
  // Şırınga görülünce halka yeniden belirir.
  remind(){if(hurt)shown=Math.max(shown,2.5)},
  reset(){mind.stop();cekil();acik=sonraki=0;set(ag,0);down=0;last=false;shade=0;flash=0;torch.sag(0);dark.textContent='';set(dark,0)},
  update(dt,cam,comfort,{run=false,energy=7,quiet=false,serbest=true}={}){
   if(!dt)return
   mind.update(dt,cam,comfort)
   if(flash>0)flash=Math.max(0,flash-dt*1.1)
   if(pulls>0&&(pulls-=dt)<=0&&!down)torch.sag(0)
   if(shown>0)shown-=dt
   set(red,comfort?flash*.45:flash*.85);const r=hurt?shown>0?'0.9':'0.62':'0';if(ring.style.opacity!==r)ring.style.opacity=r
   nabiz(dt,run,comfort,quiet)
   if(!down&&!mind.asleep&&!quiet){
    if(hurt){
     ache+=dt
     if(!bildi&&serbest&&ache>.75){bildi=true;say('Kolum… içinde bir şey kıpırdıyor.',3000)}
    }
    nefes(dt,energy)
   }
   for(let i=0;i<4;i++){const h=dt/4;speed.addScaledVector(kick,-190*h).multiplyScalar(Math.exp(-13*h));kick.addScaledVector(speed,h)}
   const k=comfort?.35:1
   if(kick.lengthSq()>1e-7){cam.rotation.x+=kick.x*k;cam.rotation.y+=kick.y*k*.5;cam.rotation.z+=kick.z*k*.6;cam.updateMatrixWorld()}
   if(!down){if(shade>0){shade=Math.max(0,shade-dt*.75);set(dark,shade)}return}
   // Düşüş, karanlık, söz; karanlıkta kayıt başa sarar.
   down+=dt
   const fall=T.MathUtils.smoothstep(down,0,.8)
   if(!moved){cam.position.y-=.98*fall*(comfort?.5:1);cam.rotation.z+=.7*fall*k;cam.updateMatrixWorld()}
   // Sağlam oyuncunun gözünü kapaklar karartır. Ölümde söz bu karanlığın üstündedir.
   if(last){shade=Math.min(1,shade+dt*(down>.55?2.6:.2));set(dark,shade)}
   if(last&&down>.95&&!dark.textContent)dark.textContent='Yaralıyken tekrar yakalandın'
   if(down>AT&&!moved){moved=true;kick.set(0,0,0);speed.set(0,0,0);torch.sag(0);after()}
   // Son yakalanışta karanlık kalkmaz.
   if(down>3&&!last)down=0
  }}
}
