import * as T from 'three'

const pi=Math.PI

const curve=pts=>new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))

// Fiş, süpürgelikteki prize kadar yerde kıvrılan kablo ve ayak anahtarı.
function mains(k,from,to,turn){
 const {place,round,ball,tube,torus,dark,ivory,steel}=k
 const [x,z]=from,[u,v,y,out]=to,dx=u-x,dz=v-z,s=Math.sin(turn),c=Math.cos(turn)
 const front=out+.05
 tube(dark,[[x,.006,z],[x+dx*.24+dz*.11,.006,z+dz*.24-dx*.11],[x+dx*.58-dz*.13,.006,z+dz*.58+dx*.13],
  [u+s*(front+.13),.007,v+c*(front+.13)],[u+s*(front+.05),y*.42,v+c*(front+.05)],[u+s*front,y,v+c*front],[u+s*(out+.02),y,v+c*(out+.02)]],.0036,64)
 place(u,v,turn,()=>{
  round(ivory,0,y,out+.004,.078,.078,.012,.004)
  k.lathe(ivory,0,y,out+.009,[[.031,0],[.03,.004],[.026,.005],[.024,.001]],pi/2,32)
  round(dark,0,y,out+.022,.034,.034,.026,.009)
  for(const q of [-1,1])ball(steel,q*.031,y+.0,out+.0105,.0026,.0026,.001)
 })
 const px=x+dx*.24+dz*.11,pz=z+dz*.24-dx*.11
 place(px,pz,Math.atan2(dx,dz),()=>{
  round(dark,0,.014,0,.034,.024,.068,.008)
  k.lathe(steel,0,.025,0,[[.011,0],[.011,.004],[.008,.007],[0,.0075]],0,24)
  torus(steel,0,.0258,0,.0125,.0012)
 })
}

// Kehribar camın rengi, ışığın cam içinde aldığı yoldan gelir. Eğik bakılan
// kenar daha kalın görünür ve kızıla döner, ampulün önü sarı kalır.
function amber(bulb){
 return new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{bulb:{value:bulb}},
  vertexShader:`varying vec3 P,N,E;varying vec2 st;
   void main(){
    P=position;N=normal;st=uv;
    E=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec3 P,N,E;varying vec2 st;uniform vec3 bulb;
   void main(){
    vec3 v=normalize(E-P),n=normalize(N),b=bulb-P;
    if(dot(n,v)<0.)n=-n;
    float d=length(b);vec3 l=b/d;
    // Kalıptan çıkan yivler. Uzakta piksel altına inince ortalamaya döner.
    float turn=st.x*6.2832*40.,near=1.-smoothstep(.7,2.4,fwidth(turn));
    float rib=cos(turn)*near;
    float across=max(.16,abs(dot(n,v)));
    float path=(.76+.2*rib)/across;
    float edge=smoothstep(.27,.5,st.y)*(1.-smoothstep(.5,.62,st.y));
    path*=1.+.62*edge;
    float miss=length(cross(v,b));
    float core=exp(-miss*miss/.0046)*step(0.,dot(-v,b));
    float even=(.34+.66*abs(dot(n,l)))/(1.+d*d*46.);
    vec3 glass=exp(-vec3(.15,1.02,2.9)*path);
    vec3 col=glass*vec3(1.,.83,.6)*(1.12*even+1.25*core+.05);
    vec3 r=reflect(-v,n);
    float rim=.02+.3*pow(1.-abs(dot(n,v)),4.);
    vec3 lampDir=normalize(vec3(0.,2.06,0.)-P);
    col+=vec3(1.,.72,.42)*pow(max(dot(r,lampDir),0.),130.)*.55*(1.+.5*rib);
    col+=rim*vec3(.16,.2,.2)*smoothstep(-.1,.5,r.y);
    gl_FragColor=vec4(col,1.);
   }`
 })
}

