// Deneme menüsü: http://localhost:<port>/#dene . Yalnız geliştirme sunucusunda yüklenir (main.js), yayındaki pakete girmez.
// Her satır oyunu doğrudan bir ana götürür; oyuncu Esc ile menüye döner, beğenip beğenmediğini ve notunu yazar.
const DEPO='sarmasik-dene-aksam2',GIT='sarmasik-dene-git'
const css=`
#panel{display:none!important}
#dene{position:fixed;inset:0;z-index:50;display:grid;grid-template-columns:minmax(250px,330px) 1fr;background:#0b0d0bf2;color:#d9d3c3;font:15px/1.5 Georgia,serif}
#dene[hidden]{display:none}
#dene nav{overflow:auto;border-right:1px solid #2b2f28;padding:18px 0}
#dene h2{font:400 13px Georgia;color:#8f937f;margin:18px 20px 4px}
#dene nav button{display:flex;width:100%;gap:10px;align-items:baseline;border:0;background:none;color:inherit;font:inherit;text-align:left;padding:6px 20px;cursor:pointer}
#dene nav button:hover{background:#171b16}
#dene nav button[aria-current=true]{background:#20271e;color:#fff}
#dene nav i{flex:none;width:9px;height:9px;border-radius:50%;border:1px solid #6d705f}
#dene nav i.iyi{background:#7fa06a;border-color:#7fa06a}#dene nav i.kotu{background:#b4523f;border-color:#b4523f}#dene nav i.not{background:#c9a95c;border-color:#c9a95c}
#dene main{overflow:auto;padding:44px clamp(24px,6vw,90px);max-width:860px}
#dene h1{font:400 30px/1.2 Georgia;margin:0 0 10px;text-wrap:balance}
#dene button{font-weight:400;letter-spacing:0;text-transform:none}
#dene p{font:inherit;margin:0 0 14px;max-width:62ch;color:#b9b4a4}
#dene .git,#dene .oy button,#dene .ses button,#dene .alt button{font:inherit;color:#e9e4d5;background:#1b211a;border:1px solid #434a3c;border-radius:4px;padding:8px 16px;cursor:pointer}
#dene .git{background:#48613b;border-color:#5f7d4e;font-size:18px;padding:12px 26px;margin:8px 0 26px}
#dene button:focus-visible,#dene textarea:focus-visible{outline:2px solid #c9a95c;outline-offset:2px}
#dene .oy{display:flex;gap:10px;margin:0 0 12px}
#dene .oy button[aria-pressed=true].iyi{background:#4f6b3f}#dene .oy button[aria-pressed=true].kotu{background:#7d3426}
#dene textarea{width:100%;min-height:110px;box-sizing:border-box;background:#121511;color:inherit;border:1px solid #434a3c;border-radius:4px;padding:10px 12px;font:inherit;resize:vertical}
#dene .ses{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px;margin:6px 0 26px}
#dene .ses div{display:flex;gap:6px}#dene .ses button:first-child{flex:1;text-align:left}
#dene .alt{display:flex;gap:14px;align-items:center;margin-top:26px;padding-top:18px;border-top:1px solid #2b2f28;flex-wrap:wrap}
@media(max-width:760px){#dene{grid-template-columns:1fr;grid-template-rows:38vh 1fr}#dene nav{border-right:0;border-bottom:1px solid #2b2f28}}`

