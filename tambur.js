import * as T from 'three'
import * as sound from './sound.js'

// Tam ekran sayı kilidi: atölyedeki alet kutusu ve üst kattaki anahtar dolabı. Kamera dünyadaki kilidin
// kendisine yaklaşır; arkası bulanıklaşıp kararır (lens.js, focus), kilide önden yumuşak bir ışık düşer
// (torch.js, work). A/D tambur seçer, W/S ya da tekerlek çevirir. Doğru dizide kendiliğinden düşer.
// Seçili tambur ışıktan ve hareketten anlaşılır: hüzme daralıp ona döner, yuvasından öne çıkar, halkası
// ısınır; ötekiler gölgede bekler.
const {sin,cos,abs,sign,min,max,PI}=Math,STEP=PI/5
const ease=t=>t*t*(3-2*t)

// SHADE: seçilmeyenin kararması. WARM: seçilenin halkasındaki sıcaklık. NEAR: ışığın lambadan kilide yaklaşması.
const EMBER=new T.Color(0xff8a2c),warm=new T.Color(),SHADE=.62,WARM=.1,NEAR=.36
// Rakam tamburu: her adım 36°. Yaylı mandal adımı biraz aşıp yerine oturur.
export function tumbler(node){
 let turn=0,at=0,v=0
 // Tek başına parlayıp kararabilsin diye her tamburun malzemesi kendinindir; dokular ve program ortaktır.
 node.userData.tambur=true
 node.traverse(o=>{if(!o.isMesh)return;const m=o.material,n=o.material=m.clone();for(const f of ['onBeforeCompile','customProgramCacheKey'])if(Object.hasOwn(m,f))n[f]=m[f]})
 return {node,get turn(){return turn},get value(){return (turn%10+10)%10},
  spin(d=1){turn+=d},set(n){turn=at=n;v=0;node.rotation.z=-at*STEP},
  // Hareket sürüyorsa true.
  tick(dt){
   if(at===turn&&!v)return false
   const n=max(1,Math.ceil(dt*240)),h=dt/n
   for(let i=0;i<n;i++){const e=turn-at;v+=(e*560-v*(abs(e)>.6?30:21))*h;at+=v*h}
   if(abs(turn-at)<.002&&abs(v)<.03){at=turn;v=0}
   node.rotation.z=-at*STEP;return true
  }}
}

