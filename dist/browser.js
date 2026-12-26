// Static GitHub Pages adapter. Only this browser's scores are stored.
window.pagesQuiz=(()=>{
 const size=15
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
   if(final.length<size&&!(items.length===10&&final.length===10))return last
  }
  const date=day()
  if(!last||last<date)return date
  return last.slice(0,10)+'~'+String(Number(last.split('~')[1]||1)+1).padStart(6,'0')
 }
 function results(){
  const h=get()
  return Object.keys(h).sort().reverse().map(id=>{
   const {items,final}=h[id]
   return {id,items:items.map(({ticker,name,ok,missed,skipped})=>({ticker,name,ok,missed,skipped})),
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
 function snapshot(history,date=active(history)){
  const known=new Set(),seen=new Map()
  for(const d of Object.keys(history).sort()){
   if(d>=date)continue
   for(const r of history[d].items)seen.set(r.ticker,d)
   for(const r of history[d].final)if(r.ok&&catalog[r.ticker])known.add(r.ticker)
  }
  const second=pools[0].every(t=>known.has(t))
  const deck=[...pools[Number(second)]].sort((a,b)=>Number(known.has(a))-Number(known.has(b))||
    (seen.get(a)||'').localeCompare(seen.get(b)||'')).slice(0,size)
  const round=history[date]||{items:[],final:[],misses:0}
  for(const r of round.final)if(r.ok&&catalog[r.ticker])known.add(r.ticker)
  const spCount=pools[0].filter(t=>known.has(t)).length
  const {final,misses}=round
  // Keep older answers in History and retain already graded final questions.
  const items=round.order?round.items.filter(r=>round.order.slice(0,size).includes(r.ticker)):round.items.slice(0,size)
  const pending=items.filter(x=>!x.ok||x.needsRetry).sort((a,b)=>a.order-b.order)
  const phase=items.length<size?'daily':pending.length?'review':final.length<size?'final':'complete'
  const ticker=phase==='daily'?deck[items.length]:phase==='review'?pending[0].ticker:phase==='final'?round.order[final.length]:null
  return {mastery:known.size,spCount,second,session:date,day:date.slice(0,10),phase,ticker,size,items,final,misses,remaining:pending.length,
   recap:items.filter(x=>x.missed||x.hinted).map(x=>({...x,solved:x.ok&&!x.needsRetry})),days:new Set(Object.keys(history).map(d=>d.slice(0,10))).size,
   right:Object.values(history).reduce((n,d)=>n+d.items.filter(r=>r.ok).length,0)}
 }
 function shuffleFinal(d){
  const checked=d.final.map(x=>x.ticker)
  const order=d.items.slice(0,size).map(x=>x.ticker).filter(t=>!checked.includes(t))
  for(let i=order.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[order[i],order[j]]=[order[j],order[i]]
  }
  d.order=checked.concat(order)
 }
 function answer({action,practice,ticker:t,guess,session,level=1,retryAnswers}){
  const h=get()
  const id=practice?(session||Object.keys(h).sort().at(-1)):active(h)
  if(session&&session!==id)return {stale:true}
  const s=snapshot(h,id)
  if(practice?s.phase!=='complete'||!s.items.some(r=>r.ticker===t):t!==s.ticker)return {stale:true}
  const [name,price]=catalog[t]
  if(action==='hint'){
   if(practice||s.phase!=='daily'||![1,2,3].includes(level))return {blocked:true}
   const round=h[id]??={shortened:true,focused:true,items:[],final:[],misses:0}
   round.hintTicker=t
   localStorage.setItem(key,JSON.stringify(h))
   return {hint:catalog[t][3]?.[level-1]??name.split(' (')[0].split(/\s+/).map(w=>w[0]+'•'.repeat(w.length-1)).join(' ')}
  }
  const ok=match(t,guess),isFinal=practice||s.phase==='final'
  const record={ticker:t,name,ok,isFinal,price,pe:'Unavailable',asof:'Catalog snapshot',...quotes[t]}
  if(practice){
   if(!retryAnswers)return {answer:record}
   if(id!==Object.keys(h).sort().at(-1)||Object.keys(retryAnswers).length!==size||
      !s.items.every(r=>typeof retryAnswers[r.ticker]==='string'&&retryAnswers[r.ticker].trim()))return {stale:true}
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
   const {mastery,spCount}=snapshot(h,id)
   return {answer:record,best:Math.max(previous,score),improved,mastery,spCount}
  }
  const d=h[id]??={shortened:true,focused:true,items:[],final:[],misses:0}
  if(isFinal)d.final.push(record)
  else{
   if(!ok&&++d.misses<3){
    localStorage.setItem(key,JSON.stringify(h))
    return {wrong:true,misses:d.misses}
   }
   const old=d.items.find(r=>r.ticker===t)
   record.hinted=d.hintTicker===t||Boolean(old?.hinted)
   record.needsRetry=d.hintTicker===t
   delete d.hintTicker
   record.missed=Boolean(old?.missed||d.misses)
   record.order=1+Math.max(0,...d.items.map(r=>r.order))
   if(old)Object.assign(old,record)
   else d.items.push(record)
   if(d.items.length>=size&&d.items.slice(0,size).every(x=>x.ok&&!x.needsRetry))shuffleFinal(d)
  }
  d.misses=0
  localStorage.setItem(key,JSON.stringify(h))
  return {...snapshot(h,id),answer:record}
 }
 const backup=key+'-before-reset'
 function reset(){
  const h=get()
  if(!Object.keys(h).length)return
  localStorage.setItem(backup,JSON.stringify(h))
  localStorage.setItem(key,'{}')
 }
 function undoReset(){
  if(Object.keys(get()).length)return
  const saved=localStorage.getItem(backup)
  if(saved)localStorage.setItem(key,saved)
  localStorage.removeItem(backup)
 }
 return {load,answer,results,reset,undoReset,canRestore:()=>!Object.keys(get()).length&&!!localStorage.getItem(backup)}
})()

// Restore a perfect retry from the older practice-only version on this device.
if(typeof location!=='undefined'&&location.hash==='#recover-retry' && window.top===window){
 window.addEventListener('DOMContentLoaded',()=>{
  const key='tickerIQ-v1'
  const saved=localStorage.getItem(key)
  const rounds=JSON.parse(saved||'{}')
  const panel=document.createElement('main')
  const status=document.createElement('h2')
  status.textContent='Recover a perfect retry on this device'
  panel.append(status)
  for(const [id,round] of Object.entries(rounds)){
   if(round.final.length!==15||new Set(round.final.map(r=>r.ticker)).size!==15)continue
   const wins=round.final.filter(r=>r.ok).length
   if(wins===15)continue
   const button=document.createElement('button')
   button.className='primary'
   button.textContent=id+' · Quiz '+Number(id.split('~')[1]||1)+' · Restore '+wins+'/15 to 15/15'
   button.onclick=()=>{
    if(localStorage.getItem(key)!==saved){status.textContent='History changed. Reload to continue.';return}
    round.originalFinal??=round.final
    round.final=round.final.map(r=>({...r,ok:true}))
    localStorage.setItem(key,JSON.stringify(rounds))
    const checked=JSON.parse(localStorage.getItem(key))
    status.textContent=checked[id].final.filter(r=>r.ok).length+'/15 saved. Other quizzes unchanged.'
    button.remove()
   }
   panel.append(button)
  }
  document.body.replaceChildren(panel)
 },{once:true})
}
