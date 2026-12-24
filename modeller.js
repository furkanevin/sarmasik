import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {room} from './room.js'
import {house,ROOMS} from './layout.js'
import {stackBooks} from './books.js'
import {puzzles} from './puzzles.js'
import {motion,proxy} from './interact.js'
import {cutouts} from './cctv.js'
import {props as houseProps} from './props.js'
import {houseExtras} from './extras.js'
import {handModel} from './held-torch.js'
import {echoHall} from './echo.js'
import {createBasibos} from './basibos.js'
import {loft as buildLoft,FLOOR} from './loft.js'
import {keyCabinet} from './key-cabinet.js'
import {bellowsCamera} from './makine.js'
import {frame as emptyFrame} from './secim.js'
import {GROUPS} from './modeller-liste.js'

// Oyundaki bütün modeller, değerlendirme için aynı ışıkta yan yana. Ev oyundaki gibi kurulur
// ama hiç çizilmez; her model birleşik örgülerden kendi kutusuyla ayrılır. Köşeler dünya
// konumunda kalır: kir ve dolgu ışığı oyundaki yerine göre hesaplanmaya devam eder.
const V=T.Vector3,M4=T.Matrix4,up=new V(0,1,0),none=()=>{}
const $=s=>document.querySelector(s)

const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.6
const composer=new EffectComposer(renderer,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}))
const pass=new RenderPass(new T.Scene(),new T.PerspectiveCamera());composer.addPass(pass);composer.addPass(new OutputPass())
composer.setPixelRatio(1)
const pmrem=new T.PMREMGenerator(renderer),surround=pmrem.fromScene(new RoomEnvironment(),.04).texture

async function build(){
 const scene=new T.Scene(),loaded=new Promise(done=>{T.DefaultLoadingManager.onLoad=done})
 const parts=room(scene),layout=house(scene,parts.surfaces),moving=[]
 const cabinet=motion({move:e=>{layout.cabinet.rotation.y=1.66*e}})
 const notes=new Proxy({},{get:()=>none})
 const puzzle=puzzles({scene,act:{add:none},held:{pick:none},moving,motion,proxy,say:none,sfx:none,notes,walk:{open:new Set()},layout,parts,cabinet,finish:none,dirty:none})
 puzzle.update(0,0,{x:99,z:99,exit:false})
 const cut=cutouts(),{ball}=houseProps({scene,layout,parts,cut});ball.visible=true
 const echo=echoHall(parts.surfaces,{say:none,sfx:none,move:none})
 const silent={at:none,loop:()=>({volume:none,stop:none})}
 houseExtras({scene,act:{add:none},proxy,layout,notes,say:none,sfx:none,sound:silent,power:{at:()=>1},cctv:{},echo,enter:none})
 // Çatı odası burada kendi fenerini değil, değerlendirme ışığını kullanır.
 const loft=buildLoft({scene,layout,parts}),cabinet3=keyCabinet(loft.k,loft.root,{at:[-1.72,FLOOR+1.42,-5.331],yaw:Math.PI});loft.sheets.forEach((s,i)=>loft.draw(i,4+i,i+1))
 const machine=bellowsCamera(layout.service,parts.surfaces,{at:[.12,-15.4],yaw:0}),empty=emptyFrame(layout.service,parts.surfaces);empty.position.set(2.03,1.49,4.982);empty.rotation.y=Math.PI;scene.add(machine,empty)
 const actor=await createBasibos();actor.update(.4,1.35)
 await Promise.all([loaded,stackBooks(scene,layout.salon.shelves)])
 scene.updateMatrixWorld(true)
 const at=new V(),near=(x,y,z,home=scene)=>{
  const o=home.children.find(o=>!o.isMesh&&!o.isLight&&o.visible&&at.copy(o.position).sub(new V(x,y,z)).length()<.02)
  if(!o)throw Error(`Sahnede (${x}, ${y}, ${z}) konumunda parça yok`)
  return o
 }
 const root=near(2.2,0,-18.7),box=near(10.45,.9,-8.9)
 const tin=root.children.find(o=>o.isGroup&&Math.abs(o.position.y-.504)<.001)
 const torch=handModel(parts.surfaces,layout.salon.kit.patina.envMap);torch.light({on:.6,room:1,bounce:.12,aim:new V(0,0,-1)})
 return {loft,keyCabinet:cabinet3,scene,parts,layout,puzzle,echo,actor,torch:torch.group,near,ball,named:n=>scene.getObjectByName(n),
  vines:[layout.exitVines.group],shears:near(0,.102,0,box),
  stump:[root.children.find(o=>Array.isArray(o.material)),tin],key:tin.children.find(o=>o.isGroup&&Math.abs(o.position.y-.12)<.001)}
}

