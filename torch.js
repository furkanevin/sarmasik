import * as T from 'three'
import {handModel,carry} from './held-torch.js'
import {trail,HAND} from './bodycam.js'

// Eldeki fener. Işığı gerçek bir SpotLight: göğüs kamerasının sağında ve aşağısında durduğu için
// gölgeler nesnenin yanından görünür. Kaynak elin gerisinde kalır; duvara dayanınca duvarın
// arkasına geçmesin. Hüzme fotometrik bir eğriden gelir: sıcak göbek,
// çevresinde sönük taşma, kenarında reflektörün ince halkası.
const DECAY=1.91,ANGLE=.68
// Seken ışık: hüzmenin düştüğü yerden odaya dönen solgun pay. Yüzeye yaslı ikinci bir SpotLight'tır, yalnız yüzeyin
// önündeki yarıyı aydınlatır, gölge düşürmez. İşareti fenerinkine yakındır ki onu ayıran odalar bunu da ayırsın.
const BOUNCE=1.918,SPILL=5.2,SPILLED=7.5
const pars='lights_pars_begin'
if(!T.ShaderChunk[pars].includes('fener'))T.ShaderChunk[pars]=T.ShaderChunk[pars].replace(/(float spotAttenuation = getSpotAttenuation\([^;]+;)/,`$1
  // fener
#ifdef HELD
  if(abs(spotLight.decay-${DECAY})<.01){light.color=vec3(0.);light.visible=false;return;}
  // B1'den antreye bakan spot, dibinden geçen eli yakmasın (dönem odaları da kısıyor).
  if(abs(spotLight.decay-1.55)<.005)spotAttenuation*=hallSpot;
#endif
  if(abs(spotLight.decay-${BOUNCE})<.003){
   float r=length(lVector);
   light.color=spotLight.color*max(0.,angleCos)*(1.-smoothstep(3.2,${SPILL},r))/(.75+r*r);
#ifdef TUP
   light.color*=TUP;
#endif
   light.visible=spotLight.color.r>.0004&&r<${SPILL};
   return;
  }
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
// Seken ışık geniş bir lekeden gelir: parlak zeminde lamba gibi tek bir nokta yakmaz, yalnız boyayı aydınlatır.
const begin='lights_fragment_begin',spots=T.ShaderChunk[begin]
if(!spots.includes('sekme')){
 const at=spots.indexOf('getSpotLightInfo('),call='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',i=spots.indexOf(call,at)
 if(at<0||i<0)throw Error('Three.js ışık döngüsü değişmiş')
 T.ShaderChunk[begin]=spots.slice(0,i)+`// Işığın ulaşmadığı pikselde yansıma hesaplanmaz.
 if(directLight.visible){vec3 sekme=reflectedLight.directSpecular;${call}
  if(abs(spotLight.decay-${BOUNCE})<.003)reflectedLight.directSpecular=mix(sekme,reflectedLight.directSpecular,.06);}`+spots.slice(i+call.length)
}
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
 const back=new T.SpotLight(0xffe4c0,0,SPILL,Math.PI/2,1,BOUNCE);back.name='Fenerin sektiği yer';back.userData.mains=false;scene.add(back,back.target)
 const spot=new T.Vector3(),paint=new T.Color(1,1,1);let reach=2,landed=false
 const model=surfaces&&handModel(surfaces,env);let hand=null
 if(model)scene.add(model.group)
 const yaw=trail(),pitch=trail(),e=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion(),dir=new T.Vector3(),offset=new T.Vector3()
 let on=false,level=0,far=4,t=0,sag=0,close=0,wall=0
 const others=[]
 return {light,back,
  get on(){return on},get level(){return level},
  toggle(v=!on){on=v},
  // Kameralar oyuncunun elini boşlukta göstermesin.
  hide(draw){const v=model?.group.visible;if(model)model.group.visible=false;draw();if(model)model.group.visible=v},
  get raised(){return hand?.raise??0},
  // Hüzmenin önündeki ilk engel (m)
  get gap(){return far},
  // Olaylar pili kısa süre çektirir: 0 olağan, 1 sönmüş.
  sag(v){sag=v},
  update(dt,cam,{phase=0,bob=0,comfort=false,busy=false,near=false,room=1,hall=true,work=null,aim=null,tint=null,ceiling=2.9}={}){
   t+=dt
   // aim: {yaw,pitch,k}. k 1 iken el nişanı izler ve kameranın önünden gider; 0 iken kamerayı geriden izler.
   const r=cam.rotation,lead=aim?.k??0,mix=T.MathUtils.lerp
   const w0=comfort?38:mix(15.5,HAND.w,lead),z0=comfort?1:mix(.78,HAND.z,lead),far0=mix(.35,HAND.max,lead)
   yaw.to(mix(r.y,aim?.yaw??0,lead),dt,w0,z0,far0);pitch.to(mix(r.x,aim?.pitch??0,lead),dt,w0,z0,far0)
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
   // Sekme: ilk engelin biraz önünde durur, duvardan odaya bakar. Yer değiştirirken atlamaz.
   const roof=dir.y>.05?(ceiling-light.position.y)/dir.y:9,hit=Math.max(.35,Math.min(far=probe(dir),roof))
   reach=landed&&dt<.5?T.MathUtils.damp(reach,hit,12,dt):hit;landed=true
   spot.copy(light.position).addScaledVector(dir,Math.max(.12,reach-.28))
   back.position.copy(spot);back.target.position.copy(light.position);back.updateMatrixWorld();back.target.updateMatrixWorld()
   if(tint)paint.lerp(tint,dt>.5?1:1-Math.exp(-dt*4))
   back.color.copy(light.color).multiply(paint)
   back.intensity=(1-w)*power*SPILLED*(1-.35*close)
   TORCH.torchPos.value.copy(light.position);TORCH.torchDir.value.copy(dir);TORCH.torchOn.value=power
   if(!model)return
   hand??=carry(model,cam)
   const gap=far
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
