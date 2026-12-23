import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// A reflection probe for the fittings only. The green doorway and amber
// sconces form long highlights on curved metal without lighting the room.
function probe(){
 const cv=document.createElement('canvas');cv.width=512;cv.height=256
 const c=cv.getContext('2d')
 c.fillStyle='#231c19';c.fillRect(0,0,512,256)
 c.fillStyle='#554940';c.fillRect(0,85,512,56)
 for(const [x,w,col] of [[16,52,'#e4fff1'],[82,9,'#f5dfc2'],[128,17,'#ffcca1'],[174,56,'#676968'],[311,31,'#eae1c5'],[387,15,'#ffeccc'],[435,32,'#a2b7ac']]){
  c.fillStyle=col;c.fillRect(x,58,w,102)
  c.fillStyle='#201e18';c.fillRect(x,116,w,6);c.fillRect(x+w*.54,58,3,102)
 }
 const t=new T.CanvasTexture(cv);t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace
 return t
}
export function furnishings({add,box,tube,ball,oak,trim,leather,wall,ceil,point,load}){
 const pi=Math.PI,envMap=probe()
 let state=17824
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const mat=(color,metalness=.1,roughness=.53,envMapIntensity=.38,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,envMap,envMapIntensity,...extra})
 const worn={roughnessMap:wall.roughnessMap,normalMap:wall.normalMap,normalScale:new T.Vector2(.14,.14)}
 const brass=mat(0xeab16c,.82,.67,.8,{...worn,map:wall.map}),gilt=mat(0xe6b568,.78,.32,1.06),bronze=mat(0x654123,.75,.55,.73,worn)
 const iron=mat(0x302724,.74,.39,.56),recess=mat(0x0e0c09,0,1,0)
 const china=mat(0x255154,.14,.23,.57,{normalMap:ceil.normalMap,normalScale:new T.Vector2(.08,.08)})
 const wire=mat(0x5a381f,.78,.48,.66)
 const noShadow=new Set()
 // Isolate lamp hardware from the room's shadow casters.
 function fixture(m){const n=m.clone();noShadow.add(n);return n}
 const gold=fixture(gilt),old=fixture(brass),dark=fixture(iron),patina=fixture(bronze)
 function turned(m,x,y,z,profile,rx=0,n=48,flutes=0,amp=.03){
  const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n)
  if(flutes){
   const a=g.attributes.position
   for(let i=0;i<a.count;i++){
    const scale=1+amp*Math.cos(flutes*2*pi*Math.floor(i/profile.length)/n)
    a.setXYZ(i,a.getX(i)*scale,a.getY(i),a.getZ(i)*scale)
   }
   g.computeVertexNormals()
  }
  add(g,m,x,y,z,rx)
 }
 function bead(m,x,y,z,r,d,rx=pi/2,sy=1){
  const g=new T.TorusGeometry(r,d,8,56).scale(1,sy,1);add(g,m,x,y,z,rx)
 }
 function rounded(m,x,y,z,w,h,d,r=.004,rz=0){
  add(new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z,0,0,rz)
 }
 function screw(x,y,z,k=1){
  ball(brass,x,y,z,.005*k,.005*k,.0024*k)
  rounded(recess,x,y,z+.0022*k,.007*k,.001*k,.0006*k,.0002,rand()*pi)
 }
 // Sonradan eklenen parçalar bu rastgele diziyi ilerletirse vazonun dalları değişir.
 function steady(fn){const keep=state;fn();state=keep}
 function escutcheon(x,y,z){
  // Plate back coincides with the stile, all depths measured from this face.
  rounded(bronze,x,y-.028,z+.004,.101,.265,.009,.004)
  rounded(brass,x,y-.028,z+.010,.092,.256,.008)
  for(const k of [-1,1]){
   const yy=y-.028+k*.128
   rounded(brass,x,yy,z+.009,.069,.042,.012,.006)
   ball(bronze,x,yy+.018*k,z+.008,.027,.024,.007)
   bead(brass,x,yy+.018*k,z+.014,.013,.002,0)
   screw(x,yy+.018*k,z+.015,1.24)
   rounded(gilt,x+.041*k,y-.028,z+.0148,.002,.237,.002,.0004)
  }
  // Keyhole and turned brass neck
  bead(bronze,x,y-.084,z+.015,.017,.003,0,1.38)
  ball(recess,x,y-.08,z+.015,.0085,.0085,.002)
  rounded(recess,x,y-.09,z+.016,.009,.019,.003,.001)
 }
 function knob(x,y,z){
  escutcheon(x,y,z)
  turned(brass,x,y,z+.013,[[0,0],[.045,0],[.045,.005],[.038,.008],[.034,.014],[.025,.017],[.018,.023],[.014,.033],[.015,.055],[.022,.06]],pi/2)
  for(const [r,f] of [[.041,.019],[.03,.027],[.017,.049],[.02,.064]])bead(gilt,x,y,z+f,r,.0022,0)
  turned(brass,x,y,z+.067,[[.018,0],[.029,.004],[.04,.012],[.045,.022],[.045,.033],[.039,.044],[.029,.052],[.021,.055],[.013,.054],[0,.058]],pi/2,80,20,.021)
  bead(gilt,x,y,z+.095,.045,.002,0)
  bead(bronze,x,y,z+.122,.018,.002,0)
  ball(gilt,x,y,z+.124,.009,.009,.003)
 }
 // Dönen kol: rozet, boyun ve ucu kıvrılan dökme pirinç sap. Orijini milin ekseninde.
 function lever(x,y,z){
  turned(brass,x,y,z+.013,[[0,0],[.024,0],[.024,.006],[.018,.012],[.013,.02],[.0125,.04],[.0165,.046],[.0165,.058],[.012,.064],[0,.066]],pi/2,40)
  bead(gilt,x,y,z+.018,.0235,.0016,0)
  const c=new T.CatmullRomCurve3([[.004,.001],[-.03,.004],[-.066,-.002],[-.098,-.009],[-.116,-.006],[-.122,.004],[-.115,.011],[-.107,.007]].map(([a,b])=>new T.Vector3(a,b,0)))
  const n=40,k=14,g=new T.TubeGeometry(c,n,1,k),a=g.attributes.position,q=new T.Vector3()
  for(let i=0;i<=n;i++){
   const f=i/n;c.getPointAt(f,q)
   // Avuç içinde kalınlaşır, kıvrımda incelir; önden arkaya hafif yassı.
   const w=.0068+.0032*Math.sin(Math.min(1,f*1.35)*pi)-.0022*T.MathUtils.smoothstep(f,.72,1)
   for(let j=0;j<=k;j++){
    const m=i*(k+1)+j
    a.setXYZ(m,q.x+(a.getX(m)-q.x)*w,q.y+(a.getY(m)-q.y)*w,(a.getZ(m)-q.z)*w*.82)
   }
  }
  g.computeVertexNormals()
  add(g,brass,x,y,z+.065)
  ball(brass,x-.107,y+.007,z+.065,.0062,.0062,.0052)
 }
 // Dönem çekmece kulpu: oymalı döküm ayna, iki tomurcuk mil, aşağı sarkan kulp ve üstünde
 // kalkan biçimli anahtar deliği. Orijin aynanın ortasında, z çekmecenin yüzünde.
 function bail(x,y,z){
  const half=[[0,.036],[.012,.031],[.022,.0345],[.034,.028],[.046,.0305],[.058,.021],[.0665,.0225],[.074,.009],[.0715,0]]
  const shape=new T.Shape(),pts=[...half,...half.slice(0,-1).reverse().map(([a,b])=>[a,-b*.92]),...half.slice(1).map(([a,b])=>[-a,-b*.92]),...half.slice(1,-1).reverse().map(([a,b])=>[-a,b])]
  shape.moveTo(...pts[0]);for(let i=1;i<pts.length;i+=2){const c=pts[i],e=pts[(i+1)%pts.length];shape.quadraticCurveTo(c[0]*1.03,c[1]*1.04,e[0],e[1])}
  const slab=(s,d,m,zz,k=1)=>{const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.0011,bevelSize:.0012,bevelOffset:-.0012,bevelSegments:2,curveSegments:8});g.scale(k,k,1);add(g,m,x,y,zz)}
  slab(shape,.0016,bronze,z);slab(shape,.0014,brass,z+.0022,.9)
  // Kazınmış iç çizgi ve ortadaki rozet
  const line=pts.map(([a,b])=>[x+a*.72,y+b*.7,z+.0049]);tube(bronze,[...line,line[0]],.0006,80)
  bead(gilt,x,y,z+.0052,.0105,.0011,0);ball(brass,x,y,z+.005,.0072,.0072,.0024)
  for(let i=0;i<8;i++){const a=i*pi/4;ball(gilt,x+.0168*Math.cos(a),y+.0135*Math.sin(a),z+.0048,.0021,.0021,.0011)}
  for(const s of [-1,1]){
   turned(brass,x+s*.047,y+.004,z+.0045,[[0,0],[.0115,0],[.0115,.0018],[.0085,.0034],[.0062,.0045],[.0058,.0115],[.0082,.0135],[.0098,.0175],[.0086,.0225],[.0045,.0255],[0,.0262]],pi/2,24)
   bead(gilt,x+s*.047,y+.004,z+.0068,.0098,.0009,0)
  }
  const c=new T.CatmullRomCurve3([[-.0395,.004,.0175],[-.0505,.001,.0182],[-.0545,-.014,.0212],[-.046,-.031,.0252],[-.021,-.0365,.0272],[0,-.0345,.0278],[.021,-.0365,.0272],[.046,-.031,.0252],[.0545,-.014,.0212],[.0505,.001,.0182],[.0395,.004,.0175]].map(p=>new T.Vector3(...p)))
  const n=72,k=12,g=new T.TubeGeometry(c,n,1,k),a=g.attributes.position,q=new T.Vector3()
  for(let i=0;i<=n;i++){
   const f=i/n;c.getPointAt(f,q)
   // Ortada parmağın oturduğu boğumlu şişkinlik
   const w=.0027+.0021*Math.exp(-(((f-.5)/.13)**2))+.0009*Math.exp(-(((Math.abs(f-.5)-.17)/.012)**2))
   for(let j=0;j<=k;j++){const m=i*(k+1)+j;a.setXYZ(m,q.x+(a.getX(m)-q.x)*w,q.y+(a.getY(m)-q.y)*w,q.z+(a.getZ(m)-q.z)*w)}
  }
  g.computeVertexNormals();add(g,brass,x,y,z)
  // Anahtar deliği
  const ky=y+.071,shield=new T.Shape();shield.moveTo(0,-.0235);shield.quadraticCurveTo(.0145,-.013,.0135,.004);shield.quadraticCurveTo(.0165,.0125,.0085,.0145);shield.quadraticCurveTo(.005,.021,0,.0215);shield.quadraticCurveTo(-.005,.021,-.0085,.0145);shield.quadraticCurveTo(-.0165,.0125,-.0135,.004);shield.quadraticCurveTo(-.0145,-.013,0,-.0235)
  const e=new T.ExtrudeGeometry(shield,{depth:.0014,bevelEnabled:true,bevelThickness:.001,bevelSize:.0011,bevelOffset:-.0011,bevelSegments:2,curveSegments:10});add(e,brass,x,ky,z)
  ball(recess,x,ky+.0035,z+.0028,.0036,.0036,.0004);rounded(recess,x,ky-.004,z+.0028,.0034,.0125,.0006,.0002)
  bead(gilt,x,ky+.0035,z+.0028,.0049,.0007,0)
  for(const s of [-1,1])ball(brass,x,ky+(s>0?.0158:-.0168),z+.0024,.0017,.0017,.001)
 }
 // Mektup ağzı: çerçeve, menteşeli kapak ve iki vida
 function letterbox(x,y,z){
  rounded(bronze,x,y,z+.003,.352,.098,.008,.003)
  rounded(brass,x,y,z+.007,.34,.086,.008,.0035)
  rounded(recess,x,y-.002,z+.0106,.268,.054,.002,.0008)
  rounded(brass,x,y-.004,z+.0128,.26,.045,.005,.0022)
  for(const k of [-1,1]){
   rounded(bronze,x,y-.004+k*.017,z+.0155,.236,.0016,.0012,.0004)
   rounded(bronze,x+k*.118,y-.004,z+.0155,.0016,.034,.0012,.0004)
   ball(brass,x+k*.135,y+.021,z+.0138,.005,.005,.005)
   screw(x+k*.154,y,z+.0114,1.15)
  }
  tube(brass,[[x-.134,y+.021,z+.0138],[x,y+.021,z+.0138],[x+.134,y+.021,z+.0138]],.0032,2)
 }
 // Opal glass has a hot core, an ivory edge, and cast vertical ribs.
 const opal=fixture(new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
 varying vec2 st;varying vec3 N,P;
 void main(){st=uv;N=normalMatrix*normal;P=-(modelViewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*vec4(-P,1.);}`,
 fragmentShader:`varying vec2 st;varying vec3 N,P;
 void main(){
 float facing=abs(dot(normalize(N),normalize(P)));
 float ribs=pow(.5+.5*cos(6.283*st.x*24.),5.);
 float lit=(.33+2.8*exp(-pow(abs(st.y-.5)*3.7,2.)))*(.42+.62*facing);
 gl_FragColor=vec4(vec3(1.32,.77,.32)*lit*(.9+.18*ribs)+.18*ribs,1.);
 }`}))
 function sconce(x,y,power=x===-2.54?6.8:x===.1?5.8:4.25){
  for(const [r,z,m] of [[.094,.014,dark],[.087,.024,old],[.074,.033,patina]]){
   add(new T.SphereGeometry(1,40,24).scale(r,r*1.82,.026),m,x,y,z)
   bead(m===old?gold:old,x,y,z+.012,r*.95,.0035,0,1.82)
  }
  for(const k of [-1,1])ball(gold,x,y+k*.115,.052,.008)
  turned(old,x,y,.042,[[.046,0],[.047,.02],[.034,.028],[.024,.043],[.022,.064]],pi/2)
  tube(old,[[x,y,.098],[x,y-.013,.149],[x,y-.095,.219],[x,y-.096,.296],[x,y-.057,.335],[x,y,.335]],.014,30)
  tube(patina,[[x,y-.04,.047],[x,y-.101,.112],[x,y-.129,.195],[x,y-.102,.255],[x,y-.071,.213],[x,y-.09,.196]],.006,32)
  ball(gold,x,y-.09,.196,.012)
  turned(old,x,y,.335,[[.014,-.025],[.025,-.019],[.028,-.009],[.042,.003],[.071,.015],[.082,.029],[.076,.041],[.061,.044]])
  bead(gold,x,y+.025,.335,.081,.004)
  turned(opal,x,y,.335,[[.055,.039],[.074,.051],[.091,.078],[.101,.111],[.103,.146],[.097,.178],[.085,.203],[.062,.23],[.049,.254],[.047,.275]],0,144,24,.028)
  turned(old,x,y,.335,[[.046,.267],[.058,.27],[.059,.28],[.041,.284],[.029,.3],[.011,.307],[0,.31]])
  bead(gold,x,y+.277,.335,.058,.003)
  ball(old,x,y+.318,.335,.013,.024,.013)
  if(power)point(0xffbd85,power,x,y+.17,.359,5.4)
 }

 function tableLamp(x,z){
  // Walnut pedestal, milled rim, lower collar, scroll feet.
  turned(oak,x,0,z,[[0,.007],[.18,.007],[.186,.036],[.15,.064],[.101,.088],[.092,.12],[.071,.144],[.065,.198],[.093,.251],[.087,.29],[.052,.33],[.039,.46],[.064,.533],[.057,.59],[.113,.632],[.26,.655],[.359,.681],[.411,.69],[.44,.71],[.447,.743],[.441,.759],[0,.762]],0,88)
  for(const a of [0,2.094,4.189]){
   const p=(r,h)=>[x+Math.sin(a)*r,h,z+Math.cos(a)*r]
   const c=new T.CatmullRomCurve3([p(.045,.232),p(.12,.196),p(.214,.112),p(.293,.052),p(.349,.031)].map(v=>new T.Vector3(...v)))
   const n=26,k=16,g=new T.TubeGeometry(c,n,1,k),q=g.attributes.position,o=new T.Vector3(),v=new T.Vector3()
   for(let i=0;i<=n;i++){
    const f=i/n,w=T.MathUtils.lerp(.041,.021,Math.pow(f,.8))+.012*T.MathUtils.smoothstep(f,.8,1)
    c.getPointAt(f,o)
    for(let j=0;j<=k;j++){v.fromBufferAttribute(q,i*(k+1)+j).sub(o).multiplyScalar(w).add(o);v.y=Math.max(.006,v.y);q.setXYZ(i*(k+1)+j,v.x,v.y,v.z)}
   }
   // Damar ayağın boyunca aksın
   const st=g.attributes.uv;for(let i=0;i<st.count;i++)st.setXY(i,st.getY(i)*.13+a,st.getX(i)*.26)
   g.computeVertexNormals();add(g,oak,0,0,0)
   ball(oak,...p(.352,.028),.032,.021,.032)
   turned(bronze,...p(.352,0),[[0,.003],[.024,.003],[.026,.006],[.024,.011]],0,24)
  }
  for(const [r,h] of [[.445,.728],[.109,.629],[.078,.313],[.09,.151]])bead(brass,x,h,z,r,.006)
  // End grain on the tabletop is projected from above.
  const top=new T.CircleGeometry(.439,96).rotateX(-pi/2)
  add(top,trim,x,.763,z)
  bead(brass,x,.764,z,.414,.0023)
  turned(old,x,0,z,[[0,.764],[.139,.764],[.14,.779],[.132,.788],[.125,.798],[.098,.807],[.088,.838],[.041,.851],[.027,.87],[.023,1.225],[.051,1.26],[0,1.26]])
  for(const [r,h] of [[.135,.783],[.096,.812],[.057,.852],[.05,1.09],[.036,1.115]])bead(gold,x,h,z,r,.004)
  turned(china,x,0,z,[[.056,.85],[.088,.88],[.096,.911],[.089,.94],[.062,.976],[.045,1.033],[.048,1.093]],0,96,16,.047)
  const shade=fixture(new T.MeshStandardMaterial({color:0xb5905d,roughness:.88,side:T.DoubleSide,emissive:0xff9c40,emissiveIntensity:.67,emissiveMap:wall.map,normalMap:wall.normalMap,normalScale:new T.Vector2(.32,.32)}))
  shade.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    float fade=sin(vEmissiveMapUv.y*3.14159);
    float weave=cos(vEmissiveMapUv.x*6.283*60.);
    totalEmissiveRadiance+=vec3(.52,.235,.071)*(.28+.72*fade)*(.79+.21*weave);
   `)
  }
  turned(shade,x,0,z,[[.277,1.09],[.266,1.118],[.213,1.234],[.17,1.366],[.157,1.427]],0,240,60,.022)
  for(const [h,r] of [[1.095,.279],[1.111,.272],[1.422,.16],[1.41,.162]])bead(patina,x,h,z,r,.005)
  for(let i=0;i<8;i++){
   const s=Math.sin(i*pi/4),c=Math.cos(i*pi/4)
   tube(wire,[[x+.161*s,1.42,z+.161*c],[x+.188*s,1.33,z+.188*c],[x+.226*s,1.222,z+.226*c],[x+.28*s,1.097,z+.28*c]],.002,16)
   if(i%2===0)tube(old,[[x,1.425,z],[x+.159*s,1.414,z+.159*c]],.003,4)
  }
  turned(old,x,0,z,[[.011,1.23],[.007,1.419],[.024,1.424],[.02,1.433],[.009,1.44],[.016,1.455],[0,1.479]])
  tube(wire,[[x+.083,1.26,z],[x+.084,1.123,z],[x+.092,1.023,z+.026]],.0027)
  ball(gold,x+.092,1.015,z+.026,.009,.021,.009)
  tube(iron,[[x,.77,z-.096],[x-.072,.771,z-.23],[x-.079,.771,z-.42],[x-.082,.66,z-.46],[x-.12,.036,z-.566],[x+.28,.009,.05]],.005,32)
  point(0xffb774,.64,x,1.03,z+.05,2.8)
 }
 function chandelier(){
  const x=.05,z=-.37
  const crystal=mat(0xb3c8b9,.81,.16,1.24)
  const wax=mat(0xe1cda5,.04,.82,.16,{map:wall.map})
  turned(brass,x,0,z,[[.013,4.209],[.037,4.248],[.034,4.275],[.065,4.313],[.123,4.343],[.139,4.365],[.18,4.378],[.184,4.403]])
  for(let i=0;i<10;i++)add(new T.TorusGeometry(.027,.005,7,20).scale(1,1.55,1),bronze,x,4.226-i*.062,z,0,i%2*pi/2)
  turned(brass,x,0,z,[[.005,2.944],[.027,2.987],[.04,3.043],[.118,3.076],[.156,3.111],[.15,3.156],[.098,3.187],[.054,3.213],[.041,3.29],[.071,3.319],[.071,3.349],[.056,3.367],[.027,3.46],[.03,3.53],[.046,3.563],[.021,3.6],[.018,3.67]],0,96,16,.048)
  for(const [r,h] of [[.039,3.046],[.149,3.1],[.154,3.15],[.07,3.333],[.046,3.56]])bead(gilt,x,h,z,r,.006)
  function drop(a,b,c,len){
   bead(brass,a,b,c,.012,.002,0)
   add(new T.OctahedronGeometry(1).scale(.026,len/2,.026),crystal,a,b-.008-len/2,c)
  }
  drop(x,2.94,z,.174)
  for(let i=0;i<8;i++){
   const a=i*pi/4,s=Math.sin(a),c=Math.cos(a)
   const p=(r,h)=>[x+r*s,h,z+r*c]
   tube(bronze,[p(.111,3.139),p(.23,3.105),p(.368,3.052),p(.515,3.093),p(.592,3.194),p(.59,3.268)],.018,34)
   tube(brass,[p(.169,3.14),p(.291,3.245),p(.462,3.245),p(.486,3.148),p(.411,3.13),p(.407,3.182)],.0085,30)
   ball(gilt,...p(.407,3.182),.016)
   const [u,,v]=p(.59,0)
   turned(brass,u,0,v,[[.012,3.232],[.03,3.25],[.032,3.278],[.081,3.298],[.096,3.321],[.09,3.331],[.042,3.32],[.03,3.36],[.027,3.386]],0,48,12)
   bead(gilt,u,3.32,v,.095,.004)
   const top=3.482+rand()*.069
   turned(wax,u,0,v,[[.024,3.38],[.023,top],[.019,top+.003],[.004,top-.005],[0,top-.005]],0,28)
   tube(recess,[[u,top-.004,v],[u+.002,top+.011,v],[u+.005,top+.015,v]],.0024,5)
   for(let j=0;j<3;j++)ball(wax,u+.022*Math.sin(j*2),top-.02,v+.022*Math.cos(j*2),.005,.014+rand()*.021,.005)
   drop(...p(.366,3.034),.1+rand()*.036)
   const arc=[p(.04,3.563),p(.16,3.39),p(.354,3.277),p(.59,3.255)]
   tube(wire,arc,.0024,18)
   const curve=new T.CatmullRomCurve3(arc.map(pt=>new T.Vector3(...pt)))
   for(let j=0;j<15;j++)ball(crystal,...curve.getPointAt(j/15).toArray(),.009)
  }
 }

 function vase(x,z){
  const glaze=mat(0x326461,.19,.21,.9,{normalMap:ceil.normalMap,normalScale:new T.Vector2(.09,.09)})
  const profile=[[.001,.953],[.084,.953],[.093,.958],[.091,.967],[.084,.97],[.096,.986],[.124,1.02],[.139,1.072],[.143,1.124],[.134,1.171],[.115,1.214],[.087,1.244],[.06,1.274],[.048,1.316],[.047,1.344],[.058,1.371],[.064,1.38],[.057,1.387],[.049,1.38],[.041,1.338],[.044,1.306],[.037,1.275],[0,1.26]]
  turned(glaze,x,0,z,profile,0,128,16,.027)
  for(const [r,h] of [[.091,.961],[.099,.992],[.125,1.026],[.121,1.204],[.118,1.211],[.048,1.332],[.064,1.38]])bead(brass,x,h,z,r,.0024)
  for(let i=0;i<16;i++){
   const a=i*pi/8
   const pts=profile.slice(6,11).map(([r,h])=>[x+1.026*r*Math.sin(a),h,z+1.026*r*Math.cos(a)])
   tube(brass,pts,.0016,16)
  }
  // A dried arrangement of seed heads, curled leaves and small florets
  const stalk=mat(0x58412a,0,.78,.12)
  const foliage=[0x84703e,0x6a5234,0x635e35,0x99623b].map(c=>mat(c,0,.89,.12,{side:T.DoubleSide}))
  const petals=[0x9f6150,0xc4a371,0x793834].map(c=>mat(c,0,.85,.14,{side:T.DoubleSide}))
  const leaf=(px,h,pz,len,w,rot,angle,m)=>{
   const g=new T.PlaneGeometry(1,1,2,7),a=g.attributes.position
   for(let i=0;i<a.count;i++){
    const f=a.getY(i)+.5,u=a.getX(i)
    a.setXYZ(i,u*w*Math.sin(pi*f)**.74,f*len,len*(.36*f*f-.14*Math.abs(u)))
   }
   g.computeVertexNormals()
   g.rotateZ(angle);g.rotateY(rot);add(g,m,px,h,pz)
  }
  for(let j=0;j<18;j++){
   const a=j*2.4,s=Math.sin(a),c=Math.cos(a),r=.03+rand()*.254,h=1.99-r*.8+rand()*.103
   const px=x+s*r,pz=z+c*r*.69
   const path=[[x,1.276,z],[x+.031*s,1.401,z+.031*c],[x+.07*s,1.527,z+.05*c],[px,h-.108,pz],[px+.014*s,h,pz]]
   tube(stalk,path,.0026,16)
   const curve=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)))
   for(let i=0;i<7;i++){
    const p=curve.getPointAt(.34+i*.077)
    leaf(p.x,p.y,p.z,.053+.078*rand(),.018+rand()*.019,a+.6*rand(),(i%2?1:-1)*(.48+rand()*1.48),foliage[(j+i)%4])
   }
   if(j%3===0){
    for(let i=0;i<18;i++)leaf(px+s*.014,h-.009,pz+c*.014,.028+.017*rand(),.026,i*2.4,.25+i*.073,petals[(j/3)%3])
    ball(stalk,px+s*.014,h+.012,pz+c*.014,.012)
   }else{
    for(let i=0;i<6;i++){
     const pp=curve.getPointAt(.81+.03*i),dx=.036*Math.sin(i*2.4),dz=.038*Math.cos(i*2.4)
     tube(stalk,[pp.toArray(),[pp.x+dx,pp.y+.036,pp.z+dz]],.0013,4)
     ball(foliage[j%4],pp.x+dx,pp.y+.038,pp.z+dz,.007,.012,.007)
    }
   }
  }
 }
 function luggage(){
  const hide=leather.clone();hide.color.setHex(0x74442a)
  const strap=leather.clone();strap.color.setHex(0x513529)
  for(let i=0;i<2;i++){
   const w=i?1.035:1.34,h=i ? .302:.366,d=i ? .537:.628,x=i ? .076:0,y=i ? .371:0,m=i?hide:leather
   rounded(m,x,y+h*.33,0,w,h*.66,d,.041)
   rounded(m,x,y+h*.83,0,w,h*.336,d,.038)
   rounded(strap,x,y+h*.66,0,w+.002,.014,d+.003,.006)
   for(let k of [-1,1]){
    const u=x+k*w*.31
    rounded(strap,u,y+h/2,0,.071,h+.009,d+.012,.009)
    for(let n of [-1,1]){
     const edge=x+k*(w/2-.043),height=y+(n===1?h-.039:.043)
     for(let face of [-1,1]){
      rounded(bronze,edge,height,face*(d/2-.032),.099,.087,.078,.028)
      if(face>0)for(const off of [-.027,.027])screw(edge+off,height,d/2+.008)
     }
     for(let j=0;j<25;j++){
      const pos=u+n*.027
      // Dikişler 1,5 mm. Düz kutu yeter, sandıklar iki odada çiziliyor.
      add(new T.BoxGeometry(.0016,.0007,.011),brass,pos,y+h+.0048,d*(j/25-.48))
      add(new T.BoxGeometry(.0015,.006,.0009),brass,pos,y+.014+j*(h-.028)/25,d/2+.0064)
     }
    }
    const b=d/2+.015,hh=y+h*.65
    rounded(brass,u,hh,b,.099,.121,.018,.008)
    rounded(bronze,u,hh,b+.011,.074,.081,.01)
    rounded(gilt,u,hh+.008,b+.024,.049,.064,.017,.008)
    rounded(iron,u,hh+.009,b+.033,.006,.023,.003)
    for(const n of [-1,1])screw(u+.033*n,hh-.046,b+.01)
    rounded(bronze,x+k*.132,y+h*.415,b-.01,.066,.058,.023)
    screw(x+k*.15,y+h*.415,b+.003)
    bead(brass,x+k*.115,y+h*.406,b+.017,.026,.005,0)
   }
   const f=d/2+.036
   tube(strap,[[x-.115,y+h*.411,f],[x-.102,y+h*.396,f+.046],[x-.063,y+h*.36,f+.068],[x+.066,y+h*.36,f+.068],[x+.102,y+h*.396,f+.046],[x+.115,y+h*.411,f]],.013,24)
   rounded(iron,x,y+h*.75,d/2+.004,.124,.034,.008)
   rounded(brass,x,y+h*.75,d/2+.011,.112,.025,.006)
  }
 }
 function plate(x,y,w,h,id,style){
  const map=load.load(window.embedded?.[id+'.jpg']||'/'+id+'.jpg')
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const canvas=new T.MeshStandardMaterial({map,roughness:.7,normalMap:wall.normalMap,normalScale:new T.Vector2(.09,.09),emissive:0xffffff,emissiveMap:map,emissiveIntensity:.08})
  const main=[oak,bronze,trim,brass,iron][style]
  box(oak,x,y,.024,w,h,.05)
  add(new T.PlaneGeometry(w-.122,h-.122),canvas,x,y,.051)
  for(let k of [-1,1]){
   for(const [edge,depth,size,m] of [[.031,.058,.068,main],[.008,.08,.013,brass],[.04,.09,.01,bronze],[.063,.069,.014,gilt],[.071,.06,.005,bronze]]){
    rounded(m,x+k*(w/2-edge),y,depth,size,h-2*edge+size,size*.87,size*.34)
    rounded(m,x,y+k*(h/2-edge),depth,w-2*edge+size,size,size*.87,size*.34)
   }
   for(let n of [-1,1]){
    const u=x+k*(w/2-.034),v=y+n*(h/2-.034)
    ball(brass,u,v,.094,.032,.032,.009)
    bead(gilt,u,v,.101,.02,.002,0)
    ball(bronze,u,v,.105,.011,.011,.006)
   }
  }
  return canvas
 }
 return {sconce,knob,tableLamp,chandelier,vase,luggage,plate,noShadow,envMap,
  steady,bail,escutcheon,lever,letterbox,rounded,turned,bead,screw,bronze,iron,recess,brassWorn:brass,gilt,lampMetal:[gold,old,dark,patina]}
}


