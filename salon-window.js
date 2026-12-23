import * as T from 'three'
import {forms} from './forms.js'
import {pane} from './infirmary-window.js'

const pi=Math.PI
// Arkasında katman katman gece duran yüzey. base: duvarın dünya [x,z]'si; south: güney duvarı.
export function nightVista({far,twigs,base,south=false}){
 return new T.ShaderMaterial({uniforms:{far,twigs:{value:twigs},base:{value:new T.Vector2(...base)}},
  vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`varying vec3 p;uniform sampler2D far,twigs;uniform vec2 base;
   vec3 local(vec3 w){return ${south?'vec3(base.x-w.x,w.y,base.y-w.z)':'vec3(base.y-w.z,w.y,w.x-base.x)'};}
   float hash(vec2 q){return fract(sin(dot(q,vec2(12.99,78.23)))*43758.55);}
   float mist(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
   float cloud(vec2 q){return mist(q)*.55+mist(q*2.3+4.)*.3+mist(q*5.1)*.15;}
   // Dal resminin koyu yerleri maske olur; kenarda sönerek biter.
   float limbs(vec2 q,float lod){vec3 c=textureLod(twigs,q,lod).rgb;return smoothstep(.17,.045,dot(c,vec3(.3,.5,.2)))*smoothstep(-.0,.09,q.y)*smoothstep(1.,.93,q.y);}
   void main(){
    vec3 o=local(cameraPosition),q=local(p),r=q-o;r/=max(.05,-r.z);
    float a=atan(r.x,1.);
    vec2 s=q.xy+r.xy*7.;
    vec3 sky=textureLod(far,vec2(.53+a/3.,clamp((s.y*.9+2.)/14.6,.02,.98)),1.2).rgb*vec3(.72,.92,1.06)*1.5;
    vec2 dir=r.xy-vec2(-.46,.42);
    float veil=cloud(s*.32+3.),moon=exp(-dot(dir,dir)*7.);
    sky+=vec3(.2,.31,.38)*(moon*(.5+.9*veil)+.16*veil*smoothstep(-.3,.7,r.y));
    sky+=vec3(.9,1.05,1.1)*smoothstep(.056,.048,length(dir))*(.35+.65*veil);
    vec2 b=q.xy+r.xy*4.6;
    float back=limbs(vec2(.52-b.x*.115,b.y*.155-.02),2.6)*smoothstep(9.,5.,abs(b.x));
    vec3 col=mix(sky,sky*.28+vec3(.008,.013,.016),back*.85);
    vec2 m=q.xy+r.xy*2.6;
    col+=vec3(.055,.082,.092)*(.3+.9*cloud(m*vec2(.55,.9)+7.))*smoothstep(2.3,-.4,m.y);
    // Yer: sisin altında kararan çimen
    col=mix(col,vec3(.010,.015,.014)+vec3(.02,.028,.028)*cloud(s*vec2(1.2,3.)),smoothstep(.35,-1.1,s.y)*.92);
    vec2 n=q.xy+r.xy*1.25;
    float near=limbs(vec2(.5+n.x*.2,(n.y-.35)*.31),.6);
    col=mix(col,vec3(.004,.0065,.008),near*.94);
    gl_FragColor=vec4(col,1.);
   }`})
}
// B4'ün batı duvarındaki boşluk. Kayıtların yeri, halıya düşen ay ışığının maskesiyle
// (salon1950.js) ve mercekteki huzmeyle aynı: 0, ±.475, ±.95 ve y 1.42, 1.96.
export const OPENING={w:2.86,low:.9,high:2.462}
// Yerel eksen: x duvar boyunca, z odaya. Duvar 10 cm; niş dışarı doğru sürer.
export function salonWindow(kit,origin,half){
 const k=forms(kit),{slab,frame,rod,turn,disk,screw,knob,bend,settle,sweep,smooth,tiled}=k
 const {low,high,w:W}=OPENING,H=high-low,cy=(low+high)/2,BACK=-.36
 const own=(m,size)=>{const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.vertexColors=true;return tiled(c,size)}
 // Beyaz boyalı çam doğrama. Rutubet ve kir odadaki krem ahşapla aynı.
 const joinery=own(kit.cream,2.4),stucco=own(kit.plaster,2.2),wood=own(kit.trim,1.3)
 joinery.color.setHex(0xd9d2ba);joinery.emissiveIntensity=.22
 const brass=kit.brass.clone(),steel=kit.iron.clone();brass.vertexColors=steel.vertexColors=true
 // Sıvalı niş ve dış denizlik
 for(const s of [-1,1])slab(stucco,s*(W/2+.028),cy,BACK/2-.004,.06,H+.12,-BACK,.004)
 slab(stucco,0,high+.028,BACK/2-.004,W+.1,.06,-BACK,.004)
 slab(stucco,0,low-.034,BACK/2-.01,W+.1,.06,-BACK-.02,.004);slab(stucco,0,low+.006,-.27,W,.026,.2,.005,.14)
 // Kasa ve ortadaki sabit dikme
 const f=.052,iw=W-2*f,ih=H-2*f,zf=-.165
 frame(joinery,0,cy,0,iw,ih,[[0,zf-.05],[0,zf+.005],[.014,zf+.005],[.014,zf+.036],[.018,zf+.04],[f,zf+.04],[f,zf-.05]])
 frame(joinery,0,cy,0,W-.004,H-.004,[[-.004,zf+.04],[.004,zf+.05],[.006,zf+.034]])
 slab(joinery,0,cy,zf-.012,.058,ih,.074,.008);slab(joinery,0,cy,zf+.03,.034,ih,.018,.007)
 const glass=pane(k,{lo:[origin.x-half,0,origin.z-half],hi:[origin.x+half,2.65,origin.z+half],body:`
    vec3 room=mix(vec3(.05,.034,.016),vec3(.016,.012,.007),step(.88,h.y))*(.4+.6*smoothstep(0.,.8,h.y));
    // Tavandaki lambanın camda duran sıcak yansıması
    vec3 bulb=vec3(${origin.x.toFixed(3)},2.07,${origin.z.toFixed(3)})-p;float ahead=dot(bulb,R),miss=length(bulb-R*ahead);
    if(ahead>0.)room+=vec3(1.5,.86,.36)*(1.1*smoothstep(.15,.05,miss)+.35*smoothstep(.34,.26,miss)*step(0.,(p+R*ahead).y-2.05)+.05*exp(-miss*3.));
    if(h.y>2.6)room+=vec3(.12,.075,.035)*exp(-length(h.xz-vec2(${origin.x.toFixed(3)},${origin.z.toFixed(3)}))*1.1);`},7)
 let count=0
 // İki kanat, her birinde 3×3 göz. Kayıtlar halıdaki gölgeyle hizalı.
 const xs=[.029,.475,.95,W/2-f],ys=[low+f,1.42,1.96,high-f]
 for(const s of [-1,1]){
  const a=xs[0],b=xs[3],sw=b-a,cx=s*(a+b)/2,e=.046,z=zf+.004
  frame(joinery,cx,cy,z,sw-2*e,ih-2*e,[[0,-.02],[0,.004],[.005,.007],[.010,.013],[.014,.018],[e-.004,.018],[e-.001,.014],[e-.001,-.02]])
  for(const x of [xs[1],xs[2]]){slab(joinery,s*x,cy,z-.002,.026,ih-2*e+.01,.034,.008);slab(joinery,s*x,cy,z+.013,.010,ih-2*e,.013,.003)}
  for(const y of [ys[1],ys[2]]){slab(joinery,cx,y,z-.002,sw-2*e+.01,.026,.034,.008);slab(joinery,cx,y,z+.013,sw-2*e,.010,.013,.003)}
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   const x0=xs[i]+(i?.012:e),x1=xs[i+1]-(i<2?.012:e),y0=ys[j]+(j?.012:e),y1=ys[j+1]-(j<2?.012:e),x=s*(x0+x1)/2,y=(y0+y1)/2
   frame(joinery,x,y,z,x1-x0,y1-y0,[[0,-.019],[-.011,-.007],[0,-.007]])
   glass(x,y,z-.006,x1-x0,y1-y0,count++)
  }
  slab(joinery,cx,ys[0]+.03,z+.024,sw-.02,.022,.018,.006,.3)
  for(const y of [low+.24,high-.24]){for(let i=0;i<3;i++)turn(brass,s*(b+.004),y-.036+i*.0245,z+.022,[[0,0],[.0065,0],[.0072,.001],[.0072,.0225],[.0065,.0235],[0,.0235]],0,0,12);for(const q of [-1,1])knob(brass,s*(b+.004),y+q*.041,z+.022,.0062)}
 }
 // İspanyolet: iki uca süren mil, kızaklar, ortada oval kol
 const x=.012,z=zf+.044
 rod(brass,[[x,low+f+.01,z+.008],[x,high-f-.01,z+.008]],.0052,9)
 for(const y of [low+.1,low+.42,high-.42,high-.1]){slab(brass,x,y,z+.001,.03,.02,.006,.002);disk(brass,x,y,z+.008,.0085,.016)}
 slab(brass,x,cy-.09,z+.006,.03,.12,.02,.006);for(const q of [-1,1])screw(steel,x,cy-.09+q*.048,z+.016,.0045)
 turn(brass,x,cy-.09,z+.016,[[.012,0],[.012,.004],[.0075,.008],[.0068,.02],[0,.022]],pi/2,0,18)
 rod(brass,bend([[x,cy-.09,z+.034],[x+.03,cy-.094,z+.04],[x+.098,cy-.118,z+.036]],.02,5),t=>.006+.0024*Math.sin(t*3),9)
 // İç denizlik ve kademeli pervaz
 slab(joinery,0,low-.004,-.06,W-.004,.03,.15,.004)
 slab(joinery,0,low-.004,.102,W+.27,.034,.215,.012,0,0,0,2);slab(wood,0,low-.036,.085,W+.2,.034,.17,.007)
 for(const s of [-1,1])slab(wood,s*(W/2+.02),low-.09,.05,.05,.09,.1,.012)
 frame(joinery,0,cy+.004,0,W,H-.008,[[-.008,-.012],[-.008,.012],[-.002,.018],[.05,.018],[.056,.027],[.066,.034],[.086,.034],[.092,.028],[.092,0]],[1,1,0,1])
 settle({cell:.014,reach:.14,low:.3,floor:-9})

 // Dışarısı: arka yüze oturan tek levha. Her katman kendi uzaklığında, bakışla kayar:
 // revirdeki aynı gece, iki sıra ağaç, aralarında sis, bulutun ardında ay.
 const far={value:null},vista=nightVista({far,twigs:kit.night,base:[origin.x-half,origin.z]})
 vista.userData.mains=false;kit.noShadow.add(vista)
 kit.add(new T.PlaneGeometry(W+.1,H+.1),vista,0,cy,BACK+.01)
 // Cama dayanan gerçek dallar: en öndeki kayma onlardan gelir.
 const twig=new T.MeshBasicMaterial({color:0x04070a});twig.userData.mains=false;kit.noShadow.add(twig)
 const limb=(x,y,z,dx,dy,r,n)=>{
  const path=smooth([[x,y,z],[x+dx*.35,y+dy*.3+.02,z+.02],[x+dx*.7,y+dy*.75,z-.01],[x+dx,y+dy,z+.015]],10)
  k.add(sweep(path,t=>r*(1-.72*t),6,{cap:false}),twig,0,0,0)
  if(n)for(let i=0;i<3;i++){const c=path[3+i*2],a=Math.atan2(dy,dx)+(i%2?1:-1)*(.5+k.rnd()*.6),l=Math.hypot(dx,dy)*(.35+k.rnd()*.3);limb(c.x,c.y,c.z,Math.cos(a)*l,Math.sin(a)*l,r*.5,n-1)}
 }
 limb(1.5,1.12,-.28,-1.05,.62,.017,3);limb(-1.5,2.2,-.27,.92,-.36,.014,3);limb(.35,2.52,-.29,-.4,-.62,.010,2)
 kit.vine(1.42,2.44,-.235,-.22,-1.2,.02,.008);kit.vine(-1.4,2.42,-.23,.5,-.42,.02,.007)
 return {far,material:vista}
}
