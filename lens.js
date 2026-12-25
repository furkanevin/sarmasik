import * as T from 'three'

// Optics → sensor → in-camera processing → encoder. The scene is rendered into an HDR
// target, the lens/sensor pass writes an 8-bit "camera output" with the burnt-in stamp,
// and the encoder pass sharpens, subsamples chroma and quantises 8×8 blocks like a cheap
// body-worn camera. A small metering target drives auto exposure and white balance.
const KEY=.054 // log-average scene luminance that maps to the opening exposure
// Grey-world white balance, applied partially as consumer cameras do: tungsten stays
// warm and the window stays cold, but neither is as saturated as the light itself.
const WB_STRENGTH=.5
const EV_MIN=Math.log2(.5),EV_MAX=Math.log2(2.4) // the camera gives up before the dark turns grey

const quad=`
 varying vec2 v;
 void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`

// Kameranın görüntüye yaktığı yazı: 5×7 noktalı ekran harfleri. Her satır bir base32 basamağıdır.
const GLYPHS=Object.fromEntries(('0ehjlphe 14c4444e 2eh1248v 3v2421he 426aiv22 5vgu11he 668guhhe 7v124888 8ehhehhe 9ehhf12c Aehhvhhh Buhhuhhu Cehggghe Dsihhhis Evgguggv Fvgguggg Gehgnhhf '+
 'Hhhhvhhh Ie44444e Lggggggv Mhrllhhh Nhhpljhh Oehhhhhe Puhhuggg Ruhhukih Sfgge11u Tv444444 Uhhhhhhe Vhhhhha4 Xhha4ahh Yhhha444 Zv1248gv -000v000 :0cc0cc0 %op248j3 .00000cc').split(' ').map(g=>[g[0],[...g.slice(1)].map(r=>parseInt(r,32))]))
// Pil oyunun saatiyle boşalır: yarım saatte 45, bir saatte 28, iki saatte 11. Dolmaz, bitmez; LOW'dan sonra yanıp söner.
const LOW=20
export const battery=seconds=>Math.max(1,Math.ceil(74*Math.exp(-seconds/3600)))

