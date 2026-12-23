import * as T from 'three'
import {MOUTH,LEAK} from './pump-models.js'
import {TORCH,torchGLSL} from './torch.js'

// Tahliye ağzından çıkan su ve döşemedeki yayılışı. Jet tek gövde, kopan damlalar tek
// örnek tamponu. Döşeme 7,5 cm'lik hücrelerde akar: su yalnız komşusundan yüksekse
// ilerler, duvar ile kaidelere dayanır, ızgaralara boşalır. Sabit bir yarıçapı yoktur.
// Uzak köşedeki çatlak borudan ince su hep akar: su, vanaya dokunmadan da görülür.
const N=96,SIZE=7.2,X0=3.8,Z0=-19.86,CELL=SIZE/N
const G=9.81,HOLD=.75               // mm: yüzey geriliminin tuttuğu ince tabaka
const LITRE=.001/(CELL*CELL)*1000   // bir litrenin tek hücredeki mm karşılığı
const GRATES=[[7.465,-18.02],[7.465,-14.727]]

const noise=`
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 vec3 room(samplerCube env,vec3 p,vec3 d,float lod){
  // Kutuya göre düzeltilmiş yansıma: küp haritası odanın ortasından bir kez alındı.
  vec3 k=max((vec3(11.,3.,-12.66)-p)/d,(vec3(3.8,0.,-19.86)-p)/d);
  return textureLod(env,p+d*min(k.x,min(k.y,k.z))-vec3(7.6,1.25,-16.1),lod).rgb;
 }
 // Köpük ve kopan su ışığı her yöne dağıtır, odanın sarısını olduğu gibi taşımaz.
 vec3 scatter(samplerCube env,vec3 p,vec3 view){
  vec3 l=room(env,p,vec3(.05,1.,.04),5.5)+.6*room(env,p,vec3(view.x,.2,view.z),5.)+.35*room(env,p,vec3(-view.x,.3,-view.z),5.);
  return mix(l,vec3(dot(l,vec3(.3,.5,.2)))*vec3(.92,1.03,1.02),.8);
 }
 // Küpte tek piksele düşen lambalar için ayrı parıltı
 vec3 glint(vec3 p,vec3 N,vec3 view,float e){
  vec3 a=vec3(8.69,2.23,-19.72)-p,b=vec3(7.25,2.46,-16.32)-p,c=vec3(9.04,2.19,-15.35)-p;
  return vec3(1.,.74,.45)*pow(max(0.,dot(N,normalize(normalize(a)+view))),e)*1.6/(.35+dot(a,a))
   +vec3(1.,.8,.52)*pow(max(0.,dot(N,normalize(normalize(b)+view))),e)*9./(1.+dot(b,b))
   +vec3(.55,.86,1.)*pow(max(0.,dot(N,normalize(normalize(c)+view))),e)*5./(1.+dot(c,c));
 }
 // Duvar floresanı çizgi, tavan lambası disk: yansıma ışınına en yakın noktaları parlar.
 float toward(vec3 p,vec3 R,vec3 a,vec3 b,float e){
  vec3 l=a-p,d=b-a;float k=dot(R,d),t=clamp((dot(R,l)*k-dot(l,d))/max(dot(d,d)-k*k,1e-4),0.,1.);
  return pow(max(0.,dot(R,normalize(l+d*t))),e);
 }
 vec3 lamps(vec3 p,vec3 R,float e){
  return vec3(1.,.76,.47)*(toward(p,R,vec3(8.44,2.23,-19.76),vec3(8.94,2.23,-19.76),e)+toward(p,R,vec3(5.65,2.23,-19.76),vec3(6.15,2.23,-19.76),e))
   +vec3(1.,.82,.55)*1.3*toward(p,R,vec3(7.02,2.46,-16.32),vec3(7.48,2.46,-16.32),e)
   +vec3(.5,.84,1.)*.7*toward(p,R,vec3(9.,2.19,-15.35),vec3(9.08,2.19,-15.35),e);
 }
 // Su dudağı her yöne eğik olduğundan hangi açıdan bakılsa bir lambayı yakalar.
 vec3 rimLight(vec3 p){
  vec3 a=vec3(8.69,2.23,-19.72)-p,b=vec3(7.25,2.46,-16.32)-p,c=vec3(9.04,2.19,-15.35)-p,d=vec3(7.4,1.2,-20.1)-p;
  return vec3(1.,.8,.56)*(1./(1.+dot(a,a))+1.5/(1.+dot(b,b)))+vec3(.6,.88,1.)*.8/(1.+dot(c,c))+vec3(1.,.78,.5)*.8/(1.+dot(d,d));
 }`

