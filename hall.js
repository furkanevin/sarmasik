import * as T from 'three'
import {mergeGeometries} from './batches.js'
import {bakeLamps,noiseTexture,surface,SMOKE} from './echo-light.js'
import {TORCH} from './torch.js'

// Camın ardında süren salon (B3 batı, B5 kuzey): plağın B yüzündeki salonun aynısı.
// Aynı kolonlar, aynı yüzeyler, aynı duman. Ana sahnenin ışıkları buraya hiç değmez; ışık
// kuşbakışı bir lamba haritasından, sis de her pikselde camdan yüzeye yürüyerek hesaplanır.
// lamps: [sütun, sıra, güç, ton, titrer, sarkma]. Ortadaki, camın tam arkasında tek askıda kalmış.
// Yerel eksen: u cam boyunca (B3'te +z, B5'te +x), d camdan uzaklık.
const HALF=11,DEEP=20.4,PITCH=3.6,FIRST=2.05,TOP=2.9
export const HALLS={
 B3:{x:-11.05,z:-16.26,dir:[-1,0],walls:[[-3.6,9.25,5.2],[5.4,12.85,7.2]],
  lamps:[[0,1,.42,'warm',false,.27],[-2,2,.56,'cold'],[2,3,.34,'cold'],[-1,4,.2,'warm',true],[1,5,.22,'cold']],dead:.31},
 B5:{x:0,z:-27.31,dir:[0,-1],walls:[[4.6,9.25,7.6],[-6.2,12.85,5.4]],
  lamps:[[0,1,.36,'cold',false,.2],[2,2,.58,'warm'],[-2,3,.36,'warm'],[1,4,.2,'cold',true],[-1,5,.2,'cold']],dead:.67}
}
const WARM=[1,.66,.3],COLD=[.52,.86,.7]

// Dünya konumunu salonun haritasına taşır, ışığı ve sisi verir. Görünmeler de (apparition.js) kullanır.
export const HALL=`
uniform sampler2D lampMap,lampDir;
uniform vec4 hallO;
uniform vec3 torchPos,torchDir;
uniform float torchOn,power,falter;
const vec3 SICK=vec3(.6,.86,.72),AMB=vec3(.0058,.0062,.0046),TINT=vec3(1.,.84,.62);
vec2 inHall(vec2 p){vec2 r=p-hallO.xy;return vec2(dot(r,abs(hallO.wz)),dot(r,hallO.zw));}
vec2 plan(vec2 p){vec2 r=inHall(p);return vec2((r.x+${HALF.toFixed(1)})/${(2*HALF).toFixed(1)},r.y/${DEEP.toFixed(1)});}
vec3 lamps(vec2 p){vec4 c=textureLod(lampMap,plan(p),0.);return (c.rgb+c.a*falter*SICK)*power;}
vec3 toLamp(vec2 p){vec2 d=texture2D(lampDir,plan(p)).xy;return vec3(d.x*abs(hallO.w)+d.y*hallO.z,0.,d.x*abs(hallO.z)+d.y*hallO.w);}
float beamAt(vec3 p){
 vec3 l=p-torchPos;float d=length(l),off=acos(clamp(dot(l/d,torchDir),-1.,1.));
 return torchOn*(exp(-off*off*88.)+.2*exp(-off*off*13.))*smoothstep(.6,.47,off)/(1.5+d*d);
}
vec3 light(vec3 base,vec3 n,vec3 g,vec3 p,float gloss,float spec){
 vec3 v=normalize(cameraPosition-p);
 vec2 at=p.xz+g.xz*.15;
 vec3 to=toLamp(at),l=normalize(vec3(to.x,2.75-p.y,to.z)),lamp=lamps(at),h=normalize(v+l);
 float shine=(gloss+8.)*.04*spec;
 vec3 col=base*(AMB*(1.+.35*g.y)+lamp*(.1+max(0.,dot(n,l))));
 col+=lamp*shine*.6*pow(max(0.,dot(n,h)),gloss)*max(0.,dot(n,l));
 vec3 t=normalize(torchPos-p);
 col+=TINT*30.*beamAt(p)*max(0.,dot(n,t))*(base+shine*pow(max(0.,dot(n,normalize(v+t))),gloss));
 return col;
}`
export const HAZE=`${SMOKE.replaceAll(/texture\(noise3,(.+?)\)\.r;/g,'textureLod(noise3,$1,0.).r;')}
// Camdan p noktasına kadar biriken sis: rgb dönen ışık, a geçirgenlik.
vec4 haze(vec3 p){
 float a=inHall(cameraPosition.xz).y,b=inHall(p.xz).y;
 if(b<.02)return vec4(0.,0.,0.,1.);
 vec3 from=mix(cameraPosition,p,clamp(-a/max(.001,b-a),0.,1.)),ray=p-from;
 float len=length(ray),seen=1.,jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec3 sum=vec3(0.);
 for(int i=0;i<11;i++){
  float k=(float(i)+jit)/11.,q=pow(k,.5);
  vec3 s=from+ray*k*q;
  float away=len*k*q,wall=max(0.,away-7.);
  float mass=smoke(s+vec3(0.,0.,3.))*smoothstep(-.6,.8,away);
  vec3 l=AMB*.5+lamps(s.xz)*.066*smoothstep(-1.2,2.6,s.y)+TINT*beamAt(s)*.42*smoothstep(0.,2.5,away);
  float gone=exp(-mass*thick*(1.+.16*away+.34*wall*wall)*1.5*q*len/11.);
  sum+=seen*(1.-gone)*l;seen*=gone;
 }
 return vec4(sum,seen*(1.-smoothstep(11.,18.,len)));
}`

