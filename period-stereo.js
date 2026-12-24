import * as T from 'three'

const pi=Math.PI

// Yivler tek tek çizilmez, piksele sığmayınca hareli desene dönüyorlar. Yüzey,
// yivlerin yönüne göre ışığı iki kol hâlinde yansıtır.
function vinyl(center){
 return new T.ShaderMaterial({
  uniforms:{mid:{value:center}},
  vertexShader:`varying vec3 P,E;uniform vec3 mid;
   void main(){
    P=position;
    E=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec3 P,E;uniform vec3 mid;
   void main(){
    vec2 q=P.xz-mid.xz;float r=length(q);
    vec3 v=normalize(E-P),t=normalize(vec3(-q.y,0.,q.x));
    float shine=0.,broad=0.;
    vec3 col=vec3(.0042,.0040,.0042);
    // Tavandaki küre ve seradan gelen soğuk ışık.
    vec3 warm=normalize(vec3(0.,2.05,0.)-P),cold=normalize(vec3(3.4,2.1,-1.3)-P);
    float a=dot(t,normalize(v+warm)),b=dot(t,normalize(v+cold));
    float band=.8+.2*sin(r*260.)*sin(r*97.+1.);
    col+=vec3(1.,.67,.36)*band*(.115*pow(1.-a*a,150.)+.02*pow(1.-a*a,16.));
    col+=vec3(.32,.55,.58)*band*(.065*pow(1.-b*b,110.)+.014*pow(1.-b*b,14.));
    // Şarkı araları ve etiket çevresindeki düz pay.
    float w=max(fwidth(r),.0004),gap=0.;
    for(int i=0;i<5;i++)gap+=1.-smoothstep(.0007,.0007+w,abs(r-(.089+float(i)*.0198)));
    float flatPart=1.-smoothstep(.0755,.0755+w,r)+smoothstep(.1785-w,.1785,r);
    col=mix(col,col*.45+vec3(.004),clamp(gap*.7+flatPart,0.,1.));
    float rim=pow(1.-max(v.y,0.),5.);
    gl_FragColor=vec4(col+rim*vec3(.07,.09,.09),1.);
   }`
 })
}

