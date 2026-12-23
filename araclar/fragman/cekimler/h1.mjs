export default async function(c){
 const g=c.g
 await g.js(()=>{hepsi(0);G.torch.toggle(false);flas.color.setHex(0xfff0dc);flas.distance=16;flas.decay=1.6;window.__poz=1.15})
 const L=[['dede','egik',[2.7,-15.1],[-.2,-13.6]],['abla','otur',[6.7,-1.1],[6.78,2.18]],['amca','dur',[-6.7,-14.3],[-9.0,-14.7]],['anne','dur',[-7.7,-22.4],[-8.9,-24.3]],['oğlan','dur',[-.7,3.0],[-2.3,2.9]],['kız','dur',[.1,-7.2],[0,-8.5]]]
 for(const [i,a] of L.entries()){
  await g.js(([who,poz,p,q])=>{const h=G.layout.apparitions.get(who);h.pose(poz);h.place(...q,poz==='otur'?Math.PI:Math.atan2(p[0]-q[0],p[1]-q[1]));G.at(...p);const y=poz==='otur'?1.2:{dede:1.62,abla:1.5,amca:1.62,anne:1.45,'oğlan':1.2,'kız':1.02}[who];window.__fov=[50,44,40,36,34,30][['dede','abla','amca','anne','oğlan','kız'].indexOf(who)];G.look(q[0],y,q[1]);h.look(new G.T.Vector3(p[0],1.46,p[1]));h.show(1)},a);await g.run(.6)
  await g.shot('30-say'+(i+1),1.4,([[who,poz,p,q]],k)=>{const f=window.__fov,y0=G.pos;return t=>{k.fov(f);k.gaze(y0.yaw,y0.pitch);k.shake(.7);const m=G.cam.matrixWorld.elements;flas.position.set(m[12]+m[0]*.25+m[4]*.22,m[13]+m[5]*.22,m[14]+m[2]*.25+m[6]*.22)
   const u=t-.1;flas.intensity=u<0?0:u<.05?46:26*Math.exp(-(u-.05)*3.1)}},[a])
  await g.js(w=>{G.layout.apparitions.get(w).hide();flas.intensity=0},a[0])
 }
 await g.js(()=>{window.__poz=undefined;hepsi(1);G.torch.toggle(true)})
}
