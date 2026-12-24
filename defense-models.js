import * as T from 'three'
import {mergeGeometries} from './batches.js'
import {material} from './held-torch.js'
import {NEAR} from './hand-torch.js'
import {revolver,gunHand,GRASP} from './revolver.js'
import {bottleHand,GRASP as NECK} from './sise-el.js'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'

// Elle alınanlar: evde kalmış şişeler ve seranın bakım çekmecesindeki toplu tabanca (revolver.js).
// Aynı örgü hem odada hem elde kullanılır. Eldekinin malzemesi fener eliyle aynı kurala uyar:
// duvara girmez, kendi hüzmesiyle yanmaz. Yerel eksen elde: gövde z boyunca, ağzı -z'ye.
const pi=Math.PI,X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
// Şişeler: [x,y,z] taban ortası, dönüş. Yükseklikler eşyanın üstünden ölçüldü.
export const BOTTLES=[
 {room:'A',at:[2.86,.764,2.62],yaw:.4},{room:'D',at:[9.62,0,-4.62],yaw:2.1},{room:'C',at:[10.5,.9,-10.12],yaw:1.2},
 {room:'B4',at:[-9.18,.474,-23.2],yaw:-.5},{room:'F',at:[8.42,0,-12.98],yaw:.9},{room:'B6',at:[7.98,.452,-25.26],yaw:2.7}]
export const DRAWER=[3.6,.76,-14.86]