// Doğrudan sürüşlü pikap: fırçalanmış alüminyum tabla, noktalı tabla kenarı,
// S biçimli kol, karşı ağırlık, hız ayarı ve arkaya açılmış kapak.
export function turntable(k,album){
 const {add,box,round,place,torus,ball,tube,lathe,contact,dark,ivory,wood,art,lit}=k
 const rough=k.enamel(0x100f0e,.05,.68)
 const alu=k.mat(0xb9b1a2,.38,{metalness:.82,envMap:k.patina.envMap,envMapIntensity:.62})
 const chrome=k.mat(0xd0cdc5,.2,{metalness:.95,envMap:k.patina.envMap,envMapIntensity:.88})
 const deck=k.mat(0xa39a8b,.47,{metalness:.55,envMap:k.patina.envMap,envMapIntensity:.4,map:k.texture(1024,512,(c,w,h)=>{
  c.fillStyle='#c9c1b2';c.fillRect(0,0,w,h)
  let n=57
  const r=()=>(n=Math.imul(n,48271)>>>0)/4294967296
  for(let i=0;i<5200;i++){
   c.fillStyle=r()<.5?'#ffffff16':'#4b443914';c.fillRect(r()*w-90,r()*h,60+r()*260,.8)
  }
  c.fillStyle='#29241f';c.textAlign='left'
  c.font='bold 25px Arial';c.fillText('LÂLE',40,h-54)
  c.font='15px Arial';c.fillText('ST-1200   DOĞRUDAN SÜRÜŞ',40,h-30)
  c.font='13px Arial';c.textAlign='center'
  c.fillText('33',787,h-91);c.fillText('45',846,h-91);c.fillText('HIZ',816,h-18)
  // Hız ayarının skalası.
  c.textAlign='right'
  for(let i=-8;i<=8;i++){
   const y=300+i*9.5
   c.fillRect(i%4?936:930,y-.8,i%4?9:15,1.6)
   if(i%4===0)c.fillText((i>0?'+':'')+i,926,y+4)
  }
  c.strokeStyle='#29241f88';c.lineWidth=2;c.strokeRect(9,9,w-18,h-18)
 })})
 // Işıklı düğme ve devir lambası camın altındaki sıcak noktadan yayılır.
 const glow=lit(1.02,.33,.045)
 place(-.035,0,0,()=>{
  contact(0,.01,.86,.62,.7585)
  for(const a of [-1,1])for(const b of [-1,1])lathe(dark,a*.275,.7555,b*.178,[[0,0],[.024,0],[.026,.003],[.026,.012],[.021,.016]],0,24)
  round(wood,0,.82,0,.684,.107,.483,.012)
  round(rough,0,.8745,0,.668,.006,.467,.003)
  round(alu,0,.8805,0,.662,.012,.461,.005)
  add(new T.PlaneGeometry(.646,.445),deck,0,.8869,0,-pi/2)
  for(const a of [-1,1])for(const b of [-1,1]){
   lathe(chrome,a*.309,.8868,b*.209,[[.0045,0],[.0045,.0012],[.002,.0018],[0,.0018]],0,14)
   box(dark,a*.309,.8887,b*.209,.0065,.0004,.0011,0,a*.7+b)
  }
  const px=-.095
  // Tabla kenarındaki dört sıra devir noktası.
  const dots=k.mat(0xffffff,.36,{metalness:.55,envMap:k.patina.envMap,envMapIntensity:.5,map:k.texture(64,64,c=>{
   c.fillStyle='#9d978b';c.fillRect(0,0,64,64)
   for(let j=0;j<4;j++){
    c.fillStyle='#383532';c.fillRect(9+j*2,6+j*15,40-j*3,9);c.fillStyle='#e9e4d8';c.fillRect(9+j*2,6+j*15,40-j*3,3)
   }
  })})
  lathe(rough,px,.8868,0,[[.186,0],[.186,.0015],[0,.0015]],0,64)
  const rim=new T.CylinderGeometry(.194,.1955,.017,128,1,true),uv=rim.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*110)
  add(rim,dots,px,.8975,0)
  lathe(alu,px,.906,0,[[.194,0],[.1935,.003],[.19,.004],[.187,.002],[0,.002]],0,112)
  lathe(rough,px,.908,0,[[.1865,0],[.1865,.0028],[0,.0028]],0,80)
  // Plak: ince kenar, yivli yüz, kabarık etiket.
  const mid=new T.Vector3()
  const face=new T.RingGeometry(.0635,.1835,128,3)
  const disc=vinyl(mid)
  k.noShadow.add(disc)
  lathe(k.enamel(0x0c0b0c,.05,.3),px,.911,0,[[0,0],[.183,0],[.185,.0012],[.1835,.0025]],0,112)
  add(face,disc,px,.9136,0,-pi/2)
  face.computeBoundingSphere();mid.copy(face.boundingSphere.center)
  add(new T.CircleGeometry(.064,56),art(album),px,.9139,0,-pi/2)
  torus(rough,px,.914,0,.0635,.0006)
  lathe(chrome,px,.9135,0,[[.0036,0],[.0036,.011],[.0025,.0145],[0,.0155]],0,16)
  // Kol yatağı, iki eksenli askı, karşı ağırlık.
  const bx=.232,bz=-.128,by=.951,aim=-1.023
  lathe(alu,bx,.8868,bz,[[.052,0],[.052,.004],[.049,.007],[.032,.008],[.0315,.021],[.028,.025],[.016,.026],[.016,.045]],0,56)
  for(let i=0;i<24;i++){
   const a=i*pi/12
   box(dark,bx+.0415*Math.sin(a),.8942,bz+.0415*Math.cos(a),.0009,.0004,i%4?.005:.009,0,a)
  }
  place(bx,bz,aim,()=>{
   // Yerel +z yönü iğneye bakar.
   for(const s of [-1,1]){
    round(alu,s*.0185,by-.004,0,.006,.034,.021,.002)
    lathe(chrome,s*.0155,by,0,[[.0052,-.001],[.0052,.0075],[.003,.0085],[0,.0085]],pi/2,18)
   }
   round(alu,0,by-.0215,0,.043,.006,.021,.002)
   add(new T.CylinderGeometry(.0085,.0085,.034,24),chrome,0,by,0,pi/2)
   const arm=new T.CatmullRomCurve3([[0,by,.012],[0,by,.052],[-.009,by-.0005,.096],[-.012,by-.002,.135],[.001,by-.006,.172],[.018,by-.0105,.2]].map(p=>new T.Vector3(...p)))
   add(new T.TubeGeometry(arm,56,.0049,14),chrome)
   add(new T.CylinderGeometry(.0046,.0046,.056,16),chrome,0,by,-.036,pi/2)
   lathe(alu,0,by,-.079,[[0,0],[.019,0],[.0225,.003],[.0225,.027],[.019,.03],[.0165,.03]],pi/2,48)
   for(let i=0;i<36;i++){
    const a=i*pi/18
    box(dark,.0226*Math.sin(a),by+.0226*Math.cos(a),-.067,.0014,.0012,.015,-a)
   }
   lathe(dark,0,by,-.048,[[.0165,0],[.0168,.001],[.0168,.009],[.012,.0095]],pi/2,36)
   for(let i=0;i<20;i++){
    const a=i*pi/10
    box(ivory,.0169*Math.sin(a),by+.0169*Math.cos(a),-.0425,.0008,.0006,i%5?.003:.0065,-a)
   }
   // Kafa: bilezik, delikli kabuk, kartuş, iğne ve parmak tırnağı.
   place(.018,.2,.42,()=>{
    add(new T.CylinderGeometry(.0068,.0068,.011,20),chrome,0,by-.0108,.005,pi/2)
    round(rough,0,by-.0115,.033,.019,.0036,.047,.0015)
    for(const s of [-1,1]){
     for(let j=0;j<3;j++)box(chrome,s*.005,by-.0096,.021+j*.0085,.0032,.0004,.0055)
     lathe(chrome,s*.006,by-.01,.05,[[.0021,0],[.0021,.0014],[0,.0018]],0,12)
    }
    round(k.accent,0,by-.0205,.0365,.0165,.0145,.024,.0025)
    box(ivory,0,by-.0205,.0489,.011,.004,.0006)
    tube(chrome,[[0,by-.0275,.041],[0,by-.0318,.0465],[0,by-.0362,.0482]],.0007,4)
    tube(rough,[[.009,by-.0112,.044],[.0175,by-.0105,.049],[.026,by-.006,.05]],.0015,8)
   })
  })
  // Kol sehpası ve indirme mandalı.
  lathe(alu,.287,.8868,-.05,[[.009,0],[.009,.004],[.0055,.006],[.0055,.041]],0,20)
  tube(rough,[[.279,.945,-.05],[.279,.932,-.05],[.287,.928,-.05],[.295,.932,-.05],[.295,.942,-.05]],.0022,16)
  tube(chrome,[[.291,.89,-.092],[.291,.905,-.09],[.293,.912,-.07]],.0021,8);ball(rough,.293,.912,-.068,.0045)
  // Sağda hız sürgüsü, önde açma düğmesi ve 33/45 anahtarı.
  round(rough,.2745,.8872,.0535,.011,.0014,.171,.0006)
  box(dark,.2745,.8881,.0535,.0035,.0006,.16)
  round(alu,.2745,.8945,.041,.025,.013,.019,.0035)
  box(dark,.2745,.9012,.041,.021,.0005,.0013)
  for(const [x,on] of [[.17,1],[.207,0]]){
   round(rough,x,.8876,.176,.0315,.002,.0315,.001)
   round(alu,x,.8915,.176,.027,.0075,.027,.0028)
   if(on)lathe(glow,x,.8953,.1675,[[.0021,0],[.0018,.0005],[0,.0007]],0,14)
  }
  // Sol önde tabla kenarını aydınlatan devir lambası.
  lathe(alu,-.283,.8868,.166,[[.019,0],[.019,.003],[.0165,.005],[.0165,.025],[.0145,.028],[0,.029]],0,40)
  box(glow,-.2712,.9035,.1552,.0014,.008,.013,0,-.74)
  for(let i=0;i<28;i++){const a=i*pi/14;box(rough,-.283+.0166*Math.sin(a),.9015,.166+.0166*Math.cos(a),.0012,.015,.0007,0,a)}
  // Arkaya yatırılmış akrilik kapak. Yalnız kenarları ve ince yansıması seçilir.
  const acrylic=k.acrylic=k.mat(0x51483d,.09,{transparent:true,opacity:.15,depthWrite:false,envMap:k.patina.envMap,envMapIntensity:.3})
  const rimMat=k.mat(0x9b8b74,.12,{transparent:true,opacity:.42,depthWrite:false,envMap:k.patina.envMap,envMapIntensity:.6})
  const lean=-.1,H=.405,z0=-.236,cy=.893,at=(y,z)=>[cy+y*Math.cos(lean)-z*Math.sin(lean),z0+y*Math.sin(lean)+z*Math.cos(lean)]
  const slab=(m,x,y,z,w,h,d)=>{const [b,c]=at(y,z);box(m,x,b,c,w,h,d,0,0,lean)}
  slab(acrylic,0,H/2,0,.654,H,.004)
  for(const s of [-1,1]){
   slab(acrylic,s*.325,H/2,.034,.004,H,.064)
   slab(rimMat,s*.325,H/2,.067,.0046,H,.0025)
   round(alu,s*.23,.893,z0+.004,.042,.017,.019,.003)
   add(new T.CylinderGeometry(.0052,.0052,.05,16),chrome,s*.23,.902,z0+.002,0,0,pi/2)
  }
  slab(acrylic,0,H-.002,.034,.654,.004,.064)
  slab(rimMat,0,H-.002,.067,.654,.0046,.0025)
  slab(rimMat,0,H,.0,.654,.0025,.0046)
 })
}

