import * as T from 'three'

const pi=Math.PI

// Revirin malzemeleri. Hepsi köşe rengi taşır; forms.js dar aralıkları bununla karartır.
export function infirmaryMaterials(k){
 const {mat,tiled,patina,texture,rnd,surfaces}=k
 const vc={vertexColors:true},gloss={envMap:patina.envMap,envMapIntensity:.26}
 // Kat kat sürülmüş yağlı boya. Darbe yerlerinde önce astar, sonra pas görünür.
 function peeled(base,{chips=70,streaks=26,primer='#7d8a7c',under=['#3a2015','#6b3a1f','#24170f']}={}){
  const height=texture(512,512,(c,w,h)=>{c.fillStyle='#8a8a8a';c.fillRect(0,0,w,h)})
  const e=height.image.getContext('2d')
  const map=texture(512,512,(c,w,h)=>{
   c.fillStyle=base;c.fillRect(0,0,w,h)
   const wrap=(x,y,r,fn)=>{
    for(const a of [-w,0,w])for(const b of [-h,0,h])if(x+a+r>0&&x+a-r<w&&y+b+r>0&&y+b-r<h)fn(x+a,y+b)
   }
   for(let i=0;i<150;i++){
    const x=rnd()*w,y=rnd()*h,r=18+rnd()*85,tone=rnd()<.6?'#5a4a2a':'#ffffff'
    wrap(x,y,r,(a,b)=>{
     const g=c.createRadialGradient(a,b,0,a,b,r)
     g.addColorStop(0,tone+'1a');g.addColorStop(1,tone+'00')
     c.fillStyle=g;c.fillRect(a-r,b-r,2*r,2*r)
    })
   }
   // Fırça izleri boyanın akışını izler.
   for(let i=0;i<420;i++){
    const x=rnd()*w,y=rnd()*h,l=40+rnd()*190,tone=rnd()<.5?'#00000010':'#ffffff12',size=.6+rnd()*1.7
    for(const q of [c,e]){
     q.strokeStyle=tone;q.lineWidth=size
     q.beginPath();q.moveTo(x,y);q.lineTo(x+2,y+l);q.moveTo(x,y-h);q.lineTo(x+2,y+l-h);q.stroke()
    }
   }
   for(let i=0;i<streaks;i++){
    const x=rnd()*w,y=rnd()*h,l=30+rnd()*120,g=c.createLinearGradient(0,y,0,y+l)
    g.addColorStop(0,'#6b3a1f66');g.addColorStop(1,'#6b3a1f00')
    c.fillStyle=g;c.fillRect(x,y,1+rnd()*3.5,l)
   }
   for(let i=0;i<chips;i++){
    // Çoğu iğne başı kadar. Büyükler öbek öbek ve yuvarlak kenarlı dökülür.
    const x=rnd()*w,y=rnd()*h,r=.8+rnd()**7*13,n=18,turn=rnd()*6,a1=rnd()*6,a2=rnd()*6
    const shape=Array.from({length:n},(_,j)=>.78+.2*Math.sin(j/n*4*pi+a1)+.12*Math.sin(j/n*6*pi+a2)+rnd()*.14),tone=under[Math.floor(rnd()*under.length)]
    wrap(x,y,r*1.6,(a,b)=>{
     const path=s=>{
      const p=new Path2D()
      shape.forEach((v,j)=>{const t=turn+j/n*2*pi;p.lineTo(a+Math.cos(t)*r*v*s*.8,b+Math.sin(t)*r*v*s*1.15)})
      p.closePath();return p
     }
     for(const [col,s] of [['#ffffff40',1.34],[primer,1.2],[tone,.92]]){c.fillStyle=col;c.fill(path(s))}
     for(const [col,s] of [['#b4b4b4',1.34],['#3c3c3c',.98]]){e.fillStyle=col;e.fill(path(s))}
    })
   }
  })
  height.colorSpace=T.NoColorSpace
  return {map,bumpMap:height,bumpScale:.9}
 }
 const lacquer=(color,skin,rough,size)=>tiled(mat(color,rough,{...skin,...vc,...gloss}),size)
 const metal=(color,r,metalness,env)=>tiled(mat(color,r,{...patina,...vc,metalness,envMapIntensity:env,normalScale:new T.Vector2(.12,.12)}),.6)
 function weave(size,draw){
  const map=texture(size,size,draw),bump=texture(256,256,(c,w,h)=>{
   for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
    const v=Math.floor(118+((x+y)/2&1?38:-26)+rnd()*46)
    c.fillStyle=`rgb(${v},${v},${v})`;c.fillRect(x,y,2,2)
   }
  })
  bump.colorSpace=T.NoColorSpace
  return {map,bump}
 }
 const cotton=weave(512,(c,w,h)=>{
  c.fillStyle='#d9d4c4';c.fillRect(0,0,w,h)
  for(let i=0;i<w;i+=2){
   c.fillStyle=`rgba(90,80,60,${rnd()*.055})`;c.fillRect(i,0,1,h)
   c.fillStyle=`rgba(90,80,60,${rnd()*.055})`;c.fillRect(0,i,w,1)
  }
  // Yıkandıkça kalan açık sarı lekeler.
  for(let i=0;i<7;i++){
   const x=80+rnd()*(w-160),y=80+rnd()*(h-160),r=14+rnd()**2*62,g=c.createRadialGradient(x,y,r*.4,x,y,r)
   g.addColorStop(0,'#a08a550a');g.addColorStop(.86,'#94794614');g.addColorStop(1,'#94794600')
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
 })
 // Battaniyenin tamamı tek dokudur, uçlarında dokuma şeritler var.
 const wool=weave(1024,(c,w,h)=>{
  c.fillStyle='#75736a';c.fillRect(0,0,w,h)
  for(const [y,l,col] of [[.045,.02,'#33403f'],[.075,.045,'#5c2b25'],[.13,.02,'#33403f'],[.855,.02,'#33403f'],[.885,.045,'#5c2b25'],[.94,.02,'#33403f']]){
   c.fillStyle=col;c.fillRect(0,y*h,w,l*h)
  }
  for(let i=0;i<26000;i++){
   c.strokeStyle=['#2f2d2840','#c9c3ae30','#4b494138','#8f8a7830'][i%4];c.lineWidth=.7+rnd()
   const x=rnd()*w,y=rnd()*h
   c.beginPath();c.moveTo(x,y);c.lineTo(x+rnd()*10-5,y+rnd()*10-5);c.stroke()
  }
 })
 wool.bump.repeat.set(5,5)
 const stripe=texture(256,256,(c,w,h)=>{
  c.fillStyle='#c4bba0';c.fillRect(0,0,w,h);c.fillStyle='#4d5b68'
  for(let x=0;x<w;x+=64){c.fillRect(x+6,0,20,h);c.fillRect(x+36,0,4,h);c.fillRect(x+46,0,4,h)}
  for(let i=0;i<5000;i++){c.fillStyle=i%2?'#ffffff12':'#3a2c1616';c.fillRect(rnd()*w,rnd()*h,1+rnd()*2,3)}
 })
 const own=(source,color,size)=>{const m=source.clone();m.color.set(color);m.vertexColors=true;return tiled(m,size)}
 const joinery=lacquer(0xa9b0a2,peeled('#c2c5b4',{chips:130,streaks:18,primer:'#6f7a6c',under:['#4a3a2a','#5f4c37','#35291d']}),.52,.7)
 return {
  white:lacquer(0xb4b4a8,peeled('#d6d3c2',{chips:95,primer:'#8c8d80'}),.4,.8),
  cast:lacquer(0xb0ab98,peeled('#cdc4a6',{chips:80,streaks:60,primer:'#8f8a76'}),.5,.55),
  joinery,
  // Pencere nişinin sıvası odanın duvarıyla aynı.
  render:own(k.surface(0,0x96b3a6,.9,2.34),0x96b3a6,2.34),
  sheetMetal:own(k.enamel,0xb6baad,1.36),darkwood:own(surfaces.trim,0x6d4a34,.9),leather:own(surfaces.leather,0x7a5236,.3),
  chrome:metal(0x858a85,.34,.72,.75),steel:metal(0x5b5f5c,.5,.6,.4),iron2:metal(0x2c2b28,.62,.4,.3),brass:metal(0x97733c,.42,.66,.6),
  linen:tiled(mat(0xb9b7aa,.96,{...vc,map:cotton.map,bumpMap:cotton.bump,bumpScale:.1}),.62),
  blanket:tiled(mat(0xc4c0b2,1,{...vc,map:wool.map,bumpMap:wool.bump,bumpScale:.9}),1.62),
  ticking:tiled(mat(0xaaa594,.95,{...vc,map:stripe,bumpMap:cotton.bump,bumpScale:.4}),.17),
  rubber:mat(0x15140f,.86,vc),hose:mat(0x8a4a2a,.6,{...vc,...gloss}),
  bakelite:mat(0x1c1310,.3,{...vc,...gloss,envMapIntensity:.45}),
  blue:mat(0x22344e,.36,{...vc,...gloss}),cross:mat(0x7c2219,.6,vc),paper2:mat(0xd9cba4,.95,vc),
  // Koyu şişeler içinden geçen ışığı kabaca taşır, saydam sıralama istemez.
  amber:mat(0x1d0d06,.13,{envMap:patina.envMap,envMapIntensity:.95,emissive:0x120702}),
  verd:mat(0x0c1c15,.14,{envMap:patina.envMap,envMapIntensity:.95,emissive:0x05100b}),
  clear:mat(0xb9cdc6,.06,{...vc,envMap:patina.envMap,envMapIntensity:1.5,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide}),
  liquid:mat(0xb0a472,.1,{...vc,transparent:true,opacity:.42,depthWrite:false}),
  ...decals(k)
 }
}

