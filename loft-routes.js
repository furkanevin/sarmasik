import * as T from 'three'
import {brassKey} from './lock-plate.js'

export const X=-1.75,Z=-5.69,KEY=[X+.135,.703,Z-.388]
export const WEDGE=[X+.31,.022,Z-.265],PLIERS=[-3.45,.862,-6.37]
export const NAILS=[[-1.99,.006,-5.68],[-1.51,.006,-5.68]],HOLE=[-1.75,0,-5.68]

const {sin,cos,abs,min,max,PI}=Math
const dice=s=>()=>(s=Math.imul(s,48271)>>>0)/4294967296

function leafGeo(l,up){
 const p=(u,w,h)=>[u*l,h*l,w*l],P=[[0,0],[.2,.13],[.45,.17],[.74,.1],[1,0]],pos=[]
 for(let i=1;i<5;i++)for(const e of [-1,1]){
  const [u,w]=P[i-1],[q,b]=P[i],h=t=>up*t-.18*t*t
  const A=p(u,0,h(u)),B=p(q,0,h(q)),C=p(q,e*b,h(q)+b*.55),D=p(u,e*w,h(u)+w*.55)
  pos.push(...A,...B,...C,...A,...C,...D)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
 g.computeVertexNormals();return g
}

export function routes(scene,k,root,FLOOR,{wood,oak,iron,floor,dry,linen,splinter,cordM}){
 const {box,contact,tube}=k,{S,plank,block,rivet,rod,lathe,plate}=k.fit
 const group=(name,parent=root,vis=false)=>{
  const o=new T.Group();o.name=name;o.visible=vis;parent.add(o);return o
 }
 const hitBox=(parent,w,h,d,x=0,y=0,z=0)=>{
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial())
  m.position.set(x,y,z);m.visible=false;parent.add(m);return m
 }

 // ── Sandık (uyuyan ve baca kipleri paylaşır) ────────────────────────────────────
 const chest=group('Sandık')
 chest.position.set(X,FLOOR,Z)
 k.start(()=>{
  for(let i=0;i<4;i++){
   for(const s of [-1,1]){
    plank(wood,0,.078+.088*i,s*.249,.81,.087,.03,{c:.004,seed:s+i})
    plank(oak,s*.39,.078+.088*i,0,.03,.087,.47,{c:.003,seed:s+i})
   }
   plank(wood,0,.411,(i-1.5)*.134,.832,.047,.133,{c:.005,seed:i*7})
  }
  for(const x of [-.31,.31]){
   for(const z of [-.19,.19])block(oak,x,.025,z,.093,.05,.084,.005)
   block(iron,x,.209,-.267,.04,.356,.007,.003)
   block(iron,x,.436,0,.04,.005,.528,.002)
   for(const y of [.06,.17,.35])rivet(S.bolt,[x,y,-.273],[0,0,-1],.005)
  }
  block(iron,0,.248,-.269,.147,.077,.008,.004)
  tube(S.brass,[[-.057,.257,-.272],[-.054,.234,-.307],[-.045,.19,-.32],[.045,.19,-.32],[.054,.234,-.307],[.057,.257,-.272]],.007,18)
  contact(0,0,1.27,.94)
 })
 k.flush('Sandık',chest)

 // ── Uyuyan kip: kucaktaki anahtar ───────────────────────────────────────────────
 const lap=group('Kucaktaki anahtar')
 lap.position.set(KEY[0],FLOOR+KEY[1],KEY[2])
 k.start(()=>{
  tube(iron,[[.052,.107,.254],[.046,.058,.19],[.033,.033,.132],[.018,.014,.06],[.004,.024,.037]],.004,18)
  k.add(new T.TorusGeometry(.023,.0031,8,24),S.brass,.004,.02,.06,.37,.38)
 })
 k.flush('Kösele',lap)
 const key=new T.Group();lap.add(key);key.rotation.set(.06,1.23,-.28,'YXZ');brassKey(k,key,{scale:.78})
 key.traverse(o=>{if(o.material){o.material.metalness=.48;o.material.emissive.setHex(0x59340e);o.material.emissiveIntensity=.31}})

 // ── Baca Adım 1: hava akımı ipuçları (kıpırdayan bez şeridi + kuru yapraklar) ───
 const draft=group('Hava akımı')
 const stripGeo=new T.PlaneGeometry(.038,.27,2,14)
 stripGeo.translate(0,-.135,0)
 const stripBase=Float32Array.from(stripGeo.attributes.position.array)
 // Güney duvarında sandığın hemen yanındaki küçük çividen sarkan yıpranmış bez şeridi.
 const ribbon=new T.Mesh(stripGeo,linen);ribbon.name='Bez şeridi'
 ribbon.position.set(X+.49,FLOOR+.29,-5.355);ribbon.rotation.y=.12;draft.add(ribbon)
 const pin=new T.Mesh(new T.CylinderGeometry(.003,.003,.026,8).rotateX(PI/2),S.bolt)
 pin.position.set(X+.49,FLOOR+.29,-5.343);draft.add(pin)
 // Sandığın sağ ön köşesindeki demir şeritten sarkan ince ip ucu (sandıkla taşınır).
 const cordGeo=new T.PlaneGeometry(.008,.22,1,10);cordGeo.translate(0,-.11,0)
 const cordBase=Float32Array.from(cordGeo.attributes.position.array)
 const cordStrip=new T.Mesh(cordGeo,cordM);cordStrip.name='İp ucu'
 cordStrip.position.set(.415,.25,-.18);cordStrip.rotation.y=-.35;cordStrip.visible=false;chest.add(cordStrip)
 // Sandığın ön ve yan dibindeki 12 kuru yaprak: esintide ara sıra havalanıp oynar.
 const rLeaf=dice(911),leaves=[]
 for(let i=0;i<12;i++){
  const m=new T.Mesh(leafGeo(.036+.024*rLeaf(),.12*rLeaf()),dry[i%3])
  const lx=X-.44+rLeaf()*.96,lz=Z-.28-rLeaf()*.30,ry=rLeaf()*2*PI
  m.position.set(lx,FLOOR+.005,lz);m.rotation.y=ry;draft.add(m)
  leaves.push({mesh:m,x:lx,z:lz,ry,phase:rLeaf()*6.28,cool:.4+rLeaf()*2.4,t:0,dur:0,dir:rLeaf()*6.28})
 }

 // ── Baca Adım 2a: sandığın sağ ön ayağına çakılı küçük tahta takoz ─────────────
 const wedge=group('Tahta takoz')
 wedge.position.set(WEDGE[0],FLOOR,WEDGE[2])
 k.start(()=>{
  // Kama kesitli meşe takoz: kalın sırtı (+z) sandık ayağına dayalı, ince ucu (-z) öne bakar.
  const s=new T.Shape()
  s.moveTo(-.056,0);s.lineTo(.034,0);s.lineTo(.034,.044);s.lineTo(-.056,.012);s.closePath()
  plate(oak,s,.052,[0,0,0],{bevel:.0025,ry:-PI/2})
  // Ortasından döşemeye hafif eğik çakılmış paslı çivi.
  rod(S.bolt,[0,.002,-.008],[.003,.036,-.014],.0022,8)
  rivet(S.bolt,[.003,.035,-.014],[0,1,-.2],.0055)
  contact(0,0,.13,.16,.001)
 })
 k.flush('Tahta takoz',wedge)
 const wedgeHit=hitBox(wedge,.14,.08,.15,0,.03,-.01)

 // ── Baca Adım 2b: tezgâhtaki demir kerpeten ─────────────────────────────────────
 const pliers=group('Kerpeten')
 pliers.position.set(PLIERS[0],FLOOR+PLIERS[1],PLIERS[2]);pliers.rotation.y=.42
 k.start(()=>{
  for(const s of [-1,1]){
   // Kavisli çivi sökme çenesi (yarım ay profil, uçta keskin ağız).
   const jaw=new T.Shape()
   jaw.moveTo(0,-.008);jaw.bezierCurveTo(s*.026,-.012,s*.032,.024,s*.003,.046)
   jaw.lineTo(s*.002,.038);jaw.bezierCurveTo(s*.02,.02,s*.016,-.002,0,-.001);jaw.closePath()
   plate(S.tool,jaw,.012,[0,.009,0],{bevel:.0014,rx:PI/2})
   // Dövme demir uzun sap (hafif içbükey, uçta incelir).
   tube(S.cast,[[s*.005,.009,-.005],[s*.017,.009,-.042],[s*.023,.009,-.092],[s*.021,.0085,-.142],[s*.014,.008,-.175]],.0048,20)
  }
  // Mafsal diski ve parlak perçin pimi.
  lathe(S.steel,[0,.003,0],[0,1,0],[[0,0],[.013,0],[.013,.013],[0,.0135]],18)
  rivet(S.bright,[0,.0162,0],[0,1,0],.0058)
  contact(0,-.06,.11,.25,.001)
 })
 k.flush('Kerpeten',pliers)
 const pliersHit=hitBox(pliers,.14,.06,.26,0,.02,-.06)

 // ── Baca Adım 3: üç döşeme tahtası, iki yeni çivi ve alttaki karanlık boşluk ───
 // Her kipte döşeme deliğini kapatır; yalnız baca kipinde yeni çiviler görünür ve açılır.
 const planks=group('Döşeme tahtaları',root,true)
 const backPlank=group('Arka tahta',planks,true)
 const midPlank=group('Orta tahta',planks,true)
 const frontPlank=group('Ön tahta',planks,true)
 // Arka tahta (sabit, eski paslı gömük çiviler).
 backPlank.position.set(X,FLOOR,-5.507)
 k.start(()=>{
  plank(floor,0,-.014,0,.616,.028,.17,{c:.002,size:3.1,seed:11})
  for(const x of [-.24,.24])rivet(S.cast,[x,.0005,0],[0,1,0],.0045)
 })
 k.flush('Arka tahta',backPlank)
 // Orta tahta (kaldırılır): sol ve sağ ucunda taze kıymık halkası.
 midPlank.position.set(X,FLOOR,-5.68)
 k.start(()=>{
  plank(floor,0,-.014,0,.616,.028,.17,{c:.0025,size:3.1,seed:23})
  for(const x of [-.24,.24])for(let i=0;i<3;i++)block(splinter,x+(i-1)*.008,.0005,(i%2?1:-1)*.009,.014,.0016,.004,.0005)
 })
 k.flush('Orta tahta',midPlank)
 const midHit=hitBox(midPlank,.62,.08,.18,0,.02,0)
 // Ön tahta (gevşek; orta tahta kalkınca yana kayıp omuz genişliğinde delik açar).
 frontPlank.position.set(X,FLOOR,-5.853)
 k.start(()=>{
  plank(floor,0,-.014,0,.616,.028,.17,{c:.0025,size:3.1,seed:37})
 })
 k.flush('Ön tahta',frontPlank)

 // İki yeni parlak çelik çivi (orta tahtanın iki ucunda, başları ~6 mm dışarıda).
 const nails=NAILS.map(([nx,,nz],i)=>{
  const g=group('Yeni çivi '+(i+1),root,false)
  g.position.set(nx,FLOOR,nz)
  k.start(()=>{
   rod(S.bright,[0,-.024,0],[0,.0075,0],.0026,10)
   lathe(S.bright,[0,.007,0],[0,1,0],[[0,0],[.0075,0],[.0075,.0024],[.004,.003],[0,.0032]],14)
  })
  k.flush('Yeni çivi',g)
  const hit=hitBox(g,.11,.06,.11,0,.015,0)
  return {group:g,hit,home:[nx,FLOOR,nz]}
 })

 // Tahta kalkınca görünen sığ karanlık boşluk (kirişler + altta B1 floresan ışığı çizgisi).
 const shaft=group('Döşeme altı')
 shaft.position.set(X,FLOOR,-5.68)
 const dark=new T.MeshBasicMaterial({color:0x070807});dark.userData.mains=false
 const slitGlow=new T.MeshBasicMaterial({color:0x7fb8a8});slitGlow.userData.mains=false
 k.start(()=>{
  const w=.62,d=.52,h=.34
  box(dark,0,-h,0,w+.02,.02,d+.02)
  for(const s of [-1,1]){
   box(dark,s*(w/2+.01),-h/2-.015,0,.02,h,d+.02)
   box(dark,0,-h/2-.015,s*(d/2+.01),w+.02,h,.02)
  }
  for(const x of [-.27,.27])plank(oak,x,-.16,0,.055,.16,d-.02,{c:.003})
  // Altta B1 asma tavanının çıtasından sızan ince soğuk floresan ışığı.
  box(slitGlow,0,-h+.014,-.18,w-.04,.004,.012)
  box(slitGlow,0,-h+.014,.14,w-.04,.004,.012)
  box(slitGlow,-.26,-h+.014,0,.01,.004,d-.04)
 })
 k.flush('Döşeme altı',shaft)
 const holeHit=hitBox(shaft,.58,.14,.42,0,-.02,-.04)

 // ── Gerçek B1 tavanı üstündeki dar servis boşluğu (tünel) ──────────────────────
 // Dünya yüksekliği y=2.668..3.228 (kamera y=2.76 < 2.78: visibility.js B1'i canlı çizer!).
 const tunnel=group('Servis bacası',scene,false)
 tunnel.position.set(-1.5,2.668,0)
 const tU={
  manX:{value:-9},manZ:{value:-6.76},manOn:{value:0},manLook:{value:0},
  b1Pow:{value:1},crackZ:{value:-7.96},crackAmt:{value:0},camZ:{value:-5.7}
 }
 const tMat=(m,slot=false)=>{
  const n=new T.MeshBasicMaterial({map:slot?null:m.map,color:slot?0xffffff:m.color})
  n.userData={mains:false,cell:'B1'}
  n.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,tU)
   sh.vertexShader='varying vec3 wp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;')
   sh.fragmentShader=`varying vec3 wp;uniform float manX,manZ,manOn,manLook,b1Pow,crackZ,crackAmt,camZ;\n`+sh.fragmentShader.replace('#include <opaque_fragment>',`
    float gz=abs(fract((wp.z+8.86)/.6+.5)-.5)*.6;
    float gx=abs(fract(wp.x/.6+.5)-.5)*.6;
    float slitZ=exp(-gz*gz*240.),slitX=exp(-gx*gx*160.);
    float up=max(0.,wp.y-2.668);
    float glow=(slitZ+.48*slitX)*exp(-up*2.6);
    vec2 md=vec2(wp.x-manX,wp.z-manZ);
    float mr=mix(.48,.74,manLook);
    float shadow=1.-manOn*(.88+.09*manLook)*exp(-dot(md,md)/(mr*mr));
    float cd=abs(wp.z-crackZ);
    float crack=crackAmt*smoothstep(.35,.22,cd)*smoothstep(.16,.29,cd)*2.2;
    vec3 fl=vec3(.74,.96,.90)*max(.09,b1Pow);
    vec3 warm=vec3(.88,.52,.22)*.52*smoothstep(-6.25,-5.5,wp.z);
    float nearEye=.08+.10*exp(-abs(wp.z-camZ)*1.4);
    outgoingLight=${slot
     ?'fl*(.32+1.25*(slitZ+slitX*.7)+crack)*shadow'
     :'diffuseColor.rgb*(vec3(.52,.55,.52)*nearEye+fl*(.14+.92*glow+crack)*shadow+warm)'};
    #include <opaque_fragment>`)
  }
  n.customProgramCacheKey=()=>'baca-t-'+slot
  return n
 }
 const tPlank=tMat(wood),tBeam=tMat(oak),tPipe=tMat(iron),tTile=tMat(floor),tSlit=tMat(null,true)
 // Sabit tünel gövdesi: yan duvarlar, üst kirişler, tesisat boruları (z: -5.45 .. -9.55).
 k.start(()=>{
  const zMid=-7.5,len=4.1
  for(const s of [-1,1]){
   for(let i=0;i<4;i++)plank(tPlank,s*.322,.07+i*.14,zMid,.032,.136,len,{c:.002,seed:i*3+s})
   // Yandan geçen eski tesisat boruları ve kelepçeleri.
   tube(tPipe,[[s*.265,.15,-5.5],[s*.268,.155,-7.1],[s*.262,.148,-8.4],[s*.265,.15,-9.5]],.016,28)
   if(s<0)tube(tPipe,[[-.265,.21,-5.5],[-.262,.215,-7.6],[-.266,.208,-9.5]],.013,24)
  }
  // Üst döşeme altı tahtaları ve enine kirişler (omuz omuza alçak tavan y=0.56).
  for(let i=0;i<26;i++)plank(tPlank,0,.565,-5.48-i*.158,.68,.028,.154,{c:.002,seed:i+3})
  for(let r=4;r>=-1;r--){
   const z=-8.86+r*.6
   for(const s of [-1,1])plank(tBeam,s*.295,.28,z,.042,.56,.046,{c:.003})
   plank(tBeam,0,.525,z,.63,.065,.055,{c:.004})
   // Çıta yarığından sızan ışık şeridi (enine çıta).
   box(tSlit,0,.002,z,.59,.004,.016)
  }
  // Boyuna yan çıta yarıkları.
  for(const s of [-1,1])box(tSlit,s*.295,.002,zMid,.014,.004,len)
  // Giriş ucu arka kapağı ve giriş tabanı (-5.86 .. -5.45).
  box(dark,0,.28,-5.44,.66,.58,.02)
  plank(tTile,0,.007,-5.655,.584,.012,.39,{c:.002,seed:9})
 })
 k.flush('Servis bacası',tunnel)
 // Hareketli son duvar: seçilen hedef panelin arkasına oturur.
 const backWall=new T.Mesh(new T.BoxGeometry(.66,.58,.02),dark)
 backWall.name='Baca son duvarı';backWall.position.set(0,.28,-8.28);tunnel.add(backWall)
 // Her B1 satırı (ri = 4..-1) için ayrı kırılabilir/açılabilir taban dilimi.
 const floorTiles=new Map()
 for(let ri=4;ri>=-1;ri--){
  const cz=-8.86+(ri+.5)*.6
  const g=new T.BoxGeometry(.584,.012,.584)
  const m=new T.Mesh(g,tTile);m.name='Baca tabanı '+ri;m.position.set(0,.007,cz);tunnel.add(m)
  floorTiles.set(ri,m)
 }
 tunnel.traverse(o=>{if(o.isMesh){o.userData.cell='B1';o.castShadow=false}})

 let draftTime=0
 function tickDraft(dt,active){
  if(!active||!draft.visible)return
  draftTime+=dt
  // Düzensiz, nefes gibi yükselen hava akımı.
  const gust=.42+.58*pow01(.5+.35*sin(draftTime*1.85)+.28*sin(draftTime*.73+1.2)+.22*sin(draftTime*3.9+.4))
  // Bez şeridi deformasyonu: ucu esintiyle yukarı-dışarı dalgalanır.
  const sp=stripGeo.attributes.position
  for(let i=0;i<sp.count;i++){
   const bx=stripBase[i*3],by=stripBase[i*3+1],t=min(1,-by/.27),t2=t*t
   const sway=(.018+.052*gust)*t2*sin(draftTime*4.2-t*3.1)+.014*t*gust*cos(draftTime*7.1-t*5)
   const lift=(.028+.055*gust)*t2*(.5+.5*sin(draftTime*2.3-t*2))
   sp.setXYZ(i,bx+sway*.65,by+lift*.45,-lift-abs(sway)*.25)
  }
  sp.needsUpdate=true;stripGeo.computeVertexNormals()
  // İnce ip ucu.
  const cp=cordGeo.attributes.position
  for(let i=0;i<cp.count;i++){
   const bx=cordBase[i*3],by=cordBase[i*3+1],t=min(1,-by/.22)
   cp.setXYZ(i,bx+.026*gust*t*t*sin(draftTime*5.1-t*2.8),by,.035*gust*t*t*(.5+.5*cos(draftTime*3.2-t*2)))
  }
  cp.needsUpdate=true
  // Kuru yapraklar: ara sıra birkaçı hafifçe havalanıp kayar.
  for(const l of leaves){
   if(l.dur>0){
    l.t+=dt
    const u=min(1,l.t/l.dur),arc=sin(u*PI)
    l.mesh.position.set(l.x+cos(l.dir)*.022*arc,FLOOR+.005+(.008+.012*gust)*arc,l.z+sin(l.dir)*.022*arc)
    l.mesh.rotation.set(.26*arc*sin(u*11),l.ry+.34*arc,.22*arc*cos(u*9))
    if(l.t>=l.dur){l.dur=0;l.cool=1.4+Math.random()*3.2;l.mesh.position.set(l.x,FLOOR+.005,l.z);l.mesh.rotation.set(0,l.ry,0)}
   }else if((l.cool-=dt*(.5+gust))<=0){
    l.t=0;l.dur=.42+Math.random()*.48;l.dir=Math.random()*2*PI
   }
  }
 }
 const pow01=v=>min(1,max(0,v))

 // Takoz animasyonları.
 function setWedge(e,jiggle=0){
  if(jiggle){
   wedge.position.set(WEDGE[0]+.004*sin(jiggle*48),FLOOR+.003*abs(sin(jiggle*24)),WEDGE[2])
   wedge.rotation.set(0,0,.06*sin(jiggle*48))
   return
  }
  const arc=sin(e*PI)
  wedge.position.set(WEDGE[0]+.18*e,FLOOR+.075*arc+.012*e,WEDGE[2]-.10*e)
  wedge.rotation.set(.22*arc,.45*e,1.48*e)
 }
 function setNail(i,e){
  const n=nails[i]
  if(e<=0){n.group.position.set(...n.home);n.group.rotation.set(0,0,0);return}
  // Çivi yukarı çekilir, sonra arka tahtanın üstüne yatık bırakılır.
  const lift=min(1,e/.55),drop=max(0,(e-.55)/.45)
  const tx=X+(i?.18:-.18),tz=-5.52
  n.group.position.set(
   n.home[0]+(tx-n.home[0])*drop,
   FLOOR+.055*lift*(1-drop)+.004*drop,
   n.home[2]+(tz-n.home[2])*drop
  )
  n.group.rotation.set(drop*PI/2,drop*(i?-.7:.6),.16*sin(lift*PI)*(1-drop))
 }
 function setBoard(e){
  // Orta tahta kalkıp sandık boşluğunun doğu kenarına yatırılır; ön tahta yana kayar.
  const arc=sin(e*PI)
  midPlank.position.set(X+.46*e,FLOOR+.24*arc+.022*e,-5.68-.05*e)
  midPlank.rotation.set(.12*e,.38*e,-.18*arc-.12*e)
  frontPlank.position.set(X+.19*e,FLOOR,-5.853-.09*e)
  frontPlank.rotation.set(0,-.24*e,0)
 }

 function setupTunnel(slot){
  tunnel.position.set(slot.cx,2.668,0)
  backWall.position.set(0,.28,slot.cz-.32)
  for(const m of floorTiles.values())m.visible=true
  tU.manOn.value=0;tU.manLook.value=0;tU.crackAmt.value=0;tU.crackZ.value=slot.cz
 }
 function openTunnelTile(ri){
  const m=floorTiles.get(ri)
  if(m)m.visible=false
 }

 return {
  chest,lap,wedge,wedgeHit,pliers,pliersHit,draft,planks,midPlank,midHit,frontPlank,nails,shaft,holeHit,
  tunnel,tU,tickDraft,setWedge,setNail,setBoard,setupTunnel,openTunnelTile,
  set(mode){
   const baca=mode==='baca'
   chest.visible=!!mode;chest.position.set(X,FLOOR,Z);chest.rotation.set(0,0,0)
   lap.visible=mode==='uyuyan'
   draft.visible=wedge.visible=pliers.visible=shaft.visible=cordStrip.visible=baca
   setWedge(0);setBoard(0)
   nails.forEach((n,i)=>{n.group.visible=baca;setNail(i,0)})
   tunnel.visible=false
  }
 }
}
