// Tutsaklık: ilk yakalanışta oyuncu Bahçıvan'ın üst kattaki odasında bağlı uyanır.
// Şimdilik yalnız bağlantı yeri: oyuncu sahanlıkta uyanır, Bahçıvan B1'den devriyeye döner.
//  up: oyuncu üst kattaki odada (altındaki B1 ile aynı x,z). bound: bağlı, yürüyemez.
//  clear(a,b): odada yürünebilir mi. height: ayağının bastığı yükseklik.
export function captivity(g){
 let up=false,bound=false
 return {
  get up(){return up},get bound(){return bound},height:2.827,clear:()=>false,
  begin(){
   const body=g.gardener.custody()
   body.visible=false
   g.pose(-2.8,-4.1,Math.PI)
   g.gardener.free({at:[0,-8],yaw:Math.PI,route:[[-7.4,-9]]})
  },
  update(dt){}
 }
}
