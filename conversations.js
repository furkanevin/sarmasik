// Telefondaki bütün görüşmeler. Her satır: [konuşan, altyazı, kayıt adı, sonrasında çalan ses].
// Kayıtlar voices/ altındadır; adı verilmeyen satır tel-<görüşme>-<sıra>.mp3 dosyasını çalar.
// where: hangi telefon (ev: B1, salon: B3 ve B5). when: oyunun o anki hâli.
// now: koşulu tutan görüşme sıradakilerin önüne geçer. rings: sıraya girmez; telefon bunun için
// bir kez kendiliğinden çalar (extras.js).
export const TALKS=[
 // Hikâyenin üç sabit görüşmesi
 {id:'ev',where:'ev',first:true,lines:[
  ['Ahize','Alo? Masanın sağındaki ekranda hâlâ sera mı var?','ev-1'],
  ['Ben','Kimsin? Bu numarayı nereden buldun?','ev-2'],
  ['Ahize','Sen aradın. Plağı ters çevirdiğin gece.','ev-3'],
  ['Ahize','Kolonların arasında ışığa güvenme. Fotoğraftakiler peşinden gelecek. Arkanı dönme.','ev-4']]},
 {id:'salon',where:'salon',first:true,lines:[
  ['Ben','Alo? Biraz önce beni sen mi aradın?','salon-1'],
  ['Ahize','Burada telefon hiç çalmadı. Sadece iğnenin takıldığını duydum.','salon-2'],
  ['Ahize','Karşıdaki pikabı görüyor musun? B yüzü hâlâ dönüyor.','salon-3']]},
 {id:'donus',first:true,when:c=>c.escaped,now:true,lines:[
  ['Ben','Kapıdan çıktım. Beni duyuyor musun?','donus-1'],
  ['Ahize','Alo? Masanın sağındaki ekranda hâlâ sera mı var?','ev-1'],
  ['Ben','Bu… benim sesim.','donus-3']]},

 // Açılıştaki sesli mesajın sahibi. Fotoğraf alındıktan sonra arar.
 {id:'bakar',where:'ev',rings:true,lines:[
  ['Ses','Filizim? Buldun mu fotoğrafı?'],
  ['Ben','Buldum. Ama kapı arkamdan kilitlendi.'],
  ['Ses','Korkma. Bahçıvan hâlâ oradadır. O sana bakar.']]},

 // Duruma bağlı olanlar: evde ne olduysa hattın ucundaki de onu bilir.
 {id:'karanlik',when:c=>c.dark,now:true,lines:[
  ['Ahize','Işığı açma.'],
  ['Ben','Şalter nerede?'],
  ['Ahize','Antrede. Ama açarsan o da seni görür.']]},
 {id:'takildin',when:c=>c.tries>0&&!c.escaped,now:true,lines:[
  ['Ahize','Yine yakaladılar, değil mi?'],
  ['Ben','Nereye kaçacağım?'],
  ['Ahize','Yerdeki sürtünme izlerini takip et. Duman da o kapıya çekiliyor.']]},
 {id:'saatler',when:c=>!c.dark&&!c.shears,lines:[
  ['Ahize','Saatlere bak. Her oda başka bir gece durmuş.'],
  ['Ben','Saatleri ne yapayım?'],
  ['Ahize','Atölyedeki kutuda dört kadran var. Renklerini hatırla.']]},
 {id:'dede',when:c=>!c.dry,lines:[
  ['Dede','Evladım… sular kesildi mi?'],
  ['Ben','Hangi sular?'],
  ['Dede','Kökler susayınca kapıya yürür. Önce beslemeyi kapat.']]},
 {id:'makas',when:c=>c.shears,now:true,lines:[
  ['Bahçıvan','Makasımı almışsın.',,'snip'],
  ['Ben','Kim bu?'],
  ['Bahçıvan','Uzayanı keserim ben. Sen de bu evde fazla uzadın.']]},
 {id:'tahta',when:c=>c.met,now:true,lines:[
  ['Bahçıvan','Halıda duyamıyorum seni.'],
  ['Bahçıvan','Ama tahtaya bastın mı… duyuyorum.'],
  ['Bahçıvan','Telefonu da duyuyorum.']]},
 {id:'anahtar',when:c=>c.key,now:true,lines:[
  ['Ahize','Anahtarı aldın. Kapıya gitme.'],
  ['Ben','Neden?'],
  ['Ahize','Ben gittim. Sonra bu telefon çaldı.']]},
 {id:'yine',when:c=>c.escaped,now:true,lines:[
  ['Ben','Sen… bensin, değil mi?'],
  ['Ahize','Daha değil.'],
  ['Ahize','Plağı yine çevireceksin. Hepimiz çevirdik.']]},

 // Her zaman çıkabilenler
 {id:'santral',lines:[
  ['Santral','Santral, buyurun. Hangi numarayı istemiştiniz?'],
  ['Ben','Polisi bağlayın. Çabuk.'],
  ['Santral','Hat dolu efendim. Bu evden altı kişi daha arıyor.'],
  ['Santral','Sizi sıraya alıyorum. Yedincisiniz.']]},
 {id:'saat',lines:[
  ['Saat servisi','Sinyal sesiyle birlikte saat, üçü yedi geçiyor.'],
  ['Saat servisi','Sinyal sesiyle birlikte saat, üçü yedi geçiyor.','tel-saat-1'],
  ['Saat servisi','Sinyal sesiyle birlikte… arkanızdaki kapı açılıyor.','tel-saat-3','kapi']]},
 {id:'kiz',lines:[
  ['Kız','Saklandın mı? Altıya kadar saydım.'],
  ['Ben','Kimsin sen? Neredesin?'],
  ['Kız','Söylersem oyun biter. Işığını söndür, ayakların gözüküyor.']]},
 {id:'sofra',lines:[
  ['Kadın','Sofrayı kurdum. Geç kaldın.'],
  ['Ben','Yanlış numara.'],
  ['Kadın','Yanlış değil. Sandalyeni çektim. Arkanda duruyor.']]},
 {id:'once',lines:[
  ['Ahize','Alo? Kim var orada?'],
  ['Ben','Alo? Kim var orada?'],
  ['Ahize','Kes şunu.'],
  ['Ben','Kes şunu.'],
  ['Ahize','Bu sefer sen önce söyle.']]},
 {id:'ariza',lines:[
  ['Arıza servisi','Arıza servisi. Hattınızı yerinde kontrol ettik.'],
  ['Ben','Ne zaman geldiniz? Kapı kilitli.'],
  ['Arıza servisi','Bin dokuz yüz elli yedide, ağustosta. Arkadaşımız hâlâ içeride.']]},
 {id:'nefes',lines:[
  ['Ben','Alo? Orada mısın?'],
  ['Ahize','(Nefes sesi)'],
  ['Ben','Nefesini duyuyorum.'],
  ['Ahize','O benim nefesim değil.']]},
 {id:'foto',lines:[
  ['Kız','Fotoğraf çekiliyoruz. Kıpırdama.'],
  ['Ben','Hangi fotoğraf?'],
  ['Kız','Gülümse. Arkandan çekiyorlar.']]}
]
export const recording=(talk,i)=>talk.lines[i][2]??`tel-${talk.id}-${i+1}`

// Sıradaki görüşme. İlk açılışta hikâyenin kendi konuşması, sonra duruma uyanlar, sonra hiç
// duyulmayanlar. Hepsi bitince en eskiden duyulan döner; aynı konuşma üst üste gelmez.
// heard: görüşme → kaçıncı sırada duyuldu. Önceki oyunlardan da taşınır.
export function choose(place,c,heard,here,random=Math.random){
 const open=TALKS.filter(t=>!t.rings&&(!t.where||t.where===place)&&(!t.when||t.when(c)))
 const fresh=open.filter(t=>!here.has(t.id))
 // Bu oyunda: önce olan bitene cevap verenler, hikâye sırasıyla.
 const story=fresh.filter(t=>t.first&&!heard.has(t.id)),now=fresh.filter(t=>t.now)
 const opener=story.find(t=>t.now)??story[0]
 if(opener)return opener
 if(now.length)return now[0]
 const pool=(fresh.length?fresh:open),never=pool.filter(t=>!heard.has(t.id))
 if(never.length)return never[Math.floor(random()*never.length)]
 return pool.reduce((a,b)=>heard.get(b.id)<heard.get(a.id)?b:a)
}