// Mermer ağırlık, içe geçen krom boru ve koltuğun üstüne uzanan üç katlı cam başlık.
export function arcLamp(k,x,z){
 const {add,ball,lathe,torus,tube,block,contact,dark,ivory,brass,noShadow}=k
 block(x,z,.432,.432);contact(x,z,.72,.7)
 // Krom yalnız çevresini gösterir: karanlık camlar, tavan küresi, kızıl halı.
 // Odanın dolgu ışığı bu malzemeye girmez, yoksa boru düz boyalı duruyor.
 const room=k.texture(512,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  for(const [t,col] of [[0,'#3a2a19'],[.34,'#17120e'],[.5,'#0a0908'],[.56,'#120806'],[1,'#26100a']])g.addColorStop(t,col)
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.filter='blur(5px)'
  for(const [u,d,col] of [[14,34,'#aeb6b2'],[118,40,'#54321f'],[196,30,'#d9d8cb'],[290,38,'#7d888b'],[372,24,'#e6cfa4'],[440,40,'#4b2c1c']]){
   c.fillStyle=col;c.fillRect(u,26,d,204)
  }
  c.fillStyle='#050404';for(const u of [52,230,400])c.fillRect(u,0,16,h)
  c.filter='none'
 })
 room.mapping=T.EquirectangularReflectionMapping
 const chrome=new T.MeshStandardMaterial({color:0xe2e0da,roughness:.14,metalness:1,envMap:room,envMapIntensity:.8})
 // Damarlar gürültünün sırtlarından çıkar: ince, birbirine bağlı, yer yer silinen.
 const marble=k.mat(0xffffff,.3,{envMap:k.patina.envMap,envMapIntensity:.16,map:k.texture(1024,256,(c,w,h)=>{
  const grid=Float32Array.from({length:4096},(_,i)=>{const s=Math.sin(i*127.1+11.7)*43758.5453;return s-Math.floor(s)})
  // Kenarları birleşen değer gürültüsü. nx, ny yüzeydeki hücre sayısı.
  const noise=(u,v,nx,ny,o)=>{
   const a=u*nx,b=v*ny,i=Math.floor(a),j=Math.floor(b),f=a-i,g=b-j,p=f*f*(3-2*f),q=g*g*(3-2*g)
   const at=(m,n)=>grid[(((m%nx+nx)%nx)*37+((n%ny+ny)%ny)*101+o*523)&4095]
   return (at(i,j)*(1-p)+at(i+1,j)*p)*(1-q)+(at(i,j+1)*(1-p)+at(i+1,j+1)*p)*q
  }
  const img=c.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=x/w,v=y/h
   const bend=noise(u,v,20,5,1)*.6+noise(u,v,44,11,2)*.28+noise(u,v,92,23,3)*.12
   const s=u+bend*.075,t=v+bend*.26
   const big=1-Math.abs(2*noise(s,t,12,3,4)-1),small=1-Math.abs(2*noise(s,t,32,8,5)-1)
   const fade=noise(u,v,16,4,6)
   const vein=.6*Math.pow(big,34)*(.25+.75*fade)+.3*Math.pow(small,26)*fade*fade
   const cloud=.72+.42*bend+.1*(noise(u,v,180,45,7)-.5)
   const n=(y*w+x)*4
   img.data[n]=68*cloud+122*vein;img.data[n+1]=48*cloud+100*vein;img.data[n+2]=35*cloud+74*vein;img.data[n+3]=255
  }
  c.putImageData(img,0,0)
 })})
 lathe(dark,x,0,z,[[0,.001],[.158,.001],[.158,.009],[0,.009]],0,56)
 // Taş dokusu yanda ve üstte aynı ölçekte: 1024 piksel bir çevre boyu.
 const drum=new T.LatheGeometry([[.15,.009],[.168,.009],[.173,.014],[.173,.104],[.168,.112],[.16,.115]].map(p=>new T.Vector2(...p)),72)
 for(let i=0;i<drum.attributes.uv.count;i++)drum.attributes.uv.setY(i,drum.attributes.position.getY(i)/.272)
 add(drum,marble,x,0,z)
 const slab=new T.CircleGeometry(.1605,72),uv=slab.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,slab.attributes.position.getX(i)/1.087+.31,slab.attributes.position.getY(i)/.272)
 add(slab,marble,x,.115,z,-pi/2)
 lathe(chrome,x,.115,z,[[.05,0],[.05,.004],[.047,.007],[.029,.009],[.024,.016],[.0235,.05],[.021,.054],[.0165,.055]],0,40)
 for(let i=0;i<3;i++){
  const a=i*2.094+.4
  lathe(chrome,x+.038*Math.sin(a),.1225,z+.038*Math.cos(a),[[.0045,0],[.0045,.002],[.003,.0035],[0,.0036]],0,12)
 }
 // Alt boru 95 cm'de biter, ince kavis onun içinden çıkar.
 const lower=curve([[x,.12,z],[x,.5,z],[x,.955,z]])
 add(new T.TubeGeometry(lower,6,.0165,16),chrome)
 lathe(chrome,x,.93,z,[[.0168,0],[.022,.002],[.0225,.006],[.0225,.044],[.021,.049],[.0125,.052]],0,32)
 for(const h of [.94,.971])torus(dark,x,h,z,.0226,.0011)
 lathe(chrome,x+.02,.955,z,[[.005,0],[.005,.012],[.012,.013],[.013,.016],[.013,.026],[.011,.029],[0,.0295]],0,18)
 const sx=x+.085,sz=z-1.0,top=1.845
 const arc=curve([[x,.95,z],[x,1.32,z],[x+.004,1.66,z-.045],[x+.022,1.95,z-.22],[x+.045,2.09,z-.49],[x+.066,2.08,z-.76],[x+.08,1.975,z-.94],[sx,top+.055,sz]])
 add(new T.TubeGeometry(arc,72,.0115,14),chrome)
 // Kavisin ucundaki mafsal ve camı taşıyan başlık.
 ball(chrome,sx,top+.05,sz,.0185)
 torus(dark,sx,top+.05,sz,.0186,.0012)
 lathe(chrome,sx,top,sz,[[.058,-.012],[.06,-.008],[.057,.001],[.043,.014],[.023,.023],[.015,.03],[.013,.044]],0,48)
 const bulb=new T.Vector3(sx,top-.165,sz),glass=amber(bulb)
 noShadow.add(glass)
 function tier(r0,h0,r1,h1){
  const outer=[],inner=[]
  for(let i=0;i<=11;i++){
   const a=i/11*pi/2,r=r0+(r1-r0)*Math.sin(a),h=h0-(h0-h1)*(1-Math.cos(a))
   outer.push([r,h])
   inner.unshift([Math.max(r0,r-.0055*Math.sin(a)-.0004),h-.0055*Math.cos(a)])
  }
  // Ateşte yuvarlatılmış kalın ağız.
  const lip=[[r1+.0016,h1-.003],[r1+.0008,h1-.0068],[r1-.0028,h1-.0084],[r1-.0062,h1-.0062]]
  lathe(glass,sx,top,sz,[...outer,...lip,...inner],0,112)
 }
 tier(.03,-.008,.128,-.078)
 tier(.07,-.062,.19,-.152)
 tier(.115,-.13,.25,-.246)
 // Camların oturduğu üç kollu taşıyıcı, porselen duy ve ampul.
 for(const [r,h] of [[.072,-.0685],[.117,-.1365]]){
  torus(chrome,sx,top+h,sz,r,.0022)
  for(let i=0;i<3;i++){
   const a=i*2.094
   tube(chrome,[[sx+.017*Math.sin(a),top+h,sz+.017*Math.cos(a)],[sx+r*Math.sin(a),top+h,sz+r*Math.cos(a)]],.0018,2)
  }
 }
 lathe(ivory,sx,top,sz,[[.012,-.01],[.02,-.03],[.021,-.098],[.0225,-.101],[.0225,-.112],[.016,-.113]],0,28)
 lathe(brass,sx,top,sz,[[.0165,-.11],[.0145,-.118],[.0165,-.121],[.0145,-.125]],0,24)
 const hot=new T.MeshBasicMaterial({color:new T.Color(2.15,1.23,.49)})
 noShadow.add(hot)
 lathe(hot,sx,top,sz,[[.0135,-.123],[.02,-.133],[.034,-.146],[.042,-.163],[.042,-.18],[.034,-.198],[.019,-.209],[0,-.212]],0,32)
 mains(k,[x-.12,z+.115],[-3.6,z+.4,.087,.09],pi/2)
}

