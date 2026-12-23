import * as T from 'three'

const pi=Math.PI

// Revirin doğu duvarındaki boşluk. layout.js duvarı burada keser.
export const BAY={axis:'x',at:10,from:-3.961,to:-2.001,low:1.36,high:2.66}

// Yerel eksen: x duvar boyunca, z odaya doğru. Boşluğun arkası dışarıdır.
export function bayWindow(k){
 const {slab,frame,rod,bend,turn,disk,ring,screw,knob,place,rustRun,joinery,steel,iron2,brass}=k
 const W=BAY.to-BAY.from,H=BAY.high-BAY.low,cy=(BAY.low+BAY.high)/2,back=-.36
 // Sıvalı niş. Duvar 10 cm, taşıyıcı kesit dışarı doğru sürüyor.
 const plaster=k.render
 for(const s of [-1,1])slab(plaster,s*(W/2+.022),cy,back/2-.004,.06,H+.12,-back,.004)
 slab(plaster,0,BAY.high+.022,back/2-.004,W+.1,.06,-back,.004)
 slab(plaster,0,BAY.low-.034,back/2-.02,W+.1,.06,-back-.04,.004)
 // Dış denizlik su akıtacak kadar eğimli, önü damlalıklı.
 slab(plaster,0,BAY.low-.004,-.345,W+.06,.03,.25,.006,.16)
 slab(plaster,0,BAY.low-.034,-.462,W+.06,.035,.022,.005,.16)
 // Kasa: içinde kanadın oturduğu lamba.
 const f=.05,w=W-.02-2*f,h=H-.014-2*f,x0=w/2,low=cy-h/2+.004,high=low+h,mid=(low+high)/2
 frame(joinery,0,mid,0,w,h,[[0,-.205],[0,-.150],[.013,-.150],[.013,-.118],[.017,-.114],[f,-.114],[f,-.205]])
 // Kasa ile sıva arasındaki çatlak macun dolgu.
 frame(joinery,0,mid,0,w+2*f-.004,h+2*f-.004,[[-.004,-.115],[.010,-.106],[.012,-.12]])
 const beam=low+.80,lift=.052
 slab(joinery,0,beam,-.158,w,lift,.088,.006);slab(joinery,0,beam-.008,-.108,w,.022,.018,.006)
 const glass=pane(k)
 let count=0
 // Kanat: kasa kayıtları, iç yüzde kordon, dışta macun. Orijin menteşe ekseninde, kanat -x yönünde.
 function sash(sw,sh,rows,dir){
  const s=.052,cx=-dir*sw/2,iw=sw-2*s,ih=sh-2*s
  frame(joinery,cx,sh/2,0,iw,ih,[[0,-.018],[0,.004],[.005,.007],[.010,.013],[.014,.0175],[s-.004,.0175],[s,.014],[s,-.018]])
  for(let i=1;i<rows;i++){
   const y=s+ih*i/rows
   slab(joinery,cx,y,-.001,iw+.01,.024,.030,.007);slab(joinery,cx,y,.012,iw+.004,.009,.012,.003)
  }
  for(let i=0;i<rows;i++){
   const a=s+ih*i/rows+(i?.012:0),b=s+ih*(i+1)/rows-(i<rows-1?.012:0),pw=iw,ph=b-a,y=(a+b)/2
   frame(joinery,cx,y,0,pw,ph,[[0,-.0175],[-.0115,-.0065],[0,-.0065]])
   glass(cx,y,-.0055,pw,ph,count++)
  }
  // Suyu cam dibinden uzaklaştıran damlalık.
  slab(joinery,cx,.026,-.026,sw-.02,.022,.022,.006,-.3)
 }
 const sh=beam-lift/2-low-.006,sw=x0-.003
 function hinges(dir,sh){
  for(const y of [.10,sh-.10]){
   for(const e of [-1,1])disk(steel,0,y+e*.0185,.022,.0068,.035,0,0,12)
   for(const e of [-1,1])knob(steel,0,y+e*.039,.022,.0058)
   slab(steel,-dir*.016,y,.0185,.026,.07,.003,.001);for(const e of [-1,1])screw(steel,-dir*.018,y+e*.022,.020,.004)
  }
 }
 // Sol kanat kapalı. Sağ kanat dalın ittiği kadar aralık kalmış.
 place(-x0+.001,-.134,0,()=>{sash(sw,sh,2,-1);hinges(-1,sh)},low+.003)
 place(x0-.001,-.134,.15,()=>{
  sash(sw,sh,2,1);hinges(1,sh)
  // İspanyolet: dilli kutu, iki yöne uzanan mil, kızaklar ve kol.
  const x=-sw+.027
  slab(joinery,x-.022,sh/2,.020,.036,sh-.006,.009,.004)
  rod(steel,[[x+.004,.012,.030],[x+.004,sh-.010,.030]],.0052,9)
  for(const y of [.05,.24,sh-.24,sh-.05]){slab(steel,x+.004,y,.0215,.030,.018,.006,.002);ring(steel,x+.004,y,.030,.0075,.0022,pi/2,14)}
  slab(steel,x+.004,sh*.47,.029,.030,.105,.022,.005)
  for(const e of [-1,1])screw(brass,x+.004,sh*.47+e*.040,.040,.0045)
  turn(brass,x+.004,sh*.47,.040,[[.013,0],[.013,.004],[.008,.008],[.007,.022],[0,.024]],pi/2,0,16)
  rod(brass,bend([[x+.004,sh*.47,.060],[x+.03,sh*.47-.004,.066],[x+.105,sh*.47-.03,.060]],.02,5),t=>.0062+.0022*Math.sin(t*3),9)
 },low+.003)
 for(const y of [low+.012,beam-lift/2-.010])slab(steel,.012,y,-.106,.03,.020,.014,.002)
 // Vasistas: üstte iki ayrı alçak kanat, altından menteşeli, zincirli mandal.
 const uh=high-beam-lift/2-.006
 for(const s of [-1,1])place(s*(x0-.001),-.134,0,()=>{
  sash(sw,uh,1,s)
  for(const e of [.2,.8])slab(steel,-s*sw*e,.004,.018,.06,.014,.005,.002)
  const c=-s*sw/2
  slab(brass,c,uh-.024,.022,.05,.022,.007,.002);knob(brass,c,uh-.024,.034,.0085)
 },beam+lift/2+.003)
 slab(joinery,0,(beam+high)/2,-.140,.05,high-beam,.06,.006)
 // İç denizlik ve pervaz. Pervaz denizliğin üstünde biter.
 const y=BAY.low+.004
 slab(joinery,0,y,-.030,W-.004,.034,.18,.004);slab(joinery,0,y,.032,W+.24,.034,.082,.013,0,0,0,2)
 slab(joinery,0,y-.032,.010,W+.17,.034,.020,.007)
 frame(joinery,0,cy+.0105,0,W,H-.021,[[-.010,-.012],[-.010,.012],[-.004,.018],[.044,.018],[.050,.026],[.058,.031],[.074,.031],[.079,.026],[.079,0]],[1,1,0,1])
 for(const s of [-1,1])slab(joinery,s*(W/2+.036),y+.048,.017,.094,.064,.036,.005)
 for(const s of [-1,1])rustRun(s*(W/2+.03),1.13,.0036,.13,.36)
 // Dışarıdaki lama ve yuvarlak demir parmaklık.
 for(const q of [.17,.87])slab(iron2,0,BAY.low+q*H,-.312,W+.04,.032,.006,.001)
 for(let i=-3;i<=3;i++)rod(iron2,[[i*.262,BAY.low-.01,-.302],[i*.262,BAY.high+.02,-.302]],.0078,8,{cap:false})
 // Kırık camı tutan sararmış bant.
 const tape=k.mat(0x8f7a48,.8,{vertexColors:true}),px=-x0+.052+.40,py=low+.28
 for(const [a,b,r,l] of [[-.02,.055,.62,.30],[.06,-.03,-.41,.26]])slab(tape,px+a,py+b,-.1375,l,.026,.0008,.0003,0,0,r)
 night(k,low)
}

