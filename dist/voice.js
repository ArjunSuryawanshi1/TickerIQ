// Only pass the active ticker to speech, never the company or the answer history.
function setupVoice(){
 const synth=window.speechSynthesis
 const replay=document.querySelector('#replay')
 const status=document.querySelector('#voiceStatus')
 let ticker='',active=null,needsTap=false
 const player=window.Audio?new window.Audio():null
 if(!player&&(!synth||!window.SpeechSynthesisUtterance)){
  replay.hidden=true
  return ()=>{}
 }
 function stop(){
  active=null
  needsTap=false
  status.textContent=''
  replay.classList.remove('speaking')
  player?.pause()
  synth?.cancel()
 }
 function speak(){
  stop()
  if(!ticker)return
  if(!player)return fallback()
  const token={}
  active=token
  needsTap=true
  player.src='/speech-v5/'+encodeURIComponent(ticker)+'.wav'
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
  const failed=()=>{if(active===token)fallback()}
  player.onerror=failed
  try{player.play()?.catch(failed)}catch{failed()}
 }
 function fallback(){
  if(!synth||!window.SpeechSynthesisUtterance){
   status.textContent='Tap Read aloud to start speech.'
   return
  }
  const letters=[...ticker].map(c=>c==='-'?'dash':c==='.'?'dot':c==='E'?'ee':c==='M'?'em':c).join(', ')
  const line=new SpeechSynthesisUtterance(letters)
  active=line
  line.lang='en-US'
  line.rate=.85
  needsTap=true
  line.onstart=()=>{
   if(active!==line)return
   needsTap=false
   replay.classList.add('speaking')
  }
  line.onend=()=>{
   if(active!==line)return
   active=null
   needsTap=false
   replay.classList.remove('speaking')
  }
  line.onerror=()=>{
   if(active!==line)return
   replay.classList.remove('speaking')
   needsTap=true
   status.textContent='Tap Read aloud to start speech.'
  }
  try{synth.speak(line)}catch{line.onerror()}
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
