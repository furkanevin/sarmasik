import * as T from 'three'

// Konsolun üstündeki kadın. Tuval, vernik ve çerçeve yerinde durur; yalnız boyanın
// içindeki figür kayar. Bütün hareketler tek bir geri eşlemeyle hesaplanıyor: ekrandaki
// her nokta için "bu boya resmin neresinden geldi" sorusu yanıtlanır. Eşleme katlanmadığı
// sürece figürün altından delik ya da yırtık kenar çıkamaz. Ölçüler resmin pikselinde.
const warp=full=>`
uniform vec4 uFace,uTurn,uHand;uniform vec4 head;uniform vec4 joint;uniform vec2 size;
float bump(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return exp(-dot(d,d));}
${full?`
vec2 facePx;
vec2 eye(vec2 p,vec2 c,float w,float up,float lean,vec2 look){
 vec2 d=(p-c-vec2(0.,lean*(p.x-c.x)))/vec2(w*.93,up*1.2);
 return p-look*smoothstep(1.,.3,length(d));
}
// Kapak esnetilmiş piksel değil, yanağın kendi boyasıyla atılmış yeni bir katman:
// kıvrımda koyu, küre üstünde açık, altında tek bir kirpik çizgisi.
void lid(inout vec3 paint,vec2 c,float w,float up,float low,float lean,vec2 cheek,float tone,float shut){
 vec2 p=facePx;float s=(p.x-c.x)/w,arch=max(0.,1.-s*s),mid=c.y+lean*(p.x-c.x);
 if(shut<.01||abs(s)>1.15||abs(p.y-c.y)>9.)return;
 float a=mid-up*arch-1.3*sqrt(arch),edge=mix(a+.8,mid+low*arch,shut);
 float on=smoothstep(0.,.12,shut),f=clamp((p.y-a)/max(.5,edge-a),0.,1.);
 vec2 q=cheek+(p-c)*vec2(.55,.4);
 vec3 skin=texture2D(map,vec2(q.x,size.y-q.y)/size).rgb;
 skin*=tone*mix(.5,1.,smoothstep(0.,.62,f))*(1.-.42*smoothstep(.62,1.,f))*(1.-.4*s*s);
 float body=smoothstep(-.8,1.3,p.y-a)*smoothstep(.45,-.35,p.y-edge)*smoothstep(1.,.9,abs(s));
 paint=mix(paint,skin,body*on);
 float lash=smoothstep(1.7,.2,abs(p.y-edge+.25))*smoothstep(1.12,.72,abs(s));
 paint=mix(paint,vec3(.022,.013,.009),.82*lash*on);
}
`:''}
vec2 figure(vec2 p){
 float tilt=uTurn.z,lean=uTurn.w;
 ${full?`
 // Nefes: göğüs ve omuzlar yarım milim kalkar.
 p.y+=uHand.w*(1.5*bump(p,vec2(242.,262.),vec2(95.,46.)));
 // El bilekten döner, parmaklar kıvrılır, biri kalkar.
 vec2 wrist=vec2(255.,394.),h=(p-vec2(227.,434.))/vec2(56.,60.);
 float grip=smoothstep(1.,.36,length(h)),turn=uHand.x*grip,cs=cos(turn),sn=sin(turn);
 p=wrist+mat2(cs,-sn,sn,cs)*(p-wrist);
 float reach=smoothstep(428.,462.,p.y)*smoothstep(514.,466.,p.y)*smoothstep(186.,208.,p.x)*smoothstep(268.,246.,p.x);
 p.y+=uHand.y*11.*reach;p.x+=uHand.y*4.*reach*(p.x-227.)/20.;
 float one=bump(p,vec2(245.,458.),vec2(8.,17.));
 p+=uHand.z*one*vec2(-3.4,6.2);`:''}
 // Baş boyundan eğilir; ağırlık kenarda söner, düz duvar boyası bunu göstermez.
 vec2 e=(p-head.xy)/head.zw;
 float w=smoothstep(2.05,.95,length(e))*smoothstep(joint.y+30.,joint.y-14.,p.y);
 float near=smoothstep(2.5,.7,length(e))*smoothstep(joint.y+52.,joint.y-6.,p.y);
 p=head.xy+(p-head.xy-vec2(0.,lean*6.)*near)/(1.+.115*lean*near);
 float r=-tilt*w,c=cos(r),s=sin(r);
 p=joint.xy+mat2(c,s,-s,c)*(p-joint.xy);
 p.x-=uTurn.x*4.2*w;
 // Dönüş: yüz bir kubbe gibi derinlik taşır, burun ucu en çok yol alır.
 e=(p-head.xy-vec2(0.,6.))/(head.zw*vec2(.98,1.04));
 float dome=max(0.,1.-dot(e,e));dome*=dome;
 float nose=bump(p,joint.zw,vec2(8.5,13.));
 p-=vec2(uTurn.x*9.5,uTurn.y*6.)*(dome+.26*nose);
 ${full?`
 // Dudak uçları
 p-=uFace.w*vec2(-1.3,-1.9)*bump(p,vec2(241.8,177.3),vec2(5.5,4.4));
 p-=uFace.w*vec2(1.1,-1.9)*bump(p,vec2(262.,173.8),vec2(5.,4.4));
 vec2 look=uFace.xy*vec2(2.8,uFace.y<0.?.7:1.1);
 facePx=p;
 p=eye(p,vec2(233.1,148.),7.9,3.6,0.,look);
 p=eye(p,vec2(262.6,142.4),6.8,3.7,-.1,look);`:''}
 return p;
}
vec2 painted(vec2 uv){
 vec2 p=figure(vec2(uv.x,1.-uv.y)*size)/size;
 return vec2(p.x,1.-p.y);
}
`
function animate(material,{size,head,joint},full){
 const uniforms={uFace:{value:new T.Vector4()},uTurn:{value:new T.Vector4()},uHand:{value:new T.Vector4()},
  size:{value:new T.Vector2(...size)},head:{value:new T.Vector4(...head)},joint:{value:new T.Vector4(...joint)}}
 material.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,uniforms)
  sh.fragmentShader=sh.fragmentShader
   .replace('#include <map_pars_fragment>','#include <map_pars_fragment>\n'+warp(full))
   .replace('#include <map_fragment>','vec2 paintUv=painted(vMapUv);vec4 paint=texture2D(map,paintUv);'+(full?'lid(paint.rgb,vec2(233.1,148.),8.,3.6,3.3,0.,vec2(231.,160.),.8,uFace.z);lid(paint.rgb,vec2(262.6,142.4),7.,3.7,3.9,-.1,vec2(266.,156.),.66,uFace.z);':'')+'diffuseColor*=paint;')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=paint.rgb;')
 }
 material.customProgramCacheKey=()=>'portre'+full
 return uniforms
}