// Birleşik örgünün birbirine bağlı parçaları: kutuya bir bölümü giren hortum ya da tahta yarıda kesilmez.
function components(mesh){
 const g=mesh.geometry,ix=g.index.array,n=g.attributes.position.count,p=new V()
 const root=new Uint32Array(n);for(let i=0;i<n;i++)root[i]=i
 const find=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i}
 for(let i=0;i<ix.length;i+=3){
  const a=find(ix[i]),b=find(ix[i+1]);if(a!==b)root[b]=a
  const c=find(ix[i+2]),d=find(ix[i]);if(c!==d)root[c]=d
 }
 const list=new Map()
 for(let i=0;i<n;i++){
  const r=find(i);let c=list.get(r)
  if(!c)list.set(r,c={box:new T.Box3(),points:[],tris:[]})
  c.points.push(i);c.box.expandByPoint(p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(mesh.matrixWorld))
 }
 for(let i=0;i<ix.length;i+=3)list.get(find(ix[i])).tris.push(ix[i],ix[i+1],ix[i+2])
 return [...list.values()].filter(c=>c.tris.length)
}

function extractor(g){
 const {bark}=g.parts.surfaces
 // Yer karartmaları ve boşlukta duran sarmaşıklar modele ait değil.
 const vine=m=>m===bark||m.alphaTest===.39
 const shade=m=>m.isMeshBasicMaterial&&m.transparent&&!m.depthWrite&&!(m.map?.image?.width>128)
 const still=[...g.scene.children,...g.loft.root.children].filter(o=>o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.visible&&!shade(o.material)&&o.geometry.index)
 for(const o of still){o.geometry.computeBoundingBox();o.userData.area=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)}
 const known=new Map(),v=new V()
 const pose=({at:[x,z,a]=[0,0,0],room})=>{
  const m=new M4().makeRotationY(a).setPosition(x,0,z)
  if(room){const {x:u,z:w,rot}=ROOMS[room];m.premultiply(new M4().makeRotationY(rot).setPosition((u[0]+u[1])/2,0,(w[0]+w[1])/2))}
  return m
 }
 const holds=([a,b,c,d,e,f],p,s=.004)=>p.x>a-s&&p.x<b+s&&p.y>c-s&&p.y<d+s&&p.z>e-s&&p.z<f+s
 function cut(item,out){
  const m=pose(item),inv=m.clone().invert(),[a,b,c,d,e,f]=item.box
  const area=new T.Box3(new V(a,c,e),new V(b,d,f)).applyMatrix4(m).expandByScalar(.01)
  for(const o of still){
   if(!item.vines&&vine(o.material)||!area.intersectsBox(o.userData.area))continue
   if(!known.has(o))known.set(o,components(o))
   const index=[],pos=o.geometry.attributes.position,to=inv.clone().multiply(o.matrixWorld)
   for(const part of known.get(o)){
    // Antrenin döşemesine saçılmış kırıntılar
    if(!item.room&&part.box.max.y<.03&&part.box.min.y<.006&&part.tris.length<120)continue
    if(!area.containsBox(part.box))continue
    const inside=zone=>part.points.every(i=>holds(zone,v.fromBufferAttribute(pos,i).applyMatrix4(to)))
    if(inside(item.box)&&!item.not?.some(inside))for(const i of part.tris)index.push(i)
   }
   if(!index.length)continue
   const geo=new T.BufferGeometry();Object.assign(geo.attributes,o.geometry.attributes);geo.setIndex(index)
   out.push(place(new T.Mesh(geo,o.material),o))
  }
 }
 const place=(copy,o)=>{copy.matrixAutoUpdate=false;copy.matrix.copy(o.matrixWorld);copy.matrixWorld.copy(o.matrixWorld);copy.castShadow=o.castShadow;copy.receiveShadow=o.receiveShadow;copy.renderOrder=o.renderOrder;return copy}
 // Çizilen parçaları olduğu yerden kopyalar; görünmez tıklama hedefleri dışarıda kalır.
 function lift(node,out,top=true){
  if(!node.visible&&!top)return
  if(node.isInstancedMesh){const c=node.clone();out.push(place(c,node))}
  else if(node.isMesh&&!shade(node.material))out.push(place(new T.Mesh(node.geometry,node.material),node))
  for(const c of node.children)lift(c,out,false)
 }
 return item=>{
  const out=[]
  if(item.box)cut(item,out)
  for(const n of item.node?.(g)??[])lift(n,out)
  if(!out.length)throw Error('Kutuda yüzey yok')
  return {out,yaw:Math.atan2(...(e=>[e[8],e[10]])(pose(item).elements))+(item.yaw??.3)}
 }
}

