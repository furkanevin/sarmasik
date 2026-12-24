import * as T from 'three'

// Etkileşim çekirdeği: kameranın baktığı nesneyi bulur, ekranda "E · Aç" gibi bir ipucu
// gösterir ve E'ye basılınca o nesnenin eylemini çalıştırır. Her nesne kendini bir
// tanımla kaydeder: {targets, label(), use(), enabled?(), range?, hold?(), low?}.
// low: geri planda kalır; aynı bakışta başka bir hedef varsa seçilmez.
// hold() saniye döndürürse eylem E basılı tutulunca, çubuk dolunca olur (kesmek gibi).
// Erken bırakılırsa ya da bakış kayarsa release(geçenSüre) çağrılır.
// shy() doğruysa yazı kısa süre sonra çekilir; oyuncu yerinden oynayıp yeniden bakınca döner. Tuş hep çalışır.
const SHY=1.5,STIR=.2,TURN=Math.cos(.09)
export function interactions(cam,prompt,walls=[]){
 const items=[],ray=new T.Raycaster(),center=new T.Vector2()
 const blockedByWall=wallTest(walls),leaves=[]
 // Kapalı ya da yarı açık kanat da duvar gibi örter; kanadın kendi hedefleri örtülmez.
 function blockedByLeaf(it,distance){
  for(const leaf of leaves){
   if(!leaf.visible||it.targets.some(o=>{for(let p=o;p;p=p.parent)if(p===leaf)return true}))continue
   const hit=ray.intersectObject(leaf,true)[0]
   if(hit&&hit.distance<distance-.03)return true
  }
 }
 const line=new T.Raycaster();ray.layers.enable(1);line.layers.enable(1)
 let current=null,holding=null,progress=0,need=0,shown=null,rest=0
 const spot=new T.Vector3(),aim=new T.Vector3(),now=new T.Vector3()
 // Bakılan nesne değişince ya da oyuncu kıpırdayınca süre baştan işler. Kameranın salınımı kıpırtı sayılmaz.
 function settle(dt,text){
  now.set(0,0,-1).applyQuaternion(cam.quaternion)
  if(current!==shown||prompt.dataset.text!==text||now.dot(aim)<TURN||spot.distanceTo(cam.position)>STIR){shown=current;rest=0;aim.copy(now);spot.copy(cam.position)}
  else rest+=dt
 }
 function stop(){if(holding){const h=holding;holding=null;h.release?.(progress);progress=0}}
 return {
  add(spec){items.push(spec);return spec},
  occlude(leaf){leaves.push(leaf)},
  // Işın bu uzaklığa varmadan sabit bir yüzeye çarpıyor mu (fırlatılan eşya)
  blocked:blockedByWall,
  // İki nokta arasında opak bir yüzey var mı: cam örtmez, kanatlar o anki yerinde örter (gorus.js).
  hides(from,to){
   const far=from.distanceTo(to)-.04;line.ray.origin.copy(from);line.ray.direction.copy(to).sub(from).normalize();line.far=far
   return blockedByWall(line.ray,far,true)||leaves.some(leaf=>leaf.visible&&line.intersectObject(leaf,true).some(h=>!h.object.material.transparent))
  },
  // Basılı tutulan eylem ve dolan pay: kol, çarkla birlikte hareket edebilsin.
  progress:spec=>holding===spec?Math.min(1,progress/need):0,
  get holding(){return !!holding},
  get current(){return current},
  // Yazı çekildi: nişan halkası da görünmez.
  get faded(){return rest>SHY&&!holding&&!!current?.shy?.()},
  update(blocked,dt=0,inspecting=false){
   current=null
   if(!blocked){
    ray.setFromCamera(center,cam);ray.far=2.95
    let best=Infinity,spare=null,wide=Infinity
    for(const it of items){
     if(it.enabled&&!it.enabled())continue
     const hit=ray.intersectObjects(it.targets,true)[0]
     if(!hit||hit.distance>=(it.range??2))continue
     if(it.low){if(hit.distance<wide){wide=hit.distance;spare=it}}
     else if(hit.distance<best){best=hit.distance;current=it}
    }
    // Duvar ya da cam önündeyse hedef sayılmaz: E duvarın arkasındakine uzanmasın.
    const hidden=(it,d)=>blockedByWall(ray.ray,d-.02)||blockedByLeaf(it,d)
    if(current&&hidden(current,best))current=null
    if(!current&&spare&&!hidden(spare,wide))current=spare
   }
   if(holding&&holding!==current)stop()
   if(holding){
    progress+=dt
    if(progress>=need){const h=holding;holding=null;progress=0;h.use()}
   }
   const timed=current?.hold?.()>0
   const text=current?current.label()+(timed?'|':''):''
   if(inspecting)return
   settle(dt,text);prompt.classList.toggle('cekil',this.faded)
   if(prompt.dataset.text!==text){
    prompt.dataset.text=text
    prompt.innerHTML=text?`<b>E</b>${current.label()}${timed?'<i><s></s></i>':''}`:''
   }
   const bar=prompt.querySelector('s');if(bar)bar.style.width=(holding?progress/need*100:0)+'%'
  },
  // E'ye basıldı
  use(){
   if(!current)return
   const t=current.hold?.()
   if(t>0){holding=current;need=t;progress=0;current.start?.()}else current.use()
  },
  // E bırakıldı
  release:stop
 }
}

