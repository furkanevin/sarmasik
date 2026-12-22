// “KASIM 94” kaseti. Kamera televizyonun üstünde durduğu için kasetteki oda, oyuncunun
// arkasında kalan odadır: kasette kapıda biri varsa oyuncunun da arkasındaki kapıdadır.
// Konumlar salonun yerel koordinatlarında (B2 ve B6 aynı yerel plana sahip), metre.

// Atlas: 640×480 karelerden 4×4 sayfa. Her plaka tek ışıkla çizilir, oranı kasette karışır.
export const TILE=[640,480],COLS=4,ROWS=4,NEAR=.5,FAR=20
export const PLATES={
 // light: ışık → [kare, kazanç]
 salon:{eye:[-2.75,1.5,.24],look:[3.6,.95,.05],fov:76,depth:3,light:{tavan:[0,2],abajur:[1,2],tv:[2,5]}},
 gecit:{eye:[5,1.52,.12],look:[-3,1.08,.2],fov:56,depth:5,light:{tv:[4,5]}},
 esik:{eye:[3,1.5,.1],look:[-3,1.02,.2],fov:66,depth:7,light:{tv:[6,5]}},
 kapi:{eye:[1.9,1.5,.05],look:[9,1.1,0],fov:66,depth:13,light:{el:[12,4]}},
 duvar:{eye:[2.5,1.5,-2.45],look:[2.5,1.5,-3.6],fov:52,light:{el:[14,1.4]}}
}
// Fotoğraftaki sıra ve boylar: fesli adam, çiçekli elbise, takım elbise, başörtüsü, oğlan, kız.
// Yedinci sütun oyuncunun kendisi.
export const TALL=[1.84,1.63,1.79,1.6,1.43,1.24,1.79]
export const YOU=6

const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const ramp=(a,b,s)=>{const t=clamp((s-a)/(b-a));return t*t*(3-2*t)}
// Işığın yavaşça çekilip geri gelmesi. Hiçbir geçiş yarım saniyeden kısa değil.
const dip=(s,at,w=.75,low=.04)=>1-(1-low)*ramp(at-w,at-.12,s)*(1-ramp(at+.12,at+w,s))
const bump=(s,a,b,w=.25)=>ramp(a-w,a,s)*(1-ramp(b,b+w,s))
const mix=(a,b,t)=>a+(b-a)*t
// Oyuncunun gövdesi arkadakini kapatmasın: x derinliğinde, omzunun yanından görünen yer.
function beside([u,w],x,side){
 const a=(w-.24)/Math.max(.6,u+2.75)
 return clamp(.24+(a+.3*(a<-.12?-side:side))*(x+2.75),-2.7,.95)
}

// Altı kişi yan yana dizilir, oyuncunun yeri aralarında boş kalır. Oyuncu kenardaysa sıra
// tek yanına kayar: kimse kadrajdan taşmaz, kimse onun arkasında kalmaz.
const row=[0,0,0,0,0,0]
function lineup(gap,half,right){
 let left=3
 for(const n of [3,2,4,1,5,0,6]){
  if((!n||gap-.62-.5*(n-1)>.54-half)&&(n===6||gap+.62+.5*(5-n)<Math.min(half-.06,right))){left=n;break}
 }
 for(let i=0;i<6;i++)row[i]=i<left?gap-.62-.5*(left-1-i):gap+.62+.5*(i-left)
 return row
}

