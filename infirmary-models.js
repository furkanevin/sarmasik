import * as T from 'three'
import {forms} from './forms.js'
import {infirmaryMaterials} from './infirmary-materials.js'
import {bed,bedhead,drip,eyeChart,caster} from './infirmary-bed.js'
import {bayWindow} from './infirmary-window.js'

const pi=Math.PI

// D · Revir. Her grup kurulduktan sonra settle() parçaların birbirine düşürdüğü gölgeyi köşelere işler.
export function infirmary(kit,scene){
 const shapes=forms(kit),k={...shapes,...infirmaryMaterials(shapes)}
 kit.ward=k // revirin kapısı (room-doors.js) aynı boyayı ve parçaları kullanır
 const {start,place,flush,block,contact,settle,point,poster,vine,wire}=k
 const leaf=new T.Group()
 leaf.position.set(8.785,0,0);scene.add(leaf)
 start(()=>{
  point(0xb8e2dc,3.75,5.72,2.21,-3.48,2.94)
  point(0xffc588,2.25,6.32,1.72,1.97,2.81)
  tileTrim(k)
  settle({cell:.03,reach:.1,low:.5})
  tubeLight(k,7.23,-1.47,1.61);tubeLight(k,6.351,1.46,1.32,true)
  settle({floor:-1,low:.35})
  place(6.83,2.99,pi,()=>{
   block(0,.695,2.23,1.16);contact(0,.661,2.72,1.62);contact(0,.7,2.2,1.05,.005)
   bed(k)
  })
  settle({cell:.013,reach:.3,low:.12,walls:[['z',3,-1]]})
  place(6.83,2.99,pi,()=>{
   bedhead(k);drip(k,1.364,.531);block(1.358,.531,.292,.287)
   eyeChart(k,-1.66,1.733)
  })
  settle({low:.25,walls:[['z',3,-1]]})
  place(10,-2.981,-pi/2,()=>{
   bayWindow(k)
   settle({low:.22,reach:.16,floor:-9})
   radiator(k)
   settle({cell:.012,reach:.2,low:.1,walls:[['x',10,-1]]})
   // Dal aralıktan içeri girmiş, denizlikten peteğe iniyor.
   wire(k.darkwood,[[.42,2.3,-.62],[.2,2.02,-.38],[.045,1.80,-.22],[-.03,1.62,-.08],[-.12,1.455,-.01],[-.21,1.402,.045],[-.262,1.385,.085],[-.285,1.24,.10],[-.30,1.10,.17],[-.35,.86,.205],[-.33,.62,.215],[-.39,.40,.21]],t=>.0125-.009*t,70,8)
   vine(.02,1.76,-.17,-.1,-.3,.15,.004);vine(-.05,1.45,.0,-.3,-.02,.06,.004);vine(-.28,1.36,.10,-.09,-.95,.12,.004)
  })
  place(5.6,-4.25,0,()=>{block(0,0,1.37,.747);medicineTable(k)})
  settle({low:.16,walls:[['z',-5.06,1]]})
  place(5.61,-5.06,0,()=>poster(1,0,1.74,.937,1.33))
  place(4.06,-1.56,pi/2,()=>{
   poster(0,.27,1.71,1.026,1.211)
   vine(1.54,2.92,.074,-.681,-1.611,.023,.019)
   block(.28,.394,1.089,.65)
   place(.28,.391,0,()=>trolley(k,1.04,.6,towels))
  })
  settle({low:.16,walls:[['x',4.06,1]]})
  place(10,-.5,-pi/2,()=>{block(0,.6,1,1.2);contact(0,.62,1.53,1.86);locker(k)})
  settle({cell:.02,reach:.2,low:.42,walls:[['x',10,-1]]})
 })
 flush('Revir')
 start(()=>place(0,0,-pi/2,()=>lockerDoor(k)))
 settle({floor:-1,low:.4})
 // Kapağın bütün süsleri tek menteşede döner.
 flush('Dolap',leaf)
 return leaf
}

// Çininin üst bitiş sırası ve yuvarlak süpürgelik. Kapı kasalarında kesilir.
function tileTrim({slab,joinery,place}){
 const run=(a,b)=>{
  slab(joinery,(a+b)/2,1.327,.006,b-a,.032,.024,.008)
  slab(joinery,(a+b)/2,.045,.008,b-a,.09,.024,.009)
 }
 place(4.06,0,pi/2,()=>{run(-3,-2.21);run(-.79,5.06)})
 place(0,-5.06,0,()=>{run(4.06,7.99);run(9.41,10)})
 place(0,3,pi,()=>run(-10,-4.06))
 place(10,0,-pi/2,()=>{run(-5.06,-4.1);run(-1.87,3)})
 place(10,0,-pi/2,()=>slab(joinery,-2.985,.045,.008,2.23,.09,.024,.009))
}

