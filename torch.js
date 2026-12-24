import * as T from 'three'
import {handModel,carry} from './held-torch.js'

// Eldeki fener. Işığı gerçek bir SpotLight: göğüs kamerasının sağında ve aşağısında durduğu için
// gölgeler nesnenin yanından görünür. Kaynak elin gerisinde kalır; duvara dayanınca duvarın
// arkasına geçmesin. Hüzme fotometrik bir eğriden gelir: sıcak göbek,
// çevresinde sönük taşma, kenarında reflektörün ince halkası.
const DECAY=1.91,ANGLE=.68
const pars='lights_pars_begin'
if(!T.ShaderChunk[pars].includes('fener'))T.ShaderChunk[pars]=T.ShaderChunk[pars].replace(/(float spotAttenuation = getSpotAttenuation\([^;]+;)/,`$1
  // fener
#ifdef HELD
  if(abs(spotLight.decay-${DECAY})<.005){light.color=vec3(0.);light.visible=false;return;}
  // B1'den antreye bakan spot, dibinden geçen eli yakmasın (dönem odaları da kısıyor).
  if(abs(spotLight.decay-1.55)<.005)spotAttenuation*=hallSpot;
#endif
  if(abs(spotLight.decay-${DECAY})<.005){
   float far=length(lVector),off=acos(clamp(angleCos,-1.,1.));
   float beam=exp(-off*off*52.)+.32*exp(-off*off*7.5)+.03*exp(-pow((off-.52)*24.,2.));
   beam*=smoothstep(${(ANGLE-.015).toFixed(3)},${(ANGLE-.13).toFixed(3)},off);
   light.color=spotLight.color*beam*(1.-smoothstep(13.,17.,far))/(16.+far*far);
#ifdef TUP
   // Cam: hüzmeden bu kadarı geri döner. Televizyonda küçük bir yansıma (tape.js), sera camında üçte biri (layout.js).
   light.color*=TUP;
#endif
   light.visible=spotLight.color.r*beam>.0004&&far<17.;
   return;
  }`)
// Kendi gölgelendiricisi olan yüzeyler (su, cam) feneri buradan okur.
export const TORCH={torchPos:{value:new T.Vector3()},torchDir:{value:new T.Vector3(0,0,-1)},torchOn:{value:0}}
export const torchGLSL=`
 uniform vec3 torchPos,torchDir;uniform float torchOn;
 float torchAt(vec3 p){
  vec3 l=p-torchPos;float d=length(l),off=acos(clamp(dot(l/d,torchDir),-1.,1.));
  return torchOn*12.*(exp(-off*off*52.)+.32*exp(-off*off*7.5))*smoothstep(.68,.55,off)/(16.+d*d);
 }`

// surfaces, env: elin malzemeleri. probe(yön): hüzmenin önündeki ilk engele uzaklık (m).
export function torch(scene,{surfaces,env,probe=()=>4}={}){
 const light=new T.SpotLight(0xffe4c0,0,17,ANGLE,1,DECAY)
 light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.near=.12
 light.shadow.bias=-.0006;light.shadow.normalBias=.012;light.shadow.radius=2.2
 // Yedi buçuk metreden ötedeki eşyanın gölgesi hüzmenin içinde okunmaz: haritaya hiç çizilmez.
 const matrices=light.shadow.updateMatrices
 light.shadow.updateMatrices=function(l,...rest){const d=l.distance;l.distance=7.5;matrices.call(this,l,...rest);l.distance=d}
 light.name='Fener';scene.add(light,light.target)
 const model=surfaces&&handModel(surfaces,env);let hand=null
 if(model)scene.add(model.group)
 const yaw={at:0,v:0},pitch={at:0,v:0},e=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion(),dir=new T.Vector3(),offset=new T.Vector3()
 let on=false,level=0,far=4,fresh=true,t=0,sag=0,close=0,wall=0
 function follow(s,goal,dt,w,z){
  const n=Math.max(1,Math.ceil(dt*160)),h=dt/n
  for(let i=0;i<n;i++){s.v+=((goal-s.at)*w*w-2*z*w*s.v)*h;s.at+=s.v*h}
  s.at=T.MathUtils.clamp(s.at,goal-.35,goal+.35)
 }
 const others=[]
 return {light,
  get on(){return on},get level(){return level},
  toggle(v=!on){on=v},
  // Kameralar oyuncunun elini boşlukta göstermesin.
  hide(draw){const v=model?.group.visible;if(model)model.group.visible=false;draw();if(model)model.group.visible=v},
  get raised(){return hand?.raise??0},
  // Hüzmenin önündeki ilk engel (m)
  get gap(){return far},
  // Olaylar pili kısa süre çektirir: 0 olağan, 1 sönmüş.
  sag(v){sag=v},
  update(dt,cam,{phase=0,bob=0,comfort=false,busy=false,near=false,room=1,hall=true,work=null}={}){
   t+=dt
   const r=cam.rotation
   if(fresh||dt>.5){yaw.at=r.y;pitch.at=r.x;yaw.v=pitch.v=0;fresh=false}
   else{const w=comfort?38:15.5,z=comfort?1:.78;follow(yaw,r.y,dt,w,z);follow(pitch,r.x,dt,w,z)}
   level=T.MathUtils.clamp(level+(on?dt*9:-dt*14),0,1)
   const k=comfort?.15:1
   // Elde bir şey incelenirken ışık yarım metre öndeki nesneye çevrilir, yakından yakmasın diye kısılır.
   close=T.MathUtils.damp(close,near?1:0,7,dt)
   e.set(pitch.at-.012+.31*close+k*(.006*bob*Math.cos(phase*2-.8)+.0026*Math.sin(t*1.1)),yaw.at+.028+.27*close+k*(.0085*bob*Math.sin(phase+.4)+.0022*Math.sin(t*.77)),0,'YXZ')
   q.setFromEuler(e);dir.set(0,0,-1).applyQuaternion(q)
   offset.set(.15,-.19,-.02).applyQuaternion(cam.quaternion)
   light.position.copy(cam.position).add(offset)
   light.target.position.copy(light.position).addScaledVector(dir,4)
   // Sayı kilidinin yakın planı: aynı ışık, elden bırakılıp kilidin karşısına çekilmiş gibi yumuşar.
   const w=work?.k??0;if(w){light.position.lerp(work.at,w);light.target.position.lerp(work.to,w)}
   light.updateMatrixWorld();light.target.updateMatrixWorld()
   // Bir adım ötedeki yüzeyde hüzme kendini kısar: dolabın içindeki kâğıt, pano ve levhalar beyaza yanmasın.
   wall=T.MathUtils.damp(wall,1-T.MathUtils.smoothstep(far,.7,2.1),5,dt)
   const weak=(1-sag*(comfort?.6:1))*(1-.5*wall),power=level*weak*(1+(comfort?0:.012*Math.sin(t*9.3)))
   light.intensity=T.MathUtils.lerp(560*power*(1-.45*close),work?.power??0,w)
   TORCH.torchPos.value.copy(light.position);TORCH.torchDir.value.copy(dir);TORCH.torchOn.value=power
   if(!model)return
   hand??=carry(model,cam)
   const gap=far=probe(dir)
   hand.update(dt,{up:on&&!busy,yaw:yaw.at,pitch:pitch.at,phase,bob,k,t,gap})
   model.light({on:power,room,hall,aim:dir,bounce:power*(.08+1.5/(1+.4*gap*gap))})
  },
  // Yalnız fener kımıldadıysa öteki ışıkların gölgesi yeniden çizilmez.
  shadows(renderer,dirty){
   if(!others.length)scene.traverse(o=>{if(o.isLight&&o.castShadow&&o!==light&&o.shadow.autoUpdate)others.push(o.shadow)})
   for(const s of others)s.autoUpdate=dirty
   light.shadow.autoUpdate=light.intensity>.05
   // Fener merceğin yanında: kameranın görmediği odadaki eşya görünür bir gölge düşüremez.
   light.shadow.camera.layers.set(0)
   renderer.shadowMap.needsUpdate=dirty||light.intensity>.05
  },
  release(){for(const s of others)s.autoUpdate=true;light.shadow.autoUpdate=true}
 }
}
