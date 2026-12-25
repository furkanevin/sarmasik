import {MathUtils as M,Vector3} from 'three'

const nokta=h=>typeof h==='function'?h():h
const fark=a=>Math.atan2(Math.sin(a),Math.cos(a))

// Kritik sönümlü yayın kapalı çözümü. Hedef yer değiştirirse eski hız onu aşmasın.
function yay(hata,hiz,w,d){
 const e=Math.exp(-w*d),k=hiz-w*hata
 const adim=hata+(k*d-hata)*e
 if(adim*hata<=0)return [0,0]
 if(Math.abs(adim)>=Math.abs(hata))return [hata,0]
 return [adim,(hiz-w*k*d)*e]
}

// engelli: kamera karışmaz. tehlike: sahnenin kendisi de bozulur.
export function otoBakis(cam,engelli,konfor,tehlike=engelli){
 const p=new Vector3()
 let an=null,pay=0
 function kadraj(hedef){
  const v=nokta(hedef)
  if(!v)return false
  p.fromArray(v).project(cam)
  return p.z>=-1&&p.z<=1&&Math.abs(p.x)<=1&&Math.abs(p.y)<=1
 }
 function birak(hemen=false){
  an=null
  if(hemen)pay=0
 }
 // boy: hedefin kadrajda kaplayacağı yükseklik (m). Uzaktaki küçük şeye kamera yakınlaşır.
 function don(hedef,{sure=.85,guc=1,tut=.8,indir=false,boy=0}={}){
  // Kartlara iniş, camdaki bakışın devamı. Uzaktan ikisi de aynı karede.
  if(engelli()||!nokta(hedef)||!indir&&!boy&&kadraj(hedef))return false
  sure=M.clamp(sure,.6,1)*(konfor()?1.28:1)
  an={hedef,boy,fov:null,sure,guc:M.clamp(guc,.1,1),son:sure+M.clamp(tut,0,12),t:0,y:0,x:0}
  return true
 }
 function update(dt,b){
  if(!an&&!pay)return
  if(engelli()){birak(true);return}
  if(!an){pay=Math.max(0,pay-dt/.4);return}
  const a=an,v=nokta(a.hedef)
  if(!v){birak();return}
  const dx=b.x-v[0],dz=b.z-v[2],dy=v[1]-cam.position.y
  const yaw=fark(Math.atan2(dx,dz)-b.yaw),pitch=M.clamp(Math.atan2(dy,Math.hypot(dx,dz)),-1.42,1.41)-b.pitch
  // İlk anda yayı yavaşça yükle, sonrasında hedef yürürse izlemeyi sürdür.
  const d=dt*M.smoothstep(a.t+dt*.5,0,a.sure*.26),w=8.8*a.guc/a.sure
  const [y,vy]=yay(yaw,a.y,w,d),[x,vx]=yay(pitch,a.x,w,d)
  b.yaw+=y;b.pitch+=x;a.y=vy;a.x=vx;a.t+=dt
  if(a.boy&&a.t>a.sure*.45)a.fov=M.clamp(M.radToDeg(2*Math.atan(a.boy/2/Math.hypot(dx,dy,dz))),konfor()?30:15,79)
  pay=Math.max(pay,M.smoothstep(a.t,0,.18))
  if(a.t>=a.son)birak()
 }
 return {don,birak,update,kadraj,get engelli(){return engelli()},get tehlike(){return tehlike()},get etkin(){return !!an},get fov(){return an?.fov??null},
  get fare(){return 1-.75*pay},get yuru(){return 1-.6*pay}}
}