// Tavana iki borudan asılı saç gövde, soketler, starter ve tel kafes.
function tubeLight(k,x,z,len,tired=false){
 const {slab,disk,rod,bolt,bend,white,steel,iron2,put}=k,y=2.845
 const dim=tired?new T.MeshBasicMaterial({color:new T.Color(.42,.52,.45)}):k.cold
 for(const s of [-1,1]){
  const u=x+s*len*.31
  disk(white,u,2.985,z,.045,.03);rod(steel,[[u,2.98,z],[u,y+.03,z]],.009,8);bolt(steel,u,y+.026,z,.013,'y')
 }
 slab(white,x,y,z,len,.05,.09,.008)
 for(const s of [-1,1]){
  slab(white,x,y-.005,z+s*.098,len,.006,.125,.002,s*.42);slab(white,x,y-.038,z+s*.156,len,.022,.007,.003)
  for(const e of [-1,1]){
   slab(steel,x+e*(len/2-.028),y-.052,z+s*.071,.022,.062,.044,.006)
   disk(steel,x+e*(len/2-.052),y-.066,z+s*.071,.0155,.03,0,pi/2)
  }
  put(new T.CylinderGeometry(.0132,.0132,len-.13,14,1,true),s>0?dim:k.cold,x,y-.066,z+s*.071,0,0,pi/2)
 }
 disk(iron2,x+len*.2,y-.035,z,.017,.03)
 for(const e of [-1,1])slab(white,x+e*(len/2-.003),y-.014,z,.008,.082,.31,.003)
 const n=Math.round(len/.115)
 for(let i=0;i<=n;i++){
  const u=x-len/2+.012+i*(len-.024)/n
  rod(iron2,bend([[u,y-.046,z-.158],[u,y-.112,z-.135],[u,y-.112,z+.135],[u,y-.046,z+.158]],.03,3),.0017,5)
 }
 for(const s of [-1,0,1])rod(iron2,[[x-len/2+.012,y-.113,z+s*.09],[x+len/2-.012,y-.113,z+s*.09]],.0017,5)
}