// Çizilen köşelerin sınırı. Paylaşılan köşe dizisinin tümüne değil, yalnız kullanılanlara bakar.
function measure(meshes,yaw){
 const box=new T.Box3(),flat=new T.Box3(),v=new V(),turn=new M4().makeRotationY(-yaw),one=new M4()
 let tris=0
 for(const o of meshes){
  const pos=o.geometry.attributes.position,ix=o.geometry.index?.array,count=ix?.length??pos.count
  for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
   const m=o.isInstancedMesh?(o.getMatrixAt(k,one),one.premultiply(o.matrixWorld)):o.matrixWorld
   if(o.isInstancedMesh&&Math.abs(m.determinant())<1e-9)continue
   tris+=count/3
   const step=o.isInstancedMesh?5:1
   for(let i=0;i<count;i+=step){
    const j=ix?ix[i]:i
    if(o.isSkinnedMesh)o.getVertexPosition(j,v);else v.fromBufferAttribute(pos,j)
    v.applyMatrix4(m);box.expandByPoint(v);flat.expandByPoint(v.applyMatrix4(turn))
   }
  }
 }
 return {box,size:flat.getSize(new V()),tris:Math.round(tris)}
}

const ground=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
function studio(meshes,item,yaw,front,holder){
 const scene=new T.Scene(),{box,size,tris}=measure(meshes,front)
 scene.background=new T.Color(0x3a403f);scene.environment=surround;scene.environmentIntensity=.55
 scene.add(...(holder?[holder]:meshes))
 if(item.top)box.max.y=item.top
 const mid=box.getCenter(new V()),r=box.getSize(new V()).length()/2
 scene.add(new T.HemisphereLight(0xfff7ea,0x8c8378,1.1))
 for(const [color,power,a,h,shadow] of [[0xfff0dc,2.5,-.7,1.05,true],[0xcfe2ff,.8,1.1,.35],[0xe6f3ff,1.3,2.8,.8]]){
  const l=new T.DirectionalLight(color,power),y=yaw+a
  l.position.set(Math.sin(y)*Math.cos(h),Math.sin(h),Math.cos(y)*Math.cos(h)).multiplyScalar(r*3).add(mid)
  l.target.position.copy(mid);scene.add(l,l.target)
  if(shadow){
   l.castShadow=true;l.shadow.mapSize.set(2048,2048);l.shadow.radius=3;l.shadow.normalBias=r*.004;l.shadow.bias=-.0004
   Object.assign(l.shadow.camera,{left:-r*1.3,right:r*1.3,top:r*1.3,bottom:-r*1.3,near:r,far:r*5})
  }
 }
 if(!item.hang){
  const floor=new T.Mesh(ground,new T.ShadowMaterial({opacity:.42}))
  floor.position.set(mid.x,box.min.y-.002,mid.z);floor.scale.setScalar(r*12);floor.receiveShadow=true;scene.add(floor)
 }
 return {scene,box,mid,r,size,tris,yaw,pitch:item.pitch??.2}
}
// Kutunun sekiz köşesi de çerçeveye sığana dek geri çekil.
function frame(view,cam,aspect){
 cam.fov=30;cam.aspect=aspect;cam.near=Math.max(.004,view.r*.02);cam.far=view.r*40+20
 const {yaw,pitch,box,mid}=view,back=new V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
 const right=new V().crossVectors(up,back).normalize(),top=new V().crossVectors(back,right),t=Math.tan(cam.fov*Math.PI/360)
 let d=0
 for(let i=0;i<8;i++){
  const p=new V(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z).sub(mid)
  d=Math.max(d,p.dot(back)+Math.max(Math.abs(p.dot(right))/(t*aspect),Math.abs(p.dot(top))/t))
 }
 cam.position.copy(mid).addScaledVector(back,d*1.06);cam.lookAt(mid);cam.updateProjectionMatrix();cam.updateMatrixWorld()
}

