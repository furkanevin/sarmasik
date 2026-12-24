import * as T from 'three'
import {soften} from './held-torch.js'

// Merdiven altındaki sigorta panosu: sac kutu, menteşeli kapak, mermer üstünde bıçaklı ana
// şalter, altı porselen buşon. Yerel eksen: x pano boyunca (dünyada −z), y yukarı, z odaya.
// Kablo borusu panodan merdivenin eğimini izleyip dış kapının apliğine gider; fenerle izlenir.
const pi=Math.PI,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],neg=a=>a.map(v=>-v)
const WALL=-1.8195,AT={y:1.42,z:-2.9},W=.54,H=.66,D=.186
export function breaker(scene,k,surfaces){
 const {fit,start,place,flush,texture,mat}=k,{S,lathe,rod,bolt,screw,rivet,block,put,turned,plate,run,ring,stain}=fit
 const root=new T.Group();root.name='Sigorta panosu';root.position.set(WALL,AT.y,AT.z);root.rotation.y=pi/2;scene.add(root)
 const make=(name,parent,fn)=>{const g=new T.Group();g.name=name;parent.add(g);start(fn);flush(name,g);return g}
 // Açık kapağın yüzü cam kapıya döner; bir metreden vuran yeşil lamba onu ışık kutusuna çeviriyordu.
 const cap=new T.Vector3(.4,.3,.75),paint=soften(fit.skin(0x6f7a68,{rust:.4,rough:.5,metal:.3,env:.35,size:.62}),cap),inner=fit.skin(0x4d5449,{rust:.32,rough:.7,metal:.2,env:.15,size:.5})
 const china=mat(0xd9d2bd,.24,{envMap:k.patina.envMap,envMapIntensity:.7}),bakelite=mat(0x1a100c,.3,{envMap:k.patina.envMap,envMapIntensity:.6})
 const marble=mat(0xffffff,.42,{envMap:k.patina.envMap,envMapIntensity:.25,map:texture(512,640,(c,w,h)=>{
  c.fillStyle='#8e8b80';c.fillRect(0,0,w,h);let n=77;const r=()=>(n=Math.imul(n,48271)>>>0)/4294967296
  for(let i=0;i<60;i++){const x=r()*w,y=r()*h,q=20+r()*90,g=c.createRadialGradient(x,y,0,x,y,q);g.addColorStop(0,i%2?'#b9b5a622':'#4a473f2a');g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)}
  for(let i=0;i<26;i++){let x=r()*w,y=r()*h;c.strokeStyle=i%3?'#3d3b3555':'#d8d4c444';c.lineWidth=.6+r()*1.8;c.beginPath();c.moveTo(x,y);for(let j=0;j<9;j++){x+=(r()-.3)*50;y+=(r()-.4)*50;c.lineTo(x,y)}c.stroke()}
  // Şalterin ve sigortaların çevresinde yılların isi
  for(const [x,y,q] of [[256,190,150],[130,470,90],[256,470,90],[384,470,90]]){const g=c.createRadialGradient(x,y,q*.3,x,y,q);g.addColorStop(0,'#1a130c70');g.addColorStop(1,'#1a130c00');c.fillStyle=g;c.fillRect(0,0,w,h)}
 })})
 const print=(w,h,W,HH,draw,rough=.5)=>[new T.PlaneGeometry(W,HH),mat(0xffffff,rough,{map:texture(w,h,draw),envMap:k.patina.envMap,envMapIntensity:.25})]
 // Gövde
 make('Pano',root,()=>{
  const t=.0025
  block(paint,0,0,.003,W,H,.004,.001)
  for(const s of [-1,1]){block(paint,s*(W/2-t),0,D/2,t*2,H,D,.0015);block(paint,0,s*(H/2-t),D/2,W,t*2,D,.0015)
   block(paint,s*(W/2-.012),0,D-.002,.024,H,.004,.001);block(paint,0,s*(H/2-.012),D-.002,W-.04,.024,.004,.001)}
  block(inner,0,0,.008,W-.02,H-.02,.004,0)
  for(const s of [-1,1])for(const u of [-1,1])lathe(S.steel,[s*.215,u*.27,.01],Z,[[.012,0],[.012,.022],[0,.022]],12)
  block(marble,0,0,.043,.46,.575,.022,.002)
  for(const s of [-1,1])for(const u of [-1,1])bolt([s*.215,u*.27,.054],Z,.0085,S.brass)
  // Şalterin porselen ayağı, üç kutup: üstte çeneler, altta mafsallar
  block(china,0,.128,.062,.2,.05,.022,.006);block(china,0,.012,.062,.2,.05,.022,.006)
  for(const s of [-1,0,1]){
   for(const e of [-1,1])block(S.copper,s*.062+e*.0055,.128,.088,.0022,.03,.036,.0006)
   block(S.copper,s*.062,.128,.0745,.018,.034,.004,.001);bolt([s*.062,.148,.0735],Z,.0052,S.brass)
   for(const e of [-1,1])block(S.copper,s*.062+e*.0055,.012,.084,.0022,.026,.028,.0006)
   rod(S.brass,[s*.062-.013,.012,.092],[s*.062+.013,.012,.092],.0035,8)
   bolt([s*.062,-.006,.0735],Z,.0052,S.brass)
   // Kumaş kaplı besleme telleri
   k.tube(S.rubber,[[s*.062,.152,.074],[s*.062,.2,.082],[s*.05,.25,.07],[s*.04,.3,.05],[s*.035,.34,.045]],.0052,20)
   k.tube(S.rubber,[[s*.062,-.008,.077],[s*.064,-.026,.083],[s*.11,-.044,.076],[s*.13,-.054,.07],[s*.13,-.066,.066]],.0042,20)
  }
  // Buşonlar: dört köşe porselen kaide, vidalı kapak, gözcük
  for(let i=0;i<6;i++){
   const x=(i%3-1)*.13,y=-.105-Math.floor(i/3)*.112
   block(china,x,y,.064,.084,.09,.024,.008)
   lathe(china,[x,y,.074],Z,[[.034,0],[.034,.008],[.03,.011],[.0285,.011]],30)
   if(i!==4){
    lathe(china,[x,y,.08],Z,[[.0265,0],[.0265,.014],[.0245,.02],[.0235,.036],[.021,.042],[.0115,.0425],[.0105,.039],[0,.039]],30)
    ring([x,y,.107],Z,.0248,12,p=>put(new T.SphereGeometry(.0022,6,4),china,p))
    lathe(i===1?S.red:S.brass,[x,y,.1191],Z,[[.0095,0],[0,.0006]],16)
   }else{
    // Sökülmüş buşon: çıplak yuva ve sarılmış tel
    lathe(S.copper,[x,y,.079],Z,[[.0255,0],[.0255,.012],[.024,.012],[.024,.001],[0,.001]],26)
    k.tube(S.copper,[[x-.02,y+.012,.092],[x-.004,y+.004,.1],[x+.006,y-.007,.098],[x+.021,y-.012,.092]],.0011,14)
   }
   for(const s of [-1,1])screw([x+s*.034,y+.037,.076],Z,.004)
  }
  // Üstten giren üç boru, rakorları ve kelepçesi
  for(const x of [-.12,0,.12]){lathe(S.cast,[x,H/2,.05],Y,[[.0215,0],[.0215,.012],[.017,.014],[.017,.03],[.0125,.032]],8)}
  // Kapak menteşelerinin sabit yarısı
  for(const u of [-.22,.22])for(const e of [-1,1])lathe(S.steel,[-W/2-.004,u+e*.02,D+.002],Y,[[0,-.009],[.0062,-.009],[.0062,.009],[0,.009]],12)
 })
 // Panonun duvarda bıraktığı is
 make('Pano lekesi',root,()=>{
  stain((c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,w*.18,w/2,h/2,w*.5);g.addColorStop(0,'#000000c0');g.addColorStop(.7,'#00000055');g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(0,0,w,h)},.86,1.0,[0,-.01,.0012])
 })
 // Kapak: menteşesi solda, kıvrık kenar, havalandırma yarıkları, uyarı levhası
 const lid=make('Pano kapağı',root,()=>place(W/2+.004,0,0,()=>{
  block(paint,0,0,.002,W+.012,H+.012,.003,.001)
  for(const s of [-1,1]){block(paint,s*(W/2+.0045),0,-.008,.003,H+.012,.02,.0008);block(paint,0,s*(H/2+.0045),-.008,W+.012,.003,.02,.0008)}
  // Preslenmiş göbek
  for(const s of [-1,1]){block(paint,s*.215,0,.0045,.012,.55,.006,.0025);block(paint,0,s*.275,.0045,.442,.012,.006,.0025)}
  for(let i=0;i<5;i++){block(S.dark,0,-.185-i*.018,.0037,.2,.006,.0006,0);block(paint,0,-.18-i*.018,.0065,.204,.006,.006,.002,{rx:-.5})}
  const [g,m]=print(512,440,.232,.2,(c,w,h)=>{
   c.fillStyle='#a98831';c.fillRect(0,0,w,h);c.strokeStyle='#17130c';c.lineWidth=14;c.strokeRect(14,14,w-28,h-28)
   c.fillStyle='#17130c';c.beginPath();c.moveTo(282,58);c.lineTo(196,196);c.lineTo(250,196);c.lineTo(218,300);c.lineTo(322,150);c.lineTo(264,150);c.closePath();c.fill()
   c.textAlign='center';c.font='bold 64px Arial';c.fillText('DİKKAT',w/2,364);c.font='bold 30px Arial';c.fillText('ÖLÜM TEHLİKESİ',w/2,404)
   for(let i=0;i<900;i++){c.fillStyle=i%3?'#4a320f1c':'#e2c98018';c.beginPath();c.arc(i*137.5%w,i*61.8%h,2+i%17,0,7);c.fill()}
   // Emaye kenarlardan ve perçin diplerinden atmış
   for(let i=0;i<46;i++){const e=i%4,t=(i*.618)%1,x=e<2?t*w:e===2?8:w-8,y=e<2?(e?8:h-8):t*h,r=3+i*7%13;c.fillStyle='#24140b';c.beginPath();c.ellipse(x,y,r*1.3,r*.8,i,0,7);c.fill();c.fillStyle='#5b2c1238';c.fillRect(x-2,y,4,24+i*13%60)}
  })
  block(S.steel,0,.085,.0048,.244,.212,.003,.001);k.add(g,m,0,.085,.0066)
  for(const s of [-1,1])for(const t of [-1,1])rivet(S.brass,[s*.108,.085+t*.092,.0066],Z,.0045)
  // Kilit ve kulp
  lathe(S.brass,[.235,-.01,.0035],Z,[[.017,0],[.017,.003],[.013,.006],[.0125,.012],[0,.012]],22)
  block(S.dark,.235,-.01,.0158,.003,.012,.0006,0)
  k.tube(S.steel,[[.236,.055,.004],[.236,.056,.026],[.236,.075,.032],[.236,.112,.032],[.236,.131,.026],[.236,.132,.004]],.0045,18)
  for(const u of [-.22,.22])lathe(S.steel,[-W/2-.008,u,.002],Y,[[0,-.0105],[.0062,-.0105],[.0062,.0105],[0,.0105]],12)
  // İç yüzde kurşun kalemle tutulmuş liste
  const [q,n]=print(300,400,.2,.27,(c,w,h)=>{
   c.fillStyle='#b8a679';c.fillRect(0,0,w,h);c.fillStyle='#2c2620';c.font='italic 25px Georgia'
   ;['1  antre','2  sarı odalar','3  servis','4  —','5  sera','6  üst kat','','Atarsa bekle.','Kendi gelir.'].forEach((s,i)=>c.fillText(s,24,48+i*39))
   for(let i=0;i<500;i++){c.fillStyle=i%2?'#6b4d2220':'#ecdcb020';c.beginPath();c.arc(i*137%w,i*61%h,1+i%11,0,7);c.fill()}},.95)
  soften(n,cap);k.add(q,n,0,.03,-.0008,0,pi)
 }))
 lid.position.set(-W/2-.004,.002,D+.002)
 // Ana şalter: üç bakır bıçak, bakalit köprü ve kol. İnikken aşağı sarkar.
 const bar=make('Ana şalter',root,()=>{
  for(const s of [-1,0,1])block(S.copper,s*.062,.06,.0,.0038,.128,.017,.0008)
  block(bakelite,0,.118,.016,.17,.022,.02,.005)
  lathe(bakelite,[0,.118,.026],Z,[[.0125,0],[.0115,.012],[.0095,.022],[.0115,.04],[.0165,.062],[.0175,.076],[.0135,.088],[0,.092]],26)
  for(const s of [-1,0,1])bolt([s*.062,.118,.026],Z,.0042,S.brass)
 })
 bar.position.set(0,.012,.092)
 // Fener: kapağın üstünden taşan küçük neon
 const neon=new T.MeshStandardMaterial({color:0x2a0906,roughness:.2,emissive:0xff3a14,emissiveIntensity:0,envMap:k.patina.envMap,envMapIntensity:.7});neon.userData.mains=false
 make('Pano lambası',root,()=>{
  lathe(S.brass,[W/2-.075,H/2,.075],Y,[[.0165,0],[.0165,.006],[.0125,.009],[.0125,.02]],20)
  lathe(neon,[W/2-.075,H/2+.018,.075],Y,[[.0105,0],[.0112,.012],[.0085,.023],[.004,.028],[0,.029]],20)
 })
 const halo=new T.Sprite(new T.SpriteMaterial({map:texture(64,64,c=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#ffffffff');g.addColorStop(.2,'#ffffff55');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,64,64)}),color:0x000000,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
 halo.material.userData.mains=false;halo.position.set(W/2-.075,H/2+.034,.09);halo.scale.setScalar(.2);root.add(halo)
 trail()

 // Panodan çıkan kablo borusu. Merdiven altı lambrisinde limonun altını izler, ilk basamağın
 // önünden batı duvarına geçer, lambri başlığının üstünden dış kapının apliğine varır.
 function trail(){
  const pipe=fit.skin(0x77746a,{rust:.38,rough:.46,metal:.6,env:.55,size:.4}),r=.0105
  const face=WALL+.016,stair=z=>(1.8-z)*.5833+.027
  start(()=>{
   const px=u=>AT.z-u,py=AT.y+H/2+.03,run2=(pts,R=.05)=>run(pipe,pts,r,{fit:null,R,seg:12})
   // Üst kata çıkan iki kol limon kirişinin altında kaybolur.
   run2([[WALL+.05,py,px(.12)],[WALL+.05,py+.12,px(.12)],[face,py+.2,px(.12)],[face,stair(px(.12))-.2,px(.12)]])
   run2([[WALL+.05,py,px(0)],[WALL+.05,py+.1,px(0)],[face,py+.17,px(0)],[face,stair(px(0))-.2,px(0)]])
   // Ana hat
   const lift=.36,z0=px(-.12),za=z0+.16,zb=1.0
   const line=[[WALL+.05,py,z0],[WALL+.05,py+.07,z0],[face,py+.13,z0],[face,stair(za)-lift,za+.06],[face,stair(zb)-lift,zb],[face,.235,zb+.12],[face,.235,1.24]]
   run2(line,.06)
   // Babanın arkasından dolanıp ilk basamağın önünden duvara
   run2([[face,.235,1.24],[face,.235,1.262],[-1.95,.235,1.262]],.018)
   run2([[-1.95,.03,1.535],[-3.655,.03,1.535],[-3.655,.03,1.68]],.03)
   run2([[-1.95,.235,1.262],[-1.962,.235,1.50],[-1.95,.03,1.535]],.03)
   run2([[-3.655,.03,1.68],[-3.655,.3,1.68],[-3.722,.38,1.68],[-3.722,.98,1.68],[-3.788,1.24,1.68],[-3.788,1.24,4.96]],.05)
   run2([[-3.788,1.24,4.96],[-3.76,1.24,4.988],[-1.62,1.24,4.988],[-1.55,1.31,4.988],[-1.55,2.04,4.988]],.05)
   const clip=(p,n,along)=>{const N=new T.Vector3(...n),q=new T.Vector3(...p),a=new T.Vector3(...along)
    lathe(S.steel,q.clone().addScaledVector(a,-.007),along,[[r+.0004,0],[r+.0026,0],[r+.0026,.014],[r+.0004,.014]],14)
    const s=N.clone().cross(a);for(const e of [-1,1]){const w=q.clone().addScaledVector(s,e*(r+.009)).addScaledVector(N,-r+.0015);screw(w.toArray(),n,.0042)}}
   for(let i=0;i<8;i++){const z=za+.3+i*.43;if(z>zb-.05)break;const l=Math.hypot(1,.5833);clip([face,stair(z)-lift,z],X,[0,-.5833/l,1/l])}
   for(const z of [2.1,2.75,3.4,4.05,4.7])clip([-3.788,1.24,z],X,Z)
   for(const x of [-3.3,-2.7,-2.1])clip([x,1.24,4.988],[0,0,-1],X)
   clip([-1.55,1.62,4.988],[0,0,-1],Y);clip([-1.55,1.9,4.988],[0,0,-1],Y)
   for(const x of [-2.3,-3.0])clip([x,.03,1.535],Z,X)
   // Buat: köşede yuvarlak bağlantı kutusu
   lathe(S.cast,[-3.8,1.24,3.02],X,[[.046,0],[.046,.022],[.042,.027],[.012,.028],[.01,.031],[0,.031]],26)
   lathe(S.cast,[-1.55,1.24,5],[0,0,-1],[[.04,0],[.04,.022],[.036,.027],[0,.028]],26)
  })
  flush('Kablo borusu')
 }
 let on=0,lifted=0,power=0
 const api={
  group:root,lid,handle:bar,
  // Dünya kutusu [x0,x1,y0,y1,z0,z1]; oyuncunun durduğu yer [x,z].
  box:[WALL,WALL+D+.12,AT.y-H/2,AT.y+H/2,AT.z-W/2,AT.z+W/2],stand:[-1.05,AT.z],
  open(e){on=e;lid.rotation.y=-1.98*e;return api},
  // 0 inik (kesik), 1 kalkık (devrede). Kol geçişte öne doğru yay çizer.
  lever(e){lifted=e;bar.rotation.x=(1-e)*2.35;return api},
  lamp(v){power=+v;neon.emissiveIntensity=3.2*power;neon.color.setHex(0x2a0906);halo.material.color.setRGB(.55*power,.11*power,.03*power);return api},
  get opened(){return on},get lifted(){return lifted}
 }
 api.open(0).lever(0).lamp(false)
 return api
}