// Dökme demir dilimli radyatör: her dilim üç kolon, dilimler nipel göbeklerle bağlanır.
function radiator(k){
 const {rod,bend,put,turn,disk,slab,bolt,knob,cast,steel,brass,bakelite}=k
 const n=20,step=.0745,z=.122,lo=.185,hi=1.035,end=n/2*step,y=lo+.022,from=k.made.length
 k.wallShade(0,.62,.0022,1.95,1.25);k.contact(0,.13,1.9,.42)
 for(let i=0;i<n;i++){
  const x=(i-(n-1)/2)*step,m=(lo+hi)/2
  rod(cast,bend([[x,m,z-.055],[x,hi,z-.055],[x,hi,z+.055],[x,lo,z+.055],[x,lo,z-.055],[x,m,z-.055]],.05,6),.0205,9,{closed:true,flat:1.18})
  rod(cast,[[x,lo+.01,z],[x,hi-.01,z]],.0175,8,{cap:false})
  for(const y of [lo+.022,hi-.022]){
   rod(cast,[[x,y,z-.046],[x,y,z+.046]],.027,9,{flat:.82})
   turn(cast,x,y,z,[[0,-.037],[.024,-.037],[.029,-.032],[.034,-.02],[.034,.02],[.029,.032],[.024,.037],[0,.037]],0,pi/2,14)
  }
  if(i===0||i===n-1)for(const s of [-1,1])turn(cast,x,0,z+s*.055,[[0,0],[.026,0],[.027,.008],[.018,.03],[.015,.09],[.019,.16],[0,.17]],0,0,12)
 }
 // Uçlarda kör tapa, üstte hava purjörü.
 for(const s of [-1,1])put(new T.CylinderGeometry(.026,.026,.016,6),cast,s*(end+.008),hi-.022,z,0,0,pi/2)
 disk(brass,-end-.024,hi-.022,z,.007,.02,0,pi/2,12);disk(brass,-end-.036,hi-.022,z,.010,.008,0,pi/2,12)
 // Köşe vana: rakor somunu, gövde, salmastra ve bakalit çark.
 const nut=(x,r,h)=>put(new T.CylinderGeometry(r,r,h,6),brass,x,y,z,0,0,pi/2)
 const vx=end+.105,rx=-end-.103
 nut(end+.012,.022,.022);disk(brass,end+.034,y,z,.0135,.03,0,pi/2,14);nut(end+.056,.024,.026)
 knob(brass,vx,y,z,.027);disk(brass,vx-.026,y,z,.0165,.03,0,pi/2,14)
 turn(brass,vx,y,z,[[0,.02],[.018,.02],[.018,.036],[.012,.04],[.012,.056],[.006,.058],[.006,.074],[0,.074]],0,0,14)
 const wheel=new T.LatheGeometry([[0,-.012],[.022,-.012],[.028,-.006],[.029,.004],[.024,.012],[0,.015]].map(p=>new T.Vector2(...p)),24),w=wheel.attributes.position
 for(let i=0;i<w.count;i++){const q=1+.09*Math.cos(6*Math.atan2(w.getZ(i),w.getX(i)));w.setX(i,w.getX(i)*q);w.setZ(i,w.getZ(i)*q)}
 wheel.computeVertexNormals();put(wheel,bakelite,vx,y+.083,z)
 put(new T.CylinderGeometry(.0215,.0215,.022,6),brass,vx,y-.034,z)
 rod(cast,[[vx,y-.04,z],[vx,0,z]],.0135,10)
 // Dönüş: ayar rakoru ve dirsek.
 nut(-end-.012,.022,.022);disk(brass,-end-.034,y,z,.0135,.03,0,pi/2,14)
 rod(cast,bend([[-end-.046,y,z],[rx,y,z],[rx,0,z]],.035,7),.0135,10)
 put(new T.CylinderGeometry(.02,.02,.02,6),brass,rx,.10,z)
 for(const x of [vx,rx]){turn(steel,x,0,z,[[.0136,.016],[.018,.012],[.034,.007],[.037,0]],0,0,22);k.rustRun(x,.0052,z+.02,.2,.24,true)}
 // Duvara cıvatalı iki kanca üst göbekleri alttan tutar.
 for(const s of [-1,1]){
  const x=s*step*5.5
  slab(cast,x,hi-.075,.006,.045,.09,.012,.004)
  for(const e of [.045,.105])bolt(steel,x,hi-e,.012,.006)
  rod(cast,bend([[x,hi-.08,.01],[x,hi-.08,z+.03],[x,hi-.045,z+.045]],.02,4),.0075,8)
 }
 // Göbeklerin altında ve ayaklarda pas, sırtta yıllanmış boya sarısı.
 k.stain(k.made.slice(from),(X,Y,Z)=>{
  const q=Math.sin(X*41+Z*173)*Math.sin(Z*57+Y*11)
  const low=Math.max(0,1-Y/.24)*(.55+.45*q),top=Math.max(0,1-Math.abs(Y-1)/.07)*Math.max(0,q)*.6,t=Math.min(1,low+top)
  return [1-.34*t,1-.62*t,1-.78*t]
 })
 k.rustRun(vx-.06,.10,.0032,.26,.2);k.rustRun(-.62,1.16,.0032,.22,.28)
}