// Kumaşın ışığı dokuda: ampul hizasında sıcak, tel çemberlere doğru koyu.
function silk(k,pleats){
 const map=k.texture(2048,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  for(const [t,col] of pleats?
   [[0,'#6d3d17'],[.07,'#a8692b'],[.36,'#e8ab59'],[.6,'#f7c471'],[.84,'#d28e41'],[.95,'#96571f'],[1,'#69380f']]:
   [[0,'#79502a'],[.08,'#a9763e'],[.4,'#dea766'],[.6,'#eebb79'],[.87,'#c18b4b'],[1,'#7f532a']])g.addColorStop(t,col)
  c.fillStyle=g;c.fillRect(0,0,w,h)
  let n=39
  const r=()=>(n=Math.imul(n,48271)>>>0)/4294967296
  if(pleats)for(let i=0;i<pleats;i++){
   const x=i*w/pleats,p=c.createLinearGradient(x,0,x+w/pleats,0)
   p.addColorStop(0,'#2d110099');p.addColorStop(.22,'#3b190028');p.addColorStop(.58,'#ffe1a11f');p.addColorStop(.9,'#3b190044');p.addColorStop(1,'#2d110099')
   c.fillStyle=p;c.fillRect(x,0,w/pleats+1,h)
  }
  // Atkı ve çözgü iplikleri, arada kalınlaşan ketenler.
  for(let i=0;i<w;i+=2){c.fillStyle=r()<.5?'#4a25080f':'#ffe7b812';c.fillRect(i,0,1,h)}
  for(let j=0;j<h;j+=2){c.fillStyle=r()<.5?'#4a250814':'#ffe7b812';c.fillRect(0,j,w,1)}
  for(let i=0;i<(pleats?60:420);i++){
   c.fillStyle=r()<.6?'#55300f26':'#fff0cc22'
   r()<.5?c.fillRect(r()*w,r()*h,20+r()*90,1.4):c.fillRect(r()*w,r()*h,1.4,12+r()*50)
  }
 })
 const m=k.mat(0x8d6b49,.94,{map,side:T.DoubleSide,emissive:0xffc489,emissiveMap:map,emissiveIntensity:pleats?1.06:.94})
 k.noShadow.add(m)
 return m
}

