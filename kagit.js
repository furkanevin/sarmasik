import * as T from 'three'

// Elde okunan bütün kâğıtların ortak gövdesi: yıllanmış yüzey, hafif kıvrım, ön ve arka yüz.
// Yaprak yerelde +z'ye bakar, yazısı +y'ye doğru diktir. pages: günlükte gösterilen tuvaller.
export const dice=s=>()=>(s=s*16807%2147483647)/2147483647
export const texture=(w,h,draw)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;draw?.(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
const lum='vec3(.2126,.7152,.0722)'

// Sararma, leke, kenar kiri. rule: satır aralığı. fold: katların yeri, 0-1 [dikey, yatay]. torn: yırtık kenarlar.
export function aged(c,w,h,{tone='#d8ccad',seed=1,rule=0,ruleInk='#6f8fa038',margin=0,fold=[[],[]],torn='',stains=16}={}){
 const r=dice(seed*7919+13);c.fillStyle=tone;c.fillRect(0,0,w,h)
 for(let i=0;i<1500;i++){c.fillStyle=i%2?'#6f542c12':'#fff4d61a';c.fillRect(r()*w,r()*h,1+r()*11,1+r()*2)}
 for(let i=0;i<stains;i++){const x=r()*w,y=r()*h,q=10+r()**3*w*.16,g=c.createRadialGradient(x,y,0,x,y,q);g.addColorStop(0,'#7a562a24');g.addColorStop(.82,'#7a562a18');g.addColorStop(1,'#7a562a00');c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)}
 for(const [x0,y0,x1,y1] of [[0,0,w*.05,0],[w,0,w*.95,0],[0,0,0,h*.06],[0,h,0,h*.93]]){const g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'#5d432040');g.addColorStop(1,'#5d432000');c.fillStyle=g;c.fillRect(0,0,w,h)}
 if(rule){c.strokeStyle=ruleInk;c.lineWidth=Math.max(1.4,w/640);for(let y=rule*1.5;y<h-rule*.3;y+=rule){c.beginPath();c.moveTo(0,y);c.lineTo(w,y+r()*2);c.stroke()}}
 if(margin){c.strokeStyle='#a8483a40';c.lineWidth=2;c.beginPath();c.moveTo(margin,0);c.lineTo(margin,h);c.stroke()}
 // Kat izi: bir yanı koyu, bir yanı açık
 for(const [n,list] of fold.entries())for(const t of list)for(const [o,k,l] of [[-1.6,'#3f2c1440',2.6],[1.4,'#fff6dc66',2.2]]){c.strokeStyle=k;c.lineWidth=l*w/900;c.beginPath();for(let i=0;i<=20;i++){const a=i/20,q=t*(n?h:w)+o+1.4*Math.sin(a*17+t*9);n?c.lineTo(a*w,q):c.lineTo(q,a*h)}c.stroke()}
 if(torn){
  c.globalCompositeOperation='destination-out';c.fillStyle='#000'
  for(const e of torn){
   const long=e==='u'||e==='a'?w:h;c.beginPath();const at=(u,d)=>e==='u'?[u,d]:e==='a'?[u,h-d]:e==='l'?[d,u]:[w-d,u]
   c.moveTo(...at(0,-9));for(let u=0,d=5;u<=long;u+=4+r()*9){d=Math.max(1,Math.min(17,d+(r()-.5)*9));c.lineTo(...at(u,d*w/900))}c.lineTo(...at(long,-9));c.fill()
  }
  c.globalCompositeOperation='source-over'
 }
}
// Mührün mürekkebi yer yer tutmamıştır.
export function stamp(c,x,y,angle,ink,draw,seed=3,miss=260,box=[-200,-90,400,180]){
 const k=document.createElement('canvas');k.width=c.canvas.width;k.height=c.canvas.height
 const q=k.getContext('2d'),r=dice(seed*991);q.translate(x,y);q.rotate(angle);q.fillStyle=q.strokeStyle=ink;q.textAlign='center';q.textBaseline='middle';draw(q)
 q.globalCompositeOperation='destination-out';for(let i=0;i<miss;i++){q.globalAlpha=.3+r()*.6;q.beginPath();q.arc(box[0]+r()*box[2],box[1]+r()*box[3],.8+r()**3*6,0,7);q.fill()}
 c.drawImage(k,0,0)
}