// ── Kırılan şişe ──
// Parçalar şişenin kendi profilinden kesilir: boyunla omuz tek parça, taban halkası tek parça, gövde altı iri
// eğri cam; kâğıt etiket yapıştığı camda kalır. Çatlak çizgileri komşu parçada aynıdır, ilk karede şişe bütündür.
const THICK=.003,PAPER=[-.2058,-.1322]
// Kesitler [yarıçap, z]: dıştan çıkar, içten döner. Boyun gövdenin üst çatlağında, taban alt çatlağında başlar.
const NECK_CUT=[[.0352,-.098],[.028,-.078],[.0195,-.062],[.0162,-.048],[.0155,-.03],[.0155,.032],[.0185,.034],[.0188,.044],[.0172,.0465],[.0128,.0465],[.0124,.03],[.0124,-.03],[.0131,-.048],[.0164,-.063],[.0249,-.0795],[.0322,-.099]]
const FOOT_CUT=[[0,-.231],[.026,-.232],[.0335,-.235],[.0362,-.231],[.0368,-.224]],FOOT_IN=[[.0338,-.222],[.028,-.2265],[0,-.2255]]
const wide=z=>z<-.112?.0368:.0368-.0016*Math.min(1,(z+.112)/.014)
export function broken(seed){
 let q=seed*7919+17;const r=()=>(q=Math.imul(1664525,q)+1013904223>>>0)/4294967296,TAU=2*pi
 // Çatlak: düz parçalı, birkaç köşeli çizgi. loop: şişenin çevresini dolanır.
 const crack=(n,amp,loop)=>{const v=Array.from({length:n+1},()=>(r()*2-1)*amp);if(loop)v[n]=v[0];return t=>{const x=Math.min(.99999,Math.max(0,loop?t-Math.floor(t):t))*n,i=Math.floor(x);return v[i]+(v[i+1]-v[i])*(x-i)}}
 const low=crack(9,.013,true),high=crack(8,.0095,true),floor=a=>-.199+low(a/TAU),roof=a=>-.1165+high(a/TAU)
 const list=[],FACE=[.030,.0118,.0032,.46],EDGE=[.36,.155,.042,.94]
 const at=(a,R,z)=>[R*Math.cos(a),R*Math.sin(a),z]
 function piece(faces,paper){
  const pos=[],col=[],lab=[],uv=[],area=(a,b,c)=>{const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]);return Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])}
  for(const [a,b,c,d,edge] of faces)for(const t of [[a,b,c],[a,c,d]])if(area(...t)>1e-9)for(const v of t){pos.push(...v);col.push(...(edge?EDGE:FACE))}
  // Etiket: camın üstünde, kâğıdın boyunda kesilir. [açı, z] köşeleri.
  for(const quad of paper){const c=quad.map(([a,z])=>[a,Math.min(PAPER[1],Math.max(PAPER[0],z))]),p=c.map(([a,z])=>at(a,.0374,z));for(const t of [[0,1,2],[0,2,3]])if(area(...t.map(i=>p[i]))>1e-9)for(const i of t){lab.push(...p[i]);uv.push(1-c[i][0]/TAU,(c[i][1]-PAPER[0])/.0736)}}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g=toCreasedNormals(g,.75)
  // Parça kendi ağırlık merkezinde durur.
  const c=new T.Vector3(),v=new T.Vector3(),P=g.attributes.position;for(let i=0;i<P.count;i++)c.add(v.fromBufferAttribute(P,i));c.divideScalar(P.count);g.translate(-c.x,-c.y,-c.z)
  // Yere değecek uçlar: birbirine en uzak köşeler. gyr: dönmeye direnci (m²).
  const hull=[],far=new Float32Array(P.count).fill(9);let pick=0,gyr=0
  for(let i=0;i<P.count;i++){const d=v.fromBufferAttribute(P,i).lengthSq();gyr+=d/P.count;if(d>v.fromBufferAttribute(P,pick).lengthSq())pick=i}
  for(let k=0;k<16;k++){const h=new T.Vector3().fromBufferAttribute(P,pick);hull.push(h);let best=0;for(let i=0;i<P.count;i++){const d=far[i]=Math.min(far[i],v.fromBufferAttribute(P,i).distanceTo(h));if(d>best){best=d;pick=i}}if(best<.004)break}
  let paperGeo=null;if(lab.length){paperGeo=new T.BufferGeometry();paperGeo.setAttribute('position',new T.Float32BufferAttribute(lab,3));paperGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));paperGeo.computeVertexNormals();paperGeo.translate(-c.x,-c.y,-c.z)}
  list.push({cam:g,kagit:paperGeo,at:c,hull,gyr:gyr*.7,size:Math.sqrt(gyr)})
 }
 // Çevresi kapalı parça: satırlar a → [yarıçap, z], son satır ilkine kırık kenarla bağlanır.
 const N=26,turn=(rows,edges,paper=[])=>{
  const faces=[],n=rows.length
  for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU;for(let j=0;j<n;j++){const k=(j+1)%n;faces.push([at(a,...rows[j](a)),at(b,...rows[j](b)),at(b,...rows[k](b)),at(a,...rows[k](a)),edges.includes(j)])}}
  piece(faces,paper)
 }
 const fix=c=>()=>c
 turn([a=>[wide(roof(a)),roof(a)],...NECK_CUT.map(fix),a=>[wide(roof(a))-THICK,roof(a)]],[NECK_CUT.length+1])
 {const paper=[];for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU;paper.push([[a,PAPER[0]],[b,PAPER[0]],[b,floor(b)],[a,floor(a)]])}
  turn([...FOOT_CUT.map(fix),a=>[.0368,floor(a)],a=>[.0338,floor(a)],...FOOT_IN.map(fix)],[FOOT_CUT.length],paper)}
 // Gövde: dört dilim, ikisi ortadan da çatlamış.
 const S=4,start=r()*TAU,cuts=Array.from({length:S},(_,k)=>{const c=crack(4,.24),a=start+(k+.32*(r()-.5))*TAU/S;return v=>a+c(v)}),split=new Set([Math.floor(r()*S)]);split.add(([...split][0]+2)%S)
 for(let k=0;k<S;k++){
  const L=cuts[k],R=k<S-1?cuts[k+1]:v=>cuts[0](v)+TAU,mid=crack(4,.11),m=.42+.2*r(),n=6
  const P=(u,v)=>{const l=L(v),a=l+(R(v)-l)*u,f=floor(a);return [a,f+(roof(a)-f)*v]}
  for(const [v0,v1] of split.has(k)?[[()=>0,u=>m+mid(u)],[u=>m+mid(u),()=>1]]:[[()=>0,()=>1]]){
   const G=(i,j)=>{const u=i/n,a=v0(u);return P(u,a+(v1(u)-a)*j/n)},o=(i,j)=>{const [a,z]=G(i,j);return at(a,wide(z),z)},w=(i,j)=>{const [a,z]=G(i,j);return at(a,wide(z)-THICK,z)},faces=[],paper=[]
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){faces.push([o(i,j),o(i+1,j),o(i+1,j+1),o(i,j+1)],[w(i,j),w(i,j+1),w(i+1,j+1),w(i+1,j)]);paper.push([G(i,j),G(i+1,j),G(i+1,j+1),G(i,j+1)])}
   for(let i=0;i<n;i++)faces.push([w(i,0),w(i+1,0),o(i+1,0),o(i,0),true],[o(i,n),o(i+1,n),w(i+1,n),w(i,n),true],[w(0,i),o(0,i),o(0,i+1),w(0,i+1),true],[o(n,i),w(n,i),w(n,i+1),o(n,i+1),true])
   piece(faces,paper)
  }
 }
 return list
}

