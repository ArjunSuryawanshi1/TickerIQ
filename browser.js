// Static GitHub Pages adapter. Only this browser's scores are stored.
window.pagesQuiz=(()=>{
 const key='tickerIQ-v1'
 const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'})
 const get=()=>JSON.parse(localStorage.getItem(key)||'{}')
 let catalog,decks,quotes,owners=new Map()
 const read=async path=>{
  const response=await fetch(path,{cache:'no-cache'})
  if(!response.ok)throw Error(path)
  return response.json()
 }
 async function load(){
  ;[catalog,decks,quotes]=await Promise.all([read('catalog.json'),read('decks.json'),read('quotes.json').catch(()=>({}))])
  for(const [t,[,,forms]] of Object.entries(catalog))for(const name of forms){
   if(!owners.has(name))owners.set(name,new Set())
   owners.get(name).add(t)
  }
  return snapshot(get())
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
 function snapshot(history){
  const date=day(),index=Math.floor((Date.parse(date)-Date.UTC(2026,11,14))/86400000)
  const deck=decks[((index%100)+100)%100]
  const round=history[date]||{items:[],final:[],misses:0}
  const {items,final,misses}=round
  const pending=items.filter(x=>!x.ok).sort((a,b)=>a.order-b.order)
  const phase=items.length<10?'daily':pending.length?'review':final.length<10?'final':'complete'
  const ticker=phase==='daily'?deck[items.length]:phase==='review'?pending[0].ticker:phase==='final'?round.order[final.length]:null
  return {day:date,phase,ticker,size:10,items,final,misses,remaining:pending.length,
   recap:items.filter(x=>x.missed).map(x=>({...x,solved:x.ok})),days:Object.keys(history).length,
   right:Object.values(history).reduce((n,d)=>n+d.items.filter(r=>r.ok).length,0)}
 }
 function answer({action,practice,ticker:t,guess}){
  const h=get(),s=snapshot(h)
  if(practice?s.phase!=='complete'||!s.items.some(r=>r.ticker===t):t!==s.ticker)return {stale:true}
  const [name,price]=catalog[t]
  if(action==='hint')return {hint:name.split(' (')[0].split(/\s+/).map(w=>w[0]+'•'.repeat(w.length-1)).join(' ')}
  const ok=match(t,guess),isFinal=practice||s.phase==='final'
  const record={ticker:t,name,ok,isFinal,price,pe:'Unavailable',asof:'Dec 15, 2026 · CompaniesMarketCap',...quotes[t]}
  if(practice)return {answer:record}
  const d=h[s.day]??={items:[],final:[],misses:0}
  if(isFinal)d.final.push(record)
  else{
   if(!ok&&++d.misses<3){
    localStorage.setItem(key,JSON.stringify(h))
    return {wrong:true,misses:d.misses}
   }
   const old=d.items.find(r=>r.ticker===t)
   record.missed=Boolean(old||d.misses)
   record.order=1+Math.max(0,...d.items.map(r=>r.order))
   if(old)Object.assign(old,record)
   else d.items.push(record)
   if(d.items.length===10&&d.items.every(x=>x.ok)){
    d.order=d.items.map(x=>x.ticker)
    for(let i=9;i>0;i--){
     const j=Math.floor(Math.random()*(i+1))
     ;[d.order[i],d.order[j]]=[d.order[j],d.order[i]]
    }
   }
  }
  d.misses=0
  localStorage.setItem(key,JSON.stringify(h))
  return {...snapshot(h),answer:record}
 }
 return {load,answer}
})()
