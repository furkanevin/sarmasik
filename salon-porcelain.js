import * as T from 'three'
const pi=Math.PI

export function porcelain(k){
 const {add,mat,torus,lathe,ball,tube,contact,china,brass,blue,plateMap,flowerMap,patina}=k
 const glaze={...patina,normalScale:new T.Vector2(.04,.04),envMapIntensity:.46}
 const floral=mat(0xe7ddd2,.28,{...glaze,map:flowerMap})
 const painted=mat(0xe9e2d7,.27,{...glaze,map:plateMap})
 // Derin çay ışığı soğurur. Soğuk pencere yansıması yalnızca görüş açısında belirir.
 const tea=new T.ShaderMaterial({
  uniforms:{bay:{value:k.windowCenter}},
  vertexShader:`varying vec3 p,n;
   void main(){
    p=(modelMatrix*vec4(position,1.)).xyz;
    n=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying vec3 p,n;
   uniform vec3 bay;
   void main(){
    vec3 eye=normalize(p-cameraPosition),normal=normalize(n);
    vec3 ray=reflect(eye,normal);
    vec2 q=(p-bay).zy+ray.zy*(p.x-bay.x)/max(.001,-ray.x);
    vec2 bars=abs(fract(q/vec2(.475,.54)+vec2(.5,0.))-.5);
    float pane=(1.-smoothstep(.83,1.17,abs(q.x)))*(1.-smoothstep(.71,.83,abs(q.y)));
    float fresnel=.018+.8*pow(1.-max(0.,dot(-eye,normal)),5.);
    vec3 sky=vec3(.37,.63,.86)*pane*(.25+.75*smoothstep(.02,.16,min(bars.x,bars.y)));
    vec3 tint=mix(vec3(.025,.005,.001),vec3(.125,.032,.004),1.-normal.y);
    gl_FragColor=vec4(tint+fresnel*sky,1.);
   }`
 })
 const dark=mat(0x1d0e0b,.9)
 const glazeBlue=mat(0x1a3956,.215,{...glaze,envMapIntensity:.67})
 // Düz baskı bir tabağın içbükey yüzeyine, çiçek şeridi ise gövdenin çevresine sarılır.
 function dish(x,y,z,r,angle=0,roll=0){
  const profile=[[0,.02],[.36,.021],[.4,0],[.46,0],[.49,.04],[.71,.053],[.92,.136],[.997,.168],[1,.196],[.976,.218],[.93,.207],[.69,.109],[.58,.088],[0,.082]]
  const g=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*r,b*r)),64)
  const {position:p,uv}=g.attributes
  for(let i=0;i<p.count;i++)uv.setXY(i,.5+.5*p.getX(i)/r,.5-.5*p.getZ(i)/r)
  g.translate(0,-.08*r,0);g.rotateY(roll)
  add(g,painted,x,y+.08*r,z,angle)
  torus(brass,x,y+r*(.08+.124*Math.cos(angle)),z+.124*r*Math.sin(angle),.984*r,.0013,pi/2+angle)
 }
 function cup(x,y,z,filled=false,turn=0){
  contact(x,z,.218,.184,y+.0008)
  dish(x,y,z,.078,0,turn)
  y+=.0065
  lathe(china,x,y,z,[[0,.001],[.021,0],[.024,0],[.026,.004],[.026,.01],[.03,.014],[.034,.018],[.04,.026],[.044,.038],[.045,.053],[.047,.063],[.046,.065],[.043,.065],[.041,.054],[.04,.039],[.036,.028],[.026,.018],[0,.017]],0,48)
  lathe(floral,x,y,z,[[.033,.015],[.035,.018],[.041,.026],[.045,.038],[.046,.052],[.047,.056]],0,64)
  for(const [r,h] of [[.024,.004],[.034,.017],[.046,.055],[.045,.065]])torus(brass,x,y+h,z,r,.0012)
  k.place(x,z,turn,()=>{
   tube(china,[[.042,.052,0],[.062,.056,0],[.067,.048,0],[.058,.031,0],[.036,.018,0]],.0042,24)
   tube(brass,[[.045,.057,.001],[.063,.06,0],[.071,.049,0],[.061,.029,0],[.04,.018,0]],.001,24)
  },y)
  if(filled){
   lathe(tea,x,y,z,[[.042,.052],[.041,.05],[.04,.048],[.038,.047],[0,.047]],0,48)
   torus(dark,x,y+.048,z,.04,.0008)
   for(let i=0;i<7;i++){
    const a=i*.062+turn
    ball(tea,x+.038*Math.sin(a),y+.0485,z+.038*Math.cos(a),.0008+.0004*Math.cos(i),.0006,.0009)
   }
  }
 }
 function pot(x,y,z){
  k.place(x,z,0,()=>{
   contact(0,0,.233,.211,.001)
   lathe(glazeBlue,0,0,0,[[0,0],[.048,0],[.055,.004],[.056,.011],[.05,.017],[.056,.023],[.082,.041],[.094,.064],[.099,.092],[.09,.123],[.068,.147],[.052,.159],[.05,.17],[.055,.181],[.055,.189],[0,.189]],0,64)
   lathe(floral,0,0,0,[[.061,.025],[.084,.041],[.096,.064],[.1,.092],[.092,.123],[.07,.147],[.055,.159]],0,80)
   for(const [r,h] of [[.055,.008],[.062,.026],[.056,.159],[.056,.184],[.058,.192]])torus(brass,0,h,0,r,.0018)
   lathe(glazeBlue,0,0,0,[[0,.187],[.058,.187],[.059,.192],[.055,.195],[.048,.198],[.034,.207],[.017,.211],[0,.211]],0,56)
   lathe(brass,0,0,0,[[.014,.21],[.012,.214],[.007,.217],[.007,.223],[.012,.225],[0,.227]])
   ball(blue,0,.231,0,.015,.011,.015)
   const handle=[[.054,.16,0],[.111,.178,0],[.144,.168,0],[.149,.144,0],[.122,.084,0],[.082,.049,0]]
   tube(glazeBlue,handle,.0105,42)
   for(const side of [-1,1])tube(brass,handle.map(([x,y])=>[x,y,side*.0103]),.0012,40)
   // Birleşim yerinden ağzına doğru daralan, ucu içi boş emzik.
   const path=new T.CatmullRomCurve3([[-.068,.066,0],[-.106,.091,0],[-.136,.153,0],[-.16,.18,0],[-.178,.186,0]].map(p=>new T.Vector3(...p)))
   const g=new T.TubeGeometry(path,36,1,20)
   const a=g.attributes.position,v=new T.Vector3()
   for(let i=0;i<=36;i++){
    const t=i/36,center=path.getPointAt(t)
    for(let j=0;j<=20;j++){
     const n=i*21+j
     v.fromBufferAttribute(a,n).sub(center).multiplyScalar(.0105+.033*(1-t)**2+.004*t**12).add(center)
     a.setXYZ(n,v.x,v.y,v.z)
    }
   }
   g.computeVertexNormals();add(g,glazeBlue)
   const end=path.getPoint(1),angle=-Math.atan2(.018,.006)
   for(const [geom,m] of [[new T.TorusGeometry(.014,.0018,8,32),brass],[new T.CircleGeometry(.013,32),dark]]){
    geom.rotateX(-pi/2);geom.rotateZ(-angle);add(geom,m,end.x,end.y,0)
   }
  },y)
 }
 return {dish,cup,pot}
}
