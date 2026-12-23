import * as T from 'three'

// Döşemeli mobilya. Minder düz bir kutu değildir: ortası kabarık, oturulan yeri çökmüş,
// düğmelerin çevresi büzülmüştür. Kumaşın deseni metre ölçüsünde akar; üstten öne kesilmeden iner.
const V=T.Vector3,pi=Math.PI,{abs,sin,cos,exp,max,min,sign,hypot,atan2,round}=Math
const clamp=(v,a,b)=>min(b,max(a,v)),ease=(v,a,b)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}

// Aynı yerdeki köşelerin normalini ortaklaştırır: yüzler arasında dikiş çizgisi kalmaz.
function weld(g){
 g.computeVertexNormals()
 const p=g.attributes.position,n=g.attributes.normal,sum=new Map(),key=i=>round(p.getX(i)*2e4)+','+round(p.getY(i)*2e4)+','+round(p.getZ(i)*2e4)
 for(let i=0;i<p.count;i++){const k=key(i),s=sum.get(k)??[0,0,0];s[0]+=n.getX(i);s[1]+=n.getY(i);s[2]+=n.getZ(i);sum.set(k,s)}
 for(let i=0;i<p.count;i++){const [x,y,z]=sum.get(key(i)),l=hypot(x,y,z)||1;n.setXYZ(i,x/l,y/l,z/l)}
 return g
}
// Köşe renkleri aralıkların gölgesini taşır. Odanın ışık eklentisi kopyada da kalır.
export function dyed(m){
 const c=m.clone();c.vertexColors=true;c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey
 return c
}

