// Yaralıyken yakalanınca oyun biter: bant ilk kareye kadar geri sarar ve her şey sıfırdan başlar.
// Kareleri kayit.js saklar, görüntüyü o çizer. Oyunun saatiyle işler, duraklatınca bekler.
const WAIT=2.6,LEN=3.2,PAUSE=.4
export function rewinder({kayit,sound}){
 const view=document.createElement('canvas');view.id='geri';view.width=768;view.height=480
 view.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:3;display:none;pointer-events:none';document.body.append(view)
 const x=view.getContext('2d'),two=v=>String(Math.floor(v)).padStart(2,'0')
 let t=-1,length=0,done=null
 return {
  get active(){return t>=0},
  // Önce ekrandaki söz okunur, sonra bant döner.
  start(end){if(t>=0)return;t=0;length=kayit.now;done=end},
  update(dt,comfort){
   if(t<0||!dt)return
   const was=t;t+=dt;const s=t-WAIT
   if(s<0)return
   if(was<WAIT){view.style.display='block';sound.at('kaset-gecis',null,{volume:.8});sound.sfx('kaset-sar')}
   if(was<WAIT+1.6&&s>=1.6)sound.sfx('kaset-sar')
   const q=Math.min(1,s/LEN),at=.3*q+.7*q*q,left=length*(1-at)
   kayit.draw(x,at,{shake:comfort?.12:1,label:'◄◄ GERİ',stamp:two(left/60)+':'+two(left%60)})
   if(s<LEN+PAUSE)return
   t=-1;done?.()
  }}
}
