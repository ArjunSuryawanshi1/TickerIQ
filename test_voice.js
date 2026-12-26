const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const listeners={},elements={}
const document={
 querySelector(selector){
  return elements[selector]??={querySelector:()=>({}),setAttribute(){},classList:{add(){},remove(){}}}
 },
 addEventListener(event,fn){listeners[event]=fn}
}
let player,blocked=false
const plays=[]
const window={
 addEventListener(){},
 get speechSynthesis(){throw Error('Device speech should never be used')},
 Audio:class {
  constructor(){player=this}
  pause(){}
  play(){
   plays.push(this.src)
   if(blocked)throw Object.assign(new Error(),{name:'NotAllowedError'})
   this.onplaying()
  }
 }
}
const read=vm.runInNewContext(fs.readFileSync('dist/voice.js','utf8')+';setupVoice()',{window,document})
read('CMG')
assert.equal(player.src,'/speech-v6/CMG.wav')
const stale=player.onerror
read('ED')
stale()
assert.equal(elements['#voiceStatus'].textContent,'')
player.onerror()
assert.match(elements['#voiceStatus'].textContent,/retry/)
elements['#replay'].onclick()
assert.equal(plays.at(-1),'/speech-v6/ED.wav')
blocked=true
read('EME')
assert.match(elements['#voiceStatus'].textContent,/Tap Read aloud/)
blocked=false
listeners.click({target:{closest:()=>true}})
assert.deepEqual(plays.slice(-2),['/speech-v6/EME.wav','/speech-v6/EME.wav'])
assert.equal(elements['#voiceStatus'].textContent,'')
read(null)
elements['#replay'].onclick()
assert.equal(plays.length,5)
