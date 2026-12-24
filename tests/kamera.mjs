// Göğüs kamerası ve el (bodycam.js, torch.js, defense.js): node tests/kamera.mjs [bölüm]
import assert from 'node:assert/strict'
import {open} from './ortak.mjs'
const only=process.argv[2]&&new RegExp(process.argv[2])
const g=await open({width:1280,height:720,dir:'tmp/kamera'}),{js,run,shot}=g
const move=(dx,dy=0)=>js(([dx,dy])=>window.dispatchEvent(new MouseEvent('mousemove',{movementX:dx,movementY:dy})),[dx,dy])
// Bakışa göre açılar (derece): kamera, hüzme, eldeki şişe ya da tabanca
const S=()=>js(()=>{
 const T=G.T,w=a=>Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI,y=v=>Math.atan2(-v.x,-v.z),d=G.cam.getWorldDirection(new T.Vector3()),l=G.torch.light.target.position.clone().sub(G.torch.light.position)
 const root=G.layout.arms.held.sise.parent,e=new T.Vector3().copy(root.position).sub(G.cam.position)
 return {kamera:w(y(d)-G.pos.yaw),fener:w(y(l)-G.pos.yaw),el:w(y(e)-G.pos.yaw),egim:Math.asin(d.y)*180/Math.PI}
})
const sections={
 // Kamera fareyi doğrudan izler; fener hafif geriden gelir, durunca yetişir.
 async fener(){
  await js(()=>G.at(7.4,-11,0,-.05));await run(1.5);const bas=await S();let cam=0,geri=0
  for(let i=0;i<6;i++){await move(-85);await run(1/30);const s=await S();cam=Math.max(cam,Math.abs(s.kamera));geri=Math.max(geri,Math.abs(s.fener-bas.fener))}
  assert.ok(cam<4.5,'Kamera fareyi geriden izliyor '+cam);assert.ok(geri>5&&geri<25,'Fener savrulmuyor ya da kopuyor '+geri)
  await run(1);const s=await S();assert.ok(Math.abs(s.fener-bas.fener)<1.5,'Fener yetişmedi '+s.fener);await move(0,3000);await run(.6);assert.ok((await S()).egim<-75,'Aşağı bakış kısıtlı');console.log('fener: dönüşte en çok',geri.toFixed(1)+'° geride, sonra yerinde')
 },
 // Şişe fener gibi süzülür; tabanca nişangâhta ortadadır.
 async eldeki(){
  await js(()=>{G.at(7.4,-11,0,-.05);oyun.arms.give('sise')});await run(1.5);const bas=(await S()).el;let most=0;for(let i=0;i<6;i++){await move(-85);await run(1/30);most=Math.max(most,Math.abs((await S()).el-bas))}
  await run(1.2);const s=(await S()).el;assert.ok(most>2,'Şişe kameraya çakılı '+most);assert.ok(Math.abs(s-bas)<1.5,'Şişe yetişmedi '+(s-bas));await shot('sise');await js(()=>oyun.arms.drop());await run(.5)
  await js(()=>oyun.arms.give('tabanca'));await run(1);await js(()=>G.zoom(true));await run(.9);const a=await S();await shot('nisangah');assert.ok(Math.abs(a.kamera)<1,'Nişangâh kaydı '+a.kamera);await js(()=>G.zoom(false));await run(.5);console.log('eldeki: şişe dönüşte',most.toFixed(1)+'° geride')
 },
 // Seken ışık: fener yanarken vardır, sönünce yoktur. Hareket sesi yoktur.
 async sekme(){
  await js(()=>G.at(1.2,-7.2,.2,-.1));await run(1);const on=await js(()=>G.torch.back.intensity);assert.ok(on>2,'Seken ışık yok');await js(()=>G.torch.toggle(false));await run(.6);assert.ok(await js(()=>G.torch.back.intensity)<.01,'Fener kapalı, ışık sekiyor');await js(()=>G.torch.toggle(true));await run(.4)
  await js(()=>{G.sound.heard.length=0});for(let i=0;i<10;i++){await move(i%2?200:-200);await run(.1)}assert.deepEqual(await js(()=>G.sound.heard),[],'Bakınca ses çıkıyor');console.log('sekme: güç',on.toFixed(1)+', bakınca ses yok')
 }
}
try{
 await js(()=>{G.start();G.events.enabled=false;oyun.bahce.enabled=false;G.torch.toggle(true)});await run(26,{dt:1/15})
 for(const [name,fn] of Object.entries(sections))if(!only||only.test(name))await fn()
 assert.deepEqual(g.errors,[]);console.log('kamera tamam')
}finally{await g.close()}