// Kâğıt koni, kauçuk kenar ve toz kapağı. Kabin yüzeyinden içeri girer gibi okunur.
export function driver(k,x,y,z,r){
 const {lathe,dark,steel}=k
 const paper=k.cone??=k.mat(0x2b2621,.95,{map:k.texture(512,128,(c,w,h)=>{
  c.fillStyle='#d8cbb8';c.fillRect(0,0,w,h)
  for(let i=0;i<1500;i++){c.fillStyle=i%2?'#00000018':'#ffffff18';c.fillRect(i*97%w,i*53%h,4+i%19,1)}
  for(let j=0;j<h;j+=16){c.fillStyle='#0000002e';c.fillRect(0,j,w,3)}
 })})
 lathe(steel,x,y,z,[[r*1.07,-.004],[r*1.07,.005],[r*1.05,.009],[r*.975,.0105],[r*.95,.008],[r*.945,.002]],pi/2,72)
 // Yarım yuvarlak kauçuk askı.
 lathe(dark,x,y,z,Array.from({length:9},(_,i)=>{const a=i*pi/8;return [r*(.945-.075*(1-Math.cos(a))),.002+.0085*Math.sin(a)]}),pi/2,72)
 lathe(paper,x,y,z,[[r*.8,.003],[r*.66,-.0035],[r*.5,-.0105],[r*.33,-.0165]],pi/2,72)
 lathe(dark,x,y,z,[[r*.35,-.0165],[r*.345,-.0145],[r*.3,-.007],[r*.2,-.0015],[r*.09,.001],[0,.0015]],pi/2,48)
 for(let i=0;i<4;i++){
  const a=i*pi/2+pi/4,u=x+r*1.012*Math.cos(a),v=y+r*1.012*Math.sin(a)
  lathe(dark,u,v,z+.0095,[[.0048,0],[.0045,.002],[.0025,.003],[.002,.0012],[0,.0012]],pi/2,14)
 }
}
