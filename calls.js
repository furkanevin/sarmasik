import {TALKS,choose,recording} from './conversations.js'
import {soz} from './soz.js'
const levels={'ev-1':.78,'ev-2':.58,'ev-3':.91,'ev-4':1,'salon-1':.7,'salon-2':.95,'donus-1':.63,'donus-3':1}
// Duyulan görüşmeler tarayıcıda kalır: oyun yeniden açılınca telefon başa dönmez.
const KEY='sarmasik-telefon'
function recall(){try{return new Map(JSON.parse(localStorage.getItem(KEY)??'[]'))}catch{return new Map()}}
// state: evin o anki hâli (conversations.js'teki koşullar). cue: repliğin ardından odada olan şey.
export function telephone({sfx,state=()=>({}),cue=()=>{},words=soz}){
 const heard=recall(),here=new Set()
 let conversation=null,voice=null
 function stop(){const v=voice;conversation=voice=null;v?.stop()}
 function play(talk){
  here.add(talk.id);heard.set(talk.id,Math.max(0,...heard.values())+1)
  try{localStorage.setItem(KEY,JSON.stringify([...heard]))}catch{}
  conversation=talk;sfx('pick')
  // Karşılık, söz bittikten yarım saniye sonra gelir.
  voice=words.voice(talk.lines.map(([ad,satir,,after],i)=>{
   const kayit=recording(talk,i);return {kayit,ad,satir,volume:levels[kayit]??.85,ara:.45,sonra:after&&(()=>cue(after))}
  }),{rol:'telefon',line:true})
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
  // Son sözden sonra hat kapanır.
  update(dt){if(dt&&conversation&&voice.done){conversation=voice=null;sfx('line')}}
 }
}