// curl: köşelerin kalkması (m). folds: yatay katların v konumları, oradan hafifçe kırılır.
export function leaf(w,h,{curl=.004,seed=1,folds=[],flip=false,nu=26,nv=20}={}){
 const g=new T.PlaneGeometry(w,h,nu,nv),p=g.attributes.position,r=dice(seed*37+5),a=r(),b=r(),c=r();let low=1
 for(let i=0;i<p.count;i++){
  const u=2*p.getX(i)/w,v=2*p.getY(i)/h
  let z=curl*(.45*Math.max(0,u*(a>.5?1:-1)*.8+v*.7-.8)**2*3+.3*Math.max(0,-u*.7*(a>.5?1:-1)-v*.8-.9)**2*3+.12*Math.sin(u*2.1+b*6)+.1*Math.sin(v*2.7+c*6))
  for(const f of folds)z+=curl*.5*Math.exp(-(((v-(1-2*f))/.09)**2))
  p.setZ(i,z);low=Math.min(low,z)
 }
 for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)-low)
 if(flip){
  // Arka yüz aynı kıvrımı izler, yazısı yaprak dikey ekseninde çevrilince düz okunur.
  const ix=g.index.array,uv=g.attributes.uv;for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]]
  for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))
  g.translate(0,0,-.0004)
 }
 g.computeVertexNormals();return g
}

// Eldeki kâğıt her odada okunur. Fener ya da lamba onu yakmasın, karanlık yutmasın diye ışığı,
// kameranın o anki pozlamasına göre hep aynı parlaklığa çekilir. Mürekkebin rengi odanın ışığına
// boyanmaz: ışığın biçimi ve az bir payı kalır.
export const metering={value:1}
const WANT=.5,ROOF='.8'
// tavan: duvarda okunan kâğıt. Fazla ışık kendi renginde kısılır, fener onu beyaza yakmaz; ışık yeterken
// yukarıdaki düzeltme çekilir ki kâğıt duvardan ayrı, kendi kendine parlıyor görünmesin.
export function readable(m,near,{tavan=false}={}){
 const base=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.onBeforeCompile=function(sh,r){
  base.call(m,sh,r);sh.uniforms.near=near;sh.uniforms.metering=metering
  sh.fragmentShader='uniform float near,metering;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`${tavan?`
   float lit0=dot(outgoingLight,${lum})/max(.02,dot(diffuseColor.rgb,${lum})),even0=pow(max(lit0,1e-5),.12)*pow(${WANT.toFixed(3)}/metering,.88),over=max(0.,lit0/even0-1.);
   outgoingLight*=(1.+${ROOF}*(1.-exp(-over/${ROOF})))/(1.+over);float near=near*(1.-smoothstep(0.,.5,over));`:''}
   if(near>.001){float lit=dot(outgoingLight,${lum})/max(.02,dot(diffuseColor.rgb,${lum}));float even=pow(max(lit,1e-5),.12)*pow(${WANT.toFixed(3)}/metering,.88);outgoingLight=mix(outgoingLight,mix(outgoingLight*even/max(lit,1e-5),diffuseColor.rgb*even,.78),near);}
   #include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=>key+'|elde'+(tavan?'-tavan':'');m.needsUpdate=true
}

const blank=new Map()
const plain=tone=>{if(!blank.has(tone))blank.set(tone,texture(256,256,(c,w,h)=>aged(c,w,h,{tone,stains:6,seed:9})));return blank.get(tone)}
// front, back: (ctx,en,boy) → çizim. px: ön yüzün piksel eni. draw(): yazı değişince yeniden çizer.
export function sheet({name,w,h,px=900,front,back,tone='#d8ccad',...shape}){
 const group=new T.Group(),near={value:0},ph=Math.round(px*h/w);group.name=name
 const face=texture(px,ph,front),rear=back?texture(px,ph,back):plain(tone)
 const mat=map=>new T.MeshStandardMaterial({map,color:0xd9d0bd,roughness:.93,alphaTest:shape.torn?.5:0})
 const add=(map,flip)=>{const o=new T.Mesh(leaf(w,h,{...shape,flip}),mat(map));o.castShadow=!flip;o.receiveShadow=true;group.add(o);return o}
 add(face,false);add(rear,true)
 return {group,near,w,h,pages:back?[face.image,rear.image]:[face.image],back:!!back,materials:group.children.map(o=>o.material),
  draw(){const c=face.image.getContext('2d');c.clearRect(0,0,px,ph);front(c,px,ph);face.needsUpdate=true}}
}
