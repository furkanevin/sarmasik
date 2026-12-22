import * as T from 'three'
import {surface} from './echo-light.js'
import {mergeGeometries} from './batches.js'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'

// Eldeki fener. Yerel eksen: gövde z boyunca, ışık -z'ye. El, eklem ve kemiklerin
// etrafına örülen bir uzaklık alanından çıkıyor; parmaklar gövdeye gerçekten sarılıyor.
const ROD=.0172
const mix=(a,b,t)=>a+(b-a)*t,sat=t=>Math.min(1,Math.max(0,t))
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*h*k/6}
function bone(x,y,z,b){
 const ax=b[0],ay=b[1],az=b[2],bx=b[3],by=b[4],bz=b[5],ra=b[6],rb=b[7]
 const dx=bx-ax,dy=by-ay,dz=bz-az,t=sat(((x-ax)*dx+(y-ay)*dy+(z-az)*dz)/(dx*dx+dy*dy+dz*dz))
 const u=x-ax-dx*t,v=y-ay-dy*t,w=z-az-dz*t
 return Math.sqrt(u*u+v*v+w*w)-mix(ra,rb,t)
}
// Boğumlar: sağ el, avuç sola bakıyor, parmaklar gövdenin altından sola dolanıyor.
const FINGERS=[
 [[.036,.003,-.036],[.019,-.0315,-.0425],[-.0125,-.0318,-.0435],[-.0285,-.0135,-.0405],.0122],
 [[.0395,-.004,-.0145],[.0185,-.0365,-.019],[-.0145,-.0335,-.0195],[-.0305,-.0125,-.017],.0126],
 [[.0385,-.010,.007],[.0165,-.0365,.0045],[-.0145,-.0325,.004],[-.0298,-.0125,.0055],.0119],
 [[.034,-.0145,.027],[.0145,-.0335,.0265],[-.012,-.031,.0265],[-.0262,-.0145,.0275],.0107]]