// Duvardaki yumuşak gölge ve pas akıntısı. Zemindeki gölgeyi contact çiziyor.
function decals({add,mat,texture,rnd}){
 const fade=texture(128,128,c=>{
  const a=c.createRadialGradient(64,64,0,64,64,64)
  a.addColorStop(0,'#060806c8');a.addColorStop(.5,'#06080688');a.addColorStop(1,'#06080600')
  c.fillStyle=a;c.fillRect(0,0,128,128)
 })
 const soft=new T.MeshBasicMaterial({map:fade,transparent:true,depthWrite:false})
 const run=texture(256,512,(c,w,h)=>{
  for(let i=0;i<34;i++){
   const x=w*(.5+.34*(rnd()+rnd()-1)),l=h*(.25+.7*rnd()),g=c.createLinearGradient(0,0,0,l)
   g.addColorStop(0,'#5a2f1470');g.addColorStop(.4,'#6b3a1a42');g.addColorStop(1,'#6b3a1a00')
   c.fillStyle=g;c.fillRect(x,0,1+rnd()*7,l)
  }
 })
 const rust=mat(0xffffff,.8,{map:run,transparent:true,depthWrite:false})
 return {
  wallShade:(x,y,z,w,h)=>add(new T.PlaneGeometry(w,h),soft,x,y,z),
  rustRun:(x,y,z,w,h,flat)=>add(new T.PlaneGeometry(w,h),rust,x,y,z,flat?-pi/2:0)
 }
}
