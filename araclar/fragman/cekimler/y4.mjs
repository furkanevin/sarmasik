import {ac} from './y0.mjs'
// Tutsaklık: bağlı uyanış, omzunun üstünden bakış, dışarıdan kilitlenen kapı
export default async function(c){
 const g=await ac(c,'#isikli')
 await g.js(()=>{G.clock(1912);window.C=oyun.captive;G.torch.toggle(false);sahne([7.4,-6.4,0],[7.4,-8.2,0],'dur');C.begin()});await g.run(.4)
 await g.shot('35-uyanis',16,(a,k)=>{const F=2.827;return t=>{k.look(t<2.2?[[0,-2.2,F+.35,-7.0,2.2]]:t<9?[[0,-2.7,F+1.35,-7.2,2.6]]:[[0,-2.74,F+1.5,-7.2,3]]);k.fov(k.mix(70,44,k.ease((t-1.5)/8)));k.shake(t<3?1.6:.9)}})
 const s=await g.js(()=>C.durum)
 // İpi oyunun kendi yoluyla çözer; bu kısım çekilmez.
 await g.js(()=>{window.surt=()=>{const d=C.durum;d.pose==='bagli'&&d.rope<1&&!d.watched&&!d.tight?G.keys.add('KeyE'):G.keys.delete('KeyE');return d}})
 for(let i=0;i<400&&(await g.js(()=>surt())).rope<1;i++)await g.run(.15);await g.js(()=>G.keys.delete('KeyE'))
 await g.shot('36-kilit',11,(a,k)=>{const F=2.827;return t=>{const m=G.scene.getObjectByName?.('Bahçıvan'),p=m?.visible?m.position:null;k.look(p&&t<7.5?[[0,p.x,F+1.45,p.z,4]]:[[0,-2.84,F+1.2,-5.2,3]]);k.fov(k.mix(56,42,k.ease(t/6)));k.shake(.9)}})
 return [s,await g.js(()=>C.durum)]
}
