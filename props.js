import * as T from 'three'

// Olayların geride bıraktığı ve gösterdiği küçük şeyler: camdaki karartılar, avuç izi,
// ıslak ayak izleri, top, başka bir tabloya geçen kadın. Hepsi baştan sahnededir.
const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.anisotropy=8;return t}

// ── Buzlu cam kapı ────────────────────────────────────────────────────────────────
// Arkasında duranların gölgesi camın kendi gölgelendiricisinde çizilir: cama yaklaşan
// karartı koyulaşır ve kenarı keskinleşir. fig: x, boy, bulanıklık, koyuluk. Yedinci,
// elinde kancasıyla Bahçıvan'dır (gardener.js).
export function glassShadows(leaves){
 const fig=Array.from({length:7},()=>new T.Vector4(0,1.7,.2,0)),palm=Array.from({length:4},()=>new T.Vector4(0,1.3,0,0))
 const kanca={value:0},uniforms={fig:{value:fig},palm:{value:palm},kanca}
 for(const leaf of leaves)leaf.traverse(o=>{
  const m=o.material
  if(!m?.isShaderMaterial||!m.uniforms.rest)return
  Object.assign(m.uniforms,uniforms)
  m.fragmentShader=`uniform vec4 fig[7],palm[4];uniform float kanca;
   float cap(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
   float melt(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
   float someone(vec2 p,float h){
    p.y*=1.72/h;
    float head=length((p-vec2(0.,1.585))*vec2(1.22,1.))-.125;
    float d=melt(head,cap(p,vec2(0.,1.36),vec2(0.,1.46),.055),.05);
    d=melt(d,cap(p,vec2(-.14,1.31),vec2(.14,1.31),.075),.09);
    d=melt(d,cap(p,vec2(0.,.95),vec2(0.,1.22),.175),.1);
    d=melt(d,cap(p,vec2(-.215,1.27),vec2(-.235,.78),.052),.09);d=melt(d,cap(p,vec2(.215,1.27),vec2(.235,.78),.052),.09);
    d=melt(d,cap(p,vec2(-.07,.9),vec2(-.085,0.),.08),.08);d=melt(d,cap(p,vec2(.07,.9),vec2(.085,0.),.08),.08);
    return d;
   }
   // Geniş omuz, kalkık sağ kol ve ucunda kıvrılan kanca
   float keeper(vec2 p,float h){
    float d=someone(p,h);p.y*=1.72/h;
    d=melt(d,cap(p,vec2(-.2,1.3),vec2(.2,1.3),.1),.08);
    // kanca 0: kol kalkık. 1: kol yanına inmiş, kancanın ucu yere bakar.
    vec2 elbow=mix(vec2(-.35,1.12),vec2(-.29,1.04),kanca),fist=mix(vec2(-.33,1.4),vec2(-.3,.8),kanca),neck=mix(vec2(-.325,1.66),vec2(-.31,.56),kanca);
    d=melt(d,cap(p,vec2(-.22,1.3),elbow,.055),.06);d=melt(d,cap(p,elbow,fist,.045),.05);
    d=min(d,cap(p,fist,neck,.014));vec2 bow=neck+mix(vec2(.055,.1),vec2(-.055,-.1),kanca);d=min(d,cap(p,neck,bow,.022));
    return min(d,cap(p,bow,bow+mix(vec2(.085,-.025),vec2(-.085,.025),kanca),.013));
   }
   float handAt(vec2 p){
    float d=length(p*vec2(1.,.9))-.042;
    for(int i=0;i<4;i++){float a=(float(i)-1.5)*.2;d=min(d,cap(p,vec2(sin(a)*.04,.03),vec2(sin(a)*.115,cos(a)*(i==0||i==3?.088:.106)),.0095));}
    return min(d,cap(p,vec2(-.03,-.01),vec2(-.078,.032),.011));
   }\n`+m.fragmentShader.replace(/\}\s*$/,`
   float dim=1.;
   for(int i=0;i<6;i++)if(fig[i].w>.002)dim*=1.-fig[i].w*smoothstep(fig[i].z,-fig[i].z*.6,someone(v-vec2(fig[i].x,0.),fig[i].y));
   if(fig[6].w>.002)dim*=1.-fig[6].w*smoothstep(fig[6].z,-fig[6].z*.6,keeper(v-vec2(fig[6].x,0.),fig[6].y));
   for(int i=0;i<4;i++)if(palm[i].w>.002)dim*=1.-palm[i].w*smoothstep(.007,-.004,handAt((v-palm[i].xy)*vec2(palm[i].z<0.?-1.:1.,1.)));
   gl_FragColor.rgb*=dim;}`)
  m.needsUpdate=true
 })
 return {fig,palm,kanca,clear(){for(const f of fig)f.w=0;for(const p of palm)p.w=0}}
}