export function lens(renderer,cam){
const target=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(8,8),generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
const stage=new T.WebGLRenderTarget(8,8,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false})
const meter=new T.WebGLRenderTarget(16,16,{depthBuffer:false})
const hudCanvas=document.createElement('canvas'),hudCtx=hudCanvas.getContext('2d')
const hudTex=new T.CanvasTexture(hudCanvas);hudTex.minFilter=hudTex.magFilter=T.NearestFilter;hudTex.generateMipmaps=false
const screen=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
const u={frame:{value:target.texture},depthTex:{value:target.depthTexture},inv:{value:cam.projectionMatrixInverse},world:{value:cam.matrixWorld},motion:{value:new T.Vector2()},clock:{value:0},strength:{value:1},expScale:{value:1},wb:{value:new T.Vector3(1,1,1)},hud:{value:hudTex},hudOn:{value:0},aspect:{value:1.6},door:{value:0}}
u.bay={value:new T.Vector2()}
u.bulb={value:new T.Vector3()}
// Elektrikle sönenler: cam kapıdan gelen huzme ve B4'teki ampulün halesi. Fenerin tozdaki izi.
u.mains={value:new T.Vector3(1,1,0)}
u.tracking={value:0}
// Yakın plan (tambur.js): x gücü, y net düzlemin uzaklığı (m). Arkası bulanır ve kararır.
u.focus={value:new T.Vector2()}
// Ayılan göz (uyanis.js): x bulanıklık, y çift görmenin yana kayması.
u.dream={value:new T.Vector2()}
// Mercekteki kan (wound.js): x miktar, y kuruma, z kalbin vuruşu, w yaralı olmanın kenar karartısı.
u.kan={value:new T.Vector4(0,0,0,0)};u.kanMap={value:null}
u.hudFit={value:new T.Vector2(1,1)};u.fog={value:null};u.fogOn={value:0}
const optics=`
varying vec2 v;
uniform sampler2D frame,depthTex,hud,fog,kanMap;
uniform vec4 kan;
uniform float fogOn;
uniform mat4 inv,world;
uniform float door;
uniform vec2 motion,bay,focus,dream;
uniform vec3 wb,bulb,mains;
uniform vec2 hudFit;
uniform float clock,strength,expScale,hudOn,aspect,tracking;
float depth(vec2 p){return 1.2/(30.-texture2D(depthTex,p).r*29.96);}
// Eldekiler kamerayla birlikte döner. Derinlikleri .42 ile sıkışıktır (hand-torch.js, NEAR):
// dünya oyuncuya pratikte bu kadar yaklaşmaz, yaklaşırsa da yalnız izi azalır.
float held(vec2 p){return 1.-smoothstep(.26,.31,depth(p));}
float noise(vec2 p){
 vec3 seed=fract(p.xyx*.1031);seed+=dot(seed,seed.yzx+33.33);return fract((seed.x+seed.y)*seed.z);
}
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// Yarı çözünürlükteki dumanı derinliği tutan komşularından topla, kenarlarda taşmasın.
vec4 haze(vec2 p,float z){
 vec2 size=vec2(textureSize(fog,0)),g=p*size-.5,b=floor(g),f=g-b;
 vec4 sum=vec4(0.);float all=0.;
 for(int j=-1;j<3;j++)for(int i=-1;i<3;i++){
  vec2 o=vec2(float(i),float(j)),at=clamp((b+o+.5)/size,vec2(0.),vec2(1.)),d=abs(o-f);
  float w=max(0.,2.-d.x)*max(0.,2.-d.y)/(.02+abs(depth(at)-z)/z);
  sum+=w*textureLod(fog,at,0.);all+=w;
 }
 return sum/all;
}
void main(){
 vec2 q=v*2.-1.;
 // Full-frame barrel projection of a wide body-camera lens. The centre is magnified and
 // the frame corners land exactly on the rendered corners, so the picture has no black
 // image circle; r2 is the aspect-corrected radius, 1 at the corners.
 vec2 qa=q*vec2(aspect,1.);
 float r2=dot(qa,qa)/(aspect*aspect+1.);
 float falloff=r2*sqrt(r2);
 vec2 p=.5+.5*q*mix(1.,.77+.23*(.62*r2+.38*r2*r2),strength);
 vec2 delta=motion*strength,rest=p;
 p+=delta*q.y*.32;
 float hand=held(rest);
 // Perde kayması dünyayı eğer, eldekini eğmez.
 if(max(hand,held(p))>.01)p=rest;
 if(tracking>0.){
  float row=floor(v.y*180.);
  p.x+=tracking*((noise(vec2(row,floor(clock*24.)))-.5)*.047+.11*step(.91,fract(v.y+clock*1.7)));
 }
 // Kan merceğin önündedir: damla ışığı kırar, kalın yeri koyudur. Kurudukça ortadakiler dökülür, kenardakiler matlaşır.
 vec3 leke=vec3(0.);
 if(kan.x>.001){
  leke=texture2D(kanMap,vec2(v.x,v.y-.018*kan.y*(1.-kan.y))).rgb;leke.gb-=.5;
  // Göz odaklanamıyorken mercekteki damla da seçilmez.
  leke.r*=1.-.85*smoothstep(.05,.7,dream.x);
  leke.r*=smoothstep(0.,.30,kan.x*1.3-(1.-leke.r)*.30)*mix(1.,smoothstep(.16,.62,r2+.30*leke.r),kan.y);
  p+=vec2(leke.g,-leke.b)*min(1.,leke.r*5.)*mix(.30,.05,kan.y);
 }
 vec2 fringe=q*strength*(.0003+.0024*r2*r2);
 float lod=r2*r2*1.3*strength;
 vec3 color=vec3(textureLod(frame,p+fringe,lod).r,textureLod(frame,p,lod).g,textureLod(frame,p-fringe,lod).b);
 // Hareket izi: el kendi izini bırakmaz, arkasındaki duvar da elin rengini almaz.
 delta*=1.-.9*hand;
 float blur=min(.67,length(delta)*125.);
 if(blur>.004){
  vec4 smear=vec4(0.);
  for(int i=0;i<4;i++){
   vec2 s=p+delta*(i<2?.38:1.)*(i%2==0?1.:-1.);
   smear+=vec4(textureLod(frame,s,lod).rgb,1.)*(1.-abs(held(s)-hand));
  }
  color=mix(color,smear.rgb/max(smear.a,.001),blur*min(1.,smear.a));
 }
 float z=depth(p);
 vec3 ray=mat3(world)*(inv*vec4(p*2.-1.,1.,1.)).xyz;
 float ao=0.;
 float n=noise(gl_FragCoord.xy);
 vec2 dir=vec2(cos(n*6.283),sin(n*6.283));
 for(int i=0;i<14;i++){
  dir=mat2(-.737,.676,-.676,-.737)*dir;
  float a=(float(i)+.6)/14.;
  float d=z-depth(p+dir*vec2(.56,1.)*a*.113/max(z,.5));
  ao+=smoothstep(.01,.062,d)*(1.-smoothstep(.06,.48,d));
 }
 color*=exp(-ao*.15);
#ifdef FOCUS
 {
  float back=focus.x*smoothstep(.10,.75,z-focus.y);
  if(back>.004){
   vec3 soft=vec3(0.);float all=0.,spread=(.006+.020*back);
   for(int i=0;i<12;i++){float a=float(i)*2.4+n*.9,q=sqrt((float(i)+.5)/12.);vec2 s=p+vec2(cos(a)/aspect,sin(a))*q*spread;float w=.05+smoothstep(.04,.3,depth(s)-focus.y);soft+=min(vec3(3.),textureLod(frame,s,3.).rgb)*w;all+=w;}
   color=mix(color,soft/all,min(1.,back*3.));
  }
  color*=1.-.62*back-.30*focus.x*smoothstep(.22,.95,r2);
 }
 if(dream.x>.002){
  float spread=.042*dream.x,level=log2(1.+spread*.42*float(textureSize(frame,0).y));vec3 soft=vec3(0.);
  for(int i=0;i<24;i++){float a=float(i)*2.4+n*.9,q=sqrt((float(i)+.5)/24.);soft+=min(vec3(5.),textureLod(frame,p+vec2(cos(a)/aspect,sin(a))*q*spread+vec2(i%2==0?dream.y:-dream.y,0.),level).rgb);}
  color=mix(color,soft/24.,smoothstep(.002,.05,dream.x));
 }
#endif
 if(fogOn>0.){vec4 h=haze(p,z);color=color*h.a+h.rgb;}
 // Salonda iri mip hücreleri, ampulün parlaklığını piksel ızgarasına kilitliyordu.
 // Dumanın içindeki yumuşak ışığı görüş ışını boyunca, ilk yüzeye kadar hesapla.
 vec3 toLight=bulb-world[3].xyz;
 float local=1.-smoothstep(4.9,7.4,length(toLight));
 float soft=max(local,smoothstep(5.,6.6,-world[3].z));
 if(soft>0.){
  vec3 dir3=normalize(ray);
  float along=dot(toLight,dir3);
  vec3 offset=toLight-dir3*along;
  float radius2=dot(offset,offset);
  float endZ=z*length(ray)-along;
  float veil=exp(-radius2*8.)*smoothstep(-.49,.49,endZ);
  float core=exp(-radius2*53.)*smoothstep(-.17,.17,endZ);
  color+=mains.y*local*step(0.,along)*vec3(1.,.58,.22)*(.036*veil+.084*core);
  // Küçük, simetrik optik saçılma. Parlak metalde tek bir örnek tüm kareyi yakmasın.
  vec2 scale=vec2(1./aspect,1.)*.009;
  vec3 blur=vec3(0.);
  for(int j=0;j<8;j++){
   float a=float(j)*.785398;
   blur+=min(vec3(2.),textureLod(frame,p+scale*vec2(cos(a),sin(a)),3.).rgb);
  }
  color+=soft*blur*.004;
 }
 if(soft<1.){
  vec3 bloom=textureLod(frame,p,4.).rgb*.03+textureLod(frame,p,5.8).rgb*.045+textureLod(frame,p,7.).rgb*.022;
  color+=(1.-soft)*bloom;
 }
 float mist=0.,moon=0.;
 bool nearBay=distance(world[3].xz,bay)<10.;
 // Outside the bay, every mist sample behind the glass plane has zero weight.
 if(nearBay||max(world[3].z,world[3].z+ray.z*z)>=-5.01)for(int i=0;i<16;i++){
  vec3 s=world[3].xyz+ray*z*((float(i)+n)/16.);
  if(nearBay){
   float a=s.x-bay.x;
   vec2 pane=vec2(s.z-bay.y-.15*a,s.y-1.68+.4*a);
   vec2 grid=abs(fract(pane/vec2(.475,.54)+vec2(.5,0.))-.5);
   float aperture=(1.-smoothstep(.92,1.35,abs(pane.x)))*(1.-smoothstep(.64,.82,abs(pane.y)));
   moon+=step(0.,a)*exp(-.47*max(0.,a))*aperture*(.2+.8*smoothstep(.025,.17,min(grid.x,grid.y)));
  }
  if(s.z< -5.)continue;
  vec3 l=s-vec3(-.48,2.55,-8.8);
  vec2 window=vec2(-.48,2.55)+l.xy*3.8/max(l.z,.01);
  vec2 bars=abs(fract(window/vec2(.54,.622)+vec2(.5,0.))-.5);
  // An open door lets the whole beam through: no glazing bars, no solid lower panels.
  float lit=mix(smoothstep(.025,.14,bars.x)*smoothstep(.018,.13,bars.y),1.,door);
  mist+=(1.-smoothstep(.92,1.05,abs(window.x)))*smoothstep(.9*(1.-door),1.-.98*door,window.y)*(1.-smoothstep(3.35,3.45,window.y))*exp(-.34*max(0.,s.z+5.))*(.2+.8*lit);
 }
 color+=mains.x*vec3(.008,.023,.019)*mist*z/16.+vec3(.00026,.00044,.00053)*z*(1.-fogOn);
 color+=vec3(.012,.024,.04)*moon*z/16.;
 // Fener sağ elde: huzme ekranın sağ altından ortaya doğru tozu aydınlatır.
 if(mains.z>.001){
  vec2 f=(p-vec2(.5,.47))*vec2(aspect,1.);
  float near=min(1.,z*.55);
  color+=mains.z*vec3(1.,.86,.66)*near*(.0075*exp(-dot(f,f)*9.)+.003*exp(-dot(f,f)*2.2));
 }
 if(kan.x>.001||kan.w>.001){
  // Kenarlar kalbin vuruşuyla daralır, görüşün çevresi donuklaşır.
  float kenar=smoothstep(.26,.98,r2);color*=1.-kan.w*(.46+.30*kan.z)*kenar;color=mix(color,vec3(dot(color,vec3(.3,.55,.15))),kan.w*(.18+.42*kenar));
  float kl=leke.r*mix(1.,.80,kan.y),var=smoothstep(.015,.07,leke.r);
  if(var>0.){
   float lum=dot(color,vec3(.3,.55,.15));vec3 yas=color*exp(-kl*vec3(1.9,13.,15.))+vec3(.42,.012,.008)*(.05+lum)*(1.-exp(-kl*7.))*exp(-kl*2.6);
   vec3 kuru=vec3(.105,.030,.017)*(.10+.95*lum)*(.65+.7*leke.r)+color*exp(-kl*vec3(7.,13.,16.))*.5;
   vec3 yuz=normalize(vec3(-leke.g*3.2,leke.b*3.2,.42));float par=pow(max(0.,dot(yuz,normalize(vec3(-.42,.62,.66)))),46.)*(.10+1.5*lum);
   color=mix(color,mix(yas+par*vec3(1.,.90,.84),kuru,kan.y),var);
  }
 }
 // Wide-lens vignetting: cos⁴ fall-off plus the barrel's mechanical shading, so the
 // corners sink to roughly a quarter of the centre and the edges dim gently.
 color*=1.-.78*pow(smoothstep(.12,1.,r2),1.35);
 // Sensor: shot noise grows with the square root of the signal, read noise and the
 // column pattern are constant, and the analogue gain amplifies all of them. Demosaicing
 // spreads part of the noise over 2×2 blotches; green has two photosites per cell.
 vec3 sig=max(color,vec3(0.));
 vec2 c=gl_FragCoord.xy,seed=vec2(fract(clock*.6180339)*731.,fract(clock*.4142)*577.);
 vec3 fine=vec3(noise(c+seed),noise(c+seed+19.3),noise(c+seed+47.9))-.5;
 vec2 cell=floor(c*.5)+seed.yx;
 vec3 blot=vec3(noise(cell+3.1),noise(cell+11.7),noise(cell+29.3))-.5;
 vec2 quarter=floor(c*.25)+seed;
 vec3 chromaBlot=vec3(noise(quarter+5.3),noise(quarter+13.9),noise(quarter+31.1))-.5;
 vec3 grain=(mix(fine,blot,.62)+.3*(chromaBlot-dot(chromaBlot,vec3(.33))))*vec3(1.,.72,1.3);
 float column=noise(vec2(c.x,1.7))-.5;
 color=sig+grain*(.017*sqrt(luma(sig)+1e-5)+.0014)+column*.0004;
 color*=expScale*wb;
 // Full well: blown areas flatten to white, with violet fringing just outside them.
 float glow=luma(textureLod(frame,p,2.6).rgb)*expScale;
 color+=vec3(.42,.08,.9)*.022*smoothstep(1.3,3.6,glow)*(1.-smoothstep(.25,1.,luma(color)));
 color=min(color,vec3(3.2));
 color=max(vec3(0.),color-.002);
 color=color*(2.51*color+.03)/(color*(2.43*color+.59)+.14);
 color=pow(color,vec3(.46));
 color=mix(vec3(dot(color,vec3(.24,.65,.11))),color,.8);
 color+=.008;
 if(tracking>0.){
  float hiss=noise(floor(gl_FragCoord.xy/vec2(3.,1.))+floor(clock*26.));
  color=mix(color,vec3(.48*hiss),tracking)*(1.-smoothstep(.76,1.,tracking));
 }
 // The stamp is written by the camera, so it goes through the encoder with the image.
 vec4 stamp=texture2D(hud,vec2(v.x,v.y-1.)*hudFit+vec2(0.,1.));
 color=mix(color,stamp.rgb,stamp.a*hudOn);
 // Kodlayıcı, kareden kareye yerinde duran eli hareketli arka plan kadar ezmez.
 gl_FragColor=vec4(clamp(color,0.,1.),hand);
}`
// Yakın planın bulanıklığı ayrı derlenir: kapalıyken tek bir örnek bile okumaz.
const sensor=new T.ShaderMaterial({uniforms:u,vertexShader:quad,fragmentShader:optics}),closeUp=new T.ShaderMaterial({uniforms:u,defines:{FOCUS:1},vertexShader:quad,fragmentShader:optics})
const e={img:{value:stage.texture},texel:{value:new T.Vector2()},motionAmt:{value:0}}
const encoder=new T.ShaderMaterial({uniforms:e,vertexShader:quad,fragmentShader:`
varying vec2 v;
uniform sampler2D img;
uniform vec2 texel;
uniform float motionAmt;
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){
 vec4 px=textureLod(img,v,0.);
 vec3 c=px.rgb;
 // In-camera unsharp mask on luma, with the halo clamped as cheap firmware does.
 vec3 blur=(textureLod(img,v+vec2(texel.x,0.),0.).rgb+textureLod(img,v-vec2(texel.x,0.),0.).rgb
          +textureLod(img,v+vec2(0.,texel.y),0.).rgb+textureLod(img,v-vec2(0.,texel.y),0.).rgb)*.25;
 float y=luma(c);
 y+=clamp((y-luma(blur))*.8,-.05,.05);
 // 4:2:0 chroma: colour comes from the 2×2 average.
 vec3 avg=textureLod(img,v,1.).rgb;
 float yh=luma(avg);
 vec2 chroma=vec2(avg.b-yh,avg.r-yh);
 // 8×8 macroblocks: the block mean is kept coarsely, detail inside the block is
 // quantised harder in the dark and while the picture moves.
 vec2 block=(floor(gl_FragCoord.xy/8.)+.5)*8.*texel;
 float dc=luma(textureLod(img,block,3.).rgb);
 float qs=(.007+.04*motionAmt*(1.-.85*px.a))*mix(1.8,.8,smoothstep(.06,.45,dc));
 float ac=y-dc;
 ac=sign(ac)*max(0.,abs(ac)-qs*.5);
 ac=floor(ac/qs+.5)*qs;
 dc=floor(dc*128.+.5)/128.;
 y=mix(y,dc+ac,.7);
 float r=y+chroma.y,b=y+chroma.x,g=(y-.299*r-.114*b)/.587;
 gl_FragColor=vec4(clamp(vec3(r,g,b),0.,1.),1.);
}`})
const metering=new T.ShaderMaterial({uniforms:{frame:{value:target.texture},lod:{value:6},fog:u.fog,fogOn:u.fogOn},vertexShader:quad,fragmentShader:`
varying vec2 v;uniform sampler2D frame,fog;uniform float lod,fogOn;
void main(){
 vec3 c=max(textureLod(frame,v,lod).rgb,vec3(1e-6));
 if(fogOn>0.){
  vec4 h=vec4(0.);
  for(int j=0;j<4;j++)h+=textureLod(fog,v+(vec2(float(j&1),float(j>>1))-.5)*.03,0.)*.25;
  c=c*h.a+h.rgb;
 }
 float l=dot(c,vec3(.2126,.7152,.0722)),s=c.r+c.g+c.b;
 gl_FragColor=vec4(clamp((log2(l)+16.)/20.,0.,1.),c.r/s,c.b/s,1.);
}`})
const plane=new T.Mesh(new T.PlaneGeometry(2,2),sensor)
screen.add(plane)

