import * as T from 'three'
import * as audio from './sound.js'
import {SCENES,PLATES,TALL,COLS,ROWS,NEAR,FAR} from './tape-scenes.js'

// Kaseti çizen iki geçiş. İlki sahneyi kurar: derinliği bilinen oda plakası, içine yerleşen
// kişiler ve onların gölgeleri. İkincisi görüntüyü VHS bandından geçirir. İkisi de 640×480
// ve saniyede 25 kare. Yalnız televizyon ekrandayken çalışırlar.
const W=640,H=480,N=7
const vertex='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
const common=`
varying vec2 v;
float hash(vec2 p){vec3 s=fract(p.xyx*.1031);s+=dot(s,s.yzx+33.33);return fract((s.x+s.y)*s.z);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}`
const film=`${common}
uniform sampler2D atlas,portrait,archive;
uniform int kind;
uniform vec4 tiles;
uniform vec3 mixA,mixT,mixC;
uniform mat4 plate;
uniform float plateTan,viewTan,zoom,clock,moved;
uniform vec3 eye;
uniform mat3 view;
uniform vec4 who[${N}],how[${N}];
uniform float torchOn[${N}];
uniform vec4 torch;
const vec3 LAMP=vec3(1.973,1.46,2.7),TUBE=vec3(-2.62,1.07,.24);
vec3 tile(float i,vec2 p){
 p=clamp(p,.003,.997);
 vec2 c=vec2(mod(i,${COLS}.),floor(i/${COLS}.));
 return textureLod(atlas,vec2((c.x+p.x)/${COLS}.,1.-(c.y+1.-p.y)/${ROWS}.),0.).rgb;
}
vec3 light(float i,vec2 p){return i<0.?vec3(0.):pow(tile(i,p),vec3(2.2));}
float away(vec2 p){return ${NEAR}*pow(${FAR/NEAR}.,tile(tiles.w,p).r);}
vec3 onPlate(vec3 p){vec3 q=(plate*vec4(p,1.)).xyz;return vec3(.5+.5*q.xy/(-q.z*plateTan*vec2(4./3.,1.)),-q.z);}
// Kişinin gri tonu ve maskesi. Sütunlar: altı aile üyesi, sonra oyuncu.
vec2 person(float column,float back,vec2 p){
 if(abs(p.x)>.495||p.y<0.||p.y>1.)return vec2(0.);
 float s=textureLod(atlas,vec2((2.*back+(column+.5+p.x)/3.5)/${COLS}.,1.-(3.-(6.+468.*p.y)/480.)/${ROWS}.),0.).r;
 return vec2(pow(max(0.,(s-.135)/.865),2.4),smoothstep(.055,.115,s));
}
// Kişinin arkasına düşen gölge. Ekran da abajur da geniş kaynak: kenar uzadıkça yayılır,
// duvarda erir. Tavana ulaşan bir sütun, karartının arkasına yapıştırılmış gibi duruyordu.
float shade(vec3 from,vec3 p){
 float open=1.,low=1.-smoothstep(.15,1.75,p.y);
 if(low<=0.)return 1.;
 for(int i=0;i<${N};i++){
  if(how[i].y<=0.)continue;
  vec2 a=who[i].xy-from.xz,b=p.xz-from.xz;
  float k=dot(a,b)/max(dot(b,b),.001);
  if(k<=.02||k>=.985)continue;
  float d=length(a-b*k)/(.1*who[i].z+.3*(1.-k));
  open*=1.-how[i].y*.8*low*exp(-d*d*.9);
 }
 return open;
}
vec3 dust(vec2 p,float beam){
 vec3 c=vec3(0.);
 for(int i=0;i<2;i++){
  float s=9.+7.*float(i);
  vec2 q=p*s+vec2(.21*clock+float(i)*4.7,.13*clock*(1.+float(i)));
  vec2 g=floor(q),o=.5+.36*vec2(sin(clock*.7+hash(g)*40.),cos(clock*.5+hash(g+7.)*40.));
  c+=step(.91,hash(g+3.))*smoothstep(.055,.0,length(fract(q)-o));
 }
 return c*beam*vec3(.05,.047,.04);
}
void main(){
 vec2 q=v*2.-1.;
 vec3 color;
 if(kind==1){
  vec2 p=.5+q*.5/zoom;p.x=.5+(p.x-.5)*.98;
  color=pow(texture2D(archive,p+vec2(.004*sin(clock*.6),.003*cos(clock*.5))).rgb,vec3(2.2))*1.05;
  gl_FragColor=vec4(color,1.);return;
 }
 vec3 rd=view*vec3(q*viewTan*vec2(4./3.,1.),-1.);
 float cone=1.-smoothstep(torch.z*.12,torch.z*1.25,length((q-torch.xy)*vec2(4./3.,1.)));
 float beam=torch.w*(.045+.42*cone*(.4+.6*cone));
 if(kind==2){
  // Duvar: çerçevedeki fotoğraf ve yanına asılmış küçük baskı kendi dokusundan gelir.
  vec3 p=eye+rd*((-3.6-eye.z)/rd.z);
  color=light(tiles.x,onPlate(p).xy)*mixA;
  vec3 g=eye+rd*((-3.554-eye.z)/rd.z);
  vec2 f=(g.xy-vec2(2.2,1.55))/vec2(.722,.541)+.5;
  float glare=exp(-26.*dot(p.xy-eye.xy-.32*vec2(torch.x,torch.y+.35),p.xy-eye.xy-.32*vec2(torch.x,torch.y+.35)));
  if(f.x>0.&&f.x<1.&&f.y>0.&&f.y<1.){
   float rim=smoothstep(0.,.03,min(min(f.x,1.-f.x),1.33*min(f.y,1.-f.y)));
   color=pow(texture2D(portrait,f).rgb,vec3(2.2))*vec3(.62,.58,.5)*(.55+.45*rim)+glare*.035;
  }
  vec2 s=g.xy-vec2(2.873,1.452);s=mat2(.9976,-.0698,.0698,.9976)*s;
  vec2 b=abs(s)/vec2(.079,.095);
  float edge=max(b.x,b.y);
  color*=1.-.55*(1.-smoothstep(.9,1.35,max(abs(s.x-.006)/.079,abs(s.y+.009)/.095)));
  if(edge<1.){
   vec2 u=(s-vec2(0.,.013))/vec2(.134,.128)+.5;
   vec3 print=vec3(.6,.57,.49)*(.93+.07*soft(s*900.));
   if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){
    // Eşikten çekilmiş oda ve televizyonun önünde duran kişinin sırtı.
    vec3 c=light(6.,vec2(.5,.47)+(u-.5)*vec2(.52,.66))*.55;
    vec2 k=vec2((u.x-.43)*.94/.391,(u.y+.13)/.94);
    vec2 m=person(6.,1.,k);
    c=mix(c,vec3(.004,.005,.007)+.05*m.x,m.y);
    c=c/(c+.055);
    print=mix(vec3(.03,.026,.022),vec3(.56,.53,.4),pow(c,vec3(.8)))*(1.-.35*dot(u-.5,u-.5)*2.);
   }
   color=print*.8+glare*.02;
  }
  // Bant parçası
  vec2 a=s-vec2(.004,.099);
  if(abs(a.x)<.031&&abs(a.y)<.0095)color=mix(color,vec3(.5,.41,.24)*(.8+.3*soft(a*vec2(300.,1400.))),.72);
  color=color*beam+dust(q,torch.w*cone);
 }else{
  // Plakanın derinliğinde ışın yürüt: kamera oynadıkça öndeki eşya arkadakini örter.
  float t=.42,last=.42;
  vec3 st;
  if(moved<.5){st=onPlate(eye+rd);t=away(st.xy)/st.z;}
  else{
   for(int i=0;i<30;i++){
    st=onPlate(eye+rd*t);
    if(st.z>away(st.xy))break;
    last=t;t*=1.142;
   }
   float a=last,b=t;
   for(int i=0;i<6;i++){t=.5*(a+b);st=onPlate(eye+rd*t);if(st.z>away(st.xy))b=t;else a=t;}
  }
  st=onPlate(eye+rd*t);
  vec3 p=eye+rd*t;
  float contact=1.;
  for(int i=0;i<${N};i++)if(how[i].y>0.){
   vec2 d=p.xz-who[i].xy;
   contact*=1.-.5*how[i].y*(1.-smoothstep(.02,.4,length(d)))*(1.-smoothstep(.0,.12,p.y));
  }
  float a=tiles.x<0.||dot(mixA,mixA)<1e-5?0.:shade(LAMP,p),c=tiles.y<0.?0.:shade(TUBE,p);
  color=light(tiles.x,st.xy)*mixA*a+light(tiles.y,st.xy)*mixT*c+light(tiles.z,st.xy)*mixC;
  color*=contact;
  if(torch.w>0.)color=color*beam+dust(q,torch.w*cone);
  for(int i=0;i<${N};i++){
   if(how[i].y<=0.)continue;
   vec2 n=normalize(eye.xz-who[i].xy);
   float d=dot(who[i].xy-eye.xz,n)/dot(rd.xz,n);
   if(d<.15||d>t+.05)continue;
   vec3 g=eye+rd*d;
   vec2 k=vec2(dot(g.xz-who[i].xy,vec2(n.y,-n.x))/(who[i].z*.3907),g.y/who[i].z);
   // Göz hizasında zor seçilen bir nefes: gövde duruyor, omuzlar oynuyor.
   k.x+=.006*k.y*k.y*sin(clock*.9+who[i].w*2.1);
   k.y*=1.+.004*smoothstep(.6,.85,k.y)*sin(clock*1.7+who[i].w);
   vec2 s=person(who[i].w,how[i].x,k);
   if(s.y<=0.)continue;
   // Aile fotoğraftan çıktığı için renksiz; oyuncu odanın renginde.
   vec3 tint=how[i].z*vec3(1.,.8,.55)*(.3+1.5*smoothstep(-.35,.4,k.x))+how[i].w*vec3(.52,.74,1.);
   tint+=torchOn[i]*vec3(1.,.95,.84)*beam;
   vec3 body=(s.x+.004)*tint*(.22+.78*smoothstep(-.02,.62,k.y));
   if(who[i].w>5.5&&how[i].x<.5){
    // Oyuncunun göğüs kamerasındaki kırmızı kayıt ışığı.
    vec2 l=(k-vec2(.004,.738))*vec2(.3907,1.);
    body+=vec3(1.,.05,.03)*(.5*smoothstep(.0055,.002,length(l))+.022*exp(-dot(l,l)*900.));
   }
   color=mix(color,body,s.y*how[i].y);
  }
 }
 color*=1.-.42*pow(dot(q,q)*.5,1.6);
 color*=2.1;
 color=color*(2.51*color+.03)/(color*(2.43*color+.59)+.14);
 gl_FragColor=vec4(color,1.);
}`
const deck=`${common}
uniform sampler2D image,osd,burn;
uniform float clock,glitch,snow,blue,ff,print,burnt,off,power;
vec3 to(vec3 c){return pow(max(c,0.),vec3(.4545));}
vec3 pick(vec2 p){
 // Bittiğinde son kare beyaz kenarlı, solmuş bir baskıya oturur.
 vec2 u=mix(p,(p-vec2(.5,.545))/vec2(.86,.78)+.5,print);
 vec3 c=to(texture2D(image,clamp(u,.002,.998)).rgb);
 if(print>0.){
  float y=luma(c);
  c=mix(c,mix(vec3(.17,.125,.085),vec3(.84,.74,.56),smoothstep(.0,.72,y)),print);
  vec2 e=abs(u-.5);
  float frame=smoothstep(.4995,.502,max(e.x,e.y));
  c=mix(c,vec3(.68,.625,.5)*(.96+.05*soft(p*vec2(420.,300.))),frame*print);
 }
 return c;
}
void main(){
 float f=floor(clock*25.),line=floor(v.y*240.);
 vec2 p=v;
 // Satır titremesi, takip bandı ve bandın altındaki kafa değişim gürültüsü.
 float band=fract(.23+clock*.071+.4*floor(clock*.31));
 float near=exp(-225.*(v.y-band)*(v.y-band));
 float tear=near*glitch;
 p.x+=(hash(vec2(line,f))-.5)*(.0014+.004*glitch)+tear*(soft(vec2(line*.21,f*.7))-.5)*.17;
 p.x+=glitch*glitch*.012*sin(v.y*9.+clock*7.);
 float foot=smoothstep(.026,.012,v.y);
 p.x+=foot*(.05+.05*soft(vec2(line,f)));
 float bars=0.;
 if(ff>0.){
  bars=ff*smoothstep(.55,.95,sin((v.y*3.1+clock*.63)*6.283));
  p.x+=ff*.05*sin(v.y*21.+clock*11.)+bars*.09*(hash(vec2(line,f))-.5);
 }
 vec3 c=pick(p),side=pick(p-vec2(.0045,0.)),far=pick(p+vec2(.0032,0.));
 float y=luma(c)*.62+luma(side)*.19+luma(far)*.19;
 y+=clamp((luma(c)-luma(side))*.32,-.06,.06);
 // Renk satır boyunca yayılır ve parlaklığın biraz sağına düşer.
 vec3 smear=vec3(0.);
 for(int i=0;i<5;i++)smear+=pick(p+vec2(-.013+.0045*float(i),.0035));
 smear*=.2;
 vec3 chroma=(smear-luma(smear))*.92;
 float dark=1.-smoothstep(.0,.5,y);
 float g1=soft(vec2(v.x*300.+f*17.3,line+f*3.1))-.5,g2=soft(vec2(v.x*46.+f*5.1,line*.35+f*9.7))-.5;
 y+=g1*(.05+.05*dark+.08*glitch)+g2*.02;
 chroma+=vec3(g2,-.4*g2,soft(vec2(v.x*38.-f*7.,line*.3+f*4.))-.5)*(.035+.05*glitch);
 vec3 col=y*.95+.028+chroma;
 float grit=hash(vec2(floor(v.x*330.),line+f*61.)),streak=hash(vec2(line,f*1.7));
 float static_=pow(grit,1.5)*(.55+.3*soft(vec2(line*.12,f*.3)));
 col=mix(col,vec3(static_)*vec3(.88,.96,1.05),clamp(snow+tear*.75*step(.35,grit)+foot*.6+bars*.7,0.,1.));
 // Manyetik tozu dökülmüş yerler: kısa, ender, beyaz çizgiler.
 float drop=step(.9988-.004*glitch,streak)*step(hash(vec2(f,line+2.)),v.x)*step(v.x,hash(vec2(f,line+2.))+.05+.12*grit);
 col=mix(col,vec3(.82),drop*.75);
 col=mix(col,vec3(.035,.075,.42)+.02*g1,blue);
 vec4 text=texture2D(osd,v+vec2((hash(vec2(line,f+3.))-.5)*.0018,0.));
 float shadow=texture2D(osd,v+vec2(-.004,.005)).a*(1.-print);
 col=mix(col,col*.35,shadow*.7);col=mix(col,text.rgb,text.a);
 vec2 q=v*2.-1.;
 col*=1.-.2*dot(q,q)*.5;
 // Fosfora işlemiş son kare: görüntü söndükten sonra da kalır.
 vec3 ghost=texture2D(burn,v).rgb;
 float mark=burnt*luma(to(ghost));
 col=mix(col,vec3(.028,.034,.036)+.012*g1,off);
 col+=mark*vec3(.17,.2,.185)*(.3+.7*off);
 gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(2.2))*power,1.);
}`

