const $=s=>document.querySelector(s),icons={
wave:'M3 10v4M7.5 6v12M12 2v20M16.5 6v12M21 10v4',text:'M4 7V4h16v3M12 4v16M8 20h8',chart:'M4 20V12M11 20V4M18 20V8',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.2Q12 12.4 12 14M12 17h.01',
calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4M17 3v4M3 10h18M8 15l3 3 5-5',
arrow:'M4 12h16M13 5l7 7-7 7',eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',bulb:'M9 18h6M10 21h4M9 15C9 13 5 12 5 9a7 7 0 0 1 14 0c0 3-4 4-4 6',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5M12 7h.01',
volume:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6M16 15l6-6'}
function icon(k){return '<svg width="'+(k==='arrow'?26:20)+'" height="'+(k==='arrow'?26:20)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='chart'?2.6:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'}
document.querySelectorAll('i').forEach(i=>i.innerHTML=icon(i.dataset.icon))
const readQuestion=setupVoice()
let muted=localStorage.mute==='1',audio
function sound(){ $('#sound').innerHTML=icon(muted?'mute':'volume');$('#sound').ariaLabel=muted?'Enable sound effects':'Mute sound effects'}
sound()
function tone(hz){if(muted||!window.AudioContext)return
audio??=new AudioContext();audio.resume();let o=audio.createOscillator(),g=audio.createGain()
o.frequency.value=hz;g.gain.value=.065;g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.22);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.23)}
$('#sound').onclick=()=>{muted=!muted;localStorage.mute=+muted;sound();tone(580)}
const canvas=$('canvas'),ctx=canvas.getContext('2d')
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2)
 canvas.width=w*d;canvas.height=h*d;ctx.scale(d,d)
 const glow=ctx.createRadialGradient(w/2,h*.55,0,w/2,h*.55,w*.57)
 glow.addColorStop(0,'#09342866');glow.addColorStop(1,'#06191d00');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)
 const small=w<650,step=small?3:4.6
 for(let j=0;j<72;j++){
 let t=j/71
 for(let x=0;x<w;x+=step){
 let a=x/w,b=Math.abs(2*a-1),k=small?1.22:1
 let y=h*(.49+.12*Math.sin(8*a+.6+t*3)+.18*Math.cos(a*10-1+t*2.6)+.34*(t-.5)+.09*Math.sin(15*a+t*3.1))
 let alpha=Math.min(1,Math.pow(b,2)*1.65*k)*Math.pow(Math.sin(t*Math.PI),.62)*(.52+.48*Math.cos(t*8+4*a)**2)
 ctx.fillStyle='rgba('+Math.round(50+65*t)+','+Math.round(175+80*t)+','+Math.round(225-45*t)+','+alpha+')'
 const r=.55+1.3*b+.45*Math.sin(j*.2)
 ctx.fillRect(x,y,r,r)
 }}
}
new ResizeObserver(draw).observe(canvas)
let state,busy=false,hintLevel=0
const dialog=$('dialog')
function modal(title,body){$('article').innerHTML='<h2>'+title+'</h2>'+body;dialog.showModal()}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
$('#help').onclick=()=>modal('How to play','<p>Choose Voice, Text, or Both before starting. Use the waveform in the header to change modes. Tap Read aloud to replay the prerecorded ticker. The speaker icon controls sound effects separately.</p><p>Name the company behind each ticker. Minor spelling mistakes and recognizable short names count. Press Enter or tap the arrow to submit. Three wrong guesses reveal the answer automatically. Each retry in review gives you three fresh guesses.</p><p>Tap Hint for initials, then tap twice more to uncover more letters. Very short names get extra clues. Hints never cost a guess. After all 15 stocks, retry every ticker you needed a hint for, even if you got it right. Review, Final Check and Retry Quiz have no hints. Then take one final check of these 15 tickers in shuffled order. You get one guess per ticker in Final Check. Missed answers appear at the end. Reopen the site to resume an unfinished quiz or start a new one after Final Check.</p><p>Each correct one-try Final Check answer adds a stock to your mastered total once. Only your highest completed score for each quiz counts toward mastery. Ties keep your earlier result. Master all 500 S&amp;P companies to unlock the next 500 in your next quiz. '+(window.pagesQuiz?'Progress is saved in this browser.':'Regular quizzes are shared on this server. Unfinished retries and visible hints stay in this browser.')+'</p>')
$('#source').onclick=()=>modal('Market data','<p>The first 500 are S&amp;P 500 companies as of December 23, 2026, one ticker per company. The next 500 come from the original <a href="https://companiesmarketcap.com/usa/largest-companies-in-the-usa-by-market-cap/">market cap list</a>.</p><p>Prices and trailing P/E are delayed snapshots from TradingView or Stock Analysis. Unavailable quotes use the catalog price.</p>')
const nums=(...pairs)=>'<div class="numbers">'+pairs.map(([label,value])=>'<div><small>'+label+'</small><strong>'+value+'</strong></div>').join('')+'</div>'
function stats(){if(!state)return
modal('Your stats',nums(['S&P 500',state.spCount+'/500'],['Next 500',state.mastery-state.spCount+'/500'])+'<p>'+state.mastery+' of 1,000 mastered · '+Number((state.mastery/10).toFixed(1))+'% · '+state.days+' days played</p><p>Pass a stock in Final Check to master it. Each stock counts once.</p>'+'<p>Quiz answers</p>'+(state.items.length?'':'<p>Submit your first answer to start your review.</p>'))
for(const r of state.items){let line=document.createElement('div');line.className='review';line.innerHTML='<b></b><span></span>';line.firstChild.textContent=r.ticker;line.lastChild.textContent=r.name+(r.price?' · $'+r.price+' · P/E '+r.pe:'')+(r.ok?'':' · Retry');$('article').append(line)}}
async function showHistory(){
 if(!state)return
 modal('Quiz history',nums(['S&P 500',state.spCount+'/500'],['Next 500',(state.mastery-state.spCount)+'/500'])+
  '<p id="summary"></p><input id="lookup" type="search" placeholder="Search by ticker or company" aria-label="Search quiz history"><div id="historyList">Loading…</div>')
 const list=$('#historyList'),search=$('#lookup')
 try{
  const rounds=window.pagesQuiz?pagesQuiz.results():await (await fetch('/api/history')).json()
  if(window.pagesQuiz&&(rounds.length||pagesQuiz.canRestore())){
   const reset=document.createElement('button')
   reset.textContent=rounds.length?'Reset progress':'Undo reset'
   reset.style.margin='16px auto 0'
   reset.onclick=async()=>{
    if(rounds.length&&!confirm('Reset all TickerIQ scores, quiz history and progress in this browser? You can undo this from History before answering a new question.'))return
    try{
     if(rounds.length){pagesQuiz.reset();localStorage.removeItem(retryKey);localStorage.removeItem(hintKey)}
     else pagesQuiz.undoReset()
    }catch{reset.textContent='Storage unavailable. Progress unchanged.';return}
    dialog.close()
    readQuestion(null)
    await init()
   }
   list.after(reset)
  }
  const scores=new Map()
  for(const round of rounds){
   round.checks=new Map(round.final.map(r=>[r.ticker,r.ok]))
   for(const r of round.items){
    const entry=scores.get(r.ticker)||{...r,wins:0,tries:0}
    if(round.checks.has(r.ticker)){
     entry.tries++
     if(round.checks.get(r.ticker))entry.wins++
    }
    scores.set(r.ticker,entry)
   }
  }
  $('#summary').textContent=scores.size+' tickers seen · '+state.mastery+' mastered. Each quiz keeps its best completed score.'
  function row(parent,r,label,pass){
   const line=document.createElement('div')
   line.className='pastRow'
   for(const text of [r.ticker,r.name,label]){
    const part=document.createElement('span')
    part.textContent=text
    line.append(part)
   }
   if(pass!==undefined)line.lastChild.className=pass?'hit':'miss'
   parent.append(line)
  }
  function drawHistory(){
   const term=search.value.trim().toLowerCase()
   list.replaceChildren()
   if(term){
    for(const r of scores.values())if((r.ticker+' '+r.name).toLowerCase().includes(term))
     row(list,r,r.tries?r.wins+' / '+r.tries+' correct':'Not tested')
   }else for(const round of rounds){
    if(!round.items.length)continue
    const details=document.createElement('details'),label=document.createElement('summary')
    const [date,number]=round.id.split('~')
    const stamp=new Date(date.slice(0,10)+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
    const wins=round.final.filter(r=>r.ok).length
    const score=round.final.length?(round.final.length===round.items.length?'Best ':'')+wins+'/'+round.final.length+' correct':round.items.length+' seen'
    label.textContent=stamp+' · Quiz '+Number(number||1)+' · '+score
    if(round.id===state.session&&state.phase!=='complete'&&!state.practice)label.textContent+=' (in progress)'
    details.append(label)
    details.ontoggle=()=>{
     if(!details.open||details.children.length>1)return
     for(const r of round.items){
      const result=round.checks.get(r.ticker)
      row(details,r,result===undefined?(r.ok?'Solved':r.skipped?'Skipped':'Review'):result?'Correct':'Missed',result)
     }
    }
    list.append(details)
   }
   if(!list.childElementCount)list.textContent=term?'No matches.':'Your answered tickers will appear here.'
  }
  search.oninput=drawHistory
  drawHistory()
 }catch{list.textContent='Could not load history. Please try again.'}
}
$('#stats').onclick=showHistory
$('#past').onclick=showHistory

function tries(misses){return misses===1?'Try again · 2 guesses left':misses===2?'One more guess before the answer appears.':''}
let reviewing=false,quizMode=null
const chooser=$('#chooser')
function chooseMode(start,required=false){
 readQuestion(null)
 chooser.oncancel=e=>{
  if(required)e.preventDefault()
  else if(!$('#play').hidden)presentTicker()
 }
 for(const button of chooser.querySelectorAll('[data-choice]')){
  const mode=button.dataset.choice
  button.disabled=mode!=='Text'&&!window.Audio
  button.onclick=()=>{
   quizMode=mode
   $('#voice span').textContent=mode
   $('#voice').ariaLabel='Change quiz mode, currently '+mode
   chooser.close()
   start()
  }
 }
 if(!chooser.open)chooser.showModal()
}
function presentTicker(){
 const listen=quizMode==='Voice'
 const heading=$('#ticker')
 heading.textContent=listen?'':state.ticker
 if(listen)heading.innerHTML=icon('wave')
 $('#label').textContent=listen?'LISTEN TO THE TICKER':'TICKER SYMBOL'
 $('#replay').hidden=quizMode==='Text'
 readQuestion(quizMode==='Text'?null:state.ticker)
}
$('#voice').onclick=()=>chooseMode(()=>{if(!$('#play').hidden)presentTicker()})

function showRecap(panel){
 panel.innerHTML='<h2>First round complete</h2><p></p><button class="primary"></button><div class="recapList"></div>'
 panel.querySelector('p').textContent=state.recap.length?'Missed or hinted · '+state.remaining+' left to practice':'All answers correct on your first try.'
 const button=panel.querySelector('button')
 button.textContent=state.ticker?'Start review':'View all answers'
 button.onclick=state.ticker?()=>{reviewing=true;render();window.scrollTo(0,0);$('#answer').focus({preventScroll:true})}:stats
 for(const item of state.recap){
  const row=document.createElement('div')
  row.className='recapRow'
  row.innerHTML='<strong></strong><span></span><small></small>'
  row.firstChild.textContent=item.ticker
  row.children[1].textContent=item.name
  const reason=item.hinted?'Used hint':item.skipped?(item.missed?'Skipped · Missed':'Skipped'):'Missed'
  row.lastChild.textContent=reason+(item.solved?' · Solved':'')
  if(item.solved)row.classList.add('solved')
  panel.lastChild.append(row)
 }
 window.scrollTo(0,0)
}
// Regular questions are persisted by the server or Pages adapter.
// Keep the ungraded retry in this browser until the full set is submitted.
const retryKey='tickerIQ-retry-v1',hintKey='tickerIQ-hint-v1'
function saveRetry(){
 const {session,order,final,retryAnswers,items,day,second}=state
 if(final.length===order.length)localStorage.removeItem(retryKey)
 else localStorage.setItem(retryKey,JSON.stringify({session,order,final,retryAnswers,items,day,second}))
}
async function restoreProgress(current){
 const retry=JSON.parse(localStorage.getItem(retryKey)||'null')
 if(retry){
  const latest=window.pagesQuiz?pagesQuiz.results()[0]:(await (await fetch('/api/history')).json())[0]
  if(latest?.id===retry.session&&latest.final.length===current.size&&
     retry.order.length===current.size&&retry.final.length<current.size&&
     latest.final.every(row=>retry.order.includes(row.ticker))){
   return {...current,...retry,practice:true,phase:'final',ticker:retry.order[retry.final.length]}
  }
  localStorage.removeItem(retryKey)
 }
 const clue=JSON.parse(localStorage.getItem(hintKey)||'null')
 if(clue&&current.phase==='daily'&&clue.session===current.session&&clue.ticker===current.ticker)
  current.clue=clue
 return current
}
function retryQuiz(){
 const order=state.items.map(row=>row.ticker)
 for(let i=order.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[order[i],order[j]]=[order[j],order[i]]
 }
 state={...state,practice:true,retryAnswers:{},order,final:[],phase:'final',ticker:order[0],misses:0,answer:null}
 saveRetry()
 render()
 window.scrollTo(0,0)
 $('#answer').focus({preventScroll:true})
}
function finalScore(panel){
 const missed=state.final.filter(row=>!row.ok),score=state.size-missed.length
 panel.innerHTML='<h2>Final check complete</h2>'+nums(['This round',score+' / '+state.size],['Best score',(state.best??score)+' / '+state.size])+'<p></p><div class="recapList"></div><button id="allAnswers">View all answers</button><button class="primary" id="retryQuiz">↻ Retry Quiz</button><button class="primary" id="nextQuiz">New Quiz</button>'
 panel.querySelector('p').textContent=score===state.size?'You got all '+state.size+'. Great work!':'Here are the tickers you missed in this quiz.'
 if(!state.practice&&state.mastery===1000)panel.querySelector('p').textContent='All 1,000 mastered! Keep practicing with another quiz.'
 else if(!state.practice&&!state.second&&state.spCount===500)panel.querySelector('p').textContent='S&P 500 mastered! The next 500 are unlocked.'
 if(state.practice){
  panel.querySelector('h2').textContent=state.improved?'New best score!':'Retry complete'
  panel.querySelector('p').textContent=state.improved?'Your new best counts toward mastery.':'Your previous best still counts toward mastery.'
 }
 $('#nextQuiz').onclick=()=>{window.scrollTo(0,0);init()}
 $('#retryQuiz').onclick=()=>chooseMode(retryQuiz)
 for(const item of missed){
  const row=document.createElement('div')
  row.className='recapRow'
  row.innerHTML='<strong></strong><span></span><small></small>'
  row.firstChild.textContent=item.ticker
  row.children[1].textContent=item.name
  row.lastChild.textContent='Missed'
  panel.querySelector('.recapList').append(row)
 }
 panel.querySelector('button').onclick=stats
 window.scrollTo(0,0)
}
function updateHint(level,clue=''){
 hintLevel=level
 $('#clue').textContent=clue
 $('#hint span').textContent=level?'Hint '+level+'/3':'Hint'
 $('#hint').hidden=state.phase!=='daily'||!!state.practice
 $('#hint').disabled=$('#hint').hidden||level===3
}
function render(reveal=false){
 updateHint(state.clue?.level||0,state.clue?.text)
 const {ticker,day,size,phase}=state,last=state.answer,done=phase==='complete'&&!reveal
 const group=state.second?'Next 500':'S&P 500'
 const amount=state.second?state.mastery-state.spCount:state.spCount
 $('#pool').textContent=group+' · '+amount+'/500'
 $('#overall').textContent=state.mastery+'/1,000 mastered'
 $('#meter').value=state.mastery
 const resume=state.items.length||state.misses||state.clue
 $('#saveLocation').textContent=window.pagesQuiz?'Autosaves in this browser':state.practice?'Retry autosaves in this browser':'Autosaves on this Mac'
 $('#startProgress').textContent=resume?'Resume '+(phase==='final'?(state.practice?'Retry · ':'Final Check · ')+(state.final.length+1)+'/'+size:phase==='review'?'review · '+state.remaining+' left':'quiz · '+(state.items.length+1)+'/'+size):'New quiz · '+group+' · '+state.mastery+' of 1,000 mastered'
 const final=reveal?last.isFinal:phase==='final'||done
 const items=final?state.final:state.items,n=items.length
 $('#date').textContent=new Date(day+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}).toUpperCase()
 const recap=done||(!reveal&&phase==='review'&&!reviewing)
 $('main').classList.toggle('recapping',recap)
 if(!recap&&!reveal&&!quizMode){
  $('#play').hidden=true
  $('#ticker').textContent=''
  chooseMode(()=>render(),true)
  return
 }
 const review=!final && n===size && ticker && reviewing
 $('#mode').textContent=state.practice?'Retry Quiz':final?'Final check':review?'Review':'Quiz'
 $('#carry').textContent=final&&!done?'One guess per ticker':''
 $('#count').innerHTML=review?state.remaining+' left':'<strong>'+String(Math.min(size,n+Number(!reveal))).padStart(2,'0')+'</strong> / '+size
 $('#bars').innerHTML=Array.from({length:size},(_,i)=>'<span class="'+(i<n?items[i].ok?'on':'pass':i===n&&!reveal?'on':'')+'"></span>').join('')
 const symbol=done?items.filter(i=>i.ok).length+'/'+size:(reveal?last.ticker:ticker)
 $('#ticker').textContent=symbol;$('#ticker').style.fontSize='min('+Math.min(136,515/symbol.length)+'px,'+Math.min(24,85/symbol.length)+'vw,16vh)'
 $('#label').textContent=done?'SOLVED':reveal?last.ok?'CORRECT':'ANSWER REVEALED':'TICKER SYMBOL'
 $('.target').classList.toggle('success',Boolean(reveal&&last.ok))
 $('#play').hidden=recap||reveal;$('#answer').value='';$('#feedback').textContent=tries(state.misses)
 if($('#play').hidden)readQuestion(null)
 else presentTicker()
 const r=$('#result');r.hidden=!$('#play').hidden
 if(done){finalScore(r)}
 else if(recap){showRecap(r)}
 else if(reveal){
 r.innerHTML='<h2></h2>'+nums(['Stock price',''],['P/E ratio',''])+'<small></small>'+(last.needsRetry?'<div class="retry">Hint used · Retry without hints in review.</div>':last.ok?'':'<div class="retry">You’ll see this ticker again.</div>')+'<button class="primary">'+(final?(ticker?'Next ticker':'See final score'):phase==='final'?'Start final check':n===size&&!reviewing?'See recap':ticker?(ticker===last.ticker?'Try again':'Next ticker'):'See results')+icon('arrow')+'</button>'
 r.querySelector('h2').textContent=last.name
 const values=r.querySelectorAll('strong')
 values[0].textContent='$'+last.price
 values[1].textContent=last.pe
 r.querySelector(':scope > small').textContent=last.asof
 r.querySelector('button').onclick=()=>{render();if(!$('#play').hidden)$('#answer').focus({preventScroll:true})}
 r.querySelector('button').focus({preventScroll:true})
 }}
