import {DOORS,ROOMS} from './layout.js'

// Bahçıvan'ın evi: yürünen yerlerin ızgarası, yol, görüş hattı ve sesin yürüdüğü uzaklık.
// Kurallar oyuncununkilerle aynı kutulardan gelir (walkable, blockers); burada yalnız
// aranır. Kapalı kapı yolu kesmez, pahalı yapar: açmak zaman alır. Görüşü ise keser.
const FINE=.1,X0=-11.4,Z0=-27.8,FW=228,FH=334,N=2,W=FW/N,H=FH/N,CELL=FINE*N
const HALF=.3,DOOR_COST=3.2
const WALL=0,FREE=1,GLASS=2,CURTAIN=3

// Kapının iki yanı: axis x ise duvar x=at düzleminde. swing: kanadın açıldığı yanın işareti.
const SWING={'A-D':1,'F-C':1,'F-E':1,'A-B1':1}
export const roomAt=(x,z)=>{
 for(const id in ROOMS){const r=ROOMS[id];if(x>r.x[0]&&x<r.x[1]&&z>r.z[0]&&z<r.z[1])return id}
 return null
}
// Halı yalnız dönem salonlarında; eşikler ve öteki odalar tahta ya da fayans.
export const carpet=(x,z)=>!!ROOMS[roomAt(x,z)]?.era
// Merdiven kolunun yüksekliği (main.js ile aynı eğri).
export const heightAt=(x,z)=>x< -2.15&&z>-4.6&&z<4?Math.min(2.827,Math.max(0,(1.65-z)*.5833)):0

