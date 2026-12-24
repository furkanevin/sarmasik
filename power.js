import * as T from 'three'

// Evin elektriği. Her odanın 0 ile 1 arasında bir gücü var: ışık kaynakları, lamba camları,
// ekranlar, metaldeki lamba yansımaları ve dolgu ışığı aynı sayıdan beslenir. Karanlıkta
// yalnız fener, pencerelerdeki ay ışığı ve telefon hattı kalır.
export const ZONES=['A','B1','B2','B3','B4','B5','B6','C','D','E','F']
const GRID=[['B2','B3','B4'],['B1','E','B5'],['C','F','B6']]
const cell=(v,n)=>Math.min(2,Math.max(0,Math.floor(v/7.4)))
export const zoneAt=(x,z)=>z>-5.13?x<3.93?'A':'D':GRID[cell(x+11.1)][cell(-5.16-z)]
const index=Object.fromEntries(ZONES.map((z,i)=>[z,i]))
// Elektriksiz odada kalan solgunluk. Penceresi olan odalarda ay ışığı, ötekilerde neredeyse hiç.
const FAINT={A:.055,D:.085,E:.15,B4:.1}
export const watt={value:ZONES.map(()=>1)}
const faint={value:ZONES.map(z=>FAINT[z]??.012)}
const glsl=`
uniform float watt[11],faint[11];
int zoneAt(vec3 p){
 if(p.z>-5.13)return p.x<3.93?0:8;
 int i=int(clamp(floor((p.x+11.1)/7.4),0.,2.)),j=int(clamp(floor((-5.16-p.z)/7.4),0.,2.));
 return i==0?(j==0?2:j==1?3:4):i==1?(j==0?1:j==1?9:5):(j==0?7:j==1?10:6);
}
`
// Pencereden gelen ışıklar elektrikle sönmez.
const MOON=new Map([[0x98d7ff,1],[0xa1cedd,.9],[0x86c4d9,.3],
 // Dış kapının üstünden antreye düşen soluk mavi
 [0x87b7ed,.045]])