async function init(){try{
 quizMode=null
 state=window.pagesQuiz?await pagesQuiz.load():await (await fetch('/api/state',{cache:'no-store'})).json()
 state=await restoreProgress(state)
 reviewing=state.phase==='review'
 $('#result').hidden=true
 render()
}catch{modal('Quiz unavailable','<p>Check your connection and browser storage, then reload the page.</p>')}}
async function submit(action){
 if(busy||!state?.ticker||(action==='hint'&&(hintLevel>=3||state.phase!=='daily'||state.practice)))return
 busy=true;tone(360);if(action==='guess')$('#feedback').textContent='Checking…'
 try{
 const request={action,level:hintLevel+1,session:state.session,practice:!!state.practice,ticker:state.ticker,guess:$('#answer').value}
 if(state.practice&&state.final.length===state.size-1){
  request.retryAnswers={...state.retryAnswers,[state.ticker]:request.guess}
 }
 const data=window.pagesQuiz?pagesQuiz.answer(request):await(await fetch('/api/answer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request)})).json()
 if(data.stale||data.blocked)return await init()
 if(data.hint){
  state.clue={session:state.session,ticker:state.ticker,level:hintLevel+1,text:data.hint}
  localStorage.setItem(hintKey,JSON.stringify(state.clue))
  updateHint(state.clue.level,data.hint)
  $('#answer').focus()
 }
 else if(data.wrong){$('#feedback').textContent=tries(data.misses);$('#answer').select()}
 else{
  if(state.practice){
   state.retryAnswers[state.ticker]=request.guess
   if(data.best!==undefined){
    const {best,improved,mastery,spCount}=data
    Object.assign(state,{best,improved,mastery,spCount})
   }
   state.answer=data.answer
   state.final.push(data.answer)
   state.ticker=state.order[state.final.length]||null
   if(!state.ticker)state.phase='complete'
   saveRetry()
  }else{
   if(state.clue)localStorage.removeItem(hintKey)
   state=data
  }
  const missedFinal=data.answer.isFinal&&!data.answer.ok
  render(!missedFinal)
  if(missedFinal&&state.ticker)$('#answer').focus({preventScroll:true})
  tone(data.answer.ok?760:240)
 }
 }catch{$('#feedback').textContent='Connection lost. Please try again.'}
 finally{busy=false}}
$('form').onsubmit=e=>{e.preventDefault();if($('#answer').value.trim())submit('guess')}
$('#hint').onclick=()=>submit('hint')
init().then(()=>{
 if(window.pagesQuiz&&location.hash==='#reset'){
  history.replaceState(null,'',location.pathname+location.search)
  showHistory()
 }
})
window.addEventListener('pageshow',event=>{if(event.persisted)init()})
