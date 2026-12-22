import * as T from 'three'
import {surface} from './echo-light.js'
import {mergeGeometries} from './batches.js'

// Kaçış kapısı: antredeki cam kapının yanlış hatırlanan kopyası. Aynı iki kanat,
// aynı 2×3 cam, aynı göbek; ama basık, boyası kabarmış ve bir kolu düşmüş.
// Yerel eksen: z=0 duvarın yüzü, +z salona bakar.
export const DOOR={w:1.8,h:2.34,depth:.2}
// Tek darbeden yayılan çatlak: kırık ışınlar ve aralarını bağlayan kısa yaylar.
function crack(){
 const c=document.createElement('canvas'),g=c.getContext('2d'),n=512;c.width=c.height=n
 let seed=7
 const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 g.fillStyle='#000';g.fillRect(0,0,n,n);g.lineJoin='round'
 const ox=n*.62,oy=n*.4,rays=[]
 for(let i=0;i<11;i++){
  let a=i/11*6.283+.4*rand(),x=ox,y=oy
  const p=[[x,y]]
  for(let k=0,m=4+rand()*12;k<m;k++){a+=(rand()-.5)*.36;const s=14+rand()*24;x+=Math.cos(a)*s;y+=Math.sin(a)*s;p.push([x,y])}
  rays.push(p)
  for(let k=1;k<p.length;k++){g.strokeStyle=`rgba(255,255,255,${.95-.6*k/p.length})`;g.lineWidth=2.3-1.3*k/p.length;g.beginPath();g.moveTo(...p[k-1]);g.lineTo(...p[k]);g.stroke()}
 }
 rays.forEach((p,i)=>{
  const q=rays[(i+1)%rays.length]
  for(const k of [1,3])if(p[k]&&q[k]&&rand()<.62){g.strokeStyle=`rgba(255,255,255,${.7-.12*k})`;g.lineWidth=1.3;g.beginPath();g.moveTo(...p[k]);g.lineTo(...q[k]);g.stroke()}
 })
 g.fillStyle='#fff';g.beginPath();g.arc(ox,oy,3.2,0,7);g.fill()
 const t=new T.CanvasTexture(c);t.anisotropy=8
 return t
}
export function exitDoor(air,surfaces,x0,z0){
 const {w:W,h:H}=DOOR,group=new T.Group(),V=T.Vector3
 group.position.set(x0,0,z0)
 const wood={map:surfaces.oak.map,normal:surfaces.oak.normalMap,grime:surfaces.ceil.map,size:1.5,relief:.7,sat:.5,gain:1.7}
 // Boya, çıplak ahşaba kadar pul pul kalkmış. Alt kenar nemden kararmış.
 const peel=`
  float flake=rust(st*.83)*.55+rust(st*2.9)*.45;
  float bare=smoothstep(.3,.24,flake+.1*smoothstep(0.,.8,wp.y)-.06);
  vec3 coat=PAINT*(.6+3.*dot(base,vec3(.4)))*(.7+.5*flake);
  base=mix(coat,base*vec3(1.,.9,.8),bare);
  base*=mix(.32,1.,smoothstep(.02,.62,wp.y+.35*flake-.1));
  n=normalize(mix(n,g,.35+.3*(1.-bare)));sheen*=1.-.7*bare;`
 const paint=surface(air,{...wood,tint:0x8d8069,gloss:22,spec:.035,kind:{OWNUV:1},main:peel.replace('PAINT','vec3(.04,.055,.044)')})
 const moulding=surface(air,{...wood,tint:0x8d8069,gloss:22,spec:.035,kind:{OWNUV:1},main:peel.replace('PAINT','vec3(.031,.043,.034)')})
 const sill=surface(air,{...wood,tint:0x5e5140,gloss:16,spec:.03,kind:{OWNUV:1},main:'base*=.45+.9*smoothstep(.9,.1,abs(wp.x-('+x0.toFixed(2)+')));'})
 const metal={map:surfaces.leather.map,normal:surfaces.leather.normalMap,grime:surfaces.ceil.map,size:.09,relief:.16}
 // Yıllanmış pirinç: tutulan yerleri parlak, dipleri kararmış.
 const brass=surface(air,{...metal,tint:0x94703a,gloss:40,spec:.2,kind:{OWNUV:1,METAL:1},main:`
  float tarnish=damp(wp.xy*2.3)*.75+.25*rust(wp.xy*1.7);
  base=mix(vec3(.022,.018,.011),vec3(.085,.052,.017),tarnish);sheen*=.25+.75*tarnish;`})
 const iron=surface(air,{...metal,tint:0x2c2a27,gloss:20,spec:.09,kind:{OWNUV:1,METAL:1},main:'base=vec3(.035,.031,.027);'})
 const hole=new T.MeshBasicMaterial({color:0x010101})
 const breath={value:1}
 const glass=surface(air,{...metal,gloss:120,spec:.02,kind:{OWNUV:1},uniforms:{breath,crackMap:{value:crack()}},code:'uniform float breath;uniform sampler2D crackMap;',main:`
  // st.x: cam numarası + kenardan kenara konum.
  float id=floor(st.x/2.),px=st.x-id*2.;vec2 pane=vec2(px,st.y);
  float dirt=damp(wp.xy*.74+id*.13),film=damp(vec2(wp.x*3.7,wp.y*.42));
  vec2 edge=min(pane,1.-pane);
  float rim=1.-smoothstep(0.,.21,min(edge.x,edge.y)+.13*dirt);
  float line=id==3.?texture2D(crackMap,pane).r:0.;
  base=mix(vec3(.02,.0245,.0215),vec3(.011,.0105,.008),clamp(rim*.8+.55*smoothstep(.62,.25,film*.5+dirt*.5),0.,1.));
  base=mix(base,vec3(.12,.135,.125),line*.6);
  n=normalize(g+vec3(.05*sin(wp.x*23.+wp.y*5.),.05*sin(wp.y*17.+id*2.),0.)*(1.-rim)+(k-vec3(0.,0.,1.))*.35);
  sheen*=(1.-.85*rim)*(.35+.65*dirt);`})
 // Arkadaki odadan sızan sönük ışık, buzlu camın içinde.
 glass.fragmentShader=glass.fragmentShader.replace('gl_FragColor=vec4(col,1.);',`
  vec2 far=wp.xy-vec2(${(x0+.33).toFixed(2)},1.62);
  float leak=exp(-1.5*dot(far*vec2(1.,.8),far*vec2(1.,.8)))+.16;
  // Camın hemen arkasında kıpırdamadan duran bir karaltı.
  vec2 who=wp.xy-vec2(${(x0-.42).toFixed(2)},1.5);
  float body=smoothstep(.17,.07,length(who*vec2(1.,.82)))+smoothstep(.31,.16,length(max(abs(who-vec2(0.,-.62))-vec2(.1,.3),0.)));
  col+=vec3(.3,.62,.5)*.017*breath*leak*(1.-.9*rim)*(1.-.62*clamp(body,0.,1.))*(.55+.7*dirt)*(1.-.6*line);
  gl_FragColor=vec4(col,1.);`)
 const seamGlow=new T.ShaderMaterial({uniforms:{breath},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float breath;void main(){gl_FragColor=vec4(vec3(.3,.62,.5)*.05*breath,1.);}'})

 let sink=new Map()
 const put=(m,g)=>{if(!sink.has(m))sink.set(m,[]);sink.get(m).push(g);return g}
 // Pahlı dörtgen parça: ön yüz bx kadar içeride, bz kadar yukarıda. Damar uzun kenarı izler.
 let shift=0
 function block(m,x,y,z,w,h,d,bx=.004,bz=bx,along=h>w){
  const X=w/2,Y=h/2,f=z+d/2,p=[],uv=[],o=shift+=.37
  const ring=(i,zz)=>[[-X+i,-Y+i,zz],[X-i,-Y+i,zz],[X-i,Y-i,zz],[-X+i,Y-i,zz]]
  const a=ring(bx,f),b=ring(0,f-bz),c=ring(0,z-d/2)
  const quad=(...q)=>{for(const i of [0,1,2,0,2,3]){const [u,v,s]=q[i];p.push(x+u,y+v,s);uv.push(...(along?[u+s+o,y+v+o]:[y+v+s+o,x+u+o]))}}
  quad(...a)
  for(let i=0;i<4;i++){const j=(i+1)%4;quad(b[i],b[j],a[j],a[i]);quad(c[i],c[j],b[j],b[i])}
  quad(c[1],c[0],c[3],c[2])
  return put(m,flat(p,uv))
 }
 function flat(p,uv){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  return g
 }
 // Pervazın profili kapının üç yanını 45° gönyeyle dolaşır. u dışa, v öne.
 function frame(m,profile){
  const p=[],uv=[],corner=(u,v)=>[[-W/2-u,0,v],[-W/2-u,H+u,v],[W/2+u,H+u,v],[W/2+u,0,v]]
  let run=0
  for(let k=0;k<profile.length-1;k++){
   const [u0,v0]=profile[k],[u1,v1]=profile[k+1],a=corner(u0,v0),b=corner(u1,v1),next=run+Math.hypot(u1-u0,v1-v0)
   for(let i=0;i<3;i++)for(const [q,r,s] of [[a,i,run],[a,i+1,run],[b,i+1,next],[a,i,run],[b,i+1,next],[b,i,next]]){
    p.push(...q[r]);uv.push(s,i===1?q[r][0]+7:q[r][1]+i)
   }
   run=next
  }
  put(m,flat(p,uv))
 }
 // Yatay korniş; iki ucu aynı profille döner.
 function cornice(m,half,y,profile){
  const p=[],uv=[]
  const at=(o,v,s)=>[[-half-o,y+v,0],[-half-o,y+v,o],[half+o,y+v,o],[half+o,y+v,0]][s]
  let run=0
  for(let k=0;k<profile.length-1;k++){
   const [o0,v0]=profile[k],[o1,v1]=profile[k+1],next=run+Math.hypot(o1-o0,v1-v0)
   for(let s=0;s<3;s++)for(const [o,v,i,t] of [[o0,v0,s,run],[o0,v0,s+1,run],[o1,v1,s+1,next],[o0,v0,s,run],[o1,v1,s+1,next],[o1,v1,s,next]]){
    const q=at(o,v,i);p.push(...q);uv.push(t,q[0]+q[2])
   }
   run=next
  }
  put(m,flat(p,uv))
 }
 const lathe=(m,x,y,z,profile,rx=0,n=20)=>put(m,new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),n).rotateX(rx).translate(x,y,z))
 function screw(m,x,y,z,turn){
  put(m,new T.SphereGeometry(.0058,10,5,0,6.29,0,1.57).rotateX(Math.PI/2).scale(1,1,.5).translate(x,y,z))
  put(hole,new T.BoxGeometry(.0092,.0014,.0012).rotateZ(turn).translate(x,y,z+.0026))
 }
 function build(map,to){
  for(const [m,gs] of map){const mesh=new T.Mesh(mergeGeometries(gs),m);to.add(mesh)}
 }

 // Kasa: söve, binili dayanak, eşik.
 for(const s of [-1,1]){
  block(paint,s*(W/2+.02),H/2,-DOOR.depth/2,.04,H,DOOR.depth,.002)
  block(moulding,s*(W/2-.009),H/2,-.128,.02,H,.05,.003)
 }
 block(paint,0,H+.02,-DOOR.depth/2,W+.08,.04,DOOR.depth,.002)
 block(moulding,0,H-.009,-.128,W,.02,.05,.003)
 block(sill,0,.011,-.045,W+.02,.022,.31,.012,.012,false)
 block(iron,0,.024,-.062,W-.02,.007,.03,.003,.003,false)
 // Pervaz: iç yuva, düz tabla, damla ve dış kaval.
 frame(moulding,[[.006,-.004],[.006,.012],[.011,.017],[.017,.018],[.02,.024],[.026,.029],[.034,.031],[.04,.029],[.043,.024],[.05,.0235],[.1,.0235],[.104,.03],[.109,.037],[.117,.043],[.127,.046],[.137,.045],[.146,.039],[.151,.031],[.153,.022],[.153,-.004]])
 for(const s of [-1,1]){
  block(paint,s*(W/2+.081),.11,.027,.168,.22,.062,.006)
  block(moulding,s*(W/2+.081),.229,.026,.172,.018,.068,.007)
  // Yan duvar süpürgeliği taban takozuna yaslanıyor; köşe takozları gönyeyi örtüyor.
  block(paint,s*(W/2+.081),H+.079,.03,.17,.166,.056,.006)
  for(const [r,d] of [[.058,.062],[.045,.067],[.021,.07]])lathe(moulding,s*(W/2+.081),H+.079,0,[[0,d],[r*.72,d],[r*.9,d-.003],[r,d-.008],[r,.05]],Math.PI/2,28)
 }
 cornice(moulding,W/2+.166,H+.16,[[.0,0],[.034,0],[.036,.008],[.04,.013],[.041,.03],[.05,.036],[.061,.047],[.068,.061],[.072,.066],[.086,.067],[.088,.071],[.088,.09],[.083,.096],[.0,.104]])

 build(sink,group)

 // Kanatlar
 const LW=W/2-.004,ST=.112,low=.032,top=H-.006,mid=-.082,TH=.046
 function lever(side,sag){
  const x=side*-1*(LW/2-ST/2),y=1.035,z=mid+TH/2
  // Ayna: iki ucu dilimli, uzun pirinç plaka.
  const s=new T.Shape(),w=.0235,h=.128
  s.moveTo(-w,-h);s.quadraticCurveTo(-w*.9,-h-.013,-.011,-h-.013);s.quadraticCurveTo(-.007,-h-.026,0,-h-.027);s.quadraticCurveTo(.007,-h-.026,.011,-h-.013);s.quadraticCurveTo(w*.9,-h-.013,w,-h)
  s.lineTo(w,h);s.quadraticCurveTo(w*.9,h+.013,.011,h+.013);s.quadraticCurveTo(.007,h+.026,0,h+.027);s.quadraticCurveTo(-.007,h+.026,-.011,h+.013);s.quadraticCurveTo(-w*.9,h+.013,-w,h)
  put(brass,new T.ExtrudeGeometry(s,{depth:.0028,bevelThickness:.0022,bevelSize:.0024,bevelSegments:2,curveSegments:7}).translate(x,y-.028,z+.002))
  for(const k of [-1,1])screw(brass,x,y-.028+k*.118,z+.0068,.7+k*.5+side)
  lathe(brass,x,y,z+.006,[[0,.052],[.0085,.052],[.009,.046],[.0085,.03],[.0095,.016],[.013,.01],[.0185,.006],[.0205,.002],[.0205,0]],Math.PI/2,24)
  // Kol: ince boyun, avuca oturan şişkin orta, kıvrılan uç.
  const dir=side,curve=new T.CatmullRomCurve3([[0,0],[.02,.0025],[.048,.0045],[.078,.001],[.1,-.005],[.112,-.0035],[.1145,.005],[.108,.0095]].map(([a,b])=>new V(a*dir,b,0)))
  const n=30,tube=new T.TubeGeometry(curve,n,1,12),pos=tube.attributes.position,c=new V(),v=new V()
  for(let i=0;i<=n;i++){
   const t=i/n,r=.0062+.0032*Math.sin(Math.PI*Math.min(1,t*1.25))**2-.0022*Math.max(0,t-.75)*4
   curve.getPointAt(t,c)
   for(let j=0;j<=12;j++){const q=i*13+j;v.fromBufferAttribute(pos,q).sub(c);v.y*=r*1.18;v.x*=r;v.z*=r*.82;v.add(c);pos.setXYZ(q,v.x,v.y,v.z)}
  }
  tube.computeVertexNormals()
  put(brass,tube.rotateZ(-side*sag).translate(x,y,z+.05))
  put(brass,new T.SphereGeometry(.0066,12,8).translate(...new V(.108*dir,.0095,0).applyAxisAngle(new V(0,0,1),-side*sag).add(new V(x,y,z+.05)).toArray()))
  put(brass,new T.SphereGeometry(.0118,16,10).scale(1,1,.8).translate(x,y,z+.052))
  // Anahtar deliği
  lathe(brass,x,y-.092,z+.0055,[[.0125,0],[.0125,.0016],[.0105,.0028],[.0085,.0028]],Math.PI/2,20)
  put(hole,new T.CircleGeometry(.0044,14).translate(x,y-.089,z+.0074))
  put(hole,new T.PlaneGeometry(.0042,.015).translate(x,y-.098,z+.0074))
 }
 const leaves=[-1,1].map(side=>{
  sink=new Map()
  const inner=LW-2*ST
  // side: menteşe tarafı. Dikmeler, sonra zıvanalı kayıtlar.
  for(const s of [-1,1])block(paint,s*(LW-ST)/2,(low+top)/2,mid,ST,top-low,TH,.0035)
  const rails=[[low,.205],[.72,.848],[1.262,1.29],[1.7,1.728],[2.218,top]]
  rails.forEach(([a,b],i)=>block(paint,0,(a+b)/2,mid-.0015,inner+.004,b-a,i===2||i===3?.036:TH-.003,.0035,.0035,false))
  // Göbek: çevrede çıta, içeride eğimli tabla.
  const gy=(.205+.72)/2,gh=.72-.205
  block(paint,0,gy,mid-.004,inner,gh,.012,.001)
  block(paint,0,gy,mid+.004,inner-.052,gh-.052,.022,.052,.013,true)
  function bead(x,y,w,h,z,t=.012,d=.012){
   for(const s of [-1,1]){
    block(moulding,x+s*(w-t)/2,y,z,t,h,d,.0045,.006,true)
    block(moulding,x,y+s*(h-t)/2,z,w-2*t+.004,t,d,.0045,.006,false)
   }
  }
  bead(0,gy,inner,gh,mid+.0135,.02,.02)
  const M=.026,pane=(inner-M)/2
  for(let r=1;r<4;r++){
   const a=rails[r][1],b=rails[r+1][0],y=(a+b)/2,h=b-a
   block(paint,0,y,mid-.0015,M,h+.004,.036,.0035)
   for(const s of [-1,1]){
    const x=s*(pane+M)/2,id=(r-1)*4+(side>0?2:0)+(s>0?1:0)
    const g=new T.PlaneGeometry(pane,h),uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*.999+id*2)
    put(glass,g.translate(x,y,mid+.001))
    bead(x,y,pane,h,mid+.009,.0105,.013)
   }
  }
  // Orta birleşimde binili çıta yalnız sağ kanatta.
  if(side>0)block(moulding,-(LW/2-.004),(low+top)/2,mid+TH/2+.006,.034,top-low-.01,.013,.006)
  for(const y of [.3,1.2,2.07]){
   const hx=side*(LW/2+.002),hz=mid+TH/2+.006
   lathe(iron,hx,y,hz,[[0,-.053],[.0045,-.052],[.0068,-.046],[.0068,.046],[.0045,.052],[0,.053]],0,12)
   for(const dy of [-.0155,.0155])lathe(hole,hx,y+dy,hz,[[.007,-.0009],[.007,.0009]],0,12)
   block(iron,hx-side*.019,y,mid+TH/2+.0012,.036,.088,.0026,.001)
   for(const dy of [-.03,0,.03])screw(iron,hx-side*(.022+.006*(dy?1:-1)),y+dy,mid+TH/2+.0024,y*7+dy*90)
  }
  lever(side,side<0?.62:.03)
  const leaf=new T.Group(),px=side*(LW/2+.002),pz=mid+TH/2+.006
  for(const gs of sink.values())for(const g of gs)g.translate(-px,0,-pz)
  build(sink,leaf)
  leaf.position.set(side*(W/2-.002),0,pz)
  // Kanatlar tam kapanmıyor: biri aralık, öbürü menteşesinden sarkık.
  leaf.rotation.y=side>0?.026:-.004
  leaf.rotation.z=side<0?.0022:0
  group.add(leaf)
  return leaf
 })
 const back=new T.Mesh(new T.PlaneGeometry(W,H).translate(0,H/2,-DOOR.depth+.012),seamGlow)
 group.add(back)
 return {group,leaves,breath}
}