const MONTHS=['OCA','ŞUB','MAR','NİS','MAY','HAZ','TEM','AĞU','EYL','EKİ','KAS','ARA']
const ROLL=new T.Vector3(0,0,1)
// Sahnelerin kasetteki başlangıcı (sn)
const LENGTH=SCENES.reduce((n,c)=>n+c.len,0),START=SCENES.map((_,i)=>SCENES.slice(0,i).reduce((n,c)=>n+c.len,0))
const picture=(w,h)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h
 const map=new T.CanvasTexture(c);map.colorSpace=T.NoColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter
 return [map,c.getContext('2d')]
}

// Aile fotoğrafından kesilenler. Ölçüler duvardaki baskılarla aynı makas izini verir.
const CUT=[[97,62,72],[211,87,57],[327,59,62],[452,92,62],[552,112,57],[648,148,56]]
function scissors(c,[x,y,w]){
 const shape=[[-.96,540],[-1,344],[-1.03,y+100],[-.5,y+67],[-.54,y+29],[-.25,y],[.28,y-1],[.53,y+24],[.48,y+69],[1,y+101],[.96,366],[1,540]]
 const path=(dx,dy)=>{c.beginPath();for(const [a,b] of shape)c.lineTo(x+a*w+dx,b+dy);c.closePath()}
 c.save();path(0,0);c.fillStyle='#6d5a41';c.fill();c.clip()
 // Kâğıdın kalınlığı mukavvaya ince bir gölge düşürür.
 c.shadowColor='#000c';c.shadowBlur=14;c.shadowOffsetX=5;c.shadowOffsetY=7;c.lineWidth=10;c.strokeStyle='#201508'
 path(-4,-5);c.stroke();c.restore()
 path(0,0);c.strokeStyle='#e6d6b4';c.lineWidth=2.4;c.stroke()
}