// Auto exposure and white balance read the metering target a few frames late, then a
// slightly underdamped servo chases the reading, so the picture overshoots and settles.
const pixels=new Uint8Array(16*16*4),weights=[]
for(let y=0;y<16;y++)for(let x=0;x<16;x++)weights.push(.35+Math.exp(-((x-7.5)**2+(y-7.5)**2)/(2*4.2**2)))
let pending=false,lastMeter=-1,last=0,reading=null
let ev=Math.log2(1.17),evSpeed=0
const wb=new T.Vector3(1,1,1),wbGoal=new T.Vector3(1,1,1)
async function measure(){
 pending=true
 try{
  await renderer.readRenderTargetPixelsAsync(meter,0,0,16,16,pixels)
  let sum=0,lr=0,cr=0,cb=0
  for(let i=0;i<256;i++){
   const w=weights[i];sum+=w
   lr+=w*(pixels[i*4]/255*20-16);cr+=w*pixels[i*4+1]/255;cb+=w*pixels[i*4+2]/255
  }
  // Çizilmemiş ya da bozuk karenin okuması beyaz dengesini kalıcı olarak bozmasın.
  const next={lum:2**(lr/sum),r:cr/sum,b:cb/sum}
  if(next.r>.01&&next.b>.01&&next.r+next.b<.99)reading=next
 }catch(err){console.warn(err)}
 pending=false
}
function servo(dt,comfort){
 if(!reading)return
 const goal=T.MathUtils.clamp(Math.log2(KEY/reading.lum),EV_MIN,EV_MAX)
 // Cameras stop down fast when something bright appears and open up slowly.
 const w=goal<ev?3.1:1.55,zeta=comfort?1:.52
 const n=Math.max(1,Math.ceil(dt*120)),h=dt/n
 for(let i=0;i<n;i++){evSpeed+=((goal-ev)*w*w-2*zeta*w*evSpeed)*h;ev+=evSpeed*h}
 const g=1-reading.r-reading.b
 wbGoal.set((1/3/reading.r)**WB_STRENGTH,(1/3/g)**WB_STRENGTH,(1/3/reading.b)**WB_STRENGTH)
 wbGoal.divideScalar(wbGoal.x*.2126+wbGoal.y*.7152+wbGoal.z*.0722)
 wbGoal.clampScalar(.72,1.38)
 const k=1-Math.exp(-dt*.95)
 wb.lerp(wbGoal,k)
}

