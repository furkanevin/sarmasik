import * as T from 'three'

// B yüzündeki salonun bütün ışığı burada: elde tutulan fener, hâlâ yanan birkaç
// lamba, fenerin vurduğu yerden dönen loş ışık ve hepsini taşıyan duman.
// Salonun malzemeleri three ışıklarını kullanmadığı için aynı parça her birine eklenir.
export const LO=[-20,-89.2],SIZE=[40,49]
const AREA={lo:LO,size:SIZE,nx:320,nz:392}

// Ortak arayüz: bütün değerler atmosphere(...).uniforms içinde, GLSL tarafı LIGHT ve SMOKE'ta.
//  torchP dünya konumu (m), torchD birim yön, torchVP dünya→huzme (90°, xy = tan açı),
//  torchI şiddet, torchMap gölge haritası, fill.xyz huzmenin vurduğu nokta, fill.w dönen ışık,
//  lampMap/lampDir tavan lambaları, root kovalayanın konumu, noise3/drift/thick duman.
//  light(renk, normal, yüzeyNormali, dünyaKonumu, parlaklık, yansıma) hepsini toplar.
// Duman derinlikten hesaplanıp lens.js'te eklenir: derinlik yazan her malzeme sisi kendiliğinden alır.
export const LIGHT=`
uniform sampler2D lampMap,lampDir;
uniform highp sampler2DShadow torchMap;
uniform mat4 torchVP;
uniform vec3 torchP,torchD,root;
uniform vec4 fill;
uniform float torchI,blink;
const vec3 WARM=vec3(1.,.83,.6),SICK=vec3(.6,.86,.72),AMB=vec3(.0165,.0188,.0142);
vec2 plan(vec2 p){return (p-vec2(${LO[0].toFixed(1)},${LO[1].toFixed(1)}))/vec2(${SIZE[0].toFixed(1)},${SIZE[1].toFixed(1)});}
vec3 lamps(vec2 p){vec4 c=texture2D(lampMap,plan(p));return c.rgb+c.a*blink*SICK;}
// Göbek, yumuşak yayılım ve reflektörün belli belirsiz halkası. q, eksene göre açının tanjantı.
float cookie(vec2 q){
 float a=atan(q.y,q.x),r=length(q*vec2(1.,1.04)+vec2(.012,-.008));
 float spill=1.-smoothstep(.3,.66,r+.012*sin(a*3.+1.)+.006*sin(a*7.));
 return exp(-r*r*44.)+.27*spill*spill+.05*exp(-pow((r-.27+.008*sin(a*2.))/.026,2.))+.018*(1.-smoothstep(.55,.98,r));
}
float torchAt(vec3 p,float bias){
 vec4 c=torchVP*vec4(p,1.);
 if(c.w<.03)return 0.;
 vec3 s=c.xyz/c.w;
 float b=cookie(s.xy);
 if(b<.0005||max(abs(s.x),abs(s.y))>.995)return 0.;
 s=s*.5+.5;s.z-=bias/c.w;
#ifdef SOFT
 vec2 e=vec2(.0011,.0004);
 float lit=texture(torchMap,vec3(s.xy+e,s.z))+texture(torchMap,vec3(s.xy-e,s.z))+texture(torchMap,vec3(s.xy+e.yx*vec2(-1.,1.),s.z))+texture(torchMap,vec3(s.xy+e.yx*vec2(1.,-1.),s.z));
 return b*lit*.25;
#else
 return b*texture(torchMap,s);
#endif
}
// Yaratığın çevresinde ışık sönüyor.
float dread(vec3 p){return 1.-.8*exp(-.5*length((p-root).xz));}
vec3 light(vec3 base,vec3 n,vec3 g,vec3 p,float gloss,float spec){
 vec3 v=normalize(cameraPosition-p);
 vec2 at=p.xz+g.xz*.15;
 vec2 d=texture2D(lampDir,plan(at)).xy;
 vec3 l=normalize(vec3(d.x,2.75-p.y,d.y));
 vec3 lamp=lamps(at);
 vec3 h=normalize(v+l);
 vec3 shine=vec3((gloss+8.)*.04*spec);
#ifdef METAL
 shine*=tint*1.6;
#endif
 vec3 col=base*(AMB*(1.+.35*g.y)+lamp*(.1+max(0.,dot(n,l))));
 col+=lamp*shine*.6*pow(max(0.,dot(n,h)),gloss)*max(0.,dot(n,l));
#ifndef HELD
 vec3 t=torchP-p;float d2=dot(t,t);t*=inversesqrt(d2);
 float lit=dot(g,t)>0.?torchAt(p+g*.012,.0009):0.;
 h=normalize(v+t);
 col+=WARM*torchI*lit/(d2+9.)*max(0.,dot(n,t))*(base+shine*pow(max(0.,dot(n,h)),gloss));
#endif
 vec3 f=fill.xyz-p;float f2=dot(f,f);
 col+=base*WARM*fill.w/(f2+.9)*(.32+.68*max(0.,dot(n,f*inversesqrt(f2))));
 return col*dread(p);
}`

