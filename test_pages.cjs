const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const window={},store={},localStorage={getItem:k=>store[k],setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]}
const json=p=>JSON.parse(fs.readFileSync('public/'+p))
const catalog=json('catalog.json')
let date='2026-12-26'
class Clock extends Date{toLocaleDateString(){return date}}
vm.runInNewContext(fs.readFileSync('dist/browser.js','utf8'),{window,localStorage,Date:Clock,fetch:async p=>({ok:true,json:()=>json(p)})})
;(async()=>{
 const api=window.pagesQuiz
 let s=await api.load()
 function play(guess){return api.answer({ticker:s.ticker,guess,action:'guess'})}
 assert.equal(new Set(json('pools.json').flat()).size,1000)
 assert.equal(s.size,15)
 const first=s.ticker
 assert.equal(play('wrong').misses,1)
 for(let level=1;level<=3;level++){
  const hint=api.answer({ticker:first,action:'hint',level})
  assert.equal(hint.hint,catalog[first][3][level-1])
  assert.equal((await api.load()).misses,1)
 }
 date='2026-12-27'
 s=await api.load()
 assert.equal(s.ticker,first)
 assert.equal(s.misses,1)
 assert.equal(play('wrong').misses,2)
 s=play('wrong')
 assert.equal(s.items.length,1)
 const helped=s.ticker
 assert(api.answer({ticker:helped,action:'hint'}).hint)
 s=await api.load()
 for(let i=1;i<15;i++)s=play(catalog[s.ticker][0])
 s=await api.load()
 assert.equal(s.phase,'review')
 assert.equal(s.ticker,first)
 assert.equal(s.remaining,2)
 s=play(catalog[first][0])
 assert.equal(s.ticker,helped)
 assert.equal(s.phase,'review')
 for(let level=1;level<=3;level++){
  assert.equal(api.answer({ticker:helped,action:'hint',level}).hint,catalog[helped][3][level-1])
 }
 s=await api.load()
 s=play(catalog[helped][0])
 assert.equal(s.phase,'review')
 assert.equal(s.ticker,helped)
 assert.equal(s.items[1].dailyHints,1)
 assert.equal(s.items[1].reviewHints,3)
 s=play(catalog[helped][0])
 assert.equal(s.phase,'final')
 assert(api.answer({ticker:s.ticker,action:'hint'}).blocked)
 for(let i=0;i<15;i++)s=play(i?catalog[s.ticker][0]:'wrong')
 assert.equal(s.phase,'complete')
 assert.equal(s.final.filter(x=>x.ok).length,14)
 const next=await api.load()
 assert.equal(next.phase,'daily')
 assert.equal(next.spSeen,15)
 assert.equal(next.seenCount,15)
 assert(!s.items.some(r=>r.ticker===next.ticker))
 assert.equal(api.results()[0].final.filter(r=>r.ok).length,14)
 assert.equal(api.answer({session:s.session,practice:true,ticker:first,guess:catalog[first][0]}).answer.ok,true)
 assert(api.answer({session:s.session,practice:true,ticker:first,action:'hint'}).blocked)
 assert.equal(s.completed,14)
 assert.equal(s.mastery,0)
 const [sp,other]=json('pools.json')
 assert(s.items.every(r=>sp.includes(r.ticker)))
 s=next
 for(let i=0;i<15;i++)s=play(catalog[s.ticker][0])
 for(let i=0;i<7;i++)s=play(catalog[s.ticker][0])
 const resumed=await api.load()
 assert.equal(resumed.ticker,s.ticker)
 assert.equal(resumed.final.length,7)
 assert.equal(resumed.completed,14)
 assert.equal(resumed.mastery,0)
 for(let i=7;i<12;i++)s=play(catalog[s.ticker][0])
 assert.equal(api.results()[0].complete,false)
 s=await api.load()
 assert.equal(s.final.length,12)
 assert.equal(s.size,15)
 for(let i=12;i<15;i++)s=play(catalog[s.ticker][0])
 assert.equal(api.results()[0].complete,true)
 assert.equal(s.phase,'complete')
 // Exercise the shared browser checkpoint code against both history APIs.
 const app=fs.readFileSync('dist/app.js','utf8')
 const controls={}
 const select=k=>controls[k]??={remove(){this.removed=true}}
 const choice={state:{items:[{dailyHints:1,reviewHints:3,hinted:true}]},$:select,
  window:{scrollTo(){}},document:{createElement:()=>({})},quizMode:null,render(){},
  nums:(...pairs)=>JSON.stringify(pairs)}
 vm.runInNewContext(app.slice(app.indexOf('function showQuizChoice'),app.indexOf('function updateHint')),choice)
 const panel={querySelector:select,append(){}}
 choice.showQuizChoice(panel)
 assert.match(panel.innerHTML,/Review hints",3/)
 assert.match(select('p').textContent,/4 hints used across 1 ticker/)
 select('#later').onclick()
 assert.equal(choice.state.ready,undefined)
 assert.equal(select('h2').textContent,'Your quiz is saved')
 select('.primary').onclick()
 assert.equal(choice.state.ready,true)
 const checkpoint=app.slice(app.indexOf('const retryKey='),app.indexOf('function retryQuiz()'))
 const fresh=await api.load()
 for(const pages of [true,false]){
  const context={localStorage,window:pages?window:{},pagesQuiz:api,fetch:async()=>({json:()=>api.results()})}
  vm.runInNewContext(checkpoint,context)
  const order=s.items.map(r=>r.ticker).reverse()
  context.state={...s,order,final:[{ticker:order[0],ok:true}],retryAnswers:{[order[0]]:'test'}}
  context.saveRetry()
  const restored=await context.restoreProgress({...fresh})
  assert.equal(restored.ticker,order[1])
  assert.equal(restored.practice,true)
  assert.equal(restored.retryAnswers[order[0]],'test')
  context.state.final=s.final
  context.saveRetry()
  assert.equal((await context.restoreProgress({...fresh})).session,fresh.session)
  const clue={session:fresh.session,ticker:fresh.ticker,level:2,text:'hint'}
  localStorage.setItem('tickerIQ-hint-v1',JSON.stringify(clue))
  assert.equal((await context.restoreProgress({...fresh})).clue.level,2)
  assert.equal((await context.restoreProgress({...fresh,phase:'final'})).clue,undefined)
  localStorage.removeItem('tickerIQ-hint-v1')
 }
 assert.notEqual(fresh.session,s.session)
 assert.equal(fresh.day,s.day)
 assert.equal(fresh.items.length,0)
 assert.equal(api.results().length,2)
 assert.equal(fresh.completed,29)
 assert.equal(fresh.mastery,0)
 function retry(n){
  const retryAnswers=Object.fromEntries(s.items.map(({ticker},i)=>[ticker,i<n?catalog[ticker][0]:'wrong']))
  const ticker=s.items.at(-1).ticker
  return api.answer({session:s.session,practice:true,ticker,action:'guess',guess:retryAnswers[ticker],retryAnswers})
 }
 assert.equal(retry(15).best,15)
 assert.equal(retry(8).improved,false)
 assert.equal((await api.load()).completed,29)
 assert.equal((await api.load()).mastery,0)
 // Replay the first quiz while a third quiz is underway.
 s=fresh
 s=play(catalog[s.ticker][0])
 const ongoing=s
 const firstRound=api.results().at(-1)
 s={...firstRound,session:firstRound.id}
 assert.equal(retry(15).improved,true)
 assert.equal(retry(9).best,15)
 assert.equal(api.results().at(-1).originalScore,14)
 const afterRetry=await api.load()
 assert.equal(afterRetry.completed,30)
 assert.equal(afterRetry.mastery,0)
 assert.equal(afterRetry.session,ongoing.session)
 assert.equal(afterRetry.ticker,ongoing.ticker)
 assert.equal(afterRetry.items.length,1)
 for(const pages of [true,false]){
  const context={localStorage,window:pages?window:{},pagesQuiz:api,fetch:async()=>({json:()=>api.results()})}
  vm.runInNewContext(checkpoint,context)
  const order=s.items.map(r=>r.ticker)
  context.state={...s,order,final:[s.final[0]],retryAnswers:{}}
  context.saveRetry()
  assert.equal((await context.restoreProgress(ongoing)).ticker,order[1])
  context.state.final=s.final
  context.saveRetry()
  assert.equal((await context.restoreProgress(ongoing)).ticker,ongoing.ticker)
 }
 const reverse=(ticker,guess)=>api.answer({action:'reverse',ticker,guess})
 assert(reverse(afterRetry.ticker,afterRetry.ticker).stale)
 assert.equal(reverse(first,'wrong').mastery,0)
 assert.equal(reverse(first,first.toLowerCase()).mastery,1)
 assert.equal(reverse(first,first).mastery,1)
 assert.equal(reverse(ongoing.items[0].ticker,ongoing.items[0].ticker).mastery,1)
 assert.equal((await api.load()).ticker,ongoing.ticker)
 assert.equal((await api.load()).mastery,1)
 // Immediate manual advance, with company summaries only on results.
 const button=select('#spotContinue')
 button.focus=()=>{}
 const spotlightPanel=select('#companySpotlight')
 spotlightPanel.showModal=()=>{spotlightPanel.open=true}
 spotlightPanel.close=()=>{spotlightPanel.open=false}
 const reveal={profiles:json('summaries.json'),$:select,readQuestion(){}}
 vm.runInNewContext(app.slice(app.indexOf('function spotlight'),app.indexOf('function stats(')),reveal)
 for(const ok of [true,false]){
  let advanced=false
  const shown=reveal.spotlight({ticker:first,name:catalog[first][0],ok}).then(()=>{advanced=true})
  assert.equal(spotlightPanel.open,true)
  assert.equal(controls['#spotText'],undefined)
  let prevented=false
  spotlightPanel.oncancel({preventDefault(){prevented=true}})
  await Promise.resolve()
  assert(prevented&&!advanced)
  assert(!button.hidden&&!button.disabled)
  assert(spotlightPanel.open&&!advanced)
  button.onclick()
  await shown
  assert(advanced&&!spotlightPanel.open)
 }
 const element=()=>({children:[],append(...nodes){this.children.push(...nodes)}})
 reveal.document={createElement:element}
 const result=element()
 reveal.addSummaries(result,s.items.map(r=>[r.ticker,r.name]))
 const [openCards]=result.children
 assert.equal(openCards.textContent,'Company summaries · '+s.items.length+' cards')
 let timer,visibility
 reveal.document.addEventListener=(key,fn)=>{visibility=fn}
 reveal.document.removeEventListener=()=>{visibility=null}
 const deck=select('#summaryDeck')
 deck.showModal=()=>{deck.open=true}
 deck.close=()=>{deck.open=false;deck.onclose()}
 select('#cardTime').animate=(_,options)=>{
  assert.equal(options.duration,15000)
  return timer={pause(){this.paused=true},play(){this.paused=false},cancel(){this.cancelled=true}}
 }
 openCards.onclick()
 reveal.document.hidden=true
 visibility()
 assert(timer.paused)
 reveal.document.hidden=false
 visibility()
 assert(!timer.paused)
 select('#cardPause').onclick()
 assert(timer.paused)
 select('#cardPause').onclick()
 for(const item of s.items){
  assert.equal(select('#cardTicker').textContent,item.ticker)
  assert.equal(select('#cardText').textContent,reveal.profiles[item.ticker])
  timer.onfinish({target:timer})
 }
 assert.equal(select('#cardPause').textContent,'Replay')
 select('#cardPause').onclick()
 assert.equal(select('#cardTicker').textContent,s.items[0].ticker)
 select('#deckClose').onclick()
 assert(timer.cancelled&&!visibility)
 const deckContext={localStorage}
 vm.runInNewContext(app.slice(app.indexOf('function saturday'),app.indexOf('async function startMastery')),deckContext)
 const {saturday,reverseDeck,weeklyPending}=deckContext
 // Follow-up quizzes keep all final questions, including misses, separate from weekly practice.
 for(const size of [15,5]){
  const final=s.final.slice(0,size).map((row,i)=>({...row,ok:i!==0}))
  deckContext.queueReverse({session:'test-'+size,items:s.items,final})
  const [run]=deckContext.reverseQueue()
  assert.equal(run.score,size-1)
  assert.equal(run.answers.length,0)
  assert.deepEqual([...run.order].sort(),Array.from(final,r=>r.ticker).sort())
  const companies=new Map(run.companies)
  for(const row of final)assert.equal(companies.get(row.ticker),catalog[row.ticker][0])
 }
 assert.equal(deckContext.reverseQueue().length,2)
 const week='2027-01-02'
 assert.equal(saturday(new Date('2027-01-02T04:59:59Z')),null)
 assert.equal(saturday(new Date('2027-01-02T05:00:00Z')),week)
 assert.equal(saturday(new Date('2027-01-03T04:59:59Z')),week)
 assert.equal(saturday(new Date('2027-01-03T05:00:00Z')),null)
 assert.equal(weeklyPending(week),false)
 localStorage.setItem('tickerIQ-forward',JSON.stringify({week,pending:true}))
 assert.equal(weeklyPending(week),true)
 assert.equal(weeklyPending(null),false)
 localStorage.setItem('tickerIQ-forward',JSON.stringify({week,pending:false}))
 localStorage.setItem('tickerIQ-weekly-v1',JSON.stringify({week,order:['A','B'],answers:[true]}))
 assert.equal(weeklyPending(week),true)
 localStorage.setItem('tickerIQ-weekly-v1',JSON.stringify({week,order:['A','B'],answers:[true,false]}))
 assert.equal(weeklyPending(week),false)
 assert.equal(weeklyPending('2027-01-09'),false)
 const historyRows=api.results()
 const run=reverseDeck([...historyRows,...historyRows],null,week).run
 assert.equal(run.order.length,29)
 assert(!run.order.includes(first))
 assert(!run.order.includes(ongoing.items[0].ticker))
 const [correct,pending,missed]=run.order
 reverse(correct,correct)
 run.answers.push(true)
 reverse(pending,pending)
 const saved=reverseDeck(api.results(),JSON.parse(JSON.stringify(run)),week).run
 assert.equal(saved.answers.length,1)
 assert.equal(saved.order[0],correct)
 assert(!saved.order.includes(pending))
 assert(saved.order.includes(missed))
 const sample=[{id:'2026-12-26',items:[{ticker:'A',name:'Older'},{ticker:'B',name:'New',learnedOn:'2026-12-27'}]},
  {id:week,items:[{ticker:'A',name:'Older'},{ticker:'C',name:'Saturday'}]}]
 assert.deepEqual([...reverseDeck(sample,null,week).run.order].sort(),['B','C'])
 assert.equal(reverseDeck(sample,saved,'2027-01-09').run.order.length,0)
 assert.equal(reverseDeck(sample,{week,order:['B'],answers:[false]},week).run.order[1],'C')
 const profiles=json('summaries.json')
 assert(Object.keys(catalog).every(t=>profiles[t]?.length>10))
 const legacy=sp.slice(0,19).map(ticker=>({ticker,ok:true}))
 store['tickerIQ-v1']=JSON.stringify({[date]:{focused:true,items:legacy,misses:0,final:[]}})
 s=await api.load()
 assert.equal(s.phase,'final')
 assert.equal(s.items.length,15)
 assert.equal(api.results()[0].items.length,19)
 for(let i=0;i<15;i++)s=play(i<10?catalog[s.ticker][0]:'wrong')
 assert.equal(s.phase,'complete')
 assert.equal(retry(9).best,10)
 assert.equal(retry(13).improved,true)
 assert.equal(retry(13).improved,false)
 assert.equal(retry(7).completed,13)
 assert.equal((await api.load()).completed,13)
 assert.equal(api.results()[0].final.filter(r=>r.ok).length,13)
 // Even when the only unmastered ticker was just missed, avoid immediate repeats.
 assert.equal(retry(15).mastery,0)
 assert.equal(retry(15).mastery,0)
 assert.equal(api.results()[0].originalScore,10)
 const seenRound=tickers=>({focused:true,items:tickers.map(ticker=>({ticker,ok:true})),
  final:tickers.map(ticker=>({ticker,ok:ticker!==sp[0]})),misses:0})
 store['tickerIQ-v1']=JSON.stringify({'2026-01-01':seenRound(sp.slice(15)),'2026-01-02':seenRound(sp.slice(0,15))})
 s=await api.load()
 for(let i=0;i<15;i++){
  assert(s.second&&other.includes(s.ticker))
  assert.equal(s.spSeen,500)
  assert.equal(s.spCount,499)
  s=play(catalog[s.ticker][0])
 }
 assert.equal(new Set(s.items.map(r=>r.ticker)).size,15)
 store['tickerIQ-v1']=JSON.stringify({'2026-01-01':seenRound(sp.slice(0,495))})
 s=await api.load()
 for(let i=0;i<15;i++){
  assert.equal(s.second,i>=5)
  assert.equal(s.ticker,i<5?sp[495+i]:other[i-5])
  s=play(catalog[s.ticker][0])
  s=await api.load()
 }
 assert.equal(s.seenCount,510)
 assert.equal(s.phase,'final')
 const finals=sp.slice(1).map(ticker=>({ticker,ok:true}))
 const history={'2026-01-01':{items:[],final:finals}}
 store['tickerIQ-v1']=JSON.stringify(history)
 s=await api.load()
 assert.equal(s.spCount,499)
 assert.equal(s.ticker,sp[0])
 finals.push({ticker:sp[0],ok:true})
 store['tickerIQ-v1']=JSON.stringify(history)
 s=await api.load()
 assert(s.second&&other.includes(s.ticker))
 assert.equal(s.completed,500)
 store['tickerIQ-v1']='{}'
 s=await api.load()
 const quickId=s.session,quickAnswers={}
 for(let i=0;i<5;i++){
  const ticker=s.ticker
  quickAnswers[ticker]=catalog[ticker][0]
  assert(api.answer({action:'hint',ticker,quick:true}).blocked)
  s=api.answer({action:'guess',ticker,quick:true,guess:i?quickAnswers[ticker]:'wrong'})
  assert.equal(s.size,5)
  assert.equal(s.final.length,i+1)
  if(i<4){
   s=await api.load()
   assert.equal(s.phase,'final')
   assert.equal(s.session,quickId)
   assert.equal(s.completed,0)
  }
 }
 assert.equal(s.phase,'complete')
 assert.equal(s.completed,4)
 assert.equal(api.results()[0].complete,true)
 const standard=await api.load()
 assert.equal(standard.size,15)
 assert(!quickAnswers[standard.ticker])
 assert.equal(api.answer({session:quickId,practice:true,action:'guess',ticker:first,guess:quickAnswers[first],retryAnswers:quickAnswers}).best,5)
 assert.equal((await api.load()).completed,5)
 const oldItems=sp.slice(0,20).map(ticker=>({ticker,ok:true,name:catalog[ticker][0]}))
 const oldRound={size:20,items:oldItems,final:[],misses:0,focused:true,shortened:true}
 const resumeOld=async changes=>{
  store['tickerIQ-v1']=JSON.stringify({[date]:{...oldRound,...changes}})
  return api.load()
 }
 const early=await resumeOld({items:oldItems.slice(0,4)})
 assert.equal(early.size,15)
 assert.equal(early.ticker,sp[4])
 const ready=await resumeOld({})
 assert.equal(ready.phase,'final')
 assert.equal(ready.items.length,15)
 const order=oldItems.map(r=>r.ticker).reverse()
 const graded=order.map(ticker=>({ticker,ok:true}))
 const midway=await resumeOld({order,final:graded.slice(0,8)})
 assert.equal(midway.size,15)
 assert.equal(midway.ticker,order[8])
 assert.equal(midway.final.length,8)
 assert.equal((await resumeOld({order,final:graded.slice(0,16)})).completed,16)
 assert.equal((await resumeOld({order,final:graded})).completed,20)
 console.log('static round and unlock passed')
})()
