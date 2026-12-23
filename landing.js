import * as T from 'three'

// Merdiven, üst sahanlık ve kilitli kapı. Merdiven boşluğu tavanı keser: 4,4 m'lik
// tavanın altında, 2,8 m'deki sahanlığa insan boyunda bir kapı sığmıyordu.
export const WELL={x:-1.72,z:-1.85,top:5.56}
export const LANDING=2.827
const slope=.175/.3,tilt=Math.atan(slope),stretch=1/Math.cos(tilt)
// Basamak burunlarından geçen çizgi
const nosing=z=>(1.8-z)*slope+.027

// Sahanlık apliğinin ışığı. Gerçek bir PointLight antredeki her pikselde hesaplanıp
// kare başına yaklaşık 1 ms yiyordu. Aynı BRDF yalnız merdiven boşluğunda çalışır.
const glowColor=new T.Color(0xffbd85).multiplyScalar(3.9).toArray().map(v=>v.toFixed(4)).join()
export function wellLit(m){
 const base=m.onBeforeCompile
 m.onBeforeCompile=sh=>{
  base.call(m,sh)
  sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
   vec3 wellAt=cameraPosition-vViewPosition*mat3(viewMatrix);
   vec3 wellTo=vec3(-3.441,4.93,-4.12)-wellAt;float wellFar=length(wellTo);
   if(wellFar<3.6&&wellAt.x<-1.1&&wellAt.y>2.55&&wellAt.z>-5.3){
    IncidentLight lamp;lamp.direction=normalize(mat3(viewMatrix)*wellTo);lamp.visible=true;
    lamp.color=vec3(${glowColor})*getDistanceAttenuation(wellFar,3.6,2.)*smoothstep(-1.1,-1.75,wellAt.x);
    RE_Direct(lamp,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
   }`)
 }
 // Sarmalayan işlevin metni hep aynı; önbellek anahtarına içteki shader da girsin.
 m.customProgramCacheKey=()=>'bosluk'+base.toString()
 return m
}

export function stairway({scene,add,box,ball,into,part,place,surfaces:{oak,trim,floor},brass,black,fittings}){
 const {rounded,turned,bead,screw,escutcheon,lever,bronze,iron,recess,sconce}=fittings
 const pi=Math.PI,V=T.Vector3
 function smooth(profile,n=30){
  return new T.CatmullRomCurve3(profile.map(([r,y])=>new V(r,y,0)),false,'centripetal').getPoints(n).map(p=>[Math.max(0,p.x),p.y])
 }
 const spindle=smooth([[.019,0],[.027,.012],[.027,.03],[.016,.045],[.014,.075],[.024,.13],[.031,.2],[.029,.27],[.02,.36],[.014,.47],[.012,.58],[.013,.68],[.017,.76],[.024,.79],[.024,.81],[.015,.83],[.014,.87],[.024,.9],[.027,.925],[.027,.945],[.019,.96],[.019,1]])
 // İki kare ucu olan torna parmaklık; boyu bulunduğu aralığa göre uzar.
 function baluster(z,y0,y1){
  const end=.075,h=y1-y0-2*end
  add(new T.BoxGeometry(.044,end+.05,.044),oak,-1.87,y0+end/2-.025,z)
  add(new T.BoxGeometry(.044,end+.05,.044),oak,-1.87,y1-end/2+.025,z)
  add(new T.LatheGeometry(spindle.map(([r,y])=>new T.Vector2(r,y*h)),12),oak,-1.87,y0+end,z)
 }
 // Avuca oturan küpeşte kesiti, tek parça ekstrüzyon
 const grip=new T.Shape()
 grip.moveTo(-.026,-.05);grip.lineTo(.026,-.05);grip.lineTo(.029,-.026);grip.bezierCurveTo(.032,-.012,.062,-.016,.062,.008)
 grip.bezierCurveTo(.062,.034,.036,.045,0,.045);grip.bezierCurveTo(-.036,.045,-.062,.034,-.062,.008)
 grip.bezierCurveTo(-.062,-.016,-.032,-.012,-.029,-.026);grip.closePath()
 function handrail(y,z0,z1,rx){
  const len=(z0-z1)*(rx?stretch:1)
  const g=new T.ExtrudeGeometry(grip,{depth:len,steps:1,bevelEnabled:false,curveSegments:5}).translate(0,0,-len/2)
  g.computeVertexNormals()
  add(g,trim,-1.87,y,(z0+z1)/2,rx)
 }
 function newel(z,low,high,drop){
  const h=high-low,size=.152
  box(oak,-1.87,low+h/2,z,size,h,size)
  // Dört yüzde ince çıtalı göbek
  for(const k of [-1,1]){
   for(const [y0,y1] of [[Math.max(low+.24,high-1.02),high-.27]]){
    for(const s of [-1,1]){
     box(trim,-1.87+k*(size/2+.004),(y0+y1)/2,z+s*.05,.014,y1-y0,.011)
     box(trim,-1.87+s*.05,(y0+y1)/2,z+k*(size/2+.004),.011,y1-y0,.014)
     box(trim,-1.87+k*(size/2+.004),s<0?y0:y1,z,.014,.011,.1)
     box(trim,-1.87,s<0?y0:y1,z+k*(size/2+.004),.1,.011,.014)
    }
   }
  }
  for(const [y,w,t] of [[high-.215,.182,.024],[high-.012,.19,.03],[high+.012,.216,.022]])rounded(trim,-1.87,y,z,w,t,w,.008)
  turned(oak,-1.87,high+.022,z,smooth([[.066,0],[.07,.008],[.05,.02],[.036,.032],[.036,.044],[.06,.06],[.083,.092],[.09,.126],[.08,.165],[.05,.195],[.02,.208],[0,.212]],26),0,32)
  if(drop)turned(oak,-1.87,low,z,smooth([[0,-.12],[.02,-.116],[.046,-.09],[.05,-.066],[.034,-.04],[.036,-.026],[.06,-.014],[.06,0]],16),0,28)
  else for(const [w,t,y] of [[.226,.13,.065],[.196,.026,.142]])rounded(trim,-1.87,y,z,w,t,w,.007)
 }

 // z boyunca uzanan kiriş: damar enine değil boyuna aksın.
 function beam(x,y,z,w,h,d,rx=0){
  const g=new T.BoxGeometry(w,h,d),a=g.attributes.position
  for(let i=0;i<24;i++)g.attributes.uv.setXY(i,(i<8?a.getY(i):a.getX(i))/1.9+.13,a.getZ(i)/1.9+y)
  add(g,oak,x,y,z,rx)
 }
 for(let i=0;i<16;i++){
  const z=1.35-i*.3,h=(i+1)*.175
  box(oak,-2.82,h/2,z,1.95,h,.301)
  rounded(trim,-2.82,h+.004,z+.004,1.92,.046,.338,.012)
  box(trim,-2.82,h-.03,z+.157,1.92,.024,.022)
 }
 // Kapalı limon kirişi: basamak uçları içinde kalır, parmaklıklar başlığına oturur.
 const mid=-.9,run=4.5
 beam(-1.845,nosing(mid)-.15,mid,.088,.42/stretch,run*stretch,tilt)
 box(trim,-1.845,nosing(mid)+.075,mid,.142,.034,run*stretch,0,0,tilt)
 box(trim,-1.79,nosing(mid)-.338,mid,.03,.032,run*stretch,0,0,tilt)
 box(trim,-1.795,nosing(mid)+.045,mid,.022,.022,run*stretch,0,0,tilt)
 const top=z=>nosing(z)+.095,rail=z=>nosing(z)+.83
 for(let j=0;j<31;j++){
  const z=1.35-(j+.5)*4.5/31
  if(Math.abs(z+1.05)<.1||z>1.24)continue
  baluster(z,top(z)-.012,rail(z)-.042)
 }
 handrail(rail(mid),1.35,-3.15,tilt)
 newel(1.35,0,1.24);newel(-1.05,1.3,2.79,true);newel(-3.15,2.36,4.01,true)
 // Sahanlık kenarı ve duvara kadar süren korkuluk
 box(oak,-2.82,1.39,-4.16,1.95,2.78,1.71)
 box(floor,-2.82,LANDING-.014,-4.15,1.96,.028,1.68)
 beam(-1.845,2.677,-4.09,.088,.42,1.8)
 box(trim,-1.845,2.902,-4.09,.142,.034,1.8)
 box(trim,-1.79,2.489,-4.09,.03,.032,1.8);box(trim,-1.795,2.872,-4.09,.022,.022,1.8)
 handrail(3.752,-3.15,-5,0)
 for(let j=0;j<12;j++)baluster(-3.3-j*.138,2.914,3.712)
 box(oak,-1.87,3.41,-4.962,.13,1.02,.076)
 for(const y of [3.925,3.944])rounded(trim,-1.87,y,-4.955,.13+(y-3.925)*2,.022,.1+(y-3.925)*2,.006)
 // Merdiven altı lambrisi. Gerçek aralıklar uzaktan bir pikselin altına inip kesik
 // çizgilere bölünüyordu: tahtalar bitişik, derz ise pikselin kapladığı alana göre
 // süzülerek boyanıyor. Yakında V kanal, uzakta yumuşakça kaybolan bir gölge.
 const siding=oak.clone(),bare=oak.onBeforeCompile,PLANK=.168
 siding.onBeforeCompile=sh=>{
  bare.call(siding,sh)
  sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float run=vRoom.z/${PLANK},foot=max(fwidth(vRoom.z),.0006);
   float off=abs(fract(run+.5)-.5)*${PLANK};
   vec2 wide=vec2(.0034,.0125);
   vec2 cover=clamp((wide+foot*.5-off)/foot,0.,1.)*min(vec2(1.),2.*wide/foot);
   diffuseColor.rgb*=(1.-.72*cover.x)*(1.-.2*cover.y);`)
 }
 siding.customProgramCacheKey=()=>'lambri'
 for(let j=0;j<37;j++){
  const z=1.176-(j+.5)*PLANK,h=z<-3.1?2.6:nosing(z)-.25
  if(h>.05)box(siding,-1.836,h/2,z,.032,h,PLANK)
 }
 box(trim,-1.812,.085,-1.98,.03,.17,6.04);rounded(trim,-1.808,.178,-1.98,.026,.022,6.04,.006)

 // Duvar tarafındaki süpürgelik basamakları izler, yatay lambri onunla biter.
 beam(-3.774,nosing(mid)-.055,mid,.05,.34/stretch,run*stretch+.2,tilt)
 box(trim,-3.764,nosing(mid)+.128,mid,.076,.036,run*stretch+.2,0,0,tilt)
 box(trim,-3.745,.6,1.56,.13,1.2,.075);rounded(trim,-3.735,1.2,1.56,.16,.032,.105,.008)
 box(trim,-3.784,LANDING+.08,-4.13,.034,.16,1.74);box(trim,-3.777,LANDING+.171,-4.13,.046,.022,1.74)

 // --- Kapı -------------------------------------------------------------
 const W=.88,D=2.06,cx=-2.84,leaf=new Map(),handle=new Map(),behind=new Map(),hy=1.005,hx=W/2-.062
 place(cx,-5,0,()=>{
  // Süpürgelikler pervaza dayanır.
  for(const [a,b] of [[-.96,-.62],[.62,.9]]){box(trim,(a+b)/2,.08,.016,b-a,.16,.034);box(trim,(a+b)/2,.171,.023,b-a,.022,.046)}
  for(const k of [-1,1]){
   box(oak,k*(W/2+.018),D/2,-.085,.036,D,.21)
   box(black,k*(W/2-.006),D/2,-.1,.02,D,.03)
   // Kademeli pervaz, kaide ve başlık takozları
   box(oak,k*(W/2+.094),D/2+.01,.02,.132,D+.02,.04)
   for(const [x,w,d] of [[.036,.016,.054],[.056,.012,.047],[.145,.026,.062],[.123,.01,.05]])box(trim,k*(W/2+x),D/2+.01,d/2,w,D+.02,d)
   rounded(trim,k*(W/2+.094),.125,.038,.156,.25,.076,.006)
   rounded(trim,k*(W/2+.094),D+.082,.038,.152,.152,.076,.005)
   turned(trim,k*(W/2+.094),D+.082,.072,smooth([[.056,0],[.056,.007],[.047,.012],[.041,.006],[.033,.006],[.024,.013],[.01,.016],[0,.016]],16),pi/2,36)
  }
  box(oak,0,D+.018,-.085,W+.07,.036,.21);box(black,0,D-.006,-.1,W,.02,.03)
  box(oak,0,D+.082,.02,W+.05,.136,.04)
  for(const [y,h,d] of [[.02,.016,.054],[.04,.012,.047],[.137,.022,.056]])box(trim,0,D+y,d/2,W+.05,h,d)
  for(const [y,h,w,d] of [[.172,.028,1.24,.1],[.2,.03,1.3,.14],[.226,.024,1.36,.172],[.244,.014,1.33,.15]])rounded(trim,0,D+y,d/2,w,h,d,.005)
  box(trim,0,.002,-.05,W,.012,.22)
  // Kasanın arkasını kapatan levha. Ardındaki oda (loft.js) yalnız tutsakken kurulu durur; o zaman kalkar.
  into(behind,()=>box(black,0,D/2,-.182,W+.1,D+.1,.02))

  into(leaf,()=>{
   const zf=-.028,t=.044,z=zf-t/2,stile=.118,gap=.004,low=.024
   const w=W-2*gap,h=D-gap-low,half=w/2,face=(x,y,a,b)=>box(oak,x,y,z,a,b,t)
   for(const k of [-1,1])face(k*(half-stile/2),low+h/2,stile,h)
   const rails=[[low,.245],[.9,1.09],[low+h-.125,low+h]],muntin=.098
   for(const [a,b] of rails)face(0,(a+b)/2,w-2*stile+.002,b-a)
   for(let r=0;r<2;r++){
    const y0=rails[r][1],y1=rails[r+1][0],pw=(w-2*stile-muntin)/2,ph=y1-y0
    face(0,(y0+y1)/2,muntin,ph+.002)
    for(const k of [-1,1]){
     const x=k*(muntin+pw)/2,y=(y0+y1)/2
     field(x,y,zf-.022,pw+.004,ph+.004)
     for(const s of [-1,1]){
      for(const [o,zz,q] of [[.007,-.002,.016],[.018,-.01,.012]]){
       rounded(trim,x+s*(pw/2-o),y,zf+zz-.004,q,ph-2*o+q,q,.004)
       rounded(trim,x,y+s*(ph/2-o),zf+zz-.004,pw-2*o+q,q,q,.004)
      }
     }
    }
   }
   // Sökülen tahtaların çivi delikleri
   for(const [y,s] of [[.71,-1],[1.32,1],[1.77,-1]])for(const k of [-1,1])for(const j of [0,1])
    ball(recess,k*(half-.05+.013*j),y+s*k*.05+j*.047,zf,.0045,.0045,.0016)
   escutcheon(hx,hy,zf)
   // Anahtar öbür taraftan takılı: delikte ucu parlıyor.
   ball(brass,hx,hy-.081,zf+.0163,.0042,.0042,.0012)
  })
  into(handle,()=>lever(hx,hy,-.028))
  // Üç menteşe: yapraklar kasaya ve kanada gömülü, mil önde.
  for(const y of [.23,1.03,1.83]){
   const x=-W/2+.002
   for(const k of [-1,1])rounded(bronze,x+k*.02,y,-.0275,.036,.1,.003,.001)
   for(let j=0;j<5;j++)turned(brass,x,y-.05+j*.0202,-.02,[[0,0],[.0072,0],[.008,.001],[.008,.0182],[.0072,.0192],[0,.0192]],0,14)
   for(const k of [-1,1])ball(brass,x,y+k*.054,-.02,.0066,.007,.0066)
   for(const k of [-1,1])for(const j of [-1,1])screw(x+k*.024,y+j*.032,-.0255,.8)
  }
 },LANDING)
 // Pahlı göbek: dış kenar kiniş içinde, ortası öne çıkar.
 function field(x,y,z,w,h){
  const b=.052,d=.013,g=new T.BufferGeometry(),p=[],uv=[]
  const o=[[-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]]
  const i=[[-w/2+b,-h/2+b,d],[w/2-b,-h/2+b,d],[w/2-b,h/2-b,d],[-w/2+b,h/2-b,d]]
  const quad=(a,b,c,e)=>{for(const v of [a,b,c,a,c,e]){p.push(...v);uv.push((v[0]+x)/1.9+.37,(v[1]+y)/1.9)}}
  for(let j=0;j<4;j++)quad(o[j],o[(j+1)%4],i[(j+1)%4],i[j])
  quad(...i)
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
  add(g,oak,x,y,z)
 }
 place(-3.8,0,pi/2,()=>sconce(4.12,4.76,0))

 // Kapıdan sökülüp köşeye dayanmış iki tahta, çivileri üstünde
 for(const [x,z,w,h,ry,rz] of [[-3.655,-4.86,.17,1.74,.12,.045],[-3.7,-4.63,.15,1.52,1.42,.02]]){
  const g=new T.Matrix4().makeRotationFromEuler(new T.Euler(rz*.8,ry,rz,'YXZ')).setPosition(x,LANDING,z)
  const at=(geo,m,u,v,q)=>{geo.translate(u,v,q).applyMatrix4(g);add(geo,m,0,0,0)}
  at(plank(w,h),trim,0,h/2,0)
  for(const v of [.09,h-.11])for(const k of [-1,1]){
   const curve=new T.CatmullRomCurve3([new V(0,0,-.01),new V(0,0,.028),new V(k*.004,-.008,.045),new V(k*.013,-.022,.05)])
   at(new T.TubeGeometry(curve,7,.0021,6),iron,k*.041,v,.012)
  }
 }
 function plank(w,h){
  const g=new T.BoxGeometry(w,h,.024,3,9,1),a=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),end=Math.abs(y)>h/2-.001
   a.setXYZ(i,x+.004*Math.sin(y*6),y+(end?.017*Math.sin(x*61+y):0),a.getZ(i)+.006*Math.sin(y*2.1))
   uv.setXY(i,x/1.6+.21,y/1.6)
  }
  g.computeVertexNormals();return g
 }

 // Eşikten sızan ışık. Kimseyi göstermez, önünde duran iki ayağın gölgesi yeter.
 const u={lit:{value:1},feet:{value:0},foot:{value:.7}}
 const seep=(floorGlow)=>new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform float lit,feet,foot;
  void main(){float x=v.x-.5,soft=${floorGlow?'.026+.05*(1.-v.y)':'.03'};
   float a=smoothstep(soft,-soft,abs(x-foot)-.045)+smoothstep(soft,-soft,abs(x-foot-.21)-.045);
   float edge=${floorGlow?'smoothstep(.5,.21+.13*v.y,abs(x))':'smoothstep(.5,.47,abs(x))'}*(1.-.92*feet*min(1.,a));
   gl_FragColor=vec4(vec3(1.,.55,.2)*lit*edge*${floorGlow?'.16*pow(v.y,3.4)*smoothstep(1.,.97,v.y)':'1.5'},1.);}`})
 const strip=new T.Mesh(new T.PlaneGeometry(W-.02,.017),seep(false));strip.position.set(cx,LANDING+.0165,-5.036)
 const pool=new T.Mesh(new T.PlaneGeometry(1.2,.46).rotateX(-pi/2),seep(true));pool.position.set(cx,LANDING+.0105,-4.8)

 const door=part(leaf,new V(cx-W/2,LANDING,-5.02)),grip2=part(handle,new V(cx+hx,LANDING+hy,-5.028))
 door.attach(grip2);scene.add(strip,pool)
 return {door,back:part(behind,new V(cx,LANDING,-5.18)),handle:grip2,glow:u,box:[cx-.44,cx+.44,LANDING+.02,LANDING+D,-5.04,-4.93]}
}

// Kilitli kapının davranışı. Üç denemede anlatacağını anlatıp susar; anahtarı,
// günlük kaydı ya da başka bir vaadi yok ki bulmaca sanılmasın.
export function lockedDoor({door,handle,glow},{say,sfx}){
 let tries=0,t=0,stage=null,dt=0
 const ease=T.MathUtils.smootherstep
 return {
  // held: kapıyı captive.js yönetiyor; olaylar ve Bahçıvan'ın girişi beklesin.
  held:false,get busy(){return !!stage||this.held},
  use(){
   if(stage)return
   tries++;t=0;stage=tries===1?'ilk':tries===2?'kol':'son'
   sfx('locked')
   say(tries===1?'Kilitli. Anahtar öbür taraftan takılı.':tries===2?'Kolu bıraktım.':'Açılmıyor.',tries===2?1500:3000)
  },
  update(d){
   if(!stage)return false
   dt=Math.min(d,.05);const last=t;t+=dt
   const at=s=>last<s&&t>=s
   // Kol iki kez dibe vurur, kanat kilide dayanınca milimetrik oynar.
   const press=ease(t,0,.13)-ease(t,.27,.4)+.86*(ease(t,.46,.57)-ease(t,.7,.86))
   let turn=.62*press
   door.rotation.y=-.0042*press*(1+.35*Math.sin(t*71))
   if(stage==='ilk'){
    // Işık önce yürüyüp gelen iki ayakla kesilir, sonra söner.
    if(at(1.5))sfx('arkasi')
    if(at(2.9))sfx('arkasi')
    glow.foot.value=T.MathUtils.lerp(.62,-.1,ease(t,1.3,3.4));glow.feet.value=ease(t,1.2,1.5)
    if(t>4.4)glow.lit.value=1-ease(t,6.1,6.55)
    if(at(6.1))sfx('button')
    if(t>6.7)stage=null
   }else if(stage==='kol'){
    // Oyuncu bıraktıktan sonra kol bir daha, çok yavaş iner.
    turn+=.62*(ease(t,2.3,4.1)-ease(t,5.2,6.4))
    if(at(2.3))sfx('kol')
    if(at(4))say('Biri öbür taraftan yokluyor.',2800)
    if(t>6.5)stage=null
   }else if(t>1)stage=null
   handle.rotation.z=turn
   if(!stage){handle.rotation.z=0;door.rotation.y=0}
   return true
  }
 }
}