export const SMOKE=`
uniform highp sampler3D noise3;
uniform float drift,thick;
// Duman hep salonun sonuna, kapının altındaki aralığa doğru çekiliyor.
float smoke(vec3 p){
 vec3 q=p*vec3(1.,1.35,1.)+vec3(.05*sin(drift*.21),-.02*drift,.62*drift);
 float a=texture(noise3,q*.104).r;
 float b=texture(noise3,q*.331+vec3(.31,a*.22,.07+.016*drift)).r;
 float puff=smoothstep(.45,.66,a*.6+b*.4);
 vec3 r=p*vec3(1.,2.4,1.)+vec3(0.,0.,.94*drift);
 float c=texture(noise3,r*.163+.43).r;
 float low=exp(-1.75*max(0.,p.y-.12*c));
 return .045+.2*puff+low*(.02+.25*smoothstep(.43,.68,c*.65+b*.35));
}`

// Kendini tekrar eden, dört oktavlı üç boyutlu gürültü. Camın ardındaki salonlar da bunu kullanır.
let shared
export function noiseTexture(){
 if(shared)return shared
 const N=48,data=new Uint8Array(N**3),raw=new Float32Array(N**3)
 let seed=91
 const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 for(const [cells,amp] of [[4,1],[8,.55],[16,.3],[24,.13]]){
  const v=Float32Array.from({length:cells**3},rand),k=cells/N
  const axis=Array.from({length:N},(_,i)=>{const f=i*k,a=Math.floor(f),t=f-a;return [a,(a+1)%cells,t*t*(3-2*t)]})
  for(let z=0,o=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++,o++){
   const [x0,x1,u]=axis[x],[y0,y1,w]=axis[y],[z0,z1,s]=axis[z]
   const row=(yy,zz)=>{const i=(zz*cells+yy)*cells;return v[i+x0]+(v[i+x1]-v[i+x0])*u}
   const a=row(y0,z0)+(row(y1,z0)-row(y0,z0))*w,b=row(y0,z1)+(row(y1,z1)-row(y0,z1))*w
   raw[o]+=amp*(a+(b-a)*s)
  }
 }
 let lo=Infinity,hi=-Infinity
 for(const a of raw){lo=Math.min(lo,a);hi=Math.max(hi,a)}
 for(let i=0;i<raw.length;i++)data[i]=(raw[i]-lo)/(hi-lo)*255
 const t=new T.Data3DTexture(data,N,N,N)
 t.format=T.RedFormat;t.minFilter=t.magFilter=T.LinearFilter
 t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true
 return shared=t
}