const WRIST=[.031,.0045,.086]
const THUMB=[[.022,.012,.066],[.0045,.0305,.031],[-.0065,.0325,-.0035],[-.0075,.0295,-.0315]]
const fingers=FINGERS.map(([a,b,c,d,r])=>[[...a,...b,r*1.1,r],[...b,...c,r,r*.95],[...c,...d,r*.95,r*.82]])
const palm=FINGERS.map(([a,,,,r],i)=>[mix(WRIST[0],a[0],.12),WRIST[1]+.004-.006*i,WRIST[2]-.006,...a,.0165,r*1.14])
const thumb=[[...THUMB[0],...THUMB[1],.0175,.0142],[...THUMB[1],...THUMB[2],.0136,.0122],[...THUMB[2],...THUMB[3],.0122,.0098]]
const cuff=[WRIST[0],WRIST[1]-.002,WRIST[2]-.004,.0405,-.0135,.135,.0262,.0305]
function hand(x,y,z){
 let f=9
 for(let i=0;i<4;i++){
  const q=fingers[i]
  let d=smin(smin(bone(x,y,z,q[0]),bone(x,y,z,q[1]),.005),bone(x,y,z,q[2]),.005)
  // Bükülen eklemde deri büzülüyor.
  if(d<.004)for(let j=1;j<3;j++){
   const p=FINGERS[i][j],e=Math.sqrt((x-p[0])**2+(y-p[1])**2+(z-p[2])**2)
   if(e<.022)d+=.00055*Math.sin((Math.atan2(y,x)*.031)/.0011)*(1-e/.022)
  }
  f=smin(f,d,.0022)
 }
 let p=9
 for(const b of palm)p=smin(p,bone(x,y,z,b),.011)
 let d=smin(f,p,.008),t=9
 for(const b of thumb)t=smin(t,bone(x,y,z,b),.006)
 const e=Math.sqrt((x-THUMB[2][0])**2+(y-THUMB[2][1])**2+(z-THUMB[2][2])**2)
 if(e<.02)t+=.0006*Math.sin((z-THUMB[2][2])/.00085)*(1-e/.02)
 d=smin(d,t,.0085)
 // Bilekte toplanan deri ve lastikli manşet.
 const c=bone(x,y,z,cuff)
 d=smin(d,c-.0011*Math.sin(z*620+1.3*Math.sin(x*70+y*50))*sat((z-.078)/.012)*(1-sat((z-.108)/.01)),.012)
 if(z>.112)d=Math.min(d,c-.0022*Math.sin(sat((z-.112)/.006)*1.57)*(z<.1325?1:0))
 return Math.max(d,ROD+.0002-Math.sqrt(x*x+y*y),z-.134)
}
// Eldiven dikişinin işaretli uzaklığı: her parmağın iki yanında ve başparmağın sırtında.
// Köşelere yazılan değer sıfırdan geçtiği yerde shader ince bir çizgi bulur.
function seam(x,y,z){
 let best=9,value=.01
 const see=(b,v)=>{const d=bone(x,y,z,b);if(d<best){best=d;value=v(b)}}
 const mid=(b,i,o)=>{const l=(b[3]-b[0])**2+(b[4]-b[1])**2+(b[5]-b[2])**2,t=sat(((x-b[0])*(b[3]-b[0])+(y-b[1])*(b[4]-b[1])+(z-b[2])*(b[5]-b[2]))/l);return Math.abs(o-mix(b[i],b[i+3],t))}
 for(const f of fingers)for(const b of f)see(b,b=>mid(b,2,z)-.0066)
 for(const b of thumb)see(b,b=>mid(b,0,x)-.0068)
 palm.forEach((b,i)=>see(b,b=>i<3?mid(b,1,y)-.0012+.03*sat((z-.052)/.02):.01))
 return value
}
// Yüzey ağı: işaret değiştiren her hücreye bir köşe, her kenara bir dörtgen.
function polygonise(f,lo,hi,h){
 const n=lo.map((a,i)=>Math.ceil((hi[i]-a)/h)+1),[X,Y,Z]=n,at=(i,j,k)=>i+X*(j+Y*k)
 const v=new Float32Array(X*Y*Z).fill(1),B=5
 // Uzak blokları tek örnekle geç.
 for(let k=0;k<Z;k+=B)for(let j=0;j<Y;j+=B)for(let i=0;i<X;i+=B){
  if(f(lo[0]+(i+2)*h,lo[1]+(j+2)*h,lo[2]+(k+2)*h)>B*h)continue
  for(let c=k;c<Math.min(Z,k+B);c++)for(let b=j;b<Math.min(Y,j+B);b++)for(let a=i;a<Math.min(X,i+B);a++)v[at(a,b,c)]=f(lo[0]+a*h,lo[1]+b*h,lo[2]+c*h)
 }
 const id=new Int32Array(X*Y*Z).fill(-1),pos=[],ix=[]
 for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){
  let sx=0,sy=0,sz=0,m=0
  for(let e=0;e<12;e++){
   const ax=e>>2,u=e&1,w=e>>1&1,p=ax===0?[0,u,w]:ax===1?[u,0,w]:[u,w,0],q=p.slice();q[ax]=1
   const a=v[at(i+p[0],j+p[1],k+p[2])],b=v[at(i+q[0],j+q[1],k+q[2])]
   if(a<0===b<0)continue
   const t=a/(a-b);sx+=mix(p[0],q[0],t);sy+=mix(p[1],q[1],t);sz+=mix(p[2],q[2],t);m++
  }
  if(!m)continue
  id[at(i,j,k)]=pos.length/3
  pos.push(lo[0]+(i+sx/m)*h,lo[1]+(j+sy/m)*h,lo[2]+(k+sz/m)*h)
 }
 const d=[at(1,0,0),at(0,1,0),at(0,0,1)]
 for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){
  const o=at(i,j,k),s=v[o]<0
  for(let a=0;a<3;a++){
   if(s===v[o+d[a]]<0)continue
   const u=d[(a+1)%3],w=d[(a+2)%3],q=[id[o-u-w],id[o-w],id[o],id[o-u]]
   if(!s)q.reverse()
   ix.push(q[0],q[1],q[2],q[0],q[2],q[3])
  }
 }
 const N=[],ao=[],cut=[],e=h*.7
 for(let i=0;i<pos.length;i+=3){
  const x=pos[i],y=pos[i+1],z=pos[i+2]
  let a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e)
  const l=Math.hypot(a,b,c)||1;a/=l;b/=l;c/=l
  N.push(a,b,c)
  let open=1
  for(const r of [.004,.011,.022]){
   const px=x+a*r,py=y+b*r,pz=z+c*r
   open-=.62*Math.max(0,r-Math.min(f(px,py,pz),pz<.09?Math.hypot(px,py)-ROD:9))/r/1.6
  }
  ao.push(Math.max(.12,open));cut.push(seam(x,y,z))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3))
 g.setAttribute('ao',new T.Float32BufferAttribute(ao,1));g.setAttribute('cut',new T.Float32BufferAttribute(cut,1));g.setIndex(ix)
 return g
}
// Montun kolu: manşetten geriye giden, dirseğe doğru kırışan kumaş.
function sleeve(){
 const a=new T.Vector3(.0385,-.0105,.118),b=new T.Vector3(.092,-.083,.36),N=46,M=40
 const pos=[],ao=[],uv=[],ix=[],axis=b.clone().sub(a).normalize(),side=new T.Vector3(0,1,0).cross(axis).normalize(),up=axis.clone().cross(side)
 for(let i=0;i<=N;i++){
  // İlk üç halka ağzın içe dönen dikişi.
  const t=Math.max(0,(i-3)/(N-3)),s=t*.25,inside=i<3
  for(let j=0;j<=M;j++){
   const th=j/M*Math.PI*2
   let r=.0385+.024*t
   const fold=Math.sin(s*115+1.6*Math.sin(th+.6)+.8*Math.sin(2*th))*(.5+.5*Math.sin(th*1.+2.4))
   r+=(.0008+.0034*sat((s-.018)/.03))*fold+.0012*Math.sin(th*3+s*30)
   if(s>.0&&s<.017)r+=.0014*Math.sin(sat(s/.004)*1.57)
   if(inside)r-=[.0085,.0045,.0012][i]
   const c=a.clone().addScaledVector(axis,inside?[.02,.002,-.0006][i]:s).addScaledVector(side,Math.cos(th)*r).addScaledVector(up,Math.sin(th)*r)
   pos.push(c.x,c.y,c.z);uv.push(th*.045,s);ao.push(inside?.25+.25*i:.62+.38*sat(.5+.6*fold))
  }
 }
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const q=i*(M+1)+j;ix.push(q,q+1,q+M+1,q+1,q+M+2,q+M+1)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('ao',new T.Float32BufferAttribute(ao,1));g.setIndex(ix);g.computeVertexNormals()
 // Boydaki dikişte iki kenarın normali aynı olsun.
 const n=g.attributes.normal
 for(let i=0;i<=N;i++){const p=i*(M+1),q=p+M,v=new T.Vector3().fromBufferAttribute(n,p).add(new T.Vector3().fromBufferAttribute(n,q)).normalize();n.setXYZ(p,v.x,v.y,v.z);n.setXYZ(q,v.x,v.y,v.z)}
 return g
}