// f: o karenin durumu. f.warm, f.cold ve f.top plakanın üç ışığı; f.put(kim,x,z,...) bir
// kişiyi odaya koyar. s sahnenin saniyesi, f.you oyuncunun yerel konumu.
export const SCENES=[
 {name:'eski kayıt',len:5.5,osd:'OYNAT ►',
  log:'Kasetin altında eski bir kayıt kalmış: sera. Bank hâlâ yerinde.',
  frame(f,s){
   f.kind='arsiv';f.blue=1-ramp(.9,1.5,s);f.snow=.9*bump(s,1.1,1.6,.5)+.95*ramp(4.6,5.4,s)
   f.zoom=1+.16*ramp(0,7,s);f.glitch=.5*bump(s,1.2,2.2,.5)+.3+.7*ramp(4.2,5.4,s)
  }},
 {name:'birinci gece',len:7.5,stamp:'12 KAS 1994',cap:[1.3,'Birinci gece. Kamera televizyonun üstünde. Odada benden başka kimse yok.',5.2],
  frame(f,s){
   // Kamera televizyonun üstüne bırakılıyor: önce eğik, sonra yerine oturuyor.
   const set=1-ramp(0,1.05,s)
   f.roll=-.16*set;f.aim[1]-=1.1*set;f.eye[1]+=.04*set;f.snow=.8*(1-ramp(0,.6,s))
   f.top=.72;f.warm=.7
   // Kaseti ikinci kez izleyen, kendini ilk geceden beri kapıda bulur.
   if(f.again)f.put(YOU,4.35,.02,{cold:.05,warm:.5,top:.22})
  }},
 {name:'fotoğraf, altı kişi',len:6,stamp:'12 KAS 1994',cap:[.8,'Fotoğrafta altı kişi var. Saydım.',3.4],
  frame(f,s){
   f.wall([2.02+.36*ramp(1.6,6,s),1.62],mix(35,31,ramp(0,6,s)));f.hand=1
   f.torch=[.05*Math.sin(s*1.1),.05*Math.cos(s*.8),.95,1]
  }},
 {name:'ikinci gece',len:9.5,stamp:'13 KAS 1994',
  frame(f,s){
   // Kız kapının ardındaki odada. Abajur geri geldiğinde yok; ikinci bakış hakkı verilmez.
   f.warm=.92*dip(s,6.4,1.1);f.top=.035
   if(s<6.4)f.put(5,5.7,.08,{warm:.04+.055*ramp(1.5,5,s),cold:.008,top:.012})
  }},
 {name:'fotoğraf, dört kişi',len:9,stamp:'14 KAS 1994',cuts:s=>s<5.2?[5]:[5,4],
  cap:[.7,'Sabah kızı kesilmiş buldum. Ben yapmadım.',3.6],
  frame(f,s){
   // Fener fotoğraftan boş duvara kayar, döndüğünde bir kişi daha eksiktir.
   const away=bump(s,4.6,5.7,.75)
   f.wall([2.36+.42*away,1.56-.05*away],33);f.hand=1.2
   f.torch=[.16+.9*away,.02-.2*away,.72,1];f.breath=1
  }},
 {name:'kapı',len:9.5,stamp:'14 KAS 1994',cap:[6.9,'Buradaydı.',2.4],
  frame(f,s){
   f.plate='kapi';f.hand=1.5;f.breath=1
   const go=ramp(.3,4.6,s),a=ramp(1.2,3.1,s),b=ramp(4,5.6,s),c=ramp(6.2,7.6,s)
   f.eye[0]+=.85*go;f.aim=[9,1.12-.1*go,-1.15*a+1.75*b-.95*c]
   f.fov=54;f.torch=[-.32*a+.62*b-.3*c,-.02,.95,3.4]
   // Oğlan yüzünü duvara dönmüş. Fener üstünden geçer, döndüğünde yer boştur.
   if(s<5.1)f.put(4,6.05,-.52,{back:1,torch:.2})
   f.steps=s<4.4?.86:0
  }},
 {name:'beşinci gece',len:13.5,stamp:'16 KAS 1994',cap:[1.6,'Arkaları dönük bekliyorlar. Fotoğraf çektirir gibi.',4],
  frame(f,s){
   // İki takip hatası, ikisinde de bir adım. Sonuncusunda biri dönmüştür.
   const n=s<6.1?0:s<10?1:2,L={back:1,warm:.2,cold:.035,top:.022}
   f.glitch=.16+.84*bump(s,5.9,6.3,.35)+.84*bump(s,9.8,10.2,.35);f.snow=.62*bump(s,6,6.2,.3)+.62*bump(s,9.9,10.1,.3)
   f.warm=.62-.07*n;f.top=.05
   f.put(2,[5.2,3.15,1.5][n],[.1,.02,-.12][n],L)
   f.put(5,[3.1,2.3,.75][n],[-2.35,-1.7,-1.18][n],L)
   f.put(4,[3.2,2.05,1.15][n],[-1.45,-1.02,-.62][n],L)
   f.put(3,[2.7,1.9,.55][n],[1.02,.86,.5][n],n===2?{...L,back:0,warm:.15}:L)
  }},
 {name:'fotoğraf, kimse',len:11,stamp:'17 KAS 1994',cuts:()=>[0,1,2,3,4,5],
  cap:[1,'Altısı da çıktı.',2.4],cap2:[7.7,'Bunu ben çekmedim.',2.9],
  log:'KASIM 94 · Fotoğraftaki altı kişi birer birer kesilmiş. Yanında, bu televizyona bakan birinin arkadan çekilmiş resmi asılı.',
  frame(f,s){
   // Çerçevenin yanındaki küçük baskı: bu televizyonun önünde duran biri, arkadan.
   const t=ramp(3.4,6.2,s),near=ramp(6,10.5,s)
   f.wall([mix(2.2,2.873,t),mix(1.56,1.452,t)],mix(34,12.5,.55*t+.45*near));f.hand=mix(1.1,.42,t)
   f.torch=[-.06+.3*bump(s,3.5,5,.9),0,.86,1];f.breath=1
  }},
 {name:'arkandan',len:9.5,live:true,stamp:'',
  frame(f,s){
   // Biri kamerayı yandaki odadan oyuncunun sırtına doğru yürütüyor.
   const door=s>5.4
   f.plate=door?'esik':'gecit';f.hand=1.9;f.steps=s<9?1.02:0;f.breath=1.4
   f.glitch=.2+.8*bump(s,5.2,5.6,.3);f.snow=.7*bump(s,5.3,5.5,.3)
   f.eye[0]-=door?1.15*ramp(5.2,10,s):1.05*ramp(-1,6.4,s)
   f.cold=door?.42:.5;f.fov=door?52:46
   f.aim=[-3,1.12,mix(.2,f.you[1],.35)]
   f.put(YOU,f.you[0],f.you[1],{back:1,cold:.1})
  }},
 {name:'bu gece',len:19,live:true,today:true,cap:[1.2,'Yedinci gece.',2.6],cap2:[13.4,'Hepimiz buradayız.',3],
  log:'Kasetin son gecesi bu oda. Ekranda yedi kişiydik. Arkama baktığımda kimse yoktu.',
  frame(f,s){
   // Canlı görüntü: ekrandaki karartı oyuncunun adımlarını izler. Işık her çekildiğinde
   // arkasında biri daha vardır.
   const at=[4.6,7.1,9.5,11.9],n=at.filter(t=>s>=t).length
   let light=1;for(const t of at)light*=dip(s,t,.95,.05)
   f.cold=light;f.warm=.075*light;f.glitch=s<16.2?.08+.02*n:0;f.breath=1.5;f.near=true;f.fov=68
   // Çok yanda duran oyuncu kadrajın kenarında kalsın.
   const x=f.you[0],deep=Math.max(.6,x+2.75),side=clamp((f.you[1]-.24)/deep,-.6,.6)
   const line=clamp(x+1.6,-.7,2.3),far=line+2.75,cold=.33*light,slot=lineup(.24+side*far,.83*far,line>1.1?1.3:2.2) // geride sağdaki kolon başlar
   f.put(YOU,x,.24+side*deep,{cold:.15*light,warm:.02})
   const L={cold,warm:.05*light},back=(who,d)=>f.put(who,line+d,.24+(slot[who]-.24)*(far+d)/far,L)
   if(n===1)f.put(2,3.15,beside(f.you,3.15,-1),L)
   if(n===2){f.put(2,line+1.2,beside(f.you,line+1.2,-1),L);f.put(5,3.2,beside(f.you,3.2,1),L)}
   if(n===3){back(0,1.15);back(2,.5);back(5,1.1);back(3,1.7)}
   if(n===4)for(let i=0;i<6;i++)back(i,.07*Math.cos(i*2.3))
   f.hold=s>16.2
   // Son kare durur, solar ve aile fotoğrafının yeni baskısı olur.
   f.print=ramp(16.6,17.8,s);f.off=ramp(18.4,19,s)
  }}
]