// 1990'lar: torna ayak ve pilili kumaş. 2010'lar: ince çelik ayak ve keten silindir.
export function floorLamp(k,x,z,socket){
 const {add,ball,lathe,torus,tube,block,contact,trim,brass,dark,steel,ivory}=k,modern=!k.vintage&&!k.nineties
 block(x,z,.432,.432);contact(x,z,.72,.7)
 const Y=1.457,[r1,r0,h]=modern?[.186,.214,.29]:[.158,.292,.352]
 const [lo,hi]=[Y-h/2,Y+h/2]
 if(modern){
  lathe(dark,x,0,z,[[0,.001],[.146,.001],[.15,.004],[.15,.011],[.146,.015],[.03,.017],[.02,.023],[.0185,.04],[.0105,.043]],0,64)
  lathe(steel,x,0,z,[[.0105,.04],[.0105,.77],[.0125,.772],[.0125,.796],[.0105,.798],[.0105,1.262]],0,20)
  lathe(dark,x,1.255,z,[[.0105,0],[.019,.003],[.02,.01],[.02,.062],[.017,.068],[0,.069]],0,28)
  tube(steel,[[x+.019,1.287,z],[x+.034,1.287,z]],.0035,2)
  ball(dark,x+.036,1.287,z,.006,.0085,.0085)
 }else{
  lathe(trim,x,0,z,[[0,.001],[.158,.001],[.166,.007],[.168,.021],[.16,.03],[.142,.036],[.128,.04],[.108,.054],[.066,.067],[.044,.082],[.034,.104],[.032,.128],[.041,.152],[.047,.183],[.043,.216],[.029,.247],[.021,.272],[.019,.3],[.0165,.56],[.0165,.59]],0,56)
  lathe(trim,x,0,z,[[.0165,.62],[.019,.634],[.028,.655],[.033,.69],[.031,.728],[.021,.762],[.017,.79],[.0155,1.06],[.018,1.09],[.03,1.116],[.034,1.146],[.026,1.178],[.017,1.196]],0,40)
  for(const [r,b] of [[.03,.128],[.0205,.272],[.0175,.79],[.0175,1.09]])lathe(brass,x,b-.007,z,[[r-.003,0],[r+.003,.002],[r+.004,.007],[r+.003,.012],[r-.003,.014]],0,32)
  lathe(brass,x,.586,z,[[.0168,0],[.022,.003],[.023,.009],[.0195,.018],[.023,.027],[.022,.033],[.0168,.036]],0,32)
  lathe(brass,x,1.194,z,[[.017,0],[.034,.004],[.036,.008],[.019,.014],[.0175,.022],[.0175,.072],[.015,.077],[0,.078]],0,32)
  tube(brass,[[x+.018,1.247,z],[x+.05,1.243,z],[x+.054,1.232,z],[x+.055,1.153,z]],.0011,14)
  for(let i=0;i<9;i++)ball(brass,x+.055,1.151-i*.0052,z,.0021)
  lathe(brass,x+.055,1.077,z,[[0,0],[.006,.003],[.0085,.01],[.006,.021],[.002,.027]],0,16)
 }
 const n=modern?72:288,g=new T.CylinderGeometry(r1,r0,h,n,6,true),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const t=.5-p.getY(i)/h,a=Math.atan2(p.getX(i),p.getZ(i))
  // Kumaş çemberler arasında çok az içe çekilir.
  const m=1-(modern?.004:.026)*Math.sin(pi*t)+(modern?0:.011*Math.cos(72*a))
  p.setXYZ(i,p.getX(i)*m,p.getY(i),p.getZ(i)*m)
 }
 g.computeVertexNormals();add(g,silk(k,modern?0:72),x,Y,z)
 const braid=modern?k.mat(0x9d8059,.93):k.mat(0x7f4c22,.9)
 for(const [r,b,s] of [[r1,hi,-1],[r0,lo,1]]){
  lathe(braid,x,b,z,[[r-.003,s*.013],[r+.004,s*.012],[r+.005,s*.006],[r+.004,0],[r-.003,-s*.002],[r-.005,s*.006],[r-.003,s*.013]],0,96)
  if(!modern)for(let i=0;i<72;i++){
   const a=i*pi/36
   add(new T.SphereGeometry(.0042,8,5),braid,x+(r+.004)*Math.sin(a),b+s*.006,z+(r+.004)*Math.cos(a))
  }
 }
 // Başlığı duya bağlayan üç kollu tel, tepede vidalı topuz.
 for(let i=0;i<3;i++){
  const a=i*2.094+.3,at=(r,b)=>[x+r*Math.sin(a),b,z+r*Math.cos(a)]
  tube(brass,[at(0,hi-.035),at(r1*.5,hi-.03),at(r1-.004,hi-.005)],.0018,8)
 }
 for(const s of [-1,1])tube(brass,[[x+s*.014,1.27,z],[x+s*.056,1.33,z],[x+s*.06,1.44,z],[x+s*.036,hi-.06,z],[x,hi-.036,z]],.0017,20)
 lathe(modern?steel:brass,x,hi-.037,z,[[.006,0],[.009,.004],[.005,.01],[.004,.018],[.009,.027],[.01,.036],[.006,.046],[0,.049]],0,20)
 const hot=new T.MeshBasicMaterial({color:new T.Color(1.5,.98,.45)})
 k.noShadow.add(hot)
 lathe(hot,x,1.27,z,[[.013,0],[.016,.018],[.029,.046],[.031,.066],[.024,.086],[0,.097]],0,24)
 mains(k,[x-.1*Math.sin(socket[2]),z-.1*Math.cos(socket[2])],[...socket.slice(0,2),.3,.002],socket[2])
}