// Raycast için görünmez kutu: birleşik oda geometrisinin içindeki nesneleri işaretler.
export function proxy(scene,[x0,x1,y0,y1,z0,z1]){
 const m=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),new T.MeshBasicMaterial())
 m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);m.visible=false;scene.add(m);m.updateMatrixWorld()
 return m
}

// Açılıp kapanan parça: menteşe (dönme) ya da ray (kayma). Değer yumuşak bir eğriyle
// 0 ile 1 arasında ilerler; move(e) her karede parçayı yerine koyar.
export function motion({speed=1.4,move,onChange}){
 // rate: olaylar parçayı ağır ya da hızlı oynatır. quiet: bu hareketin sesini olay çalar.
 const m={open:false,t:0,rate:1,quiet:false,
  toggle(){m.open=!m.open;onChange?.(m,'start')},
  tick(dt){
   const goal=m.open?1:0
   if(m.t===goal)return false
   m.t=goal>m.t?Math.min(goal,m.t+dt*speed*m.rate):Math.max(goal,m.t-dt*speed*m.rate)
   move(m.t*m.t*(3-2*m.t))
   if(m.t===goal){onChange?.(m,'end');m.quiet=false}
   return true
  }}
 return m
}

// Elde inceleme: nesne yerinden kalkıp kameranın önüne gelir, fareyle her yöne döner,
// bırakılınca yerine döner. base: nesnenin okunur durduğu yön (kameraya göre).
export function inspector(cam){
 let item=null,t=0,dir=0,turn=0
 const user=new T.Quaternion(),q=new T.Quaternion(),hold=new T.Vector3(),holdQ=new T.Quaternion()
 const axisY=new T.Vector3(0,1,0),axisX=new T.Vector3(1,0,0)
 return {
  get holding(){return !!item},
  get settled(){return !!item&&t===1},
  // back: arkasında da yazı var, tek tuşla çevrilir. verb: bırakmanın ekrandaki adı.
  get back(){return !!item?.back},get verb(){return item?.must&&!item.seen?item.must:item?.verb??'Bırak'},get object(){return item?.obj??null},
  flip(){if(item&&t===1&&!turn){turn=Math.PI;item.seen=true}},
  // E: arkası görülmeden bırakılmayan eşya önce çevrilir. must: o sırada ekrandaki adı.
  release(){if(item?.must&&!item.seen)this.flip();else this.drop()},
  pick(obj,{base=new T.Quaternion(),distance=.45,rise=-.02,home,back,must,verb,onStart,onEnd}={}){
   if(item)return
   item={obj,base,distance,rise,back,must,verb,home:home??(()=>({pos:obj.userData.homePos,quat:obj.userData.homeQuat})),onStart,onEnd}
   obj.userData.homePos??=obj.position.clone();obj.userData.homeQuat??=obj.quaternion.clone()
   user.identity();turn=0;dir=1;onStart?.()
  },
  drop(){if(item)dir=-1},
  rotate(dx,dy){
   if(!item||t<1)return
   user.premultiply(q.setFromAxisAngle(axisY,dx*.006)).premultiply(q.setFromAxisAngle(axisX,dy*.006))
  },
  // Kameranın bu karedeki pozundan sonra çağrılır. Hareket sürüyorsa true döner.
  update(dt){
   if(!item)return false
   t=T.MathUtils.clamp(t+dir*dt*2.6,0,1)
   if(turn>0){const a=Math.min(turn,dt*(2+turn*4));turn-=a;user.premultiply(q.setFromAxisAngle(axisY,a))}
   const e=t*t*(3-2*t),h=item.home()
   cam.updateMatrixWorld()
   hold.set(0,item.rise,-item.distance).applyMatrix4(cam.matrixWorld)
   holdQ.copy(cam.quaternion).multiply(user).multiply(item.base)
   item.obj.position.lerpVectors(h.pos,hold,e)
   item.obj.quaternion.slerpQuaternions(h.quat,holdQ,e)
   if(dir<0&&t===0){
    item.obj.position.copy(h.pos);item.obj.quaternion.copy(h.quat)
    const done=item.onEnd;item=null;dir=0;done?.()
   }
   return true
  }
 }
}

