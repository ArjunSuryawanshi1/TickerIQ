const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const window={},store={},localStorage={getItem:k=>store[k],setItem:(k,v)=>store[k]=v}
const json=p=>JSON.parse(fs.readFileSync('public/'+p))
const catalog=json('catalog.json')
vm.runInNewContext(fs.readFileSync('dist/browser.js','utf8'),{window,localStorage,fetch:async p=>({ok:true,json:()=>json(p)})})
;(async()=>{
 const api=window.pagesQuiz
 let s=await api.load()
 function play(guess){return api.answer({ticker:s.ticker,guess,action:'guess'})}
 assert.equal(new Set(json('decks.json').flat()).size,1000)
 const first=s.ticker
 assert.equal(play('wrong').misses,1)
 assert.equal(play('wrong').misses,2)
 s=play('wrong')
 assert.equal(s.items.length,1)
 for(let i=1;i<10;i++)s=play(catalog[s.ticker][0])
 assert.equal(s.phase,'review')
 assert.equal(s.ticker,first)
 s=play(catalog[first][0])
 assert.equal(s.phase,'final')
 for(let i=0;i<10;i++)s=play(i?catalog[s.ticker][0]:'wrong')
 assert.equal(s.phase,'complete')
 assert.equal(s.final.filter(x=>x.ok).length,9)
 assert.equal((await api.load()).phase,'complete')
 console.log('static round passed')
})()