export default function deneme(api){
 const {arms,events,bahce:B,captive:C,hide,wound,torch,soz,held,notes,keys,puzzle,cabinet,glassDoor,donen,extras,sound,P,bakis}=api,{PI}=Math
 let kirli=false,sira=[],secili=null,calan=null
 const veri=JSON.parse(localStorage.getItem(DEPO)??'{}'),yaz=()=>localStorage.setItem(DEPO,JSON.stringify(veri))
 const yer=id=>hide.spots.find(s=>s.id===id)
 // sn: sahnedeki saniye. Oyun durunca o da durur.
 const sonra=(sn,is)=>sira.push([sn,is])
 function temizle(){
  sira=[];events.stop();C.birak();C.tavan.reset();C.kacis='';C.count=1;B.git();B.unut();B.enabled=false;events.enabled=false
  wound.reset();if(hide.active)hide.leave({silent:true});if(held.holding)held.drop();if(arms.held)arms.drop();notes.toggle(false);soz.hush();if(extras.kaset.playing)extras.kaset.toggle()
  keys.clear();api.zoom(false);api.dinlen();torch.toggle(true);donen.sifirla?.()
 }
 const kac=(mode,foto)=>()=>{
  api.at(0,0,0);B.koy(0,-8,0);C.kacis=mode
  if(foto)Object.defineProperty(B,'passed',{configurable:true,value:{spot:yer('A'),eye:[.1,1.61,-.7],at:[3.4,.42,-1.02],time:1}})
  C.begin();delete B.passed
 }
 const saklan=(id,uzak)=>()=>{const s=yer(id);api.at(...s.out,0);hide.enter(s);sonra(1.6,()=>{B.koy(...uzak,0,'arama');B.mind.last=[...s.stand];B.mind.check=null;B.mind.points=[[...s.stand],[...uzak],[...s.stand]]})}
 const olay=(ad,x,z,bak,once)=>()=>{once?.();api.at(x,z,0);api.look(...bak);sonra(1.2,()=>events.fire(ad))}
 const son=()=>{
  kirli=true;Object.assign(puzzle.state,{shears:true,vine:true,feed:false,pressure:0,root:true,unlocked:true,pins:2,key:true,turned:true})
  puzzle.vines.goal=1;api.at(1.32,3.5,PI);api.look(1.32,1.45,4.9);events.finale()
 }
 const L=[
  ['Yakalanış',[
   ['on','Önden: yakandan tutup duvara çarpıyor','Kıpırdama, üstüne gelsin. Sol kolu omzundan yakana uzanır, seni duvara çarpar; sağ eli kancayı yandan kaldırıp sapıyla vurur. Kolları, elleri ve adımları gerçek duruyor mu?',()=>{api.at(7.4,-6.4,0);B.koy(7.4,-11,0,'kovalama');B.mind.last=[7.4,-6.4]}],
   ['arka','Arkadan: el omzuna iner, iki eliyle boğar','Sırtın dönük başlıyorsun. Dönmeden bekle. Seni çevirince iki eli boğazına iner: çenenin altında kalırlar, sana uzanan kollarını görürsün.',()=>{api.at(7.4,-6.4,PI);B.koy(7.4,-11,0,'kovalama');B.mind.last=[7.4,-6.4]}],
   ['yatak','Saklandığın yerden sürüklüyor','Yatağın altındasın ve girerken gördü. Bekle. Eğilip bakar, kancayı beline asar, bileğini iki eliyle tutup çeker.',()=>{const s=yer('D');api.at(6.5,1,PI);B.koy(7.4,-3.4,0,'kovalama');B.mind.last=[6.5,1];B.mind.meter=1;sonra(.2,()=>hide.enter(s))}],
   ['cekip','Paravanın arkasından çekiyor','Örgünün arkasındasın ve girerken gördü. Yırtığa bak. Önce gözü gelir, sonra kolu.',()=>{const s=yer('B3');api.at(...s.out,0);hide.enter(s);sonra(1.5,()=>{B.koy(...s.stand,0,'arama');B.yakala(s)})}],
   ['bayil','Bayılma, sürükleniş ve uyanma','Yakalanış biter bitmez başlıyor. Gözün üç kez aralanır: kapının eşiği, merdiven, üst kattaki sandalye. Sonra uyanırsın.',()=>{api.at(7.4,-6.4,0);C.kacis='uyuyan';C.count=0;B.koy(7.4,-8,0,'kovalama');B.mind.last=[7.4,-6.4]}],
   ['gec','Sonraki yakalanışta sürükleniş','İkinci seferden sonra yalnız iki parçası görünür. E’yi yarım saniye basılı tutarsan geçer.',()=>{api.at(7.4,-6.4,0);C.kacis='uyuyan';C.count=2;B.koy(7.4,-8,0,'kovalama');B.mind.last=[7.4,-6.4]}]]],
  ['Bahçıvan yakında',[
   ['soluk','Saklanmışken yanında arıyor','Yatağın altındasın, seni bilmiyor. Soluğunu, koklamasını ve bir an susup dinlemesini duyacaksın.',saklan('D',[7.4,-3.2])],
   ['paravan','Paravanın arkasında','Bahçıvan önünden geçecek, örgünün arasından bak. Bakışını oynatabilirsin.',saklan('B3',[-9.6,-15.4])],
   ['paravan-bak','Paravanın kendisi','Etrafında dolaş, E ile saklan ve çık.',()=>{api.at(-6.9,-14.06,0);api.look(-4.56,1.05,-13.44)}],
   ['adim','Sen durunca geç kalan adım','Altı saniyeden uzun yürü, sonra birden dur. Birkaç kez dene.',()=>{api.at(0,-6,0);if(!glassDoor.open)glassDoor.toggle();const ac=()=>{B.takip();sonra(9,ac)};ac()}]]],
  ['Kaçışlar',[
   ['uyuyan','Uyuyan Bahçıvan','E’yi basılı tutup ipi çöz. Soluk verirken yürü, alırken dur. Anahtar kucağında, kapı arkasında.',kac('uyuyan')],
   ['baca','Servis bacası: girişi bulmak','İpi çöz. Yol gösteren yazı yok: kıpırdayan bez, yapraklar ve alttan gelen mırıltı var. Mırıltı susarsa dinliyordur, gürültüye devam edersen yukarı çıkar.',kac('baca')],
   ['baca-yol','Servis bacası: yol ve tavandan düşüş','Delik açık, başındasın. İn, W ile sürün. O altından geçerken dur ya da kıpırda. Sonunda ofisin tavanından düşersin; başını kaldırıp deliğe bak.',()=>{kac('baca')();sonra(.1,()=>C.ayakta(true))}],
   ['dolap','İlk kaçış (eskisi)','Karşılaştırmak için. Dört tamburlu dolap.',kac('dolap')],
   ['duvar','Kavanozlar ve duvardaki fotoğraf','İpi çöz, tezgâhın yanındaki yedi kavanoza yaklaş, sağ tıkla yakınlaş. Sonra duvardaki yeni fotoğrafa bak.',()=>{C.count=2;kac('baca',true)()}]]],
  ['Oto kamera',[
   ['kadin','Cama gelen kadın','Başka yöne bakıyorsun, kamera seni çevirecek.',olay('cam-yakin',.3,-24.6,[.3,1.4,-20])],
   ['camda','Camın ardında budayan Bahçıvan','Kamera çevirmeli.',olay('bahce-cam',-7.4,-16.6,[-11,1.4,-16.3])],
   ['monitor','Monitörde arkandaki kişi','Kamera ekrana döner.',olay('monitor',1.6,-10.2,[0,1.4,-8])],
   ['karyola','Revirde yatağın yanındaki','Dolap açılınca kamera yatağa döner.',olay('karyola',7.6,-.3,[9.6,1.2,-.5],()=>{if(!cabinet.open)cabinet.toggle()})],
   ['karartma','Işıklar sönünce','1990’lar odası.',olay('karartma',7.4,-24.8,[9.5,1.4,-26])],
   ['kosan','Koşan çocuk (oto değil)','Karşılaştırmak için: burada kamera karışmaz.',olay('cam-kosu',-8.2,-16.4,[-11,1.4,-16.26])]]],
  ['Final',[
   ['son','Kızın sorusu ve kartlar','Dış kapının başındasın. Kamera cama, sonra kapının altına gider.',son]]],
  ['Yara ve nefes',[
   ['yara','Yaralı olmak: mercekte kan','Az sonra darbe yersin. Kan merceğe sıçrar, süzülür, iki dakikada kurur. Yürü, aksamayı ve yerdeki damlaları gör.',()=>{api.at(.38,3.4,0);sonra(2,()=>wound.hit(.2))}],
   ['stamina','Nefesin tükenmesi','Shift ile tükenene kadar koş, sonra dinle.',()=>{api.at(.38,3.4,0);if(!glassDoor.open)glassDoor.toggle()}]]],
  ['Sessiz ayrıntılar',[
   ['donen','Peşini bırakmayan sandalye','Sandalyeye bak, arkanı dön, yer değiştir, tekrar bak. Birkaç kez yinele.',()=>{donen.zorla('sandalye-b2','B1-B2',1);api.at(-4.25,-9.45,0);api.look(-5.55,.55,-11.11)}]]],
  ['Taslak: onayını bekliyor',[
   ['sera-1','Sera levhası: mabet ağacı','Bu bölümdekiler oyunda yok, yalnız burada. Eskiden burada sarmaşık levhası vardı. Yaklaş, sağ tıkla yakınlaş: gerçek bir baskı gibi mi, bilgisayar çizimi gibi mi?',()=>{api.at(1.9,-17.74,0);api.look(3.6,1.75,-17.74)}],
   ['sera-2','Sera levhası: limonluğun kesiti','Eskiden burada, atölyedekiyle aynı limonluk levhası vardı.',()=>{api.at(2.57,-14.2,PI);api.look(2.57,1.7,-12.66)}],
   ['revir-levha','Revir levhası: okaliptüs','Eskiden burada da sarmaşık levhası vardı.',()=>{api.at(5.6,-1.83,0);api.look(4.06,1.65,-1.83)}],
   ['vurulma','Vurulunca geri basan ayağı','Elinde tabanca var, üç fişeği dolu. O bekliyor, üstüne gelmez. Sol tıkla omzuna ya da göğsüne ateş et, sonra ayaklarına bak: diz çökerken geriye bastığı ayak kayıyor mu, inandırıcı mı?',()=>{api.at(7.4,-5.9,0);B.koy(7.4,-10.3,0,'dur');B.mind.grace=60;arms.give('tabanca');arms.pistol.hits=0;api.look(7.4,1.2,-10.3)}]]],
  ['Sesler',[
   ['sozler','Bahçıvan’ın sözleri','Yeni ve eski hâlini yan yana dinle. Oyunda üstüne oda ve mesafe eklenir.',null,[['bahce-gordu-1','Hah. Oradasın.'],['bahce-ara-5','Nefesini duyuyorum.'],['bahce-gordu-12','Titreme. Elim kayar.'],['bahce-sakli-1','Orası küçük gelmiyor mu sana?'],['bahce-kayip-2','Acelem yok benim.'],['bahce-kayip-4','Dışarısı da benim bahçem.']]],
   ['ezgiler','Mırıltılar','Yedi ezgi. İlki bulmacanın beş notası, ezgisi değişmedi.',null,[['bahce-mirilti','1 · Beş nota'],['bahce-mirilti-2','2 · Dandini dastana'],['bahce-mirilti-3','3 · Tersten'],['bahce-mirilti-4','4 · Yarım kalan'],['bahce-mirilti-5','5 · Vals'],['bahce-mirilti-6','6 · Fış fış kayıkçı'],['bahce-mirilti-7','7 · Nefese dönen']]],
   ['soluklar','Bahçıvan’ın soluğu','Yakında ararken çıkardıkları. Hepsi aynı oyuncunun kendi nefesi.',null,[['fx/bahce-soluk-1','Soluk 1'],['fx/bahce-soluk-2','Soluk 2'],['fx/bahce-soluk-3','Eğilirken'],['fx/bahce-soluk-4','Heyecanlı'],['fx/bahce-kokla-1','Koklama 1'],['fx/bahce-kokla-2','Koklama 2'],['fx/bahce-yutkun-1','Yutkunma'],['fx/bahce-tut-1','Soluğunu tutma'],['bahce-kulak-1','Kulağına fısıltı 1'],['bahce-kulak-2','Kulağına fısıltı 2']]],
   ['bizim','Bizim nefesimiz','Yaralıyken, koşunca, yakalanınca.',null,[['fx/yara-nefes-1','Yaralı 1'],['fx/yara-nefes-2','Yaralı 2'],['fx/yara-nefes-3','Yaralı 3'],['fx/kosu-nefes-1','Tükenince'],['fx/kosu-nefes-2','Toparlanırken'],['fx/y-irkil','İrkilme'],['fx/y-bogul','Boğulma'],['fx/y-cekil','Sürüklenirken'],['fx/y-uyan','Uyanırken'],['fx/y-sindir','Saklanırken']]],
   ['kadinses','Camdaki kadın','',null,[['fx/kadin-adim','Çıplak ayak'],['fx/kadin-nefes','Camdaki nefes'],['fx/kadin-avuc','Avuç'],['fx/kadin-kay','Camda kayan el']]],
   ['kiz','Kızın soruları','İkisi aynı çocuk gibi mi?',null,[['olay-neden','Bizim ölmemizin asıl sebebi ne?'],['olay-kim','Bizi ona kim verdi?']]]]],
  ['Genel',[['genel','Genel notlar','Listede olmayan her şeyi buraya yaz: neresi, ne oldu, nasıl olmalıydı.',null]]]
 ]
 const hepsi=L.flatMap(([,s])=>s),bul=id=>hepsi.find(s=>s[0]===id)
 const el=document.createElement('div');el.id='dene';el.append(Object.assign(document.createElement('style'),{textContent:css}))
 const nav=document.createElement('nav'),ana=document.createElement('main');el.append(nav,ana);document.body.append(el)
 // Not yazarken oyunun tuşları çalışmasın.
 for(const t of ['keydown','keyup','mousedown','mouseup'])el.addEventListener(t,e=>e.stopPropagation())
 const dug=(yazi,is,sinif='')=>{const b=document.createElement('button');b.textContent=yazi;b.className=sinif;b.onclick=is;return b}
 const isaret=id=>{const v=veri[id];return v?.oy??(v?.not?'not':'')}
 function liste(){
  nav.textContent=''
  for(const [g,s] of L){
   nav.append(Object.assign(document.createElement('h2'),{textContent:g}))
   for(const [id,ad] of s){const b=dug('',()=>sec(id)),i=document.createElement('i');i.className=isaret(id);b.dataset.id=id;b.setAttribute('aria-current',id===secili);b.append(i,ad);nav.append(b)}
  }
 }
 function cal(yol,eski){calan?.pause();calan=new Audio((eski?'/tmp/eski/':'/')+(yol.includes('/')?yol:'voices/'+yol)+'.mp3');calan.play().catch(()=>{})}
 function sec(id){
  secili=id;const [,ad,ne,kur,sesler]=bul(id),v=veri[id]??={};ana.textContent=''
  ana.append(Object.assign(document.createElement('h1'),{textContent:ad}),Object.assign(document.createElement('p'),{textContent:ne}))
  if(kur)ana.append(dug('Sahneye gir',()=>gir(id),'git'),Object.assign(document.createElement('p'),{textContent:'Esc ile buraya dönersin. Aynı düğme sahneyi baştan kurar.'}))
  if(sesler){const k=document.createElement('div');k.className='ses';for(const [y,t] of sesler){const d=document.createElement('div');d.append(dug(t,()=>cal(y)));if(y.startsWith('bahce-')&&!/mirilti-/.test(y))d.append(dug('Eski',()=>cal(y,true)));k.append(d)}ana.append(k)}
  if(id!=='genel'){
   const oy=document.createElement('div');oy.className='oy'
   for(const [k,t] of [['iyi','İyi'],['kotu','Olmadı']]){const b=dug(t,()=>{v.oy=v.oy===k?undefined:k;yaz();sec(id)},k);b.setAttribute('aria-pressed',v.oy===k);oy.append(b)}
   ana.append(oy)
  }
  const n=document.createElement('textarea');n.placeholder='Not';n.value=v.not??'';n.oninput=()=>{v.not=n.value;yaz();liste()};ana.append(n)
  const alt=document.createElement('div');alt.className='alt';const say=hepsi.filter(s=>isaret(s[0])).length
  const kop=dug('Geri bildirimi kopyala',async()=>{await navigator.clipboard.writeText(metin());kop.textContent='Kopyalandı'});alt.append(kop,Object.assign(document.createElement('span'),{textContent:say+' / '+hepsi.length+' not alındı'}));ana.append(alt);liste()
 }
 const metin=()=>'Sarmaşık geri bildirimi\n'+hepsi.filter(s=>isaret(s[0])).map(([id,ad])=>{const v=veri[id];return '- '+ad+' ['+id+']: '+({iyi:'iyi',kotu:'olmadı'}[v.oy]??'')+(v.not?.trim()?(v.oy?'. ':'')+v.not.trim().replace(/\s*\n\s*/g,' / '):'')}).join('\n')
 function kur(id){temizle();bul(id)[3]()}
 function gir(id){
  calan?.pause()
  // Final ve ölüm evi geri dönülmez biçimde değiştirir: sayfa temiz açılır, aynı sahnede durur.
  if(kirli){sessionStorage.setItem(GIT,id);location.reload();return}
  bekleyen=id;api.kilitle()
 }
 let bekleyen=null
 document.addEventListener('pointerlockchange',()=>{const a=api.active;el.hidden=a;if(a&&bekleyen){const id=bekleyen;bekleyen=null;kur(id)}else if(!a)liste()})
 // Oyunun saatiyle yürür (main.js her karede çağırır).
 const update=dt=>{for(const s of [...sira])if((s[0]-=dt)<=0){sira.splice(sira.indexOf(s),1);s[1]()}}
 sec(sessionStorage.getItem(GIT)??'on');sessionStorage.removeItem(GIT)
 return window.deneme={update,kur,sahneler:hepsi.filter(s=>s[3]).map(s=>s[0]),metin,sec}
}
