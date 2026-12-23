import * as T from 'three'
import {vines} from './vines.js'

// Sera ile 2010 salonu arasındaki örgü. Dallar lentodan, iki pervazdan ve döşemeden gelip
// üst üste iki boğumda düğümlenir; aralarını iki yüzde de yapraklı sürgünler kapatır.
// +z yüzü 2010 salonuna, −z yüzü seraya bakar.
const {sin,cos,PI,sign,abs,max}=Math,V=T.Vector3,S=T.MathUtils.smoothstep
export const KNOTS=[[.03,1.5],[-.05,.76]]
export function vineCurtain(scene,surfaces,z){
 const group=new T.Group();group.name='Sarmaşık perdesi';group.position.set(0,0,z);scene.add(group)
 const bark=surfaces.bark.clone();bark.color.setHex(0xffdcae);bark.emissive.setHex(0x2a2013);bark.emissiveMap=bark.map;bark.emissiveIntensity=.8;bark.normalScale=new T.Vector2(1.25,1.25)
 const box=new T.Box3(new V(-1.25,-.1,-.6),new V(1.25,2.4,.6))
 // Seradaki sarkıt lambanın perdeye vuran payı: oradaki ışıkların menzili buraya yetmiyor.
 // Yalnız −z'ye bakan yüzler aydınlanır; elektrik kesilince ötekilerle birlikte söner.
 // Kabuk, boğumlar iki yüzde de okunsun diye salon yanından da küçük bir pay alır.
 const leaf=surfaces.ivy.clone()
 for(const [m,gain] of [[leaf,1.15],[bark,.95]]){
  m.customProgramCacheKey=()=>'perde'+gain
  m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {vec3 lampTo=(viewMatrix*vec4(.1,2.35,-15.4,1.)).xyz+vViewPosition;float lampFar=dot(lampTo,lampTo);
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.93,.74)*${gain.toFixed(2)}*max(0.,dot(normal,lampTo*inversesqrt(lampFar)))/(1.+.22*lampFar);${m===bark?`
   lampTo=(viewMatrix*vec4(0.,2.2,-10.6,1.)).xyz+vViewPosition;lampFar=dot(lampTo,lampTo);
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.9,1.,.86)*.7*max(0.,dot(normal,lampTo*inversesqrt(lampFar)))/(1.+.22*lampFar);`:''}}`)}
 }
 const k=vines(group,{bark,leaf,seed:2017,box,name:'Perde',fine:false}),{rnd}=k,front=new V(0,0,1),back=new V(0,0,-1)
 const [K1,K2]=KNOTS
 const jitter=(a)=>(rnd()-.5)*a
 // Kökü sabit, ucu serbest kalan dal: kendi boyunca aşağı ve yana sarkar.
 const hang=(pts,x,drop,out=.1)=>{
  const [x0,y0,z0]=pts[0],n=pts.length-1,s=sign(x-x0)||1
  return pts.map((p,i)=>{const t=i/n;return [x0+(x-x0)*sin(t*PI/2),max(.03,y0-drop*t-.05*sin(t*PI)),z0+sign(z0||1)*out*sin(t*PI)+.04*sin(t*7)*s]})
 }
 const add=(A,B,C,o)=>k.limb({states:[A,B,C],n:26,sides:7,...o})
 // Demet: kökte dağınık dallar yolda birbirine dolanır, boğuma tek halat gibi girer.
 // root [x,y], fan: köklerin yayıldığı yön ve en, bow: yolun eğriliği.
 const bundle=(root,fan,K,layer,bow,count,thick,make)=>{
  const d=new V(K[0]-root[0],K[1]-root[1],0).normalize(),n=new V(-d.y,d.x,0),phase=rnd()*7,turns=1.1+rnd()*.7
  for(let i=0;i<count;i++){
   const u=count>1?i/(count-1)-.5:0,a0=phase+i*2*PI/count,r=thick*(i===1?1:.34+.5*rnd()),lag=.3+rnd()*.3
   const A=Array.from({length:9},(_,j)=>{
    const t=j/8,open=1-S(t,0,lag+.25),a=a0+t*turns*2*PI,q=(.018+thick*.75)*S(t,.05,.5),b=bow*sin(t*PI)
    // Uç boğumun içinden geçip öbür yanda biter.
    return [root[0]+(K[0]+d.x*.07-root[0])*t+fan[0]*u*open+n.x*(b+q*cos(a))+jitter(.02),root[1]+(K[1]+d.y*.07-root[1])*t+fan[1]*u*open+n.y*(b+q*cos(a))+jitter(.02),layer*(.35+.65*S(t,0,.3))+q*sin(a)]
   })
   make(A,{r,tip:.72,twist:r>.03?1.2:0,leaf:7,face:layer>0?front:back,knots:1.2,n:30},i)
  }
 }
 const upper=(A,o)=>{const x=A[0][0],side=x<0?-1:1
  add(A,hang(A,side*(.45+.5*abs(x)),.62+rnd()*.25,.16),hang(A,side*(.86+.12*rnd()),.5+rnd()*.7,.07),{...o,grow:[1,1,.3+.75*abs(x)]})}
 const middle=first=>(A,o)=>{const side=A[0][0]<0?-1:1,n=A.length-1
  add(A,first?hang(A,side*.72,.55+rnd()*.3,.13):A.map(([x,y,q],j)=>[x,y-.09*sin(j/n*PI),q*1.5]),hang(A,side*(.9+.06*rnd()),.4+rnd()*.35,.09),{...o,grow:[1,1,.85]})}
 const lower=(A,o,i)=>{const x=A[0][0],side=x<0?-1:1,n=A.length-1,far=side*(.93+.05*rnd()),w=A[1][2]
  add(A,A.map(([u,y,q],j)=>[u,y-.05*sin(j/n*PI),q*1.3]),A.map((_,j)=>{const t=j/n;return [x+(far-x)*sin(t*PI/2),.02+.07*sin(t*PI),w*(1+1.6*t)+.05*sin(t*6+i)]}),{...o,grow:[1,1,.7]})}
 // Örgü iki çapraz üzerinde: sol üstten sağ alta önde, sağ üstten sol alta arkada.
 bundle([-.72,2.25],[.42,0],K1,.07,.07,4,.042,upper);bundle([.66,2.25],[.5,0],K1,-.07,.05,3,.03,upper)
 bundle([1.0,.98],[0,.3],K1,.07,-.08,3,.036,middle(true));bundle([-1.0,1.06],[0,.36],K1,-.07,-.05,3,.046,middle(true))
 bundle([-1.0,1.36],[0,.2],K2,.07,-.1,2,.03,middle(false));bundle([1.0,1.3],[0,.26],K2,-.07,.09,3,.04,middle(false))
 bundle([.74,-.04],[.4,0],K2,.07,.06,3,.046,lower);bundle([-.7,-.04],[.5,0],K2,-.07,-.05,4,.034,lower)
 // İki boğum arasında gevşek kavisler: düz bir gövde gibi okunmasın.
 for(let i=0;i<3;i++){
  const w=[.2,-.13,.09][i],A=Array.from({length:7},(_,j)=>{const t=j/6;return [K2[0]+(K1[0]-K2[0])*t+w*sin(t*PI)+.03*sin(t*8+i),K2[1]+(K1[1]-K2[1])*t,(i%2?-.08:.08)+.03*sin(t*6+i*2)]})
  const side=i%2?1:-1,B=A.map(([x,y,q],j)=>{const t=j/6;return [x+side*.34*t*t,K2[1]+(y-K2[1])*(1-.95*t)+.12*sin(t*PI),q+(i%2?-1:1)*.2*t]})
  add(A,B,B.map(([x,y,q],j)=>[side*(.62+.05*j),.05+.012*j,q*1.4]),{r:[.03,.017,.022][i],tip:.7,leaf:7,face:i%2?back:front,grow:[1,.95,.5]})
 }
 // Boğum: çaprazların kesiştiği yere sıkıca sarılmış bağ. Her sargı, çevresine dolandığı
 // demete dik döner; sargılar üst üste biner, birkaç ucu dışarı sarkar.
 for(const [n,[x,y]] of KNOTS.entries())for(let i=0;i<7;i++){
  const way=i%2?-1:1,d=new V(way*(.8-.12*n),-.6,0).normalize(),p=new V(-d.y,d.x,0),R=.066+.0085*i+.008*rnd(),turns=i<5?2.6:1.7,off=rnd()*7,from=-.115+.03*(i>>1)+.02*rnd(),run=.15+.05*rnd()
  const A=Array.from({length:27},(_,j)=>{
   const t=j/26,a=off+t*turns*2*PI,s=from+run*t+.012*sin(a*.5+i),loose=S(t,.88,1),q=R*(1+.07*sin(a*2+i))*(1+.9*loose)
   return [x+d.x*s+p.x*q*cos(a),y+d.y*s+p.y*q*cos(a)-.1*loose,q*sin(a)*1.05]
  })
  const m=A.length-1,drop=(side,up)=>A.map((_,j)=>{const t=j/m,b=t*7+i;return [side*(up?.3:.78)+.12*cos(b)*(1+t),(up?.05:.03)+.05*t,(i%2?1:-1)*(.16+.1*sin(b))]})
  const side=i%2?1:-1
  add(A,n?A:drop(side,true),drop(side,false),{r:[.024,.014,.019,.011,.021,.012,.009][i],tip:.65,n:64,sides:6,leaf:0,face:i%2?front:back,knots:.9,uv:.35,grow:[1,n?1:.6,.35]})
 }
 const bare=k.leaves.length
 // İki yüzde sarkan ince, sık yapraklı sürgünler
 for(let i=0;i<42;i++){
  const f=i%2?1:-1,u=-.95+(i>>1)*.095+jitter(.07),side=u<0?-1:1,z0=f*(.1+.05*rnd()),len=1.5+rnd()*.72,n=7
  const A=Array.from({length:n+1},(_,j)=>{const t=j/n;return [u+.07*sin(t*6+i*1.7)*t+.05*sin(t*13+i),2.25-len*t,z0+f*.035*sin(t*8+i)]})
  const near=1-Math.min(1,abs(u)*1.15)
  const B=A.map(([x,y,q],j)=>{const t=j/n,b=1-abs(y-K1[1])*1.1;return [x+side*.22*near*max(0,b)+side*.08*t*near,y,q+f*.05*near*t]})
  const C=A.map(([x,y,q],j)=>{const t=j/n;return [x+(side*(.86+.15*((i*.37)%1))-x)*S(t,0,.32),y+.1*near*t,q+f*.05*sin(t*PI)]})
  add(A,B,C,{r:.007+rnd()*.008,tip:.25,n:30,sides:5,leaf:14,clump:0,size:.155,knots:.5,face:f>0?front:back,grow:[1,1,1-.25*near]})
 }
 // Boğumlar çıplak dursun: kesilecek yer yaprakların altında kaybolmasın.
 for(let i=k.leaves.length-1;i>=0;i--){
  const l=k.leaves[i],p=l.it.curves[0][Math.round(l.t*l.it.n)]
  if(KNOTS.some(([x,y])=>Math.hypot(p.x-x,(p.y-.5*l.s-y)*.85)<.15+.42*l.s))k.leaves.splice(i,1)
 }
 let a=0,b=0,clock=0
 const eased=t=>t*t*(3-2*t)
 function pose(){
  const swing=q=>q>0&&q<1?.05*sin(q*PI*3)*(1-q):0
  for(const l of k.limbs){const p=eased(a)+swing(a),q=eased(b)+swing(b);l.w[0]=(1-p)*(1-q);l.w[1]=p*(1-q);l.w[2]=q
   const g=l.keep;if(g)l.grow=g[0]*(1-p)*(1-q)+g[1]*p*(1-q)+g[2]*q}
  k.draw({time:clock,loose:max(sin(a*PI),sin(b*PI))})
 }
 k.finish()
 // stage 1: üst boğum koptu, 2: alt boğum koptu ve örgü iki yana çekildi. e: o kesimin ilerlemesi 0–1.
 // stage 0 kesmeye çalışırken örgüyü titretir (e: 0–1).
 group.userData.release=(stage,e=1)=>{
  e=T.MathUtils.clamp(e,0,1)
  if(stage===0){clock+=1/60;k.draw({time:clock,jitter:e*.005});return}
  if(stage===1)a=e;else{a=1;b=e}
  pose()
 }
 group.userData.knots=KNOTS.map(([x,y])=>[x,y,z])
 return group
}