// ex,ey bakış · lid kapak · smile ağız · yaw,nod,tilt,lean baş · hand,curl,tap el · breath nefes
const REST={ex:0,ey:0,lid:0,smile:0,yaw:0,nod:0,tilt:0,lean:0,hand:0,curl:0,tap:0,breath:0}
const RATE={ex:1.5,ey:1.5,lid:1.5,smile:.35,yaw:.5,nod:.5,tilt:.4,lean:.28,hand:.5,curl:.6,tap:9,breath:.5}
// Merdivenin tepesindeki kapı, onun gözünden: izleyicinin solunda, arkasında, yukarıda.
const DOOR={ex:-1,ey:-.85}

// Her sahne: from bakış başlamadan önceki duruş, play(süre, oyuncunun yönü) bakarken
// yaklaşılan hedef. Oyuncu gözünü kaçırmadan yeni sahneye geçilmez.
const SCENES=[
 // Özgün resim. Sonra gözler seni bulur.
 {from:()=>({}),play:(d,g)=>({breath:d>1.6?1:0,...d>2.6&&{ex:g.ex,ey:g.ey},...d>8&&{yaw:g.ex*.4,nod:.15}}),sound:2.6},
 // Baş hafif yatık, parmaklar toplanmış. Bakmaya devam edince gözü arkana kayar.
 {from:g=>({ex:g.ex,ey:g.ey,tilt:.135,curl:.9,hand:.07}),
  play:(d,g)=>({breath:1,tilt:.135,curl:.9,hand:.07,...d<2.4?{ex:g.ex,ey:g.ey}:DOOR,yaw:d>4.2?-1.1:0,nod:d>4.2?-.35:0}),sound:2.4},
 // Gözler kapalı. Seni gördüğü an eğilir.
 {from:()=>({lid:1,nod:.35}),
  play:(d,g)=>({breath:1,lid:d>2.3?0:1,nod:d>2.3?0:.35,ex:g.ex,ey:g.ey,lean:d>4.4?1.9:0,tilt:d>4.4?-.06:0}),sound:4.4},
 // Neredeyse özgün duruş; yalnız bir parmak sabırsız.
 {from:()=>({tilt:-.02}),
  play:(d,g)=>{
   const beat=d>1.9&&d<4.9?(d-1.9)%1:1
   return {breath:1,tilt:-.02,tap:beat<.42?1:0,...d>5.4&&{ex:g.ex,ey:g.ey,yaw:g.ex*.5}}
  },taps:[2.36,3.36,4.36]},
 // Çoktan kapıya dönmüş. Ağır ağır sana döner.
 {from:()=>({...DOOR,yaw:-1.35,nod:-.35,tilt:-.08,hand:-.09}),
  play:(d,g)=>({breath:1,hand:-.09,...d<2.6?{...DOOR,yaw:-1.35,nod:-.35,tilt:-.08}:{ex:g.ex,ey:g.ey,yaw:.25+g.ex*.5,nod:.1,tilt:.13},smile:d>7?1:0}),sound:2.6},
 // Hiçbir şey olmaz. Beklemek de bir şey.
 {from:()=>({}),play:()=>({breath:.4})}
]

