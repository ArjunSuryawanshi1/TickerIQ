const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const spoken=[],listeners={},elements={}
const document={
 querySelector(selector){
  return elements[selector]??={querySelector:()=>({}),setAttribute(){},classList:{add(){},remove(){}}}
 },
 addEventListener(event,fn){listeners[event]=fn}
}
class SpeechSynthesisUtterance{constructor(text){this.text=text}}
const window={addEventListener(){},SpeechSynthesisUtterance,speechSynthesis:{cancel(){},speak(line){spoken.push(line)}}}
const localStorage={}
const read=vm.runInNewContext(fs.readFileSync('dist/voice.js','utf8')+';setupVoice()',{window,document,localStorage,SpeechSynthesisUtterance})
read('CMG')
assert.equal(spoken[0].text,'C, em, G')
spoken[0].onerror()
listeners.click({target:{closest:()=>true}})
assert.equal(spoken.length,2)
spoken[1].onstart()
read(null)
elements['#replay'].onclick()
assert.equal(spoken.length,2)
read('BYD')
assert.match(spoken.at(-1).text,/B, Y, D/)
read(null)
elements['#replay'].onclick()
assert.equal(spoken.length,3)
read('ED')
elements['#replay'].onclick()
assert.match(spoken.at(-1).text,/ee, D/)
assert.equal(spoken.length,5)
let player
window.Audio=class {constructor(){player=this} play(){this.onplaying()} pause(){}}
const neuralRead=vm.runInNewContext(fs.readFileSync('dist/voice.js','utf8')+';setupVoice()',{window,document,localStorage,SpeechSynthesisUtterance})
neuralRead('CMG')
assert.equal(player.src,'/speech-v5/CMG.wav')
assert.equal(spoken.length,5)
neuralRead('ED')
player.onerror()
assert.equal(spoken.at(-1).text,'ee, D')
neuralRead(null)

neuralRead('EME')
player.onerror()
assert.equal(spoken.at(-1).text,'ee, em, ee')