// Boyanmış yüzey: doğrudan ışıklar zaten kaynağında kısılır; geriye kalan (dolgu, ışıma,
// yansıma) burada odanın gücüyle çarpılır.
function wire(m){
 const base=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.onBeforeCompile=function(sh,r){
  base.call(m,sh,r)
  sh.uniforms.watt=watt;sh.uniforms.faint=faint
  sh.fragmentShader=glsl+sh.fragmentShader
   // Dönem odaları antre spotunu kısıyor; fener o kısıntıya girmez.
   .replaceAll('directLight.color*=.038;','if(abs(spotLight.decay-1.91)>.01)directLight.color*=.038;')
   .replace('smoothstep(-1.1,-1.75,wellAt.x);','smoothstep(-1.1,-1.75,wellAt.x)*watt[0];')
   .replace('#include <opaque_fragment>',`
    int zone=zoneAt(cameraPosition-vViewPosition*mat3(viewMatrix));
    float on=watt[zone];
    if(on<.999){
     vec3 direct=min(outgoingLight,reflectedLight.directDiffuse+reflectedLight.directSpecular);
     outgoingLight=direct+(outgoingLight-direct)*mix(vec3(.5,.82,1.15)*faint[zone],vec3(1.),on);
    }
    #include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=>key+'|elektrik'
}
// Kendi ışığını kendi hesaplayan camlar
function wireShader(m,level){
 m.fragmentShader='uniform float mains;\n'+m.fragmentShader.replace(/void\s+main\s*\(\s*\)/,'void lit()')+
  '\nvoid main(){lit();gl_FragColor.rgb*=mains;}'
 m.uniforms.mains=level;m.needsUpdate=true
}

export function mains(scene,{night,keep=[],beam=[],screens=[],skip=()=>false}={}){
 const sinks=[],seen=new Map(),box=new T.Box3(),mid=new T.Vector3()
 scene.updateMatrixWorld()
 function zonesOf(o){
  if(o.geometry&&!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);box.getCenter(mid)
  const set=new Set([zoneAt(mid.x,mid.z)])
  for(const x of [box.min.x+.2,box.max.x-.2])for(const z of [box.min.z+.2,box.max.z-.2])set.add(zoneAt(x,z))
  return set
 }
 const outside=()=>mid.x>10.15&&mid.z>-5.2||mid.y>4.9&&mid.z<-5.2
 scene.traverse(o=>{
  if(o.isLight){
   if(o.isHemisphereLight||o.userData.mains===false||keep.includes(o))return
   o.getWorldPosition(mid)
   const floor=MOON.get(o.color.getHex())??0
   if(floor===1)return
   const zones=[beam.includes(o)?'B1':zoneAt(mid.x,mid.z)]
   sinks.push({zones,floor,base:o.intensity,last:o.intensity,get:()=>o.intensity,set:v=>{o.intensity=v}})
   return
  }
  if(o.isPoints){
   // Toz taneleri karanlıkta kendiliğinden parlamaz.
   const m=o.material;sinks.push({zones:[zoneAt(o.position.x,o.position.z)],floor:.12,base:m.opacity,last:m.opacity,get:()=>m.opacity,set:v=>{m.opacity=v}});return
  }
  if(!o.material||o.isSkinnedMesh||skip(o))return
  const own=o.isMesh?zonesOf(o):null
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(keep.includes(m)||m.userData.mains===false)continue
   const known=seen.get(m)
   if(known){if(own)for(const z of own)known.add(z);continue}
   const zones=own??new Set(['A']);seen.set(m,zones)
   if(m.isMeshStandardMaterial){
    wire(m)
    // Kapalı ekran, fener vurunca basılı resim gibi görünmez: cam kararır.
    const power=m.emissiveIntensity,panel=zones.has('B1')&&power>.5&&power<.7
    if(m.emissiveMap&&(screens.includes(m)||panel))sinks.push({zones,floor:.05,last:m.color.r,color:m.color,rgb:m.color.clone()})
    continue
   }
   // Sahte salon ve su kendi gücünü ve feneri kendi okur.
   if(m.uniforms?.torchOn)continue
   if(m.isShaderMaterial){
    const level={value:1};wireShader(m,level)
    const floor=m.uniforms.dirt?.35:0
    sinks.push({zones,floor,base:1,last:1,get:()=>level.value,set:v=>{level.value=v}});continue
   }
   if(!m.isMeshBasicMaterial||!m.color||m.colorWrite===false||m.map&&m.map===night||outside())continue
   const c=m.color,rgb=c.clone()
   sinks.push({zones,floor:.02,base:1,last:c.r,color:c,rgb})
  }
 })
 // Oyundaki değeri başkası değiştirdiyse (titreyen ampul, ekran) yeni taban odur.
 function apply(){
  for(const s of sinks){
   let w=0;for(const z of s.zones)w=Math.max(w,watt.value[index[z]])
   const k=s.floor+(1-s.floor)*w
   if(s.color){
    if(s.color.r!==s.last)s.rgb.copy(s.color)
    if(k===1&&s.color.r===s.rgb.r)continue
    s.color.copy(s.rgb).multiplyScalar(k);s.last=s.color.r
   }else{
    const now=s.get();if(now!==s.last)s.base=now
    s.set(s.last=s.base*k)
   }
  }
 }

 // Her odanın düzeyi: anahtar durumu, açılış eğrisi ve üstüne binen kısa çökmeler.
 const state=Object.fromEntries(ZONES.map(z=>[z,{level:1,from:1,to:1,t:1,len:1,start:false}]))
 const dips=[],queue=[]
 let clock=0,on=true,calm=false
 const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
 // Eski balastlar önce sönük yanar, bir kez çöker, sonra tutar.
 const kick=t=>t<.18?.42*ease(t/.18):t<.46?.42-.3*ease((t-.18)/.28):.12+.88*ease((t-.46)/.54)
 function fade(zone,to,len=.6,start=false){const s=state[zone];s.from=s.level;s.to=to;s.t=0;s.len=len;s.start=start&&!calm}
 return {
  get on(){return on},
  at:zone=>watt.value[index[zone]],
  cut(){on=false;queue.length=0;dips.length=0;for(const z of ZONES){state[z].level=state[z].to=0;state[z].t=1}},
  full(){on=true;queue.length=0;dips.length=0;for(const z of ZONES){state[z].level=state[z].to=1;state[z].t=1}},
  fade,
  // order: [oda, saniye]; done her oda yanınca çağrılır.
  restore(order,done){on=true;for(const [zone,at] of order)queue.push({zone,at:clock+at,done})},
  // Işığın çekilip geri gelmesi. Saniyede üçten sık olmaz, konforda sığ kalır. deep: konforda da tam kararır, yalnız ağır tek geçişler için.
  dip(zones,{low=.06,down=.35,hold=.4,up=.7,deep=false}={}){dips.push({zones:new Set(zones),low,down,hold,up,deep,t:0});return down},
  get busy(){return !!dips.length},
  update(dt,comfort){
   clock+=dt;calm=comfort
   while(queue.length&&queue[0].at<=clock){const q=queue.shift();fade(q.zone,1,1.05,true);q.done?.(q.zone)}
   for(const z of ZONES){
    const s=state[z]
    if(s.t<1){s.t=Math.min(1,s.t+dt/s.len);s.level=s.start?kick(s.t):s.from+(s.to-s.from)*ease(s.t)}
    let k=s.level
    for(const d of dips)if(d.zones.has(z)){
     const low=comfort&&!d.deep?Math.max(d.low,.45):d.low
     k*=d.t<d.down?1-(1-low)*ease(d.t/d.down):d.t<d.down+d.hold?low:low+(1-low)*ease((d.t-d.down-d.hold)/d.up)
    }
    watt.value[index[z]]=k
   }
   for(let i=dips.length-1;i>=0;i--){const d=dips[i];d.t+=dt;if(d.t>d.down+d.hold+d.up)dips.splice(i,1)}
  },
  apply}
}