export function props({scene,layout,parts,cut}){
 const wetMat=(map,opacity)=>{
  const m=new T.MeshStandardMaterial({color:0x0b0c0a,roughness:.12,metalness:0,alphaMap:map,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});return m}
 const mesh=(g,m)=>{const o=new T.Mesh(g,m);o.visible=false;o.receiveShadow=true;scene.add(o);return o}

 // Çıplak ayak izi: topuk, dış kenar, taban, beş parmak
 const sole=canvas(128,256,(c,w,h)=>{
  c.fillStyle='#000';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.filter='blur(2.5px)'
  const o=(x,y,a,b,r=0)=>{c.beginPath();c.ellipse(x,y,a,b,r,0,7);c.fill()}
  o(66,212,21,27);o(78,160,13,42,-.08);o(62,98,31,29,.2)
  o(38,48,12,16,-.1);o(60,40,7.5,10);o(76,45,7,9);o(90,54,6.5,8);o(101,66,6,7)
  c.filter='none';c.globalCompositeOperation='destination-out'
  let s=11;const r=()=>(s=s*16807%2147483647)/2147483647
  for(let i=0;i<260;i++){c.globalAlpha=r()*.35;c.beginPath();c.arc(r()*w,r()*h,1+r()*5,0,7);c.fill()}
 })
 // Tablodan inen kadının izleri su değil, kurumamış yağlıboya: elbisesinin mavisi.
 const paint=new T.MeshStandardMaterial({color:0x163f54,roughness:.26,alphaMap:sole,transparent:true,opacity:.86,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
 const feet=[],footGeo=new T.PlaneGeometry(.105,.235).rotateX(-Math.PI/2),footMat=wetMat(sole,.62)
 for(let i=0;i<22;i++){const o=mesh(footGeo,footMat);o.name='Islak iz';feet.push(o)}
 let used=0
 // path: [x,z] noktaları boyunca sağ-sol adımlar; y basamak yüksekliği olabilir.
 function footprint(x,z,yaw,left,{painted=false}={}){
  const o=feet[used++%feet.length],y=0;o.material=painted?paint:footMat;o.position.set(x+Math.cos(yaw)*(left?-.07:.07),y+.0075+.0004*(used%7),z-Math.sin(yaw)*(left?-.07:.07))
  o.rotation.set(0,yaw+(left?.09:-.09),0);o.scale.x=left?-1:1;o.visible=true;return o
 }

 // Avuç izi: buğulu camda ıslak el, parmak uçlarından inen damlalar
 const hand=canvas(256,384,(c,w,h)=>{
  c.fillStyle='#000';c.fillRect(0,0,w,h);c.strokeStyle=c.fillStyle='#fff';c.lineCap='round';c.filter='blur(2px)'
  // Avuç: parmak dibi yastıkları, başparmak tümseği, topuk; aralarında cama değmeyen çukur
  const pad=(x,y,a,b,r,o=1)=>{c.globalAlpha=o;c.beginPath();c.ellipse(x,y,a,b,r,0,7);c.fill()}
  pad(128,142,50,20,.16,.95);pad(94,186,23,42,-.32,.9);pad(158,186,24,44,.2,.85);pad(126,220,40,17,.05,.7);pad(126,180,30,34,0,.3)
  c.globalAlpha=1
  for(const [a,b,x,y,l] of [[88,128,60,52,19],[114,118,104,24,20],[140,120,150,28,19],[164,134,192,64,16],[82,196,26,152,21]]){
   // Üç boğum, aralarında ince boşluk
   for(const [p,q,o] of [[.06,.3,.8],[.42,.62,.85],[.78,1,1]]){c.globalAlpha=o;c.lineWidth=l*(1.05-.12*p);c.beginPath();c.moveTo(a+(x-a)*p,b+(y-b)*p);c.lineTo(a+(x-a)*q,b+(y-b)*q);c.stroke()}
  }
  // Kayan elin bıraktığı aşağı doğru silik iz ve akan damlalar
  const g=c.createLinearGradient(0,200,0,330);g.addColorStop(0,'#ffffff70');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.globalAlpha=.8
  for(const [x,u] of [[78,26],[118,34],[160,30]])c.fillRect(x-u/2,190,u,140)
  c.fillStyle='#fff'
  for(const [x,y,l,t] of [[60,60,150,2.6],[104,34,92,2.2],[151,40,212,3],[130,226,140,3.6],[96,222,74,2.4]]){c.lineWidth=t;c.globalAlpha=.75;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+3,y+l*.3,x-4,y+l*.6,x+1,y+l);c.stroke();c.beginPath();c.arc(x+1,y+l,t*1.25,0,7);c.fill()}
  // Ter ve kir tanesi: baskı düz beyaz değil
  c.filter='none';c.globalCompositeOperation='destination-out';let s=29;const r=()=>(s=s*16807%2147483647)/2147483647
  for(let i=0;i<2600;i++){c.globalAlpha=r()*.4;c.beginPath();c.arc(r()*w,r()*h,.6+r()*2.4,0,7);c.fill()}
 })
 const palms=[0,1,2].map(()=>{
  const m=new T.MeshStandardMaterial({color:0x5d6963,roughness:.45,emissive:0x4c5a54,emissiveIntensity:.12,alphaMap:hand,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide})
  const o=mesh(new T.PlaneGeometry(.17,.255),m);o.renderOrder=3;o.name='Avuç izi';return o})
 let palmUsed=0
 function palm(x,y,z,yaw,{mirror=false,opacity=.62}={}){
  const o=palms[palmUsed++%palms.length];o.position.set(x,y,z);o.rotation.set(0,yaw,(mirror?-1:1)*.14);o.scale.x=mirror?-1:1
  o.material.opacity=opacity;o.visible=true;return o
 }

 // Bahçıvan'ın seraya astığı iş lambası: emaye şapka, çıplak ampul, çatıya giden kablo. Işığını olay verir (gardener.js).
 const lamp=(()=>{
  const group=new T.Group(),enamel=new T.MeshStandardMaterial({color:0x2a3228,roughness:.55,metalness:.1,side:T.DoubleSide}),cord=new T.MeshStandardMaterial({color:0x0c0b0a,roughness:.8}),hot=new T.MeshBasicMaterial({color:0})
  hot.userData.mains=false
  const put=(g,m,y)=>{const o=new T.Mesh(g,m);o.position.y=y;group.add(o);return o}
  put(new T.LatheGeometry([[.024,.15],[.034,.13],[.036,.085],[.07,.062],[.125,.012],[.146,-.03],[.15,-.034]].map(p=>new T.Vector2(...p)),40),enamel,0)
  put(new T.CylinderGeometry(.02,.024,.05,20),cord,.165);put(new T.CylinderGeometry(.0045,.0045,1.85,8),cord,1.1);put(new T.SphereGeometry(.031,20,14),hot,.012)
  group.name='İş lambası';group.visible=false;scene.add(group)
  // level 0-1: ampulün parlaklığı
  return {group,at(x,y,z){group.position.set(x,y,z)},on(v){group.visible=v>=0;hot.color.setRGB(2.8,1.3,.42).multiplyScalar(Math.max(0,v))}}
 })()

 // Kırmızı lastik top. Merdivenden iner, dibinde kalır.
 const rubber=canvas(256,128,(c,w,h)=>{
  c.fillStyle='#7d1f17';c.fillRect(0,0,w,h);c.fillStyle='#c9b48a';c.fillRect(0,54,w,20);c.fillStyle='#2f4b52';c.fillRect(0,60,w,8)
  let s=5;const r=()=>(s=s*16807%2147483647)/2147483647
  for(let i=0;i<900;i++){c.fillStyle=i%2?'#1a0d0a30':'#d9b79a18';c.fillRect(r()*w,r()*h,1+r()*7,1+r()*2)}
 });rubber.colorSpace=T.SRGBColorSpace
 const ball=mesh(new T.SphereGeometry(.105,40,28),new T.MeshStandardMaterial({map:rubber,roughness:.55}));ball.castShadow=true;ball.name='Top'

 // Karanlık camın önündeki karartı (B4 penceresi)
 const shade=cut(1.72,{dark:true});scene.add(shade.mesh);shade.mesh.renderOrder=1

 // Kadın başka tabloda: bankın arkasına çömelmiş, sırtlığın üstünden yalnız başı görünür.
 // Boyası o tablonun gölge ve ışık renginden, göz çukurları boş. Resmin üstüne konmuş gibi değil,
 // hep oradaymış ama kimse fark etmemiş gibi durmalı.
 // x: yatay yer, rail: sırtlığın sol ve sağ uçtaki yüksekliği, size: ölçek, dark/light: palet
 const HIDE={
  1950:{x:.765,rail:[.352,.375],size:.72,dark:[.012,.011,.005],light:[.42,.30,.13],glow:.15,face:[.854,.644],off:-.0605},
  1970:{x:.845,rail:[.318,.335],size:.86,dark:[.018,.010,.004],light:[.50,.30,.10],glow:.26,face:[.862,.651],off:-.0855},
  1990:{x:.835,rail:[.312,.318],size:.84,dark:[.035,.045,.032],light:[.36,.40,.30],glow:.26,face:[.862,.651],off:-.0855},
  2010:{x:.845,rail:[.235,.27],size:.62,dark:[.010,.010,.004],light:[.26,.22,.10],glow:.26,face:[.862,.651],off:-.0855}
 }
 const source=parts.portrait.canvas
 const under=new T.TextureLoader().load(window.embedded?.['portre-zemin.jpg']||'/portre-zemin.jpg')
 const guests=layout.paintings.map(p=>{
  const h=HIDE[p.era],[x,z]=p.at,nx=p.stand[0]-x,nz=p.stand[1]-z,l=Math.hypot(nx,nz)
  const m=new T.MeshStandardMaterial({map:source.map,color:0xdcd4c5,roughness:.78,transparent:true,depthWrite:false,emissive:0xffffff,emissiveIntensity:h.glow})
  const v=a=>'vec3('+a.map(n=>n.toFixed(4)).join()+')'
  m.onBeforeCompile=sh=>{
   sh.uniforms.under={value:under}
   sh.fragmentShader='uniform sampler2D under;float grainy(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}\n'+sh.fragmentShader.replace('#include <map_fragment>',`
    vec2 t=vec2(vMapUv.x,1.-vMapUv.y);
    float rail=mix(${h.rail[0].toFixed(4)},${h.rail[1].toFixed(4)},t.x);
    // Fırça kenarı: çizgi değil, bir iki milim oynayan bir sınır.
    float rough=(grainy(floor(t*vec2(240.,180.)))-.5)*.006;
    vec2 s=vec2(247.,206.)+(t-vec2(${h.x.toFixed(4)},rail))*vec2(724.,543.)/${h.size.toFixed(3)};
    vec2 q=vec2(s.x,624.-s.y)/vec2(471.,624.);
    float cut=smoothstep(.25,.8,texture2D(under,vec2(.5+q.x*.5,q.y),1.2).g);
    vec3 paint=texture2D(map,q,1.1).rgb;
    float lum=dot(paint,vec3(.35,.5,.15));
    float eyes=max(smoothstep(1.2,.35,length((s-vec2(233.,148.))/vec2(10.,7.5))),smoothstep(1.2,.35,length((s-vec2(262.6,142.5))/vec2(9.,7.5))));
    vec3 tone=mix(${v(h.dark)},${v(h.light)},smoothstep(.0,.62,pow(lum,.8)))*(.86+.28*grainy(floor(t*vec2(330.,250.))));
    tone=mix(tone,paint*.6,.16)*(1.-.93*eyes);
    // Sırtlığın dibinde gölge
    tone*=.45+.55*smoothstep(.0,.05,rail-t.y);
    diffuseColor*=vec4(tone,cut*smoothstep(-.002,.004,rail-t.y+rough)*.94);`)
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=diffuseColor.rgb;')
  }
  m.customProgramCacheKey=()=>'misafir'+p.era
  const o=mesh(new T.PlaneGeometry(...h.face),m);o.name='Tablodaki kadın '+p.key
  o.position.set(x+nx/l*h.off,1.45,z+nz/l*h.off)
  o.rotation.y=Math.atan2(nx,nz);return {key:p.key,mesh:o,at:p.at,stand:p.stand}
 })
 return {footprint,feet,palm,palms,lamp,ball,shade,guests}
}