// Rakam şeridi: tamburu saran kesintisiz yüzey. Doku dikeydir: n. sıra n rakamı, sütunlar farklı kâğıtlar.
export function digitBand({r=.0634,w=.05,column=0,columns=1}={}){
 const g=new T.CylinderGeometry(r,r,w,90,1,true).rotateX(PI/2),p=g.attributes.position,uv=g.attributes.uv,n=91
 for(let i=0;i<p.count;i++){
  // f: -x yüzünden aşağı doğru dönüş. 0 rakamı önde.
  const f=(i%n)/90*2*PI;p.setXYZ(i,-r*cos(f),-r*sin(f),i<n?-w/2:w/2)
  uv.setXY(i,(column+(i<n?.015:.985))/columns,1-(f/STEP+.5)/10)
 }
 const ix=[];for(let i=0;i<90;i++)ix.push(i,i+1,i+n,i+1,i+n+1,i+n)
 g.setIndex(ix);g.computeVertexNormals();for(let i=0;i<p.count;i++){const f=(i%n)/90*2*PI;g.attributes.normal.setXYZ(i,-cos(f),-sin(f),0)}
 return g
}
// styles: [{paper,ink,font,size,wear}], her biri bir sütun.
export function digitSheet(styles){
 const W=256,H=205,c=document.createElement('canvas');c.width=W*styles.length;c.height=H*10
 const x=c.getContext('2d');let s=73;const r=()=>(s=s*48271%2147483647)/2147483647
 x.textAlign='center';x.textBaseline='middle'
 styles.forEach(({paper,ink,font,wear=1},k)=>{
  x.save();x.beginPath();x.rect(k*W,0,W,H*10);x.clip();x.fillStyle=paper;x.fillRect(k*W,0,W,H*10)
  for(let n=0;n<10;n++){
   x.fillStyle=ink;x.font=font;x.fillText(String(n),k*W+W/2,(n+.5)*H+6)
   // İki rakamın arasında mandalın çizgisi ve parmağın kiri
   x.fillStyle=ink+'50';x.fillRect(k*W,n*H-1.5,W,3)
   const g=x.createLinearGradient(0,n*H,0,(n+1)*H);g.addColorStop(0,'#2a1c0e50');g.addColorStop(.2,'#2a1c0e00');g.addColorStop(.8,'#2a1c0e00');g.addColorStop(1,'#2a1c0e50');x.fillStyle=g;x.fillRect(k*W,n*H,W,H)
  }
  // Aşınma: yalnız küçük lekeler ve ince çizikler, rakam hep okunur.
  for(let i=0;i<900*wear;i++){x.fillStyle=i%3?'#5a3f221c':'#fff6df2a';x.beginPath();x.ellipse(k*W+r()*W,r()*H*10,.6+r()**4*9,.6+r()**3*4,r()*6,0,7);x.fill()}
  for(let i=0;i<46*wear;i++){x.strokeStyle=i%2?'#3a2a1830':'#fffbe838';x.lineWidth=.8+r();x.beginPath();const a=k*W+r()*W,b=r()*H*10;x.moveTo(a,b);x.lineTo(a+(r()-.5)*24,b+30+r()*110);x.stroke()}
  for(const e of [0,1]){const g=x.createLinearGradient(k*W+(e?W-26:26),0,k*W+(e?W:0),0);g.addColorStop(0,'#1d120800');g.addColorStop(1,'#1d120866');x.fillStyle=g;x.fillRect(k*W+(e?W-26:0),0,26,H*10)}
  x.restore()
 })
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.wrapT=T.RepeatWrapping;return t
}