// Kuşbakışı bir harita. Kolonlar tavana kadar çıktığı için lambanın gölgesi iki boyutta tam.
function grid(fill,{lo:LO,size:SIZE,nx:NX,nz:NZ}=AREA){
 const data=new Uint16Array(NX*NZ*4),half=T.DataUtils.toHalfFloat,out=[0,0,0,0]
 for(let j=0,o=0;j<NZ;j++)for(let i=0;i<NX;i++,o+=4){
  fill(LO[0]+(i+.5)/NX*SIZE[0],LO[1]+(j+.5)/NZ*SIZE[1],out)
  for(let k=0;k<4;k++)data[o+k]=half(out[k])
 }
 const t=new T.DataTexture(data,NX,NZ,T.RGBAFormat,T.HalfFloatType)
 t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
// Doğru parçasının kutuya girdiği yer (0..1), girmiyorsa sonsuz.
function enters(x,z,dx,dz,s){
 let near=0,far=1
 for(let k=0;k<2;k++){
  const p=k?z:x,v=k?dz:dx,lo=s[2*k],hi=s[2*k+1]
  if(Math.abs(v)<1e-9){if(p<lo||p>hi)return Infinity;continue}
  const a=(lo-p)/v,b=(hi-p)/v
  near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b))
  if(near>far)return Infinity
 }
 return near
}
export function bakeLamps(list,solids,area=AREA){
 const range=9.5
 const near=list.map(l=>solids.filter(([a,b,c,d])=>a<l.x+range&&b>l.x-range&&c<l.z+range&&d>l.z-range))
 const dir=[]
 const map=grid((x,z,out)=>{
  out.fill(0)
  let u=0,v=0,sum=0
  list.forEach((l,i)=>{
   const r2=(x-l.x)**2+(z-l.z)**2
   if(r2>range*range)return
   let seen=0
   for(const e of [-.5,-.17,.17,.5]){
    const lx=l.x,lz=l.z+e*1.2
    let open=true
    for(const s of near[i])if(enters(x,z,lx-x,lz-z,s)<=1){open=false;break}
    if(open)seen+=.25
   }
   const w=seen*l.power*(1-r2/range**2)**2/(1+.5*r2)
   if(l.blink)out[3]+=w
   else for(let k=0;k<3;k++)out[k]+=w*l.tone[k]
   u+=w*(l.x-x);v+=w*(l.z-z);sum+=w
  })
  dir.push(sum?u/sum:0,sum?v/sum:0)
 },area)
 let n=0
 return [map,grid((x,z,out)=>{out[0]=dir[n++];out[1]=dir[n++];out[2]=out[3]=0},area)]
}
// Zemindeki iz: r işaretli uzaklık, g yol boyunca mesafe. Çizgiyi shader keskinleştirir.
function bakeTrail(points){
 const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal')
 const path=curve.getSpacedPoints(260),step=curve.getLength()/260
 return [grid((x,z,out)=>{
  let best=Infinity
  out[2]=out[3]=0
  // İzden uzak noktalarda kabaca bir uzaklık yeter.
  let near=0
  for(let i=0;i<=260;i+=10){const q=(x-path[i].x)**2+(z-path[i].z)**2;if(q<best){best=q;near=i}}
  const from=best>9?near:Math.max(0,near-20),to=best>9?Math.min(260,near+1):Math.min(260,near+20)
  best=Infinity
  for(let i=Math.min(from,259);i<to;i++){
   const a=path[i],b=path[i+1],dx=b.x-a.x,dz=b.z-a.z
   const t=T.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1)
   const u=x-a.x-dx*t,v=z-a.z-dz*t,d=u*u+v*v
   if(d<best){best=d;out[0]=Math.sqrt(d)*Math.sign(dx*v-dz*u);out[1]=(i+t)*step}
  }
 }),curve.getLength()]
}