// Kirli cam: kenarda birikmiş toz, yağmur izi, buğu ve odanın ışıklarının yansıması.
// Ortam haritası yerine oda kutusu kullanılıyor; flüoresanlar kamerayla doğru yerde kayar.
// room: yansıyan odanın kutusu ve o yöndeki rengi hesaplayan parça (B4'ün penceresi de kullanır).
const WARD={lo:[4.06,0,-5.06],hi:[10,3,3],body:`
    vec3 room=mix(vec3(.021,.027,.024),vec3(.0065,.0105,.0105),step(1.32,h.y));
    room*=.35+.65*smoothstep(0.,.9,h.y);
    if(h.y>2.97){
     room=vec3(.02,.022,.018)+vec3(.16,.19,.16)*exp(-length((h.xz-vec2(7.2,-1.2))*vec2(.8,1.1)));
     room+=vec3(.9,1.2,1.1)*(bar(h.xz-vec2(7.23,-1.47),vec2(.76,.085),.0011)+.55*bar(h.xz-vec2(6.351,1.46),vec2(.61,.085),.0011));
    }
    if(h.z>2.9)room+=vec3(1.2,.72,.3)*bar(vec2(h.x-6.8,h.y-1.97),vec2(.42,.03),.003)+vec3(.09,.055,.024)*exp(-length(h.xy-vec2(6.7,1.7))*1.3);
    if(h.x<4.2)room+=vec3(.07,.042,.018)*bar(vec2(h.z-1.5,h.y-1.),vec2(.5,1.),.03);`}
