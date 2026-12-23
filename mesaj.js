// Kayıt açılınca telefonun hoparlöründen çalan sesli mesaj. Sevecen bir kadın sesi; kendini
// tanıtmaz. Oyuncu o sırada yürüyebilir. Kayıt yoksa aynı sürede yalnız yazısı geçer.
const LINES=[[0,'Filizim, benim.'],[1.48,'Kapıyı senin için açık bıraktım.'],[3.49,'Konsolun sağ çekmecesinde bir fotoğraf var.'],[6.21,'Onu al, hemen dön.'],[7.73,'Kimseye de söyleme, olur mu?'],[9.36,'Boşuna üzülmesinler.']]
const LENGTH=11.6
export function greeting({sound,calls}){
 const caption=document.querySelector('#call');let t=-1e9,line=0,voice=null,active=false,heard=false
 function stop(){
  if(!active)return
  active=false;voice?.stop();voice=null
  if(!calls.active){caption.hidden=true;caption.textContent=''}
 }
 return {
  get active(){return active},get heard(){return heard},stop,
  start(){if(heard)return;heard=active=true;t=-1.5;line=0},
  update(dt){
   if(!active||!dt)return
   if(calls.active){stop();return}
   const was=t;t+=dt
   if(was<-.35&&t>=-.35)sound.at('line',null,{volume:.5})
   if(was<0&&t>=0)voice=sound.voice('olay-mesaj',{volume:.9})
   while(line<LINES.length&&t>=LINES[line][0]){caption.hidden=false;caption.textContent='Sesli mesaj  ·  '+LINES[line++][1]}
   if(t>LENGTH)stop()
  }}
}
