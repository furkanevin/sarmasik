import * as T from 'three'

// Fotoğrafın çekildiği yerde kalmış üç ayaklı, körüklü makine. Sarmaşık bacaklarından çıkıp
// gövdesini sarmış. Deklanşör teli merceğin yanından sarkar: ucuna birinin basması gerekir.
// Yerel eksen: taban ortası, mercek +z'ye bakar.
const pi=Math.PI,Z=[0,0,1],Y=[0,1,0]
export function bellowsCamera(k,surfaces,{at,yaw}){
 const {S,lathe,rod,screw,block,plank}=k.fit,group=new T.Group();group.name='Körüklü makine';group.position.set(at[0],0,at[1]);group.rotation.y=yaw
 const own=(m,c,size)=>{const n=m.clone();n.color.set(c);k.tiles.set(n,size);return n}
 const wood=own(surfaces.oak,0x8d5f3a,.9),pale=own(surfaces.trim,0xa07a52,.8),hide=k.mat(0x1d1a18,.78,{side:T.DoubleSide,roughnessMap:surfaces.leather.roughnessMap}),cloth=k.mat(0x14161a,.98,{side:T.DoubleSide}),rubber=k.mat(0x2a1512,.7)
 const glass=new T.MeshStandardMaterial({color:0x10131c,roughness:.06,metalness:.3,envMap:k.patina.envMap,envMapIntensity:1.6})
 const frost=new T.MeshStandardMaterial({color:0x4d584f,roughness:.5,envMap:k.patina.envMap,envMapIntensity:.3})
 const H=1.17,FOOT=.3,TOP=.045,tilt=Math.atan((FOOT-TOP)/H),y=1.315
 const mesh=(pos,ix,m,flat)=>{let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(pos.flatMap((v,i)=>i%3===2?[]:[v*3]),2));g.setIndex(ix);if(flat)g=g.toNonIndexed();g.computeVertexNormals();k.add(g,m)}
 const legs=[0,1,2].map(i=>pi/2+i*2*pi/3+.2)
 k.start(()=>{
  // Bacaklar: üstte iki çıta, aralarından kayan alt parça, demir uç
  for(const a of legs)k.place(0,0,a,()=>{
   const x=t=>FOOT+(TOP-FOOT)*t
   for(const s of [-1,1])plank(pale,x(.7),H*.7,s*.017,.024,H*.62,.011,{rz:tilt,c:.002})
   plank(pale,x(.24),H*.24,0,.022,H*.46,.02,{rz:tilt,c:.002})
   for(const t of [.41,.47,.97])block(S.brass,x(t),H*t,0,.03,.022,.05,.002,{rz:tilt})
   lathe(S.brass,[x(.44)+.012,H*.44,0],[1,0,0],[[.009,0],[.009,.008],[0,.009]],12)
   lathe(S.steel,[FOOT-.004,.05,0],[.2,-1,0],[[.009,0],[.008,.02],[.0015,.052]],10)
   k.contact(FOOT,0,.16,.16)
  })
  lathe(wood,[0,H-.012,0],Y,[[0,0],[.07,0],[.076,.008],[.076,.03],[.07,.036],[0,.036]],30)
  // Taşıyıcı tabla ve iki pirinç ray
  plank(wood,0,H+.036,.03,.13,.022,.4,{c:.003});for(const s of [-1,1])block(S.brass,s*.045,H+.049,.05,.007,.005,.34,.001)
  // Arka gövde: çift çerçeve ve buzlu camın kapağı
  for(const [z,w,d] of [[-.1,.225,.05],[-.138,.205,.022]])for(const s of [-1,1]){plank(wood,s*(w/2-.014),y,z,.028,w,d,{c:.003});plank(wood,0,y+s*(w/2-.014),z,w-.056,.028,d,{c:.003})}
  block(hide,0,y,-.126,.16,.16,.004,0);block(frost,0,y,-.139,.166,.166,.003,0);for(const [a,b,w,h] of [[0,0,.166,.0016],[0,0,.0016,.166]])block(S.dark,a,y+b,-.1408,w,h,.0006,0)
  for(const s of [-1,1])for(const t of [-1,1])block(S.brass,s*.1,y+t*.1,-.074,.03,.03,.002,.0006)
  // Ön çerçeve ve merceğin tahtası
  plank(wood,0,y,.17,.135,.15,.02,{c:.003});plank(pale,0,y,.181,.092,.092,.006,{c:.001})
  for(const s of [-1,1]){block(S.brass,s*.074,y-.05,.17,.008,.17,.016,.001);lathe(S.brass,[s*.079,y-.03,.17],[s,0,0],[[.01,0],[.01,.007],[.006,.01],[0,.011]],14)}
  // Körük: her katta bir dışarı bir içeri, öne doğru daralır
  {const N=26,pos=[],ix=[]
   for(let i=0;i<=N;i++){const t=i/N,h=.093-.038*t+(i%2?-.009:0),z=-.072+.232*t,sag=-.012*Math.sin(t*pi)
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])pos.push(a*h,y+b*h+sag,z)
    if(i)for(let j=0;j<4;j++){const a=(i-1)*4+j,b=(i-1)*4+(j+1)%4;ix.push(a,b,b+4,a,b+4,a+4)}}
   mesh(pos,ix,hide,true)}
  // Mercek: pirinç namlu, siperlik, içinde koyu cam
  lathe(S.brass,[0,y,.184],Z,[[.038,0],[.038,.004],[.03,.006],[.03,.03],[.0335,.032],[.0335,.036],[.03,.038],[.03,.052],[.036,.056],[.036,.07],[.033,.071],[.031,.058]],34)
  lathe(glass,[0,y,.236],Z,[[.031,0],[.022,.006],[.011,.009],[0,.01]],30)
  for(let i=0;i<3;i++)screw([.034*Math.cos(i*2.1),y+.034*Math.sin(i*2.1),.187],Z,.003)
  // Magnezyum tepsisi: arka gövdeye mengeneyle tutturulmuş çubuğun ucunda, içi yanıktan kararmış
  block(S.brass,-.122,y-.035,-.1,.03,.034,.03,.002);rod(S.steel,[-.142,y-.085,-.1],[-.142,y+.285,-.1],.0048,12);screw([-.139,y-.035,-.084],Z,.006)
  block(S.tool,-.142,y+.29,-.1,.19,.004,.058,.001);block(S.dark,-.142,y+.2935,-.1,.18,.004,.048,.001)
  for(const q of [-1,1]){block(S.tool,-.142,y+.299,-.1+q*.029,.19,.022,.003,.001);block(S.tool,-.142+q*.0945,y+.299,-.1,.003,.022,.058,.001)}
  // Kara örtü bir yana kaymış: üstünden tutunur, solundan sarkar.
  {const U=34,W=16,pos=[],ix=[],half=.116
   for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){
    const s=-.07+i/U*.5,v=j/W,over=Math.max(0,s-half),soft=Math.min(1,over*7),fold=Math.sin(v*15+1)*.011*soft
    pos.push(Math.min(s,half)+Math.min(.011,over)+.05*over+fold,y+.1175+.0035*Math.sin(v*9+s*20)-over*(1+.12*Math.sin(v*4+.6)),-.118+v*.13+.012*Math.sin(s*15)*soft+.03*over*(v-.5))
    if(i&&j){const a=j*(U+1)+i,b=a-U-1;ix.push(b-1,a-1,b,b,a-1,a)}
   }
   mesh(pos,ix,cloth)}
  k.contact(0,0,.95,.95)
  // Sarmaşık bacakları dolanıp gövdeye çıkar.
  const climb=(leg,turns,r,to,ph)=>{
   const a=legs[leg],pts=[];for(let i=0;i<=34;i++){const t=i/34*to,R=FOOT+(TOP-FOOT)*t,w=ph+t*turns*2*pi,q=.03+.006*Math.sin(i);pts.push([Math.cos(a)*R+q*Math.cos(w),t*H,-Math.sin(a)*R+q*Math.sin(w)])}
   k.tube(surfaces.bark,pts,r,90)
   for(const i of [5,13,22,30].filter(i=>i/34<to)){const p=pts[i];k.vine(...p,.13*Math.cos(i*2.1),.14-.06*(i%3),.13*Math.sin(i*2.1),.004,1)}
  }
  climb(0,3.4,.0095,1,0);climb(1,2.6,.0075,.8,2);climb(2,3,.008,.95,4)
  k.tube(surfaces.bark,[[-.02,H,.05],[.09,H+.05,.07],[.11,y+.02,.02],[.05,y+.115,-.03],[-.07,y+.12,-.06],[-.12,y+.02,-.03],[-.085,y-.09,.06],[0,y-.085,.12],[.075,y-.02,.13]],.0065,70)
  for(const [x,h,z,dx,dy,dz] of [[.11,y+.02,.02,.05,-.26,.06],[-.12,y+.02,-.03,-.06,-.3,.04],[-.07,y+.12,-.06,-.16,.08,.05],[0,y-.085,.12,-.05,-.24,.03]])k.vine(x,h,z,dx,dy,dz,.005,1)
  for(const [dx,dz] of [[.42,.1],[-.34,.25],[.2,-.3]])k.vine(dx*.55,.012,dz*.55,dx,.004,dz,.006,0,true)
 })
 k.flush('Körüklü makine',group)
 // Ucunda pirinç düğmesiyle deklanşör teli. Ayrı parça: olayda bağlandığı yerden sallanır (makine-olay.js).
 const tel=new T.Group();tel.name='Deklanşör teli';tel.position.set(.03,y-.008,.2)
 k.start(()=>{
  k.tube(rubber,[[0,0,0],[.04,-.022,.005],[.075,-.122,-.02],[.07,-.292,-.05],[.085,-.412,-.06]],.0035,30)
  lathe(S.brass,[.085,-.41,-.06],[.05,-1,0],[[.0045,0],[.006,.004],[.006,.03],[.0135,.032],[.0135,.036],[.0032,.038],[.0032,.052],[.0095,.054],[.0095,.058],[0,.06]],20)
 })
 k.flush('Deklanşör teli',tel);group.add(tel);Object.assign(group.userData,{tel,tepsi:new T.Vector3(-.142,y+.3,-.1)})
 return group
}
