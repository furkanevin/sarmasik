import * as T from 'three'

// Tavandan sarkan iki lamba: servis odalarının emaye reflektörü ve B4'ün opal cam şapkası.
// Profiller eğriden örneklenir; ampuller armut biçimli ve duyuyla birliktedir.
const pi=Math.PI,V=T.Vector3
const curve=(points,n=30)=>new T.CatmullRomCurve3(points.map(([r,y])=>new V(r,y,0)),false,'centripetal').getPoints(n).map(p=>[Math.max(0,p.x),p.y])
const bulb=s=>curve([[0,-.105],[.022,-.1],[.036,-.082],[.039,-.062],[.032,-.036],[.02,-.014],[.0165,0]],22).map(([r,y])=>[r*s,y*s])

let inner
export function enamelShade(k,{iron,gold,warm,cyl},x,y,z,r,finish,cable){
 const {lathe,torus,add,mat,patina}=k,lip=y-.071
 const white=mat(0xd8d2bd,.34,{envMap:patina.envMap,envMapIntensity:.3}),china=mat(0xd9d0b8,.28,{envMap:patina.envMap,envMapIntensity:.4})
 // Tavan kasesi, bezli kablo ve çekme kelepçesi
 lathe(iron,x,cable,z,curve([[.012,-.062],[.03,-.056],[.062,-.032],[.07,-.008],[.07,0]],14),0,36)
 add(new T.TubeGeometry(new T.CatmullRomCurve3([[0,cable-.055,0],[.0025,(cable+y)/2+.1,.001],[-.0015,y+.2,0],[0,y+.165,0]].map(p=>new V(x+p[0],p[1],z+p[2]))),24,.0062,8),iron)
 // Boyunluk: pirinç rakor, soğutma yarıklı sac boğaz
 lathe(gold,x,y,z,[[.0085,.192],[.0125,.19],[.0125,.176],[.017,.174],[.017,.162],[.024,.16],[.024,.15]],0,28)
 lathe(finish,x,y,z,curve([[.023,.158],[.045,.153],[.0555,.142],[.057,.126]],12).concat([[.057,.108]]),0,44)
 for(let i=0;i<10;i++){const a=i*pi/5;add(new T.BoxGeometry(.0026,.026,.008),iron,x+.0565*Math.cos(a),y+.128,z+.0565*Math.sin(a),0,-a)}
 // Reflektör: çan gibi açılan sac, dışa kıvrık dudak; içi beyaz emaye
 const bell=curve([[.057,.18],[.071,.1725],[r*.27+.02,.152],[r*.45,.119],[r*.6,.083],[r*.75,.049],[r*.88,.0205],[r*.965,.0065],[r,.002]],40)
 lathe(finish,x,lip,z,bell.slice().reverse(),0,80);torus(finish,x,lip+.002,z,r,.0052)
 inner??=(()=>{const m=warm.clone();m.vertexColors=true;return m})()
 const g=new T.LatheGeometry(bell.map(([a,b])=>new T.Vector2(a*.992,b-.003)),80),p=g.attributes.position,c=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){const q=Math.hypot(p.getX(i),p.getZ(i))/r,v=.62*Math.exp(-q*q*2.1)+.1+.05*Math.max(0,1-Math.abs(q-.93)*14);c.set([v,v*.98,v*.93],i*3)}
 g.setAttribute('color',new T.BufferAttribute(c,3));add(g,inner,x,lip,z);torus(white,x,lip-.001,z,r*.985,.0032)
 cyl(china,x,lip+.11,z,.026,.13);cyl(gold,x,lip+.043,z,.021,.012)
 lathe(warm,x,lip+.045,z,bulb(1.12),0,30)
}

export function glassPendant({lathe,torus,add,brass,aged,iron,mat,patina,plaster},H,milk,light){
 // Alçı göbek: kademeli silmeler, çevresinde yapraklar. Köşe rutubetinden bağımsız, kendi tozuyla
 const cast=mat(0x80765d,.95,{normalMap:plaster.normalMap,normalScale:new T.Vector2(.35,.35)}),shadow=mat(0x4e4636,1)
 lathe(cast,0,H,0,curve([[.05,-.05],[.085,-.052],[.112,-.043],[.124,-.03],[.15,-.026],[.2,-.025],[.216,-.03],[.232,-.024],[.244,-.013],[.3,-.011],[.345,-.012],[.362,-.021],[.38,-.019],[.392,-.006],[.395,0]],60),0,96)
 for(let i=0;i<16;i++){
  const a=i*pi/8,c=Math.cos(a),s=Math.sin(a)
  add(new T.SphereGeometry(1,14,8).scale(.034,.0085,.0125),cast,.172*c,H-.028,.172*s,0,-a);add(new T.SphereGeometry(1,8,6).scale(.027,.0035,.0022),shadow,.174*c,H-.0355,.174*s,0,-a)
  const b=a+pi/16;add(new T.SphereGeometry(1,12,8).scale(.02,.0065,.017),cast,.292*Math.cos(b),H-.0135,.292*Math.sin(b),0,-b)
 }
 for(let i=0;i<48;i++){const a=i*pi/24;add(new T.SphereGeometry(.0062,8,6),cast,.3725*Math.cos(a),H-.0215,.3725*Math.sin(a))}
 lathe(brass,0,H,0,curve([[.006,-.108],[.018,-.104],[.026,-.094],[.045,-.078],[.057,-.058],[.056,-.046]],20),0,40)
 // Bükümlü bez kordon
 for(const s of [0,pi])add(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:60},(_,i)=>{const t=i/59,a=t*44+s;return new V(.0034*Math.cos(a),H-.1-t*(H-.1-2.29),.0034*Math.sin(a))})),150,.0036,6),iron)
 lathe(aged,0,2.19,0,curve([[.0075,.112],[.011,.108],[.012,.098],[.02,.088],[.021,.07],[.029,.058],[.038,.046],[.041,.03],[.056,.02],[.0645,.008],[.0635,-.004]],34),0,48);torus(brass,0,2.198,0,.0645,.0024);torus(brass,0,2.248,0,.0335,.0022)
 // Opal cam: omzu yuvarlak, eteği hafif dilimli
 const pts=curve([[.046,.001],[.07,-.001],[.1,-.009],[.137,-.026],[.172,-.049],[.208,-.071],[.243,-.086],[.266,-.097],[.2755,-.108],[.276,-.116]],40)
 for(const o of [0,.0028]){
  const n=120,g=new T.LatheGeometry((o?pts.slice().reverse():pts).map(([r,y])=>new T.Vector2(r-o,y-o)),n),p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z),a=Math.atan2(z,x),t=Math.max(0,(r-.13)/.146),q=1+.02*t*t*Math.cos(a*16);p.setXYZ(i,x*q,p.getY(i)-.0045*t*t*Math.cos(a*16),z*q);if(o)uv.setY(i,1-uv.getY(i)*.82)}
  add(g,milk,0,2.19,0)
 }
 lathe(iron,0,2.19,0,[[.0215,.004],[.0225,-.03],[.0205,-.042],[.017,-.043]],0,28)
 lathe(light,0,2.148,0,bulb(1.18),0,30)
}