export function arsenal(k,scene){
 const {start,flush,place,fit}=k,{S,turned,lathe,rod,screw,rivet,block,run,rosette,clamp}=fit,env=k.patina.envMap
 const white=g=>{g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3));return g}
 // Tornadan çıkan parça +Y boyuncadır; elde z eksenine yatar.
 const along=(profile,seg=28)=>white(turned(profile.map(([r,z])=>[r,z]),seg).rotateX(pi/2))
 const box=(w,h,d,x,y,z)=>white(new T.BoxGeometry(w,h,d).translate(x,y,z))
 // Şişe: taban -.235, ağız +.052. Boynu elin tam kavradığı yerde.
 const bottle={
  cam:along([[0,-.231],[.026,-.232],[.0335,-.235],[.0362,-.231],[.0368,-.224],[.0368,-.112],[.0352,-.098],[.028,-.078],[.0195,-.062],[.0162,-.048],[.0155,-.03],[.0155,.032],[.0185,.034],[.0188,.044],[.0172,.0465],[.0128,.0465],[.0124,.03]],32),
  kagit:along([[.03705,-.206],[.03735,-.2055],[.03735,-.1325],[.03705,-.132]],32)
 }
 const label=k.texture(512,160,(c,w,h)=>{
  c.fillStyle='#bfae84';c.fillRect(0,0,w,h);c.fillStyle='#5a2415';c.fillRect(0,0,w,16);c.fillRect(0,h-16,w,16);c.textAlign='center'
  for(const x of [128,384]){c.font='bold 40px Georgia';c.fillText('GAZOZ',x,76);c.font='italic 20px Georgia';c.fillText('Bahçe Sokağı 7',x,110)}
  for(let i=0;i<120;i++){c.fillStyle=i%3?'#3a230f22':'#1c140c44';c.beginPath();c.ellipse(i*137%w,i*61%h,3+i%11,2+i%7,i,0,7);c.fill()}
 })
 {const g=bottle.kagit,uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,1-uv.getX(i),(uv.getY(i)+.206)/.074)} // torna soldan sarar, yazı ters çıkmasın
 const brown={color:0x2c1406,roughness:.13},shown={
  cam:new T.MeshStandardMaterial({...brown,transparent:true,opacity:.8,envMap:env,envMapIntensity:.95}),
  kagit:k.mat(0xb9ac90,.92,{map:label})}
 const inHand={cam:Object.assign(material('sise',{...brown,env}),{transparent:true,opacity:.42}),kagit:material('kagit',{color:0xb9ac90,roughness:.92})}
 inHand.kagit.map=label
 // Camın ardı beyazlaşmaz, kehribara boyanır; ışığın içinden uzun geçtiği kenar koyulaşır.
 // layer: tek yüzün kalınlık payı. gone: solan kırıkta süzgeç de kalkar.
 const filter=(place,layer,o)=>{
  const m=new T.ShaderMaterial({uniforms:{gone:{value:0}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,...o,
   vertexShader:'varying vec3 n,p;void main(){n=normalMatrix*normal;p=(modelViewMatrix*vec4(position,1.)).xyz;'+place+'}',
   fragmentShader:`varying vec3 n,p;uniform float gone;void main(){float k=abs(dot(normalize(n),normalize(p)));gl_FragColor=vec4(pow(vec3(.60,.27,.075),vec3(${layer.toFixed(2)}*(.75+1.7*(1.-k)*(1.-k))*(1.-gone))),1.);}`})
  m.userData.mains=false;return m
 }
 const tint=filter(NEAR,1)
 const build=(geo,mats,held)=>{
  const g=new T.Group();for(const [slot,q] of Object.entries(geo)){const o=new T.Mesh(q,mats[slot]);o.name=(held?'Elde / ':'')+slot;o.castShadow=!held&&slot!=='cam';o.receiveShadow=true;if(held)o.frustumCulled=false;g.add(o)}
  return g
 }
 // Yerde ya da rafta dik durur: grup tabanda, içindeki örgü kaldırılmıştır.
 const target=(parent,w,h,d,y)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());o.visible=false;o.position.y=y;parent.add(o);return o}
 const bottles=BOTTLES.map(({room,at,yaw})=>{
  const group=new T.Group(),model=build(bottle,shown);group.name='Şişe '+room
  model.rotation.x=-pi/2;model.position.y=.235;group.add(model);group.position.set(...at);group.rotation.y=yaw;scene.add(group)
  return {room,group,model,hit:target(group,.17,.36,.17,.16)}
 })

 // Toplu tabanca. Renk köşelerdedir; kabzanın cevizine baklava dilimi işlenmiştir.
 const {leather,ceil}=k.surfaces,grain=(c,w,h)=>{
  c.fillStyle='#b9a48c';c.fillRect(0,0,w,h);for(let i=0;i<260;i++){c.strokeStyle=i%3?'#4a2c1650':'#efdcc040';c.lineWidth=1+i%3;c.beginPath();const x=i*71%w;c.moveTo(x,0);c.bezierCurveTo(x+18*Math.sin(i),h*.3,x-22*Math.cos(i*2),h*.6,x+12*Math.sin(i*3),h);c.stroke()}
  // İşlemenin çerçevesi ve dilimleri; ortası vidaya açık
  c.save();c.beginPath();c.roundRect(w*.14,h*.13,w*.72,h*.76,46);c.clip();c.fillStyle='#5b412c';c.fillRect(0,0,w,h);c.lineWidth=2.4
  for(const s of [-1,1])for(let i=-40;i<80;i++){c.strokeStyle='#1d0f07';c.beginPath();c.moveTo(i*15,0);c.lineTo(i*15+s*h*.62,h);c.stroke();c.strokeStyle='#d9bd9a55';c.lineWidth=1.4;c.beginPath();c.moveTo(i*15+3,0);c.lineTo(i*15+3+s*h*.62,h);c.stroke();c.lineWidth=2.4}
  c.fillStyle='#8d6c4c';c.beginPath();c.moveTo(w*.5,h*.27);c.lineTo(w*.74,h*.45);c.lineTo(w*.5,h*.63);c.lineTo(w*.26,h*.45);c.fill();c.restore()
  c.strokeStyle='#2a170a';c.lineWidth=3;c.beginPath();c.roundRect(w*.14,h*.13,w*.72,h*.76,46);c.stroke()
 },carved=k.texture(256,512,grain)
 const white3=o=>({color:0xffffff,...o}),old=(o,m)=>fit.skin(0xffffff,{vertexColors:true,env:.55,bump:.25,...o,...m})
 const gun=revolver({mavi:old({rust:.16,under:0x3a2013,rough:.4,metal:.72,size:.16}),celik:old({rust:.12,under:0x46301f,rough:.38,metal:.75,size:.16}),
  agac:k.mat(0xffffff,.6,{vertexColors:true,map:carved,bumpMap:carved,bumpScale:.5}),pirinc:old({rust:.05,under:0x4b3a1b,rough:.36,metal:.6,size:.12}),kara:k.mat(0xffffff,.9,{vertexColors:true})})
 const own=(kind,o)=>material(kind,white3({env,skin:leather.map,soil:ceil.map,...o}))
 const drawn=revolver({mavi:own('mavi',{roughness:.36,metalness:.7}),celik:own('celik',{roughness:.36,metalness:.72}),agac:own('agac',{roughness:.52,env:null}),pirinc:own('pirinc',{roughness:.34,metalness:.6}),kara:own('kara',{roughness:.95,env:null})},{held:true})
 // Mavi çelik camgöbeği ışıkta boyanmış gibi parlıyordu: elde tutulan çelik rengini yitirir, parlaklığını korur.
 for(const m of new Set(['mavi','celik'].flatMap(k=>{const l=[];drawn.group.traverse(o=>{if(o.isMesh&&o.name.endsWith(k))l.push(o.material)});return l}))){
  const make=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.onBeforeCompile=sh=>{make(sh);sh.fragmentShader=sh.fragmentShader.replace('vec3 nw=normalize(','outgoingLight=mix(outgoingLight,vec3(.93,1.,1.07)*dot(outgoingLight,vec3(.2126,.7152,.0722)),.78);\n    vec3 nw=normalize(')}
  m.customProgramCacheKey=()=>key+'-soluk'
 }
 {const wood=drawn.group.children.find(o=>o.name.endsWith('agac')).material;wood.map=wood.bumpMap=carved;wood.bumpScale=.4}
 // Sol eller: aynı deri, aynı mont kolu; x'te aynalanır, kabzaya ve boyna kendi duruşlarıyla sarılır.
 const hands=[],wear=(group,name,glove,grasp)=>{
  const grip=new T.Group(),side=new T.Group();side.matrixAutoUpdate=false;side.matrix.copy(grasp);grip.scale.x=-1;grip.add(side);group.add(grip);hands.push({name,glove,side})
 }
 wear(drawn.group,'Kabzadaki el',gunHand(),GRASP)
 const inPalm=build(bottle,inHand,true);{const o=new T.Mesh(bottle.cam,tint);o.name='Elde / süzgeç';o.frustumCulled=false;o.renderOrder=1;inPalm.add(o);inPalm.children[0].renderOrder=2}
 const sise=new T.Group(),neck=bottleHand();sise.add(inPalm);wear(sise,'Şişedeki el',neck,NECK)
 // Antrenin camgöbeği ışığı kahverengi deriyi mora çeviriyordu: soğuk ışıkta yüzey kendi rengini korur, parlaklığı değişmez.
 // Fener eli hüzmenin döndüğü yüze bakar; sol elin görünen sırtı bakmaz, ona dumandan küçük bir pay düşer.
 const HUE='vec3 nw=normalize(',keep=m=>{
  const c=m.clone(),slot=m.customProgramCacheKey();c.defines={...m.defines} // clone standart tanımlara döner
  c.onBeforeCompile=sh=>{m.onBeforeCompile(sh);sh.fragmentShader=sh.fragmentShader.replace(HUE,`vec3 tone=mix(diffuseColor.rgb/max(1e-4,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))),vec3(1.1,1.,.8),.22);tone.b=min(tone.b,tone.g*.76);float cold=clamp((outgoingLight.b-outgoingLight.r*.6)/max(1e-5,max(outgoingLight.b,outgoingLight.g)),0.,1.);
    outgoingLight=mix(outgoingLight,tone*dot(outgoingLight,vec3(.2126,.7152,.0722)),.85*smoothstep(0.,.35,cold))*mix(1.,.62,smoothstep(0.,.35,cold))+glow*diffuseColor.rgb*.45;
    `+HUE)}
  c.customProgramCacheKey=()=>slot+'-sol';return c
 }
 // Fener elinin derisi hazır olunca (main.js) bu ellere de o giydirilir.
 const dress=find=>{for(const slot of ['deri','kumas']){let m=find(slot);if(!m)continue;m=keep(m);for(const h of hands){const o=new T.Mesh(h.glove[slot],m);o.name=h.name+' / '+slot;o.frustumCulled=false;o.receiveShadow=true;h.side.add(o);h[slot]=o}}}
 // Şişe elden çıkınca parmaklar açılır.
 const release=out=>{inPalm.visible=!out;const o=hands[1].deri;if(o)o.geometry=out?neck.acik:neck.deri}

 // Bakım çekmecesi: seranın doğu duvarında, sulama hattına bakır boruyla bağlı sac kutu.
 const [dx,dy,dz]=DRAWER,sheet=fit.skin(0x55695c,{rust:.5,rough:.5,metal:.26,env:.32,size:.7,photo:.25}),dark=fit.skin(0x2a2f2b,{rust:.3,rough:.8,metal:.1,env:.1})
 const W=.54,H=.25,D=.27
 start(()=>place(dx,dz,-pi/2,()=>{
  for(const s of [-1,1]){block(sheet,s*(W/2-.006),dy,D/2,.012,H,D,.0015);block(sheet,0,dy+s*(H/2-.006),D/2,W,.012,D,.0015)}
  block(dark,0,dy,.006,W-.02,H-.02,.01,0)
  for(const s of [-1,1]){block(S.cast,s*(W/2-.07),dy-H/2-.06,.012,.034,.14,.02,.002);k.tube(S.cast,[[s*(W/2-.07),dy-H/2-.115,.02],[s*(W/2-.07),dy-H/2-.04,.075],[s*(W/2-.07),dy-H/2-.004,.17]],.007,12);screw([s*(W/2-.07),dy-H/2-.1,.0225],Z,.006)}
  // Basınç kilidi: borudan gelen su sürgüyü iter
  run(S.copper,[[.17,dy+H/2+.004,.12],[.17,2.18,.12],[.17,2.18,.012]],.013,{fit:null,R:.05,seg:14});rosette([.17,2.18,.004],Z,.016)
  lathe(S.brass,[.17,dy+H/2,.12],Y,[[.026,0],[.026,.012],[.019,.016],[.019,.034],[.0135,.04]],22);clamp([.17,1.72,.12],Y,neg(Z),.013,.115)
 }))
 flush('Bakım çekmecesi kutusu')
 const slide=new T.Group();slide.name='Bakım çekmecesi';slide.position.set(dx,dy,dz);slide.rotation.y=-pi/2;scene.add(slide)
 start(()=>{
  const w=W-.034,h=H-.034
  block(sheet,0,0,D+.002,W-.006,H-.006,.012,.002);block(dark,0,-h/2,D/2,w,.006,D-.02,0)
  for(const s of [-1,1])block(sheet,s*(w/2),-.03,D/2,.005,h-.06,D-.02,.001)
  block(sheet,0,-.03,.016,w,h-.06,.005,.001)
  for(const x of [-.13,.05])block(k.wood,x,-h/2+.034,D/2,.022,.062,D-.05,.002)
  for(const s of [-1,1])for(const u of [-1,1])rivet(S.stud,[s*(W/2-.024),u*(H/2-.024),D+.008],Z,.006)
  k.tube(S.bright,[[-.06,-.055,D+.006],[-.06,-.055,D+.04],[-.045,-.055,D+.048],[.045,-.055,D+.048],[.06,-.055,D+.04],[.06,-.055,D+.006]],.0055,20)
  lathe(S.brass,[.17,.03,D+.008],Z,[[.017,0],[.017,.006],[.013,.009],[0,.0095]],22)
  k.sign('BAKIM',-.05,.04,D+.0092,.2,.05,'#d9cfae','#33241a')
 })
 flush('Bakım çekmecesi',slide)
 // Tabanca sol üçte ikide, yağlı bir bezin üstünde yan yatar: namlu sağa, kabza öne bakar.
 start(()=>{
  block(k.wood,-.088,-.034,D/2+.006,.312,.012,D-.05,.002);for(const x of [-.225,.05])block(k.wood,x,-.062,D/2+.006,.02,.046,D-.06,.001)
  const rag=new T.PlaneGeometry(.285,.196,40,28).rotateX(-pi/2),p=rag.attributes.position
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),e=Math.max(0,Math.max(Math.abs(x)/.1425,Math.abs(z)/.098)-.8);p.setY(i,.0022+.0026*Math.sin(x*61+2.3*Math.sin(z*38))*Math.sin(z*52+1)+.0018*Math.sin(x*140+z*90)-.006*e*e*e*8);p.setX(i,x+.004*Math.sin(z*41));p.setZ(i,z+.004*Math.sin(x*33))}
  rag.computeVertexNormals();k.add(rag,k.mat(0x6e5f4a,.96,{side:T.DoubleSide,map:k.texture(256,192,(c,w,h)=>{c.fillStyle='#a08d70';c.fillRect(0,0,w,h);for(let i=0;i<h;i+=2){c.fillStyle=i%4?'#2a1f1422':'#efe0c022';c.fillRect(0,i,w,1)}for(let i=0;i<w;i+=2){c.fillStyle=i%4?'#2a1f141c':'#efe0c01c';c.fillRect(i,0,1,h)}
   for(const [x,y,r] of [[120,80,70],[60,120,42],[190,60,38],[150,140,30]]){const g=c.createRadialGradient(x,y,2,x,y,r);g.addColorStop(0,'#1a110ab0');g.addColorStop(.7,'#1a110a66');g.addColorStop(1,'#1a110a00');c.fillStyle=g;c.fillRect(0,0,w,h)}c.strokeStyle='#7a2a1c';c.lineWidth=4;c.strokeRect(9,9,w-18,h-18)})}),-.088,-.028,D/2+.006)
 })
 flush('Bakım çekmecesinin altlığı',slide)
 const gunModel=gun.group;gunModel.name='Toplu tabanca'
 gunModel.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,-1),new T.Vector3(-1,0,0)));gunModel.position.set(-.098,-.0035,.088);gun.set(3);slide.add(gunModel)
 const front=target(slide,W,H,.05,0);front.position.z=D
 const gunHit=target(slide,.31,.11,.22,.0);gunHit.position.set(-.095,.01,D/2)

 // Kırılan şişe: iki ayrı kesim, dört takım. Üçü yerde kalır, dördüncüsü eskisi solarken kullanılır.
 const cuts=[broken(3),broken(8)]
 const wrecks=Array.from({length:4},(_,i)=>{
  const group=new T.Group();group.name='Kırık şişe '+(i+1);group.visible=false;scene.add(group)
  const glass=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.12,envMap:env,envMapIntensity:.95,transparent:true})
  const paper=new T.MeshStandardMaterial({color:0xa89b7e,map:label,roughness:.92,side:T.DoubleSide,transparent:true})
  const amber=filter('gl_Position=projectionMatrix*vec4(p,1.);',.55,{side:T.DoubleSide})
  const mesh=(geo,m,order)=>{const o=new T.Mesh(geo,m);o.name='Kırık şişe';o.renderOrder=order;o.castShadow=o.receiveShadow=m!==amber;return o}
  const pieces=cuts[i%2].map(p=>{const node=new T.Group();node.add(mesh(p.cam,amber,1),mesh(p.cam,glass,2));if(p.kagit)node.add(mesh(p.kagit,paper,0));group.add(node);return {...p,node}})
  // Durunca sekiz parça üç örgüde toplanır: yerde yatan şişe üç çizimdir.
  let still=null
  const thaw=()=>{if(!still)return;for(const o of still){group.remove(o);o.geometry.dispose()}still=null;for(const p of pieces)p.node.visible=true}
  const freeze=()=>{
   thaw();const all=slot=>mergeGeometries(pieces.filter(p=>p[slot]).map(p=>{p.node.updateMatrix();return p[slot].clone().applyMatrix4(p.node.matrix)})),cam=all('cam')
   still=[mesh(cam,amber,1),mesh(cam,glass,2),mesh(all('kagit'),paper,0)];group.add(...still);for(const p of pieces)p.node.visible=false
  }
  const fade=k=>{glass.opacity=paper.opacity=k;amber.uniforms.gone.value=1-k;if(still)for(const o of still.slice(1))o.castShadow=k===1}
  return {group,pieces,freeze,thaw,fade}
 })
 // Havadaki şişenin süzgeci: fırlatılınca şişeye takılır, parlak duvarın önünde cam beyazlaşmaz.
 const veil=new T.Mesh(bottle.cam,filter('gl_Position=projectionMatrix*vec4(p,1.);',1));veil.name='Havadaki şişe / süzgeç';veil.renderOrder=1;veil.visible=false;scene.add(veil)
 // Yanındaki küçük kırıklar: ince üçgen cam, takım başına on iki.
 const chip=new T.BufferGeometry(),tri=[[-.5,-.3],[.55,-.22],[.05,.6]],face=(y,k)=>tri.map(([x,z])=>[x*k,y,z*k])
 {const a=face(.09,.94),b=face(-.09,1),p=[a[0],a[2],a[1],b[0],b[1],b[2]];for(let i=0;i<3;i++){const k=(i+1)%3;p.push(b[i],a[i],a[k],b[i],a[k],b[k])}
  chip.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3));chip.setAttribute('color',new T.Float32BufferAttribute(p.flatMap((_,i)=>i<6?[.05,.02,.005]:[.36,.155,.042]),3));chip.computeVertexNormals()}
 const shards=new T.InstancedMesh(chip,new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.15,envMap:env,envMapIntensity:.8}),48);shards.name='Cam kırıkları';shards.frustumCulled=false;shards.visible=false;shards.castShadow=false
 {const m=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<48;i++)shards.setMatrixAt(i,m)}
 scene.add(shards)
 return {bottles,shards,wrecks,veil,slide,front,gun:{model:gunModel,hit:gunHit,parts:gun},
  // Eldeki örnekler
  held:{sise,tabanca:drawn.group},drawn,dress,release}
}
const neg=a=>a.map(v=>-v)