export function leak(scene,k,sfx){
 const target=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const env={value:target.texture},age={value:0},lit={value:1}
 const taps=Array.from({length:6},()=>new T.Vector4(0,0,-9,0))
 // Küpteki yansıma lambalardan gelir: elektrik yokken söner, yerini fenerin parıltısı alır.
 const night={lit,...TORCH},bright=code=>`uniform float lit;vec3 gN=vec3(0.,1.,0.);${torchGLSL}\n`+code.replace('void main(){','void water(){')+`
  void main(){water();
   vec3 at=normalize(cameraPosition-P),to=normalize(torchPos-P);float k=torchAt(P);
   gl_FragColor.rgb=gl_FragColor.rgb*mix(.05,1.,lit)+vec3(1.,.9,.76)*k*(TORCHGAIN*gl_FragColor.a+9.*pow(max(0.,dot(gN,normalize(at+to))),260.));
  }`
 // Odanın yansıması ilk karede, panel açıkken alınır. Su açılınca kare kaybı olmaz.
 const probe=new T.Mesh(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(),new T.Vector3()]),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}))
 probe.frustumCulled=false;scene.add(probe)
 probe.onBeforeRender=(renderer,world,camera)=>{
  probe.visible=false
  const eye=new T.CubeCamera(.1,16,target);eye.position.set(7.6,1.25,-16.1)
  // Su kendi yansıma küpünü okur; küp çekilirken görünmez.
  const hidden=[pool,main.stream,thin.stream].filter(o=>o.visible);for(const o of hidden)o.visible=false
  eye.update(renderer,world)
  for(const o of hidden)o.visible=true
  // Küpün yüzleri katman elemesini değiştirdi; asıl kamera için yeniden kur.
  world.onBeforeRender(renderer,world,camera)
 }

 // ── Döşeme ────────────────────────────────────────────────────────────────────
 const n2=N*N,depth=new Float32Array(n2),next=new Float32Array(n2),wet=new Float32Array(n2),bed=new Float32Array(n2)
 const mu=new Float32Array(n2),mv=new Float32Array(n2),solid=new Uint8Array(n2),grate=new Uint8Array(n2)
 const pixels=new Uint16Array(n2*4),half=T.DataUtils.toHalfFloat
 const field=new T.DataTexture(pixels,N,N,T.RGBAFormat,T.HalfFloatType)
 field.minFilter=field.magFilter=T.LinearFilter
 const lattice=(x,z,s)=>{const v=Math.sin(x*127.1+z*311.7+s*74.7)*43758.5453;return v-Math.floor(v)}
 const bumpy=(x,z,s)=>{const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g)
  return (lattice(i,j,s)*(1-u)+lattice(i+1,j,s)*u)*(1-v)+(lattice(i,j+1,s)*(1-u)+lattice(i+1,j+1,s)*u)*v}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const c=j*N+i,x=X0+(i+.5)*CELL,z=Z0+(j+.5)*CELL
  // Elle perdahlanmış beton: milimetrelik çukurlar, ızgaralara doğru hafif eğim
  bed[c]=1.9*bumpy(x*1.3,z*1.3,1)+1.1*bumpy(x*3.7,z*3.7,2)+.55*bumpy(x*9,z*9,3)
  for(const [u,v] of GRATES)bed[c]-=1.5*Math.exp(-((x-u)**2*.8+(z-v)**2*1.6))
  if(Math.abs(x-5.8)<.585&&Math.abs(z+17.4)<.585||Math.hypot(x-9.6,z+14.2)<.88)solid[c]=1
  for(const [u,v] of GRATES)if(Math.abs(x-u)<.53&&Math.abs(z-v)<.18)grate[c]=1
 }
 // Kaidenin dibindeki hücre komşusunun derinliğini alır: kenarda kuru çizgi kalmaz.
 const shore=[]
 for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
  const c=j*N+i;if(!solid[c])continue
  const near=[c-1,c+1,c-N,c+N,c-N-1,c-N+1,c+N-1,c+N+1].filter(b=>!solid[b])
  if(near.length)shore.push([c,near])
 }
 function pour(x,z,mm){
  const i=Math.floor((x-X0)/CELL),j=Math.floor((z-Z0)/CELL)
  if(i>=0&&j>=0&&i<N&&j<N&&!solid[j*N+i])depth[j*N+i]+=mm
 }
 function pass(a,b,flux){
  const s=bed[a]+depth[a]-bed[b]-depth[b],up=s>0?a:b,free=depth[up]-HOLD
  if(free<=0)return 0
  let q=.21*s*Math.min(1,free/1.6);const lim=free*.23
  q=q>lim?lim:q<-lim?-lim:q
  next[a]-=q;next[b]+=q;flux[a]+=(q-flux[a])*.12
  return Math.abs(q)
 }
 let moving=0
 function spread(dt){
  next.set(depth);let most=0
  for(let j=0;j<N;j++)for(let i=0,c=j*N;i<N;i++,c++){
   if(solid[c])continue
   if(i<N-1&&!solid[c+1])most=Math.max(most,pass(c,c+1,mu))
   if(j<N-1&&!solid[c+N])most=Math.max(most,pass(c,c+N,mv))
  }
  // Izgaraların yarısı yaprakla tıkalı: gelen suyun ancak bir kısmını alırlar.
  for(let c=0;c<n2;c++){
   if(grate[c]&&next[c]>.25)next[c]-=Math.min(next[c]-.25,dt*(.3+Math.min(1,Math.max(0,next[c]-2.6)*.5))*LITRE/60)
   depth[c]=next[c]
   if(depth[c]>.2){const g=Math.min(1,(depth[c]-.2)*1.1);if(g>wet[c])wet[c]+=(g-wet[c])*Math.min(1,dt*5)}
  }
  moving=most
 }
 function upload(){
  for(const [c,near] of shore){let d=0,w=0;for(const b of near){d=Math.max(d,depth[b]);w=Math.max(w,wet[b])}depth[c]=d;wet[c]=w}
  for(let c=0,p=0;c<n2;c++,p+=4){pixels[p]=half(depth[c]);pixels[p+1]=half(wet[c]);pixels[p+2]=half(mu[c]);pixels[p+3]=half(mv[c])}
  field.needsUpdate=true
 }
 const uniforms={...night,taps:{value:taps},field:{value:field},env,age,flow:{value:0},creep:{value:0},hit:{value:new T.Vector2(9.2,-18.3)}}
 const pool=new T.Mesh(new T.PlaneGeometry(SIZE,SIZE).rotateX(-Math.PI/2).translate(X0+SIZE/2,0,Z0+SIZE/2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,premultipliedAlpha:true,uniforms,
  vertexShader:'varying vec3 P;void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:bright(`varying vec3 P;uniform sampler2D field;uniform samplerCube env;uniform float age,flow,creep;uniform vec2 hit;uniform vec4 taps[6];${noise}
   // Dört çift doğrusal örnekle kübik süzme: hücre köşeleri kıyıda okunmaz.
   vec4 smoothField(vec2 uv){
    vec2 q=uv*${N}.-.5,i=floor(q),f=q-i;
    vec2 a=(1.-f)*(1.-f)*(1.-f)/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,d=f*f*f/6.,c=1.-a-b-d;
    vec2 s0=a+b,s1=c+d,t0=(i-.5+b/s0)/${N}.,t1=(i+1.5+d/s1)/${N}.;
    return (texture2D(field,vec2(t0.x,t0.y))*s0.x+texture2D(field,vec2(t1.x,t0.y))*s1.x)*s0.y
     +(texture2D(field,vec2(t0.x,t1.y))*s0.x+texture2D(field,vec2(t1.x,t1.y))*s1.x)*s1.y;
   }
   vec2 ripple(vec2 p){
    vec2 a=p*13.,b=p*29.+7.,e=vec2(.35,0.);
    return vec2(vnoise(a+e)-vnoise(a-e),vnoise(a+e.yx)-vnoise(a-e.yx))+.6*vec2(vnoise(b+e)-vnoise(b-e),vnoise(b+e.yx)-vnoise(b-e.yx));
   }
   float lace(vec2 p){return vnoise(p*23.)*.45+vnoise(p*58.)*.33+vnoise(p*131.)*.22;}
   void main(){
    vec2 p=P.xz;
    // Hesap hücrelerinin düzeni okunmasın: derinlik kıvrılmış koordinattan okunur,
    // kıyının dilleri de su aktıkça yavaşça yer değiştirir.
    vec2 bend=vec2(vnoise(p*4.3+3.),vnoise(p*4.3+17.))*.12+vec2(vnoise(p*13.+5.),vnoise(p*13.+31.))*.05-.085;
    vec2 uv=(p+bend-vec2(${X0.toFixed(2)},${Z0.toFixed(2)}))/${SIZE.toFixed(2)};
    vec4 s=smoothField(uv);
    if(s.g<.004)discard;
    float rough=vnoise(p*7.+creep*.11)*.42+vnoise(p*19.)*.3+vnoise(p*53.)*.18+vnoise(p*127.)*.1;
    float film=s.r+(rough-.5)*1.5;
    float water=smoothstep(.34,.62,film);
    float damp=smoothstep(.16,.52,s.g+(rough-.5)*.55);
    if(damp<.01)discard;
    vec2 slope=vec2(0.),d=p-hit;float r=length(d),near=exp(-r*1.5)*flow;
    // Çarpma halkaları: iki farklı merkezden, uzaklaştıkça sönen
    if(r<1.7&&flow>.01)for(int i=0;i<6;i++){
     float j=float(i),t=fract(age*1.25+j*.1667),b=floor(age*1.25+j*.1667);
     vec2 e=d-.24*(vec2(hash(vec2(b,j)),hash(vec2(j,b+3.)))-.5)*vec2(1.6,2.2);float l=length(e),w=l-t*.95;
     slope+=e/max(l,.01)*sin(w*74.)*exp(-abs(w)*16.)*(1.-t)*.075*flow;
    }
    // Damlanın ya da ayağın bıraktığı tek halka
    for(int i=0;i<6;i++){
     float s0=age-taps[i].z;if(s0<0.||s0>1.6)continue;
     vec2 e=p-taps[i].xy;float l=length(e),w=l-s0*.62;
     slope+=e/max(l,.01)*sin(w*62.)*exp(-abs(w)*13.)*(1.-s0/1.6)*taps[i].w;
    }
    // Akıntı yönünde taşınan kırışıklık: iki evre sırayla sıfırlanır, desen lif lif uzamaz.
    vec2 v=s.ba*9.;float speed=min(1.,length(v)*1.4);v*=min(1.,1.1/max(length(v),.01));
    float t0=fract(age*.7),t1=fract(age*.7+.5),blend=abs(t0*2.-1.);
    vec2 wave=mix(ripple(p-v*t0*.8),ripple(p+3.7-v*t1*.8),blend);
    slope+=wave*(.011+.045*speed*min(1.,flow+.15)+.13*near);
    float meniscus=water*(1.-smoothstep(.62,1.15,film));
    slope+=meniscus*.1*vec2(vnoise(p*31.)-.5,vnoise(p*31.+9.)-.5);
    vec3 view=normalize(cameraPosition-P),n=normalize(vec3(slope.x,1.,slope.y));
    float c=max(dot(n,view),.02);
    // Karanlık odada ince suyu okutan şey yansımadır: dik bakışta da duvarı ve lambayı taşır.
    float F=min(.68,.34+1.4*pow(1.-c,2.6));
    vec3 R=reflect(-view,n);R.y=max(R.y,.03);
    vec3 mirror=water<.01?vec3(0.):room(env,P,R,.9+1.8*speed*flow)*F+lamps(P,R,3200.)*.3+lamps(P,R,60.)*.016;
    // Islak beton: su çekilse de koyu ve donuk parlak kalır.
    vec3 sheen=vec3(0.);
    if(water<.99){
     vec3 Rs=reflect(-view,normalize(vec3((rough-.5)*.3,1.,(vnoise(p*17.)-.5)*.3)));Rs.y=max(Rs.y,.03);
     sheen=room(env,P,Rs,2.8)*F*.6+lamps(P,Rs,30.)*.018;
    }
    // Köpük yalnız suyun çarptığı yerde yoğun; dışarı doğru iplik iplik dağılır.
    float froth=mix(lace(p-v*t0*.8),lace(p+3.7-v*t1*.8),blend);
    float foam=flow*water*(.85*exp(-r*r*70.)+.6*exp(-r*r*11.)*smoothstep(.45,.68,froth)+.22*exp(-r*2.6)*smoothstep(.56,.72,froth));
    // İlerleyen kıyının kabarık dudağı: ince, yer yer kopan bir yansıma çizgisi.
    float width=fwidth(film)*1.1,edge=smoothstep(.36-width,.42,film)*(1.-smoothstep(.5,.74+width,film));
    float broken=smoothstep(.38,.62,vnoise(p*8.+creep*.2)*.6+vnoise(p*23.)*.4);
    vec3 color=mix(sheen,mirror,water)*damp+rimLight(P)*edge*broken*.095*(.45+.55*vnoise(p*90.));
    if(foam>.004)color+=scatter(env,P+vec3(0.,.02,0.),view)*foam*1.5;
    float dark=damp*mix(.6,.66+.1*smoothstep(1.,5.,s.r),water);
    // Izgaranın gözlerinde ayna yok, su karanlığa düşer.
    vec2 g=vec2(abs(p.x-7.465),min(abs(p.y+18.02),abs(p.y+14.727)));
    float pit=smoothstep(.55,.53,g.x)*smoothstep(.2,.18,g.y);
    gN=n;
    gl_FragColor=vec4(color,mix(dark,.8,foam))*(1.-.86*pit);
   }`).replace('TORCHGAIN','.35')}))
 pool.position.y=.0078;pool.renderOrder=3;pool.name='Islak döşeme'

 // ── Jet ───────────────────────────────────────────────────────────────────────
 const sheet=new T.PlaneGeometry(1,1,72,20)
 function nozzle(mouth,name){
 const jet={...night,env,age,origin:{value:new T.Vector3(...mouth.at)},v0:{value:new T.Vector3()},fall:{value:.4},r0:{value:mouth.r*.92},head:{value:0},tail:{value:0},power:{value:0}}
 const stream=new T.Mesh(sheet,new T.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,side:T.DoubleSide,uniforms:jet,
  vertexShader:`varying vec3 P,Nw;varying vec2 st;varying float s,lump;
   uniform vec3 origin,v0;uniform float fall,r0,age,power;${noise}
   void main(){
    st=uv;s=uv.x;float t=s*fall,a=uv.y*6.2831853;
    vec3 vel=v0+vec3(0.,-${G}*t,0.),axis=normalize(vel),side=normalize(cross(axis,vec3(1.,0.,0.))),up=cross(side,axis);
    vec3 c=origin+v0*t+vec3(0.,-${(G/2).toFixed(3)}*t*t,0.);
    // Gürültü suyla birlikte iner: her kesit ağızdan çıktığı andaki biçimini taşır.
    vec2 q=vec2(cos(a),sin(a))*1.15+vec2((age-t)*13.,5.);
    lump=vnoise(q)*.6+vnoise(q*2.7+4.)*.4-.5;
    float loose=smoothstep(.05,1.,s);
    float r=r0*sqrt(length(v0)/length(vel))*(1.+lump*(.22+2.3*loose))*(1.+.5*loose*power);
    vec2 sway=vec2(vnoise(vec2((age-t)*7.,1.))-.5,vnoise(vec2((age-t)*7.,8.))-.5)*r0*1.7*loose;
    Nw=side*cos(a)+up*sin(a);
    P=c+Nw*r+side*sway.x+up*sway.y;
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,
  fragmentShader:bright(`varying vec3 P,Nw;varying vec2 st;varying float s,lump;
   uniform samplerCube env;uniform float age,fall,head,tail,power;${noise}
   void main(){
    float t=s*fall;if(t>head||t<tail)discard;
    float a=st.y*6.2831853,loose=smoothstep(.12,1.,s);
    vec2 q=vec2(cos(a),sin(a))*3.1+vec2((age-t)*31.,2.);
    float e=.18,h=vnoise(q),hx=vnoise(q+vec2(e,0.))-h,hy=vnoise(q+vec2(0.,e))-h;
    float strand=vnoise(vec2(a*2.6,(age-t)*9.))*.6+vnoise(vec2(a*6.,(age-t)*24.))*.4;
    float hole=smoothstep(.42,.72,1.-strand+(loose-.62)*.55-.12*power);
    float body=1.-hole*smoothstep(.3,.75,s);
    if(body<.02)discard;
    vec3 view=normalize(cameraPosition-P),N=normalize(gl_FrontFacing?Nw:-Nw);
    N=normalize(N+(vec3(hx,hy,-hx)*(1.4+2.8*loose)));
    float c=clamp(dot(N,view),0.,1.),F=.025+.975*pow(1.-c,4.);
    vec3 through=room(env,P,refract(-view,N,.72),1.6),mirror=room(env,P,reflect(-view,N),1.);
    vec3 light=scatter(env,P,view);
    // Hava karıştıkça su ağarır; ağza yakın yeri cam gibi kalır.
    float milk=clamp(.07+.72*loose*(.3+strand)+.12*power*lump,0.,.8);
    vec3 col=mix(through*vec3(.8,.95,.96),light*1.9,milk)+mirror*F*1.5+glint(P,N,view,70.)*(.5+.5*loose);
    float alpha=body*mix(.6+.3*F,.5+.28*milk,loose)*smoothstep(1.,.93,s);
    gN=N;
    gl_FragColor=vec4(col*alpha,alpha);
   }`).replace('TORCHGAIN','2.6')}))
 stream.frustumCulled=false;stream.renderOrder=4;stream.name=name;stream.visible=false;scene.add(stream)
 const dir=new T.Vector3(...mouth.dir),[x,y,z]=mouth.at,land=new T.Vector3()
 // Çıkış hızından düşüş süresi ve vardığı nokta
 function ballistics(speed){
  const v=jet.v0.value.copy(dir).multiplyScalar(speed),t=(v.y+Math.sqrt(v.y*v.y+2*G*(y-.012)))/G
  jet.fall.value=t;land.set(x+v.x*t,0,z+v.z*t)
  return t
 }
 return {jet,stream,land,ballistics,x,y,z}
 }
 const main=nozzle(MOUTH,'Su jeti'),thin=nozzle(LEAK,'Sızıntı'),{jet,stream,land,ballistics}=main

 // ── Damlalar ──────────────────────────────────────────────────────────────────
 const drops=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,uniforms:{env,...night},
  vertexShader:`varying vec3 n,P;
   void main(){
    mat4 model=modelMatrix*instanceMatrix;vec4 w=model*vec4(position,1.);mat3 b=mat3(model);
    n=b*(normal/vec3(dot(b[0],b[0]),dot(b[1],b[1]),dot(b[2],b[2])));P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
   }`,
  fragmentShader:bright(`varying vec3 n,P;uniform samplerCube env;${noise}
   void main(){
    vec3 v=normalize(cameraPosition-P),N=normalize(n);float c=clamp(dot(N,v),0.,1.),F=.03+.97*pow(1.-c,4.);
    // Damla odayı ters gösteren küçük bir mercektir.
    vec3 lens=room(env,P,normalize(refract(-v,N,.72)-N*.45),1.5),mirror=room(env,P,reflect(-v,N),1.);
    float a=.3+.45*F;
    gl_FragColor=vec4((lens*.8+scatter(env,P,v)*.7)*a+mirror*F+glint(P,N,v,18.)*.55,a);gN=N;
   }`).replace('TORCHGAIN','3.2')}),1500)
 drops.frustumCulled=false;drops.renderOrder=5;drops.instanceMatrix.setUsage(T.DynamicDrawUsage)
 drops.visible=pool.visible=false;scene.add(pool,drops)
 for(const o of [pool,drops,main.stream,thin.stream])o.material.userData.mains=false
 const particles=Array.from({length:drops.count},()=>({life:0,p:new T.Vector3(),v:new T.Vector3()}))
 const m=new T.Object3D(),up=new T.Vector3(0,1,0),axis=new T.Vector3(),[ox,oy,oz]=MOUTH.at
 let rate=0,sound=0,seed=952,slot=0,power=0,since=0,idle=0,drip=0,left=0,awake=0,rest=0
 const rnd=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 function emit(px,py,pz,a,b,c,small,r){
  const d=particles[slot++%particles.length]
  d.p.set(px,py,pz);d.v.set(a,b,c);d.life=1.3;d.small=small;d.r=r
 }
 // Çatlak hiç kapanmaz. Oyuncu gelmeden önce yıllardır aktığı için gölü baştan kurulu.
 const SEEP=.06
 {
  const t=thin.ballistics(.7);thin.jet.head.value=9;thin.jet.tail.value=0;thin.jet.power.value=.02;thin.jet.r0.value=LEAK.r*.95
  thin.fall=t;thin.stream.visible=true
  for(let i=0;i<2600;i++){pour(thin.land.x+(rnd()-.5)*.2,thin.land.z+(rnd()-.5)*.2,SEEP*LITRE/34);spread(1/34)}
  upload();pool.visible=true
 }
 let trickle=0,ringIn=0,tapAt=0
 function ring(x,z,amp){taps[tapAt++%6].set(x,z,age.value,amp)}
 // Çıplak bir ayak sığ suya basar: su yana savrulur, halka açılır, kuru yerde iz kalır.
 function step(x,z,yaw=0){
  ring(x,z,.5);awake=1;rest=0
  // Çarpma köpüğü ve halkaları jetinkiyle aynı yerden çizilir.
  if(power<.05){uniforms.hit.value.set(x,z);uniforms.flow.value=.17}
  const s=Math.sin(yaw),c=Math.cos(yaw)
  for(const q of [-.09,0,.08])pour(x+s*q,z+c*q,2.6)
  // Tabanın kenarından alçak ve yatık savrulur; ortada yığılan damlalar tuz gibi okunuyordu.
  for(let i=0;i<72;i++){const a=rnd()*6.283,q=.5+1.3*rnd();emit(x+Math.cos(a)*.06+s*.1*Math.cos(a),.014,z+Math.sin(a)*.06+c*.1*Math.cos(a),Math.cos(a)*q+s*.4,.25+.95*rnd()**1.6,Math.sin(a)*q+c*.4,true,.0009+.0026*rnd()**2)}
 }
 // force: 0 kapalı, 1 besleme basıncıyla geri püsküren su
 function flow(dt,force,player){
  const near=Math.hypot(player.x-7.4,player.z+16.3)<11
  if(!force&&!power&&!drops.visible&&!near)return
  age.value=(age.value+dt)%1000
  if(near){
   pour(thin.land.x+(rnd()-.5)*.16,thin.land.z+(rnd()-.5)*.16,SEEP*dt*LITRE);awake=1
   ringIn-=dt;if(ringIn<0){ringIn=.21+.16*rnd();ring(thin.land.x+(rnd()-.5)*.07,thin.land.z+(rnd()-.5)*.07,.12+.1*rnd())}
   trickle+=dt*70
   while(trickle>1){
    trickle--
    const a=rnd()*6.283,q=.12+.42*rnd()
    if(rnd()<.6)emit(thin.land.x+(rnd()-.5)*.03,.013,thin.land.z+(rnd()-.5)*.03,Math.cos(a)*q,.3+.75*rnd()**1.6,Math.sin(a)*q,true,.0008+.0018*rnd()**2)
    else{const t=thin.fall*(.35+.6*rnd()),v=thin.jet.v0.value;emit(thin.x+v.x*t,thin.y+v.y*t-G/2*t*t,thin.z+v.z*t,v.x+(rnd()-.5)*.12,v.y-G*t,v.z+(rnd()-.5)*.12,false,.001+.0018*rnd()**2)}
   }
  }
  power=T.MathUtils.damp(power,force,force>power?7:3.2,dt)
  if(!force&&power<.012)power=0
  const open=power>.012
  if(open){since=idle?0:since+dt;idle=0;left=5.5}else idle+=dt
  const speed=.55+3.1*Math.sqrt(power)
  if(open){ballistics(speed);jet.tail.value=0;jet.head.value=since}else jet.tail.value=idle
  const fall=jet.fall.value
  jet.power.value=power;jet.r0.value=MOUTH.r*(.5+.42*Math.min(1,power*3.2))
  stream.visible=open||idle>0&&idle<fall
  const arriving=open?since>fall:idle<fall&&left>0
  if(arriving)uniforms.creep.value+=dt
  uniforms.flow.value=T.MathUtils.damp(uniforms.flow.value,arriving?.35+.65*power:0,arriving?6:2.2,dt)
  if(arriving){
   uniforms.hit.value.set(land.x,land.z);awake=1;rest=0
   // Çarpan suyun çoğu ileri savrulur.
   const litres=(.3+1.15*power)*dt
   for(let i=0;i<14;i++){const g=(rnd()+rnd()-1)*.26,f=(rnd()+rnd()-.75)*(.2+.42*power);pour(land.x+g,land.z+f,litres*LITRE/14)}
   if(!open&&idle>=fall-.001)left=Math.min(left,5)
  }
  if(open){
   rate+=dt*(60+640*power)
   while(rate>=1){
    rate--
    // Jetin yüzünden kopan damla, koptuğu yerin hızını taşır.
    const t=fall*(.12+.8*Math.sqrt(rnd()));if(t>since)continue
    const v=jet.v0.value,s=.1+.3*rnd()+(rnd()<.22?.75*power*rnd():0)
    emit(ox+v.x*t+(rnd()-.5)*.03,oy+v.y*t-G/2*t*t,oz+v.z*t+(rnd()-.5)*.03,(rnd()-.5)*s*2.1,v.y-G*t+(rnd()-.4)*s,v.z*(1-.12*rnd())+(rnd()-.5)*s,false,.0011+.0031*rnd()**2.4)
   }
   if(since>fall)for(let i=Math.floor(dt*(110+620*power)+rnd());i>0;i--){
    const a=rnd()*6.283,h=.25+1.5*power*rnd()**1.7,q=.2+1.35*power*rnd()
    emit(land.x+(rnd()-.5)*.13,.014,land.z+(rnd()-.5)*.16,Math.cos(a)*q,h,Math.sin(a)*q+.45*power,true,.0009+.0026*rnd()**2.2)
   }
   sound-=dt
   if(sound<0&&power>.72){if(Math.hypot(player.x-ox,player.z-oz)<6)sfx('spray');sound=1.17}
  }else if(left>0){
   // Kapandıktan sonra ağızda kalan birkaç damla
   left-=dt;drip-=dt
   if(drip<0&&idle>.25){emit(ox,oy-.034,oz-.004,0,-.05,.06,false,.0042);drip=.16+.42*idle*rnd()+.09*idle}
  }
  let count=0
  for(const d of particles){
   if(d.life<=0)continue
   d.life-=dt
   const {p,v,r,small}=d
   p.addScaledVector(v,dt);p.y-=G/2*dt*dt;v.y-=G*dt
   if(p.y<.01){
    d.life=0
    if(!small){pour(p.x,p.z,.05);if(!open)awake=1;if(rnd()<.5)emit(p.x,.012,p.z,(rnd()-.5)*.8,.3+.5*rnd(),(rnd()-.4)*.8,true,r*.5)}
    continue
   }
   m.position.copy(p);m.quaternion.setFromUnitVectors(up,axis.copy(v).normalize())
   m.scale.set(r,r+v.length()*(small?.0022:.0042),r)
   m.updateMatrix();drops.setMatrixAt(count++,m.matrix)
  }
  drops.count=count;drops.visible=count>0
  if(count)drops.instanceMatrix.needsUpdate=true
  if(awake){
   const steps=Math.max(1,Math.min(4,Math.round(dt*120)))
   for(let i=0;i<steps;i++)spread(dt/steps)
   upload();pool.visible=true
   // Su durulunca hesap da durur; ıslak döşeme kalır.
   rest=moving<.0004?rest+dt:0
   if(!open&&!near&&uniforms.flow.value<.01&&(rest>1.5||idle>45))awake=0
  }
 }
 return {flow,step,seep:LEAK.at,mouth:MOUTH.at,land:thin.land,
  power(v){lit.value=v},
  // Bir noktadaki su derinliği, mm
  depth(x,z){const i=Math.floor((x-X0)/CELL),j=Math.floor((z-Z0)/CELL);return i>=0&&j>=0&&i<N&&j<N?depth[j*N+i]:0},
  get running(){return stream.visible},get strength(){return power}}
}