export const LENS=.158
export function flashlight(air,surfaces){
 const group=new T.Group()
 const skin={map:surfaces.leather.map,normal:surfaces.leather.normalMap,grime:surfaces.ceil.map}
 const held=(o,kind,code='',main='')=>surface(air,{...skin,...o,kind:{HELD:1,OWNUV:1,...kind},code,main})
 // Deri eldiven: doku üç eksenden, eklem yerleri sürtünmeden açılmış.
 const leather=held({tint:0xffffff,gloss:26,spec:.075},{AO:1,SEAM:1},'uniform mat4 bind;varying float stitch;',`
  vec3 q=(bind*vec4(wp,1.)).xyz,m=pow(abs((bind*vec4(g,0.)).xyz),vec3(4.));m/=m.x+m.y+m.z;
  vec3 hide=texture2D(map,q.zy/.17).rgb*m.x+texture2D(map,q.xz/.17).rgb*m.y+texture2D(map,q.xy/.17).rgb*m.z;
  vec3 pore=texture2D(normalTex,q.zy/.17).xyz*m.x+texture2D(normalTex,q.xz/.17).xyz*m.y+texture2D(normalTex,q.xy/.17).xyz*m.z;
  float rub=damp(q.zy*7.)*.6+damp(q.xz*4.)*.4;
  base=vec3(.095,.074,.058)*(.45+7.*hide.g+3.5*hide.r)*mix(.6,1.45,rub);
  float w=max(fwidth(stitch),.0002),ditch=1.-smoothstep(.0004,.0011+w,abs(stitch));
  float thread=(1.-smoothstep(.0002,.0005+w,abs(abs(stitch)-.0017)))*step(.38,fract((q.x+q.y+q.z)*330.))*(1.-smoothstep(.0004,.0011,w));
  base=mix(base*(1.-.7*ditch),vec3(.17,.14,.095),thread*.55);
  if(q.z>.112)base=vec3(.024,.025,.024)*(.55+.7*abs(fract(atan(q.y+.006,q.x-.035)*17.)-.5)*2.);
  n=normalize(g+(pore.x*2.-1.)*tx*.55+(pore.y*2.-1.)*ty*.55);`)
 leather.uniforms.bind={value:new T.Matrix4()}
 const cloth=held({tint:0x3b4038,gloss:8,spec:.012},{AO:1},'',`
  vec2 w=st*1100.;float yarn=sin(w.x)*sin(w.y);
  base=vec3(.052,.058,.05)*(.75+.35*yarn*smoothstep(.0,1.,1.-fwidth(w.y)*.3))*(.6+.7*rust(st*5.));
  if(abs(st.y-.0125)<.0011)base*=.45;
  n=g;`)
 const metal=(tint,gloss,spec,code='',main='')=>held({tint,gloss,spec,relief:0},{METAL:1},code,'n=g;base=tint*.35;'+main)
 // Siyah eloksal; köşeleri aşınıp alüminyuma dönmüş.
 const wear='float w=rust(st*vec2(1.,9.));base*=.6+.9*w;polish*=.6+.7*w;'
 const black=metal(0x2e3030,34,.2,'',wear),knurl=metal(0x2a2b2b,26,.17,'uniform mat4 rest;',wear+`
  vec2 d=vec2(st.x*46.+st.y*2100./6.28,st.x*46.-st.y*2100./6.28),r=abs(fract(d)-.5)*2.,s=sign(fract(d)-.5);
  vec3 along=normalize(rest[2].xyz),round=normalize(cross(along,g));
  float fine=1.-smoothstep(.35,.9,max(fwidth(d.x),fwidth(d.y)));
  n=normalize(g+fine*.55*(s.x*smoothstep(.35,1.,r.x)*(round+along)+s.y*smoothstep(.35,1.,r.y)*(round-along)));
  base*=mix(1.,.45+.8*(1.-max(r.x,r.y)),fine);`)
 knurl.uniforms.rest={value:group.matrixWorld}
 const bare=metal(0x8d8f8c,48,.4,'','base*=.7+.6*damp(vec2(st.x*3.,.2));'),rubber=held({tint:0x141514,gloss:12,spec:.03,relief:.2,size:.06},{})
 const mirror=metal(0xd9d7cf,70,.7),bulb=new T.ShaderMaterial({vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(9.,7.6,5.4,1.);}'})
 const lens=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){float r=length(v-.5)*2.;gl_FragColor=vec4(vec3(1.,.84,.6)*(.5+3.*exp(-r*r*5.)),.32);}'})
 const parts=new Map()
 function add(m,g){if(!parts.has(m))parts.set(m,[]);parts.get(m).push(g);return g}
 // Profil: [yarıçap, z]. z arkadan öne azalır.
 function turn(m,profile,n=56){
  const g=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,-z)),n).rotateX(-Math.PI/2)
  const uv=g.attributes.uv,p=g.attributes.position
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),p.getZ(i))
  return add(m,toCreasedNormals(g,.5))
 }
 turn(black,[[0,.106],[.0105,.106],[.0125,.1045],[.0166,.1045],[.0178,.1032],[.0178,.096],[.0168,.095],[.0168,.093],[.0176,.092],[.0176,.0785],[.0166,.0775],[.0166,.0745]])
 turn(knurl,[[.0166,.0745],[.0171,.0738],[.0171,-.0475],[.0166,-.0482]])
 turn(black,[[.0166,-.0482],[.0166,-.0505],[.0177,-.0513],[.0177,-.0865]])
 // Boyun, soğutma yivleri, dişli bilezik.
 const fins=[[.0177,-.0865],[.0196,-.0905],[.0224,-.0958],[.0238,-.0985]]
 for(let i=0;i<4;i++){const z=-.0995-i*.0062;fins.push([.0262,z],[.0262,z-.0034],[.0232,z-.0039],[.0232,z-.0058])}
 fins.push([.0268,-.1245],[.0278,-.126],[.0278,-.1435],[.0272,-.1445])
 turn(black,fins)
 turn(bare,[[.0272,-.1445],[.0283,-.1452],[.0285,-.1475],[.0285,-.1555],[.0277,-.1585],[.0262,-.1588],[.0256,-.1575],[.0252,-.152]])
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;add(black,new T.CylinderGeometry(.0017,.0017,.0165,8).rotateX(Math.PI/2).translate(Math.cos(a)*.0276,Math.sin(a)*.0276,-.1347))}
 turn(mirror,Array.from({length:14},(_,i)=>{const t=i/13;return [.0036+.0216*t,-.127-.026*t*t]}).reverse())
 add(bulb,new T.SphereGeometry(.0034,14,10).scale(1,1,1.3).translate(0,0,-.1315))
 add(lens,new T.CircleGeometry(.0254,40).rotateY(Math.PI).translate(0,0,-.154))
 // Başparmağın önündeki anahtar: çerçeve, kauçuk düğme ve üç tırtık.
 add(black,new T.CapsuleGeometry(.0072,.0125,6,20).rotateX(Math.PI/2).scale(1,.36,1).translate(0,.0174,-.0665))
 add(rubber,new T.CapsuleGeometry(.0054,.0105,6,18).rotateX(Math.PI/2).scale(1,.42,1).translate(0,.0191,-.0665))
 for(const k of [-1,0,1])add(rubber,new T.CapsuleGeometry(.0005,.0056,3,8).rotateZ(Math.PI/2).translate(0,.0214,-.0665+k*.0032))
 // Kuyruk kapağındaki askı ipi.
 add(bare,new T.TorusGeometry(.0052,.0009,8,20).rotateY(Math.PI/2).translate(0,-.004,.1095))
 const cord=new T.CatmullRomCurve3([[0,-.009,.111],[.004,-.03,.121],[.013,-.062,.124],[.021,-.085,.115],[.017,-.092,.108],[.008,-.07,.115],[0,-.034,.12],[-.001,-.009,.112]].map(p=>new T.Vector3(...p)))
 add(rubber,new T.TubeGeometry(cord,60,.0013,7))
 for(const [m,gs] of parts){const mesh=new T.Mesh(mergeGeometries(gs),m);mesh.frustumCulled=false;group.add(mesh)}
 const glove=new T.Mesh(polygonise(hand,[-.05,-.056,-.062],[.08,.054,.139],.002),leather)
 glove.geometry.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(glove.geometry.attributes.position.count*2),2))
 glove.frustumCulled=false
 glove.onBeforeRender=()=>{leather.uniforms.bind.value.copy(glove.matrixWorld).invert();leather.uniformsNeedUpdate=true}
 const arm=new T.Mesh(sleeve(),cloth);arm.frustumCulled=false
 cloth.side=T.DoubleSide
 group.add(glove,arm)

 // Bakışı yaklaşık 80 ms geriden izle. İkinci dereceden yayda gecikme 2ζ/ω.
 const yaw={at:0,v:0},pitch={at:0,v:0},offset=new T.Vector3(),q=new T.Quaternion(),qe=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),lamp=new T.Vector3(),f=new T.Vector3()
 let fresh=true,reach=0
 function chase(s,goal,dt,w,z){
  const n=Math.max(1,Math.ceil(dt*160)),h=dt/n
  for(let i=0;i<n;i++){s.v+=((goal-s.at)*w*w-2*z*w*s.v)*h;s.at+=s.v*h}
  s.at=T.MathUtils.clamp(s.at,goal-.3,goal+.3)
 }
 return {group,reset(){fresh=true},
  get lag(){return yaw.at},
  update(dt,cam,{phase=0,bob=0,comfort=false,t=0}){
   const r=cam.rotation
   if(fresh||dt>1){yaw.at=r.y;pitch.at=r.x;yaw.v=pitch.v=0}
   else{const w=comfort?40:17,z=comfort?1:.76;chase(yaw,r.y,dt,w,z);chase(pitch,r.x,dt,w,z)}
   const k=comfort?.15:1,step=Math.sin(phase+.43),nod=Math.cos(phase*2-.83)
   const breath=.0036*Math.sin(t*.93)+.0021*Math.sin(t*2.17+1.2)
   // Duvara burun buruna gelince kol geri çekiliyor.
   f.set(0,0,-1).applyQuaternion(cam.quaternion);f.y*=.2
   const gap=air.cast(cam.position,f,2),want=T.MathUtils.smoothstep(.78-gap,0,.42)
   reach=fresh||dt>1?want:T.MathUtils.damp(reach,want,9,dt)
   fresh=false
   offset.set(.158+k*bob*.0058*step,-.178+k*bob*.0052*nod+k*.0018*Math.sin(t*1.67)-.03*reach,-.405+.16*reach+k*bob*.004*step)
   e.set(pitch.at+.022+k*(breath+bob*.0085*nod)+.05*reach,yaw.at+.021+k*(.0031*Math.sin(t*.71)+bob*.0098*step),r.z+k*bob*.014*step,'YXZ')
   q.setFromEuler(e)
   e.set(mix(r.x,pitch.at,.5),mix(r.y,yaw.at,.5),r.z);qe.setFromEuler(e)
   group.position.copy(offset).applyQuaternion(qe).add(cam.position)
   group.quaternion.copy(q);group.updateMatrixWorld(true)
   lamp.set(0,0,-LENS).applyQuaternion(q).add(group.position)
   air.aim(lamp,q)
  }}
}
