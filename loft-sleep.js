import * as T from 'three'
import * as sound from './sound.js'
import {FLOOR} from './loft.js'
import {X,Z,KEY} from './loft-routes.js'
const {min,max,hypot,atan2,PI}=Math
let last=0

// Yüz tek parça. Göz çukurundaki deriyi kaşın altından çekip kirpik çizgisinde birleştir.
function eyelids(face,shut){
 const asleep=face.clone()
 asleep.onBeforeCompile=(sh,r)=>{
  face.onBeforeCompile(sh,r)
  sh.uniforms.shut=shut
  sh.fragmentShader='uniform float shut;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
   vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*1254.;
   float u=(abs(p.x-627.)-168.)/79.;
   float seam=p.y-609.+u*u*24.+u*5.;
   float lid=shut*(1.-smoothstep(.72,1.1,abs(u)))*(1.-smoothstep(51.,79.,abs(seam+23.)));
   vec3 skin=texture2D(map,vec2(vMapUv.x,1.-(656.+seam*.24)/1254.)).rgb;
   float lash=1.-smoothstep(1.,5.,abs(seam));
   diffuseColor.rgb*=mix(texture2D(map,vMapUv).rgb,skin*(.62-.47*lash),lid);
  `)
 }
 asleep.customProgramCacheKey=()=>face.customProgramCacheKey()+'|uyku'
 return asleep
}

// Kalça sandıkta, dizler önde, ayak tabanları yerde. Ölçek ve eklem boyları basibos.js'ten.
function sit(b,air,lift,turn){
 b.Pelvis.position.set(0,295,0);b.Pelvis.rotation.set(0,0,0)
 b.Spine.rotation.set(.21-.09*lift-.035*air,0,0)
 b.Chest.rotation.set(.19-.11*lift-.04*air,0,.027)
 b.Neck.rotation.set(.16-.23*lift,turn*.32,0)
 b.Head.rotation.set(.38-.64*lift+.026*air,turn*.68,-.105*(1-lift))
 for(const s of [-1,1]){
  const side=s<0?'R':'L'
  b['Thigh.'+side].rotation.set(-1.597,s*.16,0,'YXZ')
  b['Shin.'+side].rotation.set(1.465,0,0)
  b['Foot.'+side].rotation.set(.132,0,0)
  b['Apron'+s].rotation.x=-1.32
  b['Hem.'+(s<0?0:1)].rotation.x=.26
  b['Arm.'+side].rotation.set(-.43+.16*lift,0,s*.23)
  b['Forearm.'+side].rotation.set(-.93,0,-s*.12)
  b['Hand.'+side].rotation.set(.52,-s*.38,0)
 }
}

export function sleeper(g,body){
 const {P}=g,rig=g.gardener.body(),mesh=rig.root.getObjectByProperty('isSkinnedMesh',true)
 const weapon=rig.root.getObjectByName('Billhook').parent,keys=rig.root.getObjectByName('Keys')
 const face=mesh.material[1],shut={value:1},lid=eyelids(face,shut),pos=[X,FLOOR+1.22,Z-.33]
 const loop=sound.loop('bahce-nefes',pos,{near:1.5})
 let fx=null,phase='',left=0,span=0,x,z,air=0,lift=0,turn=0,still=0,noise=0,travel=0
 function breathe(name,volume,rate=1){
  fx?.stop()
  fx=sound.at(name,pos,{volume,near:2.1,rate})||null
 }
 function change(to){
  phase=to;noise=travel=still=0
  if(to==='ver'){
   last=(last+Math.floor(Math.random()*3))%4+1
   const n='bahce-soluk-'+last
   span=left=Math.max(1.85,Math.min(3.8,sound.clip(n)?.duration??2.6))
   loop.volume(.18,.16);breathe(n,1.23)
  }else if(to==='al'){
   fx?.stop();fx=null;loop.volume(1,.24);span=left=1.25+Math.random()*.56
  }else{
   loop.volume(0,.045)
   if(to==='tut'){
    sound.creak([P.x,FLOOR+.02,P.z],{volume:.78,near:1})
    breathe('bahce-tut-1',1)
   }else{fx?.stop();fx=null}
  }
 }
 body.place(X,Z,PI,FLOOR);body.visible=true;body.lamp=.42
 weapon.visible=keys.visible=false;mesh.material[1]=lid
 body.seated=({bones})=>sit(bones,air,lift,turn)
 change('al')
 return {
  get phase(){return phase},
  get distance(){return hypot(P.x-KEY[0],P.z-KEY[2])},
  get reach(){return this.phase!=='tut'&&this.phase!=='bak'&&this.distance<=.39&&P.z<Z-.43},
  // Yalnız yürünmüş mesafe sayılır. Baş çevirmek, sandalyeden kalkmak, duvara yüklenmek sessizdir.
  tick(dt,free){
   const d=free&&x!=null?hypot(P.x-x,P.z-z):0
   x=free?P.x:null;z=P.z
   if(phase==='al'||phase==='ver'){
    const take=phase==='al'
    air=T.MathUtils.damp(air,take?1:0,(take?2.8:3.6)/span,dt)
    if(take&&(noise+=d)>.085)change('tut')
    else if((left-=dt)<=0)change(take?'ver':'al')
   }else if(phase==='tut'){
    still=d<dt*.16?still+dt:0
    travel+=d
    if(travel>.89)change('bak')
    else if(still>.93)change('ver')
   }
   const awake=phase==='bak',alert=phase==='tut',watch=awake||phase==='bildi'
   lift=T.MathUtils.damp(lift,awake?1:watch?.7:alert?.32:0,awake?8:alert?5:2.3,dt)
   turn=T.MathUtils.damp(turn,watch?T.MathUtils.clamp(atan2(X-P.x,Z-P.z),-1.18,1.18):0,3,dt)
   shut.value=max(0,min(1,1-(lift-.38)*4))
  },
  change,
  stop(){
   if(g.gardener.state==='tutsak')body.seated=null
   weapon.visible=keys.visible=true;mesh.material[1]=face;lid.dispose()
   loop.stop();fx?.stop()
  }
 }
}
