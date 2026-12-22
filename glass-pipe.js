import * as T from 'three'
import {LINE} from './pump-models.js'

// Duvardaki cam boru. Akış, taşınan hava cepleri ve kabarcıklardan okunur. Besleme
// kapanınca su durulur, tahliyede seviyesi iner, sonunda cam boş kalır.
export function glassPipe(scene){
 const {x,y,from,to,r}=LINE,inner=r*.83,len=from-to-.06
 const uniforms={axis:{value:new T.Vector2(x,y)},r:{value:inner},phase:{value:0},flow:{value:1},fill:{value:1}}
 const head=`varying vec3 P;uniform vec2 axis;uniform float r,phase,flow,fill;
  float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  // Odanın iki lambası: sıcak olan güney ucunda, soğuk olan depoda.
  vec3 lit(vec3 p){
   vec3 a=p-vec3(8.88,2.24,-18.95),b=p-vec3(9.04,2.19,-15.35),c=p-vec3(7.4,2.3,-16.26);
   return vec3(1.,.55,.2)*1.15/(.6+dot(a,a))+vec3(.2,.62,.8)*1.5/(.6+dot(b,b))+vec3(1.,.68,.36)*1.5/(.6+dot(c,c));
  }`
 const vertexShader='varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}'
 const tube=(rad,fragmentShader,order)=>{
  const g=new T.CylinderGeometry(rad,rad,len,30,1,true).rotateX(Math.PI/2).translate(x,y,(from+to)/2)
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:head+fragmentShader,transparent:true,premultipliedAlpha:true,depthWrite:false}))
  m.renderOrder=order;scene.add(m);return m
 }
 const water=tube(inner,`
  float surface(float z){
   float s=z+phase,pocket=smoothstep(.35,1.,sin(s*3.1)*.6+sin(s*7.3+1.)*.4);
   float ripple=.05*sin(s*31.)+.035*sin(s*57.+2.)+.03*sin(s*13.-phase*2.);
   return r*(mix(-1.05,.93,fill)+flow*(ripple-.52*pocket));
  }
  void main(){
   vec3 d=normalize(P-cameraPosition);vec2 p=P.xy-axis;
   float a=max(dot(d.xy,d.xy),1e-4),exit=-2.*dot(p,d.xy)/a;
   float h=surface(P.z),enter=0.,leave=exit,top=0.;
   if(p.y>h){
    float t=d.y<-.001?(h-p.y)/d.y:1e3;
    if(t>exit)discard;
    enter=t;top=1.;
   }else if(d.y>.001)leave=min(exit,(h-p.y)/d.y);
   float path=max(0.,leave-enter);
   vec3 light=lit(P);
   float body=1.-exp(-path*17.);
   vec3 c=light*vec3(.16,.29,.29)*body*.85;
   float alpha=body*.74;
   // Üst yüzey: lambanın yansıdığı ince parlak çizgi
   c+=light*top*(.2+.26*smoothstep(.2,.9,sin((P.z+phase)*31.)*.5+.5)*flow);
   c+=light*.55*smoothstep(.0035,.0,abs(p.y-h));
   for(int i=0;i<5;i++){
    vec3 q=vec3(p,P.z)+d*mix(enter,leave,(float(i)+.5)/5.);
    q.z+=phase*(1.+.12*float(i));
    vec3 cell=floor(q/.021);float n=hash(cell);
    if(n>.17+.4*flow)continue;
    vec3 o=(cell+.5+.44*(vec3(hash(cell+3.1),hash(cell+7.7),hash(cell+1.9))-.5))*.021,w=o-q;
    float rad=mix(.0012,.0062,pow(hash(cell+5.),2.4)),miss=length(w-d*dot(w,d))/rad;
    if(miss>1.)continue;
    float rim=smoothstep(.45,1.,miss),spark=smoothstep(.34,.0,length((w-d*dot(w,d)).xy/rad+vec2(.3,.42)));
    c+=light*(rim*.42+spark*1.1+.05);alpha=min(1.,alpha+rim*.12);
   }
   gl_FragColor=vec4(c,alpha);
  }`,3)
 water.name='Cam boruda su'
 tube(r,`void main(){
   vec3 n=normalize(vec3(P.xy-axis,0.)),v=normalize(cameraPosition-P);
   float f=pow(1.-clamp(dot(n,v),0.,1.),3.);
   // Et kalınlığı kenarda koyu bir çizgi, dışında parlak bir çizgi bırakır.
   float wall=smoothstep(.62,.8,1.-dot(n,v))*(1.-smoothstep(.86,.97,1.-dot(n,v)));
   vec3 hl=vec3(0.);
   vec3 a=normalize(vec3(8.88,2.24,-18.95)-P),b=normalize(vec3(9.04,2.19,-15.35)-P),c=normalize(vec3(7.25,2.45,-16.32)-P);
   hl+=vec3(1.,.6,.26)*pow(max(0.,dot(n,normalize(a+v))),240.)*.9;
   hl+=vec3(.3,.8,1.)*pow(max(0.,dot(n,normalize(b+v))),240.)*.9;
   hl+=vec3(1.,.72,.4)*pow(max(0.,dot(n,normalize(c+v))),320.)*1.8;
   float dust=.5+.5*hash(floor(P*vec3(300.,300.,90.)));
   float lime=smoothstep(.35,-.9,n.y)*(.4+.6*smoothstep(.2,.9,sin(P.z*9.)*sin(P.z*3.7+1.)));
   vec3 l=lit(P);
   gl_FragColor=vec4(hl+l*(f*.24+.014*dust+lime*.03),wall*.42+f*.2+lime*.1);
  }`,4).name='Cam boru'
 return (dt,flow,fill)=>{
  const u=uniforms
  u.flow.value=T.MathUtils.damp(u.flow.value,Math.min(1,flow),1.8,dt)
  u.fill.value=T.MathUtils.damp(u.fill.value,fill,2.4,dt)
  u.phase.value=(u.phase.value+dt*1.05*u.flow.value)%200
 }
}