export function atmosphere(scene,{list,solids,trail,threat}){
 const [lampMap,lampDir]=bakeLamps(list,solids),[trailMap,trailEnd]=bakeTrail(trail)
 const shadow=new T.WebGLRenderTarget(1024,1024,{depthTexture:new T.DepthTexture(1024,1024,T.UnsignedIntType),generateMipmaps:false})
 shadow.depthTexture.compareFunction=T.LessEqualCompare
 shadow.depthTexture.minFilter=shadow.depthTexture.magFilter=T.LinearFilter
 // 90° görüşte ekran koordinatı doğrudan açının tanjantı olur.
 const eye=new T.PerspectiveCamera(90,1,.06,30)
 const u={lampMap:{value:lampMap},lampDir:{value:lampDir},torchMap:{value:shadow.depthTexture},torchVP:{value:new T.Matrix4()},
  torchP:{value:new T.Vector3()},torchD:{value:new T.Vector3(0,0,-1)},root:threat,fill:{value:new T.Vector4()},torchI:{value:140},blink:{value:1},
  noise3:{value:noiseTexture()},drift:{value:0},thick:{value:1.6}}
 const depthOnly=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 const fog=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false})
 const march={...u,depthTex:{value:null},inv:{value:new T.Matrix4()},world:{value:new T.Matrix4()},eyeP:{value:new T.Vector3()},tick:{value:0}}
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:march,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 v;uniform sampler2D depthTex;uniform mat4 inv,world;uniform vec3 eyeP;uniform float tick;
  ${LIGHT}${SMOKE}
  void main(){
   float z=1.2/(30.-textureLod(depthTex,v,0.).r*29.96);
   vec3 ray=mat3(world)*(inv*vec4(v*2.-1.,1.,1.)).xyz;
   float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588*tick,vec2(.06711056,.00583715))));
   float end=min(z,21.),len=length(ray),seen=1.;
   vec3 sum=vec3(0.);
   for(int i=0;i<STEPS;i++){
    float a=(float(i)+jit)/float(STEPS),b=pow(a,.55);
    vec3 s=eyeP+ray*end*a*b;
    float mass=smoke(s)*smoothstep(.1,.9,end*a*b);
    vec3 t=torchP-s;
    // Dumandaki huzme yüzeydekinden yumuşak ve kenarsız; ışık fenerin ağzında toplanıp
    // uzaklaştıkça sönüyor. Bakılan yerde top gibi birikip arkasını örtmesin.
    float d2=dot(t,t),cone=0.;
    vec4 c=torchVP*vec4(s,1.);
    if(c.w>.03){
     vec3 q=c.xyz/c.w;float r2=dot(q.xy,q.xy);
     if(r2<.4)cone=(.75*exp(-r2*30.)+.25*exp(-r2*9.))*texture(torchMap,q*.5+.5-vec3(0.,0.,.0004/c.w));
    }
    vec3 l=AMB*.5+lamps(s.xz)*.3*smoothstep(-1.2,2.6,s.y)+WARM*torchI*.0033*cone*exp(-.1*sqrt(d2))/(d2*1.2+.42);
    // Sekiz metreye kadar yer yer seyrek, ötesi hızla kapanıyor: kapı uzaktan seçilmesin.
    float away=end*a*b,wall=max(0.,away-7.5);
    float gone=exp(-mass*thick*(1.+.11*away+.26*wall*wall)*end*b*len/float(STEPS));
    sum+=seen*(1.-gone)*l*dread(s);
    seen*=gone;
   }
   gl_FragColor=vec4(sum,seen);
  }`,defines:{STEPS:22}}))
 const screen=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1),hidden=[]
 screen.add(quad);quad.frustumCulled=false
 const dir=new T.Vector3(),goal=new T.Vector3()
 // Fenerin ekseni boyunca ilk duvar, zemin ya da tavan.
 function cast(p,d,far=20){
  let best=far
  if(d.y<-1e-4)best=Math.min(best,-p.y/d.y)
  if(d.y>1e-4)best=Math.min(best,(2.9-p.y)/d.y)
  for(const s of solids)best=Math.min(best,far*enters(p.x,p.z,d.x*far,d.z*far,s))
  return best
 }
 const api={
  uniforms:u,trail:{trailMap:{value:trailMap},trailEnd:{value:trailEnd}},hidden,cast,fog:fog.texture,
  drift(dt){u.drift.value+=dt},
  set blink(v){u.blink.value=v},
  set power(v){u.torchI.value=v},
  aim(p,q){
   dir.set(0,0,-1).applyQuaternion(q)
   eye.position.copy(p);eye.quaternion.copy(q);eye.updateMatrixWorld()
   u.torchP.value.copy(p);u.torchD.value.copy(dir)
   u.torchVP.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
   const far=cast(p,dir),near=Math.max(.05,far-.18)
   goal.copy(p).addScaledVector(dir,near)
   u.fill.value.set(goal.x,goal.y,goal.z,u.torchI.value*.045/(far*far+9.))
  },
  // lens.js her karede sahneden önce ve sonra çağırır.
  before(renderer){
   for(const o of hidden)o.visible=false
   scene.overrideMaterial=depthOnly
   renderer.setRenderTarget(shadow);renderer.render(scene,eye)
   scene.overrideMaterial=null
   for(const o of hidden)o.visible=true
  },
  after(renderer,target,cam){
   const w=Math.ceil(target.width/2),h=Math.ceil(target.height/2)
   if(fog.width!==w||fog.height!==h)fog.setSize(w,h)
   march.depthTex.value=target.depthTexture
   march.inv.value.copy(cam.projectionMatrixInverse);march.world.value.copy(cam.matrixWorld)
   march.eyeP.value.setFromMatrixPosition(cam.matrixWorld);march.tick.value=(march.tick.value+1)%64
   renderer.setRenderTarget(fog);renderer.render(screen,flat)
  }
 }
 scene.userData.air=api
 return api
}

// Salonun yüzeyi. uv verilmezse doku dünya koordinatından gelir.
// air.glsl ve air.end: camın ardındaki salonlar (hall.js) aynı yüzeyi kendi ışığı ve sisiyle çizer.
export function surface(air,{map,normal,tint=0xffffff,size=1,gloss=14,spec=.03,relief=1,sat=1,gain=1,grime,kind={},uniforms={},code='',main='',side}){
 const defines={SOFT:1}
 for(const [k,v] of Object.entries(kind))if(v)defines[k]=1
 return new T.ShaderMaterial({defines,side:side??T.FrontSide,
  uniforms:{...air.uniforms,...(kind.FLOOR?air.trail:{}),map:{value:map},normalTex:{value:normal},grime:{value:grime},
   tint:{value:new T.Color(tint)},size:{value:size},gloss:{value:gloss},spec:{value:spec},relief:{value:relief},sat:{value:sat},gain:{value:gain},...uniforms},
  vertexShader:`varying vec3 wp,N;varying vec2 st;varying float shade;
   #ifdef AO
   attribute float ao;
   #endif
   #ifdef SEAM
   attribute float cut;varying float stitch;
   #endif
   void main(){
    vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;N=mat3(modelMatrix)*normal;st=uv;
    #ifdef AO
    shade=ao;
    #else
    shade=1.;
    #endif
    #ifdef SEAM
    stitch=cut;
    #endif
    vec4 e=viewMatrix*p;gl_Position=projectionMatrix*e;
    #ifdef HELD
    // Eldeki nesne duvara yaklaşınca içine girmesin: derinliği yarıya sıkıştır.
    vec4 c=projectionMatrix*vec4(0.,0.,e.z*.42,1.);gl_Position.z=c.z/c.w*gl_Position.w;
    #endif
   }`,
  fragmentShader:`varying vec3 wp,N;varying vec2 st;varying float shade;
   uniform sampler2D map,normalTex,grime;uniform vec3 tint;uniform float size,gloss,spec,relief,sat,gain;
   // Kir haritası: sıvanın kendi lekeleri, 0..1 arasına yayılmış.
   float rust(vec2 p){return smoothstep(.08,.37,texture2D(grime,p).r);}
   // Sıvanın çatlakları okunmasın diye bulanık katmanından.
   float damp(vec2 p){return smoothstep(.13,.3,textureLod(grime,p,6.).r);}
   ${air.glsl??LIGHT}
   ${kind.FLOOR?'uniform sampler2D trailMap;uniform float trailEnd;':''}
   ${code}
   void main(){
    vec3 g=normalize(N);if(!gl_FrontFacing)g=-g;
    vec3 a=abs(g);
    bool flatUp=a.y>max(a.x,a.z),sideX=a.x>a.z;
    vec2 uv=flatUp?wp.xz:vec2(sideX?wp.z:wp.x,wp.y);
    vec3 tx=flatUp||!sideX?vec3(1.,0.,0.):vec3(0.,0.,1.),ty=flatUp?vec3(0.,0.,1.):vec3(0.,1.,0.);
    #ifdef OWNUV
    uv=st;
    #endif
    vec3 base=texture2D(map,uv/size).rgb;base=mix(vec3(dot(base,vec3(.4,.5,.1))),base,sat)*tint*gain;
    vec3 k=(texture2D(normalTex,uv/size).xyz*2.-1.)*vec3(relief,relief,1.);
    vec3 n=normalize(tx*k.x+ty*k.y+g*k.z);
    float sheen=spec,polish=gloss;
    #ifdef WALL
    float stain=damp(uv*.173),fine=damp(uv*.61+.3),run=damp(vec2(uv.x*.9,uv.y*.04+.2));
    base*=mix(vec3(.34,.31,.21),vec3(1.),smoothstep(.1,.72,stain*.6+fine*.35+.09*wp.y));
    // Tavandan inen su izleri.
    base*=1.-.6*smoothstep(.42,.12,run)*smoothstep(.8,2.7,wp.y);
    base*=1.-.6*(1.-smoothstep(0.,.5,min(wp.y,2.9-wp.y)));
    #endif
    #ifdef CEILING
    vec2 tile=floor(wp.xz/1.2);
    base=mix(base,textureLod(map,uv/size,6.).rgb*tint*gain,.6);
    float id=fract(sin(dot(tile,vec2(12.99,78.23)))*4375.5),wet=damp(wp.xz*.11+.4);
    base*=mix(vec3(.36,.28,.16),vec3(1.),smoothstep(.1,.5,wet))*(.72+.4*id);
    if(id>.945)base*=.035;
    #endif
    #ifdef FLOOR
    // Demir bir ayağın çift izi. Yer yer silinmiş; ancak ışık üstüne düşünce okunuyor.
    vec4 tr=texture2D(trailMap,plan(wp.xz));
    float worn=damp(vec2(tr.y*.061,.37))*.65+rust(wp.xz*.57)*.35;
    float keep=smoothstep(.4,.56,worn+.3*smoothstep(3.6,1.6,tr.y)+.3*smoothstep(trailEnd-4.,trailEnd-2.,tr.y))*smoothstep(0.,.8,tr.y)*(1.-smoothstep(trailEnd-.12,trailEnd-.02,tr.y));
    float off=abs(abs(tr.x)-.235-.012*sin(tr.y*2.1)-.006*sin(tr.y*7.3+step(0.,tr.x)*2.)),chip=rust(vec2(tr.y*1.9,tr.x*7.));
    float line=(1.-smoothstep(.004,.021,off+.013*chip))*(.35+.65*smoothstep(.7,.25,chip));
    base*=.45+.75*damp(wp.xz*.19+.1);
    base*=1.-.55*keep*(1.-smoothstep(.02,.05,off))*(1.-line);
    base=mix(base,vec3(.27,.21,.14)*(.5+.8*worn),line*keep*.6);
    sheen*=.4+1.5*smoothstep(.45,.1,damp(wp.xz*.13));
    #endif
    ${main}
    vec3 col=light(base,n,g,wp,polish,sheen)*shade;
    #ifdef METAL
    vec3 rr=reflect(normalize(wp-cameraPosition),n);
    float front=max(0.,dot(rr,torchD)),up=.5+.5*rr.y;
    col+=tint*shade*(AMB*(1.+5.*pow(up,6.))+lamps(wp.xz)*.5*pow(up,4.)+WARM*(fill.w/(dot(fill.xyz-wp,fill.xyz-wp)+.9)*1.6+.006)*pow(front,3.));
    #endif
    #ifdef HELD
    // Hüzmedeki dumandan ele dönen ince ışık.
    col+=base*shade*WARM*(.12+.5*fill.w)*pow(max(0.,dot(n,torchD)*.75+.35),2.);
    #endif
    gl_FragColor=vec4(col,1.);
    ${air.end??''}
   }`})
}