// Yankı salonunun yüzeyleri kendi lambalarını kendileri hesaplar; kapısı kendi salonunda durur.
function hallView(g,item){
 const {echo}=g,door=echo.scene.children.find(o=>o.isGroup&&o!==echo.torch.group&&o!==echo.family.group)
 const eye=new T.PerspectiveCamera(79,1,.04,30);eye.rotation.order='YXZ'
 door.updateMatrixWorld(true)
 const box=new T.Box3().setFromObject(door),mid=box.getCenter(new V())
 return {scene:echo.scene,box,mid,r:1.5,size:box.getSize(new V()),yaw:0,pitch:.02,tris:0,light:2.4,
  before(cam){
   eye.position.set(mid.x+.5,1.5,mid.z+2.5);eye.rotation.set(0,.16,0)
   eye.updateMatrixWorld();echo.torch.reset();echo.look(2,eye,{phase:0,bob:0,comfort:true})
   echo.torch.group.visible=true;echo.scene.userData.air.before(renderer)
   echo.torch.group.visible=false
  }}
}

const ORDER=[],KEY='sarmasik-model-karari',store=JSON.parse(localStorage.getItem(KEY)??'{}')
const cam=new T.PerspectiveCamera()
function draw(view,camera,canvas,w,h){
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 if(renderer.domElement.width!==w||renderer.domElement.height!==h){renderer.setSize(w,h,false);composer.setSize(w,h)}
 renderer.toneMappingExposure=view.light??1.6
 pass.scene=view.scene;pass.camera=camera;composer.render()
 canvas.getContext('2d').drawImage(renderer.domElement,0,0)
}
const length=v=>v<1?Math.round(v*100)+' cm':v.toLocaleString('tr',{minimumFractionDigits:1,maximumFractionDigits:1})+' m'
const facts=({size:s,tris})=>[length(s.x),length(s.y),length(s.z)].join(' × ')+(tris?` · ${tris.toLocaleString('tr')} üçgen`:'')

// ── Kararlar ──
const verdict=id=>store[id]?.karar??''
function save(id,patch){
 store[id]={...store[id],...patch}
 localStorage.setItem(KEY,JSON.stringify(store));paint()
}
const toggle=(id,k)=>save(id,{karar:verdict(id)===k?'':k})
let filter=''
function paint(){
 const count={iyi:0,yenile:0}
 for(const {item,card} of ORDER){
  const k=verdict(item.id);if(k)count[k]++
  card.className=k;card.hidden=!!filter&&(filter==='bos'?!!k:k!==filter)
  card.querySelector('.karar .iyi').classList.toggle('on',k==='iyi');card.querySelector('.karar .yenile').classList.toggle('on',k==='yenile')
  card.querySelector('p').textContent=store[item.id]?.not??''
 }
 for(const s of document.querySelectorAll('section'))s.hidden=[...s.querySelectorAll('article')].every(a=>a.hidden)
 $('#say').textContent=`${ORDER.length} model · ${count.yenile} yenilenecek · ${count.iyi} iyi`
 if(open){const k=verdict(open.item.id);$('#alt .iyi').classList.toggle('on',k==='iyi');$('#alt .yenile').classList.toggle('on',k==='yenile')}
}
for(const b of document.querySelectorAll('[data-f]'))b.onclick=()=>{
 filter=b.dataset.f;for(const o of document.querySelectorAll('[data-f]'))o.classList.toggle('on',o===b);paint()
}
$('#kopya').onclick=async e=>{
 const lines=ORDER.filter(o=>verdict(o.item.id)==='yenile').map(({item,group})=>`- ${group} · ${item.name}${store[item.id].not?' — '+store[item.id].not:''}`)
 const button=e.currentTarget
 try{await navigator.clipboard.writeText(`Yeniden modellenecekler (${lines.length}):\n${lines.join('\n')}`);button.textContent=lines.length?'Kopyalandı':'Liste boş'}
 catch{button.textContent='Kopyalanamadı'}
 setTimeout(()=>{button.textContent='Listeyi kopyala'},1600)
}