// Emaye tepsi: kıvrık kenar, içi hafif çukur, lacivert ağız çizgisi.
function pan({place,fabric,rod,white,blue},x,y,z,w,d,h=.022){
 const line=[],r=Math.min(w,d)*.16
 for(const [sx,sz,q] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let j=0;j<=5;j++){
  const t=(q+j/5)*pi/2;line.push([sx*(w/2-r)+r*Math.cos(t),sz*(d/2-r)+r*Math.sin(t)])
 }
 place(x,z,0,()=>{
  fabric(white,line.length+1,7,1,h,(i,j)=>{const [a,b]=line[i%line.length],q=[.02,.45,.85,.945,.965,.985,1][j];return [a*q,y+.0035+[0,0,0,.001,.2*h,.6*h,h][j],b*q]},.002)
  rod(blue,line.map(([a,b])=>[a,y+h+.002,b]),.0032,6,{closed:true})
 })
}
function kidney({place,fabric,rod,white,blue},x,y,z,angle,s=1){
 const n=30,out=Array.from({length:n},(_,i)=>{
  const a=i/n*2*pi,u=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.86,v=Math.sin(a)
  return [.118*u*s,(.052*v+.034*u*u-.017)*s]
 })
 place(x,z,angle,()=>{
  fabric(white,n+1,6,.5,.09,(i,j)=>{const [a,b]=out[i%n],q=[.02,.5,.8,.9,.97,1][j],o=.012*s;return [a*q,y+.003+[0,0,.001,.012,.03,.04][j]*s,(b-o)*q+o]},.0018)
  rod(blue,out.map(([a,b])=>[a,y+.045*s,b]),.0026,6,{closed:true})
 })
}
// Pens ve klemp: iki kol, perçin, parmak halkaları.
function forceps({place,wire,ring,disk,chrome},x,y,z,angle,len=.15,open=.12){
 place(x,z,angle,()=>{
  for(const s of [-1,1]){
   const a=len*open*.5*s
   wire(chrome,[[-a*.35,y+.003,-len*.42],[-a*.12,y+.004+.001*s,-len*.12],[a*.55,y+.004,len*.18],[a,y+.004,len*.36]],.0021,9,6)
   ring(chrome,a*1.02+s*.009,y+.004,len*.43,.0115,.0021,pi/2,16)
  }
  disk(chrome,0,y+.005,-len*.1,.004,.006,0,0,10)
 })
}
// Sargı bezi: alnında sarım izleri, son turu biraz açık kalmış.
function gauzeRoll({place,linen,fabric,turn},x,y,z,angle,r=.032,h=.09,upright=false){
 const e=h/2,end=[[.006,e-.004],[.008,e-.001]]
 for(let i=1;i<6;i++){const q=.008+(r-.008)*i/6;end.push([q-.0012,e-.0005],[q,e-.0022],[q+.0012,e-.0005])}
 end.push([r-.0015,e],[r,e-.002])
 const side=[...end,...end.map(([a,b])=>[a,-b]).reverse()].reverse()
 place(x,z,angle,()=>{
  turn(linen,0,y+(upright?e:r),0,side,0,upright?0:pi/2,20)
  if(!upright)fabric(linen,12,3,.08,h,(i,j)=>{
   const a=i/11,t=.9-a*2.1,o=Math.max(0,a-.55)
   return [(j/2-.5)*h*(1-.02*a),Math.max(y+.0012,y+r+(r+.0012)*Math.sin(t)*(1-o*.2)),(r+.0014+o*o*.09)*Math.cos(t)+o*.02]
  },-.0012)
 })
}
// Katlanmış havlu ya da çarşaf: dönüşleri yuvarlak dört kat.
function folded({place,fabric,linen,rnd},x,y,z,w,d,h,angle=0,layers=4){
 const t=h/layers,line=[],o=rnd()*9
 for(let l=0;l<layers;l++){
  const s=l%2?-1:1
  for(let i=0;i<=8;i++)line.push([s*(-d/2+t/2+i/8*(d-t)),t*(l+.5)])
  if(l<layers-1)for(let i=1;i<4;i++){const a=i*pi/4-pi/2;line.push([s*(d/2-t/2+t*.55*Math.cos(a)),t*(l+1)+t*.5*Math.sin(a)])}
 }
 place(x,z,angle,()=>fabric(linen,9,line.length,w,d*layers,(i,j)=>{
  const u=i/8-.5,[b,c]=line[j]
  return [u*w*(1+.006*Math.sin(j*1.7+o)),y+t*.8+c*(1-.05*Math.cos(u*3))-t*.5+.0035*Math.sin(u*7+b*17+o)*c/h-.004*Math.abs(u)*c/h,b+.003*Math.sin(u*9+j)]
 },t*.62))
}
function syringe({place,turn,chrome,clear,hose,iron2,put},x,y,z,angle){
 place(x,z,angle,()=>{
  turn(clear,0,y,0,[[.0125,-.055],[.013,-.053],[.013,.055],[.006,.06],[.004,.062]],0,-pi/2,20)
  turn(chrome,0,y,0,[[.013,-.062],[.024,-.061],[.024,-.057],[.0135,-.055],[.0135,-.05]],0,-pi/2,20)
  turn(chrome,0,y,0,[[0,-.118],[.017,-.118],[.017,-.113],[.0035,-.111],[.0035,-.01],[.0115,-.009],[.0115,.018],[0,.019]],0,-pi/2,18)
  turn(chrome,0,y,0,[[.0135,.05],[.0138,.057],[.005,.062],[.004,.078],[.0008,.08],[.0006,.128],[0,.129]],0,-pi/2,14)
  // Kauçuk koruyucu kapak iğnenin üstünde.
  turn(hose,0,y,0,[[.0062,.066],[.0062,.074],[.0045,.080],[.0038,.128],[.0024,.133],[0,.134]],0,-pi/2,14)
  for(let i=-8;i<=8;i++)put(new T.CylinderGeometry(.01315,.01315,.0007,16,1,true,-.5,i%4?.55:1),iron2,i*.0055,y,0,0,0,-pi/2)
 })
}

