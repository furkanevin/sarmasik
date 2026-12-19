import * as T from 'three'
import {stereo,rotaryPhone,television,workstation} from './period-devices.js'

const pi=Math.PI

// İki ikiz salonun yerleşimi ve küçük dekoru ortak yerel koordinatlarda kurulur.
export function furnish(k,images){
 const {box,add,round,tube,torus,ball,block,place,contact,lathe,art,frame,mat,lit,vine,
        steel,dark,wood,trim,paint,brass,ivory,accent,fabric,rug,vintage,nineties}=k
 const modern=!vintage&&!nineties
 const pillow=k.cloth(vintage?k.flowerMap:k.velvet.map,vintage?0xa98961:0x9d6f58)
 const fabricEdge=vintage?trim:nineties?accent:dark
 const shade=lit(1.04,.542,.197)
 const green=mat(0x455225,.72,{map:k.plaster.map,side:T.DoubleSide})

 function foot(x,z,h,r=.034){
  lathe(wood,x,0,z,[[r*.65,0],[r*.77,.019],[r*.72,.04],[r,h-.02],[r*1.1,h]],0,12)
  torus(brass,x,.021,z,r*.74,.003)
 }
 function plant(x,z,h){
  block(x,z,.4,.4);contact(x,z,.87,.86)
  lathe(accent,x,0,z,[[.11,0],[.122,.02],[.182,.298],[.195,.3],[.196,.337],[.17,.337],[.168,.31],[0,.3]])
  for(const y of [.047,.265,.322])torus(brass,x,y,z,y<.1?.129:y<.3?.177:.195,.004)
  add(new T.CircleGeometry(.169,24),trim,x,.312,z,-pi/2)
  for(let i=0;i<22;i++){
   const a=i*2.4,b=.16+.25*i/22,len=h*(1-.59*i/22),g=new T.PlaneGeometry(1,1,4,15),p=g.attributes.position
   const get=(t,u)=>[x+Math.cos(a)*b*t*t+Math.sin(a)*u,.309+len*(t-.47*t*t*t)-Math.abs(u)*.48,z+Math.sin(a)*b*t*t-Math.cos(a)*u]
   for(let j=0;j<p.count;j++){
    const t=.5+p.getY(j),u=p.getX(j)*.135*Math.pow(Math.max(0,Math.sin(pi*t)),.74)
    p.setXYZ(j,...get(t,u))
   }
   g.computeVertexNormals();add(g,green)
   tube(green,[get(0,0),get(.45,0),get(.85,0)],.0027,8)
  }
 }
 function seat(w){
  block(0,0,w,.889);contact(0,0,w*1.32,1.6)
  if(modern){
   // Çökmüş minder ve yan fitiller. Şal, kolçağın üzerinden aşağı sarkar.
   const hide=fabric.clone(),welt=k.enamel(0x573c2c,0,.82)
   hide.color.setHex(0xc18d68)
   for(const x of [-.79,.79])for(const z of [-.32,.32])foot(x,z,.19)
   round(hide,0,.229,0,w-.032,.223,.873,.063)
   round(hide,0,.647,-.352,w-.024,.89,.231,.088,-.119)
   for(const s of [-1,1]){
    const x=.368*s
    round(hide,s*.856,.485,0,.251,.532,.925,.112)
    round(hide,x,.418,.061,.727,.197,.754,.091)
    round(hide,x,.768,-.18,.733,.601,.282,.114,-.222)
    for(const y of [.399,.446])tube(welt,[[x-.35,y,.33],[x-.321,y,.414],[x-.219,y,.437],[x+.208,y,.437],[x+.319,y,.412],[x+.351,y,.33]],.0029,30)
    for(let j=-2;j<=2;j++){
     const u=x+.123*j
     for(const y of [.699,.854]){
      const z=-.033-(y-.767)*.218
      ball(welt,u,y,z,.012,.012,.007)
      for(const a of [-1,1])tube(welt,[[u,y,z],[u+.018*a,y+.019,z-.009],[u+.054*a,y+.047,z-.018]],.0017,6)
     }
    }
    for(const a of [-1,1])tube(welt,[[x+a*.329,.56,-.036],[x+a*.334,.76,-.072],[x+a*.333,.972,-.116],[x+a*.278,1.04,-.151],[x,1.058,-.145]],.0032,32)
   }
   round(pillow,-.473,.713,.09,.477,.464,.214,.105,-.24,.31,-.29)
   const shawl=new T.PlaneGeometry(1,1,46,60),p=shawl.attributes.position
   const curve=new T.CatmullRomCurve3([[.32,.525],[.576,.541],[.698,.626],[.779,.742],[.91,.754],[.994,.66],[1.009,.221]].map(([x,y])=>new T.Vector3(x,y,0)))
   for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i)+.5,q=curve.getPoint(v),n=curve.getTangent(v)
    const f=.012*Math.sin(43*u+v*3)+.009*Math.cos(19*u-4*v)+.012
    p.setXYZ(i,q.x-f*n.y,q.y+f*n.x,u*.506+.087+v*.094)
   }
   shawl.computeVertexNormals()
   add(shawl,mat(0xb68a67,.96,{map:k.velvet.map,side:T.DoubleSide}))
   return
  }
  const x=w/2-.129
  for(const a of [-x,x])for(const z of [-.336,.336])foot(a,z,.213)
  round(fabricEdge,0,.226,0,w-.066,.163,.854,.04)
  round(fabric,0,.291,0,w,.15,.899,.047)
  round(fabric,0,.635,-.37,w-.042,.724,.213,.079,-.096)
  const n=w>2?3:2,d=(w-.398)/n
  for(let i=0;i<n;i++){
   const a=d*(i-(n-1)/2)
   round(fabric,a,.419,.071,d-.016,.179,.735,.066)
   round(fabric,a,.739,-.25,d-.006,.623,.262,.1,-.185)
   for(let j=-1;j<=1;j++){
    const s=a+j*d*.272
    for(const y of [.653,.814])ball(fabricEdge,s,y,-.122-(y-.74)*.186,.013,.013,.01)
    if(vintage)tube(fabricEdge,[[s,.52,-.095],[s,.739,-.114],[s,.96,-.161]],.003,6)
   }
   tube(fabricEdge,[[a-d*.476,.421,.386],[a-d*.376,.421,.438],[a,.421,.442],[a+d*.376,.421,.438],[a+d*.476,.421,.386]],.003)
  }
  for(const s of [-1,1]){
   round(fabric,x*s,.492,0,.246,.437,.886,.1)
   if(vintage){
    round(wood,x*s,.703,0,.193,.056,.868,.022)
    for(const z of [-.315,.316])box(wood,x*s,.453,z,.255,.45,.07)
   }
   round(pillow,(x-.276)*s,.691,.044,.421,.421,.168,.074,-.31,.18*s,-.217*s)
  }
 }
 function standingLamp(x,z){
  block(x,z,.432,.432);contact(x,z,.82,.79)
  lathe(trim,x,0,z,[[0,0],[.22,.015],[.21,.043],[.15,.064],[.049,.082],[.038,.138],[.018,.216],[.016,1.38]])
  for(const h of [.15,1.083,1.21])ball(brass,x,h,z,.046,.067,.046)
  if(vintage){
   ball(shade,x,1.457,z,.177,.177,.177)
   lathe(accent,x,1.49,z,[[.23,-.015],[.227,.023],[.216,.083],[.173,.145],[.113,.183],[.05,.208],[0,.21]])
   torus(brass,x,1.475,z,.228,.006)
  }else{
   const r=modern?.23:.294
   const g=new T.CylinderGeometry(.162,r,.395,144,1,true),p=g.attributes.position
   for(let i=0;i<p.count;i++){
    const m=1+.021*Math.cos(36*Math.atan2(p.getX(i),p.getZ(i)))
    p.setXYZ(i,p.getX(i)*m,p.getY(i),p.getZ(i)*m)
   }
   g.computeVertexNormals()
   const silk=mat(0xa0734d,.91,{map:k.plaster.map,side:T.DoubleSide,emissive:0xffab54,emissiveMap:k.plaster.map,emissiveIntensity:1.32})
   add(g,silk,x,1.457,z)
   for(const s of [-1,1])torus(brass,x,1.457+s*.197,z,s<0?r:.162,.006)
   tube(brass,[[x+.08,1.39,z],[x+.08,1.147,z]],.002)
   ball(brass,x+.08,1.132,z,.009,.018,.009)
  }
  tube(dark,[[x,.006,z],[x+.31,.007,z+.04],[x+.21,.007,z-.28],[x-.37,.008,z-.34]],.006)
 }
 function table(w,d,h){
  block(0,0,w,d);contact(0,0,w*1.4,d*1.63,.024)
  for(const x of [-1,1])for(const z of [-1,1])foot(x*(w/2-.09),z*(d/2-.09),h)
  round(wood,0,h-.045,0,w,.075,d,.021)
  round(trim,0,h-.009,0,w+.023,.022,d+.023,.008)
  box(brass,0,h-.03,d*.5,w,.004,.006)
 }
 function lace(x,z,size,y){
  add(new T.PlaneGeometry(size,size),mat(0xc8bba3,.95,{map:k.laceMap,alphaTest:.35}),x,y,z,-pi/2)
 }
 function mediaStand(w,h){
  block(0,0,w,.53);contact(0,0,w*1.31,1.06)
  for(const s of [-1,1]){
   for(const z of [-.211,.211])foot(s*(w/2-.121),z,.162)
   box(wood,s*(w/2-.031),h/2+.06,0,.06,h-.15,.51)
  }
  box(trim,0,h/2+.06,-.219,w-.08,h-.16,.052)
  for(const y of [.149,h-.032])round(wood,0,y,0,w,.063,.536,.015)
  for(const s of [-1,1]){
   const x=s*(w/4+.18),b=w/2-.422
   box(wood,s*.356,h/2+.053,0,.037,h-.17,.5)
   box(wood,x,h/2+.059,.219,b,h-.26,.057)
   if(vintage)for(let i=-6;i<=6;i++)box(trim,x+b*i/14,h/2+.059,.251,.009,h-.291,.011)
   ball(brass,x,h/2+.061,.267,.025,.018,.019)
  }
  box(brass,0,h-.016,.27,w-.03,.005,.005)
 }

 if(vintage){
  place(-2.863,0,pi/2,()=>seat(2.373))
  standingLamp(-2.938,1.741)
  place(3.166,0,-pi/2,()=>{
   mediaStand(2.32,.756)
   stereo(k,images)
  })
  // Sık kullanılan plaklar, pikabın önündeki eğimli kutuda.
  place(1.108,-.95,.29,()=>{
   block(0,0,.552,.54);contact(0,0,.875,.85)
   for(const a of [-1,1]){
    box(wood,a*.216,.206,0,.022,.362,.467)
    for(let i=0;i<3;i++)box(trim,0,.077+i*.098,a*.227,.421,.083,.019)
    for(const s of [-1,1])foot(s*.18,a*.186,.052)
   }
   box(wood,0,.06,0,.45,.045,.454)
   for(let i=0;i<14;i++)place(.026*Math.cos(i),-.174+i*.025,.058*Math.sin(i),()=>{
    const angle=-.238+.028*i,h=.452+.031*Math.cos(i)
    box([ivory,accent,wood,trim][i%4],0,h/2+.07,0,.369,h,.014,0,0,angle)
    if(i===13)add(new T.PlaneGeometry(.36,.37),art(images.album),0,h/2+.105,.017,angle)
   })
  })
  place(-1.295,.09,0,()=>{
   block(0,0,.824,.824);contact(0,0,1.29,1.29)
   lathe(wood,0,0,0,[[0,0],[.301,.01],[.293,.037],[.19,.054],[.075,.109],[.061,.319],[.164,.4],[.425,.417],[.429,.461],[0,.463]],0,64)
   torus(brass,0,.444,0,.428,.004)
   rotaryPhone(k)
  })
  place(0,3.6,pi,()=>frame(-2.207,1.63,1.44,.876,art(images.ferry),wood))
  place(0,3.6,pi,()=>frame(2.09,1.617,.803,.804,art(images.back),trim))
  plant(2.91,2.825,2.02)
  plant(-3.04,-1.42,1.61)
  place(-1.8,-1.8,0,()=>vine(-.254,2.54,.373,.16,-1.32,.026,.018))
  for(const s of [-1,1]){
   place(s*3.596,0,-s*pi/2,()=>{
    box(brass,0,2.48,.143,7.17,.02,.021)
    for(let j=-3;j<=3;j++){
     vine(1.08*j,2.62,.145,.2,.43*Math.sin(j)-.73,.03,.011)
    }
    // Dar, yanlara toplanmış tül panolar seraya görüşü kesmez.
    const sheer=mat(0xb2a079,.8,{map:k.plaster.map,transparent:true,opacity:.62,side:T.DoubleSide,depthWrite:false})
    for(const u of [-2.92,2.92]){
     const g=new T.PlaneGeometry(1,1,60,22),a=g.attributes.position
     for(let i=0;i<a.count;i++){
      const t=a.getX(i),v=a.getY(i),f=Math.sin(t*51+v*1.5)
      a.setXYZ(i,u+t*(1.12-.4*Math.cos(v*6)),1.33+2.29*v+.011*f,.209+.053*f)
     }
     g.computeVertexNormals();add(g,sheer)
     box(brass,u,1.2,.272,.764,.052,.022)
    }
   })
  }
 }else if(nineties){
  add(new T.PlaneGeometry(2.78,4.096),rug,.01,.014,0,-pi/2,-.02)
  for(let i=0;i<128;i++)for(const s of [-1,1])box(ivory,-1.34+i*.021-s*.04,.01,s*2.072+.02*(-1.34+i*.021),.012,.004,.068+.021*k.rnd())
  place(-3.161,.24,pi/2,()=>{
   mediaStand(2.224,.636);lace(0,0,.522,.639)
   television(k)
  })
  place(.02,2.897,pi,()=>seat(2.37))
  standingLamp(1.973,2.86)
  place(0,3.6,pi,()=>frame(0,1.818,1.646,1.021,art(images.snow,.2),brass))
  place(.03,1.44,-.076,()=>{
   table(1.481,.708,.44);lace(-.14,0,.54,.446)
   // Anı defteri, televizyon kumandası ve ince belli çay bardağı.
   box(trim,.444,.465,0,.367,.037,.263,0,-.2)
   place(.444,0,-.2,()=>{
    box(ivory,0,.486,0,.355,.006,.245)
    add(new T.PlaneGeometry(.206,.157),art(k.city),.047,.490,0,-pi/2)
    for(const side of [-1,1])for(const edge of [-1,1])
     box(trim,.047+side*.104,.491,edge*.078,.022,.003,.017,.49*side*edge)
   })
   place(-.462,.102,.463,()=>{
    round(dark,0,.462,0,.061,.032,.211,.011)
    for(let x=-1;x<=1;x++)for(let j=0;j<9;j++){
     if(!x&&j===4)continue
     const ink=j===0&&x<0?accent:j===8?brass:j<4?steel:trim
     ball(ink,x*.016,.48,-.08+j*.019,.0058,.0036,.005)
    }
    torus(steel,0,.479,-.004,.011,.0016)
    ball(accent,0,.481,-.004,.006,.002,.006)
    box(trim,0,.47,-.106,.037,.009,.003)
   })
   // Lale biçimli camın duvarı, içindeki çay ve menisküs ayrı yüzeyler.
   place(-.116,0,-.4,()=>{
    const glaze=k.enamel(0xecd9aa,.04,.21),red=k.enamel(0x872922,.04,.22)
    const glass=new T.ShaderMaterial({
     transparent:true,depthWrite:false,side:T.DoubleSide,
     vertexShader:`varying vec3 N,V;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);N=normalMatrix*normal;
       V=-p.xyz;gl_Position=projectionMatrix*p;}`,
     fragmentShader:`varying vec3 N,V;
      void main(){vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);
       float edge=pow(1.-abs(dot(n,v)),3.);
       float hl=pow(max(dot(r,normalize(vec3(-.5,.83,.22))),0.),60.);
       gl_FragColor=vec4(vec3(.91,.81,.63),.012+.37*edge+.7*hl);}`
    })
    const tea=new T.MeshBasicMaterial({map:k.texture(16,128,c=>{
     const grad=c.createLinearGradient(0,0,0,128)
     for(const [p,color] of [[0,'#a73d0a'],[.16,'#621502'],[.4,'#441002'],[.7,'#5d1200'],[.87,'#992502'],[1,'#461000']])grad.addColorStop(p,color)
     c.fillStyle=grad;c.fillRect(0,0,16,128)
    })})
    const surface=mat(0x370901,.17,{emissive:0x190200})
    const edge=k.enamel(0xc7c5b6,.42,.18)
    contact(0,0,.207,.207,.447)
    lathe(glaze,0,.451,0,[[0,0],[.04,0],[.07,.014],[.071,.018],[.068,.019],[.043,.009],[0,.008]],0,56)
    for(const r of [.043,.065,.069])torus(r===.069?brass:red,0,.46+(r-.043)*.41,0,r,.0011)
    for(let n=0;n<12;n++)place(0,0,n*pi/6,()=>{
     for(let i=-1;i<=1;i++)ball(i?red:brass,i*.0045,.465,.053,.002,.0016,.005)
    })
    lathe(glass,0,.459,0,[[0,0],[.031,0],[.033,.005],[.033,.012],[.038,.025],[.037,.036],[.03,.049],[.025,.062],[.025,.074],[.028,.088],[.036,.111],[.034,.111],[.026,.088],[.023,.073],[.023,.063],[.036,.026],[.03,.013],[0,.011]],0,52)
    lathe(tea,0,.459,0,[[.028,.011],[.031,.017],[.035,.025],[.034,.035],[.027,.048],[.022,.062],[.022,.074],[.0237,.083],[.027,.093]],0,52)
    lathe(surface,0,.552,0,[[.027,0],[.025,-.0015],[0,-.0015]],0,48)
    torus(edge,0,.57,0,.035,.0009)
    torus(brass,0,.564,0,.033,.0006)
    torus(edge,0,.466,0,.032,.0012)
    for(const side of [-1,1])tube(edge,[[.03*side,.482,.022],[.028*side,.494,.024],[.024*side,.505,.019]],.00068)
    tube(steel,[[-.011,.483,0],[.015,.547,0],[.034,.581,0],[.05,.611,0]],.0019)
    ball(steel,.05,.611,0,.004,.006,.002)
   })
  })
  place(-3.6,0,pi/2,()=>{
   frame(-.244,1.92,1.07,.571,art(k.city),wood)
   vine(2.39,2.554,.124,-1.542,-.461,.034,.018)
   vine(2.226,2.53,.14,-.291,-1.362,.037,.021)
  })
  plant(-2.992,2.278,2.05)
  place(3.132,1.934,-pi/2,()=>{
   mediaStand(1.804,1.026)
   k.books(-.299,.181,.137,.474)
   k.books(-.75,1.027,.081,.53)
   place(.386,0,0,()=>k.accessories.vase(0,0),1.026-.952*.71,.71)
   box(wood,0,.594,0,.646,.04,.472)
   k.books(-.266,.616,.162,.499)
  })
 }else{
  place(3.102,-1.933,-pi/2,()=>workstation(k,images))
  place(2.91,1.992,-pi/2,()=>seat(1.965))
  place(3.6,0,-pi/2,()=>frame(1.992,1.74,1.364,.73,art(k.night,.21),steel))
  place(-2.932,1.81,0,()=>standingLamp(0,0))
  plant(-2.942,2.893,1.753)
  place(-3.6,0,pi/2,()=>{
   frame(-1.99,1.617,1.252,.889,art(images.archive),dark)
   const archiveLabels=art(k.texture(256,640,c=>{
    c.fillStyle='#d9c196';c.fillRect(0,0,256,640)
    c.textAlign='center';c.font='bold 32px monospace'
    ;['GİDERLER','ONARIM','KROKİLER','EVRAK','FATURALAR','BASKILAR','FİLMLER','NEGATİF','KAYITLAR','SERA'].forEach((name,i)=>{
     c.fillStyle=i===9?'#873725':'#322b24'
     c.fillText(name,128,64*i+44)
    })
   }),.07)
   for(let n=0;n<2;n++){
    const u=1.186+n*.657
    block(u,.374,.625,.579);contact(u,.4,.914,1.25)
    round(paint,u,.791,.382,.631,1.573,.574,.023)
    for(let j=0;j<5;j++){
     const y=.197+j*.303
     box(dark,u,y,.671,.601,.292,.022)
     box(steel,u,y,.695,.586,.275,.036)
     box(dark,u,y+.052,.721,.157,.052,.021)
     box(ivory,u,y+.052,.735,.136,.036,.008)
     const paper=new T.PlaneGeometry(.134,.034),uv=paper.attributes.uv
     for(let i=0;i<4;i++)uv.setY(i,(9-j-n*5+uv.getY(i))/10)
     add(paper,archiveLabels,u,y+.052,.740,0,0,.023*Math.cos(j+n))
     tube(steel,[[u-.084,y-.024,.71],[u-.084,y-.018,.753],[u-.062,y-.014,.765],[u+.062,y-.014,.765],[u+.084,y-.018,.753],[u+.084,y-.024,.71]],.008,24)
     for(const s of [-1,1])round(dark,u+s*.084,y-.024,.715,.034,.041,.009,.004)
     torus(brass,u+.219,y+.099,.717,.014,.002,0)
     ball(dark,u+.219,y+.099,.717,.011,.011,.005)
     box(steel,u+.219,y+.099,.722,.002,.013,.002)
    }
    k.books(u-.285,1.581,.568,.482)
   }
   vine(2.49,2.526,.198,-.875,-1.14,.67,.028)
  })
  // Sızan su ve halıya saçılmış arşiv baskıları.
  const puddle=mat(0x1d241e,.22,{transparent:true,opacity:.71,envMap:k.patina.envMap,envMapIntensity:.77,depthWrite:false})
  for(const [x,z,r] of [[-.67,-1.498,.466],[-.882,-.927,.253],[-.395,-1.941,.241]]){
   const g=new T.CircleGeometry(r,80),p=g.attributes.position
   for(let i=1;i<p.count;i++){
    const a=pi*2*(i-1)/80,f=1+.138*Math.cos(7*a)+.024*Math.sin(22*a)+.16*Math.sin(3*a)
    p.setXY(i,p.getX(i)*f,p.getY(i)*1.382*f)
   }
   add(g,puddle,x,.007,z,-pi/2)
  }
  const print=art(images.archive,.064)
  for(let i=0;i<5;i++)place(-2.284+.53*Math.sin(4*i),-.613-.5*Math.cos(i),i*1.174,()=>{
   box(ivory,0,.007+i*.002,0,.178,.002,.148)
   add(new T.PlaneGeometry(.165,.125),print,0,.009+i*.002,0,-pi/2)
  })
 }
}
