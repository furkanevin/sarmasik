import url from './music/sarmasik.mp3?inline'

// Oyun durduğunda AudioContext de durur. Tema kendi zamanında çalar.
let track,frame,paused=false,volume=1
export function themeVolume(value){
 volume=value
 if(track&&paused){cancelAnimationFrame(frame);track.volume=.34*volume}
}
// Dönen söz: tarayıcı sesi açtı mı? Kullanıcı sayfaya dokunmadan önce çoğu tarayıcı açmaz.
export function pauseTheme(show){
 paused=show;let plays=Promise.resolve(true)
 cancelAnimationFrame(frame)
 if(!track){
  if(!show)return plays
  track=new Audio(url)
  track.loop=true
  track.volume=0
 }
 if(document.hidden){
  track.pause()
  track.volume=0
  return plays
 }
 if(show)plays=track.play().then(()=>true,error=>{
  if(error.name==='NotAllowedError')return false
  if(error.name!=='AbortError')console.warn('Menü müziği',error)
  return true
 })
 const start=performance.now(),from=track.volume,to=show?.34*volume:0
 function fade(now){
  const t=Math.max(0,Math.min(1,(now-start)/(show?600:180)))
  track.volume=from+(to-from)*t
  if(t<1)frame=requestAnimationFrame(fade)
  else if(!show)track.pause()
 }
 frame=requestAnimationFrame(fade)
 return plays
}
document.addEventListener('visibilitychange',()=>pauseTheme(paused))
