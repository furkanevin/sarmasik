import * as T from 'three'
import {vines} from './vines.js'

// Dış kapıyı bağlayan sarmaşık. Yerel eksen kapının iç yüzü: x sağa (dünya −x), y yukarı,
// z odaya. Kanat yüzü z .08–.17, pervazın önü .21, pervazın dışındaki duvar −.16.
// Kalın dallar iki pervazdan ve yerden çıkıp kanadı çaprazlar, biri topuzun boynuna dolanır.
// Bakım kilidi (x −1.32, y 1.45) ve mektup ağzının ortası açıkta kalır.
const {sin,cos,PI,min,max,sign,abs}=Math,V=T.Vector3
const S=T.MathUtils.smoothstep
export function exitVines(scene,service,surfaces){
 const group=new T.Group();group.name='Kapıyı saran dallar';group.position.set(0,0,4.84);group.rotation.y=PI;scene.add(group)
 const bark=surfaces.bark.clone();bark.color.setHex(0xd2b48c);bark.normalScale=new T.Vector2(1.25,1.25)
 const box=new T.Box3(new V(-1.9,-.15,-.2),new V(1.9,3.4,1.5))
 const k=vines(group,{bark,leaf:surfaces.ivy,seed:1957,box,name:'Çıkış kapısı'}),{rnd}=k
 const wrap=Array.from({length:17},(_,i)=>{const a=-2.2+i/16*2*PI*1.9;return [.72+.05*cos(a),1.16+.05*sin(a),.225+.006*i/2]})
 // Gevşek duruş: kendi ağırlığıyla kapıdan ayrılıp öne ve aşağı sarkar.
 function slack(pts,side){
  const n=pts.length-1
  return pts.map(([x,y,z],i)=>{
   const t=i/n,free=sin(min(1,t*1.25)*PI/2),top=S(y,1.8,3)
   return [x+side*free*(.1+.16*t)+.05*sin(i*2.1),max(.05,y-free*(.16+.5*t*(.35+top))),z+free*(.12+.22*sin(t*PI))]
  })
 }
 // Çekilmiş duruş: duvar dibinde, köklerin yanında kıvrılmış kısa bir öbek.
 function pile(pts,side,turn){
  const n=pts.length-1,x0=side*1.42
  return pts.map((p,i)=>{
   const t=i/n,a=turn+t*5.2,q=.05+.17*t
   return i?[x0+side*.03+q*cos(a)*.8,.03+.16*sin(t*PI)+.05*t,.02+q*(1+sin(a))*.55]:[x0,-.05,-.04]
  })
 }
 function add(pts,o){
  const side=sign(pts[0][0]),turn=rnd()*6
  return k.limb({states:[pts,slack(pts,side),pile(pts,side,turn)],...o})
 }
 // Kalın bağlar
 add([[1.34,-.05,.0],[1.2,.3,.27],[.95,.68,.31],[.5,.98,.24],[0,1.3,.235],[-.5,1.76,.24],[-.88,2.16,.29],[-1.08,2.52,.27],[-1.2,2.82,.02]],{r:.078,tip:.42,n:58,sides:10,twist:1.1,leaf:7.5,delay:.1})
 add([[-1.36,-.05,.0],[-1.17,.27,.28],[-.88,.56,.32],[-.4,.8,.25],[.12,1.12,.33],[.52,1.56,.26],[.86,1.98,.3],[1.06,2.38,.27],[1.13,2.72,.22],[.98,3.02,.27],[.6,3.16,.27]],{r:.07,tip:.34,n:62,sides:10,twist:1.2,leaf:7.5,delay:.0})
 // Alt sürgünün önünden geçen kök
 add([[1.52,-.05,-.04],[1.24,.1,.27],[.82,.2,.31],[.2,.27,.26],[-.4,.19,.29],[-.88,.29,.31],[-1.14,.13,.27],[-1.34,.03,.12]],{r:.088,tip:.55,n:46,sides:11,twist:.8,leaf:7,delay:.22})
 // Topuza dolanan
 add([[1.3,-.05,.05],[1.15,.6,.25],[1.0,.96,.27],[.86,1.1,.25],...wrap,[.52,1.32,.24],[.12,1.88,.22],[-.2,2.34,.21],[-.16,2.68,.21],[.2,2.94,.23]],{r:.036,tip:.34,n:84,sides:7,leaf:7.5,delay:.16,knots:.7})
 // Sol ve sağ pervazdan tırmanıp başlığı dolananlar
 add([[-1.24,-.05,.1],[-1.09,.6,.27],[-1.05,1.15,.275],[-1.06,1.8,.265],[-1.0,2.28,.28],[-.7,2.66,.26],[-.1,2.84,.24],[.5,2.68,.24],[.86,2.3,.28],[1.05,1.9,.27],[1.12,1.52,.24]],{r:.054,tip:.32,n:64,sides:9,twist:1.3,leaf:7.5,delay:.08})
 add([[1.22,-.05,.14],[1.07,.5,.27],[1.01,1.2,.275],[1.08,1.75,.265],[1.0,2.42,.28],[.7,2.96,.28],[0,3.17,.29],[-.6,3.1,.3],[-1.03,2.9,.27],[-1.1,2.45,.25]],{r:.05,tip:.34,n:62,sides:8,leaf:10,delay:.2})
 // Ortadan geçen iki yaşlı dal: kanadın kayıtlarını birbirine bağlar.
 add([[1.4,-.05,-.05],[1.18,.75,.2],[1.02,1.45,.28],[.7,1.86,.25],[.2,2.05,.225],[-.35,2.42,.23],[-.8,2.7,.26],[-1.06,2.62,.26],[-1.14,2.2,.2]],{r:.046,tip:.36,n:54,sides:9,twist:.9,leaf:6,delay:.12})
 add([[-1.42,-.05,-.03],[-1.14,.5,.26],[-.8,.98,.26],[-.42,1.22,.24],[.05,.84,.28],[.4,.52,.27],[.82,.44,.29],[1.08,.7,.26],[1.14,1.1,.22]],{r:.042,tip:.36,n:54,sides:9,twist:1.4,leaf:6,delay:.06})
 // İnce sürgünler: kökten çıkıp kanada dağılır.
 for(let i=0;i<11;i++){
  const side=i%2?1:-1,h=.35+(i*.618%1)*2.1,x=side*(1.16+rnd()*.2),far=side*(-.15-rnd()*.8),rise=(rnd()-.35)*.8
  const pts=[[x,-.04,.05+rnd()*.12],[side*(1.06+rnd()*.05),h*.5,.27],[side*(.95+rnd()*.08),h,.285]]
  for(let j=1;j<=4;j++){const t=j/4;pts.push([side*.95+(far-side*.95)*t,max(.12,h+rise*t+.12*sin(t*5+i)),.2+.05*rnd()])}
  add(pts,{r:.009+rnd()*.011,tip:.2,n:30,sides:5,leaf:11,size:.115,knots:.5,delay:rnd()*.3})
 }
 // Döşemeye yayılan kökçükler
 for(let i=0;i<9;i++){
  const side=i%2?1:-1,x=side*(1.3-rnd()*.1),reach=.4+rnd()*1.1
  const pts=[[x,-.03,.02]];for(let j=1;j<=5;j++){const t=j/5;pts.push([x-side*reach*t+.07*sin(j*2+i),.025+.02*sin(j*1.7),.22+.34*t*rnd()+.1*sin(t*4+i)])}
  add(pts,{r:.012+rnd()*.016,tip:.25,n:22,sides:6,leaf:11,size:.12,knots:.6,delay:rnd()*.25,sway:.3})
 }
 // Bakım kilidinin önüne düşen yaprakları ayıkla: levha okunur ve tıklanır kalsın.
 for(let i=k.leaves.length-1;i>=0;i--){
  const l=k.leaves[i],p=l.it.curves[0][Math.round(l.t*l.it.n)]
  if(p.x<-.98&&p.y>1.24&&p.y<1.82)k.leaves.splice(i,1)
 }
 let e=0,shake=0,clock=0
 // Dökülen yapraklar: dal çekilirken kopar, dönerek döşemeye iner ve orada kalır.
 const lie=new T.Quaternion(),flat=new T.Euler()
 for(const l of k.leaves)if(l.fall<.36&&l.it.rad[0]>.02){
  const start=.2+.55*l.drop,spin=l.a*4,dx=(l.lean)*.35,dz=.16+.5*l.fall/.36
  l.fallen=(P,Q,scale,gone)=>{
   if(e<=start){l.from=null;if(gone)scale.setScalar(.0001);return}
   l.from??=P.clone();l.turn??=new T.Quaternion();if(l.stamp!==start){l.turn.copy(Q);l.stamp=start}
   const q=min(1,(e-start)/(.1+.07*l.from.y)),d=q*q*(3-2*q)
   P.copy(l.from);P.x+=dx*d+.09*sin(q*9+spin)*(1-q);P.z+=dz*d;P.y=max(.009+.006*l.drop,l.from.y*(1-q*q))
   flat.set(-PI/2+.22*sin(spin),0,spin*1.7);lie.setFromEuler(flat);Q.copy(l.turn).slerp(lie,d)
  }
 }
 function pose(){
  for(const l of k.limbs){
   const q=T.MathUtils.clamp((e*1.3-l.delay)/1,0,1),a=S(q,0,.34),b=S(q,.24,.95)
   l.w[0]=1-a;l.w[1]=a*(1-b);l.w[2]=a*b
   l.grow=1-.9*S(q,.2,1)-(l.rad[0]<.03?.1*S(q,.75,1):0)
  }
 }
 k.finish()
 const api={
  group,
  // 0 sarılı, 1 kapıdan tümüyle çekilmiş. Ara değerler süreklidir, geri de alınabilir.
  release(v){v=T.MathUtils.clamp(v,0,1);if(v===e)return;e=v;pose();k.draw({time:clock,jitter:shake*.006,loose:abs(sin(e*PI))})},
  // Küçük, sinirli kımıltı. v 0–1; her karede çağrılabilir, 0'da bir kez durulur.
  tremble(v,dt=1/60){
   if(!v&&!shake)return
   clock+=dt;shake=v;k.draw({time:clock,jitter:shake*.006*(1-e)})
  },
  get released(){return e}
 }
 return api
}
