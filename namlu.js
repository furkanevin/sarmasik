import * as T from 'three'
import {NEAR} from './hand-torch.js'

// Atışın görünen yanı: ağızda iki karelik alev, odayı bir an aydınlatan ışık, ince duman ve kurşunun
// değdiği duvardan kalkan toz. Işık yeni değildir (main.js'teki face): sahnedeki ışık sayısı değişmez.
const {sin,exp,min,max,random,PI}=Math
const LIFE=.075
export function blast(scene,g){
 const root=new T.Group();root.name='Namlu alevi';root.visible=false;scene.add(root)
 const seed={value:0},heat={value:0}
 // Arkadan bakınca: ağzın çevresinden taşan, her atışta başka dağılan alev.
 const star=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{seed,heat},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;'+NEAR+'}',
  fragmentShader:`varying vec2 v;uniform float seed,heat;void main(){float r=length(v),a=atan(v.y,v.x);
   float t=max(.14,.42+.20*sin(a*3.+seed)+.16*sin(a*5.-seed*2.3)+.10*sin(a*9.+seed*4.1)),f=1.-smoothstep(t*.12,t,r),core=exp(-r*r*34.);
   gl_FragColor=vec4((vec3(1.,.42,.12)*f*f*2.4+vec3(1.,.80,.48)*core*4.5)*heat,1.);}`})
 const jet=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{seed,heat},vertexShader:'varying vec2 v;void main(){v=uv;'+NEAR+'}',
  fragmentShader:`varying vec2 v;uniform float seed,heat;void main(){float x=v.x,y=(v.y-.5)*2.,w=.62*sqrt(x)*(1.-x)+.05,n=.8+.2*sin(x*17.+seed*3.)*sin(y*9.+seed);
   float f=exp(-y*y/(w*w))*(1.-smoothstep(.45,1.,x))*n;gl_FragColor=vec4(mix(vec3(1.,.8,.5),vec3(1.,.34,.08),smoothstep(0.,.6,x))*f*4.5*heat,1.);}`})
 const face=new T.Mesh(new T.PlaneGeometry(.30,.30),star);face.position.z=-.03;root.add(face)
 for(let i=0;i<2;i++)root.add(new T.Mesh(new T.PlaneGeometry(.24,.11).rotateY(PI/2).translate(0,0,-.115).rotateZ(i*PI/2+.4),jet))
 // Topla namlunun arasındaki dar aralıktan iki yana sızan alev
 for(const s of [-1,1])root.add(new T.Mesh(new T.PlaneGeometry(.062,.04).translate(s*.024,-.004,.1215),star))
 for(const o of root.children){o.frustumCulled=false;o.renderOrder=3;o.castShadow=false}

 // Duman ve toz: dönen, yumuşak kenarlı, oda ışığı kadar görünen parçalar.
 const puffs=Array.from({length:14},()=>{
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{a:{value:0},s:{value:0},c:{value:new T.Color()}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 v;uniform float a,s;uniform vec3 c;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23))+s)*43758.5);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){float r=length(v),k=n(v*2.3+s)*.6+n(v*5.1-s)*.4;gl_FragColor=vec4(c,a*smoothstep(1.,.15,r+.55*(k-.5))*(.35+.9*k));}`})
  const o=new T.Mesh(new T.PlaneGeometry(1,1),m);o.visible=false;o.frustumCulled=false;o.renderOrder=2;o.name='Duman';scene.add(o)
  return {o,m,t:9,life:1,v:new T.Vector3(),from:.03,to:.3,a:.2,spin:0,tone:null}
 })
 let turn=0,t=9,wisp=0,kept=null,comfort=false
 const at=new T.Vector3(),way=new T.Vector3(),q=new T.Quaternion(),z=new T.Vector3(0,0,1)
 const GREY=new T.Color(.62,.62,.6),EARTH=new T.Color(.5,.43,.34)
 function puff(p,v,o){const s=puffs[turn=(turn+1)%puffs.length];s.o.position.copy(p);s.v.copy(v);Object.assign(s,{t:0,spin:random()*6,...o});s.m.uniforms.s.value=random()*40;s.o.visible=true}
 const spread=(d,k)=>way.set(d.x+(random()-.5)*k,d.y+(random()-.5)*k,d.z+(random()-.5)*k)
 function release(){if(!kept)return;const f=g.face;f.intensity=kept.i;f.distance=kept.d;f.color.copy(kept.c);f.position.copy(kept.p);kept=null}
 function glow(){const k=t<.02?1:exp(-(t-.02)*40);heat.value=(comfort?.3:1)*k;if(g.face)g.face.intensity=(comfort?10:58)*k}
 return {
  start(mouth,dir,{comfort:soft=false}={}){
   comfort=soft;t=0;wisp=1;seed.value=random()*40;root.position.copy(mouth);root.quaternion.setFromUnitVectors(z,at.copy(dir).negate());root.visible=true
   for(let i=0;i<4;i++)puff(at.copy(mouth).addScaledVector(dir,.05+.09*i),spread(dir,.35).multiplyScalar(2.1-.45*i),{life:.9+.5*random(),from:.05,to:.34+.1*i,a:.20-.02*i,tone:GREY})
   const f=g.face;if(f){kept??={i:f.intensity,d:f.distance,c:f.color.clone(),p:f.position.clone()};f.color.setHex(0xffb468);f.position.copy(mouth).addScaledVector(dir,min(1.1,max(.3,(g.torch?.gap??1)-.6)));f.distance=13}
   glow()
  },
  dust(p,dir){for(let i=0;i<4;i++){const v=spread(dir,1.6).multiplyScalar(-.28).clone();puff(at.copy(p).addScaledVector(dir,-.04),v,{life:.8+.6*random(),from:.04,to:.3,a:.26,tone:EARTH})}},
  update(dt,cam,gun){
   if((t+=dt)<LIFE)glow()
   else if(root.visible){root.visible=false;release()}
   // Ağızdan bir süre ince bir duman çıkmayı sürdürür.
   if(wisp>0&&gun?.visible){const was=wisp;wisp-=dt*.9;if(Math.floor(was*7)!==Math.floor(wisp*7))puff(at.set(0,.004,-.17).applyMatrix4(gun.matrixWorld),way.set((random()-.5)*.03,.10+.05*random(),(random()-.5)*.03),{life:1.5+.5*random(),from:.014,to:.13,a:.085+.05*wisp,tone:GREY})}
   const lit=.035+.2*(g.power?.at(g.P.room)??1)+.22*(g.torch?.level??0)+(root.visible?1.4*heat.value:0)
   for(const s of puffs)if(s.o.visible){
    s.t+=dt;const u=s.t/s.life;if(u>=1){s.o.visible=false;continue}
    s.v.multiplyScalar(exp(-3.4*dt));s.v.y+=.10*dt;s.o.position.addScaledVector(s.v,dt)
    const size=s.from+(s.to-s.from)*(1-(1-u)**2.2);s.o.scale.setScalar(size*2);s.o.quaternion.copy(cam.quaternion).multiply(q.setFromAxisAngle(z,s.spin+u*.5))
    s.m.uniforms.a.value=s.a*min(1,u*9)*(1-u)**1.4;s.m.uniforms.c.value.copy(s.tone).multiplyScalar(lit)
   }
  }}
}
