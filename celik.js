import * as T from 'three'

// Eski tabancanın metali. Karanlıkta tek ışık fener olduğu için silahı renk değil pürüzlülük anlatır:
// mavi duran yer koyu ve parlak, kılıfa sürtünen kenar açık, paslanan yer mattır.
// Köşe rengi renk değil bilgidir: [kenar aşınması, kir, cins]. Aynı yüzey çekmecede de elde de kullanılır.
export const KIND={mavi:0,celik:.2,pirinc:.4,bakir:.6,kursun:.8}
const {floor,sin,cos,min,max,hypot,PI}=Math

// Tekrarlanan doku: r bulut (mavinin solduğu yerler), g ince çizik, b pas noktası.
let grit
function texture(){
 if(grit)return grit
 const N=256,d=new Uint8Array(N*N*4);let s=19;const r=()=>(s=Math.imul(1664525,s)+1013904223>>>0)/4294967296
 const cloud=new Float32Array(N*N)
 for(const [n,k] of [[4,.40],[8,.27],[16,.17],[32,.10],[64,.06]]){
  const v=Float32Array.from({length:n*n},r),w=N/n
  for(let j=0;j<N;j++){
   const y=floor(j/w),fy=j/w-y,b=fy*fy*(3-2*fy),p=y*n,q=(y+1)%n*n
   for(let i=0;i<N;i++){const x=floor(i/w),fx=i/w-x,a=fx*fx*(3-2*fx),e=(x+1)%n;cloud[j*N+i]+=k*((v[p+x]*(1-a)+v[p+e]*a)*(1-b)+(v[q+x]*(1-a)+v[q+e]*a)*b)}
  }
 }
 const at=(x,y)=>((floor(y)&N-1)*N+(floor(x)&N-1))*4
 // Çiziklerin çoğu kılıfa giriş yönündedir, birkaçı rastgele.
 for(let i=0;i<150;i++){
  const a=i%5?(r()-.5)*.5:r()*PI,l=18+r()*r()*170,k=60+195*r()*r(),bend=(r()-.5)*.004;let x=r()*N,y=r()*N,t=a
  for(let u=0;u<l;u++){const o=at(x,y)+1;d[o]=max(d[o],k*sin(PI*u/l)**.5);x+=cos(t);y+=sin(t);t+=bend}
 }
 for(let i=0;i<420;i++){
  const x=r()*N,y=r()*N,q=.7+2.2*r()*r(),k=120+135*r()
  for(let v=-4;v<=4;v++)for(let u=-4;u<=4;u++){const o=at(x+u,y+v)+2;d[o]=max(d[o],k*max(0,min(1,q+.6-hypot(u,v))))}
 }
 for(let i=0;i<N*N;i++){d[i*4]=max(0,min(255,(cloud[i]-.5)*400+128));d[i*4+3]=255}
 grit=new T.DataTexture(d,N,N);grit.wrapS=grit.wrapT=T.RepeatWrapping;grit.magFilter=T.LinearFilter;grit.minFilter=T.LinearMipmapLinearFilter;grit.generateMipmaps=true;grit.anisotropy=8;grit.needsUpdate=true
 return grit
}

