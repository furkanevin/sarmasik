import * as T from 'three'
import {handTorch,NEAR} from './hand-torch.js'

// Evdeki el ve fener. Model yankı salonundakiyle aynı; burada odanın gerçek ışıklarıyla
// aydınlanır. Kendi hüzmesi eli arkadan vurmaz, yalnız çarptığı yerden döneni alır.
const dir=new T.Vector3(0,0,-1),glow={value:new T.Vector3()},lit={value:1},spot={value:1},ahead={value:dir}
// Eldekine düşen ışığın yumuşak tavanı: diz, üstündeki pay, soldurma. Cam kapının dibindeki iki yeşil lamba eli
// yarım metreden vurur; rengi dizden önce solmaya başlar, az ışıkta ikisi de işlemez: karanlık odada el aynı kalır.
const CAP=new T.Vector3(1,.75,.75)
const WARM=new T.Color(1,.83,.6)

// Dimi dokuma: ince çapraz kabartma, yer yer solmuş.
export function twill(){
 const N=256,c=document.createElement('canvas');c.width=c.height=N
 const x=c.getContext('2d'),img=x.createImageData(N,N)
 let s=41;const r=()=>(s=Math.imul(1664525,s)+1013904223>>>0)/4294967296
 const thread=Array.from({length:128},()=>.82+.3*r())
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const k=((i+j*2)%8)/8,v=(.52+.48*Math.sin(k*2*Math.PI))*thread[(i>>1)%128]*(.9+.2*r()),o=(j*N+i)*4
  img.data[o]=img.data[o+1]=img.data[o+2]=Math.min(255,70+150*v);img.data[o+3]=255
 }
 x.putImageData(img,0,0)
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.repeat.set(26,26)
 return t
}
const FADE=`
float gone(float w){return 1.-smoothstep(.35,.9,w);}`
export const LEATHER=`
 vec3 tw=pow(abs(normalize(vN0)),vec3(4.));tw/=tw.x+tw.y+tw.z;
 vec3 q=vAt/.115;
 vec3 hide=texture2D(skin,q.zy).rgb*tw.x+texture2D(skin,q.xz).rgb*tw.y+texture2D(skin,q.xy).rgb*tw.z;
 float grain=dot(hide,vec3(.4,.5,.1)),rub=dot(vec3(textureLod(soil,vAt.zy*2.6,5.).r,textureLod(soil,vAt.xz*2.6+.3,5.).r,textureLod(soil,vAt.xy*2.6+.6,5.).r),tw);
 float worn=smoothstep(.72,1.,vColor.r)*smoothstep(.12,.34,rub);
 float s=dot(vAt-vec3(ARMAT),vec3(ARMDIR));
 diffuseColor.rgb*=(.42+4.2*grain)*mix(.62,1.25,worn);
 // Değerin yerinde saydığı yerde (parmak ucu) dikiş çizilmez.
 float w=max(fwidth(vCut),.00012),keen=smoothstep(.3,.6,fwidth(vCut)/max(1e-7,length(fwidth(vAt)))),ditch=keen*(1.-smoothstep(.00025,.0006+w,abs(vCut)));
 float stitch=keen*(1.-smoothstep(.0002,.0004+w,abs(abs(vCut)-.0014)))*step(.34,fract((vAt.x*.6+vAt.y+vAt.z*.8)*420.))*(1.-smoothstep(.0003,.0009,w));
 diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.6*ditch),vec3(.21,.16,.09),stitch*.75);
 // Bilekteki naylon kemer ve büzgülü ağız
 float strap=smoothstep(.0004,.0012,s)*(1.-smoothstep(.0212,.0220,s));
 vec3 nylon=vec3(.017,.018,.017)*(.7+.6*abs(sin(s*2600.))*gone(fwidth(s)*2600.*.3));
 diffuseColor.rgb=mix(diffuseColor.rgb,nylon,strap);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.020,.021,.020)*(.75+.5*grain*4.),smoothstep(.0214,.0224,s));`

export const GRAIN=`{
     float hgt=grain*.0042;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
     vec3 grad=sign(det)*(dFdx(hgt)*r1+dFdy(hgt)*r2);normal=normalize(abs(det)*normal-grad*(1.-strap));
    }`

const LUM='vec3(.2126,.7152,.0722)'
const SOFTEN=`
    {vec3 was=reflectedLight.directDiffuse+reflectedLight.directSpecular,fall=reflectedLight.directDiffuse/max(material.diffuseContribution,vec3(1e-4)),shine=reflectedLight.directSpecular;
     float g=dot(fall,${LUM}),low=.3*tavan.x;
     if(g>low){
      float over=max(0.,g-tavan.x),k=(min(g,tavan.x)+tavan.y*(1.-exp(-over/tavan.y)))/g,pale=tavan.z*smoothstep(low,tavan.x+tavan.y,g);
      reflectedLight.directDiffuse=material.diffuseContribution*mix(fall,vec3(g),pale)*k;reflectedLight.directSpecular=mix(shine,vec3(dot(shine,${LUM})),pale)*k;
      outgoingLight+=reflectedLight.directDiffuse+reflectedLight.directSpecular-was;
     }}`