export function tape({scene,layout,sfx}){
 const {devices,kit}=layout.salon,sets=['B2','B6'].map(id=>devices[id]),idle=sets[0].tv.map
 const atlas=new T.Texture()
 atlas.generateMipmaps=false;atlas.minFilter=T.LinearFilter
 new T.ImageLoader().load(window.embedded?.['kaset.jpg']||'/kaset.jpg',image=>{atlas.image=image;atlas.needsUpdate=true})
 const [portrait,photo]=picture(720,540),[osd,pen]=picture(W,H)
 let family,cutKey=''
 kit.portrait.then(image=>{family=image;cutKey=''})
 const target=mip=>new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:mip,minFilter:mip?T.LinearMipmapLinearFilter:T.LinearFilter})
 const shot=target(false),glass=target(true),burn=new T.WebGLRenderTarget(320,240,{type:T.HalfFloatType,depthBuffer:false})
 const many=make=>Array.from({length:N},make)
 const u={atlas:{value:atlas},portrait:{value:portrait},archive:{value:sets[0].archive},kind:{value:0},tiles:{value:new T.Vector4()},
  mixA:{value:new T.Vector3()},mixT:{value:new T.Vector3()},mixC:{value:new T.Vector3()},plate:{value:new T.Matrix4()},plateTan:{value:1},
  viewTan:{value:1},zoom:{value:1},clock:{value:0},moved:{value:0},eye:{value:new T.Vector3()},view:{value:new T.Matrix3()},
  who:{value:many(()=>new T.Vector4())},how:{value:many(()=>new T.Vector4())},torchOn:{value:many(()=>0)},torch:{value:new T.Vector4()}}
 const d={image:{value:shot.texture},osd:{value:osd},burn:{value:burn.texture},clock:u.clock,glitch:{value:0},snow:{value:0},blue:{value:0},
  ff:{value:0},print:{value:0},burnt:{value:0},off:{value:0},power:{value:1}}
 const pass=(uniforms,fragmentShader)=>{
  const s=new T.Scene(),m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader,depthTest:false,depthWrite:false}))
  m.frustumCulled=false;s.add(m);return s
 }
 const stage=pass(u,film),vcr=pass(d,deck),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const copyU={image:{value:shot.texture}}
 const copy=pass(copyU,'varying vec2 v;uniform sampler2D image;void main(){gl_FragColor=texture2D(image,v);}')
 // Plakaların kameraları bir kez hesaplanır.
 const look=new T.Matrix4(),up=new T.Vector3(0,1,0),at=new T.Vector3(),from=new T.Vector3(),q=new T.Quaternion()
 const plates=Object.fromEntries(Object.entries(PLATES).map(([name,p])=>{
  const inverse=new T.Matrix4().lookAt(from.set(...p.eye),at.set(...p.look),up).setPosition(from).invert()
  return [name,{...p,inverse,tan:Math.tan(p.fov*Math.PI/360)}]
 }))

 // Tüpün satırları ve üç renkli fosforu ekranın kendi üstünde: uzaktan bakınca erir.
 for(const {tv} of sets){
  tv.defines={...tv.defines,TUP:'.012'};tv.roughness=.2
  const wired=tv.onBeforeCompile,key=tv.customProgramCacheKey()
  tv.onBeforeCompile=(sh,r)=>{
   wired.call(tv,sh,r)
   sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    vec2 raster=vEmissiveMapUv*vec2(330.,240.);
    vec2 wide=fwidth(raster);
    float row=.5+.5*cos(6.28318*raster.y);
    vec3 dots=.5+.5*cos(6.28318*(raster.x+vec3(0.,-.3333,.3333)));
    totalEmissiveRadiance*=mix(1.,.66+.62*row,1.-smoothstep(.24,.6,wide.y));
    totalEmissiveRadiance*=mix(vec3(1.),.74+.52*dots,1.-smoothstep(.2,.55,wide.x));`)
  }
  tv.customProgramCacheKey=()=>key+'tup'
 }

 // Her karede sıfırdan doldurulan sahne durumu. Dizi ve kişi kutuları yeniden kullanılır.
 const crowd=many(()=>({on:false,who:0,x:0,z:0,back:0,alpha:1,warm:0,cold:0,top:0,torch:0,d:0}))
 const f={eye:[0,0,0],aim:[0,0,0],you:[0,0],torch:null,count:0,
  put(who,x,z,o={}){
   const c=crowd[f.count++];if(!c)return
   c.who=who;c.x=x;c.z=z;c.back=o.back??0;c.alpha=o.alpha??1;c.warm=o.warm??0;c.cold=o.cold??0;c.top=o.top??0;c.torch=o.torch??0
  },
  wall([x,y],fov){f.plate='duvar';f.kind='duvar';
   f.eye[0]=f.aim[0]=x;f.eye[1]=f.aim[1]=y;f.eye[2]=-2.45;f.aim[2]=-3.6;f.fov=fov
 }
 }
 let mode='bos',index=0,s=0,skip=0,calm=false,clock=0,tick=-1,spoken=-1,stepIn=0,step=0,drawn='',done=false,again=false
 let renderer=null,warmed=false,dirty=true,sound=null,shown=1,held=-1
 const pad=n=>String(n).padStart(2,'0')

 // Anlatıcının sesi televizyondan gelir. Başkası konuşuyorsa bant durur; sırası gelince cümlenin
 // başına sarar (soz.js). said: söylenen satır, frozen: bant o an duruyor.
 let speech=null,said=null,frozen=false,finished=0,tvAt=null
 function speak(line){
  speech?.stop();said=line;const [,satir,sure,name]=line
  speech=audio.voice(name,{pos:()=>tvAt,volume:1,near:1.5,roll:.9,ad:'Kaset',satir,sure})
 }
 function quiet(){speech?.stop();speech=null;frozen=false}
 function begin(i){
  quiet();index=i;s=0;held=-1;spoken=0;stepIn=.4;dirty=true
  if(i)sound?.click()
 }
 // Kasetsiz ekran: ilk izleyişten önce parazit, sonra camda kalan son kare.
 function rest(){
  quiet();sound?.stop();sound=null;sfx('step');skip=0
  if(!done){mode='bos';show(idle);return}
  drawn='';pen.clearRect(0,0,W,H);osd.needsUpdate=true
  d.off.value=d.burnt.value=1;d.snow.value=d.blue.value=d.ff.value=d.print.value=0;d.glitch.value=.05
  shown=.16;dirty=true
 }
 function play(){
  // Son kare ekranda kaldığı için ikinci izleyişte ilk gece aynı değildir.
  again=done;mode='oynuyor';sfx('kaset-tak');sound=sfx('kaset');d.off.value=0;begin(0)
 }
 function stop(){mode='bitti';rest()}
 function forward(){
  if(index===SCENES.length-1&&s>16)return
  skip=1;sfx('kaset-sar')
 }
 function show(map){
  for(const {tv} of sets){
   tv.map=tv.emissiveMap=map
   tv.emissive.setHex(map===idle?0x96d4ff:0xdceaff);tv.emissiveIntensity=map===idle?.98:1.5
  }
 }

 function compose(){
  const scene=SCENES[index],o=f
  o.plate='salon';o.kind='oda';o.warm=o.cold=o.top=0;o.glitch=.1;o.snow=o.blue=o.roll=o.hand=o.print=o.off=0;o.zoom=1
  o.torch=null;o.steps=0;o.hold=o.near=false;o.fov=64;o.again=again;o.count=0
  const p=plates[o.plate];for(let i=0;i<3;i++){o.eye[i]=p.eye[i];o.aim[i]=p.look[i]}
  const before=o.plate
  scene.frame(o,s)
  // Sahne başka bir plaka seçtiyse kamerayı onun yerinden başlatıp yeniden kur.
  if(o.plate!==before&&o.kind==='oda'){
   const next=plates[o.plate];for(let i=0;i<3;i++){o.eye[i]=next.eye[i];o.aim[i]=next.look[i]}
   o.count=0;scene.frame(o,s)
  }
  return scene
 }
 const wave=(t,a)=>Math.sin(t*1.13+a)+.55*Math.sin(t*2.37+a*2.1)+.3*Math.sin(t*4.1+a*3.7)
 function upload(){
  const p=plates[f.plate],L=p.light,k=calm?.3:1,h=f.hand*k
  u.kind.value=f.kind==='arsiv'?1:f.kind==='duvar'?2:0
  const pair=n=>L[n]??[-1,1]
  const first=L.el?pair('el'):pair('abajur')
  u.tiles.value.set(first[0],pair('tv')[0],pair('tavan')[0],p.depth??0)
  const flicker=1+.025*Math.sin(clock*7.3)+.02*Math.sin(clock*12.1)
  u.mixA.value.set(1,.93,.82).multiplyScalar((L.el?1:f.warm*flicker*.62)/first[1])
  u.mixT.value.setScalar(f.cold*(1+.07*Math.sin(clock*5.1)+.05*Math.sin(clock*8.7))*3/pair('tv')[1])
  u.mixC.value.setScalar(f.top*.95/pair('tavan')[1])
  u.plate.value.copy(p.inverse);u.plateTan.value=p.tan;u.viewTan.value=Math.tan(f.fov*Math.PI/360);u.zoom.value=f.zoom
  // Elde tutulan kamera: yavaş salınım, adımlarda küçük düşey hareket.
  const bob=f.steps?Math.abs(Math.sin(step*Math.PI))*.024*k:0
  from.set(f.eye[0]+.014*h*wave(clock,0),f.eye[1]+.011*h*wave(clock,2)+bob,f.eye[2]+.014*h*wave(clock,4))
  at.set(...f.aim)
  const far=at.distanceTo(from)
  at.x+=far*.008*h*wave(clock*.9,1);at.y+=far*.007*h*wave(clock*.9,3);at.z+=far*.008*h*wave(clock*.9,5)
  look.lookAt(from,at,up)
  q.setFromAxisAngle(ROLL,f.roll*k+.006*h*wave(clock*.7,6))
  look.multiply(rollM.makeRotationFromQuaternion(q))
  u.eye.value.copy(from);u.view.value.setFromMatrix4(look)
  u.moved.value=Math.hypot(from.x-p.eye[0],from.y-p.eye[1],from.z-p.eye[2])>.002?1:0
  if(f.torch)u.torch.value.set(f.torch[0]+.02*h*wave(clock,7),f.torch[1]+.02*h*wave(clock,8),f.torch[2],f.torch[3]*(1+.03*Math.sin(clock*9.7)))
  else u.torch.value.set(0,0,1,0)
  // Uzaktan yakına çiz.
  const n=Math.min(f.count,N)
  for(let i=0;i<N;i++){const c=crowd[i];c.on=i<n;c.d=c.on?Math.hypot(c.x-from.x,c.z-from.z):-1}
  crowd.sort((a,b)=>b.d-a.d)
  for(let i=0;i<N;i++){
   const c=crowd[i]
   if(!c.on){u.how.value[i].set(0,0,0,0);continue}
   // Ekrana burnunu dayayan oyuncu bütün kareyi kapatmasın.
   let x=c.x,z=c.z
   if(f.near&&c.who===6&&c.d<1.25){const m=1.25/Math.max(c.d,.05);x=from.x+(c.x-from.x)*m;z=from.z+(c.z-from.z)*m}
   u.who.value[i].set(x,z,TALL[c.who],c.who)
   u.how.value[i].set(c.back,c.alpha,c.warm*.5+c.top,c.cold+c.top*.6);u.torchOn.value[i]=c.torch
  }
  d.glitch.value=Math.max(f.glitch,frozen?.4:0)*(calm?.45:1);d.snow.value=f.snow*(calm?.75:1);d.blue.value=f.blue;d.print.value=f.print
  d.ff.value=skip>0?(calm?.4:1)*Math.min(1,skip*4):0
 }
 const rollM=new T.Matrix4()

 function letters(scene){
  const now=new Date(),stamp=scene.today?pad(now.getDate())+' '+MONTHS[now.getMonth()]+' '+now.getFullYear():scene.stamp
  const time=stamp?'21:00:'+pad(Math.floor(7+s)):''
  const print=f.print>.5?1:0,top=skip>0?'İLERİ ►►':frozen?'DURAKLA ❚❚':scene.osd??''
  const key=[stamp,time,top,print].join()
  if(key===drawn)return
  drawn=key;pen.clearRect(0,0,W,H)
  if(print){
   pen.fillStyle='#20160d';pen.textAlign='center';pen.font='italic bold 29px Georgia'
   pen.fillText('Hepimiz buradayız.',W/2,454)
  }else{
   pen.textAlign='left';pen.fillStyle='#e9ece2';pen.font='bold 27px "Lucida Console",Consolas,monospace'
   if(top)pen.fillText(top,52,66)
   if(stamp){pen.fillText(stamp,52,top?100:66);pen.fillText(time,52,top?130:96)}
   if(scene.today){pen.fillText('REC',W-112,66);pen.fillStyle='#d8412c';pen.beginPath();pen.arc(W-130,57,8,0,7);pen.fill()}
  }
  osd.needsUpdate=true
 }
 function frame(){
  const cuts=SCENES[index].cuts?.(s)??[],key=family?cuts.join()+'k':''
  if(!family||key===cutKey)return
  cutKey=key
  photo.drawImage(family,0,0);for(const i of cuts)scissors(photo,CUT[i])
  photo.strokeStyle='#d5c29e';photo.lineWidth=22;photo.strokeRect(0,0,720,540)
  portrait.needsUpdate=true
 }
 function paint(){
  const old=renderer.getRenderTarget()
  if(mode==='oynuyor'&&!frozen&&(!f.hold||held!==index)){held=index;renderer.setRenderTarget(shot);renderer.render(stage,flat)}
  if(mode==='yak'){
   // Son kareyi fosfora işle; bundan sonra iki televizyonda da kalır.
   renderer.setRenderTarget(burn);renderer.render(copy,flat);mode='bitti'
  }
  renderer.setRenderTarget(glass);renderer.render(vcr,flat)
  renderer.setRenderTarget(old)
 }
 for(const {tv} of sets)scene.traverse(o=>{
  if(o.material===tv)o.onBeforeRender=r=>{
   renderer=r
   if(dirty&&warmed&&mode!=='bos'){dirty=false;paint()}
  }
 })

 return {
  get playing(){return mode==='oynuyor'},
  // Sonuna kadar kaç kez izlendi
  get finished(){return finished},
  get speech(){return speech&&!speech.done?speech.name:null},get frozen(){return frozen},
  get state(){return {mode,index,s,scene:SCENES[index].name}},
  // Sınama için: kaseti belirli bir ana getirir. Geride kalan söz söylenmez.
  seek(i,t){if(mode!=='oynuyor')play();begin(i);s=t;const {cap,cap2}=SCENES[i];spoken=cap2&&t>cap2[0]?2:cap&&t>cap[0]?1:0},
  label:()=>mode==='oynuyor'?'Kaseti durdur':done?'Kaseti başa sar':'Kaseti oynat',
  remote:()=>mode==='oynuyor'?'Kaydı ileri sar':done?'Kaseti başa sar':'Kaseti oynat',
  toggle(){mode==='oynuyor'?stop():play()},
  skip(){mode==='oynuyor'?forward():play()},
  // inside: oyuncu bu iki salondan birinde ya da eşiğinde; u ve w salonun yerel konumu.
  // at: o odadaki televizyonun dünyadaki yeri.
  update(dt,inside,x,z,comfort,at){
   if(!dt)return
   tvAt=at??tvAt
   calm=comfort
   if(renderer&&!warmed&&atlas.image){
    // İlk oynatışta takılma olmasın: gölgelendiriciler televizyon görülünce derlenir.
    warmed=true;renderer.initTexture(atlas)
    for(const [pass,to] of [[stage,shot],[vcr,glass],[copy,burn]]){renderer.setRenderTarget(to);renderer.compile(pass,flat)}
    renderer.setRenderTarget(null)
   }
   if(mode!=='oynuyor')return
   const gap=Math.hypot(x+2.9,z-.24)
   sound?.level(inside?1/(1+(gap/1.9)**2):0)
   // Odadan çıkınca bant durur, dönünce kaldığı yerden sürer.
   if(!inside){speech?.pause();return}
   speech?.play()
   if(frozen&&!speech.waiting)s=said[0]
   frozen=!!speech?.waiting&&skip<=0
   clock+=dt
   let scene=SCENES[index]
   if(skip>0){
    skip-=dt/.85
    if(skip<=0){
     if(index<SCENES.length-1)begin(index+1);else s=16.2
     scene=SCENES[index]
    }else s=Math.min(s+dt*2.5,scene.len-.02)
   }else if(!frozen)s+=dt
   if(s>=scene.len){
    if(index===SCENES.length-1){
     done=true;finished++;mode='yak';rest();return
    }
    begin(index+1);scene=SCENES[index]
   }
   f.you[0]=x;f.you[1]=z
   // Bant saniyede 25 kare. Aradaki oyun kareleri aynı görüntüyü gösterir.
   const n=Math.floor(clock*25)
   if(n!==tick){tick=n;compose();u.clock.value=clock;upload();frame();letters(scene);show(glass.texture);d.off.value=f.off;dirty=true}
   const cap=spoken===0&&scene.cap&&s>=scene.cap[0]?scene.cap:spoken<2&&scene.cap2&&s>=scene.cap2[0]?scene.cap2:null
   if(cap&&!(cap===scene.cap&&spoken)){spoken=cap===scene.cap2?2:1;speak(cap)}
   // Ses sahneyi izler: adım, bandın yırtılması ve kaset boyunca yalnız yükselen alçak ton.
   sound?.mood(f.glitch+f.snow*.6,((START[index]+s)/LENGTH)**1.6,f.hold)
   if(f.steps&&!frozen){step+=dt/f.steps;stepIn-=dt;if(stepIn<=0){stepIn=f.steps;sound?.step(scene.live)}}
   if(f.hold&&spoken<9){spoken=9;quiet();sound?.shutter()}
   const bright=f.kind==='duvar'?.9:f.kind==='arsiv'?.7:.25+.9*f.top+.55*f.warm+.45*f.cold
   shown+=((bright+.5*f.snow)*(1-.85*f.off)-shown)*Math.min(1,dt*5)
  },
  // Odaya yansıyan ışığın katsayısı: boşta 1, kaset sönünce kalıcı olarak düşük.
  get glow(){return mode==='bos'?1:shown}
 }
}