export function upholstery({add}){
 const place=(g,m,[x=0,y=0,z=0,rx=0,ry=0,rz=0])=>add(g,m,x,y,z,rx,ry,rz)
 // İnce ekseni y olan yumuşak gövde. crown: kabarıklık, sag: çökme, tufts: [x,z] düğmeler,
 // pipe: fitil malzemesi, grain: ahşapta lifin yönü, low: alt kenardaki gölge.
 function soft(m,at,w,h,d,{r=.05,crown=0,bulge=0,sag=0,tufts=[],pull=.02,tile=.42,wear=0,seed=1,pipe,cord=.0042,rims=[1,-1],low=.62,back=1,cell=.045,grain,arch=0}={}){
  const H=[w/2,h/2,d/2],R=min(r,...H)
  const surf=(px,py,pz)=>{
   const c=[px,py,pz].map((v,i)=>clamp(v,R-H[i],H[i]-R)),q=[px-c[0],py-c[1],pz-c[2]],l=hypot(...q)||1
   const o=c.map((v,i)=>v+q[i]/l*R),u=px/H[0],v=py/H[1],s=pz/H[2],top=max(0,v)
   const flat=(1-u**4)*(1-s**4)
   o[1]+=crown*flat*v+arch*(1-u*u)*top
   o[0]+=bulge*u**5*(1-v*v)*(1-s**4);o[2]+=bulge*s**5*(1-v*v)*(1-u**4)
   if(sag)o[1]-=sag*exp(-((u-.08*sin(seed))**2)*3.2-((s+.12)**2)*3.4)*top
   for(const [a,b] of tufts){
    const x=o[0]-a,z=o[2]-b,e=hypot(x,z),t=atan2(z,x)
    o[1]-=top*(pull*exp(-e*e/.0021)+pull*.55*exp(-e/.07)-.0045*sin(t*5+a*31)*exp(-e/.06)*min(1,e/.03))
   }
   if(wear){
    const n=sin(o[0]*21+seed*3)*sin(o[2]*17-seed)+.6*sin(o[0]*37-o[2]*29+seed*7)
    o[1]+=wear*n*flat*v
    // Fitile doğru toplanan ince kırışıklar
    o[1]+=wear*1.1*sin(o[0]*64+seed*5)*abs(s)**7*(1-u**6)*v;o[1]+=wear*1.1*sin(o[2]*58+seed*2)*abs(u)**7*(1-s**6)*v
    o[2]+=wear*.9*sin(o[0]*47+seed)*s**5*(1-v*v)
   }
   return o
  }
  const n=H.map(v=>clamp(2*Math.ceil(v/cell),4,34)),g=new T.BoxGeometry(2,2,2,...n),p=g.attributes.position,uv=g.attributes.uv
  const col=m.vertexColors?new Float32Array(p.count*3):null,spread=t=>sign(t)*(1-(1-abs(t))**(tufts.length?1.22:1.55))
  const nor=g.attributes.normal,shift=seed*.37
  for(let i=0;i<p.count;i++){
   const a=[spread(p.getX(i))*H[0],spread(p.getY(i))*H[1],spread(p.getZ(i))*H[2]],[x,y,z]=surf(...a)
   const nx=nor.getX(i),ny=nor.getY(i),nz=nor.getZ(i),fall=h/2-y
   let U=x,W=-z
   if(abs(nz)>.5)W=-sign(nz)*(d/2+fall);else if(abs(nx)>.5)grain||h<w*.45?U=sign(nx)*(w/2+fall):(U=sign(nx)*-z,W=y-h/2-d/2);else if(ny<0)U=-x
   if(grain==='x')[U,W]=[W,U]
   p.setXYZ(i,x,y,z);uv.setXY(i,U/tile+shift,W/tile+shift*1.7)
   if(col){
    const v=a[1]/H[1],side=max(abs(a[0]/H[0]),abs(a[2]/H[2]))
    let c=ny>.5?1:ny<-.5?.35:low+(1-low)*ease(v,-1,.85)
    if(back<1&&a[2]<0)c*=back+(1-back)*ease(a[2]/H[2],-1,-.45)
    for(const [q,t] of tufts)c*=1-.5*max(0,v)*exp(-((x-q)**2+(z-t)**2)/.0013)
    if(ny>.5)c*=1-.22*ease(side,.86,1)
    c*=1.16;col.set([c,c,c],i*3)
   }
  }
  if(col)g.setAttribute('color',new T.BufferAttribute(col,3))
  place(weld(g),m,at)
  if(pipe)for(const s of rims){
   const pts=[],N=26,edge=(i,a,b)=>{const t=spread(i/N*2-1);return a*t+b}
   for(let i=0;i<N;i++)pts.push(surf(edge(i,H[0],0),s*H[1],H[2]))
   for(let i=0;i<N;i++)pts.push(surf(H[0],s*H[1],edge(i,-H[2],0)))
   for(let i=0;i<N;i++)pts.push(surf(edge(i,-H[0],0),s*H[1],-H[2]))
   for(let i=0;i<N;i++)pts.push(surf(-H[0],s*H[1],edge(i,H[2],0)))
   const line=pts.filter((q,i)=>hypot(...q.map((v,j)=>v-pts[(i+1)%pts.length][j]))>.006).map(q=>new V(...q))
   const t=new T.TubeGeometry(new T.CatmullRomCurve3(line,true),110,cord,6,true)
   if(pipe.vertexColors)t.setAttribute('color',new T.BufferAttribute(new Float32Array(t.attributes.position.count*3).fill(.8),3))
   place(t,pipe,at)
  }
  return surf
 }
 // Kırlent: kenarı ince, köşeleri kulak gibi çekik, üstünde elle vurulmuş çukur. Yüzü +z.
 function pillow(m,at,w,h,t,{pipe,tile=.4,seed=1}={}){
  const N=24,shape=(u,v,s)=>{
   const puff=((1-u*u)*(1-v*v))**.46,dent=exp(-((u-.06)**2)*3.4)*ease(v,.1,1)
   return [u*w/2*(1-.075*(1-v*v)*u*u),v*h/2*(1-.075*(1-u*u)*v*v)-.055*h*dent*v,
    s*t/2*puff*(1-.5*dent)+.004*sin(u*7+seed)*sin(v*6-seed*2)*puff+.0035*s*sin(atan2(v,u)*9+seed)*ease(hypot(u,v),.5,1.1)*puff]
  }
  for(const s of [1,-1]){
   const g=new T.PlaneGeometry(2,2,N,N),p=g.attributes.position,uv=g.attributes.uv
   for(let i=0;i<p.count;i++){
    const u=sin(p.getX(i)*pi/2),v=sin(p.getY(i)*pi/2),[x,y,z]=shape(u,v,s)
    p.setXYZ(i,x,y,z);uv.setXY(i,s*x/tile+seed*.31,y/tile+seed*.17)
   }
   if(s<0){const a=g.index.array;for(let i=0;i<a.length;i+=3)[a[i],a[i+1]]=[a[i+1],a[i]]}
   if(m.vertexColors)g.setAttribute('color',new T.BufferAttribute(new Float32Array(p.count*3).fill(1),3))
   g.computeVertexNormals();place(g,m,at)
  }
  if(!pipe)return
  const rim=[]
  for(let e=0;e<4;e++)for(let i=0;i<14;i++){
   const q=sin((i/14*2-1)*pi/2),[u,v]=[[q,1],[1,-q],[-q,-1],[-1,q]][e];rim.push(new V(...shape(u,v,0)))
  }
  place(new T.TubeGeometry(new T.CatmullRomCurve3(rim,true),120,.0045,6,true),pipe,at)
 }
 // Düğme: kumaş kaplı yassı kubbe. at: yüzeydeki yer, yön y ekseni.
 const button=(m,at,r=.013)=>place(new T.SphereGeometry(r,12,7,0,2*pi,0,pi/2).scale(1,.62,1),m,at)
 // Kenarı pahlı ahşap: planı ya da yandan görünüşü çizilir. Lif t eksenini izler.
 function board(m,pts,thick,at,{tile=1.3,bevel=.006,swap=false,seed=1}={}){
  const shape=new T.Shape();pts.forEach(([x,y,...c],i)=>i?c.length?shape.quadraticCurveTo(x,y,...c):shape.lineTo(x,y):shape.moveTo(x,y))
  const g=new T.ExtrudeGeometry(shape,{depth:thick-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:3,curveSegments:10}).translate(0,0,bevel-thick/2)
  const uv=g.attributes.uv,p=g.attributes.position
  for(let i=0;i<uv.count;i++){const a=p.getX(i)+p.getZ(i)*.6,b=p.getY(i)+p.getZ(i)*.3;uv.setXY(i,(swap?b:a)/tile+seed*.31,(swap?a:b)/tile+seed*.17)}
  place(g,m,at)
 }
 return {soft,pillow,button,board}
}