function medicineTable(k){
 const {slab,plate,turn,disk,screw,ring,wire,frame,fabric,contact,knob,put,jar,white,chrome,steel,iron2,brass,linen,cross,clear,leather,amber,verd}=k
 contact(0,0,1.9,1.25);contact(0,0,1.35,.7,.005)
 for(const s of [-1,1])for(const v of [-1,1]){
  turn(white,s*.615,0,v*.3,[[0,.004],[.016,.004],[.0175,.012],[.0175,.05],[.0205,.056],[.0205,.066],[.0155,.075],[.0215,.52],[.0215,.60],[0,.60]],0,0,16)
  disk(k.rubber,s*.615,.006,v*.3,.021,.012)
 }
 // Gövde ve gerçek boşluklu çekmeceler. Sağdaki aralık kalmış.
 slab(white,0,.675,-.318,1.27,.19,.014,.004)
 for(const s of [-1,1])slab(white,s*.63,.675,0,.014,.19,.64,.004)
 slab(white,0,.588,0,1.262,.014,.64,.003);slab(white,0,.676,.306,.016,.176,.02,.003);slab(white,0,.76,.306,1.262,.018,.02,.003)
 for(const s of [-1,1]){
  const o=s>0?.034:0,x=s*.3165
  slab(white,x,.673,.314+o,.606,.148,.018,.006);slab(white,x,.673,.323+o,.55,.098,.006,.004)
  if(o)slab(white,x,.612,.305,.57,.006,.09,.002)
  slab(iron2,x,.673,.303,.6,.16,.004,.001)
  frame(brass,x,.7,.325+o,.062,.022,[[0,0],[0,.003],[.005,.004],[.005,0]])
  put(new T.PlaneGeometry(.062,.022),k.paper2,x,.7,.3265+o)
  wire(chrome,[[x-.045,.652,.325+o],[x-.038,.648,.344+o],[x+.038,.648,.344+o],[x+.045,.652,.325+o]],.0042,14,8)
  for(const e of [-1,1])screw(steel,x+e*.045,.653,.326+o,.007)
 }
 slab(white,0,.786,0,1.39,.028,.765,.012,0,0,0,2)
 plate(white,0,.262,0,1.232,.012,.612)
 for(const s of [-1,1]){slab(white,0,.277,s*.306,1.232,.04,.008,.003);slab(white,s*.616,.277,0,.008,.04,.612,.003)}
 const y=.8005,b=.27,on=y+.0012
 for(const [x,z,s,m] of [[-.55,-.235,.86,amber],[-.415,-.205,1.13,verd],[-.255,-.245,1.36,amber],[-.1,-.2,.8,verd]]){jar(x,y,z,s,m);contact(x,z,.17*s,.17*s,on)}
 // Pamuk dolu cam kavanoz.
 contact(.47,-.2,.19,.19,on)
 turn(clear,.47,y,-.2,[[0,.004],[.052,.004],[.056,.012],[.056,.12],[.05,.132],[.05,.142]],0,0,26)
 for(let i=0;i<9;i++){const a=i*2.4,r=.032*Math.sqrt(i/9);knob(linen,.47+r*Math.cos(a),y+.03+.013*(i%4),-.2+r*Math.sin(a),.021)}
 turn(chrome,.47,y+.142,-.2,[[.053,0],[.055,.004],[.05,.012],[.02,.019],[.006,.022],[.01,.034],[0,.038]],0,0,24)
 // Buhar delikli sterilizasyon tamburu.
 contact(.245,-.2,.26,.26,on)
 turn(chrome,.245,y,-.2,[[0,.002],[.076,.002],[.078,.006],[.078,.098],[.081,.1],[.081,.128],[.074,.133],[0,.135]],0,0,34)
 ring(steel,.245,y+.05,-.2,.0785,.0045,pi/2,34);ring(steel,.245,y+.082,-.2,.0785,.002,pi/2,34)
 for(let i=0;i<20;i++)k.place(.245,-.2,i*pi/10,()=>disk(iron2,0,y+.066,.078,.0036,.0014,pi/2,0,7))
 wire(chrome,[[.205,y+.134,-.2],[.21,y+.165,-.2],[.28,y+.165,-.2],[.285,y+.134,-.2]],.0035,14)
 // Tepside gazlı bezin üstünde cam şırınga.
 contact(.02,.075,.56,.33,on)
 pan(k,.02,y,.075,.46,.25)
 fabric(linen,22,14,.34,.19,(i,j)=>{const u=i/21-.5,v=j/13-.5;return [.02+u*.35+v*.03,y+.0095+.0022*Math.sin(u*31+v*9)+.0025*Math.sin(v*37-u*7)+.036*Math.max(0,Math.abs(u)-.42),.075+v*.18+u*.012]},.0015)
 syringe(k,.03,y+.0295,.09,.2)
 forceps(k,-.12,y+.0135,.09,.5,.14,.16)
 kidney(k,.5,y,.12,-.35);contact(.5,.12,.31,.2,on)
 gauzeRoll(k,-.45,y,.1,.3);gauzeRoll(k,-.36,y,.2,-.5,.026,.08);gauzeRoll(k,-.52,y,-.03,0,.03,.07,true)
 contact(-.43,.12,.34,.36,on)
 // Alt raf: madeni ilk yardım çantası ve katlı çarşaflar.
 contact(.31,0,.52,.42,b+.001);contact(-.28,0,.72,.52,b+.001)
 slab(white,.31,b+.088,0,.38,.17,.27,.018,0,0,0,2);slab(steel,.31,b+.118,0,.384,.004,.274,.001)
 for(const s of [-1,1]){
  slab(chrome,.31+s*.12,b+.112,.138,.026,.042,.008,.002)
  slab(cross,.31,b+.066,.1355+.0002*s,s>0?.066:.021,s>0?.021:.066,.0014,.0004)
 }
 wire(leather,[[.24,b+.172,0],[.25,b+.196,0],[.37,b+.196,0],[.38,b+.172,0]],.007,14,8)
 for(let i=0;i<4;i++)folded(k,-.28+.008*Math.sin(i*3),b+.002+i*.05,.01*Math.cos(i*2),.5-.01*i,.34,.047,.03*Math.sin(i*5))
}