// Sabit duvarlar ve camlar için kısa menzilli, iki taraflı örtülme testi.
// Yapım sırası komşu üçgenleri bir arada tutuyor. Kutular sadece hızlı
// eleme için; son kararı yine gerçek üçgen ve hedefin mesafesi veriyor.
function wallTest(walls){
 const a=new T.Vector3(),b=a.clone(),c=a.clone(),hit=a.clone(),local=new T.Ray()
 const cache=new Map()
 const blocks=walls.map(o=>{
  const {geometry:g,matrixWorld}=o
  const pos=g.attributes.position,ix=g.index?.array
  if(!cache.has(g)){
   const groups=[],n=ix?.length??pos.count
   g.computeBoundingBox()
   for(let from=0;from<n;from+=144){
    const box=new T.Box3(),to=Math.min(from+144,n)
    for(let j=from;j<to;j++)box.expandByPoint(a.fromBufferAttribute(pos,ix?ix[j]:j))
    groups.push({box,from,to})
   }
   cache.set(g,groups)
  }
  return {pos,ix,groups:cache.get(g),box:g.boundingBox,inv:matrixWorld.clone().invert(),clear:[o.material].flat().every(m=>m.transparent)}
 })
 const segment=new T.Box3(),end=a.clone()
 // through: saydam yüzeyler sayılmaz.
 return (ray,far,through=false)=>{
  if(far<0)return false
  for(const {inv,box,groups,pos,ix,clear} of blocks){
   if(through&&clear)continue
   local.copy(ray).applyMatrix4(inv)
   ray.at(far,end).applyMatrix4(inv)
   segment.makeEmpty().expandByPoint(local.origin).expandByPoint(end)
   if(!segment.intersectsBox(box)||!local.intersectsBox(box))continue
   const limit=local.origin.distanceToSquared(end)
   for(const group of groups){
    if(!segment.intersectsBox(group.box)||!local.intersectsBox(group.box))continue
    for(let j=group.from;j<group.to;j+=3){
     a.fromBufferAttribute(pos,ix?ix[j]:j)
     b.fromBufferAttribute(pos,ix?ix[j+1]:j+1)
     c.fromBufferAttribute(pos,ix?ix[j+2]:j+2)
     if(local.intersectTriangle(a,b,c,false,hit)&&local.origin.distanceToSquared(hit)<=limit)return true
    }
   }
  }
  return false
 }
}