// Üç kişilik kanepe ile aynı takımın koltuğu; w dış genişlik. Oturma yüksekliği .5, derinlik .89.
// style: 1950 ahşap taçlı ve kapitoneli, 1970 kadife fitilli ve kalın ahşap kollu, 1990 çiçekli ve rulo kollu.
export function settee(k,style,w,{fabric,wood,cushion,edge,leg,button=edge}){
 const {soft,pillow,button:stud,board}=upholstery(k),cloth=dyed(fabric)
 const old=style===1950,cord=style===1970,floral=style===1990
 const arm=old?.17:cord?.2:.235,room=w-2*arm,n=w>2?3:w>1.7?2:1,d=room/n,tile=old?.52:cord?.6:.74
 const wide=w/2-arm/2,depth=old?.8:.88
 for(const s of [-1,1])for(const z of [-1,1])leg(s*(w/2-.12),z*(depth/2-.115))
 // Şase ve oturak altı
 soft(wood,[0,.232,0],w-.03,.07,depth-.02,{r:.014,grain:'x',tile:1.3,cell:.14})
 soft(cloth,[0,.308,.012],w-.03,.125,depth-.035,{r:.035,bulge:.008,tile,wear:.0015,low:.55,cell:.07,seed:3})
 for(let i=0;i<n;i++){
  const x=(i-(n-1)/2)*d,seed=1+i*2.3+w
  // Oturak minderi: ortası çökük, iki kenarı fitilli
  soft(cloth,[x,.432,.075],d-.008,.15,depth-.2,{r:.045,crown:.026,bulge:.016,sag:[.024,.031,.018][i%3],tile,wear:.0032,seed,pipe:edge,back:.55,cell:.04})
  // Sırt minderi: kapitone düğmeleri kumaşı içeri çeker
  const H=old?.56:.6,cols=n===1||old?[-.27,0,.27]:[-.25,.25],rows=old?[-.13,.1]:cord?[-.12,.12]:[-.03]
  const tufts=rows.flatMap(b=>cols.map(a=>[a*d,b])),lean=old?.17:.21,at=[x,old?.7:.735,old?-.2:-.215,pi/2-lean]
  const surf=soft(cloth,at,d-.006,old?.16:.2,H,{r:old?.055:.075,crown:old?.02:.042,bulge:.014,tufts,pull:old?.02:.03,tile,wear:.003,seed:seed+5,pipe:edge,rims:old?[1]:[1],back:1,cell:.023})
  for(const [a,b] of tufts){
   const h=old?.08:.1,[,y]=surf(a,h,b),c=cos(at[3]),s=sin(at[3])
   stud(button,[x+a,at[1]+(y+.001)*c-b*s,at[2]+(y+.001)*s+b*c,at[3]],.0125)
  }
 }
 // Sırtlık gövdesi ve üstündeki kayıt
 const lean=.11
 soft(cloth,[0,.62,-depth/2+.085,-lean],w-(old?.05:.09),.68,old?.11:.15,{r:.045,tile,wear:.0015,low:.5,cell:.08,seed:9})
 if(old){
  // Taç: ortası hafif yükselen, iki ucu kıvrılıp kola inen tek parça ahşap
  const a=w/2-.012,pts=[[-a,-.36],[-a,.0],[-a,.05,-a+.07,.062]],m=14
  for(let i=1;i<=m;i++){const t=-1+2*i/m,x=t*(a-.07);pts.push([x,.062+.028*(1-t*t)])}
  pts.push([a,.05,a,0],[a,-.36],[a-.045,-.36],[a-.05,-.02,a-.09,.004])
  for(let i=1;i<=m;i++){const t=1-2*i/m,x=t*(a-.09);pts.push([x,.004+.022*(1-t*t)])}
  pts.push([-a+.05,-.02,-a+.045,-.36])
  board(wood,pts,.05,[0,.925,-depth/2+.052,-lean],{bevel:.012,swap:true})
 }
 for(const s of [-1,1]){
  if(old){
   soft(cloth,[s*wide,.47,.005],arm-.02,.34,depth-.05,{r:.035,bulge:.01,tile,wear:.0015,low:.45,cell:.06,seed:11+s})
   // Kol: önde genişleyen, avuca göre yuvarlatılmış ahşap; altında öne eğik dikme
   board(wood,[[-.05,-.35],[.05,-.35],[.052,.1],[.066,.26,.07,.36],[.066,.43,0,.436],[-.066,.43,-.07,.36],[-.066,.26,-.052,.1]],.04,[s*wide,.668,.0,pi/2],{bevel:.013,seed:4+s})
   board(wood,[[-.062,-.2],[.062,-.2],[.05,-.02,.056,.2],[-.056,.2],[-.05,-.02,-.062,-.2]],.034,[s*wide,.458,depth/2-.022],{bevel:.008,seed:6+s})
  }else if(cord){
   soft(cloth,[s*wide,.465,-.01],arm-.05,.33,depth-.12,{r:.05,bulge:.012,tile,wear:.0015,low:.45,cell:.06,seed:12+s})
   // Kalın masif kol, iki dikme ve alttan bağlayan kayıt
   board(wood,[[-.088,-.43],[-.05,-.445,.05,-.445],[.088,-.445,.09,-.4],[.096,0,.092,.4],[.088,.452,.03,.455],[-.03,.455],[-.088,.452,-.092,.4],[-.096,0,-.09,-.4],[-.09,-.43,-.088,-.43]],.052,[s*wide,.66,.005,pi/2],{bevel:.016,seed:2+s})
   for(const z of [-.33,.36])board(wood,[[-.045,-.2],[.045,-.2],[.036,0,.045,.2],[-.045,.2],[-.036,0,-.045,-.2]],.085,[s*(w/2-.034),.445,z,0,pi/2],{bevel:.01,seed:z*5+s})
   board(wood,[[-.3,-.028],[.32,-.028],[.32,.028],[-.3,.028]],.034,[s*(w/2-.03),.3,.015,0,pi/2],{bevel:.006,swap:true,seed:8})
  }else{
   // Rulo kol: gövdenin üstünde dışa taşan silindir, önünde büzgülü göbek
   soft(cloth,[s*(wide-.012),.42,0],arm-.045,.31,depth-.03,{r:.04,bulge:.008,tile,wear:.0015,low:.45,cell:.06,seed:14+s})
   soft(cloth,[s*(wide+.012),.588,.004],arm+.014,.215,depth+.012,{r:.106,bulge:.004,tile,wear:.0022,low:.72,cell:.028,seed:15+s})
   const cx=s*(wide+.012),z=depth/2+.0105
   for(let j=0;j<34;j++){const a=j*pi/17,q=[];for(let i=0;i<4;i++){const e=.014+.024*i;q.push(new V(cx+cos(a+.03*i)*e,.588+sin(a+.03*i)*e*.84,z-.0009-.012*(e/.09)**3))}
    const t=new T.TubeGeometry(new T.CatmullRomCurve3(q),5,.0015,5);t.setAttribute('color',new T.BufferAttribute(new Float32Array(t.attributes.position.count*3).fill(.86),3));k.add(t,cloth)}
   stud(button,[cx,.588,z-.003,pi/2],.017)
  }
  if(w>1.2||s<0)pillow(cushion,[s*(w/2-arm-(w>1.2?.2:.21)),.715,-.01,-.33,-.3*s,.13*s],.44,.43,.19,{pipe:edge,tile:.46,seed:3+s})
 }
 if(!floral)return
 // Çiçekli takımın eteği: köşelerde ve minder aralarında pilili, yere iki parmak kala biter.
 const run=(len,x,z,ry,folds)=>{
  const N=round(len/.012),g=new T.PlaneGeometry(1,1,N,5),p=g.attributes.position,uv=g.attributes.uv,c=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
   const u=(p.getX(i)+.5)*len,v=.5-p.getY(i);let o=.004*sin(u*19+x*7)*v,dark=1
   for(const f of folds){const e=abs(u-f*len);o-=.02*exp(-((e/.011)**2))*(.35+.65*v);dark*=1-.55*exp(-((e/.012)**2))}
   p.setXYZ(i,u-len/2,.27-.232*v,o+.012*v);uv.setXY(i,(u+x)/tile,-(v*.232+.6)/tile)
   const q=dark*(1-.35*v);c.set([q,q,q],i*3)
  }
  g.setAttribute('color',new T.BufferAttribute(c,3));g.computeVertexNormals();k.add(g,cloth,x,0,z,0,ry)
 }
 run(w-.02,0,depth/2-.004,0,[.012,1/3,2/3,.988]);for(const s of [-1,1])run(depth-.02,s*(w/2-.012),0,s*pi/2,[.015,.985])
}
