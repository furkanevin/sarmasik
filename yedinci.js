import * as sound from './sound.js'

// Yedinci kişinin izleri. 1957'de o gece evde olmayan çocuk oyuncunun kendisidir. Bunu kimse açıkça
// söylemez: ablasının mektubu (B4), kendi eliyle yazılmış 1994 notu (B6) ve Bahçıvan'ın onu tanıması
// aynı yeri gösterir. Kâğıtların kendisi izler.js'te; burada sesleri ve sözleri vardır.
const LETTER=[
 [0,'Sevgili kardeşim. Dün akşam radyoda bizim şarkımız çaldı.',5600],
 [4.2,'Annem her zamanki gibi sana da çay koydu. Kimse fincanı kaldırmaya kıyamadı.',5000],
 [9.8,'Bu yaz eve gel.',3600]
]
// Sonradan bulunan cümle ayrı kayıttır: ilk kayıt bu saniyede, sessizliğin içinde bekler.
const BREAK=9.15,ADDED=['olay-mektup-2','Annem halamla konuştu.',2.5]
const KNOWS=[['bahce-yedi-1','Altısını buldum. Biri evde yoktu.'],['bahce-yedi-2','Yine geldin. Büyümüşsün.']]

export function seventh({held,moving,say,hint,P,toy,gardener,izler}){
 const {mektup,not94}=izler.items,table=izler.table
 let voice=null,extra=null,wait=-1,told=false,line=-1,t=0,last=0,noteAt=-1,said=0,quiet=0,at=0,state=''
 // B4: mektup elde okunurken ablanın sesi okur; uzaklaşınca susar.
 mektup.read=()=>{hush();line=0;t=-.35;told=false;wait=-1}
 const near=()=>Math.hypot(P.x-table[0],P.z-table[2])
 function hush(){voice?.stop();extra?.stop();voice=extra=null;line=-1}
 function letter(dt){
  if(wait>=0){
   wait+=dt;if(extra?!extra.done&&wait<6:wait<ADDED[2])return
   extra=null;wait=-1;voice?.play()
  }
  const was=t;t+=dt
  if(was<0&&t>=0)voice=sound.voice('olay-mektup',{pos:[table[0],1.15,table[2]],volume:.95,near:1.9})
  if(!told&&t>=BREAK){told=true;wait=0;voice?.pause();extra=sound.voice(ADDED[0],{pos:[table[0],1.15,table[2]],volume:.95,near:1.9});say('“'+ADDED[1]+'”',2600);return}
  if(line<LETTER.length&&t>=LETTER[line][0]){const [,text,ms]=LETTER[line++];say('“'+text+'”',ms)}
  if(t>LETTER.at(-1)[0]+3.6||near()>5.5)hush()
 }
 // Bahçıvan, oyuncu atı hatırladıktan sonra konuşur: yakında gezinirken, başka söz yokken.
 function knows(dt){
  const now=gardener.state;if(now!==state){state=now;at=0}
  at+=dt;quiet-=dt
  if(voice){if(voice.done)voice=null;else{const me=gardener.me;voice.move([me.x,1.62,me.z])}return}
  if(said>=KNOWS.length||!toy.known||quiet>0||P.up||hint.textContent||held.holding||gardener.near>7||at<3.5||!['devriye','arama'].includes(now))return
  const [name,text]=KNOWS[said++],me=gardener.me;quiet=45
  voice=sound.voice(name,{pos:[me.x,1.62,me.z],volume:1,near:2.3,muffle:gardener.near<4?0:1100});say('“'+text+'”',3800)
 }
 // Oyunun saatiyle ilerler; oda değişince P.time başa döner.
 moving.push({tick(){
  const dt=Math.min(.1,Math.max(0,P.time-last));last=P.time;if(!dt)return false
  if(not94.held){const was=noteAt;noteAt=Math.max(0,noteAt)+dt;if(was<4.6&&noteAt>=4.6&&toy.known)say('Bu el yazısı… atın altındakiyle aynı. Benim.',4200)}else noteAt=-1
  if(line>=0)letter(dt);else knows(dt)
  return false
 }})
 return {note:izler.note,table,get reading(){return line>=0},get said(){return said}}
}