export function pane(k,{lo,hi,body}=WARD,broken=0){
 const {texture,rnd}=k,v3=a=>`vec3(${a.map(v=>v.toFixed(3)).join()})`
 const dirt=texture(512,512,(c,w,h)=>{
  c.fillStyle='#000';c.fillRect(0,0,w,h)
  c.globalCompositeOperation='lighter'
  const dot=(x,y,r,col,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
  // Kırmızı: toz ve kir. Yeşil: su damlası. Mavi: buğu.
  for(let i=0;i<260;i++)dot(rnd()*w,rnd()*h,6+rnd()*52,'255,0,0',.05+rnd()*.08)
  for(let i=0;i<60;i++){
   const x=rnd()*w,y=rnd()*h*.8,l=50+rnd()*300
   c.fillStyle=`rgba(200,0,0,${.05+rnd()*.13})`;c.fillRect(x,y,1+rnd()*3,l)
  }
  for(let i=0;i<46;i++){
   let x=rnd()*w,y=rnd()*h*.75
   c.strokeStyle=`rgba(0,220,0,${.4+rnd()*.5})`;c.lineWidth=1.2+rnd()*2.2;c.beginPath();c.moveTo(x,y)
   for(let j=0;j<4+rnd()*16;j++){x+=(rnd()-.5)*4;y+=6+rnd()*9;c.lineTo(x,y)}
   c.stroke();dot(x,y,3+rnd()*4,'0,255,0',1)
  }
  for(let i=0;i<900;i++)dot(rnd()*w,rnd()*h,1+rnd()**3*5,'0,255,0',.5+rnd()*.5)
  for(let i=0;i<120;i++)dot(rnd()*w,h-rnd()**2*h*.45,30+rnd()*50,'0,0,255',.1+rnd()*.1)
 })
 dirt.colorSpace=T.NoColorSpace
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  uniforms:{dirt:{value:dirt}},
  vertexShader:`attribute vec3 color;varying vec2 v,q;varying vec3 p,n;varying float crack;
   void main(){v=uv;q=color.xy;crack=color.z;p=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v,q;varying vec3 p,n;varying float crack;uniform sampler2D dirt;
   float bar(vec2 a,vec2 half_,float soft){vec2 d=max(abs(a)-half_,0.);return exp(-dot(d,d)/soft);}
   void main(){
    vec4 m=texture2D(dirt,v);
    // q: camın içindeki 0..1 yer. Köşelerde silinmeyen kir halkası.
    vec2 e=min(q,1.-q);
    float rim=exp(-e.x*17.)+exp(-(1.-q.y)*21.)+1.35*exp(-q.y*11.);
    float dust=clamp(m.r*.62+rim*(.25+.8*m.r),0.,.86);
    float fog=m.b*smoothstep(.62,0.,q.y);
    vec2 slope=vec2(dFdx(m.g),dFdy(m.g));
    vec3 V=normalize(p-cameraPosition),N=normalize(n);
    if(dot(V,N)>0.)N=-N;
    N=normalize(N+.35*vec3(0.,slope.y,slope.x)+vec3(0.,.004*sin(p.y*31.+p.z*9.),.004*sin(p.z*23.)));
    vec3 R=reflect(V,N);
    // Oda kutusunda ışının vardığı nokta.
    vec3 lo=${v3(lo)},hi=${v3(hi)};
    vec3 t=(mix(lo,hi,step(0.,R))-p)/R;
    float d=min(t.x,min(t.y,t.z));
    if(d<0.)d=0.;
    vec3 h=p+R*d;
    ${body}
    float f=.045+.955*pow(1.-clamp(-dot(V,N),0.,1.),5.);
    vec3 col=room*f*1.5;
    vec3 lit=vec3(.030,.037,.033);
    col+=lit*(dust*.55+fog*.5);
    col+=vec3(.05,.062,.058)*max(0.,-slope.y*2.+slope.x)*m.g;
    float a=clamp(dust*.62+fog*.55+f*.7+m.g*.10,0.,.95);
    if(crack>.5){
     // Darbe noktasından dağılan ince çatlaklar.
     vec2 c=(q-vec2(.43,.47))*vec2(1.7,1.);
     // Çizgi bir pikselden ince olunca noktalara bölünmesin.
     float A=atan(c.y,c.x),L=length(c),line=0.,px=.7*max(length(dFdx(c)),length(dFdy(c))),thin=min(1.,.0022/px);
     for(int i=0;i<9;i++){
      float b=float(i)*.698+.35*sin(float(i)*12.9),w=A-b-.16*sin(L*9.+float(i)*4.);
      w=abs(atan(sin(w),cos(w)))*L;
      line=max(line,smoothstep(.0016+px,px*.5,w)*smoothstep(.5+.45*sin(float(i)*7.),.1,L));
     }
     line=max(line,smoothstep(.0016+px,px*.5,abs(L-.075-.018*sin(A*5.)))*step(.2,sin(A*3.+1.)));
     line*=.35+.65*thin;
     col+=vec3(.05,.07,.066)*line;a=max(a,line*.35);
    }
    gl_FragColor=vec4(col,a);
   }`})
 k.noShadow.add(material)
 return (x,y,z,w,h,i)=>{
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv,n=g.attributes.normal,o=rnd(),q=rnd()
  const local=new Float32Array(12),tx=(rnd()-.5)*.022,ty=(rnd()-.5)*.03
  for(let j=0;j<4;j++){
   const a=uv.getX(j),b=uv.getY(j)
   local.set([a,b,i===broken?1:0],j*3)
   uv.setXY(j,a*w/.9+o,b*h/.9+q);n.setXYZ(j,tx,ty,1)
  }
  g.setAttribute('color',new T.BufferAttribute(local,3))
  k.add(g,material,x,y,z)
 }
}

