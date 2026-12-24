import * as T from 'three'
import {ROOTS} from './layout.js'
import {shadow} from './photo.js'
import * as sound from './sound.js'

// Seradaki körüklü makine: oyuncu sırtını dönmüşken deklanşör kendiliğinden düşer, tepsideki
// magnezyum bir an parlar. O ışık, makinenin başında duran birinin gölgesini oyuncunun baktığı
// duvara düşürür; ışık sönünce duvar boştur. Gölge, fotoğraftakini çizen aynı işlevden gelir.
const PI=Math.PI,W=480,H=380,CX=140,TALL=350,BASE=377,SIZE=2.55,CUT=.21 // CUT: eteğin döşemede kalan payı
// Kapısız duvar parçaları. at: gölgenin ayak ucu, lo-hi: ondan sola ve sağa kalan yer (m), off: duvardaki
// levha ve borunun önüne çıkacak kadar.
const WALLS=[
 {at:[-1.85,-12.66],turn:PI,flip:1,lo:-.72,hi:1.72,off:.03},
 {at:[1.85,-12.66],turn:PI,flip:-1,lo:-1.72,hi:.72,off:.135},
 {at:[3.6,-13.25],turn:-PI/2,flip:-1,lo:-2.1,hi:.58,off:.1},
 {at:[3.6,-17.62],turn:-PI/2,flip:-1,lo:-2.1,hi:.68,off:.135}
]
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),smooth=T.MathUtils.smoothstep

