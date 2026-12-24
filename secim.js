import * as T from 'three'
import {dice,aged,readable,sheet} from './kagit.js'
import {remember} from './izler.js'
import {scrawl} from './toy-horse.js'
import * as sound from './sound.js'

// Son soru: “Bizi ona kim verdi?” Kız, cam kapının altından dört boya kalemi resmi iter. Dış kapının
// yanındaki çerçevede fotoğrafın yanında bir resimlik yer vardır. Resim istendiği kadar değiştirilir;
// dış kapıyı açmak seçimi kesinleştirir. Doğru cevap hiçbir yerde söylenmez.
const PI=Math.PI,W=.134,H=.1766
export const WHO=['hala','teyze','amca','bahçıvan']
const SAY={teyze:'Teyzem sandım. Değilmiş.',amca:'Amcam sandım. Değilmiş.',bahçıvan:'Bahçıvan sandım. Değilmiş.'}
const RED='#b3352a',BLUE='#2d5a9e',GREEN='#3d7a38',BROWN='#77481f',BLACK='#2b2723',YELLOW='#d8a426',SKIN='#e0a77a',GREY='#7d7a74'

// ── Boya kalemi ───────────────────────────────────────────────────────────────────
// Bastırılıp üst üste gidilen çizgi. Kâğıdın dişi en son bütün boyadan birden eksilir.
function kit(c,r){
 const line=(pts,col,w=12,close)=>{
  c.strokeStyle=col;c.lineCap=c.lineJoin='round'
  for(let k=0;k<3;k++){c.globalAlpha=[.8,.5,.38][k];c.lineWidth=w*(1-.2*k)*(.85+.3*r());c.beginPath();const all=close?[...pts,pts[0]]:pts
   all.forEach(([x,y],i)=>{const a=x+(r()-.5)*w*.5,b=y+(r()-.5)*w*.5;if(!i)c.moveTo(a,b);else{const [p,q]=all[i-1];c.quadraticCurveTo((p+x)/2+(r()-.5)*w*1.1,(q+y)/2+(r()-.5)*w*1.1,a,b)}});c.stroke()}
  c.globalAlpha=1
 }
 const oval=(x,y,a,b,col,w=12)=>line(Array.from({length:15},(_,i)=>{const t=i/14*2*PI*1.04-1.4;return [x+a*Math.cos(t),y+b*Math.sin(t)]}),col,w)
 // İçini karalama: kenardan yer yer taşar, köşeleri boş kalır.
 const fill=(pts,col,{step=15,w=13,lean=.5,a=.72}={})=>{
  c.save();c.beginPath();const cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cy=pts.reduce((s,p)=>s+p[1],0)/pts.length;pts.forEach(([x,y],i)=>{const q=1.035;i?c.lineTo(cx+(x-cx)*q,cy+(y-cy)*q):c.moveTo(cx+(x-cx)*q,cy+(y-cy)*q)});c.closePath();c.clip()
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs)-60,x1=Math.max(...xs)+60,y0=Math.min(...ys)-60,y1=Math.max(...ys)+60;c.strokeStyle=col;c.lineCap='round';c.lineWidth=w
  const tall=(x1-x0)*Math.abs(lean);for(let y=y0-tall;y<y1+tall;y+=step*(.7+.6*r())){c.globalAlpha=a*(.7+.4*r());c.beginPath();c.moveTo(x0,y+(r()-.5)*9);c.quadraticCurveTo((x0+x1)/2,y+(x1-x0)*lean*.5+(r()-.5)*22,x1,y+(x1-x0)*lean+(r()-.5)*9);c.stroke()}
  c.restore();c.globalAlpha=1
 }
 const blob=(x,y,a,b,col,o)=>fill(Array.from({length:18},(_,i)=>[x+a*Math.cos(i/18*2*PI),y+b*Math.sin(i/18*2*PI)]),col,o)
 const hand=(x,y,dir,col=SKIN)=>{for(let i=0;i<5;i++){const t=dir+(i-2)*.42;line([[x,y],[x+30*Math.cos(t),y+30*Math.sin(t)]],col,8)}}
 return {line,oval,fill,blob,hand}
}
const sun=(k,x,y)=>{k.blob(x,y,46,46,YELLOW,{step:11});for(let i=0;i<9;i++){const t=i*.7;k.line([[x+60*Math.cos(t),y+60*Math.sin(t)],[x+92*Math.cos(t),y+92*Math.sin(t)]],YELLOW,9)}}
const grass=(k,r)=>{k.line([[30,716],[230,708],[450,718],[672,710]],GREEN,13);for(let i=0;i<30;i++){const x=40+i*21+r()*10;k.line([[x,712],[x+(r()-.5)*16,684-r()*16]],GREEN,7)}}
const DRAW={
 // Yüzü yok: yerinde büyük, kara bir makine ve tek gözü
 hala(k,r){
  sun(k,96,92);grass(k,r)
  // Çiçekli elbise, kuşak
  const skirt=[[290,424],[414,424],[520,650],[186,650]],top=[[290,300],[414,300],[420,420],[284,420]],DRESS='#c98a5b';k.fill(skirt,DRESS,{step:15,a:.6});k.line(skirt,BROWN,12,true);k.fill(top,DRESS,{step:15,lean:-.5,a:.6});k.line(top,BROWN,12,true);k.line([[286,424],[418,422]],BLACK,15)
  for(const [x,y] of [[320,344],[384,356],[346,394],[318,476],[388,482],[352,528],[280,556],[424,560],[244,618],[326,606],[398,622],[464,612]])for(let i=0;i<5;i++)k.oval(x+10*Math.cos(i*1.26),y+10*Math.sin(i*1.26),5,5,i%2?RED:'#a8443a',6)
  for(const s of [-1,1]){k.line([[352+s*46,652],[352+s*48,704]],SKIN,13);k.line([[352+s*48,704],[352+s*82,706]],BLACK,16)}
  k.line([[292,318],[190,372],[216,262]],SKIN,16);k.hand(217,256,-1.4);k.line([[414,318],[520,372],[508,300]],SKIN,16);k.hand(508,296,-1.6);k.line([[396,222],[470,300],[508,290]],BLACK,6)
  const box=[[240,136],[464,136],[464,288],[240,288]];k.fill(box,BLACK,{step:9,w:15});k.fill(box,BLACK,{step:12,w:14,lean:-.6});k.line(box,BLACK,15,true);k.blob(352,212,56,56,'#e9e2cd',{step:7,a:1});k.oval(352,212,58,58,BLACK,13);k.oval(352,212,35,35,BLUE,10);k.blob(352,212,17,17,BLACK,{step:5,a:1})
  // Hasır şapka, siyah kurdeleli
  const brim=[[176,120],[352,98],[530,122],[516,146],[352,132],[190,144]],crown=[[262,112],[284,46],[352,30],[420,44],[444,112]];k.fill(brim,YELLOW,{step:9});k.line(brim,'#a97b1f',11,true);k.fill(crown,YELLOW,{step:9,lean:-.4});k.line(crown,'#a97b1f',11);k.line([[266,100],[352,90],[440,100]],BLACK,17)
 },
 teyze(k,r){
  // Arkada tren ve dumanı
  k.line([[28,206],[196,200]],BLACK,9);const w=[[40,130],[182,128],[182,190],[40,192]];k.fill(w,GREEN,{step:14});k.line(w,BLACK,9,true);for(const x of [70,150])k.oval(x,202,15,15,BLACK,8);for(const [x,y,q] of [[196,104,17],[228,78,23],[272,58,30]])k.oval(x,y,q*1.3,q,GREY,9)
  grass(k,r)
  const coat=[[300,306],[420,306],[470,628],[246,628]];k.fill(coat,GREEN,{step:14,lean:.35});k.line(coat,GREEN,13,true);for(const y of [380,450,520])k.oval(359,y,7,7,BLACK,8)
  for(const s of [-1,1]){k.line([[359+s*40,630],[359+s*42,702]],SKIN,13);k.line([[359+s*42,702],[359+s*74,706]],BLACK,16)}
  k.line([[306,322],[226,408],[248,476]],GREEN,17);k.hand(248,480,1.5);k.line([[414,322],[498,412],[514,520]],GREEN,17);k.hand(514,524,1.6)
  const bag=[[446,556],[606,552],[610,676],[450,680]];k.fill(bag,BROWN,{step:10});k.line(bag,BLACK,11,true);k.line([[498,554],[506,524],[552,522],[560,552]],BLACK,11);k.line([[448,602],[608,598]],BLACK,8)
  k.oval(359,226,72,80,SKIN,14);k.blob(359,226,66,74,SKIN,{step:13,a:.4});for(const s of [-1,1]){k.oval(359+s*28,216,8,11,BLACK,8);k.line([[359+s*14,192],[359+s*42,196]],BROWN,7)}k.line([[332,268],[359,256],[386,268]],RED,9)
  for(let i=0;i<9;i++)k.line([[296+i*15,166],[290+i*16,196+18*Math.abs(i-4)]],BROWN,12);k.oval(359,128,30,24,BROWN,14);k.line([[372,300],[330,312]],RED,12)
 },
 amca(k,r){
  sun(k,612,96);grass(k,r)
  const coat=[[262,302],[444,302],[462,518],[244,518]];k.fill(coat,GREY,{step:12});k.line(coat,BLACK,13,true);k.line([[322,304],[353,380],[384,304]],BLACK,9);k.line([[353,316],[343,356],[353,424],[363,356],[353,316]],RED,12)
  for(const s of [-1,1]){const x=353+s*46,leg=[[x-32,520],[x+32,520],[x+28,686],[x-28,686]];k.fill(leg,GREY,{step:13,lean:-.4});k.line(leg,BLACK,11,true);k.line([[x-14,702],[x+s*44,704]],BLACK,20)}
  k.line([[266,316],[172,420],[186,524]],GREY,24);k.hand(186,530,1.6);k.line([[440,316],[532,418],[522,524]],GREY,24);k.hand(522,530,1.5)
  k.oval(353,214,76,86,SKIN,14);k.blob(353,214,70,80,SKIN,{step:13,a:.4});for(const s of [-1,1]){k.oval(353+s*29,198,8,10,BLACK,8);k.line([[353+s*12,172],[353+s*46,164]],BLACK,12)}
  k.line([[300,240],[326,226],[353,238],[380,226],[406,240]],BLACK,19);k.line([[330,266],[376,264]],RED,8);for(let i=0;i<9;i++)k.line([[286+i*16,152-10*Math.sin(i/8*PI)],[300+i*14,124-16*Math.sin(i/8*PI)]],BLACK,15)
 },
 // Kâğıda sığmaz; ağzı çizilmemiştir.
 bahçıvan(k,r){
  grass(k,r);for(const [x,c] of [[78,RED],[128,YELLOW],[640,RED]]){k.line([[x,700],[x+4,640]],GREEN,8);for(let i=0;i<5;i++)k.oval(x+4+14*Math.cos(i*1.26),628+14*Math.sin(i*1.26),7,7,c,8)}
  // Birinin başı kesik
  k.line([[566,700],[570,636]],GREEN,8);k.oval(612,694,10,8,RED,9)
  const body=[[196,262],[520,262],[546,560],[170,560]];k.fill(body,GREEN,{step:11});k.line(body,BLACK,14,true);const apron=[[270,320],[446,320],[462,560],[254,560]];k.fill(apron,BROWN,{step:12,lean:-.5});k.line(apron,BLACK,10,true)
  for(const s of [-1,1]){const x=358+s*82;k.fill([[x-52,562],[x+52,562],[x+46,690],[x-46,690]],GREEN,{step:12,lean:-.4});k.line([[x-52,562],[x-46,690],[x+46,690],[x+52,562]],BLACK,12);k.line([[x-40,704],[x+s*66,706]],BLACK,24)}
  k.line([[204,276],[86,384],[118,486]],GREEN,34);k.hand(118,496,1.6);k.line([[512,276],[616,312],[590,196]],GREEN,34)
  // Makas gövdesi kadar büyük
  k.oval(566,214,28,34,BLACK,14);k.oval(634,206,28,34,BLACK,14);k.line([[580,184],[642,38]],GREY,24);k.line([[620,176],[562,34]],GREY,24);k.line([[562,34],[580,70]],RED,14);k.line([[642,38],[632,78]],RED,14);for(const [x,y] of [[552,96],[668,104],[606,20]])k.line([[x,y],[x+2,y+18]],RED,9)
  k.oval(352,164,94,98,SKIN,15);k.blob(352,164,86,90,SKIN,{step:13,a:.45});for(const s of [-1,1])k.blob(352+s*46,150,11,14,BLACK,{step:5,a:1});for(let i=0;i<12;i++)k.line([[268+i*15,206+22*Math.sin(i/11*PI)],[266+i*15.4,236+26*Math.sin(i/11*PI)]],GREY,8)
 }}