// Aynı tavan, eldeki olmayan bir malzemeye (breaker.js: cam kapıya dönen pano kapağı).
export function soften(m,cap){
 const base=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.onBeforeCompile=function(sh,r){base.call(m,sh,r);sh.uniforms.tavan={value:cap};sh.fragmentShader='uniform vec3 tavan;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',SOFTEN+'\n#include <opaque_fragment>')}
 m.customProgramCacheKey=()=>key+'|tavan';return m
}
// soft: tabancanın çeliği kendi ayarıyla kalır (defense-models.js).
export function material(kind,{color,roughness,metalness=0,map,env,skin,soil,soft=!['mavi','celik'].includes(kind)}){
 const m=new T.MeshStandardMaterial({color,roughness,metalness,vertexColors:true,...env&&{envMap:env,envMapIntensity:.45}})
 if(kind==='kumas'){m.map=map;m.bumpMap=map;m.bumpScale=.35;m.side=T.DoubleSide}
 m.defines={...m.defines,HELD:1}
 // Gücü kendi okur: ana elektrik dağıtımı bu malzemeye dokunmaz.
 m.userData.mains=false
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{glow,litRoom:lit,hallSpot:spot,ahead,tavan:{value:CAP},skin:{value:skin},soil:{value:soil}})
  sh.vertexShader='varying vec3 vAt,vN0,vW;varying float vCut;varying vec2 vLathe;\n#ifdef DERI\nattribute float cut;\n#endif\n'+sh.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vAt=position;vN0=normal;vLathe=uv;vW=(modelMatrix*vec4(position,1.)).xyz;
    #ifdef DERI
    vCut=cut;
    #endif`)
   // Eldeki nesne duvara yaklaşınca içine girmesin: derinliği yarıya sıkıştır.
   .replace('#include <project_vertex>',`#include <project_vertex>
    vec4 near=projectionMatrix*vec4(0.,0.,mvPosition.z*.42,1.);gl_Position.z=near.z/near.w*gl_Position.w;`)
  sh.fragmentShader='varying vec3 vAt,vN0,vW;varying float vCut;varying vec2 vLathe;uniform sampler2D skin,soil;uniform vec3 glow,ahead,tavan;uniform float litRoom,hallSpot;'+FADE+'\n'+sh.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\n'+({
    deri:LEATHER.replace('ARMAT','.0365,-.0005,.090').replace('ARMDIR','.262,-.262,.929'),
    kumas:'float dust=textureLod(soil,vLathe*1.4,5.).r;diffuseColor.rgb*=.55+2.1*dust;',
    siyah:'float dust=texture2D(soil,vLathe*vec2(1.,9.)).r;diffuseColor.rgb*=.7+1.6*dust;diffuseColor.rgb+=vec3(.05,.052,.05)*smoothstep(1.25,1.7,vColor.r)*smoothstep(.12,.3,dust);',
    tirtik:'float dust=texture2D(soil,vLathe*vec2(1.,9.)).r;diffuseColor.rgb*=.7+1.6*dust;',
    // Mavi çelik (revolver.js): açığa çıkan kenar düz bir çizgi değil, kirin altında yer yer kalkmış mavi.
    mavi:`vec3 face3=abs(normalize(vN0));vec2 tq=face3.x>.55?vAt.zy:face3.y>.55?vAt.xz:vAt.xy;float dust=texture2D(soil,tq*8.5).r,rub=smoothstep(.09,.27,texture2D(soil,tq*3.1+.37).r);
     vec3 blued=min(diffuseColor.rgb,vec3(.017,.021,.029));diffuseColor.rgb=mix(blued,diffuseColor.rgb,rub)*(.62+1.7*dust);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.024,.012),.5*smoothstep(.27,.5,dust));`
   }[kind]??''))
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+({
    deri:'roughnessFactor=mix(.78,.52,worn)*(1.-.0*strap);roughnessFactor=mix(roughnessFactor,.86,strap);',
    siyah:'roughnessFactor*=.75+1.1*dust;',
    mavi:'roughnessFactor*=.7+1.35*dust;'
   }[kind]??''))
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+({
    deri:GRAIN,
    // Elmas tırtık: iki yönde çapraz oluklar
    tirtik:`{
     vec2 d=vec2(vLathe.x*46.+vLathe.y*2700./6.28,vLathe.x*46.-vLathe.y*2700./6.28),r=abs(fract(d)-.5)*2.,s=sign(fract(d)-.5);
     float fine=gone(max(fwidth(d.x),fwidth(d.y)));
     vec3 along=normalize((viewMatrix*vec4(ahead,0.)).xyz),round=normalize(cross(along,normal));
     normal=normalize(normal+fine*.6*(s.x*smoothstep(.3,1.,r.x)*(round-along)+s.y*smoothstep(.3,1.,r.y)*(round+along)));
     diffuseColor.rgb*=mix(1.,.4+.9*(1.-max(r.x,r.y)),fine);
    }`
   }[kind]??''))
   .replace('#include <opaque_fragment>',`${soft?SOFTEN:''}
    vec3 direct=min(outgoingLight,reflectedLight.directDiffuse+reflectedLight.directSpecular);
    outgoingLight=direct+(outgoingLight-direct)*mix(vec3(.05,.082,.115),vec3(1.),litRoom);
    // Hüzmenin vurduğu yerden dönen sıcak ışık önden gelir; dumandan ele ince bir pay daha.
    vec3 nw=normalize(normal*mat3(viewMatrix)),back=normalize(vW-cameraPosition);
    float face=dot(nw,ahead),sky=.5+.5*nw.y;
    outgoingLight+=glow*(diffuseColor.rgb*(.16+.24*sky+.6*max(0.,face*.8+.2))+mix(vec3(.04),diffuseColor.rgb,metalnessFactor)*(1.-roughnessFactor)*1.4*pow(max(0.,dot(reflect(back,normal*mat3(viewMatrix)),ahead)),3.));
    #include <opaque_fragment>`)
 }
 if(kind==='deri')m.defines.DERI=1
 m.customProgramCacheKey=()=>'fener-'+kind+(soft?'-tavan':'')
 return m
}