let stampKey=''
const start=new Date(),origin=Date.UTC(start.getFullYear(),start.getMonth(),start.getDate(),0,12,47)
const pad=n=>String(n).padStart(2,'0')
// Harfin bir noktası ekranda 2-3 pikseldir: yazı küçük bir tuvale çizilir, süzgeçsiz büyütülür.
function osd(w,h){
 const n=Math.max(1,Math.round(h/360)),W=Math.ceil(w/n),H=Math.ceil(h/n)
 hudCanvas.width=W;hudCanvas.height=H;u.hudFit.value.set(w/n/W,h/n/H);stampKey='';hudTex.dispose()
}
function drawStamp(seconds){
 const at=Math.floor(seconds),key=at+'|'+hudCanvas.width+'×'+hudCanvas.height
 if(key===stampKey)return
 stampKey=key
 const d=new Date(origin+at*1000),charge=battery(seconds),odd=at%2
 const date=`${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())} T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}Z`
 const rec=`${pad(Math.floor(at/3600))}:${pad(Math.floor(at/60)%60)}:${pad(at%60)}`
 const W=hudCanvas.width,H=hudCanvas.height,top=Math.round(H*.042),dots=[]
 const dot=(x,y,w=1,h=1)=>dots.push([x,y,w,h])
 // x: yazının sol (dir 1) ya da sağ (dir -1) kenarı.
 function print(text,x,y,dir=1){
  if(dir<0)x-=text.length*6-1
  ;[...text].forEach((c,i)=>GLYPHS[c]?.forEach((row,j)=>{for(let b=0;b<5;b++)if(row>>4-b&1)dot(x+i*6+b,y+j)}))
 }
 const L=Math.round(W*.035),R=W-L,low=top+11
 // Solda kaydın kendisi: yanıp sönen nokta, süre, pil. Sağda ne zaman ve hangi kamera.
 if(!odd)[[1,3],[0,5],[0,5],[0,5],[1,3]].forEach(([x,w],j)=>dot(L+x,top+j+1,w))
 print('REC '+rec,L+9,top)
 if(charge>LOW||!odd){
  dot(L,low,15);dot(L,low+6,15);dot(L,low,1,7);dot(L+14,low,1,7);dot(L+15,low+2,1,3)
  for(let i=0;i<4;i++)if(charge>i*25)dot(L+2+i*3,low+2,2,3)
  print(charge+'%',L+20,low)
 }
 print(date,R,top,-1);print('BC-4 X60A1127',R,low,-1)
 hudCtx.clearRect(0,0,W,H)
 // Koyu kontur tek yolda dolar: üst üste binen noktalar koyulaşmaz, aydınlık duvarda da okunur.
 hudCtx.beginPath();for(const [x,y,w,h] of dots)hudCtx.rect(x-1,y-1,w+2,h+2)
 hudCtx.fillStyle='#0009';hudCtx.fill()
 hudCtx.fillStyle='#e4e4da';for(const [x,y,w,h] of dots)hudCtx.fillRect(x,y,w,h)
 hudTex.needsUpdate=true
}
// Boy değişince dokular hemen yeni boyda ayrılır. Yoksa derinliği çerçevesinden önce okuyan bir geçiş
// (yankı salonunun dumanı, prepare) onu eski boyda ayırır, çerçeve eksik kalır, sahne hiç çizilmezdi:
// ekranda yalnız merceğin eklediği mavi pencere huzmesi görünürdü.
const gl=renderer.getContext()
let fresh=false
function allocate(){renderer.initRenderTarget(target);renderer.initRenderTarget(stage)}
// Boy değişiminden sonraki ilk karede bir kez bakılır: çerçeve yine de eksikse baştan ayır.
function whole(rt){
 renderer.setRenderTarget(rt)
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE)return
 renderer.setRenderTarget(null);rt.dispose();renderer.initRenderTarget(rt)
}

