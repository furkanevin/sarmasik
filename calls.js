import {loudness} from './sound.js'
import {TALKS,choose,recording} from './conversations.js'
// Önceden üretilmiş replikleri Vite ile çevrimdışı pakete al.
const voices=import.meta.glob(['./voices/ev-*.mp3','./voices/salon-*.mp3','./voices/donus-*.mp3','./voices/tel-*.mp3'],{eager:true,query:'?inline',import:'default'})
const levels={'ev-1':.78,'ev-2':.58,'ev-3':.91,'ev-4':1,'salon-1':.7,'salon-2':.95,'donus-1':.63,'donus-3':1}
// Duyulan görüşmeler tarayıcıda kalır: oyun yeniden açılınca telefon başa dönmez.
const KEY='sarmasik-telefon'
function recall(){try{return new Map(JSON.parse(localStorage.getItem(KEY)??'[]'))}catch{return new Map()}}
// state: evin o anki hâli (conversations.js'teki koşullar). cue: repliğin ardından odada olan şey.
export function telephone({sfx,state=()=>({}),cue=()=>{}}){
 const caption=document.querySelector('#call'),heard=recall(),here=new Set()
 let conversation=null,index=0,left=0,gap=0,clip=null
 function stop(){
  clip?.pause();clip=null;conversation=null
  caption.hidden=true;caption.textContent=''
 }
 function next(){
  const last=conversation.lines[index-1]
  if(last?.[3])cue(last[3])
  const line=conversation.lines[index]
  if(!line){sfx('line');stop();return}
  const [speaker,text]=line,key=recording(conversation,index);index++
  caption.hidden=false;caption.textContent=speaker+'  ·  '+text
  left=Math.max(2.6,text.length*.061+1);gap=.45
  const url=voices['./voices/'+key+'.mp3']
  clip=null
  if(url){
   const voice=clip=new Audio(url)
   voice.volume=(levels[key]??.85)*loudness()
   voice.play().catch(()=>{if(clip===voice)clip=null})
  }else if(speaker!=='Ben')sfx('line')
 }
 function play(talk){
  here.add(talk.id);heard.set(talk.id,Math.max(0,...heard.values())+1)
  try{localStorage.setItem(KEY,JSON.stringify([...heard]))}catch{}
  conversation=talk;index=0;sfx('pick');next()
 }
 return {
  get active(){return !!conversation},get talk(){return conversation?.id??null},
  // place: ev ya da salon. Aynı ahize her kalkışta sıradaki görüşmeyi verir.
  answer(place){
   if(conversation){stop();sfx('button');return}
   play(choose(place,state(),heard,here))
  },
  play:id=>{stop();play(TALKS.find(t=>t.id===id))},
  stop,
  update(dt){
   if(!conversation)return
   if(!dt){clip?.pause();return}
   if(clip?.paused&&!clip.ended&&!clip.error)clip.play().catch(()=>{})
   left-=dt
   // Kayıt varsa karşılık, söz bittikten yarım saniye sonra gelir; yoksa yazı okununcaya dek durur.
   if(clip?.ended&&(gap-=dt)<=0||left<=0&&(!clip||clip.error||left< -45))next()
  }
 }
}