export function handModel({leather,ceil},env){
 const group=new T.Group(),geo=handTorch(),skin=leather.map,soil=ceil.map
 const m=(kind,o)=>material(kind,{skin,soil,soft:true,...o})
 const power={value:0},flat=(fragment,o={})=>{
  const m=new T.ShaderMaterial({uniforms:{on:power},vertexShader:'varying vec2 v;void main(){v=uv;'+NEAR+'}',fragmentShader:'varying vec2 v;uniform float on;void main(){'+fragment+'}',...o})
  m.userData.mains=false;return m
 }
 const bright=flat('gl_FragColor=vec4(vec3(9.,7.6,5.4)*on+vec3(.05,.045,.03),1.);')
 const glass=flat('float r=length(v-.5)*2.;gl_FragColor=vec4(vec3(1.,.84,.6)*on*(.5+3.*exp(-r*r*5.)),.1+.22*on);',{transparent:true,depthWrite:false})
 const materials={
  deri:m('deri',{color:0x35261a,roughness:.7}),kumas:m('kumas',{color:0x4a5046,roughness:.94,map:twill()}),
  siyah:m('siyah',{color:0x1b1d1d,roughness:.42,metalness:.55,env}),tirtik:m('tirtik',{color:0x181a1a,roughness:.5,metalness:.5,env}),
  celik:m('celik',{color:0x9a9b96,roughness:.34,metalness:.85,env}),kaucuk:m('kaucuk',{color:0x101110,roughness:.82}),
  ayna:m('ayna',{color:0xd9d7cf,roughness:.16,metalness:.95,env}),led:bright,cam:glass}
 for(const [slot,g] of Object.entries(geo)){
  const o=new T.Mesh(g,materials[slot]);o.frustumCulled=false;o.receiveShadow=true;o.name='El feneri / '+slot
  if(slot==='cam')o.renderOrder=2
  group.add(o)
 }
 group.name='El feneri'
 return {group,
  // on: ampul, room: odanın elektriği, hall: antrede mi, bounce: çarptığı yüzeyden dönen ışık, aim: hüzmenin yönü
  light({on,room,bounce,aim,hall=true}){
   power.value=on;dir.copy(aim);lit.value=room;spot.value=hall?1:.038;glow.value.set(WARM.r,WARM.g,WARM.b).multiplyScalar(bounce)
  }}
}

// Elin duruşu: bakışı geriden izler, adımla salınır, duvara yaklaşınca geri çekilir.
// raise 0 iken kol kadrajın altındadır.
export function carry(model,cam){
 const offset=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ')
 let raise=0,reach=0
 model.group.visible=false
 return {get raise(){return raise},
  update(dt,{up,yaw,pitch,phase,bob,k,t,gap}){
   raise=T.MathUtils.clamp(raise+(up?dt*2.9:-dt*3.4),0,1)
   model.group.visible=raise>0
   if(!raise)return
   const h=raise*raise*(3-2*raise),low=1-h,r=cam.rotation,step=Math.sin(phase+.43),nod=Math.cos(phase*2-.83)
   reach=T.MathUtils.damp(reach,T.MathUtils.smoothstep(.95-gap,0,.5),9,dt)
   offset.set(.158+k*bob*.0058*step+.05*low,-.178+k*bob*.0052*nod+k*.0018*Math.sin(t*1.67)-.03*reach-.27*low,-.405+.16*reach+k*bob*.004*step+.10*low)
   e.set((r.x+pitch)/2,(r.y+yaw)/2,r.z);q.setFromEuler(e)
   model.group.position.copy(offset).applyQuaternion(q).add(cam.position)
   e.set(pitch+.022+k*bob*.0085*nod+.05*reach-.75*low,yaw+.021+k*bob*.0098*step+.25*low,r.z+k*bob*.014*step,'YXZ')
   model.group.quaternion.setFromEuler(e);model.group.updateMatrixWorld(true)
  }}
}
