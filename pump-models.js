import * as T from 'three'
const pi=Math.PI,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],neg=a=>a.map(v=>-v)

// Hattın izlenebilir yolu: atölyedeki besleme duvardan girer, cam borudan geçer, güney
// duvarında seraya döner. 9,2'deki te tahliye vanasına iner, gösterge vananın önünü okur.
export const LINE={x:10.86,y:2.4,from:-14,to:-18.6,joints:[-14,-15.53,-17.07,-18.6],r:.056}
const tilt=.28,out=[0,-tilt,Math.sqrt(1-tilt*tilt)]
export const VALVE={x:9.2,y:1.5,z:-19.77,stem:.27,wheel:.16}
// Ağızlığın ucu ve yönü. Su buradan çıkar (water.js).
export const MOUTH={at:[9.2,1-tilt*.31,-19.77+out[2]*.31],dir:out,r:.031}

// Kapıdan girince görünen uzak köşede sızdıran boru. dir: suyun çıkış yönü.
export const LEAK={at:[4.262,1.655,-13.115],dir:[.68,-.24,-.69],r:.012}

export function pumpRoom(k,scene){
 const {start,flush,place,contact,shade,poster,vine,point,block:solid,fit}=k
 const {S,lathe,rod,bolt,nut,screw,rivet,ring,flange,run,tee,clamp,hanger,rosette,valve,wheel,plank,block,put,turned,union,stain}=fit
 start(()=>{
  shade(7.25,2.54,-16.32,.318,k.iron)
  point(0xffbc74,3.44,8.88,2.24,-18.95,3.54)
  point(0x70c7dd,4.76,9.04,2.19,-15.35,3.26)
  // I kiriş: gövde, iki başlık, duvarda ankraj levhası
  const beams=[-19.16,-17.31,-15.46,-13.61]
  for(const z of beams){
   block(S.cast,7.4,2.905,z,7.2,.19,.02,0)
   block(S.cast,7.4,2.815,z,7.2,.014,.17,.003);block(S.cast,7.4,2.992,z,7.2,.014,.17,0)
   for(const s of [-1,1]){
    block(S.cast,7.4+s*3.592,2.87,z,.014,.24,.26,.003)
    for(const y of [2.79,2.95])for(const t of [-1,1])bolt([7.4+s*3.584,y,z+t*.107],[-s,0,0],.011)
   }
  }
  const top=2.808
  // Batıdaki iki kazan borusu: yerden çıkar, tavanda kuzeye gider.
  for(const x of [4.23,4.55]){
   run(S.cast,[[x,.02,-19.6],[x,2.683,-19.6],[x,2.683,-12.66]],.072)
   floorFlange(x,-19.6,.072)
   rosette([x,2.683,-12.665],[0,0,-1],.072)
   for(const z of beams.slice(1))hanger([x,2.683,z],Z,.072,top)
   for(const z of [-18.32,-14.5])flange([x,2.683,z],Z,.072)
   flange([x,1.12,-19.6],Y,.072)
   clamp([x,1.92,-19.6],Y,[0,0,-1],.072,.257)
   contact(x,-19.6,.42,.42)
  }
  // Depoyu besleyen ve havasını alan iki boru
  run(S.cast,[[9.47,2.683,-19.86],[9.47,2.683,-14.2],[9.47,2.5,-14.2]],.064)
  run(S.cast,[[9.73,2.683,-19.86],[9.73,2.683,-12.66]],.064)
  tee([9.73,2.683,-14.2],Z,neg(Y),.064)
  run(S.cast,[[9.73,2.6,-14.2],[9.73,2.5,-14.2]],.064)
  for(const x of [9.47,9.73]){
   rosette([x,2.683,-19.855],Z,.064)
   for(const z of beams.slice(0,3))hanger([x,2.683,z],Z,.064,top)
   for(const z of [-18.1+(x-9.47)*1.3,-15.9])flange([x,2.683,z],Z,.064,.118)
   flange([x,2.5,-14.2],Y,.064,.118,4)
  }
  rosette([9.73,2.683,-12.665],[0,0,-1],.064);hanger([9.73,2.683,-13.61],Z,.064,top)
  waterLine()
  leakingPipe()
  place(5.8,-17.4,0,pump)
  // Basma borusu, sürgülü vana, tavandaki toplayıcıya bağlantı
  const px=6.06,pz=-17.22
  run(S.cast,[[px,.94,pz],[px,2.683,pz],[4.55,2.683,pz]],.06)
  tee([4.55,2.683,pz],Z,X,.072,S.cast,.06)
  valve([px,1.62,pz],Y,Z,.06,{L:.17,stem:.37})
  place(px,pz+.37,0,()=>wheel(.115,5),1.62)
  flange([5.2,2.683,pz],X,.06)
  place(9.6,-14.2,0,tank)
  // Deponun boşaltması duvardan dışarı çıkar.
  run(S.cast,[[10.36,.47,-14.2],[11,.47,-14.2]],.032,{seg:16})
  valve([10.66,.47,-14.2],X,[0,0,-1],.032,{L:.09,stem:.2})
  place(10.66,-14.4,pi,()=>wheel(.062,5),.47)
  rosette([10.995,.47,-14.2],neg(X),.032)
  place(11,-17.1,-pi/2,serviceFrame)
  for(const x of [5.906,8.69])place(x,-19.86,0,()=>tubeLamp(k,2.26))
  // Şemanın çerçevesi (levhanın kendisi puzzles.js'te)
  block(S.cast,5.902,1.55,-19.85,1.3,.9,.02,.004)
  for(const s of [-1,1]){
   block(S.steel,5.902+s*.626,1.55,-19.832,.046,.9,.022,.005)
   block(S.steel,5.902,1.55+s*.427,-19.832,1.208,.046,.02,.005)
   for(const t of [-1,1])screw([5.902+s*.626,1.55+t*.427,-19.8205],Z,.009)
  }
  place(5.4,-12.66,pi,()=>poster(2,0,1.684,1.42,1.16))
  place(3.8,-18.34,pi/2,()=>vine(1.13,2.914,.142,-.814,-2.161,.063,.024))
  for(const z of [-18.02,-14.727])grate(7.465,z)
 })
 flush('Pompa')
 const leaf=new T.Group();leaf.name='Servis kapısı kanadı';leaf.position.set(10.915,0,-16.56);scene.add(leaf)
 start(()=>place(0,0,-pi/2,()=>place(-.54,-.085,0,serviceLeaf)))
 flush('Servis kapısı',leaf)
 // Kol ayrı grup: mili kanada dik, tıklanınca iner (layout.serviceDoor.press).
 const grip=new T.Group();grip.name='Servis kapısı kolu';leaf.add(grip)
 {
  const m=new T.Matrix4().makeRotationY(-pi/2),p=new T.Vector3(-.43-.54,1.09+.04,.085+.007-.085).applyMatrix4(m)
  grip.position.copy(p);grip.rotation.y=-pi/2
 }
 start(()=>lever(0,-.04,0))
 flush('Servis kolu',grip)
 k.serviceLeaf=leaf;k.serviceGrip=grip

 function floorFlange(x,z,r,y=0){
  lathe(S.cast,[x,y,z],Y,[[r*2,0],[r*2,.012],[r*1.3,.014],[r*1.16,.03],[r*1.12,.055],[r*.98,.057]],28)
  ring([x,y+.012,z],Y,r*1.67,4,p=>nut(p,Y,.0095),.7)
 }

 function waterLine(){
  const {x,y,joints}=LINE,z=-19.77,r=.04
  rosette([x,y,-12.665],[0,0,-1],r)
  run(S.copper,[[x,y,-12.66],[x,y,-13.98]],r)
  run(S.copper,[[x,y,-18.62],[x,y,z],[3.8,y,z]],r)
  rosette([3.805,y,z],X,r)
  // Cam boruların ağızlarındaki salmastralı manşonlar duvara taşınır.
  for(const v of joints){
   const n=v===joints[0]?1:v===joints.at(-1)?-1:0
   lathe(S.brass,[x,y,v-.034],Z,[[.0575,0],[.066,.002],[.066,.068],[.0575,.068]],26)
   for(const s of [-1,1]){
    const d=[0,0,s]
    lathe(S.cast,[x,y,v+s*.02],d,[[.064,0],[.096,0],[.096,.013],[.09,.016],[.0585,.016]],30)
    lathe(S.rubber,[x,y,v+s*.0355],d,[[.063,0],[.0615,.0045],[.0572,.005]],24)
    if(n===s)lathe(S.cast,[x,y,v+s*.034],d,[[.07,0],[.062,.016],[r*1.2,.034],[r*1.16,.05],[r,.051]],26)
    ring([x,y,v+s*.036],d,.081,4,p=>s>0?bolt(p,d,.0068):nut(p,d,.0068),pi/4)
   }
   ring([x,y,v],Z,.081,4,p=>rod(S.bolt,[p.x,p.y,v-.022],[p.x,p.y,v+.022],.0042,8),pi/4)
   clamp([x,y,v],Z,X,.096,.14)
  }
  for(const v of [-13.2,-19.3])clamp([x,y,v],Z,X,r,.14)
  for(const u of [10.1,8.35,6.65,5.05])clamp([u,y,z],X,[0,0,-1],r,.09)
  union([10.45,y,z],X,r);union([7.4,y,z],X,r);union([x,y,-13.6],Z,r)
  // Tahliye kolu
  const {x:vx,y:vy}=VALVE,a=.31
  tee([vx,y,z],X,neg(Y),r)
  run(S.copper,[[vx,y-.05,z],[vx,vy+.15,z]],r)
  tee([vx,1.98,z],Y,neg(X),r,S.cast,.016)
  valve([vx,vy,z],Y,Z,r,{stem:VALVE.stem})
  const end=[vx,1-tilt*.2,z+out[2]*.2]
  run(S.copper,[[vx,vy-.15,z],[vx,1,z],end],r)
  clamp([vx,1.83,z],Y,[0,0,-1],r,.09);clamp([vx,1.16,z],Y,[0,0,-1],r,.09)
  // Pirinç hortum rakoru
  lathe(S.brass,end,out,[[r,-.004],[.053,0],[.054,.004],[.054,.019],[.05,.022],[.043,.024],[.043,.04],
   ...Array.from({length:7},(_,i)=>[[.0425,.044+i*.0075],[.0455,.0475+i*.0075]]).flat(),[.043,.099],[.0465,.102],[.0475,.106],[.0465,.11],[.034,.11],[.031,.106],[.031,.03],[0,.03]],34)
  const at=d=>end.map((v,i)=>v+out[i]*d)
  for(const s of [-1,1])lathe(S.brass,[vx+s*.049,...at(.011).slice(1)],[s,0,0],[[.0085,0],[.0075,.014],[.0095,.019],[.0085,.026],[0,.028]],14)
  lathe(S.dark,at(.034),out,[[.0305,0],[0,.0005]],20)
  // Gösterge kolu: ince bakır, tespit klipsleri, su cebi, musluk
  const g=-19.838,h=-19.812
  union([vx-.095,1.98,z],X,.016)
  run(S.copper,[[vx-.1,1.98,z],[vx-.19,1.98,z],[vx-.25,1.98,g],[8.52,1.98,g],[8.52,1.12,g],[8.2,1.12,g],[8.2,1.235,g]],.012,{fit:null,R:.05,seg:14})
  const loop=Array.from({length:29},(_,i)=>{const t=i/28,a=2*pi*t;return new T.Vector3(8.152+.048*Math.cos(a),1.235+.048*Math.sin(a),T.MathUtils.lerp(g,h,t))})
  k.add(new T.TubeGeometry(new T.CatmullRomCurve3(loop),64,.012,14),S.copper)
  run(S.copper,[[8.2,1.235,h],[8.2,1.31,h]],.012,{seg:14})
  lathe(S.brass,[8.2,1.297,h],Y,[[.0125,0],[.018,.002],[.018,.014],[.013,.017],[.0165,.026],[.0205,.036],[.0165,.047],[.012,.055],[.012,.062]],22)
  put(fit.flat(turned([[.012,0],[.0205,.002],[.0205,.017],[.012,.019]],6)),S.brass,[8.2,1.358,h])
  lathe(S.brass,[8.2,1.333,h],Z,[[.0105,0],[.0105,.026],[.008,.029],[0,.029]],16)
  block(S.red,8.222,1.333,h+.027,.062,.012,.006,.002)
  for(const p of [[8.86,1.98],[8.52,1.74],[8.52,1.34]]){
   const v=p[0]===8.52
   lathe(S.steel,[p[0]-(v?0:.007),p[1]-(v?.007:0),g],v?Y:X,[[.0125,0],[.0145,0],[.0145,.014],[.0125,.014]],14)
   for(const s of [-1,1]){
    const q=v?[p[0]+s*.027,p[1],-19.8575]:[p[0],p[1]+s*.027,-19.8575]
    block(S.steel,(q[0]+p[0])/2+(v?s*.004:0),(q[1]+p[1])/2+(v?0:s*.004),-19.858,v?.026:.014,v?.014:.026,.003,0)
    screw([q[0],q[1],-19.8565],Z,.005)
   }
  }
  // Kireç ve pas: contaların altında, ağızlığın çevresinde, duvarda.
  streak(vx,.86,.46,.92,3);streak(vx,1.99,.26,.5,8);streak(8.52,.94,.17,.4,5);streak(4.39,2.14,.62,.5,11)
  solid(vx,-19.65,.42,.42)
 }
 // Uzak köşede sızdıran kolon: tavandaki kazan borusundan ayrılıp yere iner. Ek yeri çatlamış,
 // üstüne kelepçe vurulmuş, kelepçe de atmış; bez sarılmış, o da çürümüş. Ağzı LEAK.
 function leakingPipe(){
  const x=4.23,z=-13.08,r=.046,y=LEAK.at[1]
  tee([x,2.683,z],Z,neg(Y),.072,S.cast,r)
  run(S.cast,[[x,2.6,z],[x,y+.085,z]],r)
  run(S.cast,[[x+.004,y-.075,z-.003],[x+.004,.02,z-.003]],r)
  floorFlange(x+.004,z-.003,r)
  for(const v of [2.2,.62])clamp([x+(v<1?.004:0),v,z],Y,[-1,0,0],r,x-3.8)
  flange([x,2.36,z],Y,r)
  // Geçme manşon: iki yarısı birbirinden kaymış, arada kara bir çatlak
  lathe(S.cast,[x,y+.012,z],Y,[[r*1.05,0],[r*1.42,.002],[r*1.46,.02],[r*1.46,.07],[r*1.36,.088],[r*1.02,.092]],30)
  lathe(S.cast,[x+.004,y-.012,z-.003],[.05,-1,-.03],[[r*1.05,0],[r*1.4,.002],[r*1.46,.016],[r*1.46,.066],[r*1.3,.082],[r*1.02,.086]],30)
  lathe(S.dark,[x+.002,y-.014,z-.002],Y,[[r*1.34,0],[r*1.3,.028]],30)
  const d=new T.Vector3(LEAK.dir[0],0,LEAK.dir[2]).normalize()
  // Çatlağın ağzı: dudakları dışa kıvrılmış ince yarık
  for(const s of [-1,1]){const a=Math.atan2(d.x,d.z)+s*.2;block(S.cast,x+Math.sin(a)*r*1.44,y+s*.004,z+Math.cos(a)*r*1.44,.012,.05,.009,.002,{ry:a,rz:s*.3})}
  block(S.dark,x+d.x*r*1.42,y,z+d.z*r*1.42,.014,.044,.006,.001,{ry:Math.atan2(d.x,d.z),rz:.12})
  // Atmış kelepçe: bir cıvatası kopuk, bilezik yana düşmüş
  const tilt=[.26,1,.16],c=[x+.006,y-.132,z+.004]
  lathe(S.steel,c,tilt,[[r+.006,-.017],[r+.0105,-.017],[r+.0105,.017],[r+.006,.017]],26)
  for(const s of [-1,1])block(S.steel,c[0]+.02+s*.012,c[1]+.012,c[2]-r-.022,.005,.034,.034,.001,{rz:-.25+s*.12})
  rod(S.bolt,[c[0]-.012,c[1]+.012,c[2]-r-.026],[c[0]+.062,c[1]+.004,c[2]-r-.028],.0042,8);nut([c[0]+.04,c[1]+.007,c[2]-r-.028],X,.0075)
  // Ek yerine dolanmış bez; ucu sarkıyor
  const cloth=fit.skin(0x6a6048,{map:k.floors.C.map,rust:.1,under:0x2a2114,photo:.5,rough:.96,metal:0,env:0,size:.3,bump:2.2})
  for(let i=0;i<3;i++){
   const pts=Array.from({length:30},(_,j)=>{const a=j/29*2*pi*1.15+i*2,q=r*1.5+.004*Math.sin(j*1.9+i*3);return new T.Vector3(x+q*Math.cos(a),y+.066+i*.019+.014*Math.sin(a*1.4+i)+.004*Math.sin(j*2.7),z+q*Math.sin(a))})
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),70,.0125,8),p=g.attributes.position
   for(let e=0;e<p.count;e++){const o=pts[Math.min(29,Math.round(Math.floor(e/9)/70*29))];p.setY(e,o.y+(p.getY(e)-o.y)*1.35)}
   g.computeVertexNormals();k.add(g,cloth)
  }
  {
   const g=new T.PlaneGeometry(.075,.3,6,16),p=g.attributes.position
   for(let e=0;e<p.count;e++){const u=p.getX(e),v=.15-p.getY(e);p.setXYZ(e,u*(1-.35*v)+.012*Math.sin(v*21),-v,.012*Math.sin(u*90+v*9)+.05*v*v+.008*Math.sin(v*33))}
   g.computeVertexNormals();cloth.side=T.DoubleSide;k.add(g,cloth,x-.03,y+.09,z-r*1.52-.012,0,pi+.35)
  }
  // Kovaya yetişilememiş: devrik bir teneke, altında kireç halkası
  lathe(S.steel,[4.72,.105,-13.33],[.94,.07,.33],[[0,0],[.1,0],[.104,.005],[.121,.235],[.126,.238],[.126,.246],[.117,.244],[.1,.012],[0,.01]],30)
  // Duvarda kireç ve pas: arkadaki ve yandaki yüz
  const smear=(w,h,p,ry,seed)=>stain((c,a,b)=>{
   let n=seed*7919;const rnd=()=>(n=Math.imul(n,1664525)+1013904223>>>0)/4294967296
   for(let i=0;i<95;i++){
    const t=(rnd()+rnd()+rnd()+rnd())/4,u=a*(.5+(t-.5)*1.35),top=b*(.02+.6*rnd()*Math.abs(t-.5)*2),len=b*(.35+rnd()*.62),wide=1.5+rnd()*a*.05,lime=rnd()<.45,col=lime?'206,199,170':rnd()<.55?'112,52,18':'38,26,18'
    const g=c.createLinearGradient(0,top,0,len);g.addColorStop(0,`rgba(${col},0)`);g.addColorStop(.3,`rgba(${col},${lime?.035:.24})`);g.addColorStop(1,`rgba(${col},0)`)
    c.fillStyle=g;c.beginPath();c.moveTo(u-wide,top);c.quadraticCurveTo(u-wide*.5,len*.6,u+(rnd()-.5)*7,len);c.quadraticCurveTo(u+wide*.6,len*.55,u+wide,top);c.fill()
   }
  },w,h,p,{ry,size:384})
  smear(.95,1.72,[4.22,.87,-12.6625],pi,3);smear(.8,1.72,[3.8025,.87,-13.1],pi/2,8)
  stain((c,a,b)=>{const g=c.createRadialGradient(a/2,b/2,a*.08,a/2,b/2,a*.5);g.addColorStop(0,'rgba(24,20,14,.62)');g.addColorStop(.72,'rgba(34,24,14,.5)');g.addColorStop(.82,'rgba(168,150,112,.3)');g.addColorStop(1,'rgba(120,80,40,0)');c.fillStyle=g;c.fillRect(0,0,a,b)},1.7,1.4,[4.72,.004,-13.4],{rx:-pi/2,size:384})
  // Köşeyi kafesli bir duvar lambası aydınlatır; boru kapıdan görünsün.
  place(3.8,-14.02,pi/2,()=>{
   const c=[0,2.28,0]
   lathe(S.cast,c,Z,[[.092,0],[.092,.02],[.084,.034],[.07,.038],[0,.038]],32)
   ring([0,2.28,.036],Z,.08,3,p=>screw(p,Z,.005))
   lathe(k.warm,[0,2.28,.036],Z,[[.05,0],[.052,.03],[.043,.062],[.024,.08],[0,.085]],26)
   for(let i=0;i<3;i++){const a=i*pi/3,pts=[[.07,.03],[.07,.075],[.05,.115],[0,.13],[-.05,.115],[-.07,.075],[-.07,.03]].map(([u,v])=>new T.Vector3(u*Math.cos(a),2.28+u*Math.sin(a),v));k.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.0034,7),S.steel)}
   k.add(new T.TorusGeometry(.071,.0035,7,36),S.steel,0,2.28,.072)
   run(S.steel,[[0,2.37,.018],[0,3,.018]],.009,{seg:12})
  })
  point(0xffbf78,1.75,4.16,2.24,-14.0,2.9)
  contact(x,z,.4,.4)
  solid(4.12,-12.98,.42,.42)
 }
 function streak(x,y,w,h,seed){
  stain((c,a,b)=>{
   let n=seed*7919;const rnd=()=>(n=Math.imul(n,1664525)+1013904223>>>0)/4294967296
   for(let i=0;i<46;i++){
    const u=a*(.5+(rnd()-.5)*(rnd()*.86)),len=b*(.2+rnd()*.76),wide=1.5+rnd()*a*.055,lime=rnd()<.4
    const g=c.createLinearGradient(0,0,0,len),col=lime?'201,196,172':rnd()<.5?'96,48,18':'48,30,18'
    g.addColorStop(0,`rgba(${col},0)`);g.addColorStop(.08,`rgba(${col},${lime?.045:.26})`);g.addColorStop(1,`rgba(${col},0)`)
    c.fillStyle=g;c.beginPath();c.moveTo(u-wide,0);c.quadraticCurveTo(u-wide*.5,len*.6,u+(rnd()-.5)*5,len);c.quadraticCurveTo(u+wide*.6,len*.55,u+wide,0);c.fill()
   }
  },w,h,[x,y,-19.8575])
 }

 function grate(x,z){
  // Çukurun karanlığı döşemenin üstünde ince bir levha; ızgara onun üstünde durur.
  block(S.dark,x,.0015,z,1.08,.003,.38,0)
  for(const s of [-1,1]){block(S.cast,x,.007,z+s*.199,1.12,.014,.026,.003);block(S.cast,x+s*.547,.007,z,.026,.014,.372,.003)}
  for(let j=-14;j<=14;j++)block(S.cast,x+j*.0365,.0095,z,.0085,.009,.372,.0015)
  for(const s of [-.12,0,.12])rod(S.cast,[x-.534,.0065,z+s],[x+.534,.0065,z+s],.0035,6)
  for(const s of [-1,1])for(const t of [-1,1])screw([x+s*.547,.014,z+t*.199],Y,.007)
 }

 function pump(){
  solid(0,0,1.19,1.18);contact(0,0,1.93,1.89)
  const y=.62,base=.244
  plank(S.concrete,0,.065,0,1.16,.13,1.16,{c:.018,size:1.4})
  // Kaynaklı U profil şase
  for(const s of [-1,1]){
   block(S.grey,s*.29,.18,-.1,.012,.1,.9,.002);block(S.grey,s*.262,.136,-.1,.068,.012,.9,.002)
   for(const z of [-.48,.28]){
    block(S.grey,s*.35,.137,z,.12,.014,.11,.003);block(S.grey,s*.323,.172,z,.055,.06,.01,.002)
    lathe(S.bolt,[s*.375,.144,z],Y,[[.03,0],[.03,.004],[0,.004]],18);nut([s*.375,.148,z],Y,.0145)
   }
  }
  for(const z of [-.55,.35])block(S.grey,0,.18,z,.592,.1,.012,.002)
  block(S.grey,0,.237,-.1,.62,.014,.93,.004)
  volute(y,base);motor(y,base)
  // Emme: ön kapaktan dirsekle kuyuya iner.
  const s=.065
  flange([0,y,.335],Z,s,.127,8)
  run(S.cast,[[0,y,.348],[0,y,.475],[0,.14,.475]],s,{R:.092})
  floorFlange(0,.475,s,.13)
  place(0,.0,0,()=>lathe(S.brass,[0,y+.062,.44],[0,.75,.66],[[.012,0],[.012,.012],[.016,.014],[.016,.024],[0,.025]],12))
 }
 // Salyangoz: çevreyi dolaşırken genişleyen kesit, sağda yukarı çıkan ağız.
 function volute(y,base){
  const z=.17,n=56,m=18,pos=[],uv=[],ix=[]
  for(let i=0;i<=n;i++){
   const t=i/n,a=t*2*pi,r=.044+.049*t,c=.158+r
   for(let j=0;j<=m;j++){
    const b=j/m*2*pi,q=c+r*Math.cos(b)
    pos.push(q*Math.cos(a),y+q*Math.sin(a),z+r*.94*Math.sin(b));uv.push(t,j/m)
    if(i<n&&j<m){const p=i*(m+1)+j;ix.push(p,p+m+1,p+1,p+1,p+m+1,p+m+2)}
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
  k.add(g,S.tank)
  // Dil: dar başlangıç ile geniş çıkışın birleştiği döküm
  lathe(S.tank,[.251,y-.02,z],Y,[[.09,0],[.0935,.03],[.09,.1],[.076,.2],[.066,.27],[.0665,.32]],30)
  flange([.26,y+.32,z+.01],Y,.06,.118,6)
  // Gövde diski, ön kapak ve cıvatalar
  lathe(S.tank,[0,y,z-.075],Z,[[0,0],[.19,0],[.2,.01],[.2,.14],[.19,.15],[.12,.153]],44)
  lathe(S.cast,[0,y,z+.075],Z,[[.183,0],[.183,.012],[.178,.015],[.12,.017],[.1,.03],[.086,.055],[.074,.085],[.065,.088]],44)
  ring([0,y,z+.0905],Z,.158,10,p=>nut(p,Z,.0095),.31)
  // Ayak, tahliye tapası, hava musluğu
  for(const s of [-1,1])block(S.tank,s*.115,(base+y-.17)/2,z,.05,y-.17-base+.03,.12,.006)
  block(S.tank,0,base+.009,z,.36,.018,.16,.005)
  for(const s of [-1,1])for(const t of [-1,1])bolt([s*.158,base+.018,z+t*.052],Y,.0105)
  bolt([-.05,y-.247,z],neg(Y),.013,S.brass,.02,false)
  lathe(S.brass,[-.06,y+.232,z],[-.2,1,0],[[.013,0],[.013,.02],[.008,.024],[.008,.04],[.015,.043],[.015,.052],[0,.054]],14)
  rod(S.brass,[-.103,y+.279,z],[-.047,y+.291,z],.0035,8)
  // Rulman yatağı ve salmastra kutusu
  lathe(S.tank,[0,y,z-.07],neg(Z),[[.15,0],[.14,.012],[.086,.02],[.082,.1],[.09,.106],[.09,.13],[.075,.134],[.05,.14],[0,.14]],36)
  ring([0,y,z-.2],neg(Z),.079,6,p=>bolt(p,neg(Z),.006))
  block(S.tank,0,(base+y-.08)/2,z-.14,.05,y-.08-base+.02,.09,.006)
  lathe(S.brass,[0,y+.083,z-.13],Y,[[.009,0],[.009,.012],[.014,.015],[.014,.03],[.011,.034],[0,.034]],12)
  k.sign('SANTRİFÜJ',.26,y+.205,z+.0935,.15,.04)
  block(S.brass,.26,y+.205,z+.0895,.164,.054,.006,.002)
  for(const s of [-1,1])rivet(S.bright,[.26+s*.0765,y+.205,z+.0925],Z,.0035)
 }
 function motor(y,base){
  // Kaplin muhafazası: tek parça bükülmüş sac
  const z=-.17
  const c=new T.Shape(),h=y-base
  c.moveTo(-.108,-h);c.lineTo(-.108,0);c.absarc(0,0,.108,pi,0,true);c.lineTo(.108,-h);c.lineTo(.1045,-h);c.lineTo(.1045,0);c.absarc(0,0,.1045,0,pi,false);c.lineTo(-.1045,-h);c.closePath()
  fit.plate(S.red,c,.13,[0,y,z+.05],{bevel:.0008,curve:26,steps:1})
  for(const s of [-1,1]){block(S.red,s*.125,base+.004,z+.05,.036,.008,.13,.002);for(const t of [-1,1])bolt([s*.128,base+.008,z+.05+t*.045],Y,.0075)}
  lathe(S.bright,[0,y,z+.12],neg(Z),[[.02,0],[.02,.02],[.058,.022],[.058,.05],[.052,.053],[.052,.063],[.058,.066],[.058,.094],[.02,.096],[.02,.14]],26)
  // Gövde ve soğutma kanatları
  const a=-.19,b=-.49,L=a-b
  lathe(S.grey,[0,y,a],neg(Z),[[0,0],[.06,0],[.075,.004],[.168,.018],[.19,.026],[.192,.045],[.178,.048],[.178,L-.03],[.19,L-.026],[.19,L]],44)
  ring([0,y,a-.017],Z,.15,4,p=>bolt(p,Z,.0085),pi/4)
  for(let i=0;i<44;i++){
   const t=2*pi*i/44+.07;if(Math.sin(t)<-.86)continue
   const f=new T.BoxGeometry(.034,.0062,L-.085),p=f.attributes.position
   for(let j=0;j<p.count;j++)if(p.getX(j)>0)p.setY(j,p.getY(j)*.5)
   k.add(f,S.grey,.193*Math.cos(t),y+.193*Math.sin(t),(a+b)/2-.008,0,0,t)
  }
  // Fan kapağı: sac tas ve ızgara halkaları
  lathe(S.grey,[0,y,b+.012],neg(Z),[[.196,0],[.2,.002],[.2,.06],[.192,.076],[.178,.083],[.168,.084]],44)
  lathe(S.dark,[0,y,b-.03],neg(Z),[[.172,0],[0,.001]],30)
  for(const r of [.03,.056,.082,.108,.134,.16])k.add(new T.TorusGeometry(r,.0032,6,40),S.grey,0,y,b-.072)
  for(let i=0;i<4;i++)rod(S.grey,[.172*Math.cos(i*pi/4),y+.172*Math.sin(i*pi/4),b-.069],[-.172*Math.cos(i*pi/4),y-.172*Math.sin(i*pi/4),b-.069],.0038,6)
  // Ayaklar
  for(const s of [-1,1]){
   block(S.grey,s*.145,base+.011,(a+b)/2,.1,.022,.27,.005)
   for(const t of [-1,1]){block(S.grey,s*.135,base+.085,(a+b)/2+t*.09,.05,.15,.016,.003);bolt([s*.17,base+.022,(a+b)/2+t*.105],Y,.0105)}
  }
  // Mapa, klemens kutusu, spiral kablo
  lathe(S.grey,[0,y+.186,-.34],Y,[[.026,0],[.024,.02],[.014,.024],[0,.024]],18)
  k.add(new T.TorusGeometry(.021,.006,8,24),S.steel,0,y+.234,-.34,0,.3)
  block(S.grey,.236,y+.05,-.34,.085,.13,.15,.01);block(S.grey,.284,y+.05,-.34,.012,.142,.162,.004)
  for(const s of [-1,1])for(const t of [-1,1])screw([.29,y+.05+s*.058,-.34+t*.068],X,.006)
  lathe(S.brass,[.236,y-.013,-.34],neg(Y),[[.017,0],[.017,.012],[.02,.014],[.02,.026],[.012,.03],[0,.03]],14)
  const cord=new T.CatmullRomCurve3([[.236,y-.03,-.34],[.24,y-.13,-.345],[.3,base+.12,-.37],[.41,.2,-.4],[.47,.17,-.41],[.485,.13,-.41]].map(p=>new T.Vector3(...p))),t=new T.TubeGeometry(cord,110,.0115,9),at=t.attributes.position,o=new T.Vector3(),v=new T.Vector3()
  for(let i=0;i<=110;i++){cord.getPointAt(i/110,o);for(let j=0;j<=9;j++){v.fromBufferAttribute(at,i*10+j).sub(o).multiplyScalar(i%2?1.06:.9).add(o);at.setXYZ(i*10+j,v.x,v.y,v.z)}}
  k.add(t,S.steel);lathe(S.steel,[.485,.13,-.41],Y,[[.03,0],[.03,.006],[.017,.009],[.015,.02],[0,.02]],14)
 }

 function tank(){
  solid(0,0,1.8,1.8);contact(0,0,2.77,2.77)
  const R=.8,seam=1.22
  lathe(S.concrete,[0,0,0],Y,[[.895,0],[.89,.092],[.872,.11],[0,.112]],52)
  for(let i=0;i<6;i++)place(0,0,i*pi/3+.2,()=>{
   block(S.cast,0,.12,.74,.17,.016,.17,.003);block(S.cast,0,.25,.71,.13,.25,.012,.002)
   for(const s of [-1,1]){block(S.cast,s*.06,.25,.745,.01,.25,.075,.002);nut([s*.062,.128,.798],Y,.0115)}
  })
  // Alt bombe, bindirmeli iki sac kuşak, üst bombe
  lathe(S.tank,[0,0,0],Y,[[0,.215],[.35,.225],[.62,.262],[.755,.32],[R,.4],[R,.43],[R,seam+.03]],72)
  lathe(S.tank,[0,0,0],Y,[[R,seam-.034],[R+.007,seam-.032],[R+.007,2.09]],72)
  lathe(S.tank,[0,0,0],Y,[[R+.007,2.05],[R+.013,2.052],[R+.013,2.12],[.79,2.19],[.72,2.262],[.58,2.33],[.38,2.383],[.16,2.41],[0,2.414]],72)
  const row=(y,r,n,off=0)=>{for(let i=0;i<n;i++){const a=2*pi*(i+off)/n,d=[Math.cos(a),0,Math.sin(a)];rivet(S.stud,[r*d[0],y,r*d[2]],d,.0115)}}
  row(.445,R,60);row(seam-.003,R+.007,60,.5);row(2.083,R+.013,60)
  // Dikey ekler: üstte ve altta şaşırtmalı kapak lamaları
  for(const [a,y0,y1,r] of [[.55,.5,seam-.045,R],[1.9,seam+.05,2.04,R+.007],[3.9,.5,seam-.045,R],[5.2,seam+.05,2.04,R+.007]])place(0,0,a,()=>{
   const g=turned([[r-.001,y0],[r+.007,y0],[r+.007,y1],[r-.001,y1]],6,pi/2-.052,.104);k.add(g,S.tank)
   for(let y=y0+.04;y<y1-.02;y+=.07)for(const s of [-1,1]){const t=s*.032;rivet(S.stud,[(r+.007)*Math.sin(t),y,(r+.007)*Math.cos(t)],[Math.sin(t),0,Math.cos(t)],.0105)}
  })
  // Lama kasnaklar ve gergileri
  for(const [y,r,a] of [[.78,R,-2.05],[1.62,R+.007,-2.75]]){
   lathe(S.cast,[0,0,0],Y,[[r,y-.026],[r+.0125,y-.0245],[r+.0125,y+.0245],[r,y+.026]],72)
   place(0,0,a,()=>{
    for(const s of [-1,1])block(S.cast,s*.03,y,r+.03,.012,.05,.05,.003)
    rod(S.bolt,[-.062,y,r+.034],[.064,y,r+.034],.0068,8);nut([.036,y,r+.034],X,.011);bolt([-.036,y,r+.034],neg(X),.011)
   })
  }
  for(const x of [-.13,.13])lathe(S.tank,[x,2.4,0],Y,[[.09,-.02],[.078,.012],[.067,.022],[.065,.085]],26)
  // İçeriye bakan yüz: levha, muayene kapağı, seviye camı
  place(0,0,-pi*.74,()=>{
   const y=1.87
   for(const s of [-1,1])rod(S.steel,[s*.15,y,.78],[s*.15,y,.842],.007,8)
   block(S.cast,0,y,.845,.4,.17,.008,.002);k.sign('DEPO',0,y,.8505,.37,.14)
   for(const s of [-1,1])for(const t of [-1,1])screw([s*.19,y+t*.075,.849],Z,.0055)
  })
  place(0,0,-pi*.74+.44,()=>{
   const y=1.43,c=[0,y,0]
   lathe(S.tank,[0,y,.7],Z,[[.21,0],[.21,.145],[.262,.147],[.262,.163]],44)
    lathe(S.rubber,[0,y,.863],Z,[[.256,0],[.256,.004]],40)
   lathe(S.tank,[0,y,.867],Z,[[.262,0],[.262,.013],[.256,.017],[.214,.018],[.196,.026],[.11,.038],[0,.042]],44)
   ring([0,y,.884],Z,.238,12,p=>nut(p,Z,.0105),.26)
   // Kapağı taşıyan kol ve tutamak
   k.tube(S.steel,[[-.05,y,.906],[-.05,y,.95],[.05,y,.95],[.05,y,.906]],.0085,16)
   rod(S.steel,[.3,y-.14,.815],[.3,y+.2,.815],.0135,14)
   for(const t of [-.1,.12]){block(S.cast,.29,y+t,.785,.05,.036,.075,.004);lathe(S.cast,[.3,y+t-.02,.815],Y,[[.0145,0],[.024,.001],[.024,.039],[.0145,.04]],18)}
   k.tube(S.steel,[[.3,y+.2,.815],[.29,y+.245,.84],[.2,y+.262,.9],[.07,y+.23,.925],[0,y+.16,.922],[0,y+.05,.908]],.0125,28)
   lathe(S.cast,[0,y+.03,.906],Z,[[.03,0],[.028,.012],[0,.015]],18)
  })
  place(0,0,-pi*.74-.38,()=>{
   const z=.885,y0=.72,y1=1.76
   for(const [y,s] of [[y0,1],[y1,-1]]){
    lathe(S.brass,[0,y,.8],Z,[[.036,0],[.036,.008],[.02,.011],[.017,.04],[.023,.05],[.023,.056],[.021,.075],[.025,.085],[.021,.097],[.013,.1],[.01,.118],[0,.12]],24)
    ring([0,y,.809],Z,.0285,3,p=>screw(p,Z,.0045))
    lathe(S.brass,[0,y,z],[0,s,0],[[.02,0],[.018,.03],[.022,.034],[.022,.056],[.015,.06],[.0118,.062]],20)
    rod(S.brass,[-.022,y,.91],[.022,y,.91],.0042,8)
    block(S.steel,0,y+s*.012,z,.092,.012,.028,.003)
   }
   for(const s of [-1,1])rod(S.steel,[s*.038,y0,z+.012],[s*.038,y1,z+.012],.0042,8)
   // Kir tutmuş camın içindeki su
   const mid=(y0+y1)/2,h=y1-y0-.1
   rod(k.levelWater??=new T.MeshStandardMaterial({color:0x24443f,roughness:.12,transparent:true,opacity:.72,envMap:k.patina.envMap,envMapIntensity:.9}),[0,y0+.05,z],[0,y0+.05+h*.63,z],.0075,14)
   rod(k.levelGlass??=new T.MeshStandardMaterial({color:0xbfd0c4,roughness:.07,transparent:true,opacity:.2,depthWrite:false,envMap:k.patina.envMap,envMapIntensity:1.2}),[0,y0+.05,z],[0,y1-.05,z],.0115,18)
   k.panel(k.texture(64,512,(c,w,H)=>{
    c.fillStyle='#b9ad8c';c.fillRect(0,0,w,H);c.fillStyle='#2b241a';c.font='bold 20px Georgia';c.textAlign='right'
    for(let i=0;i<=50;i++){const v=H-12-i*9.7;c.fillRect(0,v,i%5?14:24,i%5?2:3);if(i%10===0)c.fillText(i/10,54,v+7)}
    for(let i=0;i<260;i++){c.fillStyle=i%3?'#4a2b1433':'#e4dcc522';c.fillRect(i*37%64,i*91%512,1+i%4,1+i%9)}
   }),.0,mid,.8295,.06,h,.02)
   block(S.steel,0,mid,.8235,.07,h+.02,.008,.002)
   for(const t of [-1,1])rod(S.steel,[0,mid+t*h*.44,.8],[0,mid+t*h*.44,.822],.006,8)
  })
 }

 // Servis kapısı. Kanat içeri açılır; sürgü dış yüzde, burada yalnız cıvataları ve dili görünür.
 function serviceFrame(){
  block(S.dark,0,1.07,.006,1.1,2.14,.012,0)
  for(const s of [-1,1]){
   block(S.cast,s*.59,1.09,.05,.1,2.18,.1,.006)
   block(S.cast,s*.529,1.065,.017,.026,2.13,.032,.002)
   for(const y of [.2,.86,1.5,2.05])bolt([s*.605,y,.1],Z,.011)
  }
  block(S.cast,0,2.19,.0505,1.282,.1,.101,.006);block(S.cast,0,2.117,.017,1.034,.026,.032,.002)
  for(const x of [-.42,0,.42])bolt([x,2.19,.101],Z,.011)
  block(S.steel,0,.006,.05,1.08,.012,.11,.004)
  // Sürgü yuvaları ve aralıktan görünen diller
  for(const y of [.66,1.52]){
   block(S.steel,-.59,y,.103,.082,.15,.008,.002)
   for(const t of [-1,1])for(const u of [-1,1])screw([-.59+u*.028,y+t*.058,.107],Z,.006)
   block(S.bright,-.53,y,.058,.05,.034,.016,.002)
  }
  // Kafesli kapı lambası, cam borunun üstünde
  const c=[0,2.7,0]
  lathe(S.cast,[0,2.7,0],Z,[[.082,0],[.082,.02],[.076,.03],[.066,.034],[.066,.044],[0,.044]],32)
  ring([0,2.7,.031],Z,.0745,3,p=>screw(p,Z,.005))
  k.alarm??=new T.MeshStandardMaterial({color:0x7a1208,roughness:.18,emissive:0xa01805,emissiveIntensity:.32,envMap:k.patina.envMap,envMapIntensity:.8})
  lathe(k.alarm,[0,2.7,.044],Z,[[.056,0],[.056,.032],[.05,.055],[.034,.072],[0,.08]],28)
  for(let i=0;i<4;i++)place(0,0,0,()=>{
   const a=i*pi/4,pts=[[.068,.034],[.068,.08],[.048,.118],[0,.133],[-.048,.118],[-.068,.08],[-.068,.034]].map(([u,z])=>new T.Vector3(u*Math.cos(a),2.7+u*Math.sin(a),z))
   k.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.0032,7),S.steel)
  })
  k.add(new T.TorusGeometry(.0685,.0035,7,36),S.steel,0,2.7,.075)
  run(S.steel,[[0,2.775,.018],[0,3,.018]],.009,{seg:12})
  // Kanadın döşemede bıraktığı yay
  stain((q,w,h)=>{
   q.lineCap='round'
   for(let i=0;i<34;i++){
    const r=w*(.55+.43*((i*37)%100)/100),a=.03+((i*53)%60)/100
    q.strokeStyle=i%3?'rgba(20,15,10,.3)':'rgba(150,140,120,.16)';q.lineWidth=.6+(i%4)*.5
    q.beginPath();q.arc(w,0,r,pi-a-.35-((i*29)%50)/100,pi-a*.4);q.stroke()
   }
  },1.02,1.02,[.03,.0055,.6],{rx:-pi/2,size:512})
 }
 function serviceLeaf(){
  const w=1.036,h=2.085,y=h/2+.016,f=.085
  plank(S.tank,0,y,.06,w,h,.05,{c:.004})
  // Kıvrılmış kenar, yatay kuşaklar, perçinler
  for(const s of [-1,1]){block(S.tank,s*(w/2-.036),y,f+.003,.07,h,.008,.002);block(S.tank,0,y+s*(h/2-.036),f+.003,w-.14,.07,.008,.002)}
  for(const u of [.9,1.66])block(S.tank,0,u,f+.0045,w-.142,.075,.011,.003)
  for(const s of [-1,1])for(let i=0;i<14;i++)rivet(S.stud,[s*(w/2-.036),.1+i*.146,f+.007],Z,.0088)
  for(const u of [.052,h-.02,.9,1.66])for(let i=0;i<6;i++)rivet(S.stud,[-.36+i*.144,u,f+(u===.9||u===1.66?.01:.007)],Z,.0088)
  // Tekmelik
  block(S.steel,0,.27,f+.002,w-.15,.33,.006,.002)
  for(const s of [-1,1])for(const t of [-1,1])for(const u of [0,.41])if(s>0||u)screw([s*u,.27+t*.145,f+.005],Z,.007)
  // Havalandırma: çerçeve, arkası karanlık, eğik kanatlar
  const vy=1.3,vw=.56,vh=.4
  block(S.dark,0,vy,f-.001,vw,vh,.006,0)
  for(const s of [-1,1]){block(S.cast,s*vw/2,vy,f+.01,.032,vh+.032,.022,.004);block(S.cast,0,vy+s*vh/2,f+.01,vw-.03,.032,.022,.004);for(const t of [-1,1])screw([s*vw/2,vy+t*vh/2,f+.021],Z,.0065)}
  for(let i=0;i<9;i++)block(S.tank,0,vy-.163+i*.041,f+.0115,vw-.03,.045,.0035,.001,{rx:-.72})
  // Emaye levha
  block(S.cast,0,1.862,f+.004,.4,.112,.006,.002);k.sign('SERVİS',0,1.862,f+.0082,.38,.095)
  for(const s of [-1,1])screw([s*.187,1.862,f+.0085],Z,.0045)
  // Ağır menteşeler
  for(const u of [.33,1,1.8]){
   const x=w/2+.022
   for(let i=0;i<5;i++)lathe(i%2?S.cast:S.steel,[x,u-.0775+i*.031,f+.012],Y,[[0,0],[.0165,0],[.0178,.0015],[.0178,.0288],[.0165,.0303],[0,.0303]],18)
   for(const s of [-1,1])lathe(S.cast,[x,u+s*.0775,f+.012],[0,s,0],[[.012,0],[.0135,.006],[.008,.014],[0,.017]],14)
   const strap=new T.Shape();strap.moveTo(.02,-.05);strap.lineTo(-.13,-.045);strap.lineTo(-.3,-.022);strap.quadraticCurveTo(-.335,0,-.3,.022);strap.lineTo(-.13,.045);strap.lineTo(.02,.05);strap.closePath()
   fit.plate(S.cast,strap,.008,[x-.02,u,f+.0125],{bevel:.002})
   for(const [a,b] of [[-.06,.022],[-.06,-.022],[-.17,0],[-.28,0]])bolt([x-.02+a,u+b,f+.0165],Z,.0085,S.bolt,.007)
   block(S.cast,x+.052,u,f+.018,.07,.098,.007,.002)
   for(const t of [-1,1])bolt([x+.062,u+t*.03,f+.0215],Z,.008,S.bolt,.007)
  }
  // Dış sürgünün içeri geçen cıvataları
  for(const u of [.66,1.52]){
   block(S.steel,-.35,u,f+.0105,.2,.075,.007,.002)
   for(const a of [-.075,0,.075])nut([-.35+a,u,f+.014],Z,.0095)
  }
  handle(-.43,1.09,f+.007)
 }
 // Orijin kol yatağında değil levhanın ortasında: çağıran y−.04 verir.
 function lever(x,y,z){
  lathe(S.brass,[x,y+.04,z+.007],Z,[[.019,0],[.019,.003],[.0145,.006],[.0125,.03],[.0125,.042],[0,.043]],20)
  // Kolun kalınlığı uca doğru azalır, ucu kapıya döner.
  const c=new T.CatmullRomCurve3([[0,.04,.037],[.012,.04,.047],[.05,.038,.05],[.1,.034,.049],[.126,.033,.043],[.132,.033,.026]].map(p=>new T.Vector3(...p))),g=new T.TubeGeometry(c,26,.0095,12),p=g.attributes.position,o=new T.Vector3()
  for(let i=0;i<=26;i++){c.getPointAt(i/26,o);for(let j=0;j<=12;j++){const n=i*13+j;p.setY(n,o.y+(p.getY(n)-o.y)*(1.2-.35*i/26))}}
  g.computeVertexNormals();k.add(g,S.bright,x,y,z)
  put(new T.SphereGeometry(.0092,12,8),S.bright,[x+.132,y+.033,z+.026])
 }
 function handle(x,y,z){
  const s=new T.Shape();s.absarc(0,.1,.026,0,pi);s.absarc(0,-.1,.026,pi,2*pi);s.closePath()
  fit.plate(S.steel,s,.007,[x,y,z+.0035],{bevel:.002})
  for(const t of [-1,1])screw([x,y+t*.106,z+.007],Z,.006)
  // Anahtar deliği ve yana dönmüş kapağı
  lathe(S.dark,[x,y-.04,z+.0072],Z,[[.0065,0],[0,.0004]],14);block(S.dark,x,y-.053,z+.0071,.005,.02,.0008,0)
  rivet(S.brass,[x+.004,y-.018,z+.007],Z,.0045)
  const lid=new T.Shape();lid.absarc(0,0,.009,0,pi);lid.lineTo(-.0065,-.03);lid.quadraticCurveTo(0,-.04,.0065,-.03);lid.closePath()
  fit.plate(S.brass,lid,.002,[x+.004,y-.018,z+.0085],{bevel:.0004,rz:.95})
 }
}

// Duvar floresanı: sac gövde, iki duy, cam tüpün metal başlıkları, besleme borusu.
export function tubeLamp(k,y,w=.68){
 const {S,lathe,block,run,screw}=k.fit
 block(S.grey,0,y+.022,.032,w,.07,.064,.008)
 block(S.steel,0,y-.012,.046,w-.05,.012,.085,.004,{rx:.35})
 for(const s of [-1,1]){
  block(S.dark,s*(w/2-.045),y-.02,.082,.026,.062,.046,.006)
  lathe(S.bright,[s*(w/2-.058),y-.03,.1],[-s,0,0],[[0,0],[.0165,0],[.0175,.002],[.0175,.022],[.0165,.024]],18)
  screw([s*(w/2-.02),y+.022,.064],[0,0,1],.006)
 }
 lathe(k.warm,[-(w/2-.082),y-.03,.1],[1,0,0],[[.0155,0],[.0155,w-.164]],18)
 run(S.steel,[[w/2-.12,y+.055,.02],[w/2-.12,2.98,.02]],.009,{seg:12})
}