const NAMES={hala:'HALAM',teyze:'TEYZEM',amca:'AMCAM',bahçıvan:'BAHÇIVAN'}
export function card(c,w,h,who){
 const i=WHO.indexOf(who),r=dice(313+i*77);aged(c,w,h,{tone:['#e2d9bf','#dfd4b8','#e0d8c2','#ddd2b4'][i],seed:200+i,stains:5,fold:[[],[]]})
 const layer=document.createElement('canvas');layer.width=w;layer.height=h;const x=layer.getContext('2d');x.scale(w/704,w/704);const k=kit(x,r);DRAW[who](k,r)
 x.globalAlpha=.94;x.strokeStyle=BLACK;const size=who==='bahçıvan'?88:104,n=[...NAMES[who]].length;scrawl(x,NAMES[who],who==='bahçıvan'?44:704/2-n*size*.47,778,size,r,13);x.globalAlpha=1
 // Kâğıdın dişi: boyanın tutmadığı noktalar
 x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='destination-out';for(let j=0;j<w*h/26;j++){x.globalAlpha=.25+r()*.6;x.fillRect(r()*w,r()*h,1+r()*2.2,1+r()*1.4)}
 c.drawImage(layer,0,0)
}

// ── Çerçeve ───────────────────────────────────────────────────────────────────────
// Yerel eksen: arkası duvarda, yüzü +z. Solda fotoğraf, sağda bir resimlik göz.
const LAMP=[.0025,.188,.108]
const GAP={photo:[-.0835,0,.172,.0765],card:[.1135,0,.124,.1636]}
export function frame(k,surfaces){
 const g=new T.Group(),{S,plank,lathe}=k.fit;g.name='Boş çerçeve'
 const own=(m,c,size)=>{const n=m.clone();n.color.set(c);k.tiles.set(n,size);return n}
 const wood=own(surfaces.oak,0x5f3d26,.6),gilt=k.mat(0x9a7a3c,.5,{metalness:.45,roughnessMap:surfaces.leather.roughnessMap}),back=k.mat(0x2a2119,.95,{map:surfaces.wall.map}),hood=k.mat(0x8a6a34,.42,{metalness:.7,side:T.DoubleSide,roughnessMap:surfaces.leather.roughnessMap}),matte=k.mat(0x4b4a3a,.96,{map:surfaces.wall.map})
 const w=.43,h=.242,b=.034
 k.start(()=>{
  k.box(back,.0025,0,.003,w,h,.004)
  for(const s of [-1,1]){plank(wood,.0025+s*(w/2+b/2-.004),0,.013,b,h+2*b-.008,.026,{c:.006,size:.7});plank(wood,.0025,s*(h/2+b/2-.004),.0128,w-.006,b,.0256,{c:.006,size:.7});k.box(gilt,.0025+s*(w/2-.003),0,.0155,.004,h,.008);k.box(gilt,.0025,s*(h/2-.003),.0155,w,.004,.008)}
  const s=new T.Shape();s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);s.closePath()
  for(const [x,y,a,d] of Object.values(GAP)){const o=new T.Path();x_(o,x-.0025,y,a/2,d/2);s.holes.push(o)}
  const m=new T.ExtrudeGeometry(s,{depth:.0022,bevelThickness:.0008,bevelSize:.0008,bevelSegments:1});k.add(m,matte,.0025,0,.0092)
  // Resim lambası: üst çıtadan öne kıvrılan kol, altı açık pirinç siperlik
  k.tube(S.brass,[[.0025,h/2+.012,.02],[.0025,h/2+.05,.028],[.0025,h/2+.077,.062],[.0025,h/2+.07,.1]],.0034,18)
  for(const q of [-1,1])lathe(S.brass,[.0025+q*.088,LAMP[1]+.004,LAMP[2]],[q,0,0],[[.0165,0],[.0165,.002],[0,.004]],20)
  k.add(new T.CylinderGeometry(.0165,.0165,.176,20,1,true,-.35,PI+.7).rotateZ(PI/2),hood,.0025,LAMP[1]+.004,LAMP[2])
 })
 function x_(o,x,y,a,b){o.moveTo(x-a,y-b);o.lineTo(x-a,y+b);o.lineTo(x+a,y+b);o.lineTo(x+a,y-b);o.closePath()}
 k.flush('Boş çerçeve',g)
 // Ampul evin gücünden ayrıdır: yalnız son soruda yanar.
 const bulb=new T.MeshBasicMaterial({color:0x17130d});bulb.userData.mains=false
 const tube=new T.Mesh(new T.CapsuleGeometry(.0062,.13,4,10).rotateZ(PI/2),bulb);tube.name='Resim lambası';tube.position.set(...LAMP);g.add(tube);g.userData.bulb=bulb;return g
}