// Boru çerçeveli iki katlı pansuman arabası. fill() üst ve alt tepsiyi doldurur.
function trolley(k,w,d,fill){
 const {rod,bend,slab,plate,turn,contact,white,chrome,steel}=k,a=w/2-.02,b=d/2-.02
 contact(0,0,w*1.5,d*1.65);contact(0,0,w*1.05,d*1.05,.005)
 for(const s of [-1,1]){
  // Bir uçta tutamak, öbür uçta alçak korkuluk; ikisi de ayağın devamı.
  const top=s>0?1:.895,out=s>0?.075:0
  const legs=out?[[s*a,.09,-b],[s*a,top-.05,-b],[s*(a+out),top,-b],[s*(a+out),top,b],[s*a,top-.05,b],[s*a,.09,b]]:[[s*a,.09,-b],[s*a,top,-b],[s*a,top,b],[s*a,.09,b]]
  rod(chrome,bend(legs,.045,6),.0112,10,{cap:false})
  for(const v of [-1,1]){
   caster(k,s*a,v*b,s*1.1+v*.7,.034,s<0&&v>0,.03)
   for(const y of [.235,.815])turn(steel,s*a,y,v*b,[[.0114,-.018],[.0165,-.016],[.0165,.016],[.0114,.018]],0,0,12)
  }
 }
 for(const y of [.235,.815]){
  plate(white,0,y,0,w-.03,.012,d-.03)
  for(const s of [-1,1]){
   const u=w/2-.012,v=d/2-.012
   slab(white,0,y+.012,s*v,w-.03,.036,.007,.003);slab(white,s*u,y+.012,0,.007,.036,d-.03,.003)
   rod(white,[[-u,y+.031,s*v],[u,y+.031,s*v]],.0045,7);rod(white,[[s*u,y+.031,-v],[s*u,y+.031,v]],.0045,7)
  }
 }
 fill(k,.8215,.2415)
}
function towels(k,y,b){
 const {jar,contact,amber,verd}=k,on=y+.0012
 for(const [x,z,s,m] of [[-.4,-.12,1.12,amber],[-.245,-.1,1.3,verd],[-.06,-.13,1.2,amber]]){jar(x,y,z,s,m);contact(x,z,.17*s,.17*s,on)}
 pan(k,.25,y,-.02,.34,.24);contact(.25,-.02,.42,.31,on)
 gauzeRoll(k,.16,y+.007,-.03,1.3,.029,.09);gauzeRoll(k,.23,y+.007,-.03,1.5,.031,.09);gauzeRoll(k,.32,y+.007,0,.2,.03,.08,true)
 folded(k,-.24,y+.001,.13,.27,.17,.04,.06,3)
 contact(-.17,0,.62,.5,b+.001);contact(.3,0,.42,.5,b+.001)
 for(let i=0;i<5;i++)folded(k,-.17+.012*Math.sin(i*4),b+.001+i*.054,.01*Math.sin(i*2.3),.47-.008*i,.36,.051,.035*Math.sin(i*3.1))
 for(let i=0;i<2;i++)folded(k,.29,b+.001+i*.062,.012*i,.29,.33,.058,.05-.11*i,3)
}