export function navigation({antre,walk,pillars,blockers,doors,glassDoor}){
 const kind=new Uint8Array(FW*FH),solid=new Uint8Array(FW*FH),gap=new Uint8Array(W*H)
 const DOOR=Object.fromEntries(DOORS.map(d=>[d.id,d]))
 // Açılıp kapanan dört kapı; ötekiler hep açık geçit.
 const leaves=[...Object.keys(doors),'A-B1'].map(id=>{
  const d=DOOR[id],x=d.axis==='x',a=d.c-d.w/2,b=d.c+d.w/2
  return {id,d,x,at:d.at,swing:SWING[id],shut:x?[d.at-.06,d.at+.06,a,b]:[a,b,d.at-.06,d.at+.06],
   get t(){return id==='A-B1'?glassDoor.t:doors[id].t},get open(){return id==='A-B1'?glassDoor.open:doors[id].open}}
 })
 const leafOf=Object.fromEntries(leaves.map(l=>[l.id,l]))

 // ── Izgara ──────────────────────────────────────────────────────────────────────
 // walk.passage kapalı kapağı da bilir; iki kapak geçici açılıp geçidin yeri okunur.
 {
  const had=['glass','curtain'].filter(g=>walk.open.has(g));walk.open.clear()
  const at=(i,j)=>[X0+(i+.5)*FINE,Z0+(j+.5)*FINE],scan=(value,f)=>{for(let j=0,k=0;j<FH;j++)for(let i=0;i<FW;i++,k++)if(!kind[k]){const [x,z]=at(i,j);if(f(x,z))kind[k]=value}}
  scan(FREE,(x,z)=>antre(x,z)||walk.inside(x,z)||walk.passage(x,z))
  walk.open.add('glass');scan(GLASS,walk.passage);walk.open.clear()
  walk.open.add('curtain');scan(CURTAIN,walk.passage);walk.open.clear()
  for(const g of had)walk.open.add(g)
  const rooms=Object.values(ROOMS)
  for(let j=0,k=0;j<FH;j++)for(let i=0;i<FW;i++,k++){
   const [x,z]=at(i,j)
   const air=rooms.some(r=>x>r.x[0]&&x<r.x[1]&&z>r.z[0]&&z<r.z[1])||
    DOORS.some(d=>{const u=d.axis==='x'?x:z,v=d.axis==='x'?z:x;return Math.abs(u-d.at)<.4&&Math.abs(v-d.c)<d.w/2})||
    // Seranın iki camı: görülür, geçilmez.
    x<-3.55&&x>-3.85&&z<-12.7&&z>-19.82||z<-19.8&&z>-20.1&&Math.abs(x)<3.56
   solid[k]=!air||pillars.some(([a,b])=>Math.abs(x-a)<HALF&&Math.abs(z-b)<HALF)?1:0
  }
  // Duvardan uzaklık (hücre): yol, yer varken ortadan geçsin; kanca duvara sürtmesin.
  gap.fill(4)
  for(let n=0;n<4;n++)for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const k=j*W+i;if(gap[k]<4)continue
   if(!base(i,j)){gap[k]=0;continue}
   for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(n&&gap[(j+b)*W+i+a]===n-1)gap[k]=n
  }
 }
 // Kaba hücre, içindeki dört ince hücrenin en kötüsüdür.
 function base(i,j){
  if(i<1||j<1||i>=W-1||j>=H-1)return WALL
  let m=FREE
  for(let b=0;b<N;b++)for(let a=0;a<N;a++){const v=kind[(j*N+b)*FW+i*N+a];if(!v)return WALL;m=Math.max(m,v)}
  return m
 }
 const coarse=new Uint8Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++)coarse[j*W+i]=base(i,j)
 // Dar yer: dört ince hücrenin yalnız bir kısmı boş. Oyuncu oraya girebildiği için o da girer,
 // ama başka yol varken seçmez. Durulan nokta boş hücrelerin ortasıdır.
 const tight=new Uint8Array(W*H),spot=new Map(),fine=(i,j)=>kind[j*FW+i]
 for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
  const k=j*W+i;if(coarse[k])continue
  let n=0,x=0,z=0,m=0
  for(let b=0;b<N;b++)for(let a=0;a<N;a++){const v=fine(i*N+a,j*N+b);if(v){n++;x+=i*N+a+.5;z+=j*N+b+.5;m=Math.max(m,v)}}
  if(!n||m!==FREE||n===2&&fine(i*N,j*N)===fine(i*N+1,j*N+1))continue
  // Üç boş hücrenin ortası köşeye denk gelir: köşenin karşısındaki hücrede durur.
  if(n===3)for(let b=0;b<N;b++)for(let a=0;a<N;a++)if(!fine(i*N+a,j*N+b)){x=3*(i*N+1.5-a);z=3*(j*N+1.5-b)}
  coarse[k]=FREE;tight[k]=1;spot.set(k,[X0+x/n*FINE,Z0+z/n*FINE])
 }
 // İki komşu hücre, ortak kenarda karşılıklı boş ince hücre varsa bağlıdır.
 function linked(k,d){
  if(!tight[k]&&!tight[k+d])return true
  const i=k%W*N,j=(k/W|0)*N
  for(let a=0;a<N;a++)if(d===1?fine(i+1,j+a)&&fine(i+2,j+a):d===-1?fine(i,j+a)&&fine(i-1,j+a):d>0?fine(i+a,j+1)&&fine(i+a,j+2):fine(i+a,j)&&fine(i+a,j-1))return true
  return false
 }
 // Eşyaların arasında büsbütün kopuk kalan cepler yol sayılmaz.
 {
  const mark=new Int32Array(W*H),size=[0]
  for(let s=0;s<coarse.length;s++){
   if(!coarse[s]||mark[s])continue
   const id=size.length,todo=[s];mark[s]=id;let n=0
   while(todo.length){const k=todo.pop();n++;for(const d of [1,-1,W,-W])if(coarse[k+d]&&!mark[k+d]&&linked(k,d)){mark[k+d]=id;todo.push(k+d)}}
   size.push(n)
  }
  const main=size.indexOf(Math.max(...size));for(let k=0;k<coarse.length;k++)if(mark[k]!==main)coarse[k]=WALL
 }

 // ── Kapılar ve kanatlar ─────────────────────────────────────────────────────────
 // seal: antre kapandı. Bahçıvan için A bir daha yürünmez.
 let seal=false
 const within=(x,z,[x0,x1,z0,z1],r)=>x>x0-r&&x<x1+r&&z>z0-r&&z<z1+r
 const passed=l=>l.open&&l.t>.7
 // Gövde burada durabilir mi. Kapalı kapının eşiği dolu sayılır.
 function fits(x,z){
  const v=kind[Math.floor((z-Z0)/FINE)*FW+Math.floor((x-X0)/FINE)]
  if(!v||v===CURTAIN&&!walk.open.has('curtain')||v===GLASS&&!passed(leafOf['A-B1']))return false
  for(const b of blockers.values())if(within(x,z,b,.22))return false
  return true
 }
 // Yol aramasının gördüğü engeller: açık kanat dolu, kapalı kapı pahalı.
 const stamp=new Uint8Array(W*H);let marked=[]
 function mark(){
  for(const k of marked)stamp[k]=0;marked=[]
  const put=([x0,x1,z0,z1],r,v)=>{
   for(let j=Math.floor((z0-r-Z0)/CELL);j<=Math.floor((z1+r-Z0)/CELL);j++)for(let i=Math.floor((x0-r-X0)/CELL);i<=Math.floor((x1+r-X0)/CELL);i++){
    const x=X0+(i+.5)*CELL,z=Z0+(j+.5)*CELL,k=j*W+i
    if(k<0||k>=stamp.length||!within(x,z,[x0,x1,z0,z1],r))continue
    if(!stamp[k])marked.push(k);if(stamp[k]!==1)stamp[k]=v
   }
  }
  const shut=new Set()
  for(const l of leaves)if(!passed(l)){shut.add(l.id);put(l.shut,.2,2)}
  for(const [id,b] of blockers)if(!shut.has(id))put(b,HALF+.04,1)
 }
 const cost=k=>{
  const c=coarse[k];if(!c||stamp[k]===1)return 0
  if(c===CURTAIN&&!walk.open.has('curtain'))return 0
  if(seal&&(k/W|0)*CELL+Z0>-5.3&&(k%W)*CELL+X0<3.95)return 0
  return 1+(tight[k]?3:0)+[.9,.45,.15,0,0][gap[k]]+(stamp[k]===2?DOOR_COST/CELL/2:0)
 }
 const cellOf=(x,z)=>Math.floor((z-Z0)/CELL)*W+Math.floor((x-X0)/CELL)
 const centre=k=>spot.get(k)??[X0+(k%W+.5)*CELL,Z0+((k/W|0)+.5)*CELL]
 // En yakın yürünür hücre
 function snap(x,z,reach=1.6){
  const k=cellOf(x,z);if(cost(k)&&stamp[k]!==2)return k
  let best=-1,far=reach*reach
  const n=Math.ceil(reach/CELL)
  for(let b=-n;b<=n;b++)for(let a=-n;a<=n;a++){
   const q=k+b*W+a;if(q<0||q>=coarse.length||!cost(q)||stamp[q]===2)continue
   const [u,v]=centre(q),d=(u-x)**2+(v-z)**2;if(d<far){far=d;best=q}
  }
  return best
 }

 // ── A* ──────────────────────────────────────────────────────────────────────────
 const g=new Float32Array(W*H),from=new Int32Array(W*H),seen=new Int32Array(W*H),shutAt=new Int32Array(W*H);let run=0
 const heap=[],keys=[]
 function push(k,f){let i=heap.length;heap.push(k);keys.push(f);while(i){const p=i-1>>1;if(keys[p]<=f)break;heap[i]=heap[p];keys[i]=keys[p];i=p}heap[i]=k;keys[i]=f}
 function pop(){
  const top=heap[0],k=heap.pop(),f=keys.pop(),n=heap.length
  if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&keys[c+1]<keys[c])c++;if(keys[c]>=f)break;heap[i]=heap[c];keys[i]=keys[c];i=c}heap[i]=k;keys[i]=f}
  return top
 }
 const STEPS=[[1,1],[-1,1],[W,1],[-W,1],[W+1,Math.SQRT2],[W-1,Math.SQRT2],[-W+1,Math.SQRT2],[-W-1,Math.SQRT2]]
 // Yol yoksa null. len: gerçek uzunluk (m), doors: üstündeki kapalı kapı sayısı.
 function path(ax,az,bx,bz,{limit=1e9,reach=1.6,raw=false}={}){
  mark()
  const a=snap(ax,az),b=snap(bx,bz,reach);if(a<0||b<0)return null
  run++;heap.length=keys.length=0;g[a]=0;from[a]=-1;seen[a]=run;push(a,0)
  const bi=b%W,bj=b/W|0,h=k=>{const x=Math.abs(k%W-bi),y=Math.abs((k/W|0)-bj);return Math.max(x,y)+.4142*Math.min(x,y)}
  while(heap.length){
   const k=pop();if(shutAt[k]===run)continue;shutAt[k]=run
   if(k===b)break
   if(g[k]*CELL>limit)return null
   for(const [s,l] of STEPS){
    const q=k+s,c=cost(q);if(!c)continue
    // Köşeden çapraz sıyrılma yok.
    if(l>1){const row=s>0?W:-W;if(tight[k]||tight[q]||tight[k+row]||tight[q-row]||!cost(k+row)||!cost(q-row))continue}
    else if(!linked(k,s))continue
    const n=g[k]+l*c;if(seen[q]===run&&n>=g[q])continue
    seen[q]=run;g[q]=n;from[q]=k;push(q,n+h(q))
   }
  }
  if(shutAt[b]!==run)return null
  const cells=[];for(let k=b;k>=0;k=from[k])cells.push(k)
  cells.reverse()
  let len=0,shut=0;const pts=cells.map(centre)
  for(let i=1;i<pts.length;i++){len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(stamp[cells[i]]===2&&stamp[cells[i-1]]!==2)shut++}
  if(raw)return {len,doors:shut}
  return {len,doors:shut,pts:pull(pts,cells)}
 }
 // Köşeleri azalt: iki nokta arası açıksa aradakiler gereksiz. Kapı eşiği düz geçilir.
 function pull(pts,cells){
  const out=[pts[0]];let i=0
  while(i<pts.length-1){
   let j=Math.min(pts.length-1,i+26)
   while(j>i+1&&!clearLine(pts[i],pts[j]))j--
   out.push(pts[j]);i=j
  }
  return out
 }
 function clearLine([ax,az],[bx,bz]){
  const l=Math.hypot(bx-ax,bz-az),n=Math.ceil(l/.09);let tight=0
  for(let i=0;i<=n;i++){
   const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n,k=cellOf(x,z)
   if(!cost(k)||!kind[Math.floor((z-Z0)/FINE)*FW+Math.floor((x-X0)/FINE)])return false
   if(!gap[k])tight++
  }
  return tight<4||tight/n<.35
 }

 // ── Görüş ───────────────────────────────────────────────────────────────────────
 // 0 kesik, 1 açık, .5 camın ardından. through: çizim için, camlı kapılar da geçirir.
 function sight(ax,az,bx,bz,through=false){
  const l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(l/.07));let glass=1
  for(let i=1;i<n;i++){
   const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n
   if(solid[Math.floor((z-Z0)/FINE)*FW+Math.floor((x-X0)/FINE)]!==0)return 0
  }
  for(const f of leaves){
   if(f.open&&f.t>.35||through&&(f.id==='A-D'||f.id==='F-E'))continue
   const a=f.x?ax:az,b=f.x?bx:bz;if((a-f.at)*(b-f.at)>=0)continue
   const q=(f.at-a)/(b-a),v=f.x?az+(bz-az)*q:ax+(bx-ax)*q
   if(Math.abs(v-f.d.c)<f.d.w/2+.05)return 0
  }
  // Sera camı kirli: ardındakini yarı hızla seçer.
  if((ax+3.7)*(bx+3.7)<0){const v=az+(bz-az)*(-3.7-ax)/(bx-ax);if(v<-12.7&&v>-19.82)glass=.5}
  if((az+19.96)*(bz+19.96)<0){const v=ax+(bx-ax)*(-19.96-az)/(bz-az);if(Math.abs(v)<3.6)glass=.5}
  return glass
 }

 // Odada durulup bakılacak yerler: açık, birbirinden uzak, eşiğin içinde değil.
 const posts={}
 for(const id in ROOMS){
  const r=ROOMS[id],all=[]
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const k=j*W+i,[x,z]=centre(k)
   if(coarse[k]!==FREE||gap[k]<2||heightAt(x,z)>0||x<r.x[0]+.5||x>r.x[1]-.5||z<r.z[0]+.5||z>r.z[1]-.5)continue
   if(DOORS.some(d=>Math.hypot(x-(d.axis==='x'?d.at:d.c),z-(d.axis==='x'?d.c:d.at))<1.15))continue
   all.push([x,z])
  }
  const pick=[],mx=(r.x[0]+r.x[1])/2,mz=(r.z[0]+r.z[1])/2
  all.sort((a,b)=>Math.hypot(a[0]-mx,a[1]-mz)-Math.hypot(b[0]-mx,b[1]-mz))
  if(all.length)pick.push(all[0])
  while(pick.length<5&&all.length){
   let best=null,far=1.1
   for(const p of all){const d=Math.min(...pick.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])));if(d>far){far=d;best=p}}
   if(!best)break;pick.push(best)
  }
  posts[id]=pick
 }
 return {path,sight,fits,leaves,leafOf,posts,snap,passed,
  near(x,z,reach){mark();const k=snap(x,z,reach);return k<0?null:centre(k)},
  // Sesin yürüdüğü yol. Kapalı kapı sesi de yutar.
  reach(ax,az,bx,bz,limit){const p=path(ax,az,bx,bz,{limit:limit*2.4+6,raw:true});return p?p.len+2.5*p.doors:Infinity},
  // Dar geçit: kanca toplanır.
  narrow(x,z){for(const d of DOORS){const u=d.axis==='x'?x-d.at:z-d.at,v=d.axis==='x'?z-d.c:x-d.c;if(Math.abs(u)<.75&&Math.abs(v)<d.w/2+.15)return 1-Math.max(0,Math.abs(u)-.3)/.45}return 0},
  set sealed(v){seal=v},get sealed(){return seal}}
}
