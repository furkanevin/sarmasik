// Yaralıyken yakalanınca kayıt bitmez, geri sarılabilir. Bant son dönüm noktasına döner: elektrik, makas,
// su, kök, kutu ya da anahtar. Çözülenler çözülü kalır; kol hâlâ kanar, iğne geri gelmez.
// Kareleri kayit.js saklar, görüntüyü o çizer. Süre oyunun saatiyle işler, duraklatınca bekler.
const LEN=2.7,PAUSE=.55
export function rewinder({kayit,sound}){
 const view=document.createElement('canvas');view.id='geri';view.width=768;view.height=480
 view.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:3;display:none;pointer-events:none';document.body.append(view)
 const x=view.getContext('2d'),two=v=>String(Math.floor(v)).padStart(2,'0')
 let spot={x:.38,z:3.82,yaw:.024,at:0},steps=0,t=-1,from=0,done=null
 return {
  get active(){return t>=0},get spot(){return spot},
  // state: bulmacaların hâli. Yeni bir şey çözülünce bulunulan yer dönüş noktası olur.
  mark(state,pose,calm){
   const n=[state.power,state.shears,state.pressure===0,state.root,state.unlocked,state.key].filter(Boolean).length
   if(n>steps&&calm){steps=n;spot={...pose,at:kayit.now}}
  },
  start(end){if(t>=0)return;t=0;from=kayit.now;done=end;view.style.display='block';sound.at('kaset-gecis',null,{volume:.8});sound.sfx('kaset-sar')},
  update(dt,comfort){
   if(t<0||!dt)return
   const was=t;t+=dt
   if(was<1.5&&t>=1.5)sound.sfx('kaset-sar')
   const q=Math.min(1,t/LEN),at=q*q*(3-2*q),clock=from+(spot.at-from)*at
   kayit.draw(x,kayit.where(clock),{shake:comfort?.12:1,label:'◄◄ GERİ',stamp:two(clock/60)+':'+two(clock%60)})
   if(t<LEN+PAUSE)return
   t=-1;view.style.display='none';sound.sfx('step');done?.(spot)
  }}
}