function figure(){
 const c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d',{willReadFrequently:true});shadow(q,CX,BASE,TALL,1)
 // Güneşin yumuşak kenarı magnezyumun küçük alevinde keskinleşir.
 const d=q.getImageData(0,0,W,H);for(let i=3;i<d.data.length;i+=4)d.data[i]=255*smooth(d.data[i],50,190);q.putImageData(d,0,0)
 const map=new T.CanvasTexture(c);map.anisotropy=8
 // Bir dörtgen duvarda, biri döşemede: döşemedeki ışığa doğru daralıp silinir.
 const N=8,g=new T.BufferGeometry(),pos=new Float32Array((N+1)*4*3),uv=new Float32Array((N+1)*4*2),tint=new Float32Array((N+1)*4*4),ix=[]
 for(let i=0;i<N;i++)for(const r of [0,2]){const a=r*(N+1)+i,b=a+N+1;ix.push(a,a+1,b+1,a,b+1,b)}
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(tint,4));g.setIndex(ix)
 const mat=new T.MeshBasicMaterial({color:0,map,transparent:true,opacity:0,depthWrite:false,vertexColors:true,fog:false,side:T.DoubleSide})
 const mesh=new T.Mesh(g,mat);mesh.name='Makinenin başındaki gölge';mesh.visible=mesh.frustumCulled=false;mesh.renderOrder=3
 return {mesh,mat,put(w,light){
  mesh.position.set(w.at[0],0,w.at[1]);mesh.rotation.y=w.turn;mesh.updateMatrixWorld()
  const l=mesh.worldToLocal(light.clone()),FAR=1.6,TOP=2.1
  // Sıralar: döşemenin ışığa yakın ucu, duvar dibi; duvar dibi, tepe
  for(const [r,y,z,a] of [[0,.013,FAR,0],[1,.013,w.off,1],[2,0,w.off,1],[3,TOP,w.off,1]])for(let i=0;i<=N;i++){
   const u=w.lo+(w.hi-w.lo)*i/N,t=CUT+(r===3?TOP/SIZE:0),n=r*(N+1)+i
   pos.set([u+(l.x-u)*(r?0:FAR/l.z),y,z],n*3);uv.set([(CX+TALL*(w.flip*u/SIZE+.1*t))/W,1-(BASE-TALL*t)/H],n*2);tint.set([1,1,1,a],n*4)
  }
  for(const k of ['position','uv','color'])g.attributes[k].needsUpdate=true
 }}
}
// Tepsiden kalkan ince duman
function puff(){
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{age:{value:0},light:{value:1}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform float age,light;
   float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
   float f(vec2 p){return .55*n(p)+.3*n(p*2.1+4.)+.15*n(p*4.3+9.);}
   void main(){
    // Tek bir öbek kalkar, yükseldikçe açılıp dağılır; arkasında ince bir iplik kalır.
    vec2 p=vec2((v.x-.5)*.7,v.y*1.1);float rise=.05+.62*(1.-exp(-age*.42)),r=.055+.036*age;
    p.x+=(f(vec2(p.y*5.-age*.5,age*.25))-.5)*(.05+.22*p.y)-.02*age*p.y;
    vec2 d=(p-vec2(0.,rise))/vec2(r,r*1.25);float cloud=exp(-dot(d,d))*smoothstep(.30,.72,f(p*13.+vec2(0.,-age*.9))+.22*exp(-age));
    float thread=exp(-p.x*p.x/(.00012+.0011*p.y))*(1.-smoothstep(rise*.3,rise,p.y))*smoothstep(.25,.7,f(vec2(p.x*20.,p.y*9.-age*1.6)));
    float edge=smoothstep(0.,.02,v.y)*(1.-smoothstep(.8,1.,v.y))*(1.-smoothstep(.36,.5,abs(v.x-.5)));
    float a=(.72*cloud*exp(-age*.28)+.34*thread*exp(-age*.4))*edge*smoothstep(0.,.12,age)*(1.-smoothstep(4.5,7.,age));
    gl_FragColor=vec4(vec3(.17,.16,.145)*light,a);
   }`})
 const mesh=new T.Mesh(new T.PlaneGeometry(.7,1.1).translate(0,.55,0),mat);mesh.name='Magnezyum dumanı';mesh.visible=false;return {mesh,mat}
}

export function makineOlay(g,{far,facing,anim,soft}){
 const {scene,moving,clock,P,power,face,izler}=g,machine=izler.machine,{tel,tepsi}=machine.userData,at=[machine.position.x,machine.position.z]
 const her=figure(),smoke=puff(),pan=machine.localToWorld(tepsi.clone()),light=new T.Vector3()
 smoke.mesh.position.copy(pan);scene.add(her.mesh,smoke.mesh)
 // Makineyi görmüş olmalı; hızla dönerken de olmaz, yoksa gölge kareden kaçar.
 let seen=0,still=0,was=clock(),yaw=P.yaw
 moving.push({tick(){
  const c=clock(),d=c-was;if(d<=0)return false
  still=Math.abs(wrap(P.yaw-yaw))/d<.7?still+d:0;yaw=P.yaw;was=c
  if(seen<.5&&P.room==='E'&&far(...at)<4.5&&facing(...at)>.82)seen+=d
  return false
 }})
 // Duvara bakışı bir kök kesmesin.
 const open=([x,z])=>ROOTS.every(([a,b])=>{const u=x-P.x,v=z-P.z,k=T.MathUtils.clamp(((a-P.x)*u+(b-P.z)*v)/(u*u+v*v),0,1);return Math.hypot(P.x+u*k-a,P.z+v*k-b)>.85})
 const wall=()=>WALLS.map(w=>[facing(...w.at),w]).sort((a,b)=>b[0]-a[0])[0]
 // Işığın gücü. Konfor kipinde sönük, ağır doğar ve ağır söner.
 const glow=t=>soft()?.36*smooth(t,0,.35)*(1-smooth(t,.55,1.5)):t<.05?t/.05:t<.17?1:Math.exp(-(t-.17)/.15)
 return {room:'E',big:false,urgent:true,
  when(){if(seen<.5||still<.3||P.time<4||facing(...at)>-.15||far(...at)<.9)return false;const [f,w]=wall();return f>.75&&far(...w.at)>1.3&&open(w.at)},
  *run(){
   const w=wall()[1],{color,distance}=face,old=color.getHex()
   // Işık makinenin duvardan uzak yanındadır: gölgesi önüne düşer.
   const dx=at[0]-w.at[0],dz=at[1]-w.at[1],l=Math.hypot(dx,dz);light.set(at[0]+dx/l*.35,pan.y,at[1]+dz/l*.35);her.put(w,light)
   try{
    her.mesh.visible=true;face.position.copy(light);face.distance=11;color.setHex(0xfff0dc)
    sound.at('deklansor',pan.toArray(),{volume:.8,near:1.4});yield .06
    sound.at('flas',pan.toArray(),{volume:.9,near:2})
    yield* anim(7,(e,t)=>{
     const v=t<2?glow(t):0;face.intensity=160*v;her.mat.opacity=.975*v/(v+.015);her.mesh.visible=v>.002
     // Tel, biri daha yeni bırakmış gibi sallanır.
     tel.rotation.z=.17*Math.exp(-t*.55)*Math.sin(t*4.6)
     smoke.mesh.visible=t>.08;smoke.mesh.rotation.y=Math.atan2(P.x-pan.x,P.z-pan.z);smoke.mat.uniforms.age.value=t;smoke.mat.uniforms.light.value=.15+.85*power.at('E')+3*v
    })
   }finally{her.mesh.visible=smoke.mesh.visible=false;her.mat.opacity=face.intensity=tel.rotation.z=0;face.distance=distance;color.setHex(old)}
  }}
}