const clock={value:0}
const air=Object.fromEntries(Object.entries(HALLS).map(([id,h])=>[id,{h,uniforms:null}]))
function box(u0,u1,d0,d1){return [u0,u1,d0,d1]}

// Görünmenin durduğu yer hangi salonda? Değilse null.
export function hallAt(x,z){
 for(const [id,{h,uniforms}] of Object.entries(air)){
  const a=x-h.x,b=z-h.z,d=a*h.dir[0]+b*h.dir[1],u=a*Math.abs(h.dir[1])+b*Math.abs(h.dir[0])
  if(d>-.05&&d<DEEP&&Math.abs(u)<HALF)return {id,uniforms}
 }
 return null
}

export function halls(scene,surfaces){
 const made={}
 for(const [id,h] of Object.entries(HALLS))made[id]=build(scene,surfaces,id,h)
 return {...made,update(dt,t){clock.value+=dt;for(const id in made)made[id].update(dt,t)}}
}

function build(scene,surfaces,id,h){
 const [ax,az]=h.dir,mod=T.MathUtils.euclideanModulo
 const rows=Math.floor((DEEP-FIRST)/PITCH)+1,solids=[],layout=[]
 const panel=(u,d,w,k)=>{layout.push([u,d,w,k]);solids.push(box(u-w/2,u+w/2,d-k/2,d+k/2))}
 for(let i=-3;i<3;i++)for(let j=0;j<rows;j++)panel(i*PITCH+1.8,FIRST+j*PITCH,.63,.63)
 // Kolonlardan ikisi arasına gerilmiş duvar parçaları: göz düz bir sıra sayamasın.
 for(const [u,d,w] of h.walls)panel(u,d,w,.235)
 const at=(i,j)=>[i*PITCH,FIRST-1.8+j*PITCH]
 const list=h.lamps.map(([i,j,power,tone,blink])=>{const [x,z]=at(i,j);return {x,z,power:power*9,tone:tone==='warm'?WARM:COLD,blink}})
 const [lampMap,lampDir]=bakeLamps(list,solids,{lo:[-HALF,0],size:[2*HALF,DEEP],nx:176,nz:176})
 const uniforms={lampMap:{value:lampMap},lampDir:{value:lampDir},hallO:{value:new T.Vector4(h.x,h.z,ax,az)},power:{value:1},falter:{value:1},
  ...TORCH,noise3:{value:noiseTexture()},drift:clock,thick:{value:.8}}
 air[id].uniforms=uniforms
 const own={uniforms,glsl:HALL+HAZE,end:'vec4 fogged=haze(wp);gl_FragColor.rgb=gl_FragColor.rgb*fogged.a+fogged.rgb;'}
 const mat=(m,tint,size,o)=>{const q=surface(own,{map:m.map,normal:m.normalMap,grime:surfaces.ceil.map,tint,size,...o});q.userData.mains=false;return q}
 const contact=`vec2 near=abs(fract((inHall(wp.xz)-vec2(1.8,${FIRST}))/3.6+.5)-.5)*3.6;base*=mix(.3,1.,smoothstep(0.,.62,length(max(near-.315,0.))));`
 const paper=mat(surfaces.wall,0xd8bb80,2.58,{gain:1.5,sat:1.5,gloss:12,spec:.02,relief:.8,kind:{WALL:1}})
 const floor=mat(surfaces.floor,0xa0907c,3.1,{sat:.62,gain:2.1,gloss:34,spec:.1,relief:.9,main:contact+`
  base*=.45+.75*damp(wp.xz*.19+.1);
  float wet=smoothstep(.45,.1,damp(wp.xz*.13));sheen*=.4+2.4*wet;base*=1.-.35*wet;`})
 const ceiling=mat(surfaces.ceil,0xb5b3a4,2.63,{gain:1.1,gloss:8,spec:.008,main:contact+`
  vec2 tile=floor(inHall(wp.xz)/1.2);
  base=mix(base,textureLod(map,uv/size,6.).rgb*tint*gain,.6);
  float id=fract(sin(dot(tile,vec2(12.99,78.23)))*4375.5),wet=damp(wp.xz*.11+.4);
  base*=mix(vec3(.36,.28,.16),vec3(1.),smoothstep(.1,.5,wet))*(.72+.4*id);if(id>.93)base*=.035;`})
 const rail=mat(surfaces.trim,0x7a6656,1.4,{sat:.35,gain:1.1,gloss:24,spec:.05,kind:{WALL:1}}),skirt=mat(surfaces.oak,0x5b6650,1.7,{sat:.45,gain:1.3,gloss:20,spec:.04,kind:{WALL:1}})
 const iron=mat(surfaces.trim,0x6a6c6c,1.4,{sat:.1,gain:1.2,gloss:18,spec:.05,relief:.3})
 const milk=mat(surfaces.ceil,0xb9b8a8,.6,{gloss:60,spec:.18,relief:.05,main:'base=vec3(.3,.3,.265)*(.6+.5*base);'})
 // Salonun ucu: kendisi kara, önündeki sis onu gösterir. Kameranın menzilini aşsa da kırpılmaz.
 const dark=new T.ShaderMaterial({uniforms,vertexShader:'varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;gl_Position.z=min(gl_Position.z,gl_Position.w*.99999);}',
  fragmentShader:`varying vec3 wp;${HALL}${HAZE}void main(){gl_FragColor=vec4(haze(wp).rgb,1.);}`});dark.userData.mains=false
 const glow=(tone,blink)=>{
  const m=new T.ShaderMaterial({uniforms:{...uniforms,tone:{value:new T.Vector3(...tone)}},
   vertexShader:'varying vec3 wp;varying vec2 st;void main(){st=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
   fragmentShader:`varying vec3 wp;varying vec2 st;uniform vec3 tone;${HALL}${HAZE}
    void main(){vec4 f=haze(wp);float on=power${blink?'*falter':''};
     vec3 c=mix(vec3(.05,.05,.044),tone*3.2,on)*mix(1.,.12*on+.4*(1.-on),smoothstep(.42,.5,abs(st.y-.5)));
     gl_FragColor=vec4(c*max(f.a,.35*on)+f.rgb,1.);}`})
  m.userData.mains=false;return m
 }
 const tubes={warm:glow(WARM),cold:glow(COLD),blink:glow(COLD,true)}
 // Yerel (u,y,d) → dünya. B3'te aynalama olmasın diye döndürülür.
 const world=new T.Matrix4().makeBasis(new T.Vector3(Math.abs(az),0,Math.abs(ax)),new T.Vector3(0,1,0),new T.Vector3(ax,0,az)).setPosition(h.x,0,h.z)
 const mirrored=world.determinant()<0,parts=new Map()
 const put=(g,m)=>{
  g.applyMatrix4(world)
  if(mirrored){const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t}}
  if(!parts.has(m))parts.set(m,[]);parts.get(m).push(g)
 }
 const bar=(m,u,y,d,w,hh,k,turn)=>{const g=new T.BoxGeometry(w,hh,k).translate(u,y,d);put(turn?g.applyMatrix4(turn):g,m)}
 bar(floor,0,-.06,DEEP/2,2*HALF,.12,DEEP);bar(ceiling,0,2.96,DEEP/2,2*HALF,.12,DEEP)
 bar(dark,0,1.45,DEEP,2*HALF,3.2,.1);for(const s of [-1,1])bar(dark,s*HALF,1.45,DEEP/2,.1,3.2,DEEP)
 for(const [u,d,w,k] of layout){
  bar(paper,u,1.935,d,w,1.93,k);bar(skirt,u,.48,d,w+.012,.96,k+.012)
  for(const [y,hh,e,m] of [[.067,.132,.079,rail],[.94,.084,.068,rail],[1.003,.036,.093,skirt],[2.79,.074,.095,rail],[2.856,.064,.152,skirt]])bar(m,u,y,d,w+e,hh,k+e)
 }
 for(let i=-3;i<=3;i++)for(let j=0;j<rows;j++){
  const [x,z]=at(i,j),on=h.lamps.find(l=>l[0]===i&&l[1]===j),q=mod(i*.6181+j*.3237+h.dead,1)
  if(!on&&mod(.3423*i-.6713*j+h.dead,1)<.24)continue
  // Yanan armatürün uzak ucu düşmüştür: camdan bakınca tüpleri görünür. Ölülerinki karışık.
  const fall=on?on[5]:q<.22?.24+q:0,far=on||q<.11?1:-1,pin=z-.69*far
  const turn=fall?new T.Matrix4().makeTranslation(x,2.89,pin).multiply(new T.Matrix4().makeRotationX(far*fall)).multiply(new T.Matrix4().makeTranslation(-x,-2.89,-pin)):null
  if(turn)for(const s of [-1,1])put(new T.CylinderGeometry(.004,.004,.37,5).rotateZ(s*.12).translate(x+s*.12,2.72,z+.58*far),iron)
  bar(iron,x,2.872,z,.524,.036,1.387,turn)
  for(const s of [-1,1]){
   bar(iron,x+s*.254,2.826,z,.016,.128,1.387,turn);bar(iron,x,2.826,z+s*.685,.492,.128,.016,turn)
   if(!on&&q>.52&&(s<0||q>.8))continue
   const g=new T.CylinderGeometry(.0165,.0165,1.215,10).rotateX(Math.PI/2).translate(x+s*.108,2.818,z)
   put(turn?g.applyMatrix4(turn):g,on?(on[4]?tubes.blink:tubes[on[3]]):milk)
  }
  if(on||q<.7)for(let k=-3;k<=3;k++)bar(iron,x,2.775,z+k*.19,.492,.03,.006,turn)
 }
 for(let i=-9;i<=9;i++)bar(skirt,i*1.2,2.893,DEEP/2,.025,.018,DEEP)
 for(let j=0;j<17;j++)bar(skirt,0,2.892,.25+j*1.2,2*HALF,.014,.024)
 // Önce yalnız derinlik: sis pahalı, her pikselde bir kez hesaplansın. İkisi de odadan sonra çizilir.
 const only=new T.MeshBasicMaterial({colorWrite:false});only.userData.mains=false
 const all=[...parts].map(([m,gs])=>[mergeGeometries(gs),m])
 const add=(g,m,order,name)=>{
  const o=new T.Mesh(g,m);o.name=id+' ardı / '+name;o.renderOrder=order;o.userData.cell=id;scene.add(o);return o
 }
 for(const [g,m] of all){if(m!==dark)add(g,only,1,'derinlik');add(g,m,2,m.type)}
 let wave=0
 const api={
  power:1,flicker:0,uniforms,
  at:(u,d)=>[h.x+u*Math.abs(az)+d*ax,0,h.z+u*Math.abs(ax)+d*az],
  // flicker: titreyen lambanın ve bütün salonun ne kadar çöktüğü. Dalga saniyede ikiyi geçmez.
  update(dt,t=0){
   const f=T.MathUtils.clamp(this.flicker,0,1),s=Math.sin(t*2.1+(id==='B5'?2:0))*Math.sin(t*.83+1.7)
   const goal=.55+.45*s
   wave=dt?T.MathUtils.damp(wave,goal,9,dt):goal
   uniforms.falter.value=T.MathUtils.lerp(.62+.38*wave,.06+.94*T.MathUtils.smoothstep(wave,.3,.62),f)
   uniforms.power.value=this.power*(1-f*.72*(1-T.MathUtils.smoothstep(Math.sin(t*5.3+Math.sin(t*1.9)*1.6),-.75,.1)))
  }
 }
 return api
}
