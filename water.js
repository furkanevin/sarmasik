import * as T from 'three'

// Çıkış ağzı, balistik damlalar, zemine çarpmalar ve ıslak yüzey.
// Her damla için ayrı çizim yerine bir kez ayrılmış iki örnek tamponu.
export function leak(scene,k,sfx){
 const x=9.2,z=-19.61,h=1.35
 k.start(()=>{
  k.cyl(k.copper,x,h,z-.089,.031,.178,Math.PI/2)
  for(const d of [-.064,-.016])k.cyl(k.gold,x,h,z+d,.041,.024,Math.PI/2)
  k.cyl(k.dark,x,h,z,.024,.004,Math.PI/2)
 })
 k.flush('Tahliye ağzı')
 const drops=new T.InstancedMesh(new T.SphereGeometry(1,6,4),
  new T.ShaderMaterial({transparent:true,depthWrite:false,
   vertexShader:`varying vec3 n,v;
    void main(){
     mat4 model=modelMatrix*instanceMatrix;
     vec4 wp=model*vec4(position,1.);
     mat3 b=mat3(model);
     n=b*(normal/vec3(dot(b[0],b[0]),dot(b[1],b[1]),dot(b[2],b[2])));
     v=cameraPosition-wp.xyz;
     gl_Position=projectionMatrix*viewMatrix*wp;
    }`,
   fragmentShader:`varying vec3 n,v;
    void main(){
     vec3 N=normalize(n),V=normalize(v),r=reflect(-V,N);
     float f=pow(1.-clamp(dot(N,V),0.,1.),2.);
     float highlight=pow(max(0.,dot(r,normalize(vec3(-.52,.65,.53)))),12.);
     float line=smoothstep(.71,.93,r.y);
     gl_FragColor=vec4(vec3(.06,.108,.113)+vec3(.26,.41,.46)*f+vec3(1.,.91,.69)*(line*.53+highlight*1.16),
       .16+.3*f+.38*highlight+.25*line);
    }`}),2400)
 drops.frustumCulled=false;drops.renderOrder=5;drops.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const uniforms={age:{value:0},size:{value:0},flow:{value:0},hit:{value:1.8}}
 const pool=new T.Mesh(new T.PlaneGeometry(3.26,3.89),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms,
  vertexShader:`varying vec2 p;
  void main(){p=vec2(position.x,1.86-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;
   uniform float age,size,flow,hit;
   void main(){
    vec2 d=p-vec2(0.,hit);
    float angle=atan(d.y,d.x);
    float boundary=length(d*vec2(1.09,.83))+.07*sin(angle*7.)+.049*cos(angle*13.)+.033*sin(p.x*44.+p.y*10.);
    float depth=size-boundary;
    float damp=smoothstep(-.034,.01,depth);
    if(damp<.01)discard;
    vec2 ripple=vec2(0.);
    for(int i=0;i<7;i++){
     float j=float(i),t=fract(age*1.56+j*.142857);
     vec2 delta=d-.36*vec2(sin(j*32.),cos(j*9.));
     float r=length(delta);
     ripple+=delta/max(r,.001)*sin((r-t*.78)*79.)*exp(-abs(r-t*.78)*19.)*(1.-t);
    }
    vec2 slope=.11*ripple*flow+.022*vec2(sin(p.y*46.),cos(p.x*53.))+.11*d*exp(-abs(depth)*55.);
    vec3 n=normalize(vec3(slope.x,1.,slope.y));
    vec3 v=normalize(cameraPosition-vec3(9.2,.006,-19.61)-vec3(p.x,0.,p.y));
    vec3 R=reflect(-v,n);
    vec2 roof=p+R.xz*2.27/max(.05,R.y);
    float reflection=exp(-abs(roof.x+1.8)*1.7-abs(roof.y-3.35)*3.);
    float rim=pow(1.-max(0.,dot(n,v)),4.);
    float foam=flow*exp(-length(d)*4.)*(.48+length(ripple));
    vec3 color=mix(vec3(.009,.016,.017),vec3(.16,.22,.23),rim)
     +vec3(1.,.76,.38)*reflection+vec3(.46,.58,.59)*(foam+length(ripple)*.22*flow+.047*exp(-abs(depth)*120.));
    gl_FragColor=vec4(color,damp*(.46+.29*rim+.17*flow));
   }`
 }))
 pool.rotation.x=-Math.PI/2;pool.position.set(x,.008,z+1.86);pool.renderOrder=3
 drops.visible=pool.visible=false;scene.add(pool,drops)
 const particles=Array.from({length:drops.count},()=>({life:0,p:new T.Vector3(),v:new T.Vector3()}))
 const m=new T.Object3D(),up=new T.Vector3(0,1,0),axis=new T.Vector3()
 let clock=0,rate=0,volume=0,noise=0,seed=952,next=0
 const rnd=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 function emit(px,py,pz,a,b,c,small){
  const d=particles[next++%particles.length]
  d.p.set(px,py,pz);d.v.set(a,b,c);d.life=1.15
  d.small=small;d.r=(small?.0014:.0019)+rnd()*(small?.0039:.0056)
 }
 return (dt,on,pressure,player)=>{
  if(!on&&!drops.visible&&!pool.visible)return
  clock+=dt
  const speed=3.67*Math.sqrt(pressure),target=speed*.487
  if(on){
   rate+=dt*1500
   while(rate>=1){
    rate--
    const spread=rnd()**2.9
    const a=(rnd()-.5)*(.17+spread*2.4),b=-.26+(rnd()-.5)*(.14+spread*1.95)
    const c=speed*(1-.41*spread*rnd()),age=rnd()*dt
    emit(x+a*age,h+b*age,z+c*age,a,b,c,false)
   }
   noise-=dt
   if(noise<0){if(Math.hypot(player.x-x,player.z-z)<6)sfx('spray');noise=1.17}
  }
  let count=0,hits=0
  for(const d of particles){
   if(d.life<=0)continue
   d.life-=dt
   const {p,v,r,small}=d
   p.addScaledVector(v,dt);p.y-=4.905*dt*dt;v.y-=9.81*dt
   if(p.y<.013){
    d.life=0
    if(!small){
     hits++
     for(let j=0;j<2;j++)emit(p.x,.016,p.z,(rnd()-.5)*2.7,.46+1.47*rnd(),(rnd()-.34)*2.32,true)
    }
    continue
   }
   m.position.copy(p);m.quaternion.setFromUnitVectors(up,axis.copy(v).normalize())
   m.scale.set(r,r+v.length()*(small?.0038:.012),r)
   m.updateMatrix();drops.setMatrixAt(count++,m.matrix)
  }
  drops.count=count;drops.visible=count>0
  if(count)drops.instanceMatrix.needsUpdate=true
  volume=T.MathUtils.clamp(volume+hits*.00029-dt*.001,0,1.07)
  pool.visible=volume>0
  uniforms.size.value=Math.sqrt(volume)*1.12
  uniforms.age.value=clock
  uniforms.flow.value=T.MathUtils.damp(uniforms.flow.value,hits?1:0,6,dt)
  if(on&&volume===0)uniforms.hit.value=target
 }
}
