import * as T from 'three'
import {mergeGeometries} from './batches.js'

// Pikabın B yüzü. Cam arkasındaki salonun 3,6 m aralığı, kendi
// koordinatlarında. Ana evde dolaşırken bu sahne hiç çizilmez.
const pitch=3.6,origin=-48,exit=-pitch*1,rows=[2,5,8],gaps=[-2,2,-1]
const zAt=j=>origin-j*pitch
export function echoHall(surfaces,{say,note,sfx,move}){
 const scene=new T.Scene(),parts=new Map(),obstacles=[]
 scene.background=new T.Color(.009,.011,.008)
 const threat={value:new T.Vector3()}
 function wallMat(texture,tint,scale){
  return new T.ShaderMaterial({
   uniforms:{map:{value:texture},tint:{value:new T.Color(tint)},size:{value:scale},root:threat},
   vertexShader:`varying vec3 wp,N;
    void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;N=mat3(modelMatrix)*normal;
     gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`varying vec3 wp,N;uniform sampler2D map;uniform vec3 tint,root;uniform float size;
    void main(){
     vec3 n=normalize(N);
     vec2 uv=abs(n.y)>.5?wp.xz:vec2(abs(n.x)>.5?wp.z:wp.x,wp.y);
     vec3 base=texture2D(map,uv/size).rgb*tint;
     vec2 p=wp.xz+vec2(0.,48.);
     vec2 cell=floor(p/3.6+.5),d=cell*3.6-p;
     float on=step(.21,fract(dot(cell,vec2(.3423,.6713))+.6));
     float warm=step(.57,fract(dot(cell,vec2(.818,.327))));
     vec3 l=vec3(d.x,2.68-wp.y,d.y);
     vec3 bulb=mix(vec3(1.,.84,.5),vec3(.64,.87,.81),warm);
     float direct=(.18+.82*max(0.,dot(n,normalize(l))))/(1.+.92*dot(l,l));
     float bounce=.095+.118*on+.16*exp(-.5*length(d));
     float seam=smoothstep(.0,.57,min(wp.y,2.9-wp.y));
     float under=smoothstep(.36,1.16,length(1.8-abs(d)));
     vec3 col=base*(bounce+bulb*direct*on*3.2)*mix(.34,1.,abs(n.y)>.5?under:seam);
     for(int j=0;j<3;j++){
      vec2 gate=vec2(j==1?7.2:j==2?-3.6:-7.2,-(2.5+float(j)*3.)*3.6);
      col+=base*vec3(.1,1.18,.97)*exp(-.54*distance(p,gate));
     }
     col*=1.-.88*exp(-.44*length(wp.xz-root.xz));
     float mist=smoothstep(4.,28.,distance(cameraPosition,wp));
     gl_FragColor=vec4(mix(col,vec3(.011,.014,.009),mist),1.);
    }`})
 }
 const paper=wallMat(surfaces.wall.map,0xeabd6e,2.58),floor=wallMat(surfaces.floor.map,0xa0845f,3.1)
 const ceiling=wallMat(surfaces.ceil.map,0xb6b4a3,2.63),rail=wallMat(surfaces.trim.map,0x80634a,1.4)
 const skirt=wallMat(surfaces.oak.map,0x54614c,1.7)
 function glow(r,g,b){
  return new T.ShaderMaterial({uniforms:{tone:{value:new T.Vector3(r,g,b)}},
   vertexShader:`varying float far;void main(){vec4 p=modelViewMatrix*vec4(position,1.);far=length(p.xyz);gl_Position=projectionMatrix*p;}`,
   fragmentShader:`varying float far;uniform vec3 tone;void main(){gl_FragColor=vec4(mix(tone,vec3(.011,.014,.009),smoothstep(10.,28.,far)),1.);}`})
 }
 const lamp=glow(1.87,1.63,1.08),cold=glow(1.,1.49,1.47),green=glow(.13,2.37,1.61)
 const put=(g,m)=>{if(!parts.has(m))parts.set(m,[]);parts.get(m).push(g)}
 function box(m,x,y,z,w,h,d){put(new T.BoxGeometry(w,h,d).translate(x,y,z),m)}
 function panel(x,z,w,d){
  box(paper,x,1.935,z,w,1.93,d)
  box(skirt,x,.48,z,w+.012,.96,d+.012)
  for(const [y,h,e,m] of [[.067,.132,.079,rail],[.94,.084,.068,rail],[1.003,.036,.093,skirt],[2.79,.074,.095,rail],[2.856,.064,.152,skirt]]){
   box(m,x,y,z,w+e,h,d+e)
  }
  obstacles.push([x-w/2-.39,x+w/2+.39,z-d/2-.39,z+d/2+.39])
 }
 box(floor,0,-.06,zAt(4),39.6,.12,46.8)
 box(ceiling,0,2.96,zAt(4),39.6,.12,46.8)
 for(const s of [-1,1])panel(19.9*s,zAt(4),.2,46.8)
 for(const j of [-2.53,10.53])panel(0,zAt(j),39.6,.22)
 for(let i=-5;i<=5;i++)for(let j=-2;j<=10;j++){
  const x=i*pitch,z=zAt(j)
  if(i<5&&j<10)panel(x+1.8,z-1.8,.63,.63)
  if(T.MathUtils.euclideanModulo(.3423*i-.6713*j+.6,1)<.21)continue
  const light=T.MathUtils.euclideanModulo(i*.818-j*.327,1)>.57?cold:lamp
  box(skirt,x,2.846,z,.524,.088,1.387)
  for(const s of [-1,1])box(light,x+s*.108,2.792,z,.083,.027,1.22)
  for(let k=-3;k<=3;k++)box(rail,x,2.773,z+k*.19,.492,.014,.012)
 }
 for(let i=-16;i<=16;i++)box(skirt,i*1.2,2.887,zAt(4),.025,.025,46.8)
 for(let j=-7;j<=31;j++)box(skirt,0,2.884,zAt(j/3),39.6,.019,.024)
 for(const [n,row] of rows.entries()){
  const x=gaps[n]*pitch,z=zAt(row+.5)
  for(const s of [-1,1]){
   const a=x+1.47*s,b=s*19.8
   panel((a+b)/2,z,Math.abs(a-b),.235)
   box(green,x+1.445*s,1.68,z+.346,.049,.621,.036)
   box(rail,x+1.445*s,1.68,z+.314,.124,.743,.053)
  }
  box(skirt,x,2.713,z,2.94,.368,.317)
  for(let j=0;j<=n;j++)box(green,x+(j-n/2)*.17,2.678,z+.163,.075,.18,.021)
 }
 const end=zAt(10.43)
 box(rail,exit,1.28,end,2.38,2.56,.16)
 for(const s of [-1,1]){
  box(green,exit+s*.536,1.57,end+.09,1.008,1.644,.04)
  for(const y of [.788,1.324,1.86,2.393])box(skirt,exit+s*.54,y,end+.137,1.07,.051,.064)
  box(skirt,exit+s*.54,1.57,end+.14,.046,1.625,.049)
  box(skirt,exit+s*.54,.394,end+.097,1.014,.625,.081)
  put(new T.SphereGeometry(.052,14,10).translate(exit+s*.116,1.14,end+.208),rail)
 }
 for(const [mat,gs] of parts)scene.add(new T.Mesh(mergeGeometries(gs),mat))
 // Sütunların arasından gelen hareket, dışarıdaki katilden ayrı bir kök dalgası.
 const root=new T.Group(),arms=[]
 scene.add(root)
 const bark=new T.MeshBasicMaterial({map:surfaces.bark.map,color:0x796153})
 const bud=new T.MeshBasicMaterial({color:new T.Color(.39,.065,.022)})
 const spore=new T.SphereGeometry(1,10,8)
 function vine(path,width){
  const curve=new T.CatmullRomCurve3(path),steps=path.length*4
  const g=new T.TubeGeometry(curve,steps,width,6)
  const p=g.attributes.position,center=new T.Vector3(),v=new T.Vector3()
  for(let j=0;j<=steps;j++){
   const t=j/steps
   curve.getPointAt(t,center)
   for(let i=0;i<=6;i++){
    const a=j*7+i
    v.fromBufferAttribute(p,a).sub(center).multiplyScalar((1-t*t)*(.9+.12*Math.sin(j))).add(center)
    p.setXYZ(a,v.x,v.y,v.z)
   }
  }
  return g
 }
 for(let i=0;i<18;i++){
  const pieces=[]
  for(let j=0;j<3;j++){
   const pts=[]
   for(let h=0;h<=9;h++){
    const a=i*2.4+h*.56+j*.75,r=.18+.046*h+.09*Math.sin(h*1.78+i)
    const y=j===2?.045+Math.abs(Math.sin(h*.85+i))*.13:h*(.29-.014*(i%5))+.12*Math.cos(i+h*1.81)
    const reach=j===2?.21*h:r
    pts.push(new T.Vector3(Math.cos(a)*reach,y,Math.sin(a)*reach))
   }
   pieces.push(vine(pts,j===2?.047:.099))
   const p=pts[5]
   pieces.push(vine([p,pts[6],p.clone().multiplyScalar(1.54),pts[7].clone().multiplyScalar(1.38)],.028))
  }
  const arm=new T.Mesh(mergeGeometries(pieces),bark)
  if(i%3===0){
   const seed=new T.Mesh(spore,bud)
   seed.position.set(.35,1.19+i*.034,.12);seed.scale.set(.024,.065,.033)
   arm.add(seed)
  }
  root.add(arm);arms.push(arm)
 }
 function clear(x,z){
  return !obstacles.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)
 }
 // Oyuncu ve takipçi aynı çarpışma kutularını kullanır. Sütunların
 // arasında görüş kesilince en yakın geçilebilir hücreden rota bul.
 const grid=[]
 for(let i=-5;i<=5;i++)for(let j=-2;j<=10;j++){
  const x=i*pitch,z=zAt(j)
  grid.push({x,z,links:[]})
 }
 function line(x,z,u,v){
  const n=Math.ceil(Math.hypot(u-x,v-z)/.18)
  for(let i=1;i<=n;i++)if(!clear(x+(u-x)*i/n,z+(v-z)*i/n))return false
  return true
 }
 for(const cell of grid)for(const b of grid){
  if(cell!==b&&Math.hypot(cell.x-b.x,cell.z-b.z)<pitch+.01&&line(cell.x,cell.z,b.x,b.z))cell.links.push(b)
 }
 function aim(r,x,z){
  if(line(r.x,r.z,x,z))return {x,z}
  const nearest=(u,v)=>grid.find(a=>Math.round(u/pitch)===Math.round(a.x/pitch)&&Math.round((v-origin)/pitch)===Math.round((a.z-origin)/pitch))
  const from=nearest(r.x,r.z),to=nearest(x,z),path=new Map([[to,null]]),pending=[to]
  for(const a of pending){
   if(a===from)break
   for(const b of a.links)if(!path.has(b)){path.set(b,a);pending.push(b)}
  }
  let target=from
  while(path.get(target)){
   const next=path.get(target)
   if(!line(r.x,r.z,next.x,next.z))break
   target=next
  }
  return target
 }
 let active=false,elapsed=0,pulse=0,saved,escaped=false
 function enter(home){
  if(active)return
  saved=home;active=true;elapsed=pulse=0
  root.position.set(0,0,zAt(-2));threat.value.copy(root.position)
  move({x:0,z:origin,yaw:0,pitch:0})
  sfx('needle');say('İğne takıldı. Cam kapıyı bul.',2600)
 }
 function leave(ok){
  if(!active)return
  active=false;move(saved);saved=null
  if(ok){
   escaped=true;sfx('pin')
   say('Telefonun öbür ucundaki ses benimmiş.',3600)
   note('Plak · Camın ardındaki koridordan döndüm. Telefondaki ses bana aitti.')
  }else{
   sfx('tear');say('Plak başa sardı. Tekrar deneyebilirim.',3000)
  }
 }
 function update(dt,x,z){
  if(!active||!dt)return
  elapsed+=dt
  const r=root.position
  const target=aim(r,x,z)
  const dx=target.x-r.x,dz=target.z-r.z,length=Math.hypot(dx,dz)
  const step=Math.min(dt*Math.min(2.58,1.72+elapsed*.035),length)/Math.max(.001,length)
  if(elapsed>1.7){
   r.x+=dx*step;r.z+=dz*step
  }
  threat.value.copy(r)
  arms.forEach((a,i)=>{a.rotation.y=elapsed*(i%2?1:-1)*.77+i;a.scale.y=.925+.095*Math.sin(elapsed*4.3+i)})
  const distance=Math.hypot(x-r.x,z-r.z)
  pulse-=dt
  if(pulse<0){sfx(distance<5?'tear':'rustle');pulse=T.MathUtils.clamp(distance*.09,.32,1.61)}
  if(z<end+1.1&&Math.abs(x-exit)<1.24)leave(true)
  else if(distance<.78&&line(r.x,r.z,x,z))leave(false)
 }
 return {scene,enter,clear,update,get active(){return active},get escaped(){return escaped}}
}
