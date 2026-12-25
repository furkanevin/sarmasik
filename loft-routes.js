import * as T from 'three'
import {brassKey} from './lock-plate.js'
export const X=-1.75,Z=-5.69,KEY=[X+.135,.703,Z-.388]

export function routes(scene,k,root,FLOOR,wood,oak,iron){
 const {box,contact,tube}=k,{S,plank,block,rivet,rod}=k.fit
 const group=(name,parent=root)=>{
  const o=new T.Group();o.name=name;o.visible=false;parent.add(o);return o
 }
 const chest=group('Sandık'),door=group('Baca ağzı'),lid=group('Sürme kapak',door),lap=group('Kucaktaki anahtar')
 chest.position.set(X,FLOOR,Z);door.position.set(X,FLOOR,-5.37)
 k.start(()=>{
  for(let i=0;i<4;i++){
   for(const s of [-1,1]){
    plank(wood,0,.078+.088*i,s*.249,.81,.087,.03,{c:.004,seed:s+i})
    plank(oak,s*.39,.078+.088*i,0,.03,.087,.47,{c:.003,seed:s+i})
   }
   plank(wood,0,.411,(i-1.5)*.134,.832,.047,.133,{c:.005,seed:i*7})
  }
  for(const x of [-.31,.31]){
   for(const z of [-.19,.19])block(oak,x,.025,z,.093,.05,.084,.005)
   block(iron,x,.209,-.267,.04,.356,.007,.003)
   block(iron,x,.436,0,.04,.005,.528,.002)
   for(const y of [.06,.17,.35])rivet(S.bolt,[x,y,-.273],[0,0,-1],.005)
  }
  block(iron,0,.248,-.269,.147,.077,.008,.004)
  tube(S.brass,[[-.057,.257,-.272],[-.054,.234,-.307],[-.045,.19,-.32],[.045,.19,-.32],[.054,.234,-.307],[.057,.257,-.272]],.007,18)
  contact(0,0,1.27,.94)
 })
 k.flush('Sandık',chest)

 // Omuzdan düşmüş kösele bağ, anahtarın yonca başlığından geçer.
 lap.position.set(...KEY);lap.position.y+=FLOOR
 k.start(()=>{
  tube(iron,[[.052,.107,.254],[.046,.058,.19],[.033,.033,.132],[.018,.014,.06],[.004,.024,.037]],.004,18)
  k.add(new T.TorusGeometry(.023,.0031,8,24),S.brass,.004,.02,.06,.37,.38)
 })
 k.flush('Kösele',lap)
 const key=new T.Group();lap.add(key);key.rotation.set(.06,1.23,-.28,'YXZ');brassKey(k,key,{scale:.78})
 key.traverse(o=>{if(o.material){o.material.metalness=.48;o.material.emissive.setHex(0x59340e);o.material.emissiveIntensity=.31}})

 const dark=new T.MeshBasicMaterial({color:0x010100})
 k.start(()=>{
  box(dark,0,.531,.016,.74,.798,.012)
  for(const s of [-1,1]){
   plank(oak,s*.391,.54,-.011,.055,.872,.06,{c:.005})
   block(iron,s*.37,.58,-.044,.036,.85,.01,.002)
   for(const y of [.22,.59,.92])rivet(S.bolt,[s*.37,y,-.051],[0,0,-1],.006)
  }
  for(const y of [.132,.948])plank(oak,0,y,-.019,.732,.055,.07,{c:.004})
 })
 k.flush('Baca ağzı',door)
 k.start(()=>{
  for(let i=0;i<6;i++)plank(wood,(i-2.5)*.119,.486,-.019,.117,.712,.03,{c:.003,seed:i+2})
  for(const y of [.258,.704])block(iron,0,y,-.04,.698,.044,.009,.002)
  for(const x of [-.31,.31])for(const y of [.258,.704])rivet(S.bolt,[x,y,-.047],[0,0,-1],.006)
  for(const x of [-.078,.078])rod(S.brass,[x,.619,-.037],[x,.619,-.094],.009,12)
  rod(S.brass,[-.083,.619,-.094],[.083,.619,-.094],.011,16)
 })
 k.flush('Sürme kapak',lid)

 // Geçit ayrı çizilir. Alttan geçen fenerin önünü döşeme kirişleri sırayla keser.
 const tunnel=group('Servis bacası',scene),pass={value:-1}
 const board=(m,slot=false)=>{
  const n=new T.MeshBasicMaterial({map:slot?null:m.map,color:slot?0xffffff:m.color})
  n.userData={mains:false,cell:'U'}
  n.onBeforeCompile=sh=>{
   sh.uniforms.pass=pass
   sh.vertexShader='varying vec3 local;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocal=position;')
   sh.fragmentShader='varying vec3 local;uniform float pass;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
    float d=local.z-1.63;
    float light=exp(-2.8*pow(abs(local.x-pass),2.)-3.9*d*d);
    float y=clamp(local.y,0.,.75);
    float slat=smoothstep(.28,.49,abs(fract(d*6.7-y*.83)-.5));
    float endLight=.21+.4*exp(-3.*abs(local.z))+.48*smoothstep(2.35,3.24,local.z);
    outgoingLight=${slot?'vec3(1.,.58,.23)*(.014+light*1.65)':'diffuseColor.rgb*(vec3(.79,.76,.71)*endLight+vec3(1.,.68,.31)*light*(.65+slat*2.6))'};
    #include <opaque_fragment>`)
  }
  n.customProgramCacheKey=()=>'baca'+slot
  return n
 }
 const plankM=board(wood),frame=board(oak),glint=board(null,true)
 tunnel.position.set(-1.9,FLOOR+.08,-8.44)
 k.start(()=>{
  for(const s of [-1,1])for(let i=0;i<6;i++)plank(plankM,s*.379,.064+i*.128,1.52,.035,.126,3.65,{c:.003,seed:i*3+s})
  for(let i=0;i<24;i++){
   const z=-.19+.15*i
   plank(plankM,0,.78,z,.8,.03,.149,{c:.002,seed:i})
   plank(plankM,0,-.018,z,.8,.036,i>=10&&i<=14?.133:.149,{c:.002,seed:i+7})
  }
  box(glint,0,-.005,1.58,.78,.006,.96)
  box(dark,0,-.069,1.53,.81,.01,3.8)
  for(const z of [.08,1.04,2.04,3.05]){
   for(const s of [-1,1])plank(frame,s*.337,.36,z,.048,.72,.052,{c:.004})
   plank(frame,0,.73,z,.725,.073,.063,{c:.005})
  }
  for(let i=0;i<6;i++)plank(frame,(i-2.5)*.12,.38,3.22,.117,.78,.04,{c:.003,seed:i})
  box(dark,0,.38,3.25,.78,.78,.01)
  for(const y of [.18,.235]){
   tube(frame,[[-.293,y,-.2],[-.296,y,1.1],[-.292,y+.01,1.8],[-.294,y,3.19]],.019,26)
   for(const z of [.32,1.85,2.74])rod(plankM,[-.294,y,z],[-.294,y,z+.065],.026,12)
  }
  for(const z of [.32,1.85,2.74])block(frame,-.321,.214,z+.032,.08,.145,.026,.002)
 })
 k.flush('Servis bacası',tunnel)
 tunnel.traverse(o=>{if(o.isMesh){o.userData.cell='U';o.castShadow=false}})
 return {chest,door,lid,lap,tunnel,pass,
  set(mode){
   chest.visible=!!mode;chest.position.x=X;door.visible=lid.visible=mode==='baca';lap.visible=mode==='uyuyan'
   lid.position.y=0;tunnel.visible=false;pass.value=-1
  }}
}
