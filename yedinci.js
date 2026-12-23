import * as T from 'three'
import {ROOMS} from './layout.js'
import {scrawl} from './toy-horse.js'
import * as sound from './sound.js'

// Yedinci kişinin izleri. 1957'de o gece evde olmayan çocuk oyuncunun kendisidir; ev fotoğraf
// tamamlanana dek onu geri çağırır. Bunu kimse açıkça söylemez: ablasının mektubu (B4), kendi
// eliyle yazılmış 1994 notu (B6) ve Bahçıvan'ın onu tanıması aynı yeri gösterir. Hiçbiri zorunlu değil.
// Odanın ortasına göre konum; ikiz odalar yerel planla birlikte döner.
function world(id,u,y,v){
 const r=ROOMS[id],a=r.rot||0,c=Math.cos(a),s=Math.sin(a)
 return [(r.x[0]+r.x[1])/2+u*c+v*s,y,(r.z[0]+r.z[1])/2+v*c-u*s]
}
const LETTER=[
 [0,'Sevgili kardeşim. Dün akşam radyoda bizim şarkımız çaldı.'],
 [4.2,'Annem her zamanki gibi sana da çay koydu. Kimse fincanı kaldırmaya kıyamadı.'],
 [9.8,'Bu yaz eve gel.']
]
const KNOWS=[['bahce-yedi-1','Altısını buldum. Biri evde yoktu.'],['bahce-yedi-2','Yine geldin. Büyümüşsün.']]

function paper(){
 const W=.142,H=.098,c=document.createElement('canvas');c.width=852;c.height=588
 const x=c.getContext('2d');let n=94;const r=()=>(n=n*16807%2147483647)/2147483647
 x.fillStyle='#d9d3bd';x.fillRect(0,0,852,588)
 x.strokeStyle='#6f8fa03c';x.lineWidth=2;for(let y=70;y<588;y+=46){x.beginPath();x.moveTo(0,y);x.lineTo(852,y+2);x.stroke()}
 x.strokeStyle='#a8483a48';x.beginPath();x.moveTo(74,0);x.lineTo(74,588);x.stroke()
 for(let i=0;i<700;i++){x.fillStyle=i%3?'#5b45261a':'#ffffff20';x.beginPath();x.arc(r()*852,r()*588,1+r()**4*20,0,7);x.fill()}
 // Televizyonun üstünde kalmış bardağın halkası
 x.strokeStyle='#7a552626';x.lineWidth=9;x.beginPath();x.arc(690,470,92,.4,5.6);x.stroke()
 x.strokeStyle=x.fillStyle='#23263af0';scrawl(x,'YİNE GELDİM',112,112,74,r,7)
 x.font='46px "Segoe Print","Bradley Hand",Georgia';x.save();x.rotate(-.012)
 x.fillText('Altısı da burada.',108,322);x.fillText('Atımı bulamadım.',108,400);x.font='34px "Segoe Print","Bradley Hand",Georgia';x.fillText('17 Kasım 94',112,508);x.restore()
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 // Ortadan katlanıp açılmış, üst kenarı defterden yırtılmış.
 const g=new T.PlaneGeometry(W,H,48,24),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const u=2*p.getX(i)/W,v=2*p.getY(i)/H;if(v>.99)p.setY(i,p.getY(i)-r()*.0022)
  p.setZ(i,.0045*Math.abs(u)**1.4+.0016*v*v)
 }
 g.rotateX(-Math.PI/2);g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshStandardMaterial({map,color:0xcbc0a6,roughness:.95,side:T.DoubleSide}));m.receiveShadow=true;m.name='1994 notu'
 return m
}

export function seventh({scene,act,held,moving,proxy,say,sfx,hint,P,toy,gardener}){
 const box=([x,y,z],w,h,d)=>proxy(scene,[x-w/2,x+w/2,y-h/2,y+h/2,z-d/2,z+d/2])
 let voice=null,line=-1,t=0,last=0,noteAt=-1,said=0,quiet=0,at=0,state=''
 // B4: sehpadaki mektup. Ses ablanındır; uzaklaşınca susar.
 const table=world('B4',-1.58,.5,-.33)
 act.add({targets:[box(table,.26,.05,.32)],enabled:()=>line<0,label:()=>'Mektubu oku',use(){
  sfx('page');line=0;t=-.35;voice=null}})
 // B6: “KASIM 94” kasetinin üstündeki not
 const note=paper(),spot=world('B6',-3.13,.7785,-.418)
 note.position.set(...spot);note.rotation.y=Math.PI/2+ROOMS.B6.rot+.12;scene.add(note)
 act.add({targets:[box(spot,.13,.035,.17)],enabled:()=>!held.holding,label:()=>'Notu oku',use(){
  held.pick(note,{base:new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2),distance:.24,
   onStart(){sfx('page');noteAt=0;say('Kasetlerin üstüne bırakılmış bir not. Kasım 94.',3000)},onEnd(){sfx('page');noteAt=-1}})}})
 const near=()=>Math.hypot(P.x-table[0],P.z-table[2])
 function letter(dt){
  const was=t;t+=dt
  if(was<0&&t>=0)voice=sound.voice('olay-mektup',{pos:[table[0],1.15,table[2]],volume:.95,near:1.9})
  if(line<LETTER.length&&t>=LETTER[line][0])say('“'+LETTER[line++][1]+'”',line===LETTER.length?3600:5600)
  if(t>LETTER.at(-1)[0]+3.6||near()>5.5){voice?.stop();voice=null;line=-1}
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
  if(noteAt>=0){const was=noteAt;noteAt+=dt;if(was<3.6&&noteAt>=3.6&&toy.known)say('Bu el yazısı… atın altındakiyle aynı. Benim.',4200)}
  if(line>=0)letter(dt);else knows(dt)
  return false
 }})
 return {note,table,get reading(){return line>=0},get said(){return said}}
}
