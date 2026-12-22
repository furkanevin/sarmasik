import * as T from 'three'

// Konsolun üstündeki kadın. Tuval, vernik ve çerçeve yerinde durur; yalnız figür kımıldar.
// portre-zemin.jpg'nin sol yarısı aynı odanın kadınsız hâli, sağ yarısı figürün maskesi.
// Figür bu zeminin üstünde ayrı bir boya katmanı: duvar, kanepe ve koltuk hiç esnemez.
// Katmanın içinde her nokta için "bu boya resmin neresinden geldi" sorusu yanıtlanır.
// Ölçüler resmin pikselinde.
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
${full?'uniform vec4 uBody;uniform sampler2D under;':''}
vec2 figure(vec2 p){
 float tilt=uTurn.z;
 ${full?`
 // Yaklaşma: yüz kendi yerinden tuvalin ortasına doğru büyür. Salınma dizlerden yukarı.
 float k=uBody.x;
 p=vec2(243.,150.)+(p-mix(vec2(243.,150.),vec2(236.,238.),k))/(1.+1.15*k);
 p.x-=uBody.y*26.*pow(clamp((474.-p.y)/320.,0.,1.),1.25);
 p.y-=uBody.w*9.*smoothstep(420.,200.,p.y);
 // Nefes: göğüs ve omuzlar yarım milim kalkar.
 p.y+=uHand.w*(1.5*bump(p,vec2(242.,262.),vec2(95.,46.)));
 // El bilekten döner, parmaklar kıvrılır, biri kalkar.
 vec2 wrist=vec2(255.,394.),h=(p-vec2(227.,434.))/vec2(56.,60.);
 float grip=smoothstep(1.,.36,length(h)),turn=uHand.x*grip,cs=cos(turn),sn=sin(turn);
 p=wrist+mat2(cs,-sn,sn,cs)*(p-wrist);
 float reach=smoothstep(428.,462.,p.y)*smoothstep(514.,466.,p.y)*smoothstep(186.,208.,p.x)*smoothstep(268.,246.,p.x);
 p.y+=uHand.y*11.*reach;p.x+=uHand.y*4.*reach*(p.x-227.)/20.;
 float one=bump(p,vec2(245.,458.),vec2(8.,17.));
 p+=uHand.z*one*vec2(-3.4,6.2);
 // Figür zeminden ayrı bir katman: ağırlık yalnız boyun boyunca söner, omuz ve duvar esnemez.
 float w=smoothstep(238.,194.,p.y)*(1.-smoothstep(20.,44.,abs(p.x-240.))*smoothstep(198.,212.,p.y));
 `:`
 // Baş boyundan eğilir; ağırlık kenarda söner, düz duvar boyası bunu göstermez.
 float w=smoothstep(2.05,.95,length((p-head.xy)/head.zw))*smoothstep(joint.y+30.,joint.y-14.,p.y);`}
 float r=-tilt*w,c=cos(r),s=sin(r);
 p=joint.xy+mat2(c,s,-s,c)*(p-joint.xy);
 p.x-=uTurn.x*${full?'6.5':'4.2'}*w;
 // Dönüş: yüz bir kubbe gibi derinlik taşır, burun ucu en çok yol alır.
 vec2 e=(p-head.xy-vec2(0.,6.))/(head.zw*vec2(.98,1.04));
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
${full?`
vec2 onCanvas(vec2 px){return vec2(px.x,size.y-px.y)/size;}
// Büyüyen boya dört köşeli piksellere değil, yumuşak fırça geçişlerine açılsın.
vec3 brushed(vec2 px){
 vec3 sharp=texture2D(map,onCanvas(px)).rgb;
 vec2 i=floor(px-.5)+.5,f=px-i,g=1.-f;
 vec2 a=g*g*g/6.,b=(4.-3.*f*f*(2.-f))/6.,c=(4.-3.*g*g*(2.-g))/6.,d=f*f*f/6.;
 vec2 lo=a+b,hi=c+d,u=i-1.+b/lo,v=i+1.+d/hi;
 vec3 soft=(texture2D(map,onCanvas(vec2(u.x,u.y))).rgb*lo.x+texture2D(map,onCanvas(vec2(v.x,u.y))).rgb*hi.x)*lo.y
          +(texture2D(map,onCanvas(vec2(u.x,v.y))).rgb*lo.x+texture2D(map,onCanvas(vec2(v.x,v.y))).rgb*hi.x)*hi.y;
 return mix(sharp,soft,.6*smoothstep(.03,.5,uBody.x));
}
vec4 portraitPaint(vec2 uv){
 vec2 at=vec2(uv.x,1.-uv.y)*size;
 vec2 px=figure(at);
 vec3 back=texture2D(under,vec2(clamp(uv.x,.002,.998)*.5,uv.y)).rgb;
 vec2 m=onCanvas(px);
 float cut=pow(texture2D(under,vec2(.5+clamp(m.x,.002,.998)*.5,m.y)).g,.4545);
 cut=smoothstep(.04,.96,cut)*step(0.,m.x)*step(m.x,1.)*step(0.,m.y)*step(m.y,1.);
 // Yerinde otururken resim dosyanın kendisidir; ince tül, figür yerinden oynayınca kalır.
 cut=mix(1.,cut,smoothstep(0.,.14,uBody.x+abs(uBody.y)+abs(uTurn.z)*2.+abs(uTurn.x)*.3+uBody.w+uBody.z));
 // Resmin kendi kenarını aşan boya olmaz.
 vec2 lim=smoothstep(vec2(10.,10.),vec2(12.,12.),at)*smoothstep(vec2(458.,612.),vec2(456.,610.),at);
 vec3 lady=brushed(px);
 lid(lady,vec2(233.1,148.),8.,3.6,3.3,0.,vec2(231.,160.),.8,uFace.z);
 lid(lady,vec2(262.6,142.4),7.,3.7,3.9,-.1,vec2(266.,156.),.66,uFace.z);
 return vec4(mix(back,lady,cut*lim.x*lim.y*(1.-uBody.z)),1.);
}`:`
vec4 portraitPaint(vec2 uv){vec2 p=figure(vec2(uv.x,1.-uv.y)*size)/size;return texture2D(map,vec2(p.x,1.-p.y));}`}
`
function animate(material,{size,head,joint},full,under){
 const uniforms={uFace:{value:new T.Vector4()},uTurn:{value:new T.Vector4()},uHand:{value:new T.Vector4()},uBody:{value:new T.Vector4()},under:{value:under},
  size:{value:new T.Vector2(...size)},head:{value:new T.Vector4(...head)},joint:{value:new T.Vector4(...joint)}}
 material.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,uniforms)
  sh.fragmentShader=sh.fragmentShader
   .replace('#include <map_pars_fragment>','#include <map_pars_fragment>\n'+warp(full))
   .replace('#include <map_fragment>','vec4 paint=portraitPaint(vMapUv);diffuseColor*=paint;')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=paint.rgb;')
 }
 material.customProgramCacheKey=()=>'portre'+full
 return uniforms
}

// ex,ey bakış · lid kapak · smile ağız · yaw,nod,tilt baş · near yaklaşma · sway gövde
// drop çökme · hand,curl,tap el · breath nefes · gone tuvalde yok
const REST={ex:0,ey:0,lid:0,smile:0,yaw:0,nod:0,tilt:0,near:0,sway:0,drop:0,hand:0,curl:0,tap:0,breath:0,gone:0}
// Yay sertliği: hareket sıfır hızla başlar, sıfır hızla biter.
const PACE={ex:3.4,ey:3.4,lid:3,smile:1.1,yaw:1.7,nod:1.7,tilt:1.5,near:1.25,sway:1.5,drop:1.5,hand:1.6,curl:1.6,tap:22,breath:1.5,gone:9}
// Merdivenin tepesindeki kapı, onun gözünden: izleyicinin solunda, arkasında, yukarıda.
const DOOR={ex:-1,ey:-.85,yaw:-1.45,nod:-.35,tilt:-.13,sway:-1.05}
// Oyuncuyu gövdesiyle izler: yürüdükçe baş ve omuz da onunla döner.
const follow=(g,k=1)=>({ex:g.ex,ey:g.ey,yaw:g.ex*1.25*k,sway:g.ex*.95*k})

// Her sahne: from bakış başlamadan önceki duruş, play(süre, oyuncunun yönü) bakarken
// yaklaşılan hedef. Oyuncu gözünü kaçırmadan yeni sahneye geçilmez.
const SCENES=[
 // Özgün resim. İlk saniyede gözleri, sonra başı ve omuzları seni bulur.
 {from:()=>({}),play:(d,g)=>d<.7?{breath:.5}:d<1.3?{breath:1,ex:g.ex,ey:g.ey}:{breath:1,...follow(g),tilt:.22,near:.32,nod:.2},sound:1.2},
 // Çoktan merdivendeki kapıya dönmüş. Ağır ağır sana döner ve gülümser.
 {from:()=>({...DOOR,hand:-.09}),
  play:(d,g)=>d<1.7?{breath:1,hand:-.09,...DOOR}:{breath:1,hand:.07,curl:.9,...follow(g),tilt:.15,near:.3,nod:.15,smile:d>4.5?1:0},sound:1.7},
 // Doruk: gözleri kapalı, resimdeki yerinden kalkmış. Açar ve tuvalin yüzüne kadar gelir.
 {from:g=>({lid:1,nod:.4,near:.16,drop:.6}),
  play:(d,g)=>d<1.4?{breath:.6,lid:1,nod:.4,near:.16,drop:.6}:{breath:1,...follow(g,.45),nod:.1,tilt:d>3?-.07:0,near:d>2.4?1:.16,smile:d>8?.6:0},sound:2.4,slow:.56,need:5},
 // Koltuk boş. Ne kadar bakılırsa bakılsın boş kalır.
 {from:()=>({gone:1}),play:()=>({gone:1}),sound:1.1},
 // Resim özgün hâlinde. Yalnız bir parmak sabırsız.
 {from:()=>({}),
  play:(d,g)=>{
   const beat=d>1.6&&d<4.6?(d-1.6)%1:1
   return {breath:.6,tap:beat<.42?1:0,...d>5&&{...follow(g,.6),tilt:-.12}}
  },taps:[2.06,3.06,4.06]}
]
const PEAK=2,EMPTY=3,BACK=4

export function portrait(princess,leblanc){
 const under=new T.TextureLoader().load(window.embedded?.['portre-zemin.jpg']||'/portre-zemin.jpg')
 under.colorSpace=T.SRGBColorSpace
 const u=animate(princess,{size:[471,624],head:[239,145,57,54],joint:[243,206,251,163]},true,under)
 const v=animate(leblanc,{size:[490,625],head:[212,157,47,50],joint:[213,229,222,189]},false)
 const now={...REST},goal={...REST},speed={...REST},gaze={ex:0,ey:0}
 const face=new T.Vector3(3.745,2.486,-1.04),middle=new T.Vector3(3.745,2.12,-1.05)
 const p=new T.Vector3(),frame=new T.Sphere(middle,.93),frame2=new T.Sphere(new T.Vector3(-3.745,1.9,2.46),.63)
 const vp=new T.Matrix4(),view=new T.Frustum()
 let step=0,scene=SCENES[0],dwell=0,away=0,clock=0,last=-1
 // İlk beş bakış sırayla tırmanır. Sonra karışır; yine de doruğun ardından hep boş
 // koltuk, boş koltuğun ardından hep özgün resim gelir.
 const pick=()=>{
  if(step<5)return step
  if(last===PEAK)return EMPTY
  if(last===EMPTY)return BACK
  let n;do n=[0,1,PEAK,BACK][Math.floor(Math.random()*4)];while(n===last)
  return n
 }
 function write(comfort){
  // Konfor modunda duruşlar küçülür; sıra ve anlam aynı kalır.
  const k=comfort?.6:1
  u.uFace.value.set(now.ex,now.ey,now.lid,now.smile*k)
  u.uTurn.value.set(now.yaw*k,now.nod*k,now.tilt*k,0)
  u.uHand.value.set(now.hand*k,now.curl*k,now.tap*k,now.breath*Math.sin(clock*1.35)*k)
  u.uBody.value.set(now.near*k,now.sway*k,now.gone,now.drop*k)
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
    if(dwell>(scene.need??2.2)&&away>1.1){
     step++;last=pick();scene=SCENES[last];dwell=0
     Object.assign(now,REST,scene.from(gaze));Object.assign(speed,REST);write(comfort)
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
   for(const key in now){
    const w=PACE[key]*(key==='near'?scene.slow??1:1)*(comfort&&key!=='tap'?.75:1)
    speed[key]+=((goal[key]-now[key])*w*w-2*w*speed[key])*dt
    now[key]+=speed[key]*dt
   }
   write(comfort)
  }
 }
}