// Camın arkasındaki gece: uzak ağaç hattı ve tek lamba, sis, yakında gerçek dallar.
function night(k,low){
 const {add,texture,rnd,sweep,smooth}=k
 function branch(c,x,y,a,l,w,n){
  if(n<0||l<3)return
  const u=x+Math.cos(a)*l,v=y+Math.sin(a)*l
  c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+u)/2+(rnd()-.5)*l*.3,(y+v)/2+(rnd()-.5)*l*.3,u,v);c.stroke()
  const kids=n>4?2:3
  for(let i=0;i<kids;i++)branch(c,u,v,a+(rnd()-.5)*1.45,l*(.62+rnd()*.24),w*.66,n-1)
 }
 const far=texture(2048,1024,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  for(const [t,col] of [[0,'#0b1420'],[.42,'#152634'],[.66,'#2a4149'],[.73,'#34494c'],[.8,'#1c2a2c'],[1,'#070b0c']])g.addColorStop(t,col)
  c.fillStyle=g;c.fillRect(0,0,w,h);c.lineCap='round'
  for(let i=0;i<70;i++){
   const x=rnd()*w,y=h*(.05+rnd()*.5),r=70+rnd()*230,q=c.createRadialGradient(x,y,0,x,y,r)
   q.addColorStop(0,'#5b767d1a');q.addColorStop(1,'#5b767d00');c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r)
  }
  // Üç sıra ağaç; her sıranın önünden sis geçer.
  for(const [base,size,tone,blur,n] of [[.745,46,'#24383e',3,26],[.77,78,'#17272c',1.8,17],[.82,128,'#0b1519',.8,9]]){
   const row=texture(w,h,q=>{
    q.strokeStyle=tone;q.lineCap='round'
    for(let i=0;i<n;i++){
     const x=(i+.2+rnd()*.7)*w/n
     if(Math.abs(x-w*.565)<size*.8)continue
     branch(q,x,h*(base+.02),-pi/2+(rnd()-.5)*.24,size*(.7+rnd()*.6),size*.11,6)
    }
   })
   c.filter=`blur(${blur}px)`;c.drawImage(row.image,0,0);c.filter='none'
   const q=c.createLinearGradient(0,h*(base-.13),0,h*(base+.09))
   q.addColorStop(0,'#3f585c00');q.addColorStop(.6,'#4a62645e');q.addColorStop(1,'#2a3b3d40');c.fillStyle=q;c.fillRect(0,h*(base-.13),w,h*.22)
  }
  // Bahçenin ucunda yanan tek lamba.
  const lx=w*.565,ly=h*.655
  c.fillStyle='#0a1214';c.fillRect(lx-1.5,ly,3,h*.13)
  for(const [r,a] of [[190,'2e'],[74,'5c'],[24,'b8']]){
   const q=c.createRadialGradient(lx,ly,0,lx,ly,r)
   q.addColorStop(0,'#e0b070'+a);q.addColorStop(.4,'#b8884a'+a.replace(/./,m=>Math.max(0,parseInt(m,16)-2).toString(16)));q.addColorStop(1,'#6a5a3a00')
   c.fillStyle=q;c.fillRect(lx-r,ly-r,2*r,2*r)
  }
  c.fillStyle='#fff0c8';c.beginPath();c.ellipse(lx,ly,3.4,5,0,0,7);c.fill()
 })
 k.panorama=far // B4'ün penceresi aynı geceye bakar
 const basic=(o)=>{const m=new T.MeshBasicMaterial(o);m.userData.cell='D';k.noShadow.add(m);return m}
 const sky=basic({map:far,side:T.DoubleSide,color:new T.Color(.62,.72,.78)})
 // Yarım silindir. Kuzey ucu atölyenin dış köşesinden önce biter.
 const R=7.2,g=new T.PlaneGeometry(1,1,40,1),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const a=-1.44+(p.getX(i)+.5)*3.0
  p.setXYZ(i,R*Math.sin(a),p.getY(i)>0?12.4:-2.2,-.36-R*Math.cos(a))
 }
 add(g,sky,0,0,0)
 // Yan kanadın karanlık cephesi: odanın dışındaki boşluğu kapatır.
 const facade=basic({color:0x040708,side:T.DoubleSide})
 add(new T.PlaneGeometry(2.2,9),facade,-2.12,3.2,-1.44,0,pi/2)
 const mist=basic({transparent:true,depthWrite:false,side:T.DoubleSide,color:new T.Color(.5,.62,.66),map:texture(512,256,(c,w,h)=>{
  for(let i=0;i<60;i++){
   const x=80+rnd()*(w-160),y=h*(.55+rnd()*.3),r=40+rnd()*60,q=c.createRadialGradient(x,y,0,x,y,r)
   q.addColorStop(0,'#5f7b7e20');q.addColorStop(1,'#5f7b7e00');c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r)
  }
 })})
 for(const [x,z] of [[.8,-4.6],[-.6,-3.1]])add(new T.PlaneGeometry(7,3.2),mist,x,1.5,z)
 // Yakın dallar. Işık almazlar, yalnız geceyi keserler.
 const twig=basic({color:0x05080a})
 function limb(x,y,z,dx,dy,dz,r,n){
  const pts=[[x,y,z],[x+dx*.35+(rnd()-.5)*.1,y+dy*.35+(rnd()-.5)*.1,z+dz*.35],[x+dx*.7+(rnd()-.5)*.14,y+dy*.7+(rnd()-.5)*.12,z+dz*.7],[x+dx,y+dy,z+dz]]
  const path=smooth(pts,9)
  add(sweep(path,t=>r*(1-.75*t),5,{cap:false}),twig,0,0,0)
  if(n)for(let i=0;i<3;i++){
   const c=path[3+i*2],l=Math.hypot(dx,dy)*(.36+rnd()*.3),a=Math.atan2(dy,dx)+(i%2?1:-1)*(.4+rnd()*.7)
   limb(c.x,c.y,c.z,Math.cos(a)*l,Math.sin(a)*l,(rnd()-.5)*.3,r*.5,n-1)
  }
 }
 limb(2.3,1.2,-1.55,-2.0,1.05,.35,.036,3);limb(-1.7,3.5,-1.9,1.5,-1.25,.3,.028,3);limb(1.9,3.2,-2.7,-1.7,-.5,-.1,.032,2)
}