return {
async prepare(scene){
 // Kan dokusu ilk yaraya kalmaz: çözülmesi o karede takılırdı.
 if(!u.kanMap.value){const t=new T.TextureLoader().load(window.embedded?.['kan.jpg']||'/kan.jpg',()=>renderer.initTexture(t));t.generateMipmaps=false;t.minFilter=T.LinearFilter;u.kanMap.value=t}
 scene.userData.air?.before(renderer);scene.userData.air?.after(renderer,target,cam)
 // Oda değiştirirken ilk kez görünen malzemelerin derlenmesini beklemeyelim.
 renderer.setRenderTarget(target)
 const ready=renderer.compileAsync(scene,cam)
 renderer.setRenderTarget(null)
 // Kapı eşiğinde yeni bir duvar veya tablo dokusunun yüklenmesini önle.
 const maps=new Set()
 scene.traverse(o=>{
  const m=o.material
  if(!m)return
  for(const map of [m.map,m.normalMap,m.roughnessMap,m.alphaMap]){
   if(map?.image)maps.add(map)
  }
 })
 for(const map of maps)renderer.initTexture(map)
 plane.material=closeUp;renderer.setRenderTarget(stage);const near=renderer.compileAsync(screen,flat);renderer.setRenderTarget(null);await near;plane.material=sensor
 await ready
},
resize(w,h){
 target.setSize(w,h);stage.setSize(w,h);allocate();fresh=true;u.aspect.value=w/h
 e.texel.value.set(1/w,1/h)
 metering.uniforms.lod.value=Math.max(0,Math.log2(Math.max(w,h)/16))
 osd(w,h)
},
// seconds: recording time; visible: whether the camera writes its stamp
stamp(seconds,visible){u.hudOn.value=visible?Math.max(0,1-2.4*u.dream.value.x):0;if(visible)drawStamp(seconds)},
render(scene,t,comfort,exposure,shutter){
 const dt=Math.min(.1,Math.max(0,t-last));last=t
 u.motion.value.copy(shutter)
 u.clock.value=t;u.strength.value=comfort?0:1
 e.motionAmt.value=Math.min(1,shutter.length()*90)
 const manual=typeof exposure==='number'
 if(manual){u.expScale.value=exposure;u.wb.value.set(1,1,1)}
 else{servo(dt,comfort);u.expScale.value=2**ev;u.wb.value.copy(wb)}
 // Kendi dumanı olan sahne, fenerin gölgesini önce, dumanı sonra çizer.
 const air=scene.userData.air
 air?.before(renderer)
 if(fresh){fresh=false;whole(stage);whole(target)}
 renderer.setRenderTarget(target);renderer.render(scene,cam)
 air?.after(renderer,target,cam)
 u.fogOn.value=air?1:0;u.fog.value=air?.fog??null
 if(!manual&&!pending&&t-lastMeter>.09){
  lastMeter=t;plane.material=metering
  renderer.setRenderTarget(meter);renderer.render(screen,flat)
  measure()
 }
 plane.material=u.focus.value.x>0||u.dream.value.x>0?closeUp:sensor
 renderer.setRenderTarget(stage);renderer.render(screen,flat)
 plane.material=encoder
 renderer.setRenderTarget(null);renderer.render(screen,flat)
},
// Kesmeyle başka yere geçince diyafram oranın ışığına açılmış olur.
adapt(exposure){ev=Math.log2(exposure);evSpeed=0;reading=null},
tracking(value){u.tracking.value=value},
focus(k,distance){u.focus.value.set(k,distance)},
dream(k,split){u.dream.value.set(k,split)},
kan(x,y=0,z=0,w=0){u.kan.value.set(x,y,z,w)},
// Çizilen görüntüdeki nokta (ndc) → merceğin büktüğü ekrandaki yeri. HTML işaretleri buna konur.
unwarp(x,y){
 const a=u.aspect.value,s=u.strength.value;let p=x,q=y
 for(let i=0;i<9;i++){const r=(p*p*a*a+q*q)/(a*a+1),m=1+(.77+.23*(.62*r+.38*r*r)-1)*s;p=x/m;q=y/m}
 return [p,q]
},
door(open){u.door.value=open},
mains(hall,bulb,torch){u.mains.value.set(hall,bulb,torch)},
salon({window,bulb}){u.bay.value.set(...window);u.bulb.value.copy(bulb)},
// Exposed for calibration in the console.
get metering(){return {reading,exposure:2**ev,wb:wb.toArray()}}
}
}
