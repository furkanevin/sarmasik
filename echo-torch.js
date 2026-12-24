import * as T from 'three'
import {surface} from './echo-light.js'
import {handTorch,LENS,NEAR} from './hand-torch.js'

// Yankı salonundaki el feneri: model hand-torch.js'ten, malzemeler salonun kendi ışığından.
const mix=(a,b,t)=>a+(b-a)*t

export function flashlight(air,surfaces){
 const group=new T.Group()
 const skin={map:surfaces.leather.map,normal:surfaces.leather.normalMap,grime:surfaces.ceil.map}
 const held=(o,kind,code='',main='')=>surface(air,{...skin,...o,kind:{HELD:1,OWNUV:1,...kind},code,main})
 // Deri eldiven: doku üç eksenden, eklem yerleri sürtünmeden açılmış.
 const leather=held({gloss:22,spec:.06},{AO:1,SEAM:1},'uniform mat4 bind;varying float stitch;',`
  vec3 q=(bind*vec4(wp,1.)).xyz,m=pow(abs((bind*vec4(g,0.)).xyz),vec3(4.));m/=m.x+m.y+m.z;
  vec3 hide=texture2D(map,q.zy/.115).rgb*m.x+texture2D(map,q.xz/.115).rgb*m.y+texture2D(map,q.xy/.115).rgb*m.z;
  vec3 pore=texture2D(normalTex,q.zy/.115).xyz*m.x+texture2D(normalTex,q.xz/.115).xyz*m.y+texture2D(normalTex,q.xy/.115).xyz*m.z;
  float grain=dot(hide,vec3(.4,.5,.1)),worn=smoothstep(.72,1.,shade)*(damp(q.zy*2.6)*.6+damp(q.xz*2.6+.3)*.4);
  base=vec3(.125,.085,.056)*(.42+4.2*grain)*mix(.7,1.45,worn);
  float w=max(fwidth(stitch),.00012),keen=smoothstep(.3,.6,fwidth(stitch)/max(1e-7,length(fwidth(q)))),ditch=keen*(1.-smoothstep(.00025,.0006+w,abs(stitch)));
  float thread=keen*(1.-smoothstep(.0002,.0004+w,abs(abs(stitch)-.0014)))*step(.34,fract((q.x*.6+q.y+q.z*.8)*420.))*(1.-smoothstep(.0003,.0009,w));
  base=mix(base*(1.-.6*ditch),vec3(.3,.235,.14),thread*.75);
  // Bilekteki naylon kemer ve büzgülü ağız
  float s=dot(q-vec3(.0365,-.0005,.090),vec3(.262,-.262,.929)),strap=smoothstep(.0004,.0012,s)*(1.-smoothstep(.0212,.0220,s));
  base=mix(base,vec3(.024,.025,.023)*(.7+.6*abs(sin(s*2600.))*(1.-smoothstep(.35,.9,fwidth(s)*780.))),strap);
  base=mix(base,vec3(.026,.027,.025)*(.75+2.*grain),smoothstep(.0214,.0224,s));
  sheen=mix(spec*(.7+.8*worn),.012,step(.0004,s));
  n=normalize(g+((pore.x*2.-1.)*tx+(pore.y*2.-1.)*ty)*.5*(1.-strap));`)
 leather.uniforms.bind={value:new T.Matrix4()}
 const cloth=held({gloss:8,spec:.012},{AO:1},'',`
  vec2 w=st*3300.;float yarn=sin(w.x+w.y*1.6),fine=1.-smoothstep(.7,2.4,fwidth(w.x+w.y*1.6));
  base=vec3(.088,.097,.078)*(.8+.3*yarn*fine)*(.6+.75*damp(st*1.4));
  n=g;`)
 cloth.side=T.DoubleSide
 const metal=(tint,gloss,spec,code='',main='')=>held({tint,gloss,spec,relief:0},{METAL:1,AO:1},code,'n=g;base=tint*.35;'+main)
 // Siyah eloksal; köşeleri aşınıp alüminyuma dönmüş.
 const wear='float w=rust(st*vec2(1.,9.));base*=.6+.9*w;polish*=.6+.7*w;'
 const black=metal(0x2e3030,34,.2,'',wear+'base+=vec3(.05,.052,.05)*smoothstep(1.25,1.7,shade)*w;'),knurl=metal(0x2a2b2b,26,.17,'uniform mat4 rest;',wear+`
  vec2 d=vec2(st.x*46.+st.y*2700./6.28,st.x*46.-st.y*2700./6.28),r=abs(fract(d)-.5)*2.,s=sign(fract(d)-.5);
  vec3 along=normalize(rest[2].xyz),round=normalize(cross(along,g));
  float fine=1.-smoothstep(.35,.9,max(fwidth(d.x),fwidth(d.y)));
  n=normalize(g+fine*.55*(s.x*smoothstep(.35,1.,r.x)*(round+along)+s.y*smoothstep(.35,1.,r.y)*(round-along)));
  base*=mix(1.,.45+.8*(1.-max(r.x,r.y)),fine);`)
 knurl.uniforms.rest={value:group.matrixWorld}
 const bare=metal(0x8d8f8c,48,.4,'','base*=.7+.6*damp(vec2(st.x*3.,.2));'),rubber=held({tint:0x141514,gloss:12,spec:.03,relief:0},{AO:1},'','n=g;base=tint*.7;')
 const mirror=metal(0xd9d7cf,70,.7),bulb=new T.ShaderMaterial({vertexShader:'void main(){'+NEAR+'}',fragmentShader:'void main(){gl_FragColor=vec4(9.,7.6,5.4,1.);}'})
 const lens=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;'+NEAR+'}',
  fragmentShader:'varying vec2 v;void main(){float r=length(v-.5)*2.;gl_FragColor=vec4(vec3(1.,.84,.6)*(.5+3.*exp(-r*r*5.)),.32);}'})
 const skins={deri:leather,kumas:cloth,siyah:black,tirtik:knurl,celik:bare,kaucuk:rubber,ayna:mirror,led:bulb,cam:lens}
 for(const [slot,g] of Object.entries(handTorch())){
  const mesh=new T.Mesh(g,skins[slot]);mesh.frustumCulled=false;group.add(mesh)
  if(slot==='deri')mesh.onBeforeRender=()=>{leather.uniforms.bind.value.copy(mesh.matrixWorld).invert();leather.uniformsNeedUpdate=true}
 }

 // Bakışı yaklaşık 80 ms geriden izle. İkinci dereceden yayda gecikme 2ζ/ω.
 const yaw={at:0,v:0},pitch={at:0,v:0},offset=new T.Vector3(),q=new T.Quaternion(),qe=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),lamp=new T.Vector3(),f=new T.Vector3()
 let fresh=true,reach=0
 function chase(s,goal,dt,w,z,m=.3){
  const n=Math.max(1,Math.ceil(dt*160)),h=dt/n
  for(let i=0;i<n;i++){s.v+=((goal-s.at)*w*w-2*z*w*s.v)*h;s.at+=s.v*h}
  s.at=T.MathUtils.clamp(s.at,goal-m,goal+m)
 }
 return {group,reset(){fresh=true},
  get lag(){return yaw.at},
  update(dt,cam,{phase=0,bob=0,comfort=false,t=0,aim=null}){
   const c=cam.rotation,lead=aim?.k??0,r={x:c.x+((aim?.pitch??0)-c.x)*lead,y:c.y+((aim?.yaw??0)-c.y)*lead,z:c.z}
   if(fresh||dt>1){yaw.at=r.y;pitch.at=r.x;yaw.v=pitch.v=0}
   else{const w=comfort?40:17+15*lead,z=comfort?1:.76,m=.3-.23*lead;chase(yaw,r.y,dt,w,z,m);chase(pitch,r.x,dt,w,z,m)}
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
   e.set(mix(c.x,pitch.at,.5),mix(c.y,yaw.at,.5),c.z);qe.setFromEuler(e)
   group.position.copy(offset).applyQuaternion(qe).add(cam.position)
   group.quaternion.copy(q);group.updateMatrixWorld(true)
   lamp.set(0,0,-LENS).applyQuaternion(q).add(group.position)
   air.aim(lamp,q)
  }}
}
