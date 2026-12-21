"""Generate ticker-only speech locally using Kokoro-82M v1.0, voice af_heart.
Assets: https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX
"""
from pathlib import Path
import sys,json,wave,io,time
root=Path(__file__).resolve().parent
assets=root/'.voice'
sys.path.insert(0,str(assets/'lib'))
import numpy as np
import onnxruntime as rt
opts=rt.SessionOptions()
opts.intra_op_num_threads=3
model=rt.InferenceSession(str(assets/'model.onnx'),opts,providers=['CPUExecutionProvider'])
voice=np.fromfile(assets/'heart.bin',dtype=np.float32).reshape(-1,256)
vocab=json.loads((assets/'tokenizer.json').read_text())['model']['vocab']
letters=dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ-.','ˈA bˈiː sˈiː dˈiː ˈiː ˈɛf ʤˈiː ˈAʧ ˈI ʤˈA kˈA ˈɛl ˈɛm ˈɛn ˈO pˈiː kjˈuː ˈɑɹ ˈɛs tˈiː jˈuː vˈiː dˈʌbəljuː ˈɛks wˈI zˈiː dˈæʃ dˈɑt'.split()))
def generate_letter(c):
    # Separate intonation settings selected from held-out ticker tests.
    phones=letters[c]+('?' if c in 'EO' else '!' if c=='T' else '.')
    tokens=[vocab[c] for c in phones]
    samples=model.run(None,{'input_ids':np.array([[0,*tokens,0]],dtype=np.int64),'style':voice[len(tokens):len(tokens)+1],'speed':np.array([1.02 if c in 'EOT' else .88],np.float32)})[0].flatten()
    assert np.isfinite(samples).all() and np.max(abs(samples))>.01
    # Trim model padding while leaving room for soft consonants.
    active=np.flatnonzero(abs(samples)>np.max(abs(samples))*.003)
    samples=samples[max(0,active[0]-720):active[-1]+960].copy()
    return clean_letter(c,samples)

# Onset positions in milliseconds for this specific voice, model and speed.
# Remove the extra voiced lead-in before the actual consonant release.
onset_ms={
    'A':112, 'B':118, 'C':82,  'D':118, 'E':30, 'F':87, 'G':30,
    'H':83,  'I':108, 'J':30,  'K':30,  'L':90,  'M':88, 'N':90,
    'O':30, 'P':83,  'Q':94,  'R':115, 'S':74,  'T':30, 'U':30,
    'V':120, 'W':96,  'X':70,  'Y':30,  'Z':97,
}
# Preserve the final nasal in N, but fade out before the added hiss.
# Times refer to the raw trimmed model output before attack and padding.
end_ms={'N':403,'A':442,'I':394,'Y':481,'M':491,'R':504,'L':486}
def clean_letter(c,samples):
    start=onset_ms.get(c,30)
    samples=samples[start*24:end_ms.get(c,len(samples))*24].astype(np.float64,copy=True)
    # Preserve short plosives. Ease into sustained vowels more gradually.
    attack=24*(8 if c in 'BDKPTQW-' else 18 if c in 'CGJVZ' else 34)
    release=24*(42 if c=='N' else 57 if c in end_ms else 95)
    samples[:attack]*=np.sin(np.linspace(0,np.pi/2,attack))**2
    samples[-release:]*=np.cos(np.linspace(0,np.pi/2,release))**2
    samples=np.pad(samples,(24*22,24*22))
    gain=min(27000/np.max(abs(samples)),5250/np.sqrt(np.mean(samples**2)))
    out=io.BytesIO()
    with wave.open(out,'wb') as w:
        w.setparams((1,2,24000,0,'NONE','NONE'))
        w.writeframes((samples*gain).astype('<i2').tobytes())
    return out.getvalue()

if __name__=='__main__':
    dest=root/'letters'
    dest.mkdir(exist_ok=True)
    for c in letters:
        (dest/(c+'.wav')).write_bytes(generate_letter(c))