export function portrait(princess,leblanc){
 const u=animate(princess,{size:[471,624],head:[239,145,57,54],joint:[243,206,251,163]},true)
 const v=animate(leblanc,{size:[490,625],head:[212,157,47,50],joint:[213,229,222,189]},false)
 const now={...REST},goal={...REST},gaze={ex:0,ey:0}
 const face=new T.Vector3(3.745,2.486,-1.04),middle=new T.Vector3(3.745,2.12,-1.05)
 const p=new T.Vector3(),frame=new T.Sphere(middle,.93),frame2=new T.Sphere(new T.Vector3(-3.745,1.9,2.46),.63)
 const vp=new T.Matrix4(),view=new T.Frustum()
 let step=0,scene=SCENES[0],dwell=0,away=0,clock=0,last=-1
 const pick=()=>{
  if(step<5)return step
  let n;do n=1+Math.floor(Math.random()*5);while(n===last)
  return n
 }
 function write(comfort){
  // Konfor modunda duruşlar küçülür; sıra ve anlam aynı kalır.
  const k=comfort?.6:1
  u.uFace.value.set(now.ex,now.ey,now.lid,now.smile*k)
  u.uTurn.value.set(now.yaw*k,now.nod*k,now.tilt*k,now.lean*k)
  u.uHand.value.set(now.hand*k,now.curl*k,now.tap*k,now.breath*Math.sin(clock*1.35)*k)
 }
 return {
  now,
  get state(){return {step,scene:SCENES.indexOf(scene),dwell,away}},
  update(dt,cam,{seen,comfort,sfx}){
   if(!dt)return
   dt=Math.min(dt,.05);clock+=dt
   vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse.copy(cam.matrixWorld).invert());view.setFromProjectionMatrix(vp)
   const dist=cam.position.distanceTo(face),visible=seen&&view.intersectsSphere(frame)
   // Bakmak: yüz kadrajın ortasına yakın, oyuncu resmin önünde ve seçebilecek kadar yakın.
   p.copy(face).project(cam)
   const looking=visible&&dist<5.4&&cam.position.x<3.35&&p.z<1&&Math.abs(p.x)<.5&&Math.abs(p.y)<.72
   const depth=Math.max(.3,face.x-cam.position.x)
   gaze.ex=T.MathUtils.clamp(Math.atan2(cam.position.z-face.z,depth)/.85,-1,1)
   gaze.ey=T.MathUtils.clamp((face.y-cam.position.y)/depth*.9,-1,1)
   if(!visible){
    away+=dt
    // Yeterince bakıldıysa ve göz gerçekten kaçırıldıysa sıradaki duruş görülmeden kurulur.
    if(dwell>1.8&&away>1.1){
     step++;last=pick();scene=SCENES[last];dwell=0
     Object.assign(now,REST,scene.from(gaze));write(comfort)
     if(!view.intersectsSphere(frame2)){
      const k=step<2?0:step%3-1
      v.uTurn.value.set(k*.7,0,k*.045,0)
     }
    }
    return
   }
   away=0
   if(!looking)return
   const before=dwell;dwell+=dt
   if(scene.sound&&before<scene.sound&&dwell>=scene.sound)sfx('portre')
   if(scene.taps)for(const t of scene.taps)if(before<t&&dwell>=t)sfx('tirnak')
   Object.assign(goal,REST,scene.play(dwell,gaze))
   for(const key in now)now[key]=T.MathUtils.damp(now[key],goal[key],RATE[key]*(comfort&&key!=='tap'?.7:1),dt)
   write(comfort)
  }
 }
}