// Tek kapaklı saç dolap. Aşı kartı arka panoda asılı, önü boş kalmalı.
function locker(k){
 const {slab,rod,smooth,turn,wire,disk,jar,fabric,contact,place,sheetMetal:m,steel,chrome,iron2,amber,verd,leather,darkwood}=k
 slab(m,0,1.1,.024,.985,2.04,.04,.004)
 for(const s of [-1,1]){
  slab(m,s*.486,1.1,.6,.024,2.05,1.17,.004)
  // Kapağın oturduğu bükme saç dikme.
  slab(m,s*.468,1.1,1.166,.056,2.05,.024,.005);slab(m,s*.443,1.1,1.15,.006,2.02,.05,.002)
 }
 // Menteşe yanındaki aralıktan arkası görünmesin.
 slab(m,.4985,1.09,1.19,.006,2.0,.034,.002)
 slab(m,0,2.128,.605,1.03,.03,1.225,.01,0,0,0,2);slab(m,0,2.092,1.166,.94,.045,.024,.005)
 slab(m,0,.09,.6,.962,.02,1.15,.003);slab(m,0,.058,1.166,.99,.1,.024,.005);slab(iron2,0,.045,.6,.94,.07,1.1,.004)
 for(const s of [-1,1])for(const z of [.05,1.15])disk(iron2,s*.455,.006,z,.025,.012)
 // Rafın önü bükülmüş, iki köşebende oturur.
 slab(m,0,1.83,.6,.955,.008,1.1,.002);slab(m,0,1.818,1.14,.955,.03,.006,.002)
 for(const s of [-1,1])slab(steel,s*.468,1.815,.6,.012,.024,1.05,.002)
 for(const [x,z,s,q] of [[-.33,.95,.9,amber],[-.18,.92,1.05,verd],[-.03,.97,.84,amber],[.12,.9,1.1,amber]]){jar(x,1.8345,z,s,q);contact(x,z,.16*s,.16*s,1.8356)}
 folded(k,.32,1.836,.86,.22,.3,.05,.05,3);folded(k,.32,1.888,.86,.21,.29,.05,-.06,3)
 // Askı borusu, boş tahta askı ve yan kancalar.
 rod(chrome,[[-.472,1.7,.52],[.472,1.7,.52]],.011,12)
 for(const s of [-1,1])turn(steel,s*.474,1.7,.52,[[0,0],[.024,0],[.024,.005],[.012,.008],[.0115,.018]],0,s*pi/2,16)
 place(.26,.52,.5,()=>{
  const y=1.7
  wire(steel,[[0,y-.075,0],[0,y-.035,0],[0,y-.012,.012],[0,y+.0135,.004],[0,y+.006,-.011],[0,y-.006,-.013]],.0022,16)
  rod(darkwood,smooth([[-.2,y-.142,.01],[-.11,y-.098,.004],[0,y-.076,0],[.11,y-.098,.004],[.2,y-.142,.01]],20),t=>.008+.004*Math.sin(t*pi),8,{flat:.7})
  rod(darkwood,[[-.185,y-.142,.008],[.185,y-.142,.008]],.005,7)
 })
 for(const z of [.35,.85])wire(steel,[[-.472,1.55,z],[-.44,1.545,z],[-.425,1.565,z],[-.43,1.585,z]],.0035,10)
 // Alt gözde yan yana bırakılmış hastane terlikleri.
 contact(.1,.8,.3,.34,.1015)
 for(const s of [-1,1])place(.1+s*.062,.78+.02*s,.05*s+.06,()=>{
  const wide=u=>(.028+.014*Math.sin(u*pi)+.01*Math.max(0,u-.5))*Math.min(1,Math.sqrt(Math.min(u,1-u)*9+.004))
  fabric(leather,5,14,.08,.25,(i,j)=>{const u=j/13;return [(i/4-.5)*2*wide(u),.109+.002*Math.sin(u*5),(u-.5)*.25]},.008)
  fabric(leather,9,9,.12,.12,(i,j)=>{const u=.52+j/8*.46,a=i/8*pi,r=wide(u);return [-r*Math.cos(a),.108+Math.sin(a)*(.048-.0028*j),(u-.5)*.25]},.003)
 })
}

