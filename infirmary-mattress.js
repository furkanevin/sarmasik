// Revir karyolasının şiltesi. Kumaş benzetimi (tests/revir-kumas.mjs) ile oyundaki model
// aynı yüzeyi kullanır; çarşaf ve battaniye bu çukurlara oturur.
// Yatağın yerel ekseni: x boyunca (baş +x), z duvardan odaya.
export const BED={x:.955,z0:.27,z1:1.12,low:.402,top:.512}
const hill=(a,b)=>Math.exp(-a*a-b*b)
// Az önce kalkmış gövdenin izi: omuz, kalça, bacaklar.
export function bodyPrint(x,z){
 const v=z-(BED.z0+BED.z1)/2
 return .021*hill((x-.33)/.2,(v-.01)/.2)+.034*hill((x+.09)/.19,(v-.02)/.19)
  +.012*hill((x+.5)/.25,(v-.1)/.07)+.012*hill((x+.52)/.25,(v+.07)/.07)
}
// Eskimiş yaylar ortada zaten çökmüş.
export const mattressTop=(x,z)=>BED.top-.036*hill(x/.82,(z-(BED.z0+BED.z1)/2)/.34)-bodyPrint(x,z)