const SURFACE=`
 vec3 sw=pow(abs(normalize(sN)),vec3(6.));sw/=sw.x+sw.y+sw.z;
 #define KAT(k) (texture2D(grit,sP.zy*k).rgb*sw.x+texture2D(grit,sP.zx*k+.37).rgb*sw.y+texture2D(grit,sP.xy*k+.71).rgb*sw.z)
 vec3 wide=KAT(13.),near=KAT(41.);
 float kin=floor(vColor.b*5.+.5),crud=vColor.g,line=max(near.g,wide.g*.7);
 float bare=smoothstep(.50,.84,vColor.r+(wide.r-.5)*.85+(near.r-.5)*.45);
 bare=max(bare,line*.55*smoothstep(.25,.85,wide.r+vColor.r*.6));
 float pit=near.b*smoothstep(.50,.74,wide.r*.55+crud*.5+(1.-near.r)*.25),rust=clamp(pit*.8+smoothstep(.66,.95,crud*.55+(1.-wide.r)*.55)*smoothstep(.3,.62,near.r),0.,1.);
 // Mavi yer yer kahverengiye döner; açılan demir gridir.
 vec3 iron=vec3(.34,.325,.30)*(.6+.6*near.r),tint=mix(vec3(.062,.068,.081),vec3(.097,.082,.072),smoothstep(.40,.78,wide.r));
 float steelR=mix(.25,.40,smoothstep(.25,.8,wide.r)),steelM=1.;
 if(kin==1.){tint=mix(vec3(.20,.185,.17),vec3(.10,.095,.10),smoothstep(.35,.7,wide.r));steelR=mix(.34,.48,near.r);}
 else if(kin==2.){tint=mix(vec3(.46,.29,.095),vec3(.20,.115,.045),smoothstep(.35,.8,wide.r*.7+crud*.5));iron=vec3(.72,.50,.22);steelR=mix(.30,.5,near.r);rust*=.2;}
 else if(kin==3.){tint=mix(vec3(.42,.17,.085),vec3(.17,.075,.045),near.r);iron=vec3(.6,.3,.17);steelR=.38;rust=0.;}
 else if(kin==4.){tint=vec3(.062,.060,.058)*(.6+.8*near.r);iron=vec3(.12,.118,.115);steelR=.66;steelM=.7;rust=0.;}
 diffuseColor.rgb=mix(mix(tint,iron,bare),vec3(.042,.018,.009)*(.5+.9*near.r),rust)*mix(1.,.10,crud*crud);
 steelR=mix(mix(steelR,.33+.16*near.r,bare),.94,rust)+.22*crud;steelM*=1.-.92*rust;`
// Çizik ve pas oyuğu, bir de elle cilalanmış yüzün hafif dalgası
const RELIEF=`{
 vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),a=cross(py,normal),b=cross(normal,px);float dt=dot(px,a);
 float hh=(-line*.35-rust*.9)*.000045*(1.-smoothstep(.0002,.0009,length(px)))+wide.r*.00011;
 vec3 g=sign(dt)*(dFdx(hh)*a+dFdy(hh)*b);normal=normalize(abs(dt)*normal-g);
 }`

// Verilen malzemeyi bu yüzeye çevirir. held: eldeki örnek kendi hüzmesinden dönen ışığı yansıtır.
export function steel(m,{held=false}={}){
 const make=held?m.onBeforeCompile:()=>{}
 m.vertexColors=true;m.metalness=1
 m.onBeforeCompile=sh=>{
  make(sh);sh.uniforms.grit={value:texture()}
  sh.vertexShader='varying vec3 sP,sN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsP=position;sN=normal;')
  sh.fragmentShader='varying vec3 sP,sN;uniform sampler2D grit;\n'+sh.fragmentShader
   .replace('#include <color_fragment>',SURFACE)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=min(1.,steelR);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=steelM;')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+RELIEF)
  // Odanın renkli ışığı çeliği boyanmış göstermesin. Sırt ve üst yüzler, fenerin aydınlattığı duvarı yalayarak yansıtır.
  if(held)sh.fragmentShader=sh.fragmentShader
   .replace('vec3 nw=normalize(','outgoingLight=mix(outgoingLight,vec3(.95,1.,1.05)*dot(outgoingLight,vec3(.2126,.7152,.0722)),.6);\n    vec3 nw=normalize(')
   .replace('#include <opaque_fragment>',`{
     vec3 toward=reflect(back,nw);float wall=dot(toward,ahead),side=1.-abs(dot(back,nw)),wide_=roughnessFactor*roughnessFactor;
     vec3 f=mix(vec3(.04),diffuseColor.rgb,metalnessFactor);f+=(1.-f)*pow(side,5.)*(1.-roughnessFactor)*.4*(1.-crud);
     outgoingLight+=glow*f*(smoothstep(.80-wide_,.99,wall)*(1.2-roughnessFactor)*.95+.30*(.6+.4*toward.y))*mix(1.15,.42,smoothstep(.3,.75,wide.r));
    }
    #include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=>held?'silah-elde':'silah'
 return m
}
