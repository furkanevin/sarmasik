// Kayıt bittikten sonra ekranda kalan son kare: 1957 fotoğrafı. Bu kez ortadaki boşlukta o gece
// evde olmayan çocuk, elinde tekeri eksik tahta atıyla duruyor. Hazır görsel; kaynağı SANAT.md'de.
export function lastPhoto(){
 const c=document.createElement('canvas'),photo=new Image();c.width=1684;c.height=1080
 photo.onload=()=>c.getContext('2d').drawImage(photo,0,0)
 photo.src=window.embedded?.['son-fotograf.jpg']||'/son-fotograf.jpg'
 return c
}
