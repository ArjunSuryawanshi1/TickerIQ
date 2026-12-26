"""Render complete ticker spellings with Kokoro Heart using the local model."""
from voice_assets import letters, model, np, root, vocab, voice
import json
import wave

def render(symbol, speed=.77):
    # A carrier word absorbs the model's spurious initial consonant.
    # Remove it at the quietest 30 ms between its vowel and the ticker.
    phones='ɡˈO. '+' '.join(letters[c] for c in symbol)+'.'
    tokens=[vocab[c] for c in phones]
    samples=model.run(None,{
        'input_ids':np.array([[0,*tokens,0]],dtype=np.int64),
        'style':voice[len(tokens):len(tokens)+1],
        'speed':np.array([speed],np.float32)
    })[0].flatten()
    assert np.isfinite(samples).all()
    levels=np.max(abs(samples.reshape(-1,120)),axis=1)
    center=round(181*.77/speed)
    power=np.convolve(levels**2,np.ones(6)/6,mode='same')
    cut=min(range(center-23,center+19), key=lambda i:power[i]+1e-8*(i-center)**2)
    # The V in VKTX joins the carrier. The next pause is already after V.
    if symbol=="VKTX":cut=158
    audio=samples[cut*120:].copy()
    active=np.flatnonzero(abs(audio)>max(abs(audio))*.005)
    audio=audio[max(0,active[0]-720):active[-1]+1200]
    audio[:240]*=np.linspace(0,1,240)
    audio[-720:]*=np.linspace(1,0,720)
    gain=min(27000/np.max(abs(audio)),4700/np.sqrt(np.mean(audio**2)))
    pcm=(audio*gain).astype('<i2').tobytes()
    return bytes(2400)+pcm+bytes(4320),cut*5,power[cut]**.5,len(audio)/24000

def soften_tail(symbol,pcm):
    # Some vowel endings acquire a synthetic hiss. Locate the last
    # voiced 10 ms frame and fade only the trailing noise. Keep final
    # consonants in F, H, S and X intact.
    if symbol[-1] in 'FHSX':return pcm
    x=np.frombuffer(pcm,'<i2').astype(float)
    frames=x[-11760:-2160].reshape(-1,240)
    rms=np.std(frames,axis=1)
    brightness=np.std(np.diff(frames),axis=1)/np.maximum(rms,1)
    voiced=np.flatnonzero((brightness<.6)&(rms>500))
    if not len(voiced):return pcm
    k=voiced[-1]+1
    if k>31 or np.max(brightness[k:])<.7:return pcm
    if symbol in ('AEE','MU'):k-=3
    start=len(x)-11760+240*(k-2)
    x[start:start+1200]*=np.cos(np.linspace(0,np.pi/2,1200))**2
    return x[:start+1200].astype('<i2').tobytes()+bytes(4320)

def save_recording(path,symbol,pcm):
    with wave.open(str(path),'wb') as out:
        out.setparams((1,2,24000,0,'NONE','NONE'))
        out.writeframes(soften_tail(symbol,pcm))

if __name__=='__main__':
    dest=root/'recordings'
    dest.mkdir(exist_ok=True)
    for symbol in json.loads((root/'stocks.json').read_text()):
        if len(symbol)==1:continue
        pcm,cut,noise,duration=render(symbol)
        print(symbol,cut,round(noise,5),round(duration,3),flush=True)
        save_recording(dest/(symbol+'.wav'),symbol,pcm)
