import * as T from 'three'

// B1 masasındaki güvenlik monitörü. “KAMERA 01” gerçek odayı oyuncunun arkasından çeker:
// düşük çözünürlük, saniyede altı kare, yalnız bakılırken. Kişiler kasetteki kesme
// baskılardır ve yalnız bu kameranın katmanında durur: dönüp bakınca oda boştur.
const LAYER=20,W=384,H=218
export function cutouts(){
 const atlas=new T.Texture();atlas.generateMipmaps=false;atlas.minFilter=T.LinearFilter
 new T.ImageLoader().load(window.embedded?.['kaset.jpg']||'/kaset.jpg',i=>{atlas.image=i;atlas.needsUpdate=true})
 // who 0..5 aile, 6 oyuncu; back 1 arkadan
 return (height,{dark=false}={})=>{
  const uniforms={atlas:{value:atlas},who:{value:0},back:{value:0},tone:{value:.5},alpha:{value:1},from:{value:0}}
  const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:!dark,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 v;uniform sampler2D atlas;uniform float who,back,tone,alpha,from;
    void main(){
     if(v.y<from)discard;
     vec2 p=vec2(clamp(v.x,.01,.99)-.5,v.y);
     float s=texture2D(atlas,vec2((2.*back+(who+.5+p.x)/3.5)/4.,1.-(3.-(6.+468.*p.y)/480.)/4.)).r;
     float cut=smoothstep(.055,.13,s),g=pow(max(0.,(s-.135)/.865),1.9);
     ${dark?'gl_FragColor=vec4(vec3(.004,.007,.009)+tone*g,cut*alpha);':
     'if(cut<.4)discard;gl_FragColor=vec4(vec3(1.,.97,.9)*(.012+g)*tone,1.);'}
    }`})
  m.userData.mains=false
  const mesh=new T.Mesh(new T.PlaneGeometry(height*.391,height).translate(0,height/2,0),m)
  mesh.frustumCulled=false;mesh.visible=false;mesh.castShadow=false
  return {mesh,uniforms,put(who,back,x,z,eye,tone=.5){
   uniforms.who.value=who;uniforms.back.value=back;uniforms.tone.value=tone
   mesh.position.set(x,0,z);mesh.rotation.y=Math.atan2(eye.x-x,eye.z-z);mesh.visible=true}}
 }
}
export function monitor(scene,device,cut){
 const {screen,overlay}=device,home={map:screen.map,power:screen.emissiveIntensity,color:screen.emissive.clone()}
 const cam=new T.PerspectiveCamera(47,W/H,.1,14);cam.layers.enable(LAYER)
 cam.position.set(-.25,2.36,-8.15);cam.lookAt(2.2,1.02,-10.45);cam.updateMatrixWorld()
 const raw=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType}),out=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,depthBuffer:false})
 const card=document.createElement('canvas');card.width=W;card.height=H
 const pen=card.getContext('2d'),text=new T.CanvasTexture(card);text.colorSpace=T.NoColorSpace;text.generateMipmaps=false;text.minFilter=T.LinearFilter
 const u={image:{value:raw.texture},text:{value:text},clock:{value:0},glitch:{value:0},lost:{value:0}}
 const pass=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 v;uniform sampler2D image,text;uniform float clock,glitch,lost;
   float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   void main(){
    float line=floor(v.y*${H}.),band=smoothstep(.55,1.,hash(vec2(floor(v.y*14.),floor(clock*6.))));
    vec2 p=v;p.x+=glitch*band*(.09*hash(vec2(line,clock))-.03)+.0012*sin(line*.7+clock*9.);
    p.y=fract(p.y+glitch*glitch*.22*step(.5,hash(vec2(floor(clock*3.),3.))));
    vec3 c=texture2D(image,p).rgb;
    float y=dot(c,vec3(.3,.55,.15))*1.15;y=y/(y+.42);
    // Gece görüşü yakındaki yüzeyi ağartır, köşeler söner.
    y*=1.-.55*dot(v-.5,v-.5)*2.;
    y+=.05*(hash(gl_FragCoord.xy+clock*61.)-.5);
    y=mix(y,hash(gl_FragCoord.xy*.5+clock*91.)*.5,max(lost,glitch*band*.7));
    y*=.86+.14*step(.5,fract(line*.5));
    vec4 t=texture2D(text,v);
    gl_FragColor=vec4(mix(vec3(.6,1.,.86)*y,vec3(.75,.92,.86),t.a*(1.-lost)),1.);
   }`}))
 quad.frustumCulled=false;pass.add(quad)
 const you=cut(1.79),them=cut(1.8);for(const c of [you,them]){c.mesh.layers.set(LAYER);scene.add(c.mesh)}
 let live=false,tick=0,drawn=0
 function stamp(seconds){
  const s=Math.floor(seconds);if(s===drawn)return;drawn=s
  pen.clearRect(0,0,W,H);pen.fillStyle='#fff';pen.font='bold 13px Consolas,monospace'
  const d=new Date(Date.UTC(2000,0,1,3,7,(12+s)));pen.fillText('KAMERA 01  SALON',12,20)
  pen.textAlign='right';pen.fillText(d.toISOString().slice(11,19),W-12,20);pen.textAlign='left';text.needsUpdate=true
 }
 return {uniforms:u,them,you,cam,get live(){return live},
  // Oyuncunun sırtının kameraya göre yanında bir yer: d kameraya doğru, s sağa
  beside(player,d,s){const x=cam.position.x-player.x,z=cam.position.z-player.z,l=Math.hypot(x,z);return [player.x+x/l*d+z/l*s,player.z+z/l*d-x/l*s]},
  on(){live=true;tick=0;screen.map=screen.emissiveMap=out.texture;screen.emissive.setHex(0xffffff);screen.emissiveIntensity=1.25;overlay.visible=false},
  off(){live=false;screen.map=screen.emissiveMap=home.map;screen.emissive.copy(home.color);screen.emissiveIntensity=home.power;overlay.visible=true
   you.mesh.visible=them.mesh.visible=false;u.lost.value=u.glitch.value=0},
  // renderer: ana kare çizilmeden önce. watched: ekran kadrajda ve oyuncu bakıyor.
  draw(renderer,dt,watched,player,time){
   if(!live||!watched||(tick-=dt)>0)return false
   tick=1/6;u.clock.value=(time*7.3)%97;stamp(time)
   you.put(6,1,player.x,player.z,cam.position,.2)
   const auto=renderer.shadowMap.autoUpdate,need=renderer.shadowMap.needsUpdate,old=renderer.getRenderTarget()
   renderer.shadowMap.autoUpdate=renderer.shadowMap.needsUpdate=false
   const map=screen.map,em=screen.emissiveMap;screen.map=screen.emissiveMap=home.map
   renderer.setRenderTarget(raw);renderer.render(scene,cam)
   screen.map=map;screen.emissiveMap=em
   renderer.setRenderTarget(out);renderer.render(pass,flat);renderer.setRenderTarget(old)
   renderer.shadowMap.autoUpdate=auto;renderer.shadowMap.needsUpdate=need
   return true
  }}
}
