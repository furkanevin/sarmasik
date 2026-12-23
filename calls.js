// Önceden üretilmiş replikleri Vite ile çevrimdışı pakete al.
const voices=import.meta.glob('./voices/*.mp3',{eager:true,query:'?inline',import:'default'})
const levels={'ev-1':.78,'ev-2':.58,'ev-3':.91,'ev-4':1,'salon-1':.7,'salon-2':.95,'donus-1':.63,'donus-3':1}
const lines={
 ev:[
  ['Ahize','Alo? Masanın sağındaki ekranda hâlâ sera mı var?'],
  ['Ben','Kimsin? Bu numarayı nereden buldun?'],
  ['Ahize','Sen aradın. Plağı ters çevirdiğin gece.'],
  ['Ahize','Kolonların arasında ışığa güvenme. Fotoğraftakiler peşinden gelecek. Arkanı dönme.']
 ],
 salon:[
  ['Ben','Alo? Biraz önce beni sen mi aradın?'],
  ['Ahize','Burada telefon hiç çalmadı. Sadece iğnenin takıldığını duydum.'],
  ['Ahize','Karşıdaki pikabı görüyor musun? B yüzü hâlâ dönüyor.']
 ],
 donus:[
  ['Ben','Kapıdan çıktım. Beni duyuyor musun?'],
  ['Ahize','Alo? Masanın sağındaki ekranda hâlâ sera mı var?'],
  ['Ben','Bu… benim sesim.']
 ]
}
export function telephone({sfx}){
 const caption=document.querySelector('#call')
 let conversation=null,index=0,left=0,clip=null
 function stop(){
  clip?.pause();clip=null;conversation=null
  caption.hidden=true;caption.textContent=''
 }
 function next(){
  const line=lines[conversation][index++]
  if(!line){sfx('line');stop();return}
  const [speaker,text]=line
  caption.hidden=false;caption.textContent=speaker+'  ·  '+text
  left=Math.max(2.6,text.length*.061+1)
  const key=conversation==='donus'&&index===2?'ev-1':conversation+'-'+index
  const url=voices['./voices/'+key+'.mp3']
  clip=null
  if(url){
   const voice=clip=new Audio(url)
   voice.volume=levels[key]??.85
   voice.play().catch(()=>{if(clip===voice)clip=null})
  }else if(speaker==='Ahize')sfx('line')
 }
 return {
  get active(){return !!conversation},
  answer(name){
   if(conversation){stop();sfx('button');return}
   conversation=name;index=0;sfx('pick');next()
  },
  stop,
  update(dt){
   if(!conversation)return
   if(!dt){clip?.pause();return}
   if(clip?.paused&&!clip.ended&&!clip.error)clip.play().catch(()=>{})
   left-=dt
   if(left<=0&&(!clip||clip.ended||clip.error||left< -45))next()
  }
 }
}
