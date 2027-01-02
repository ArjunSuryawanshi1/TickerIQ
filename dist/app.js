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
$('#help').onclick=()=>modal('How to play','<p>Quick Quiz gives you five stocks with one guess each, no hints and no extra Final Check. Standard uses 15 stocks with review. Choose Voice, Text, or Both before starting. Use the waveform in the header to change modes. Tap Read aloud to replay the prerecorded ticker. The speaker icon controls sound effects separately.</p><p>Name the company behind each ticker. Minor spelling mistakes and recognizable short names count. Press Enter or tap the arrow to submit. Three wrong guesses reveal the answer automatically. Each retry in review gives you three fresh guesses.</p><p>Tap Hint for initials, then tap twice more to uncover more letters. Very short names get extra clues. Hints never cost a guess. After the first round, retry every ticker you needed a hint for, even if you got it right. Hints also work in review. Each hint tap is counted, and the ticker comes back until you solve it without a hint. Choose when to start Final Check. Final Check and Retry Quiz have no hints. Then take one final check of the same tickers in shuffled order. You get one guess per ticker in Final Check. Missed answers appear at the end. Reopen the site to resume an unfinished quiz or start a new one after Final Check.</p><p>Open History → Quiz scores to retry a completed quiz. Only a higher score replaces your best. Completed counts unique correct answers from your best Final Checks. Press Continue when you are ready. Open Company summaries on the results screen to review one card every 15 seconds. Pause or replay whenever you like. After each quiz, enter the ticker for each company in a separate shuffled round. You get one guess per company and a separate score. Saturday Mastery asks for the ticker of each company first answered since Sunday. The weekly quiz uses New York time and has no question limit. Each correct ticker leaves the Mastery quiz permanently. A stock counts toward Mastery once you get it right both ways. The next 500 stocks begin after all 500 S&amp;P tickers have appeared. '+(window.pagesQuiz?'Progress is saved in this browser.':'Regular quizzes are shared on this server. Unfinished retries and visible hints stay in this browser.')+'</p>')
$('#source').onclick=()=>modal('Market data','<p>The first 500 are S&amp;P 500 companies as of December 23, 2026, one ticker per company. The next 500 come from the original <a href="https://companiesmarketcap.com/usa/largest-companies-in-the-usa-by-market-cap/">market cap list</a>.</p><p>Profiles include industry and employee data from TradingView. Prices and trailing P/E are delayed snapshots from TradingView or Stock Analysis. Unavailable quotes use the catalog price.</p>')
const nums=(...pairs)=>'<div class="numbers">'+pairs.map(([label,value])=>'<div><small>'+label+'</small><strong>'+value+'</strong></div>').join('')+'</div>'
function updateTotals(){
 $('#pool').textContent='Completed · '+state.completed+'/1,000'
 $('#overall').textContent='Mastery · '+state.mastery+'/1,000'
 $('#meter').value=state.mastery
 $('#startTotals').textContent=$('#pool').textContent+' · '+$('#overall').textContent
 $('#weeklyStart').hidden=!weeklyPending()
 showReverseResume()
}
function totals(){
 return nums(['Completed',state.completed+'/1,000'],['Mastery',state.mastery+'/1,000'])
}
let profiles={}
function spotlight({ticker,name,ok,price,pe,asof,needsRetry,isFinal}){
 const panel=$('#companySpotlight')
 readQuestion(null)
 panel.className=ok?'success':''
 $('#spotStatus').textContent=(ok?'CORRECT':'ANSWER')+'  ·  '+ticker
 $('#spotName').textContent=name
 $('#spotQuote').textContent=price?'$'+price+'   ·   P/E '+(pe??'N/A'):''
 $('#spotSource').textContent=asof||''
 $('#spotRetry').textContent=needsRetry?'Hint used · Try this one again without hints in review.':!ok&&isFinal===false?'You’ll see this ticker again.':''
 panel.oncancel=e=>e.preventDefault()
 return new Promise(resolve=>{
  const button=$('#spotContinue')
  button.onclick=()=>{
   panel.close()
   resolve()
  }
  panel.showModal()
  panel.scrollTop=0
  button.focus({preventScroll:true})
 })
}
function addSummaries(panel,companies){
 if(!companies.length)return
 const open=document.createElement('button')
 open.className='stockSummaries'
 open.textContent='Company summaries · '+companies.length+' cards'
 open.onclick=()=>showCards(companies)
 panel.append(open)
}
function showCards(companies){
 const deck=$('#summaryDeck'),pause=$('#cardPause'),prev=$('#cardPrev'),next=$('#cardNext')
 let index=0,paused=false,finished=false,timer
 function sync(){
  if(finished)return
  if(paused||document.hidden)timer.pause()
  else timer.play()
  pause.textContent=paused?'Resume':'Pause'
 }
 function display(i){
  timer?.cancel()
  index=i
  finished=false
  const [ticker,name]=companies[i]
  $('#cardCount').textContent='CARD '+(i+1)+' / '+companies.length+'  ·  15 SEC'
  $('#cardTicker').textContent=ticker
  $('#cardName').textContent=name
  $('#cardText').textContent=profiles[ticker]||'Summary unavailable.'
  prev.disabled=i===0
  next.textContent=i===companies.length-1?'Done':'Next →'
  deck.scrollTop=0
  timer=$('#cardTime').animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:15000,fill:'forwards'})
  timer.onfinish=event=>{
   if(!deck.open||timer!==event.target)return
   if(index+1<companies.length)return display(index+1)
   finished=true
   pause.textContent='Replay'
   $('#cardCount').textContent='COMPLETE · '+companies.length+' CARDS'
  }
  sync()
 }
 prev.onclick=()=>{if(index>0)display(index-1)}
 next.onclick=()=>index+1<companies.length?display(index+1):deck.close()
 pause.onclick=()=>{
  if(finished){paused=false;display(0);return}
  paused=!paused
  sync()
 }
 $('#deckClose').onclick=()=>deck.close()
 deck.onclose=()=>{
  timer.cancel()
  document.removeEventListener('visibilitychange',sync)
 }
 document.addEventListener('visibilitychange',sync)
 deck.showModal()
 display(0)
}
function stats(round=state){
 modal('Quiz answers',totals()+'<p>Correct Final Check answers count once per stock.</p>')
for(const r of round.items){let line=document.createElement('div');line.className='review';line.innerHTML='<b></b><span></span>';line.firstChild.textContent=r.ticker;line.lastChild.textContent=r.name+(r.price?' · $'+r.price+' · P/E '+r.pe:'')+(r.ok?'':' · Retry');$('article').append(line)}}
async function showHistory(){
 if(!state)return
 modal('History',totals()+
  '<p id="summary"></p><div class="historyTabs"><button id="stocksTab" aria-pressed="true">All stocks</button><button id="roundsTab" aria-pressed="false">Quiz scores</button></div><input id="lookup" type="search" placeholder="Search by ticker or company" aria-label="Search quiz history"><div id="historyList">Loading…</div>')
 const list=$('#historyList'),search=$('#lookup')
 try{
  const rounds=window.pagesQuiz?pagesQuiz.results():await (await fetch('/api/history')).json()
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
  $('#summary').textContent=scores.size+' stocks answered, including unfinished quizzes. Mastery requires a correct answer in both directions.'
  let byQuiz=false
  function tab(byRound){
   byQuiz=byRound
   $('#stocksTab').setAttribute('aria-pressed',String(!byQuiz))
   $('#roundsTab').setAttribute('aria-pressed',String(byQuiz))
   $('#summary').textContent=byQuiz?(state.practice?'Finish your current retry before starting another.':'Retry a completed quiz to improve mastery. Only a higher score changes your best.') : scores.size+' stocks answered, including unfinished quizzes. Mastery requires a correct answer in both directions.'
   search.hidden=byQuiz
   search.value=''
   drawHistory()
   list.scrollTop=0
  }
  $('#stocksTab').onclick=()=>tab(false)
  $('#roundsTab').onclick=()=>tab(true)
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
   if(!byQuiz){
    for(const r of scores.values())if((r.ticker+' '+r.name).toLowerCase().includes(term))
     row(list,r,r.tries?r.wins+' / '+r.tries+' correct':'In progress')
   }else for(const round of rounds){
    if(!round.items.length)continue
    const details=document.createElement('details'),label=document.createElement('summary')
    const [date,number]=round.id.split('~')
    const stamp=new Date(date.slice(0,10)+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
    const wins=round.final.filter(r=>r.ok).length
    const score=round.final.length?(round.complete?'Best ':'')+wins+'/'+round.final.length+' correct':round.items.length+' seen'
    const original=round.originalScore==null?'':'First '+round.originalScore+'/'+round.final.length+' · '
    label.textContent=stamp+(round.complete&&round.final.length===5?' · Quick Quiz ':' · Quiz ')+Number(number||1)+' · '+original+score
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
    if(round.complete){
     const retry=document.createElement('button')
     retry.className='historyRetry'
     retry.textContent='↻ Retry quiz · '+round.final.length+' stocks'
     retry.ariaLabel='Retry '+stamp+' quiz '+Number(number||1)
     retry.disabled=!!state.practice
     retry.onclick=()=>{
      if(busy||state.practice)return
      dialog.close()
      $('#lastScore').hidden=true
      $('#startProgress').textContent='Retry · '+stamp+' · '+round.final.length+' stocks'
      chooseMode(()=>{
       state={...state,session:round.id,day:date,size:round.final.length,
        items:round.items.filter(item=>round.checks.has(item.ticker)),clue:null}
       retryQuiz()
      },true)
     }
     list.append(retry)
    }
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
function selectLength(quick){
 state.size=quick?5:15
 state.phase=quick?'final':'daily'
 state.ready=quick
 $('#quickRound').setAttribute('aria-pressed',String(quick))
 $('#fullRound').setAttribute('aria-pressed',String(!quick))
 $('#startProgress').textContent=quick?'5 tickers · One guess each · No hints':'15 tickers · Review and Final Check'
 if(!$('#lastScore').hidden)$('#nextQuiz').textContent=quick?'Start Quick Quiz · 5 stocks':'Start new quiz · 15 stocks'
}
$('#quickRound').onclick=()=>selectLength(true)
$('#fullRound').onclick=()=>selectLength(false)
function chooseMode(start,required=false,fresh=false){
 $('#lengthChoice').hidden=!fresh
 if(fresh)selectLength(false)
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
   $('#lastScore').hidden=true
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
 button.onclick=state.ticker?()=>{reviewing=true;render();window.scrollTo(0,0);$('#answer').focus({preventScroll:true})}:()=>stats()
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
  const rounds=window.pagesQuiz?pagesQuiz.results():await (await fetch('/api/history')).json()
  const savedRound=rounds.find(r=>r.id===retry.session)
  if(savedRound&&savedRound.final.length===retry.order.length&&
     retry.final.length<retry.order.length&&
     savedRound.final.every(row=>retry.order.includes(row.ticker))){
   return {...current,...retry,size:retry.order.length,second:current.second,practice:true,phase:'final',ticker:retry.order[retry.final.length]}
  }
  localStorage.removeItem(retryKey)
 }
 const clue=JSON.parse(localStorage.getItem(hintKey)||'null')
 if(clue&&['daily','review'].includes(current.phase)&&clue.session===current.session&&clue.ticker===current.ticker)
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
function newQuiz(){
 if(busy)return
 if(state?.phase!=='complete'){
  modal('Finish this quiz first','<p>Complete the final check to unlock 15 different stocks. Your progress is saved.</p>')
  return
 }
 window.scrollTo(0,0)
 init()
}
$('#newQuiz').onclick=newQuiz
function lastScore(round,mode){
 const panel=$('#lastScore')
 panel.hidden=false
 const missed=round.final.filter(row=>!row.ok),score=round.size-missed.length
 panel.innerHTML='<strong></strong><div class="recapList"></div><button id="nextQuiz">Start new quiz · 15 stocks</button><div class="lastActions"><button id="allAnswers">View answers</button><button id="retryQuiz">Retry last quiz</button></div>'
 panel.querySelector('strong').textContent='Quiz complete · '+score+'/'+round.size+' ('+Math.round(score*100/round.size)+'%)'+(round.practice?' · Best '+round.best+'/'+round.size:'')
 if(state.items.length||state.clue||state.misses)$('#nextQuiz').textContent='Continue current quiz'
 $('#nextQuiz').onclick=()=>chooser.querySelector('[data-choice="'+mode+'"]').click()
 $('#retryQuiz').onclick=()=>{
  panel.hidden=true
  $('#startProgress').textContent='Retry last quiz · '+round.size+' stocks'
  chooseMode(()=>{state={...round,mastery:state.mastery,completed:state.completed};retryQuiz()},true)
 }
 for(const item of missed){
  const row=document.createElement('div')
  row.className='recapRow'
  row.innerHTML='<strong></strong><span></span><small></small>'
  row.firstChild.textContent=item.ticker
  row.children[1].textContent=item.name
  row.lastChild.textContent='Missed'
  panel.querySelector('.recapList').append(row)
 }
 addSummaries(panel,round.final.map(r=>[r.ticker,r.name]))
 $('#allAnswers').onclick=()=>stats(round)
 chooser.scrollTop=0
 window.scrollTo(0,0)
}
function showQuizChoice(panel){
 const daily=state.items.reduce((n,r)=>n+(r.dailyHints||0),0)
 const review=state.items.reduce((n,r)=>n+(r.reviewHints||0),0)
 const helped=state.items.filter(r=>r.hinted)
 panel.innerHTML='<div class="tag">REVIEW COMPLETE</div><h2>Take the final quiz now?</h2>'+
  nums(['First round hints',daily],['Review hints',review])+
  '<p></p><button class="primary">Take the quiz</button><button id="later">Not now</button>'
 const note=panel.querySelector('p')
 const total=daily+review
 note.textContent=(total?total+' hint'+(total===1?'':'s')+' used across '+helped.length+' ticker'+(helped.length===1?'':'s')+'. ':'You used no hints. ')+
  'The quiz has '+state.size+' tickers, one guess each and no hints.'
 const start=panel.querySelector('.primary')
 start.onclick=()=>{
  state.ready=true
  render()
  if(quizMode)$('#answer').focus({preventScroll:true})
 }
 $('#later').onclick=()=>{
  panel.querySelector('h2').textContent='Your quiz is saved'
  note.textContent='Come back when you’re ready. Your score hasn’t changed.'
  start.textContent='Start final quiz'
  $('#later').remove()
  const study=document.createElement('button')
  study.id='study'
  study.textContent='Review all '+state.size+' answers'
  study.onclick=()=>stats()
  panel.append(study)
 }
 window.scrollTo(0,0)
}
function updateHint(level,clue=''){
 hintLevel=level
 $('#clue').textContent=clue
 $('#hint span').textContent=level?'Hint '+level+'/3':'Hint'
 $('#hint').hidden=!['daily','review'].includes(state.phase)||!!state.practice
 $('#hint').disabled=$('#hint').hidden||level===3
}
function render(){
 updateHint(state.clue?.level||0,state.clue?.text)
 const {ticker,day,size,phase}=state
 const group=state.second?'Next 500':'S&P 500'
 updateTotals()
 const resume=state.items.length||state.misses||state.clue
 $('#saveLocation').textContent=window.pagesQuiz?'Autosaves in this browser':state.practice?'Retry autosaves in this browser':'Autosaves on this Mac'
 $('#startProgress').textContent=resume?'Resume '+(phase==='final'?(state.practice?'Retry · ':size===5?'Quick Quiz · ':'Final Check · ')+(state.final.length+1)+'/'+size:phase==='review'?'review · '+state.remaining+' left':'quiz · '+(state.items.length+1)+'/'+size):'New quiz · '+group+' · 15 stocks'
 const final=phase==='final'
 const items=final?state.final:state.items,n=items.length
 $('#date').textContent=new Date(day+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}).toUpperCase()
 const decision=phase==='final'&&!state.practice&&!state.final.length&&!state.ready
 if(decision){
  readQuestion(null)
  $('main').classList.add('recapping')
  $('#play').hidden=true
  $('#ticker').textContent=''
  $('#mode').textContent='Review complete'
  $('#count').textContent=size+' / '+size
  $('#bars').replaceChildren()
  $('#carry').textContent=''
  $('#result').hidden=false
  showQuizChoice($('#result'))
  return
 }
 const recap=phase==='review'&&!reviewing
 $('main').classList.toggle('recapping',recap)
 if(!recap&&!quizMode){
  $('#play').hidden=true
  $('#ticker').textContent=''
  chooseMode(()=>render(),true,!resume&&phase==='daily'&&size===15)
  return
 }
 const review=!final && n===size && ticker && reviewing
 $('#mode').textContent=state.practice?'Retry Quiz':size===5?'Quick Quiz':final?'Final check':review?'Review':'Quiz'
 $('#carry').textContent=final?'One guess per ticker':''
 $('#count').innerHTML=review?state.remaining+' left':'<strong>'+String(Math.min(size,n+1)).padStart(2,'0')+'</strong> / '+size
 $('#bars').innerHTML=Array.from({length:size},(_,i)=>'<span class="'+(i<n?items[i].ok?'on':'pass':i===n?'on':'')+'"></span>').join('')
 const symbol=ticker
 $('#ticker').textContent=symbol;$('#ticker').style.fontSize='min('+Math.min(136,515/symbol.length)+'px,'+Math.min(24,85/symbol.length)+'vw,16vh)'
 $('#label').textContent='TICKER SYMBOL'
 $('#play').hidden=recap;$('#answer').value='';$('#feedback').textContent=tries(state.misses)
 if($('#play').hidden)readQuestion(null)
 else presentTicker()
 const r=$('#result');r.hidden=!$('#play').hidden
 if(recap){showRecap(r)}
}
async function init(completed){try{
 const previousMode=quizMode
 if(!Object.keys(profiles).length)profiles=await fetch('summaries.json').then(r=>r.json()).catch(()=>({}))
 $('#lastScore').hidden=true
 quizMode=null
 state=window.pagesQuiz?await pagesQuiz.load():await (await fetch('/api/state',{cache:'no-store'})).json()
 state=await restoreProgress(state)
 reviewing=state.phase==='review'
 $('#result').hidden=true
 render()
 if(completed){
  if(!chooser.open)chooseMode(()=>render(),true)
  lastScore(completed,previousMode)
 }
 const next=reverseQueue()[0]
 if(next&&completed)await startMastery(true,next)
 else if(!next&&weeklyPending())await startMastery(true)
}catch{modal('Quiz unavailable','<p>Check your connection and browser storage, then reload the page.</p>')}}
async function submit(action){
 if(busy||!state?.ticker||(action==='hint'&&(hintLevel>=3||!['daily','review'].includes(state.phase)||state.practice)))return
 busy=true;tone(360);if(action==='guess')$('#feedback').textContent='Checking…'
 try{
 const request={action,quick:state.size===5,level:hintLevel+1,session:state.session,practice:!!state.practice,ticker:state.ticker,guess:$('#answer').value}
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
    const {best,improved,mastery,completed,spCount}=data
    Object.assign(state,{best,improved,mastery,completed,spCount})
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
  if(state.phase==='complete')queueReverse(state)
  if(state.phase==='complete'&&saturday()){
   const score=state.final.filter(r=>r.ok).length
   localStorage.setItem('tickerIQ-forward',JSON.stringify({week:saturday(),score,size:state.size,pending:true}))
  }
  tone(data.answer.ok?760:240)
  await spotlight(data.answer)
  if(state.phase==='complete')await init(state)
  else{
   render()
   if(!$('#play').hidden)$('#answer').focus({preventScroll:true})
  }
 }
 }catch{$('#feedback').textContent='Connection lost. Please try again.'}
 finally{busy=false}}
$('form').onsubmit=e=>{e.preventDefault();if($('#answer').value.trim())submit('guess')}
$('#hint').onclick=()=>submit('hint')
window.addEventListener('pageshow',event=>{if(event.persisted)init()})

function saturday(now=new Date()){
 const date=now.toLocaleDateString('sv-SE',{timeZone:'America/New_York'})
 return new Date(date+'T12:00:00Z').getUTCDay()===6?date:null
}
function weeklyPending(week=saturday()){
 if(!week)return false
 const forward=JSON.parse(localStorage.getItem('tickerIQ-forward')||'null')
 if(forward?.week!==week)return false
 const saved=JSON.parse(localStorage.getItem('tickerIQ-weekly-v1')||'null')
 return saved?.week!==week||saved.answers.length<saved.order.length||!!forward.pending
}
function reverseDeck(rounds,saved,week){
 const names=new Map(),passed=new Set(),first=new Map()
 const start=new Date(Date.parse(week+'T12:00:00Z')-6*86400000).toISOString().slice(0,10)
 for(const round of rounds)for(const item of round.items){
  const t=item.ticker,date=item.learnedOn||round.id.slice(0,10)
  if(item.reverseOK)passed.add(t)
  if(item.name)names.set(t,item.name)
  if(!first.has(t)||date<first.get(t))first.set(t,date)
 }
 const eligible=t=>names.has(t)&&first.get(t)>=start&&first.get(t)<=week
 const run=saved?.week===week&&saved.order.every(eligible)?saved:{week,order:[],answers:[]}
 const n=run.answers.length
 run.order=run.order.filter((t,i)=>i<n||!passed.has(t))
 const used=new Set(run.order)
 const extra=[...names.keys()].filter(t=>eligible(t)&&!used.has(t)&&!passed.has(t))
 for(let i=extra.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[extra[i],extra[j]]=[extra[j],extra[i]]
 }
 run.order.push(...extra)
 return {run,names}
}
const reverseQueueKey='tickerIQ-company-rounds-v1'
function reverseQueue(){
 return JSON.parse(localStorage.getItem(reverseQueueKey)||'[]')
}
function queueReverse(round){
 const order=round.final.map(r=>r.ticker)
 for(let i=order.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[order[i],order[j]]=[order[j],order[i]]
 }
 const run={session:round.session,order,answers:[],companies:round.final.map(r=>[r.ticker,r.name||round.items.find(item=>item.ticker===r.ticker)?.name]),
  score:round.final.filter(r=>r.ok).length,size:order.length}
 const queue=reverseQueue().filter(r=>r.session!==round.session)
 localStorage.setItem(reverseQueueKey,JSON.stringify([run,...queue]))
}
function showReverseResume(){
 const run=reverseQueue()[0],button=$('#resumeReverse')
 button.hidden=!run
 if(run)button.textContent='Resume company → ticker · '+(run.answers.length+1)+' / '+run.size
}
async function startMastery(auto=false,followUp=null){
 const week=saturday()
 if((!followUp&&!week)||!state||(!auto&&busy)||dialog.open||!$('#weekly').hidden)return
 const reverseKey='tickerIQ-weekly-v1'
 const panel=$('#reverse')
 const restoreChooser=chooser.open
 function leave(){
  $('#weekly').hidden=true
  $('body').classList.remove('weeklyActive')
  panel.replaceChildren()
  if(restoreChooser&&!chooser.open)chooser.showModal()
 }
 try{
  let run=followUp,names,forward=followUp
  if(followUp){
   names=new Map(run.companies)
  }else{
   const rounds=window.pagesQuiz?pagesQuiz.results():await (await fetch('/api/history')).json()
   ;({run,names}=reverseDeck(rounds,JSON.parse(localStorage.getItem(reverseKey)||'null'),week))
   forward=JSON.parse(localStorage.getItem('tickerIQ-forward')||'null')
   if(forward?.week!==week)return
  }
  const {order,answers}=run
  $('#weekly .tag').textContent=followUp?'REVERSE QUIZ':'SATURDAY MASTERY'
  $('#forwardScore').textContent='Ticker → company · '+forward.score+'/'+forward.size+' complete'
  const save=()=>{
   if(followUp){
    const queue=reverseQueue().filter(r=>r.session!==run.session)
    if(answers.length<order.length)queue.unshift(run)
    localStorage.setItem(reverseQueueKey,JSON.stringify(queue))
    showReverseResume()
    return
   }
   localStorage.setItem(reverseKey,JSON.stringify(run))
   if(forward.pending){
    forward.pending=false
    localStorage.setItem('tickerIQ-forward',JSON.stringify(forward))
   }
   $('#weeklyStart').hidden=answers.length===order.length
  }
  if(auto&&order.length===answers.length){save();return}
  if(!order.length){
   modal('Saturday Mastery','<p>No new companies to practice yet. Answer some regular quiz questions to add stocks.</p>')
   return
  }
  readQuestion(null)
  if(restoreChooser)chooser.close()
  $('body').classList.add('weeklyActive')
  $('#weekly').hidden=false
  window.scrollTo(0,0)
  function draw(){
   const index=answers.length
   if(index===order.length){
    save()
    panel.innerHTML=nums([followUp?'Company → ticker':'This round',answers.filter(Boolean).length+'/'+index],['Mastery',state.mastery+'/1,000'])+'<button class="primary">Back to quiz</button><div class="recapList"></div>'
    const back=panel.querySelector('button')
    back.onclick=leave
    if(followUp&&weeklyPending()){
     back.textContent='Continue to Saturday Mastery'
     back.onclick=()=>{leave();startMastery(true)}
    }
    answers.forEach((ok,i)=>{
     if(ok)return
     const row=document.createElement('div')
     row.className='review'
     row.textContent=names.get(order[i])+' · '+order[i]
     panel.lastChild.append(row)
    })
    addSummaries(panel,order.map(t=>[t,names.get(t)]))
    return
   }
   const ticker=order[index]
   panel.innerHTML='<div class="tag">COMPANY → TICKER</div><progress aria-label="Mastery quiz progress"></progress><small></small><h3></h3><form><input required aria-label="Ticker symbol" placeholder="Enter ticker" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="16"><button class="primary" aria-label="Submit ticker">'+icon('arrow')+'</button></form><p role="status">Get both directions right to master a stock.</p><button class="pause">Save and close</button>'
   const meter=panel.querySelector('progress'),form=panel.querySelector('form'),input=form.querySelector('input'),note=panel.querySelector('p')
   meter.max=order.length
   meter.value=index
   panel.querySelector('small').textContent=(index+1)+' / '+order.length+' · '+state.mastery+'/1,000 mastered'
   panel.querySelector('h3').textContent=names.get(ticker)
   panel.querySelector('.pause').onclick=leave
   input.focus()
   form.onsubmit=async e=>{
    e.preventDefault()
    if(input.disabled||!input.value.trim())return
    input.disabled=true
    panel.querySelector('.pause').disabled=true
    const request={action:'reverse',ticker,guess:input.value.trim()}
    try{
     const data=window.pagesQuiz?pagesQuiz.answer(request):await (await fetch('/api/answer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request)})).json()
     if(typeof data.ok!=='boolean')throw Error()
     answers.push(data.ok)
     try{save()}catch(error){answers.pop();throw error}
     const gained=data.mastery>state.mastery
     state.mastery=data.mastery
     state.completed=data.completed
     updateTotals()
     meter.value=answers.length
     note.textContent=(data.ok?(gained?'✓ Mastered':'✓ Correct'):'Correct ticker')+' · '+ticker
     note.className=data.ok?'hit':'miss'
     tone(data.ok?760:240)
     await spotlight({ticker,name:names.get(ticker),ok:data.ok})
     draw()
    }catch{
     input.disabled=false
     panel.querySelector('.pause').disabled=false
     note.textContent='Could not save. Please try again.'
    }
   }
  }
  save()
  draw()
 }catch{
  if(!$('#weekly').hidden)leave()
  if(!auto||followUp)modal(followUp?'Reverse quiz':'Saturday Mastery','<p>Could not load your stocks. Check your connection and browser storage.</p>')
 }
}
$('#resumeReverse').onclick=()=>startMastery(false,reverseQueue()[0])
$('#weeklyStart').onclick=()=>startMastery()
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&state)$('#weeklyStart').hidden=!weeklyPending()
})
init()
