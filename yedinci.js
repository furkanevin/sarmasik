import * as sound from './sound.js'
import {soz} from './soz.js'

// Yedinci kişinin izleri. 1957'de o gece evde olmayan çocuk oyuncunun kendisidir. Bunu kimse açıkça
// söylemez: ablasının mektubu (B4), kendi eliyle yazılmış 1994 notu (B6) ve Bahçıvan'ın onu tanıması
// aynı yeri gösterir. Kâğıtların kendisi izler.js'te; burada sesleri ve sözleri vardır.
// Sonradan bulunan cümle ayrı kayıttır: ilk kayıt 9,15. saniyede, sessizliğin içinde bölünür.
const LETTER=[
 {kayit:'olay-mektup',son:9.15,satir:[[0,'Sevgili kardeşim. Dün akşam radyoda bizim şarkımız çaldı.'],[4.2,'Annem her zamanki gibi sana da çay koydu. Kimse fincanı kaldırmaya kıyamadı.']]},
 {kayit:'olay-mektup-2',satir:'Annem halamla konuştu.'},
 {kayit:'olay-mektup',bas:9.2,satir:[[9.8,'Bu yaz eve gel.']]}
]
const KNOWS=[['bahce-yedi-1','Altısını buldum. Biri evde yoktu.'],['bahce-yedi-2','Yine geldin. Büyümüşsün.']]

export function seventh({held,moving,say,hint,P,toy,gardener,izler}){
 const {mektup,not94}=izler.items,table=izler.table
 let voice=null,letter=null,last=0,noteAt=-1,said=0,quiet=0,at=0,state=''
 // B4: mektup elde okunurken ablanın sesi okur; uzaklaşınca susar.
 const near=()=>Math.hypot(P.x-table[0],P.z-table[2])
 mektup.read=()=>{letter?.stop();letter=sound.voice(LETTER,{rol:'mektup',ad:'Mektup',gecik:.35,pos:[table[0],1.15,table[2]],volume:.95,near:1.9})}
 // Bahçıvan, oyuncu atı hatırladıktan sonra konuşur: yakında gezinirken, başka söz yokken.
 function knows(dt){
  const now=gardener.state;if(now!==state){state=now;at=0}
  at+=dt;quiet-=dt
  // Bölünen cümle söylenmiş sayılmaz.
  if(voice){if(voice.done){if(voice.dropped){said--;quiet=12}voice=null}return}
  if(said>=KNOWS.length||!toy.known||quiet>0||P.up||hint.textContent||held.holding||gardener.near>7||at<3.5||!['devriye','arama'].includes(now)||!soz.free('bahce'))return
  const [name,satir]=KNOWS[said++],me=gardener.me;quiet=45
  voice=sound.voice(name,{pos:()=>[me.x,1.62,me.z],volume:1,near:2.3,muffle:gardener.near<4?0:1100,ad:'Bahçıvan',satir})
 }
 // Oyunun saatiyle ilerler; oda değişince P.time başa döner.
 moving.push({tick(){
  const dt=Math.min(.1,Math.max(0,P.time-last));last=P.time;if(!dt)return false
  if(not94.held){const was=noteAt;noteAt=Math.max(0,noteAt)+dt;if(was<4.6&&noteAt>=4.6&&toy.known)say('Bu el yazısı… atın altındakiyle aynı. Benim.',4200)}else noteAt=-1
  if(letter){if(near()>5.5)letter.stop();if(letter.done)letter=null}
  if(!letter)knows(dt)
  return false
 }})
 return {note:izler.note,table,get reading(){return !!letter},get said(){return said}}
}
