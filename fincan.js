import * as T from 'three'
import {proxy} from './interact.js'
import * as sound from './sound.js'

// İki ince kıvrım yükseldikçe açılır, çay soğudukça silinir.
function steam(){
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{age:{value:0},light:{value:1}},
  vertexShader:`varying vec2 v;
   void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;
   uniform float age,light;
   float wisp(float x,float y,float t){
    float p=9.*y-2.2*t;
    float d=x-(.027+.11*y)*sin(p)-.048*y*sin(1.8*p+t);
    float w=.032+.075*y;
    return exp(-d*d/(w*w))*(.65+.35*sin(1.4*p));
   }
   void main(){
    float x=v.x-.5,y=v.y;
    float a=wisp(x+.066,y,age)+.76*wisp(x-.064,y,age+.95);
    a*=smoothstep(0.,.085,y)*(1.-smoothstep(.16,1.,y))*(1.-smoothstep(19.,36.,age));
    gl_FragColor=vec4(.79,.76,.68,.16*a*light);
   }`
 })
 const o=new T.Mesh(new T.PlaneGeometry(.123,.19),mat)
 o.name='Çay buharı'
 return o
}

export function fincan(g,facing,anim){
 const {layout,izler,scene,act,moving,dirty,say,P,power,clock}=g,k=layout.salon.kit
 // Sehpanın boş köşesi. Ayrı birleştir ki öteki altı fincanla birlikte görünmesin.
 const a=.05,u=-.129,v=-.109,y=.476
 const x=k.origin.x-1.57+u*Math.cos(a)+v*Math.sin(a),z=k.origin.z+.04+v*Math.cos(a)-u*Math.sin(a)
 const cup=new T.Group(),mist=steam()
 cup.name='Yedinci fincan';cup.visible=false;cup.position.set(x,y,z)
 layout.service.start(()=>k.cup(0,0,0,true,3.04));layout.service.flush(cup.name,cup)
 mist.geometry.translate(0,.095,0);mist.position.y=.054;cup.add(mist);scene.add(cup)
 act.add({targets:[proxy(scene,[x-.085,x+.085,y,y+.104,z-.085,z+.085])],range:2,enabled:()=>cup.visible,label:()=>'Fincana bak',use:()=>say('Hâlâ sıcak.')})
 // moving duraklamada da çağrılır. Oyun saati o sırada ilerlemez.
 let start=0
 moving.push({tick(){
  if(!cup.visible||!mist.visible)return false
  const age=clock()-start,uniforms=mist.material.uniforms
  mist.visible=age<36;mist.rotation.y=P.yaw
  uniforms.age.value=age;uniforms.light.value=.18+.82*power.at('B4')
  return false
 }})
 const ready=()=>izler.items.mektup.taken&&!g.readingLetter()&&facing(x,z)<-.45
 // Fincanı koşulun sınandığı karede koy. Sonraki karede oyuncu dönmüş olabilir.
 return {room:'B4',big:false,must:true,when:ready,run(){
  start=clock();cup.visible=true;dirty()
  sound.at('cam-tik',[x,y,z],{volume:.25,rate:1.18,near:1.5})
  return anim(.7,e=>{mist.scale.y=.2+.8*e})
 }}
}
