// Only pass the active ticker to speech, never the company or the answer history.
function setupVoice(){
 const replay=document.querySelector('#replay')
 const status=document.querySelector('#voiceStatus')
 let ticker='',active=null,needsTap=false
 const player=window.Audio?new window.Audio():null
 if(!player){
  replay.hidden=true
  return ()=>{}
 }
 function stop(){
  active=null
  needsTap=false
  status.textContent=''
  replay.classList.remove('speaking')
  player?.pause()
 }
 function speak(){
  stop()
  if(!ticker)return
  const token={}
  active=token
  player.src='/speech-v6/'+encodeURIComponent(ticker)+'.wav'
  player.onplaying=()=>{
   if(active!==token)return
   needsTap=false
   replay.classList.add('speaking')
  }
  player.onended=()=>{
   if(active!==token)return
   active=null
   needsTap=false
   replay.classList.remove('speaking')
  }
  const failed=error=>{
   if(active!==token)return
   active=null
   replay.classList.remove('speaking')
   needsTap=error?.name==='NotAllowedError'
   status.textContent=needsTap?'Tap Read aloud to play the recording.':'Recording unavailable. Tap Read aloud to retry.'
  }
  player.onerror=failed
  try{player.play()?.catch(failed)}catch(error){failed(error)}
 }
 replay.onclick=speak
 // Some mobile browsers require an initial user gesture.
 function unlock(e){
  if(needsTap&&ticker&&e.target.closest('#answer, #ticker, #play h2'))speak()
 }
 document.addEventListener('click',unlock)
 document.addEventListener('keydown',unlock)
 window.addEventListener('pagehide',stop)
 return symbol=>{
  ticker=symbol||''
  if(ticker)speak()
  else stop()
 }
}
