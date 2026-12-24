// Kayıt açılınca telefonun hoparlöründen çalan sesli mesaj. Sevecen bir kadın sesi; kendini
// tanıtmaz. Oyuncu o sırada yürüyebilir. Kayıt yoksa aynı sürede yalnız yazısı geçer.
const LINES=[[0,'Filizim, benim.'],[1.48,'Kapıyı senin için açık bıraktım.'],[3.49,'Konsolun sağ çekmecesinde bir fotoğraf var.'],[6.21,'Onu al, hemen dön.'],[7.73,'Kimseye de söyleme, olur mu?'],[9.36,'Boşuna üzülmesinler.']]
export function greeting({sound,calls}){
 let t=-1e9,voice=null,active=false,heard=false
 function stop(){if(!active)return;active=false;voice?.stop();voice=null}
 return {
  get active(){return active},get heard(){return heard},stop,
  start(){if(heard)return;heard=active=true;t=-1.5},
  update(dt){
   if(!active||!dt)return
   if(calls.active){stop();return}
   const was=t;t+=dt
   if(was<-.35&&t>=-.35)sound.at('line',null,{volume:.5})
   if(was<0&&t>=0)voice=sound.voice('olay-mesaj',{volume:.9,ad:'Sesli mesaj',satir:LINES})
   if(voice?.done){active=false;voice=null}
  }}
}
