// Static GitHub Pages adapter. Only this browser's scores are stored.
window.pagesQuiz=(()=>{
 const newSize=15
 const roundSize=round=>round?(round.size??15):newSize
 const key='tickerIQ-v1'
 const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'})
 const get=()=>JSON.parse(localStorage.getItem(key)||'{}')
 let catalog,pools,quotes,owners=new Map()
 const read=async path=>{
  const response=await fetch(path,{cache:'no-cache'})
  if(!response.ok)throw Error(path)
  return response.json()
 }
 async function load(){
  ;[catalog,pools,quotes]=await Promise.all([read('catalog.json'),read('pools.json'),read('quotes.json').catch(()=>({}))])
  for(const [t,[,,forms]] of Object.entries(catalog))for(const name of forms){
   if(!owners.has(name))owners.set(name,new Set())
   owners.get(name).add(t)
  }
  const h=get(),round=h[active(h)]
  // Migrate an unfinished standard round without deleting any historical answers.
  if(round?.size===20&&round.final.length<20){
   round.size=Math.max(newSize,round.final.length)
   if(round.items.length>=newSize&&!round.order){
    round.shortened=false
    if(!round.items.slice(0,newSize).some(r=>r.ticker===round.hintTicker)){
     delete round.hintTicker
     delete round.hintCount
    }
   }
   localStorage.setItem(key,JSON.stringify(h))
  }
  const size=roundSize(round)
  // A longer quiz may have reached 15 answers before its final order was created.
  if(round && round.items.length>=size && !round.order && !round.shortened){
   round.shortened=true
   if(round.items.length<25)round.misses=0
   if(round.items.slice(0,size).every(r=>r.ok&&!r.needsRetry))shuffleFinal(round)
   localStorage.setItem(key,JSON.stringify(h))
  }
  return snapshot(h)
 }
 function active(h){
  const last=Object.keys(h).sort().at(-1)
  if(last&&h[last].focused){
   const {items,final}=h[last]
   if(final.length<roundSize(h[last])&&!(items.length===10&&final.length===10))return last
  }
  const date=day()
  if(!last||last<date)return date
  return last.slice(0,10)+'~'+String(Number(last.split('~')[1]||1)+1).padStart(6,'0')
 }
 function results(){
  const h=get()
  return Object.keys(h).sort().reverse().map(id=>{
   const {items,final}=h[id]
   return {id,complete:final.length>=roundSize(h[id])||final.length===10&&items.length===10,originalScore:h[id].originalFinal?.filter(r=>r.ok).length,items:items.map(({ticker,name,ok,missed,skipped,reverseOK,learnedOn})=>({ticker,name,ok,missed,skipped,reverseOK,learnedOn})),
    final:final.map(({ticker,ok})=>({ticker,ok}))}
  })
 }
 function normal(value){
  return value.trim().normalize('NFKD').toLowerCase().replace(/&/g,' and ')
   .replace(/^the |(?:\b(?:incorporated|inc|corporation|corp|company|co|ltd|plc|llc|holdings|group|limited)\b[., ]*)+$/g,'').replace(/[^a-z0-9]/g,'')
 }
 function near(a,b){
  const limit=Math.min(4,Math.floor(Math.max(a.length,b.length)/4))
  if(Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>limit)return false
  let last=Array.from({length:b.length+1},(_,i)=>i),older
  for(let i=1;i<=a.length;i++){
   let row=[i]
   for(let j=1;j<=b.length;j++){
    let cost=Math.min(last[j]+1,row[j-1]+1,last[j-1]+Number(a[i-1]!==b[j-1]))
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])cost=Math.min(cost,older[j-2]+1)
    row.push(cost)
   }
   older=last;last=row
  }
  return last[b.length]<=limit
 }
 function match(t,guess){
  const g=normal(guess),[name,,forms]=catalog[t],full=normal(quotes[t]?.full||'')
  if(!g)return false
  if(g===normal(name)||g===full)return true
  if(owners.has(g))return owners.get(g).size===1&&owners.get(g).has(t)
  return [...forms,full].some(k=>(owners.get(k)?.size||0)<=1&&near(g,k))
 }
 function progressCounts(history){
  const completed=new Set(),reverse=new Set()
  for(const {items,final,size=15} of Object.values(history)){
   for(const r of items)if(r.reverseOK)reverse.add(r.ticker)
   if(final.length<size&&!(items.length===10&&final.length===10))continue
   for(const r of final)if(r.ok&&catalog[r.ticker])completed.add(r.ticker)
  }
  return {completed:completed.size,mastery:[...completed].filter(t=>reverse.has(t)).length}
 }
 function snapshot(history,date=active(history)){
  const size=roundSize(history[date])
  const known=new Set(),seen=new Map()
  for(const d of Object.keys(history).sort()){
   if(d>=date)continue
   for(const r of [...history[d].items,...history[d].final])if(catalog[r.ticker])seen.set(r.ticker,d)
   for(const r of history[d].final)if(r.ok&&catalog[r.ticker])known.add(r.ticker)
  }
  const previous=Object.keys(history).filter(d=>d<date).sort().at(-1)
  const lastSet=new Set(history[previous]?.final.map(r=>r.ticker))
  const fresh=pools.flat().filter(t=>!seen.has(t))
  const repeats=pools[1].filter(t=>seen.has(t)&&!lastSet.has(t)).sort((a,b)=>Number(known.has(a))-Number(known.has(b))||
    seen.get(a).localeCompare(seen.get(b)))
  const deck=fresh.concat(repeats).slice(0,size)
  const round=history[date]||{items:[],final:[],misses:0}
  for(const r of round.final)if(r.ok&&catalog[r.ticker])known.add(r.ticker)
  const spCount=pools[0].filter(t=>known.has(t)).length
  const {final,misses}=round
  // Keep older answers in History and retain already graded final questions.
  const items=round.order?round.items.filter(r=>round.order.slice(0,size).includes(r.ticker)):round.items.slice(0,size)
  for(const r of items)if(catalog[r.ticker])seen.set(r.ticker,date)
  const spSeen=pools[0].filter(t=>seen.has(t)).length
  const second=spSeen===pools[0].length
  const pending=items.filter(x=>!x.ok||x.needsRetry).sort((a,b)=>a.order-b.order)
  const phase=size===5?(final.length===size?'complete':'final'):items.length<size?'daily':pending.length?'review':final.length<size?'final':'complete'
  const ticker=phase==='daily'?deck[items.length]:phase==='review'?pending[0].ticker:phase==='final'?(size===5?deck:round.order)[final.length]:null
  return {...progressCounts(history),spCount,spSeen,seenCount:seen.size,second,session:date,day:date.slice(0,10),phase,ticker,size,items,final,misses,remaining:pending.length,
   recap:items.filter(x=>x.missed||x.hinted).map(x=>({...x,solved:x.ok&&!x.needsRetry})),days:new Set(Object.keys(history).map(d=>d.slice(0,10))).size,
   right:Object.values(history).reduce((n,d)=>n+d.items.filter(r=>r.ok).length,0)}
 }
 function shuffleFinal(d){
  const checked=d.final.map(x=>x.ticker)
  const order=d.items.slice(0,roundSize(d)).map(x=>x.ticker).filter(t=>!checked.includes(t))
  for(let i=order.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[order[i],order[j]]=[order[j],order[i]]
  }
  d.order=checked.concat(order)
 }
 function answer({action,practice,ticker:t,guess,session,level=1,retryAnswers,quick=false}){
  const h=get()
  if(action==='reverse'){
   const row=Object.values(h).flatMap(d=>d.items).find(r=>r.ticker===t)
   if(!row||!catalog[t])return {stale:true}
   const ok=guess.trim().toUpperCase().replaceAll('.','-')===t.replaceAll('.','-')
   if(ok&&!row.reverseOK){
    row.reverseOK=true
    localStorage.setItem(key,JSON.stringify(h))
   }
   return {ok,...progressCounts(h)}
  }
  const id=practice?(session||Object.keys(h).sort().at(-1)):active(h)
  if(session&&session!==id)return {stale:true}
  const saved=h[id],size=!saved&&quick?5:roundSize(saved)
  if(practice&&(!saved||!(saved.final.length>=size||saved.final.length===10&&saved.items.length===10)||
     !saved.final.some(r=>r.ticker===t)))return {stale:true}
  const s=practice?null:snapshot(h,id)
  if(!practice&&t!==s.ticker)return {stale:true}
  const [name,price]=catalog[t]
  if(action==='hint'){
   if(practice||size===5||!['daily','review'].includes(s.phase)||![1,2,3].includes(level))return {blocked:true}
   const round=h[id]??={size,shortened:true,focused:true,items:[],final:[],misses:0}
   round.hintTicker=t
   round.hintCount=(round.hintCount||0)+1
   localStorage.setItem(key,JSON.stringify(h))
   return {hint:catalog[t][3]?.[level-1]??name.split(' (')[0].split(/\s+/).map(w=>w[0]+'•'.repeat(w.length-1)).join(' ')}
  }
  const ok=match(t,guess),isFinal=practice||size===5||s.phase==='final'
  const record={ticker:t,name,ok,isFinal,price,pe:'Unavailable',asof:'Catalog snapshot',...quotes[t]}
  if(practice){
   if(!retryAnswers)return {answer:record}
   if(Object.keys(retryAnswers).length!==saved.final.length||
      !saved.final.every(r=>typeof retryAnswers[r.ticker]==='string'&&retryAnswers[r.ticker].trim()))return {stale:true}
   const round=h[id]
   const graded=round.final.map(r=>({...r,ok:match(r.ticker,retryAnswers[r.ticker])}))
   const score=graded.filter(r=>r.ok).length
   const previous=round.final.filter(r=>r.ok).length
   const improved=score>previous
   if(improved){
    round.originalFinal??=round.final
    round.final=graded
    localStorage.setItem(key,JSON.stringify(h))
   }
   const {mastery,completed,spCount}=snapshot(h)
   return {answer:record,best:Math.max(previous,score),improved,mastery,completed,spCount}
  }
  const d=h[id]??={size,shortened:true,focused:true,items:[],final:[],misses:0}
  if(size===5)d.items.push({...record,learnedOn:day()})
  if(isFinal)d.final.push(record)
  else{
   if(!ok&&++d.misses<3){
    localStorage.setItem(key,JSON.stringify(h))
    return {wrong:true,misses:d.misses}
   }
   const old=d.items.find(r=>r.ticker===t)
   record.hinted=d.hintTicker===t||Boolean(old?.hinted)
   record.needsRetry=d.hintTicker===t
   const counter=s.phase==='review'?'reviewHints':'dailyHints'
   record[counter]=(old?.[counter]||0)+(d.hintCount||0)
   delete d.hintCount
   delete d.hintTicker
   record.missed=Boolean(old?.missed||d.misses)
   record.order=1+Math.max(0,...d.items.map(r=>r.order))
   if(old)Object.assign(old,record)
   else d.items.push({...record,learnedOn:day()})
   if(d.items.length>=size&&d.items.slice(0,size).every(x=>x.ok&&!x.needsRetry))shuffleFinal(d)
  }
  d.misses=0
  localStorage.setItem(key,JSON.stringify(h))
  return {...snapshot(h,id),answer:record}
 }
 return {load,answer,results}
})()