// Yerel x=0 menteşe, kapak -x yönüne uzanır, dış yüzü +z.
function lockerDoor(k){
 const {slab,rod,bend,turn,disk,ring,screw,frame,sign,sheetMetal:m,steel,chrome,iron2,cross,white,blue,brass,rubber}=k,x=-.5,y=1.072
 slab(m,x,y,0,.985,2,.022,.006,0,0,0,2)
 // Kenarı içe kıvrılmış saç ve preslenmiş göbek.
 frame(m,x,y,0,.92,1.935,[[0,.004],[.004,.013],[.028,.013],[.0325,.009],[.0325,-.012]])
 frame(m,x,y,.011,.7,1.7,[[-.02,-.001],[-.011,.007],[0,.007],[.01,-.001]])
 for(const s of [-1,1])for(let j=0;j<6;j++){
  // Hava yarığı: karanlık ağız, üzerine bükülmüş dil.
  const v=y+s*.665+(j-2.5)*.042
  slab(iron2,x,v-.006,.0112,.46,.012,.003,.001);slab(m,x,v+.003,.017,.47,.02,.0035,.0015,.62)
  for(const e of [-1,1])slab(m,x+e*.234,v,.015,.005,.018,.012,.002)
 }
 sign('REVİR',x,1.445,.0165,.26,.07)
 frame(brass,x,1.445,.0105,.26,.07,[[-.003,0],[-.003,.008],[.004,.008],[.006,0]])
 for(const s of [-1,1])screw(brass,x+s*.141,1.445,.0115,.005)
 // Emaye ilk yardım levhası.
 disk(white,x,1.235,.0145,.108,.007,pi/2,0,44);ring(blue,x,1.235,.018,.1075,.0022,0,44)
 for(const s of [-1,1]){
  slab(cross,x,1.235,.0186+.0002*s,s>0?.132:.042,s>0?.042:.132,.0016,.0005)
  screw(steel,x+s*.09,1.235,.018,.0045)
 }
 // Kol, kilit aynası ve anahtar deliği.
 slab(chrome,-.905,1.06,.0135,.044,.27,.005,.002)
 rod(chrome,bend([[-.905,.965,.013],[-.905,.965,.062],[-.905,1.155,.062],[-.905,1.155,.013]],.026,6),.0085,10)
 for(const v of [.965,1.155]){turn(chrome,-.905,v,.015,[[.016,0],[.014,.008],[.0085,.012]],pi/2,0,18);screw(steel,-.905,v+(v>1?.025:-.025),.016,.004)}
 disk(brass,-.905,1.06,.0165,.011,.004,pi/2,0,18);slab(iron2,-.905,1.056,.0187,.003,.011,.001,.0004)
 // Üç boğumlu menteşe, kapağa perçinli.
 for(const v of [.26,1.07,1.88]){
  for(const e of [-1,0,1])disk(steel,-.004,v+e*.031,.018,.0085,.029,0,0,14)
  slab(steel,-.03,v,.0135,.044,.088,.004,.0015)
  for(const e of [-1,1])screw(steel,-.036,v+e*.028,.0155,.0045)
 }
 // İç yüz: bükme takviyeler, havlu askısı ve kilidin dili.
 for(const u of [-.87,-.13])slab(m,u,y,-.020,.052,1.86,.020,.006)
 for(const v of [.22,.86,1.5,1.92])slab(m,x,v,-.018,.69,.046,.016,.005)
 rod(chrome,bend([[-.72,1.5,-.024],[-.72,1.5,-.052],[-.28,1.5,-.052],[-.28,1.5,-.024]],.016,5),.0055,8)
 slab(steel,-.925,1.06,-.026,.09,.12,.03,.004);slab(brass,-.975,1.06,-.026,.02,.03,.012,.002)
 for(const [a,b] of [[-.96,1.5],[-.955,.42]])disk(rubber,a,b,-.014,.008,.008,pi/2,0,10)
}
