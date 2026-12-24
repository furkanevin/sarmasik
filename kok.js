import * as T from 'three'
import {mergeGeometries} from './batches.js'
import {trunkSurface} from './greenhouse.js'
import {leafShape} from './vines.js'
import * as sound from './sound.js'

// 1957 fidanının kesilişi. E basılıyken yarık gövdede açılır ve reçine sızar; kopunca lambalar çöker,
// en karanlık anda kütük yerini alır, kopan gövde kırık camların arasından yukarı çekilir.
// Yarık örgüde değil boyadadır: gövde, kökler ve dallar aynı malzemeyle aynı yerden açılır.
const {sin,cos,min,max,exp,abs,hypot,atan2,PI}=Math
const clamp=(v,a=0,b=1)=>min(b,max(a,v)),ease=t=>{t=clamp(t);return t*t*(3-2*t)}
const TOP=.5,GRIP=.56

const PARS=`
uniform vec4 yara;uniform float recine;uniform mat4 kokInv;varying vec3 kokP;
float kokD,kokR,kokH;
float tri(float x){return abs(fract(x)-.5)*2.;}
float jag(float s){return .05*(tri(s*2.7+.4)-.5)+.016*(tri(s*9.1)-.5)+.07*s;}
// Ağız iki uca doğru incelir; dudağı odunun dik lifleri boyunca diş diş kopar.
float agiz(float s,float w){float L=.07+.36*w,q=1.-s*s/(L*L);return q>0.?w*(.052*q*(.62+.5*tri(s*6.3+.1))+.030*sqrt(q)*tri(s*43.)*tri(s*17.+.4)):0.;}
float catlak(float v){return .055*(tri(v*1.9+.75)-.5)+.022*(tri(v*5.3+.1)-.5)+.007*(tri(v*19.)-.5);}
void kokOku(bool oz){
 float a=atan(kokP.z,kokP.x),w=yara.z,v=kokP.y-yara.y,f=a/6.2831853;
 float s=(mod(a-yara.x+3.14159265,6.2831853)-3.14159265)*${GRIP};
 kokD=1.;kokR=0.;kokH=0.;
 if(yara.w>.5){
  // Kabuk kısa, özü uzun kıymıklarla kopar.
  float e=oz?-.02-.36*pow(tri(f*61.+.5*tri(f*7.)),1.6)*tri(f*11.+.2)*tri(f*5.+.1)-.13*tri(f*149.)*tri(f*17.):.13*tri(f*13.)*tri(f*31.+.3)+.05*tri(f*83.)-.05+.7*max(0.,1.-abs(s)/.06);
  if(v<e)discard;
  kokD=v-e;
 }
 if(w>0.){
  float L=.07+.36*w,H=agiz(s,w),dg=abs(s)<L?abs(v-jag(s))-H:length(vec2(abs(s)-L,v-jag(s)));
  // Yatay ağızdan yukarı ve aşağı yürüyen çatlak
  float up=v>0.?.95*pow(w,1.3):.4*w,t=abs(v)/up,x=s-catlak(v);
  float df=t<1.?abs(x)-(v>0.?.027:.018)*w*pow(1.-t,.7)*(.7+.6*tri(v*13.)):length(vec2(x,abs(v)-up));
  kokD=min(kokD,min(dg,df));
  if(!oz&&kokD<0.&&yara.w<.5)discard;
 }
 if(oz)return;
 // Reçine: yarığın alt dudağından, kütükte kesiğin kenarından iner.
 for(int i=0;i<9;i++){
  float n=float(i),q=fract(sin(n*12.9898+4.1)*43758.5453),r=fract(sin(n*78.233+1.7)*24634.6345);
  float c=(n-4.)*.075+(q-.5)*.05,o=w>0.?jag(c)-agiz(c,w)+.006:.02;
  if(w>0.&&abs(c)>.05+.36*w)continue;
  float len=(.09+.5*r*r)*smoothstep(.5*q,1.,recine);
  if(len<.004)continue;
  float t=(o-v)/len,b=(.0035+.008*q*q)*(1.7-1.05*clamp(t,0.,1.)),x=s-c-.007*sin(v*17.+n*2.);
  float d=t<0.||t>1.?9.:abs(x)/b,k=length(vec2(x,(v-o+len)*.55))/(.004+b*1.5);
  d=min(d,k);
  float h=1.-min(1.,d*d);kokH=max(kokH,h);kokR=max(kokR,smoothstep(1.,.7,d));
 }
}
`
function wound(source,oz){
 const m=source.clone(),u={yara:{value:new T.Vector4(0,1,0,0)},recine:{value:0},kokInv:{value:new T.Matrix4()}}
 const swap=(code,from,to)=>{if(!code.includes(from))throw Error('Gölgelendirici değişmiş: '+from);return code.replace(from,to)}
 m.customProgramCacheKey=()=>'kok'+(oz?'-oz':'')
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,u)
  sh.vertexShader=swap('uniform mat4 kokInv;varying vec3 kokP;\n'+sh.vertexShader,'#include <project_vertex>','#include <project_vertex>\nkokP=(kokInv*modelMatrix*vec4(transformed,1.)).xyz;')
  let f=swap(PARS+sh.fragmentShader,'void main() {',`void main() {\nkokOku(${!!oz});`)
  f=swap(f,'#include <map_fragment>',oz?`#include <map_fragment>
   float lif=.5+.5*sin(atan(kokP.z,kokP.x)*97.+3.*sin(kokP.y*7.)+4.*diffuseColor.r);
   diffuseColor.rgb=mix(vec3(.085,.022,.012),vec3(.27,.125,.062),lif*lif)*(.4+.8*diffuseColor.g);
   // Yarığın içi dibe doğru ve üst dudağın altında kararır.
   if(yara.w<.5)diffuseColor.rgb*=.10+.75*smoothstep(-.004,-.045,kokD)*smoothstep(.05,-.05,kokP.y-yara.y);`:`#include <map_fragment>
   // Yaş odun dudakta açık, çevresinde kabuk ıslanıp kararır.
   float yas=smoothstep(.075,.01,kokD),lifi=tri(kokP.y*31.+kokP.x*57.)*tri(kokP.z*41.+.3),dudak=smoothstep(.002+.013*lifi,.0,kokD)*(.35+.65*lifi);
   diffuseColor.rgb*=1.-.62*yas;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.095,.04),dudak);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.034,.009,.004),vec3(.011,.003,.002),kokH),kokR*.96);`)
  if(!oz){
   f=swap(f,'#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.6,yas),.13,kokR);')
   f=swap(f,'#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   if(kokD<.09||kokR>0.){
    float yb=.010*exp(-pow(kokD/.030,2.))+.0045*sqrt(kokH);
    vec3 yx=dFdx(-vViewPosition),yy=dFdy(-vViewPosition),r1=cross(yy,normal),r2=cross(normal,yx);float yd=dot(yx,r1)*faceDirection;
    normal=normalize(abs(yd)*mix(normal,normalize(vNormal)*faceDirection,kokR*.8)-sign(yd)*clamp(vec2(dFdx(yb),dFdy(yb)),-.004,.004).x*r1-sign(yd)*clamp(dFdy(yb),-.004,.004)*r2);
   }`)
  }
  sh.fragmentShader=f
 }
 m.userData={...m.userData,u};return m
}

export function felling({tree,stump,tin,bark,ivy,seed=1,cam,lights=()=>({}),comfort=()=>false,dirty}){
 // Kesilince yukarı çekilen her şey tek bir gövdede toplanır; kütük ve kutu yerinde kalır.
 const body=new T.Group();body.name='Fidanın gövdesi';tree.g.add(body)
 body.add(tree.trunk,...tree.embed,...tree.thorns,...tree.sacs)
 const skin=wound(bark),core=wound(bark,true),foot=wound(bark)
 core.roughness=.36;core.side=T.DoubleSide
 const u=skin.userData.u,c=core.userData.u,s=foot.userData.u
 // Üç malzeme de baştan sahnededir: yükleme sırasında derlenir, elektriğe bağlanır.
 const heart=new T.Mesh(new T.CylinderGeometry(1,1,3.1,64,40,true),core),p=heart.geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const a=atan2(p.getZ(i),p.getX(i)),h=p.getY(i)+1.85,[x,z]=trunkSurface(seed,a,h),[mx,mz]=trunkSurface(seed,a,h,0)
  const r=hypot(x-mx,z-mz),k=max(.4,(r-.125)/r)
  p.setXYZ(i,mx+(x-mx)*k,h,mz+(z-mz)*k)
 }
 heart.geometry.computeVertexNormals();heart.visible=false;body.add(heart)
 const probe=new T.Mesh(new T.PlaneGeometry(.01,.01),skin);probe.visible=false;body.add(probe)
 stump.material=[foot,...stump.material.slice(1)]
 // Kopan uçtan sarkan kökler
 const roots=new T.Mesh(mergeGeometries(Array.from({length:9},(_,i)=>{
  const a=i*2.4+.6,r=.12+.045*(i%5),l=.35+.75*((i*.618)%1),pts=[]
  for(let j=0;j<6;j++){const t=j/5;pts.push(new T.Vector3(cos(a+t*.9)*(r+.12*sin(t*3+i)),.3-t*(l+.3),sin(a+t*.9)*(r+.12*sin(t*2.3+i*2))))}
  const path=new T.CatmullRomCurve3(pts),g=new T.TubeGeometry(path,16,.011+.013*((i*.37)%1),6),q=g.attributes.position,v=new T.Vector3(),o=new T.Vector3()
  for(let n=0;n<q.count;n++){const t=Math.floor(n/7)/16;path.getPointAt(t,o);v.fromBufferAttribute(q,n).lerp(o,.85*t**1.6);q.setXYZ(n,v.x,v.y,v.z)}
  g.computeVertexNormals();return g
 })),bark)
 roots.visible=false;body.add(roots)
 const parts=tree.embed.flatMap(o=>o.children),wood=parts.filter(o=>o.material===bark),iron=parts.filter(o=>o.material!==bark&&o.material!==ivy)

 // Yaprak ve toz: tek kez kurulur, sahne dışında gizlidir.
 const N=42,M=130,leaves=new T.InstancedMesh(leafShape(.12,false),ivy,N),tone=new T.Color(),tones=[0x829556,0xafbf78,0x647c50,0xe1b06c,0x618a64,0x809469]
 leaves.frustumCulled=false;leaves.receiveShadow=true;leaves.visible=false
 for(let i=0;i<N;i++)leaves.setColorAt(i,tone.setHex(tones[i%6]).multiplyScalar(.75+.4*((i*.618)%1)))
 const fall=Array.from({length:N},()=>({on:false,p:new T.Vector3()})),dot=document.createElement('canvas');dot.width=dot.height=32
 {const x=dot.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#ffffffb0');g.addColorStop(.35,'#ffffff58');g.addColorStop(.7,'#ffffff16');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,32,32)}
 const motes=new T.BufferGeometry(),mp=new Float32Array(M*3),mv=new Float32Array(M);motes.setAttribute('position',new T.BufferAttribute(mp,3))
 const dust=new T.Points(motes,new T.PointsMaterial({map:new T.CanvasTexture(dot),color:0x8d8068,size:.27,transparent:true,opacity:0,depthWrite:false}))
 dust.frustumCulled=false;dust.visible=false;dust.material.userData.mains=false
 tree.g.add(leaves,dust)
 const mat=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),one=new T.Vector3()
 let next=0,puff=-1
 function shed(count,high=3.4,wide=1){
  leaves.visible=true;if(cam)tree.g.worldToLocal(cam.getWorldPosition(v))
  for(let i=0;i<count;i++){
   const l=fall[next++%N],a=Math.random()*2*PI,r=.62+wide*Math.random()
   // Duvarların içinde kalsın
   l.p.set(clamp(cos(a)*r,-2,1.2),high+Math.random()*.7,clamp(sin(a)*r,-.95,2));if(hypot(l.p.x,l.p.z)<.66)l.p.x-=.8
   // Merceğe yapışmasın
   if(cam&&hypot(l.p.x-v.x,l.p.z-v.z)<.75){l.p.x*=.45;l.p.z*=.55}
   Object.assign(l,{on:true,v:0,t:Math.random()*7,s:.09+.1*Math.random(),y:Math.random()*6,k:.7+Math.random()*.6})
  }
 }
 function drift(dt){
  if(leaves.visible){
   let moving=false
   fall.forEach((l,i)=>{
    if(!l.s){leaves.setMatrixAt(i,mat.makeScale(0,0,0));return}
    if(!l.on)return
    moving=true;l.t+=dt;l.v=min(1.15*l.k,l.v+2.6*dt)
    const w=sin(l.t*3.1*l.k),floor=l.p.y<=.016
    if(floor){l.p.y=.016;l.on=false;e.set(-PI/2+.12*w,0,l.y,'YXZ')}
    else{l.p.y-=l.v*(.65+.35*w*w)*dt;l.p.x+=.34*w*dt;l.p.z+=.26*cos(l.t*2.3)*dt;e.set(-.9+.8*w,l.y+l.t*.9,.7*cos(l.t*2.7),'YXZ')}
    leaves.setMatrixAt(i,mat.compose(l.p,q.setFromEuler(e),one.setScalar(l.s)))
   })
   if(moving)leaves.instanceMatrix.needsUpdate=true
  }
  if(puff>=0){
   puff+=dt
   for(let i=0;i<M;i++){mv[i]+=(-.22-mv[i])*min(1,dt*1.6);mp[i*3+1]=max(.03,mp[i*3+1]+mv[i]*dt);mp[i*3]+=.05*sin(puff*1.3+i)*dt;mp[i*3+2]+=.05*cos(puff*1.1+i*2)*dt}
   motes.attributes.position.needsUpdate=true
   // Toz kendi ışımaz: lamba ve fener ne kadarsa o kadar görünür.
   const {power,torch}=lights(),lit=clamp(.06+.5*(power?.at('E')??1)+.6*(torch?.level??0)*(1-sag))
   dust.material.opacity=.075*lit*min(1,puff*4)*(1-ease((puff-1.6)/3.2))
   if(puff>5){puff=-1;dust.visible=false}
  }
 }
 function burst(){
  puff=0;dust.visible=true
  for(let i=0;i<M;i++){
   const low=i%3===0,a=i*2.4,r=low?.45+.35*Math.random():1.3*Math.sqrt(Math.random())
   mp[i*3]=cos(a)*r;mp[i*3+1]=low?.45+.3*Math.random():2.6+1.4*Math.random();mp[i*3+2]=sin(a)*r;mv[i]=low?.35*Math.random():-1.5*Math.random()
  }
 }

 // phase: saglam (yarık açılabilir), kopus (sahne), kutuk (bitti)
 let phase='saglam',w=0,from=0,t=0,sag=0,flow=0,aim=0,high=1.1,shaken=0,shedAt=0,soft=false,swapped=false,pull=null
 const inverse=new T.Matrix4(),v=new T.Vector3(),d=new T.Vector3()
 const dim=k=>{if(k===sag)return;sag=k;lights().torch?.sag(k&&comfort()?k/.6:k)}
 function dress(on){tree.trunk.material=on?skin:bark;for(const o of wood)o.material=on?skin:bark;heart.visible=on}
 function lay(){
  body.updateWorldMatrix(true,false);inverse.copy(body.matrixWorld).invert()
  u.kokInv.value.copy(inverse);c.kokInv.value.copy(inverse)
  for(const k of [u,c]){k.yara.value.set(aim,high,w,swapped?1:0)}
  u.recine.value=flow
 }
 function rest(){body.position.set(0,0,0);body.rotation.set(0,0,0)}
 // Kütük ve kutu görünür, gövde ya çekiliyordur ya da gitmiştir.
 function swap(rising){
  swapped=true
  tree.g.updateWorldMatrix(true,false);s.kokInv.value.copy(tree.g.matrixWorld).invert();s.yara.value.set(aim,TOP,0,0)
  for(const o of [...iron,...tree.thorns])o.visible=false
  for(const o of tree.sacs)o.visible=rising&&o.position.y>high+.15
  for(const o of [tree.trunk,heart,...tree.embed])o.visible=rising
  roots.visible=rising;roots.position.y=high
  stump.visible=tin.visible=true;dirty()
 }
 function finish(){
  phase='kutuk';if(!swapped)swap(false)
  for(const o of [tree.trunk,heart,roots,...tree.embed,...tree.sacs])o.visible=false
  rest();dress(false);heart.visible=false;pull=null;dim(0);dirty()
 }
 function restore(){
  phase='saglam';w=from=flow=t=0;swapped=false;pull?.stop();pull=null;dim(0);rest();dress(false)
  for(const o of [tree.trunk,...tree.embed,...tree.thorns,...tree.sacs,...iron])o.visible=true
  roots.visible=stump.visible=tin.visible=leaves.visible=dust.visible=false;puff=-1;s.recine.value=0;for(const l of fall)l.on=l.s=0;dirty()
 }
 return {
  get open(){return phase==='kutuk'||swapped&&t>1.7},
  get phase(){return phase},
  // Sahne sürerken yakalanıp götürülen oyuncu kütüğü görmez.
  get near(){return !cam||hypot(cam.position.x-tree.x,cam.position.z-tree.z)<6&&cam.position.y<2.6},
  // Makas gövdeye değdi: yarık bakılan yerde başlar. Yarım kalan kesik yerinde sürer.
  grip(){
   if(phase!=='saglam')return
   let a=0,h=1.1
   if(cam){
    cam.getWorldPosition(v);cam.getWorldDirection(d);const x=v.x-tree.x,z=v.z-tree.z
    const A=d.x*d.x+d.z*d.z,B=x*d.x+z*d.z,D=B*B-A*(x*x+z*z-GRIP*GRIP),k=D>0?(-B-Math.sqrt(D))/A:-B/A
    a=atan2(z+d.z*k,x+d.x*k);h=v.y+d.y*k
   }
   if(w<.04||abs(atan2(sin(a-aim),cos(a-aim)))>.9){w=flow=0;aim=a;high=clamp(h,.94,1.4)}
   from=w;shedAt=.3;dress(true);lay()
  },
  fell(){
   if(phase!=='saglam')return
   phase='kopus';t=0;w=max(w,1);soft=comfort();dress(true)
   const at=[tree.x,1.2,tree.z];sound.at('tear',at,{volume:1,near:2});sound.at('kok-cigligi',at,{volume:.9,near:2.4})
   lights().power?.dip(['E'],soft?{low:.03,down:1,hold:.5,up:1.5,deep:true}:{low:.02,down:.6,hold:.4,up:1})
   // Camların ardı da söner: konforda gövdenin gidişi aydınlık pencereye karşı görünmesin.
   lights().power?.dip(['A','B1','B2','B3','B4','B5','B6','C','F'],soft?{low:.1,down:1,hold:.5,up:1.5,deep:true}:{low:.3,down:.6,hold:.35,up:.9})
  },
  // p: dolan pay (0 ile 1). cut: bulmacanın durumu; sahne oynamadan kesilmişse sonuç hemen kurulur.
  update(dt,time,p,cut){
   drift(dt)
   if(cut&&phase==='saglam')finish()
   if(!cut&&phase!=='saglam')restore()
   if(phase==='saglam'){
    if(!w&&!p)return
    const calm=comfort()
    if(p)w=max(w,from+(1-from)*p)
    // Reçine geriden gelir, bırakınca da biraz daha akar.
    flow=min(w*.85,flow+dt*(p?.55:.12))
    shaken+=((p?1:0)-shaken)*min(1,dt*7)
    const k=calm?0:shaken*(.35+.65*w)
    for(const o of tree.embed)o.rotation.set(.0045*k*sin(time*31),.004*k*sin(time*23),.0045*k*sin(time*27+1))
    if(p){for(const o of tree.sacs)o.userData.pulse=max(o.userData.pulse||0,.35*p*(.6+.4*sin(time*13+o.position.y*5)))
     if(p>shedAt){shed(calm?1:3,2.9,.5);shedAt+=.22}}
    lay();return
   }
   if(phase==='kutuk'){
    // Kütük, atışı yavaşlayan bir kalp gibi kanar; sonra durur.
    if(t<16&&swapped){t+=dt;let k=0;for(const [i,at] of [2.3,3.1,4.1,5.4,7.1,9.5].entries())k+=ease((t-at)/(.5+.12*i))/6;s.recine.value=max(s.recine.value,k)}
    return
   }
   t+=dt
   const dark=soft?1:.62,swapAt=soft?1.15:.7
   if(soft)dim(.96*ease(t/dark)*(1-ease((t-1.5)/1.3)))
   else dim(.97*ease((t-.22)/.36)*(1-ease((t-.92)/.42)))
   if(!swapped){
    // Gövde titrer, yarıktan geriye yatar.
    if(!soft){const k=ease(t/.6),n=.011*exp(-t*2.2);w=1+.5*k;body.rotation.set(sin(aim)*-.045*k+n*sin(t*71),0,cos(aim)*.045*k+n*sin(t*83));body.position.y=.03*k}
    flow=min(1,flow+dt*.5)
    if(t>=swapAt){
     w=0;swap(!soft);shed(soft?10:30);if(!soft)burst()
     if(!soft)pull=sound.at('sarmasik-cekil',[tree.x,2.6,tree.z],{volume:.62,near:1.8,rate:1.12})||null
     for(const o of tree.others)o.sacs.forEach(o=>o.userData.pulse=1.2)
    }
   }else if(!soft){
    const y=t-swapAt;body.position.y=.05+.45*y*y+1.12*y*y*y
    body.rotation.set(sin(aim)*-.045+.03*sin(y*9),.5*y*y,cos(aim)*.045+.03*sin(y*7.3))
    pull?.move([tree.x,min(4.4,1.6+body.position.y),tree.z])
   }
   if(!soft&&t<1.1&&cam){const k=.0045*exp(-t*2.6);cam.rotation.x+=k*sin(t*57);cam.rotation.z+=k*sin(t*43)}
   lay()
   if(t>=(soft?2.8:swapAt+1.45)){
    if(!soft){pull?.stop();sound.at('fall',[tree.x,4,tree.z],{volume:.7,near:1.8})}
    finish()
   }
  }}
}