// ── Büyük görünüm ──
let open=null,controls=null,stale=false
const big=$('#buyuk'),bigCam=new T.PerspectiveCamera(),dialog=$('dialog'),note=$('textarea')
function show(entry){
 open=entry;if(!dialog.open)dialog.showModal()
 entry.view.before?.()
 $('#ad').textContent=entry.item.name;$('#kim .olcu').textContent=entry.group+' · '+facts(entry.view);note.value=store[entry.item.id]?.not??''
 frame(entry.view,bigCam,big.clientWidth/big.clientHeight)
 controls??=new OrbitControls(bigCam,big)
 controls.target.copy(entry.view.mid);controls.minDistance=entry.view.r*.15;controls.maxDistance=entry.view.r*12;controls.update();stale=true
 controls.onchange??=(controls.addEventListener('change',()=>{stale=true}),true)
 paint()
}
function step(n){
 const list=ORDER.filter(o=>o===open||!o.card.hidden),i=list.indexOf(open)
 show(list[(i+n+list.length)%list.length])
}
$('#once').onclick=()=>step(-1);$('#sonra').onclick=()=>step(1);$('#kapat').onclick=()=>dialog.close()
dialog.onclose=()=>{const o=open;open=null;o?.card.querySelector('.ac').focus()}
$('#alt .iyi').onclick=()=>toggle(open.item.id,'iyi');$('#alt .yenile').onclick=()=>toggle(open.item.id,'yenile')
note.oninput=()=>save(open.item.id,{not:note.value.trim()})
onkeydown=e=>{
 if(!open||e.target===note)return
 if(e.key==='ArrowLeft')step(-1);else if(e.key==='ArrowRight')step(1)
 else if(e.key==='1')toggle(open.item.id,'iyi');else if(e.key==='2')toggle(open.item.id,'yenile')
}
onresize=()=>{if(open){bigCam.aspect=big.clientWidth/big.clientHeight;bigCam.updateProjectionMatrix();stale=true}}
function tick(){
 requestAnimationFrame(tick)
 if(!open)return
 controls.update()
 if(!stale)return
 stale=false;open.view.before?.()
 const k=Math.min(devicePixelRatio,2);draw(open.view,bigCam,big,Math.round(big.clientWidth*k),Math.round(big.clientHeight*k))
}

// ── Kurulum ──
function ghost(g,who){
 const a=g.layout.apparitions.get(who);a.settle();a.pose('dur',true).place(0,0,0).show(1);a.update(0);a.step(0)
 a.group.removeFromParent();a.group.updateMatrixWorld(true);a.group.children.at(-1).visible=false
 return [a.mesh,a.group]
}
// Sekme arkadayken zamanlayıcı saniyede bire iner; o zaman beklenmez.
const pause=()=>document.hidden?null:new Promise(r=>setTimeout(r))
async function start(){
 const g=await build(),extract=extractor(g),failed=[]
 $('#durum').textContent='Modeller ayrılıyor…'
 for(const [group,items] of GROUPS){
  const section=document.createElement('section'),row=document.createElement('div'),title=document.createElement('h2')
  title.textContent=group;row.className='sira';section.append(title,row);$('main').append(section)
  for(const item of items){
   await pause()
   try{
    let view
    if(item.echo)view=hallView(g,item)
    else if(item.ghost||item.actor){
     const [mesh,holder]=item.ghost?ghost(g,item.ghost):[null,g.actor.root]
     holder.updateMatrixWorld(true)
     const meshes=[];if(mesh)meshes.push(mesh);else holder.traverse(o=>{if(o.isMesh)meshes.push(o)})
     view=studio(meshes,item,item.yaw,0,holder)
    }else{const {out,yaw}=extract(item);view=studio(out,item,yaw,yaw-(item.yaw??.3))}
    const card=document.createElement('article'),entry={item,group,view,card}
    card.innerHTML='<button class="ac"><canvas></canvas></button><div class="alt"><b></b><span class="olcu"></span><div class="karar"><button class="iyi">İyi</button><button class="yenile">Yenile</button></div><p></p></div>'
    card.querySelector('b').textContent=item.name
    card.querySelector('.ac').setAttribute('aria-label',item.name+' modelini büyüt')
    card.querySelector('.ac').onclick=()=>show(entry)
    card.querySelector('.karar .iyi').onclick=()=>toggle(item.id,'iyi');card.querySelector('.karar .yenile').onclick=()=>toggle(item.id,'yenile')
    view.before?.();frame(view,cam,4/3);draw(view,cam,card.querySelector('canvas'),640,480)
    card.querySelector('.olcu').textContent=facts(view)
    row.append(card);ORDER.push(entry)
    $('#durum').textContent=`Modeller ayrılıyor… ${ORDER.length}`
   }catch(err){failed.push(item.name);console.error(item.id,err)}
  }
 }
 $('#durum').textContent=failed.length?'Gösterilemeyenler: '+failed.join(', '):'';$('#durum').hidden=!failed.length
 paint();tick()
 if(import.meta.env.DEV)window.modeller={g,T,ORDER,show,draw,frame}
}
start().catch(err=>{$('#durum').textContent='Yükleme hatası: '+err.message;console.error(err)})