export function choice({scene,act,held,moving,say,cam,layout,izler,dirty,surfaces}){
 const k=layout.service,box=frame(k,surfaces);box.position.set(2.03,1.49,4.982);box.rotation.y=PI;scene.add(box)
 const hit=new T.Mesh(new T.BoxGeometry(.52,.34,.06),new T.MeshBasicMaterial());hit.visible=false;hit.position.z=.02;box.add(hit)
 box.updateMatrixWorld(true)
 const inFrame=([x,y],z)=>({pos:new T.Vector3(x,y,z).applyMatrix4(box.matrixWorld),quat:box.getWorldQuaternion(new T.Quaternion())})
 // Çerçeveye giren fotoğraf, çekmecedekinin aynısı
 const print=new T.Mesh(new T.PlaneGeometry(.178,.0815),new T.MeshStandardMaterial({color:0xcfc6b2,roughness:.8}));print.visible=false;print.castShadow=false
 {const t=new T.CanvasTexture(izler.photo.pages[0]);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;print.material.map=t;const p=inFrame(GAP.photo,.0078);print.position.copy(p.pos);print.quaternion.copy(p.quat);scene.add(print)}
 const glow={value:.88};let open=false,dealt=0,carried=null,shown=null,idle=0,wait=14,was=0,lamp=0
 const FLOOR=[[-.52,-3.72,.3],[-.08,-3.3,-.22],[.36,-3.66,.16],[.8,-3.26,-.34]]
 const offset=new T.Vector3(),turn=new T.Quaternion(),tilt=new T.Quaternion().setFromEuler(new T.Euler(-.42,.3,.1))
 const cards=WHO.map((who,i)=>{
  const s=sheet({name:'Resim · '+who,w:W,h:H,px:704,front:(c,w,h)=>card(c,w,h,who),tone:'#ded4ba',seed:80+i,curl:.0035}),g=s.group,[x,z,a]=FLOOR[i]
  const lie=new T.Quaternion().setFromEuler(new T.Euler(-PI/2,PI+a,0,'YXZ')),floor={pos:new T.Vector3(x,.0045+.0006*i,z),quat:lie}
  const o={who,sheet:s,group:g,state:'kapida',t:0,floor,start:new T.Vector3(x*.72,.004,-5.02),spin:(i%2?1:-1)*.5}
  s.near.value=0;g.visible=false;scene.add(g);const h=new T.Mesh(new T.BoxGeometry(W*1.35,H*1.3,.05),new T.MeshBasicMaterial());h.visible=false;g.add(h)
  // Alınan resim önce elde incelenir, bırakınca solda taşınır.
  act.add({targets:[h],range:2.35,enabled:()=>open&&!held.holding&&(o.state==='yerde'||o.state==='cercevede'&&!carried),label:()=>o.state==='yerde'?'Resmi al':'Resmi çıkar',use(){
   if(carried)drop(carried);if(shown===o)shown=null
   carried=o;idle=0;const from=o.state==='yerde'?o.floor:inFrame(GAP.card,.0072);o.state='elde';let settled=false
   held.pick(g,{distance:.25,rise:.012,verb:'Al',home(){if(held.settled)settled=true;return settled?hold():from},onStart(){sound.sfx('page');g.traverse(m=>m.castShadow=false);dirty()},onEnd(){o.state='tasinan';sound.sfx('page')}})
  }})
  return o
 })
 const hold=()=>({pos:offset.set(-.155,-.115,-.33).applyMatrix4(cam.matrixWorld).clone(),quat:turn.copy(cam.quaternion).multiply(tilt).clone()})
 function drop(o){o.state='yerde';o.group.position.copy(o.floor.pos);o.group.quaternion.copy(o.floor.quat);o.group.traverse(m=>{if(m.isMesh)m.castShadow=true});if(carried===o)carried=null;dirty()}
 function mount(){
  const o=carried;if(shown)drop(shown)
  shown=o;carried=null;o.state='cercevede';const p=inFrame(GAP.card,.0072);o.group.position.copy(p.pos);o.group.quaternion.copy(p.quat);sound.sfx('page');sound.at('cam-tik',[2.03,1.49,4.95],{volume:.35});dirty()
 }
 const label=()=>!print.visible&&izler.photo.owned?'Fotoğrafı yerleştir':print.visible&&carried?'Resmi yerleştir':'İncele'
 act.add({targets:[hit],range:2,enabled:()=>!held.holding&&!(open&&print.visible&&shown&&!carried),label,use(){
  idle=0
  if(!print.visible&&izler.photo.owned){print.visible=true;sound.sfx('page');sound.at('cam-tik',[2.03,1.49,4.95],{volume:.35});dirty();say(open?'Fotoğraf yerine oturdu. Yanında bir resimlik yer kaldı.':'Fotoğraf yerine oturdu. Yanındaki küçük göz hâlâ boş.',3400);return}
  if(print.visible&&carried){mount();return}
  say(print.visible?'Fotoğrafın yanında bir resimlik yer var.':open?'Geniş göz boş. Konsolun sağ çekmecesindeki fotoğraf buraya aitti.':'Boş bir çerçeve. Bir geniş, bir küçük gözü var.',3800)
 }})
 // Resim lambası dört resim de içeri girince yanar; ışığı, yüzlere vuran ortak ışıktır (main.js, face).
 const at=new T.Vector3(...LAMP).applyMatrix4(box.matrixWorld),bulb=box.userData.bulb,cold=bulb.color.clone(),hot=new T.Color(2.1,1.45,.74)
 function shine(dt){
  const {face,power}=izler.stage
  if(!lamp){sound.at('button',at.toArray(),{volume:.45});face.color.setHex(0xffc07c);face.distance=2.4;face.position.copy(at)}
  lamp=Math.min(1,lamp+dt/1.6);const k=lamp*lamp*(3-2*lamp)*Math.min(1,power.at('A')/.3);face.intensity=.34*k;bulb.color.lerpColors(cold,hot,k)
 }
 // Bu dört resim de evin gücüne bağlandıktan sonra ışığını kameraya göre ayarlar.
 moving.push({tick(dt){
  // Hatırlatma ve lamba oyunun saatini izler: duraklayınca onlar da durur.
  const now=izler.stage?.clock?.()??0,step=Math.max(0,now-was);was=now
  if(dealt===4&&step)shine(step)
  for(const o of cards){
   const to=o.state==='elde'?1:o.state==='tasinan'?.8:o.state==='cercevede'?.88:.5;if(o.group.visible)o.sheet.near.value=T.MathUtils.damp(o.sheet.near.value,to,8,dt)
   if(o.state==='geliyor'){o.t=Math.min(1,o.t+dt/.95);const e=1-(1-o.t)**3;o.group.position.lerpVectors(o.start,o.floor.pos,e);o.group.quaternion.setFromEuler(new T.Euler(-PI/2,PI+FLOOR[cards.indexOf(o)][2]+o.spin*(1-e),0,'YXZ'));if(o.t===1){o.state='yerde';dirty()}}
   if(o.state==='tasinan'){const h=hold();o.group.position.copy(h.pos);o.group.quaternion.copy(h.quat)}
  }
  if(open&&dealt===4&&!shown&&(idle+=step)>wait&&!held.holding){idle=0;wait=32;say(carried?'Kapının yanındaki çerçevede bir resimlik yer var.':'Yerdeki resimlere bakmalıyım.',3600)}
  return false
 }})
 return {box,cards,
  get open(){return open},get dealt(){return dealt},get chosen(){return shown?.who??null},get carrying(){return carried?.who??null},get framed(){return print.visible},
  bind(){for(const o of cards)for(const m of o.sheet.materials)readable(m,o.sheet.near);readable(print.material,glow)},
  // Sıradaki resim kapının altından içeri kayar.
  slide(i){open=true;dealt=i+1;const o=cards[i];o.group.visible=true;o.group.position.copy(o.start);o.group.quaternion.copy(o.floor.quat);o.state='geliyor';o.t=0;sound.at('kart-itis',[o.start.x,.05,-4.8],{volume:1,near:2})},
  // Dış kapı: çerçeve tamamlanmadan açılmaz.
  settled(){
   if(print.visible&&shown)return true
   sound.sfx('locked');idle=0
   say(!open?'Kilit boşaldı ama kapı yerinden oynamıyor.':!print.visible?izler.photo.owned?'Açılmıyor. Yanındaki çerçevenin iki gözü de boş.':'Açılmıyor. Yanındaki çerçeve boş; fotoğraf hâlâ konsolun çekmecesinde.':'Açılmıyor. Çerçevede bir resimlik yer boş.',3800);return false
  },
  // Geliştirme ve sınama (oyun.secim.sec('hala')): fotoğrafı ve resmi çerçeveye doğrudan koyar.
  sec(who){izler.photo.owned=open=true;print.visible=true;dealt=4;for(const o of cards)if(o.state==='kapida'||o.state==='geliyor'){o.group.visible=true;drop(o)}if(carried)drop(carried);if(shown?.who!==who){carried=cards.find(o=>o.who===who);mount()}return true},
  wrong(who){if(SAY[who])remember(SAY[who])}
 }
}