// fx: lens (focus, unwarp). say, notes: günlük yan yana açılabilir. comfort(): kamera konforu.
export function drumLock({cam,fx,notes,comfort=()=>false}){
 const style=document.createElement('style');style.textContent=`
#tambur{position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 48%,#0000 46%,#040805b8);opacity:0;transition:opacity .35s}#tambur.on{opacity:1}
#tambur footer{position:absolute;left:0;right:0;bottom:3%;text-align:center;font:14px Arial;color:#eee4c9;line-height:1.6;letter-spacing:0;text-shadow:0 1px 4px #000}
#tambur kbd{font:bold 14px Arial;border:1px solid #b59865;padding:2px 5px;margin:0 5px 0 12px}
#tambur i{position:absolute;left:0;top:0;width:0;height:0;border:solid transparent;border-width:0 1.5vw 1.35vw;border-bottom-color:#ffdd87;filter:drop-shadow(0 2px 3px #000);opacity:0;transition:opacity .15s}
#tambur i.alt{border-width:1.35vw 1.5vw 0;border-top-color:#ffdd87}
body:has(#tambur.on) :is(#act,#aim){display:none}
.gunluk:has(#tambur.on) #notes{left:2vw;top:8vh;width:45vw;max-height:78vh}
.gunluk:has(#tambur.on) :is(.clocks){flex-wrap:wrap}.gunluk:has(#tambur.on) .kagitlar{display:none}
.gunluk #tambur{background:none}.gunluk #tambur footer{left:47vw}`;document.head.append(style)
 const root=document.createElement('section');root.id='tambur';root.setAttribute('aria-label','Sayı kilidi')
 root.innerHTML='<i></i><i class="alt"></i><footer><kbd>A D</kbd>Tambur seç <kbd>W S</kbd>ya da tekerlek: çevir <kbd>J</kbd>Günlük <kbd>E</kbd>Bırak</footer>'
 document.body.append(root);const [up,down]=root.children
 let spec=null,k=0,on=false,sel=0,solved=0,nudge=[0,0],scroll=0,side=0,t=0,fov=60
 const eye=new T.Vector3(),look=new T.Vector3(),m=new T.Matrix4(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0),v=new T.Vector3(),right=new T.Vector3(),work={k:0,at:new T.Vector3(),to:new T.Vector3(),power:0}
 // Yakın plandaki tamburlar: yuvadaki yeri, öne doğru yönü, malzemelerinin asıl rengi. w: seçilmişlik, 0-1.
 let row=[]
 const spot=new T.Vector3()
 function gather(s){
  const nodes=[],a=s.eye.map((n,i)=>n-s.look[i]),i=a.reduce((b,n,j)=>abs(n)>abs(a[b])?j:b,0)
  s.frame.updateWorldMatrix(true,true);s.frame.traverse(o=>{if(o.userData.tambur)nodes.push(o)})
  row=s.drums.map(({at})=>{
   const p=s.frame.localToWorld(new T.Vector3(...at)),far=o=>o.getWorldPosition(v).distanceToSquared(p),node=nodes.reduce((b,o)=>far(o)<far(b)?o:b)
   const base=node.position.clone(),out=new T.Vector3().setComponent(i,sign(a[i])).transformDirection(s.frame.matrixWorld).add(node.getWorldPosition(v));node.parent.worldToLocal(out).sub(base)
   const skins=[];node.traverse(o=>{if(o.isMesh){const m=o.material;skins.push({m,color:m.color.clone(),glow:m.emissive.clone(),rim:o===node})}})
   return {node,base,out,skins,frame:s.frame,w:0}
  })
 }
 function stage(e,dt){
  row.forEach((d,i)=>{
   d.w=T.MathUtils.damp(d.w,i===sel?1:0,11,dt)
   const lift=e*d.w,dim=1-(spec.shade??SHADE)*e*(1-d.w)
   d.node.position.copy(d.base).addScaledVector(d.out,(spec.out??.004)*lift)
   for(const {m,color,glow,rim} of d.skins){m.color.copy(color).multiplyScalar(dim);m.emissive.copy(glow);if(rim)m.emissive.add(warm.copy(EMBER).multiplyScalar((spec.warm??WARM)*lift))}
  })
 }
 function close(){if(!on)return;on=false;root.classList.remove('on');up.style.opacity=down.style.opacity=0}
 function turn(d){
  spec.spin(sel,d);nudge[d>0?0:1]=1;sound.at('tambur-tik',null,{volume:.9,rate:.94+.12*Math.random()})
  // Doğru dizide kısa bir an: son tambur otursun, sonra dil düşsün. Üstünden geçip giden tambur açmaz.
  solved=spec.solved()?.52:0
 }
 return {
  // s: {frame, eye, look, lamp (yerel noktalar), fov, drums:[{at,rise}], spin(i,d), solved(), done()}
  // out: seçilenin öne çıkışı (m). shade, warm: ötekilerin kararması, halkanın sıcaklığı.
  open(s){if(on)return;spec=s;on=true;solved=s.solved()?.52:0;sel=0;scroll=0;side=notes()?.open?1:0;t=0;if(!k||row[0]?.frame!==s.frame){if(row.length)stage(0,0);gather(s);spot.set(...s.drums[0].at)}root.classList.add('on');sound.at('latch',null,{volume:.5,rate:1.1})},
  close,get active(){return on},get selected(){return sel},get spec(){return spec},
  // Kameranın açısı ve kilide düşen ışık; kapalıyken boş.
  get fov(){return on?fov:null},get work(){return work},
  input(code){
   if(!on)return
   if(code==='KeyE'){sound.at('latch',null,{volume:.35,rate:.95});close();return}
   // Günlük yandayken oklar günlüğündür, kilit WASD ile sürer.
   if(notes()?.open&&code.startsWith('Arrow'))return
   const pick={KeyD:1,ArrowRight:1,KeyA:-1,ArrowLeft:-1}[code],roll={KeyW:1,ArrowUp:1,KeyS:-1,ArrowDown:-1}[code]
   if(pick){sel=(sel+pick+spec.drums.length)%spec.drums.length;sound.at('tambur-tik',null,{volume:.35,rate:1.5})}
   else if(roll)turn(roll)
  },
  wheel(dy){if(!on||!dy)return;if(sign(dy)!==sign(scroll))scroll=0;scroll+=dy;if(abs(scroll)>=50){turn(-sign(scroll));scroll=0}},
  // pose() kamerayı koyduktan sonra çağrılır: göğüs kamerasından kilidin önüne ve geri.
  view(dt){
   if(on&&solved>0&&(solved-=dt)<=0){solved=0;const s=spec;sound.at('tambur-ac',null,{volume:1});close();s.done()}
   k=on?min(1,k+dt*1.9):max(0,k-dt*2.1);work.k=ease(k);fx.focus(work.k,0)
   if(!k){if(row.length){stage(0,0);row=[]}return}
   t+=dt;side=T.MathUtils.damp(side,notes()?.open?1:0,9,dt)
   const e=ease(k),{frame}=spec;fov=spec.fov
   frame.localToWorld(eye.set(...spec.eye));frame.localToWorld(look.set(...spec.look))
   // Günlük açılınca kilit sağ yarıya çekilir, biraz uzaklaşır.
   const d=eye.distanceTo(look),wide=d*Math.tan(fov*PI/360)*cam.aspect;right.copy(look).sub(eye).normalize().cross(Y).normalize()
   if(side>.001){v.copy(eye).sub(look).multiplyScalar(.62*side);eye.add(v);v.copy(right).multiplyScalar(-wide*1.62*.47*side);eye.add(v);look.add(v)}
   // Seçilen tambura doğru belli belirsiz kayar; elde tutulan kameranın soluğu kalır.
   const s=spec.drums[sel],lean=(s.at[spec.axis??2]-spec.look[spec.axis??2])*.06;if(!comfort()){eye.addScaledVector(Y,.0012*sin(t*1.3)).addScaledVector(right,.0010*sin(t*.9+1))}
   v.set(...spec.look);v.setComponent(spec.axis??2,v.getComponent(spec.axis??2)+lean);frame.localToWorld(v);right.set(...spec.look);frame.localToWorld(right);v.sub(right);look.add(v);eye.addScaledVector(v,.6)
   m.lookAt(eye,look,Y);q.setFromRotationMatrix(m);cam.position.lerp(eye,e);cam.quaternion.slerp(q,e);cam.updateMatrixWorld()
   fx.focus(e,cam.position.distanceTo(frame.localToWorld(right.set(...spec.look))))
   // Işık seçili tambura döner ve yaklaşır: hüzmenin göbeği bir tambur enine iner, komşusu kenarında kalır.
   right.set(...s.at);spot.lerp(right,1-Math.exp(-dt*9));work.at.set(...spec.lamp).sub(right.set(...spec.look)).multiplyScalar(NEAR).add(spot);frame.localToWorld(work.at);frame.localToWorld(work.to.copy(spot));work.power=(spec.power??150)*.8
   stage(e,dt)
   nudge=nudge.map(n=>max(0,n-dt*5))
   for(const [i,el] of [up,down].entries()){
    if(!on||k<.75){el.style.opacity=0;continue}
    v.set(...s.at);v.y+=(i?-1:1)*s.rise;frame.localToWorld(v).project(cam);const [a,b]=fx.unwarp(v.x,v.y)
    el.style.transform=`translate(${((a*.5+.5)*innerWidth).toFixed(1)}px,${((.5-b*.5)*innerHeight).toFixed(1)}px) translate(-50%,${i?0:-100}%) translateY(${((i?6:-6)*nudge[i]).toFixed(1)}px)`;el.style.opacity=.92
   }
  }}
}
