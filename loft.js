import {looseWheel} from './toy-horse.js'
import * as T from 'three'
import {fittings} from './fittings.js'
import {secateurs} from './puzzle-models.js'
import {specimen} from './graft.js'

// Bahçıvan'ın odası: sahanlıktaki kilitli kapının ardı, B1'in tavanının üstü. Aynı sahnede
// durur ama yalnız gerekince görünür (captive.js). Evin ışıkları döşemenin altındadır; oda
// malzemeleri onları saymaz, yalnız asılı gemici fenerini ve oyuncunun fenerini hesaplar.
export const FLOOR=2.827,ROOM={x:[-3.8,.2],z:[-9.2,-5.33],flat:-7.1,high:2.5,low:1.35}
export const LAMP=[-3.2,1.72,-6.42],BENCH=[-3.78,-3.12,-8.25,-6.25,.86],BED=[-2.35,-.45,-9.12,-8.35,.45]
// Sandalye batıya, tezgâha bakar. Oturan oyuncunun gözü eye yüksekliğindedir.
export const CHAIR={x:-.78,z:-7,yaw:Math.PI/2,eye:1.08,back:.16}
const pi=Math.PI,V=T.Vector3,v=(a,n=3)=>a.map(x=>x.toFixed(n)).join()

// ── Işık ──────────────────────────────────────────────────────────────────────────
const RECTS=[BENCH,BED,[-1.02,-.54,-7.23,-6.77,.46]]
const U={loftLamp:{value:1},loftMan:{value:new T.Vector4()},loftDirt:{value:null}}
const glsl=`
uniform float loftLamp;uniform vec4 loftMan;uniform sampler2D loftDirt;
// Fenerin önündekiler: tezgâh, yatak ve sandalyenin üst yüzü ile Bahçıvan'ın gövdesi.
float loftSlab(vec3 p,vec3 l,vec4 r,float y){
 if(p.y>y-.012)return 1.;
 float t=(y-p.y)/(l.y-p.y),blur=.016+.09*(y-p.y);vec2 q=mix(p,l,t).xz;
 float in_=min(min(q.x-r.x,r.y-q.x),min(q.y-r.z,r.w-q.y));
 return 1.-.93*smoothstep(-blur,blur,in_);
}
float loftShade(vec3 p,vec3 l){
 float s=1.;
 ${RECTS.map(r=>`s*=loftSlab(p,l,vec4(${v(r.slice(0,4))}),${r[4].toFixed(3)});`).join('\n ')}
 if(loftMan.z>.01){
  vec2 d=l.xz-p.xz;float t=clamp(dot(loftMan.xy-p.xz,d)/max(.0001,dot(d,d)),0.,1.);vec3 q=mix(p,l,t);
  float w=mix(.24,.105,smoothstep(1.52,1.68,q.y)),blur=.03+.13*distance(p.xz,q.xz);
  s*=1.-.9*loftMan.z*smoothstep(loftMan.w+.03,loftMan.w-.05,q.y)*smoothstep(w+blur,w-blur*.6,distance(q.xz,loftMan.xy));
 }
 return s;
}`
// wet: duvar ve döşemede dünya konumundan okunan is ve nem. soft: kâğıt, kumaş gibi arkasını da geçiren yüzey.
export function loftLit(m,{wet=0}={}){
 const n=m.clone();n.userData={...m.userData,mains:false,cell:'U',loft:true};if(n.envMap)n.envMapIntensity*=.3
 const wired=m.customProgramCacheKey().endsWith('elektrik'),base=wired?()=>{}:m.onBeforeCompile,key=wired?'':m.customProgramCacheKey()
 n.onBeforeCompile=function(sh,r){
  base.call(n,sh,r);Object.assign(sh.uniforms,U)
  const own=T.ShaderChunk.lights_fragment_begin.replace(/\( NUM_(POINT|DIR|SUN|RECT_AREA|HEMI)_LIGHTS > 0 \)/g,'( 0 > 1 )')
   .replace('getSpotLightInfo( spotLight, geometryPosition, directLight );','getSpotLightInfo( spotLight, geometryPosition, directLight );if(abs(spotLight.decay-1.91)>.005){directLight.color=vec3(0.);directLight.visible=false;}')
  sh.fragmentShader=glsl+'\n'+sh.fragmentShader
   .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    vec3 loftP=cameraPosition-vViewPosition*mat3(viewMatrix)-vec3(0.,${FLOOR},0.);`)
   .replace('#include <map_fragment>',`#include <map_fragment>
    ${wet?`{vec2 q=(loftP.xz+loftP.y*vec2(.63,-.88))*.41;float a=texture2D(loftDirt,q).r,b=texture2D(loftDirt,q*.37+.2).g;
     diffuseColor.rgb*=1.-${wet.toFixed(2)}*smoothstep(.34,.04,a*b*2.6);
     diffuseColor.rgb*=mix(vec3(1.),vec3(.5,.46,.38),${wet.toFixed(2)}*smoothstep(.75,.0,loftP.y+b*.9));}`:''}`)
   .replace('#include <lights_fragment_begin>',own+`
    {
     vec3 at=vec3(${v(LAMP)}),L=at-loftP;float d2=dot(L,L);
     IncidentLight lamp;lamp.direction=normalize(mat3(viewMatrix)*L);lamp.visible=true;
     // Fenerin deposu altını, kapağı üstünü keser.
     float up=L.y/sqrt(d2),cage=(1.-.8*smoothstep(.86,.97,up))*(1.-.75*smoothstep(-.8,-.95,up));
     lamp.color=vec3(7.6,4.35,1.9)*loftLamp*cage*loftShade(loftP,at)/(.22+d2);
     RE_Direct(lamp,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    }
    #if defined( RE_IndirectDiffuse )
    {
     float a=min(loftP.x-(${ROOM.x[0].toFixed(2)}),${ROOM.x[1].toFixed(2)}-loftP.x),b=min(loftP.z-(${ROOM.z[0].toFixed(2)}),${ROOM.z[1].toFixed(2)}-loftP.z);
     float roof=min(${ROOM.high.toFixed(2)},${ROOM.high.toFixed(2)}+(loftP.z-(${ROOM.flat.toFixed(2)}))*${((ROOM.high-ROOM.low)/(ROOM.flat-ROOM.z[0])).toFixed(3)});
     float c=min(loftP.y,roof-loftP.y),lo=min(a,b),hi=max(a,b),seam=max(lo,min(hi,c));
     vec3 nw=normalize(normal*mat3(viewMatrix));
     irradiance+=vec3(.62,.37,.19)*(.62+.38*nw.y*-.4+.2*dot(nw,normalize(vec3(${v(LAMP)})-loftP)))*loftLamp*(.3+.7*smoothstep(-.03,.62,seam))*(.5+.5*loftShade(loftP,vec3(${v(LAMP)})));
     irradiance+=vec3(.012,.017,.022);
    }
    #endif`)
 }
 n.customProgramCacheKey=()=>key+'|cati'+wet.toFixed(2)
 return n
}

// ── Kâğıtlar ──────────────────────────────────────────────────────────────────────
const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw?.(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const dice=s=>()=>(s=s*48271%2147483647)/2147483647
function aged(c,w,h,r,tone='#cbb88e'){
 c.fillStyle=tone;c.fillRect(0,0,w,h)
 for(let i=0;i<1500;i++){c.fillStyle=i%2?'#7d633816':'#efe3c01c';c.fillRect(r()*w,r()*h,1+r()*14,1+r()*2)}
 for(let i=0;i<26;i++){const x=r()*w,y=r()*h,q=8+r()**3*90,g=c.createRadialGradient(x,y,0,x,y,q);g.addColorStop(0,'#7a562a2e');g.addColorStop(.8,'#7a562a18');g.addColorStop(1,'#7a562a00');c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)}
 for(const [a,b,x,y,z,q] of [[0,0,0,0,40,0],[w,0,w-40,0,40,0],[0,0,0,0,0,40],[0,h,0,h-40,0,40]]){const g=c.createLinearGradient(x&&!q?w:0,q?(y?h:0):0,x&&!q?w-46:z&&!q?46:0,q?(y?h-46:46):0);g.addColorStop(0,'#5d43204a');g.addColorStop(1,'#5d432000');c.fillStyle=g;c.fillRect(0,0,w,h)}
}
// Kurutulmuş dal: gövdedeki soluk kesik yüzleri sayılır, her birinin yanında kırmızı kalem izi vardır.
export const SHEET=[640,900]
export function herbarium(c,mark,cuts,seed=1){
 const [w,h]=SHEET,r=dice(seed*7919+mark.length*131+3);c.save();c.lineJoin=c.lineCap='round';aged(c,w,h,r)
 const at=t=>{const y=770-t*650;return [306+34*Math.sin(t*2.6+seed%5)-20*t,y]}
 const lean=t=>{const [a,b]=at(t-.01),[p,q]=at(t+.01);return Math.atan2(p-a,b-q)}
 const stroke=(pts,l,col)=>{c.strokeStyle=col;c.lineWidth=l;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()}
 // Kurumuş yaprak: ucu sivri, orta damarlı, kenarı yer yer kırık.
 function leaf(x,y,a,l,b,col='#5c5530'){
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle=col;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(b,-l*.25,b*.9,-l*.7,0,-l);c.bezierCurveTo(-b*.8,-l*.72,-b,-l*.22,0,0);c.fill()
  c.strokeStyle='#2f2a1688';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(0,-l*.94);for(let i=1;i<5;i++)for(const k of [-1,1]){c.moveTo(0,-l*i*.17);c.lineTo(k*b*.52,-l*(i*.17+.13))}c.stroke()
  c.fillStyle='#cbb88e';if(r()<.45){c.beginPath();c.arc(b*.45*(r()<.5?1:-1),-l*(.35+.3*r()),4+r()*5,0,7);c.fill()}c.restore()
 }
 c.shadowColor='#3a281066';c.shadowBlur=7;c.shadowOffsetX=3;c.shadowOffsetY=5
 const stem=Array.from({length:50},(_,i)=>at(i/49))
 for(let i=0;i<49;i++)stroke([stem[i],stem[i+1]],15-8*i/49,'#4b3a22')
 c.shadowColor='transparent';for(const o of [-3,2])stroke(stem.map(([x,y])=>[x+o,y]),1.4,o<0?'#7c653f':'#2c2113')
 // Tepe ve dip: bitkinin kendisi. Kesiklerle karışmasın diye aradaki bölüm çıplak kalır.
 const [tx,ty]=at(1),[ux,uy]=at(.93),dark={flower:'#5b4a33',thorn:'#4a3c25',leaf:'#565229',berry:'#4f4a2a'}[mark]
 if(mark==='flower'){
  for(const [x,y,s] of [[tx,ty-18,62],[tx-92,ty+44,44],[tx+88,ty+30,48]]){
   stroke([[ux,uy],[(x+ux)/2,(y+uy)/2-8],[x,y]],5,'#4b3a22')
   for(let i=0;i<9;i++)leaf(x,y,i*pi*2/9+r()*.3,s*(.8+.3*r()),s*.23,i%2?'#7a4f52':'#694148')
   c.fillStyle='#8a6a2c';c.beginPath();c.arc(x,y,s*.23,0,7);c.fill();for(let i=0;i<26;i++){c.fillStyle='#3c2a12';c.fillRect(x-s*.2+r()*s*.4,y-s*.2+r()*s*.4,2,2)}
  }
  leaf(...at(.03),-1.9,96,22,dark);leaf(...at(.05),1.8,88,20,dark)
 }else if(mark==='thorn'){
  for(let i=0;i<13;i++){const t=.86+i*.012,[x,y]=at(t),k=i%2?1:-1;c.fillStyle='#2b1d10';c.beginPath();c.moveTo(x,y-7);c.lineTo(x+k*44,y-26-r()*10);c.lineTo(x,y+7);c.fill()}
  for(const [x,y,a] of [[tx,ty,-.2],[tx-4,ty+16,-1.1],[tx+4,ty+14,.9]]){stroke([[x,y],[x+Math.sin(a)*70,y-Math.cos(a)*70]],6,'#4b3a22');for(let i=1;i<4;i++){const px=x+Math.sin(a)*i*20,py=y-Math.cos(a)*i*20;c.fillStyle='#2b1d10';for(const k of [-1,1]){c.beginPath();c.moveTo(px-Math.sin(a)*5,py+Math.cos(a)*5);c.lineTo(px+k*Math.cos(a)*24,py+k*Math.sin(a)*24-9);c.lineTo(px+Math.sin(a)*5,py-Math.cos(a)*5);c.fill()}}}
  leaf(...at(.03),-1.7,60,15,dark);leaf(...at(.04),1.7,52,14,dark)
 }else if(mark==='leaf'){
  for(const [t,a,l] of [[.97,-.1,104],[.95,-1,128],[.95,.95,122],[.89,-1.6,120],[.89,1.55,126]])leaf(...at(t),a,l,l*.3,dark)
  leaf(...at(.03),-1.7,110,34,dark);leaf(...at(.05),1.75,104,30,dark)
 }else{
  for(const [dx,dy] of [[-86,20],[-52,-34],[0,-52],[56,-30],[92,26],[-28,28],[34,30]]){
   stroke([[ux,uy],[ux+dx*.6,uy+dy*.5-30],[tx+dx,ty+dy]],4,'#4b3a22');c.fillStyle='#431a18';c.beginPath();c.arc(tx+dx,ty+dy,19+r()*4,0,7);c.fill();c.fillStyle='#8a4a3c';c.beginPath();c.arc(tx+dx-6,ty+dy-7,4,0,7);c.fill()}
  leaf(...at(.03),-1.8,84,25,dark);leaf(...at(.05),1.8,78,23,dark)
 }
 // Kesikler: iki yana sırayla, eşit aralıkla.
 for(let i=0;i<cuts;i++){
  const t=.13+.63*(cuts>1?i/(cuts-1):.5),[x,y]=at(t),k=i%2?1:-1,a=lean(t)+k*.95,l=50+6*r(),ex=x+Math.sin(a)*l,ey=y-Math.cos(a)*l
  c.shadowColor='#3a281066';c.shadowBlur=5;c.shadowOffsetX=2;c.shadowOffsetY=4;stroke([[x,y],[ex,ey]],17,'#4f3d24');c.shadowColor='transparent';stroke([[x,y-4],[ex,ey-4]],2,'#7c653f')
  c.save();c.translate(ex,ey);c.rotate(a);c.fillStyle='#f1e3b6';c.strokeStyle='#5d4424';c.lineWidth=3;c.beginPath();c.ellipse(0,0,13,8.5,0,0,7);c.fill();c.stroke();c.strokeStyle='#b18f58';c.lineWidth=1.6;c.beginPath();c.ellipse(0,0,6,3.6,0,0,7);c.stroke();c.restore()
  // Kurşun değil, kırmızı kalem: kesen saymış.
  const m=ex+k*30;c.globalAlpha=.86;stroke([[m-5+r()*4,ey+17],[m+4+r()*4,ey-19]],4.6,'#a32d1d');c.globalAlpha=1
 }
 // Gövdeyi tutan kâğıt şeritler
 for(const t of [.085,.88]){const [x,y]=at(t);c.save();c.translate(x,y);c.rotate(.12-.2*t);c.fillStyle='#e6d9b4e8';c.fillRect(-46,-9,92,18);c.strokeStyle='#8c744855';c.lineWidth=1.5;c.strokeRect(-46,-9,92,18);c.restore()}
 // Künye: dolaptaki işaretin aynısı
 c.fillStyle='#e4d7b2';c.fillRect(424,704,180,158);c.strokeStyle='#6b4f2a';c.lineWidth=2.5;c.strokeRect(424,704,180,158);c.strokeRect(430,710,168,146)
 specimen(c,mark,514,772,96,'#2c1d12','#e4d7b2');c.fillStyle='#3b2a1a';c.textAlign='center';c.font='italic 21px "Segoe Print", Georgia';c.fillText('Sayıldı.  B.',514,846)
 c.restore()
}
// Altı salonun fotoğraflarından kesilenler. Boşluk soldan dördüncü sıradadır.
const PEOPLE=[[97,62,72],[211,87,57],[327,59,62],[455,93,60],[552,112,57],[648,148,56]]
function people(portrait){
 const t=canvas(960,480)
 portrait.then(img=>{
  const c=t.image.getContext('2d')
  PEOPLE.forEach(([x,y,w],i)=>{
   const p=new Path2D();c.save();c.translate(i*160+80-x,-60)
   if(i===3)p.addPath(new Path2D('M393 540 L389 443 395 331 384 219 414 178 409 135 428 99 474 93 499 126 496 180 518 220 510 335 516 475 510 540Z'))
   else for(const [a,b] of [[-.96,540],[-1,344],[-1.03,y+100],[-.5,y+67],[-.54,y+29],[-.25,y],[.28,y-1],[.53,y+24],[.48,y+69],[1,y+101],[.96,366],[1,540]])p.lineTo(x+a*w,b)
   p.closePath();c.save();c.clip(p);c.drawImage(img,0,0);c.fillStyle='#4a2f1220';c.fillRect(0,0,720,540);c.restore()
   c.strokeStyle='#e6d6b0';c.lineWidth=4;c.stroke(p);c.restore()
  });t.needsUpdate=true})
 return t
}

// ── Oda ───────────────────────────────────────────────────────────────────────────
export function loft({scene,layout,parts}){
 const house=layout.service,{surfaces}=parts,k={...house},{box,place,add,ball,tube,torus,mat,contact,tiles}=k
 const S=(k.fit=fittings(k)).S,{lathe,rod,screw,plank,block,plate,put,skin}=k.fit
 const root=new T.Group(),door=new T.Group();root.name='Çatı odası';door.name='Üst kapının iç yüzü'
 U.loftDirt.value=surfaces.ceil.map
 const tone=(m,color,tile,o={})=>{const n=m.clone();n.color.set(color);n.userData={};Object.assign(n,o);tiles.set(n,tile);return n}
 const wall=tone(surfaces.wall,0xc9bfa8,2.7),floor=tone(surfaces.floor,0xa48c70,3.1),boards=tone(surfaces.trim,0x7d6650,1.7),beam=tone(surfaces.oak,0x77593d,1.5),oak=tone(surfaces.oak,0xada395,1.9),trim=tone(surfaces.trim,0x9b9080,1.6)
 const wood=tone(surfaces.trim,0xa98a66,1.15),old=tone(surfaces.oak,0x8c6b4a,1.2),bark=tone(surfaces.bark,0x9c7a56,.5)
 const cloth=(color,map=k.cloth.map,rep)=>mat(color,.96,{map,bumpMap:map,bumpScale:.005,side:T.DoubleSide,...rep})
 const wool=cloth(0x6a6a52),card=mat(0x75684c,.97),linen=mat(0x81775f,.97,{side:T.DoubleSide,roughnessMap:surfaces.wall.roughnessMap}),sack=cloth(0x8b744e),ticking=mat(0xffffff,.95,{map:canvas(256,256,(c,w,h)=>{
  c.fillStyle='#b9ad92';c.fillRect(0,0,w,h);for(let x=0;x<w;x+=32){c.fillStyle='#4d5563';c.fillRect(x,0,7,h);c.fillRect(x+12,0,2,h)}const r=dice(77);for(let i=0;i<3000;i++){c.fillStyle=i%2?'#3a2f1f18':'#fff4d714';c.fillRect(r()*w,r()*h,1+r()*3,1+r()*3)}})})
 ticking.map.wrapS=ticking.map.wrapT=T.RepeatWrapping;tiles.set(ticking,.62)
 const dry=[0x4b4729,0x523628,0x5f5333].map(c=>mat(c,.95,{side:T.DoubleSide})),clay=skin(0x8a4c31,{rust:.1,under:0x4d3526,rough:.9,metal:0,env:0,size:.4,bump:.5}),cordM=mat(0x8f7448,.95)
 const leather=tone(surfaces.leather,0x6d5038,.4),glove=tone(surfaces.leather,0x4a3827,.16),coat=cloth(0x4a5046),apron=cloth(0x8d7c5c),chairWood=tone(surfaces.trim,0x8d6f50,.9),splinter=mat(0xc9a56e,.9),iron=skin(0x3b3a36,{rust:.42,rough:.6,metal:.35,env:.2,size:.4})
 const flame=new T.MeshBasicMaterial({color:new T.Color(9,4.6,1.5)}),glass=new T.MeshStandardMaterial({color:0xffc27a,roughness:.12,transparent:true,opacity:.2,depthWrite:false,emissive:0xff9a42,emissiveIntensity:.9})
 flame.userData.mains=false
 // Bükümlü ip: üç kollu, aralarında koyu yiv
 const ropeMap=canvas(64,64,(c,w,h)=>{const r=dice(12);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=((x+y)%32)/32,b=.45+.55*Math.sin(t*pi)**.7*(.82+.3*r());c.fillStyle=`rgb(${168*b|0},${134*b|0},${84*b|0})`;c.fillRect(x,y,1,1)}});ropeMap.wrapS=ropeMap.wrapT=T.RepeatWrapping
 const rope=mat(0xffffff,.96,{map:ropeMap,bumpMap:ropeMap,bumpScale:.6})
 const paper=map=>mat(0xb3a991,.96,{map,side:T.DoubleSide})
 const room=fn=>k.start(()=>place(0,0,0,fn,FLOOR))
 // Izgara yüzey: kumaş ve kâğıt. f(u,v) 0-1 → [x,y,z]
 function sheet(m,nu,nv,f,su=1,sv=1){
  const g=new T.PlaneGeometry(1,1,nu,nv),a=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<a.count;i++){const s=uv.getX(i),t=uv.getY(i);a.setXYZ(i,...f(s,t));uv.setXY(i,s*su,t*sv)}
  g.computeVertexNormals();add(g,m);return g
 }
 const [x0,x1]=ROOM.x,[z0,z1]=ROOM.z,H=ROOM.high,cx=-2.84,W=.88,D=2.06,mid=(x0+x1)/2,wide=x1-x0
 const fall=(H-ROOM.low)/(ROOM.flat-z0),tilt=Math.atan(fall),roof=z=>z>ROOM.flat?H:H-(ROOM.flat-z)*fall

 room(()=>{
  // Döşeme, duvarlar, eğimli çatı tahtaları
  box(floor,mid,-.03,(z0+z1)/2,wide,.06,z1-z0);box(trim,cx,.004,-5.18,W+.02,.012,.31)
  box(wall,x0-.05,H/2,(z0+z1)/2,.1,H,z1-z0);box(wall,x1+.05,H/2,(z0+z1)/2,.1,H,z1-z0);box(wall,mid,ROOM.low/2+.06,z0-.05,wide,ROOM.low+.12,.1)
  const g0=cx-W/2-.036,g1=cx+W/2+.036
  box(wall,(x0+g0)/2,H/2,z1+.05,g0-x0,H,.1);box(wall,(g1+x1)/2,H/2,z1+.05,x1-g1,H,.1);box(wall,cx,(H+D+.036)/2,z1+.05,g1-g0,H-D-.036,.1)
  // Tahta aralarından gök görünmesin.
  box(S.dark,mid,H+.045,(ROOM.flat+z1)/2,wide,.03,z1-ROOM.flat+.1)
  const run=(z,len,y,rx)=>{box(S.dark,mid,y+.03*Math.cos(rx),z-.03*Math.sin(-rx),wide,.02,len,0,0,rx);for(let i=0;i<17;i++)box(boards,x0+(i+.5)*wide/17,y+(i%3)*.002,z,wide/17-.004,.022,len,0,0,rx)}
  run((ROOM.flat+z1)/2,z1-ROOM.flat+.04,H+.011,0)
  const len=Math.hypot(ROOM.flat-z0,H-ROOM.low),mz=(ROOM.flat+z0)/2,my=(H+ROOM.low)/2;run(mz,len+.06,my+.012,-tilt)
  // Kirişler ve sırtlarının oturduğu mertek
  for(const x of [-3.3,-2.3,-1.3,-.3]){plank2(beam,x,H-.055,(ROOM.flat+z1)/2,.085,.11,z1-ROOM.flat);plank2(beam,x,my-.055,mz,.085,.11,len+.03,-tilt)}
  box(beam,mid,H-.15,ROOM.flat,wide,.13,.12)
  function plank2(m,x,y,z,w,h,d,rx=0){plank(m,x,y,z,w,h,d,{rx,c:.008,size:1.4})}
  // Süpürgelik ve kapının iç pervazı
  for(const [a,b] of [[x0,g0-.1],[g1+.1,x1]])box(trim,(a+b)/2,.07,z1-.012,b-a,.14,.024)
  box(trim,x1-.012,.07,(z0+z1)/2,.024,.14,z1-z0);box(trim,x0+.012,.07,(z0+z1)/2,.024,.14,z1-z0);box(trim,mid,.07,z0+.012,wide,.14,.024)
  for(const s of [-1,1]){box(oak,cx+s*(W/2+.0175),D/2,-5.187,.037,D,.334);box(S.dark,cx+s*(W/2-.004),D/2,-5.1,.02,D,.03);plank(trim,cx+s*(W/2+.085),D/2+.04,z1-.016,.11,D+.08,.032,{c:.006});}
  box(oak,cx,D+.0175,-5.187,W+.07,.037,.334);box(S.dark,cx,D-.004,-5.1,W,.02,.03);box(trim,cx,.012,-5.1,W,.025,.03);plank(trim,cx,D+.12,z1-.018,W+.34,.12,.036,{c:.006})

  // Tezgâh: dört kalın tahta, kaba ayaklar, alt raf
  const [bx0,bx1,bz0,bz1,by]=BENCH,bm=(bz0+bz1)/2,bl=bz1-bz0
  for(let i=0;i<4;i++)plank(wood,bx0+.082+i*.165,by-.026,bm,.162,.052,bl-.01*(i%2),{c:.006,size:1.5,seed:i*3.1})
  for(const x of [bx0+.07,bx1-.07])for(const z of [bz0+.1,bz1-.1]){plank(old,x,(by-.05)/2,z,.085,by-.05,.085,{c:.006});contact(x,z,.26,.26)}
  for(const z of [bz0+.1,bz1-.1])plank(old,(bx0+bx1)/2,.24,z,.5,.07,.045,{});plank(old,bx1-.05,by-.1,bm,.03,.1,bl-.12,{})
  for(let i=0;i<3;i++)plank(old,bx0+.13+i*.19,.29,bm,.18,.022,bl-.14,{seed:i*5.3})
  // Kesilen dalların suyu tezgâhı lekelemiş
  k.fit.stain(c=>{const r=dice(31);for(let i=0;i<46;i++){const x=20+r()*216,y=20+r()*216,q=6+r()**2*46,g=c.createRadialGradient(x,y,0,x,y,q);g.addColorStop(0,'#1c170b70');g.addColorStop(.75,'#1c170b48');g.addColorStop(1,'#1c170b00');c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)}},.6,1.5,[(bx0+bx1)/2,by+.0015,-7.2],{rx:-pi/2})
  // Pres: iki ızgara tahta, arası karton ve bitki dolu, iki kayışla gerilmiş
  const press=(x,y,z,a,n)=>place(x,z,a,()=>{
   for(const y of [.012,.04+n*.011])for(let i=0;i<4;i++){plank(wood,-.135+i*.09,y,0,.05,.012,.44,{seed:i+y});if(i<3)plank(wood,0,y+.011,-.15+i*.15,.34,.01,.045,{seed:i*2+y})}
   for(let i=0;i<n;i++)box(i%3?card:sack,.004*Math.sin(i*5),.03+i*.011,.004*Math.cos(i*3),.325+.008*Math.sin(i*2.3),.0085,.42+.01*Math.sin(i))
   for(const s of [-.12,.12]){const t=.066+n*.011,r=[[-.188,.004,s],[-.188,t,s],[.188,t,s],[.188,.004,s]];for(let i=0;i<3;i++){const [a,b]=[r[i],r[i+1]];box(leather,(a[0]+b[0])/2,(a[1]+b[1])/2,s,Math.abs(a[0]-b[0])+.005,Math.abs(a[1]-b[1])+.005,.026)}block(S.brass,.03,t+.004,s,.034,.005,.036,.001)}
  },y)
  press(-3.5,by,-8.03,.06,9);press(-3.36,.301,-7.85,.2,14);press(-3.42,.301,-6.9,-.1,6)
  // Tezgâhın üstü: kavanozlar, saksılar, sicim, defter, yeni kesilmiş dallar
  k.jar(-3.68,by,-6.42,1);k.jar(-3.66,by,-6.6,.86);k.jar(-3.7,by,-6.76,1.1)
  const pot=(x,y,z,r,rx=0)=>lathe(clay,[x,y,z],rx?[0,.12,1]:[0,1,0],[[0,0],[r*.66,0],[r*.94,r*1.4],[r*1.06,r*1.4],[r*1.06,r*1.72],[r*.92,r*1.72],[r*.86,r*1.3],[r*.6,r*.12],[0,r*.12]],30)
  pot(-3.64,by,-7.78,.062);pot(-3.64,by+.045,-7.78,.062);pot(-3.52,.301,-7.4,.085);pot(-3.3,.301,-7.36,.07,1)
  for(let i=0;i<11;i++)add(new T.TorusGeometry(.03,.0052,6,22),cordM,-3.3,by+.034,-6.48,pi/2+i*.29,i*.57)
  place(-3.33,-6.72,.4,()=>{box(leather,0,.012,0,.17,.022,.23);box(card,.003,.0125,0,.166,.016,.224);box(leather,0,.0245,0,.17,.003,.23)},by)
  const twig=(x,y,z,a,l,m=0)=>{const b=[x+Math.cos(a)*l,y+.012,z+Math.sin(a)*l];tube(bark,[[x,y+.008,z],[(x+b[0])/2,y+.02,(z+b[2])/2+.012],b],.0042,8);for(let i=1;i<6;i++)foliage(m,x+(b[0]-x)*i/6,y+.014,z+(b[2]-z)*i/6,a+(i%2?1:-1)*.9,.05,.25*(i%2?1:-1))}
  function foliage(m,x,y,z,a,l,up){
   // Ortadan katlı yaprak: sivri uç, karnı dibe yakın
   const c=Math.cos(a),s=Math.sin(a),p=(u,w,h)=>[x+c*u*l-s*w*l,y+h*l,z+s*u*l+c*w*l],P=[[0,0],[.2,.13],[.45,.17],[.74,.1],[1,0]],pos=[]
   for(let i=1;i<5;i++)for(const e of [-1,1]){const [u,w]=P[i-1],[q,b]=P[i],h=t=>up*t-.18*t*t,A=p(u,0,h(u)),B=p(q,0,h(q)),C=p(q,e*b,h(q)+b*.55),D=p(u,e*w,h(u)+w*.55);pos.push(...A,...B,...C,...A,...C,...D)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.computeVertexNormals();add(g,dry[m])}
  {const r=dice(5);for(let i=0;i<15;i++)twig(-3.5+.24*r(),by,-7.32+.6*r(),r()*6.3,.12+.12*r(),i%3)
   // Yere düşenler
   for(let i=0;i<70;i++){const x=-3.05+r()*2.6,z=-8.2+r()*2.7;foliage(i%3,x,.004,z,r()*6.3,.03+.035*r(),.12*r())}
   for(let i=0;i<9;i++)twig(-2.95+r()*.8,0,-7.9+r()*1.5,r()*6.3,.08+.1*r(),i%3)}
  // Duvardaki askı: testere, budama kancası, çit makası, mala
  plank(old,x0+.018,1.66,-7.62,.03,.09,1.22,{});const peg=z=>rod(old,[x0+.03,1.665,z],[x0+.1,1.685,z],.008,8)
  for(const z of [-7.15,-7.42,-7.68,-7.76,-8.05])peg(z)
  const hang=(z,fn)=>place(x0+.062,z,pi/2,fn,1.655),shape=pts=>{const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s}
  hang(-7.15,()=>{const t=[[-.028,-.12],[.03,-.12]];for(let i=0;i<=24;i++)t.push([.034-.0009*i+(i%2?.006:0),-.13-i*.0145]);t.push([-.006,-.485]);plate(S.steel,shape(t),.0016,[0,0,0],{bevel:0})
   const h=new T.Shape();h.moveTo(-.036,-.135);h.bezierCurveTo(-.05,-.06,-.04,.02,0,.022);h.bezierCurveTo(.045,.02,.052,-.06,.038,-.135);h.closePath();const o=new T.Path();o.absellipse(.002,-.055,.018,.042,0,2*pi);h.holes.push(o);plate(wood,h,.02,[0,0,.002],{bevel:.004})})
  hang(-7.42,()=>{const b=new T.Shape();b.moveTo(-.016,-.2);b.lineTo(.018,-.2);b.bezierCurveTo(.04,-.29,.05,-.36,.012,-.43);b.bezierCurveTo(-.02,-.475,-.075,-.465,-.09,-.42);b.bezierCurveTo(-.05,-.43,-.026,-.41,-.022,-.36);b.bezierCurveTo(-.02,-.3,-.014,-.25,-.016,-.2);plate(S.tool,b,.004,[0,0,0],{bevel:.0014});lathe(wood,[0,-.21,0],[0,1,0],[[.012,0],[.015,.02],[.013,.08],[.017,.17],[.014,.2],[0,.205]],14)})
  hang(-7.72,()=>{for(const s of [-1,1]){const b=shape([[s*.004,-.2],[s*.03,-.2],[s*.022,-.32],[s*.003,-.46]]);plate(S.steel,b,.004,[0,0,s*.003],{bevel:.001});rod(wood,[s*.016,-.2,0],[s*.04,.02,0],.011,10)}k.fit.bolt([0,-.21,.006],[0,0,1],.008)})
  hang(-8.05,()=>{const b=new T.Shape();b.moveTo(-.034,-.16);b.quadraticCurveTo(-.04,-.24,0,-.3);b.quadraticCurveTo(.04,-.24,.034,-.16);b.closePath();plate(S.tool,b,.0025,[0,0,.012],{bevel:.0008});rod(S.tool,[0,-.165,.012],[0,-.1,0],.005,8);lathe(wood,[0,-.1,0],[0,1,0],[[.01,0],[.015,.02],[.013,.07],[.016,.1],[0,.112]],14)})

  // Gemici feneri: depo, kafes, cam, alev. Kirişten inen telde asılı.
  place(LAMP[0],LAMP[2],.5,()=>{
   lathe(S.red,[0,-.115,0],[0,1,0],[[0,0],[.062,0],[.07,.008],[.07,.032],[.056,.046],[.034,.052],[.03,.066],[0,.066]],34)
   lathe(S.steel,[0,.075,0],[0,1,0],[[.042,0],[.044,.006],[.03,.024],[.03,.04],[.046,.046],[.036,.062],[.012,.072],[0,.073]],30)
   lathe(glass,[0,-.048,0],[0,1,0],[[.028,0],[.044,.03],[.049,.06],[.043,.095],[.032,.122]],30)
   for(const s of [-1,1]){tube(S.steel,[[s*.062,-.085,0],[s*.079,-.05,0],[s*.079,.05,0],[s*.05,.098,0],[s*.02,.112,0]],.0055,20);tube(S.bolt,[[0,-.03,s*.052],[s*.036,-.012,s*.04],[s*.054,.0,0],[s*.036,-.012,-s*.04],[0,-.03,-s*.052]],.0014,18)}
   tube(S.bolt,[[-.079,.03,0],[-.07,.13,0],[0,.185,0],[.07,.13,0],[.079,.03,0]],.0022,24)
   add(new T.SphereGeometry(1,14,12).scale(.0085,.024,.0085),flame,0,-.018,0);lathe(S.brass,[0,-.062,0],[0,1,0],[[.018,0],[.02,.01],[.009,.022],[0,.022]],16)
   rod(S.bolt,[0,.184,0],[0,H-.11-LAMP[1],0],.0014,6)
  },LAMP[1])

  // Karyola: dar, demir, çökmüş şilte
  const [ex0,ex1,ez0,ez1,ey]=BED,em=(ez0+ez1)/2,L=ex1-ex0
  for(const [x,h] of [[ex0,.98],[ex1,.72]]){for(const z of [ez0+.02,ez1-.02]){rod(iron,[x,0,z],[x,h,z],.016,12);ball(iron,x,h+.012,z,.022);contact(x,z,.17,.17)}
   for(const y of [h-.05,.33])rod(iron,[x,y,ez0+.02],[x,y,ez1-.02],.011,10);for(let i=1;i<6;i++)rod(iron,[x,.33,ez0+i*(ez1-ez0)/6],[x,h-.05,ez0+i*(ez1-ez0)/6],.006,8)}
  for(const z of [ez0+.03,ez1-.03])block(iron,(ex0+ex1)/2,.33,z,L,.042,.006,.001);for(let i=0;i<13;i++)rod(S.bolt,[ex0+.08+i*L/13,.325-.012*Math.sin(i/12*pi),ez0+.03],[ex0+.08+i*L/13,.325-.012*Math.sin(i/12*pi),ez1-.03],.0026,5)
  k.round(ticking,(ex0+ex1)/2,.395,em,L-.05,.105,ez1-ez0-.05,.04)
  {const n=(x,z)=>.468+.006*Math.sin(x*5+z*3)
   sheet(wool,46,34,(s,t)=>{const x=ex0+.62+s*(L-.66),q=t*.87,hang=Math.max(0,q-.72),z=ez0+.05+Math.min(q,.72+.012),f=.012*Math.sin(x*19+q*5)+.008*Math.sin(x*37-q*9)
    return hang?[x+.02*Math.sin(q*9),n(x,z)+.012-hang,ez1+.012+.4*f*Math.min(1,hang*9)+.018*Math.sin(x*8)*hang*3]:[x,n(x,z)+.016+f*.6+.02*Math.exp(-(((q-.4)/.09)**2))*Math.sin(x*4),z]},2.6,2)
   sheet(linen,30,24,(s,t)=>{const a=(s-.5)*2,b=(t-.5)*2,e=(1-a**6)*(1-b**6);return [ex0+.3+a*.22,.46+.095*Math.max(0,e)**.42*(1-.32*Math.exp(-((a*2)**2+(b*1.6)**2)))+.004*Math.sin(a*14+b*9),em+b*.3]},.5,.6)}

  // Oyuncunun sandalyesi: kolçaklı, sağ kolun ucu kırık
  place(CHAIR.x,CHAIR.z,0,()=>{
   const q=(x,y,z,w,h,d,o={})=>plank(chairWood,x,y,z,w,h,d,{c:.005,size:.9,...o})
   q(0,.445,0,.47,.034,.45);for(const s of [-1,1]){q(-.2,.365,s*.2,.042,.73,.042);q(.22,.52,s*.2,.042,1.04,.042,{rz:-.06});q(0,.39,s*.2,.4,.06,.024);q(0,.18,s*.2,.4,.03,.024);contact(-.2,s*.2,.15,.15);contact(.2,s*.2,.15,.15)}
   for(const y of [.66,.82,.97])q(.235+(y-.6)*.06,y,0,.018,.075,.4);q(-.2,.39,0,.024,.06,.4);q(.2,.39,0,.024,.06,.4);q(0,.18,0,.024,.03,.4)
   q(-.03,.735,.2+.005,.5,.028,.062);q(.0,.735,-.205,.42,.028,.062)
   // Kırık uç: lifler boyunca yarılmış, bir çivi açıkta
   for(let i=0;i<9;i++){const w=.0066,z=-.2325+i*.0069,l=.035+.055*Math.abs(Math.sin(i*2.7+1));add(new T.ConeGeometry(w*.78,l,4).scale(1,1,1.3),i%3?splinter:chairWood,-.21-l/2,.731+.006*Math.sin(i*5),z,0,0,pi/2)}
   lathe(S.steel,[-.2,.744,-.215],[-1,.12,0],[[.0021,0],[.0021,.048],[0,.056]],8)
  })
  contact(CHAIR.x,CHAIR.z,.9,.9,.003)

  // Tavandan sarkan kurutulmuş demetler
  const bunch=(x,z,l,m,seed)=>{const r=dice(seed),y=roof(z)-.13;rod(cordM,[x,y+.02,z],[x,y-.1,z],.0024,5);for(let i=0;i<4;i++)torus(cordM,x,y-.105-i*.006,z,.013,.003)
   for(let i=0;i<17;i++){const a=r()*6.3,s=.03+r()*.15,q=l*(.7+.4*r()),e=[x+Math.cos(a)*s,y-.1-q,z+Math.sin(a)*s];tube(bark,[[x+Math.cos(a)*.007,y-.06,z+Math.sin(a)*.007],[x+Math.cos(a)*s*.35,y-.1-q*.45,z+Math.sin(a)*s*.35],e],.0019,4)
    for(let j=0;j<6;j++){const t=.4+j*.12;foliage((m+(j>4?1:0))%3,x+Math.cos(a)*s*t,y-.1-q*t,z+Math.sin(a)*s*t,a+(j%2?1.1:-1.1)+r(),.035+.035*r(),-.9+.5*r())}}}
  bunch(-2.3,-6.05,.34,0,3);bunch(-1.95,-7.0,.4,1,8);bunch(-1.3,-6.1,.3,2,14);bunch(-.3,-6.55,.42,0,21);bunch(-1.3,-7.62,.28,1,33);bunch(-3.3,-7.55,.3,2,41);bunch(-2.3,-7.6,.33,0,55)
  // Önlük ve ip, kapının yanındaki kancada
  plank(old,-.42,1.72,z1-.012,.62,.09,.024,{});for(const x of [-.62,-.24])tube(S.cast,[[x,1.73,z1-.024],[x,1.71,z1-.07],[x,1.735,z1-.085]],.0055,10)
  sheet(apron,30,40,(s,t)=>{const y=1.0*(1-t),w=.05+.21*Math.min(1,y*2.2)**.6,a=(s-.5)*2,f=Math.sin(a*8.5+1)*.022*Math.min(1,.25+y*1.3);return [-.62+a*w+.02*y,1.725-y,z1-.05-f-.02*Math.min(1,y*3)]})
  for(let i=0;i<4;i++)add(new T.TorusGeometry(.105-.008*i,.0065,6,40).scale(1,1.45,1),cordM,-.24+.006*i,1.58-.004*i,z1-.045-.008*i,0,0,.08*i)
  // Sandık ve üst üste saksılar, güneydoğu köşesi
  place(-.17,-5.72,.12,()=>{for(let i=0;i<3;i++)for(const s of [-1,1]){plank(old,0,.055+i*.1,s*.19,.5,.086,.016,{seed:i+s});plank(old,s*.245,.055+i*.1,0,.016,.086,.37,{seed:i-s})}box(old,0,.02,0,.48,.02,.37);for(const s of [-1,1])for(const t of [-1,1])plank(old,s*.225,.155,t*.17,.035,.3,.03,{})
   contact(0,0,.75,.65);const r=dice(9);for(let i=0;i<34;i++)foliage(i%3,-.2+.4*r(),.27+.05*r(),-.14+.28*r(),r()*6.3,.07,.4*r());for(let i=0;i<6;i++)tube(bark,[[-.2+.07*i,.2,-.1],[-.15+.05*i,.32,.02],[-.1+.05*i,.42+.05*r(),.1-.2*r()]],.006,6)})
  pot(-.62,0,-5.52,.11);pot(-.62,.075,-5.52,.11);contact(-.62,-5.52,.4,.4)
 })
 k.flush('Çatı odası',root)

 // Duvardaki kesikler: altı kişi ve boş bırakılmış bir yer
 const cut=people(layout.salon.kit.portrait),peopleM=mat(0xd9cdb6,.8,{map:cut,alphaTest:.5,side:T.DoubleSide})
 const slot=i=>-5.98-.235*(i<3?i:i+1)
 room(()=>{
  for(let i=0;i<6;i++){
   const g=new T.PlaneGeometry(.2,.6,6,10),a=g.attributes.position,uv=g.attributes.uv,z=slot(i),y=1.43+.03*Math.sin(i*2.3)
   for(let j=0;j<a.count;j++){uv.setX(j,(i+uv.getX(j))/6);a.setZ(j,.006+.05*Math.max(0,-a.getY(j)-.12)**2+.1*a.getX(j)**2*(i%2?1:.4))}
   g.computeVertexNormals();add(g,peopleM,x1-.002,y,z,0,-pi/2,.03*Math.sin(i*4))
   lathe(S.bright,[x1-.004,y+.225,z],[-1,0,0],[[.0012,0],[.0012,.009],[.0052,.009],[.005,.0125],[0,.014]],12)
  }
  // Duvar kâğıt altında daha az solmuş: boş yerde yalnız iz ve iğne kalmış.
  const z=-5.98-.235*3;k.fit.stain((c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#f1e6c612');g.addColorStop(1,'#f1e6c60a');c.fillStyle=g;c.filter='blur(5px)';c.beginPath();c.ellipse(w/2,h*.17,w*.17,h*.1,0,0,7);c.fill();c.fillRect(w*.2,h*.29,w*.6,h*.66)},.2,.6,[x1-.0015,1.43,z],{ry:-pi/2})
  lathe(S.bright,[x1-.004,1.66,z],[-1,0,0],[[.0012,0],[.0012,.009],[.0052,.009],[.005,.0125],[0,.014]],12)
 })
 k.flush('Kesilmiş aile',root)
 // Yedincinin iğnesinde bir resim değil, tahta atın eksik tekeri asılı (toy-horse.js).
 const wheel=looseWheel();wheel.position.set(x1-.0065,FLOOR+1.66,-5.98-.235*3);wheel.rotation.y=-pi/2;root.add(wheel)

 // Kapının iç yüzü: dört ayna, kol, anahtar deliği. Kanatla birlikte döner.
 const back=-5.072
 k.start(()=>place(cx,0,0,()=>{
  const w=W-.008,h=D-.028,stile=.118,mun=.098,low=.024,rails=[[low,.245],[.9,1.09],[low+h-.125,low+h]],pw=(w-2*stile-mun)/2
  for(let r=0;r<2;r++){const a=rails[r][1],b=rails[r+1][0];for(const s of [-1,1]){const x=s*(mun+pw)/2;box(oak,x,(a+b)/2,back+.012,pw+.01,b-a+.01,.01)
   for(const e of [-1,1]){box(trim,x+e*(pw/2-.007),(a+b)/2,back+.005,.014,b-a,.014);box(trim,x,(a+b)/2+e*((b-a)/2-.007),back+.005,pw-.02,.014,.014)}}}
  block(S.brass,.378,.97,back-.003,.052,.24,.006,.002);lathe(S.brass,[.378,1.005,back-.005],[0,0,-1],[[.016,0],[.014,.008],[.009,.012],[.009,.04],[0,.042]],20)
  tube(S.brass,[[.378,1.005,back-.04],[.36,1.007,back-.047],[.3,1.004,back-.047],[.262,.998,back-.044]],.0085,18);ball(S.dark,.378,.924,back-.0062,.0055,.009,.001)
 },FLOOR))
 k.flush('Üst kapının iç yüzü',door)

 // ── Bağlı bilekler ───────────────────────────────────────────────────────────────
 // Kolçakların üstünde iki kol. Sağdaki, kırık uca sürterken x boyunca gider gelir.
 // İlki sağ kol: ip onda çözülür.
 const arms=[-1,1].map(s=>{
  const g=new T.Group(),wraps=[];g.position.set(CHAIR.x,FLOOR,CHAIR.z+s*.205);root.add(g)
  k.start(()=>{
   const path=new T.CatmullRomCurve3([[.34,.9,s*.035],[.2,.83,s*.02],[.05,.792,.004],[-.09,.784,0],[-.15,.783,0]].map(p=>new V(...p)))
   const sleeve=new T.TubeGeometry(path,46,.043,18),a=sleeve.attributes.position,c=new V()
   for(let i=0;i<=46;i++){path.getPointAt(i/46,c);const f=(1.18-.36*i/46)*(1+.05*Math.sin(i*1.35)+.035*Math.sin(i*2.9+s));for(let j=0;j<=18;j++){const n=i*19+j,t=1+.03*Math.sin(j*2.1+i*.7);a.setXYZ(n,c.x+(a.getX(n)-c.x)*f*t,c.y+(a.getY(n)-c.y)*f*t*.94,c.z+(a.getZ(n)-c.z)*f*t)}}
   sleeve.computeVertexNormals();add(sleeve,coat);torus(coat,-.15,.783,0,.034,.0052,0);const cuff=new T.TorusGeometry(.033,.006,8,28);add(cuff,coat,-.152,.783,0,0,pi/2)
   // Eldivenli el: avuç, kolçağın ucunu saran dört parmak, yanda baş parmak
   ball(glove,-.2,.782,0,.054,.024,.04);ball(glove,-.168,.783,0,.03,.027,.032)
   for(let i=0;i<4;i++){const z=(i-1.5)*.0185,l=[.92,1.04,1,.84][i],p=[[-.225,.786,z*.95],[-.225-.036*l,.79,z],[-.225-.063*l,.774,z],[-.225-.066*l,.746,z*.98],[-.225-.05*l,.727,z*.96]];tube(glove,p,.0098,14);ball(glove,...p.at(-1),.0099);ball(glove,...p[1],.0112);ball(glove,...p[3],.0104)}
   {const p=[[-.185,.777,-s*.034],[-.215,.765,-s*.052],[-.245,.757,-s*.05],[-.262,.752,-s*.04]];tube(glove,p,.0108,12);ball(glove,...p.at(-1),.0105)}
  });k.flush('Kol',g)
  // Beş sarım ve düğüm: bilek ile kolçağı birlikte sıkar.
  for(let i=0;i<5;i++){const w=new T.Group();g.add(w);wraps.push(w);const x=-.09-.0135*i,h=.03*Math.sin(i*2.1)
   k.start(()=>{const pts=[];for(let j=0;j<14;j++){const a=j/14*2*pi,c=Math.cos(a),n=Math.sin(a);pts.push(new V(x+.006*Math.sin(a+i)+h*.12*c,.7685+(n>0?.0525*n:.054*n),Math.sign(c)*Math.abs(c)**.75*.0455))}
    const curve=new T.CatmullRomCurve3(pts,true),o=new T.TubeGeometry(curve,72,.0062,9,true),uv=o.attributes.uv;for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*26+uv.getY(j)*1.0,uv.getY(j));add(o,rope)
    if(i===2){ball(rope,x,.823,.004,.0135,.009,.012);for(const e of [-1,1])tube(rope,[[x,.823,e*.004],[x+e*.018,.829,e*.02],[x+e*.03,.812,e*.042]],.0052,10)}
    for(let j=0;j<5;j++)tube(cordM,[[x,.81+.004*j,-.02+j*.01],[x+.008*Math.sin(j*4),.824+.003*j,-.02+j*.012],[x+.013*Math.sin(j*4),.832+.003*(j%3),-.022+j*.013]],.0006,4)});k.flush('İp',w)}
  return {group:g,wraps,x:g.position.x}
 })

 // Herbaryum levhaları ve bir tanesinin üstündeki kâğıt
 const flat=-pi/2,SHEETS=[
  {mark:'flower',at:[x0+.012,1.44,-6.98+.25],rot:[0,pi/2,.03]},
  {mark:'thorn',at:[-3.36,.866,-7.62],rot:[flat,0,1.42]},
  {mark:'leaf',at:[x1-.012,1.36,-7.78],rot:[0,-pi/2,-.04]},
  {mark:'berry',at:[-1.28,.006,-8.33],rot:[flat,0,.22]}
 ].map(s=>{
  const map=canvas(...SHEET),o=new T.Mesh(curl(.3,.42,.9),paper(map));o.name='Levha · '+s.mark;o.position.set(s.at[0],FLOOR+s.at[1],s.at[2]);o.rotation.set(...s.rot);o.castShadow=o.receiveShadow=true;root.add(o)
  return {...s,mesh:o,map}
 })
 function curl(w,h,e){const g=new T.PlaneGeometry(w,h,14,18),a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i)/w*2,y=a.getY(i)/h*2;a.setZ(i,.0025+e*(.006*x*x*x*x+.009*Math.max(0,x*.8+y*.7-.85)**2+.005*Math.max(0,-x*.7-y*.9-.8)**2+.0008*Math.sin(x*5+y*3)))}g.computeVertexNormals();return g}
 const cover=new T.Mesh(curl(.34,.44,1.3),paper(canvas(680,880,(c,w,h)=>{const r=dice(404);aged(c,w,h,r,'#bfae88');c.fillStyle='#33261a';c.font='bold 44px Georgia';c.textAlign='center';c.fillText('BUDAMA DEFTERİ',w/2,86);c.fillRect(70,108,w-140,3)
  c.textAlign='left';c.font='italic 33px "Segoe Print", Georgia';['Her sürgün geri gelir.','Kesen el sayar.','Saymayan unutur.','','Dolabı da böyle','kurdum: dalı kim','sayarsa o açar.'].forEach((t,i)=>c.fillText(t,74,182+i*66));c.strokeStyle='#6d533044';c.lineWidth=1.5;for(let y=196;y<h-60;y+=66){c.beginPath();c.moveTo(60,y);c.lineTo(w-60,y);c.stroke()}
  c.strokeStyle='#a32d1d';c.lineWidth=5;c.lineCap='round';for(let i=0;i<4;i++){c.beginPath();c.moveTo(96+i*24,742+r()*6);c.lineTo(106+i*24,694+r()*6);c.stroke()}c.beginPath();c.moveTo(84,730);c.lineTo(188,704);c.stroke()})))
 cover.name='Budama defteri sayfası';cover.position.set(-3.375,FLOOR+.8715,-7.57);cover.rotation.set(flat,0,1.62);cover.castShadow=cover.receiveShadow=true;root.add(cover)
 const cuts=new T.Group();cuts.position.set(-3.27,FLOOR+.862,-7.12);cuts.rotation.y=2.2;root.add(cuts);secateurs(k,cuts)

 // Açık kapıdan sahanlığa düşen ışık
 const spill={value:0},pool=new T.Mesh(new T.PlaneGeometry(1.5,1.5).rotateX(flat),new T.ShaderMaterial({uniforms:{open:spill},transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,
  vertexShader:'varying vec2 q;void main(){q=(modelMatrix*vec4(position,1.)).xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  // Fenerden eşiğe uzanan üçgen: kasanın iki kenarı keser.
  fragmentShader:`varying vec2 q;uniform float open;void main(){vec2 l=vec2(${v([LAMP[0],LAMP[2]])});float t=(-5.05-l.y)/(q.y-l.y),x=mix(l.x,q.x,t),b=.012+.05*(q.y+5.05);
   float in_=smoothstep(-b,b,x+${(W/2-cx-.02).toFixed(3)})*smoothstep(-b,b,${(cx+W/2-.02).toFixed(3)}-x);vec2 d=q-l;gl_FragColor=vec4(vec3(.2,.105,.038)*open*in_*step(-5.05,q.y)/(1.+dot(d,d))*smoothstep(-3.25,-3.9,q.y),1.);}`}))
 pool.position.set(-2.72,FLOOR+.0125,-4.18);pool.material.userData.mains=false;pool.userData.cell='A';pool.name='Sahanlığa düşen ışık';root.add(pool)

 // ── Malzemeler ───────────────────────────────────────────────────────────────────
 const made=new Map(),WET=new Map([[wall,.3],[floor,.5],[boards,.45]])
 function adopt(o){
  if(!o.isMesh||o===pool)return
  o.userData.cell='U';const m=o.material
  if(m.isMeshStandardMaterial&&!m.userData.loft){if(!made.has(m))made.set(m,loftLit(m,{wet:WET.get(m)??0}));o.material=made.get(m)}
  if(o.material.transparent||o.material.isMeshBasicMaterial)o.castShadow=false
 }
 root.visible=door.visible=false;scene.add(root);parts.upper.door.updateMatrixWorld();parts.upper.door.attach(door)
 // Kanat iki hücrenin kapısıdır: kapalıyken oda hiçbir yerden çizilmez.
 parts.upper.door.userData.portal={id:'A-U',closed:()=>Math.abs(parts.upper.door.rotation.y)<.004||!root.visible}
 return {root,door,arms,sheets:SHEETS,cover,k,roof,adopt(){root.traverse(adopt);door.traverse(adopt)},
  set lamp(v){U.loftLamp.value=v},man(x,z,on,h=1.94){U.loftMan.value.set(x,z,on,h)},set spill(v){spill.value=v},
  draw(i,cuts,seed){const s=SHEETS[i];herbarium(s.map.image.getContext('2d'),s.mark,cuts,seed);s.map.needsUpdate=true}}
}
