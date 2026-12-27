"""Build the public quiz using only an explicit list of public assets."""
import hashlib, json, sys, time
from pathlib import Path
from market_snapshot import snapshot
import server
server.history={}
out=Path(sys.argv[1] if len(sys.argv)>1 else 'public')
out.mkdir(exist_ok=True)
def refresh():
    quotes=snapshot(server.stocks,server.today())
    if len(quotes)<900:
        raise RuntimeError('Incomplete quote snapshot. Keep the previous deployment.')
    for ticker in server.stocks.keys()-quotes.keys():
        quotes[ticker]=server.quote(ticker)
        time.sleep(.25)
    (out/'quotes.json').write_text(json.dumps(quotes))
if __name__=='__main__':
    if '--assets-only' not in sys.argv:refresh()
    for name in ['index.html','voice.js','app.js','space.ttf','style.css','OFL.txt','browser.js']:
        data=(Path('dist')/name).read_bytes()
        if name=='index.html':
            data=data.replace(b'href="/',b'href="').replace(b'src="/',b'src="').replace(b'<script defer src="voice.js"',b'<script defer src="browser.js"></script><script defer src="voice.js"')
            for asset in ['style.css','app.js','browser.js','voice.js']:
                version=hashlib.sha256((Path('dist')/asset).read_bytes()).hexdigest()[:12]
                data=data.replace(f'"{asset}"'.encode(),f'"{asset}?v={version}"'.encode())
        if name=='style.css':data=data.replace(b'url(/space.ttf)',b'url(space.ttf)')
        if name=='voice.js':data=data.replace(b"'/speech-v6/'",b"'speech-v6/'")
        (out/name).write_bytes(data)
    (out/'.nojekyll').touch()
    (out/'speech-v6').mkdir(exist_ok=True)
    for ticker in server.stocks:
        (out/'speech-v6'/(ticker+'.wav')).write_bytes(server.ticker_audio(ticker))
    catalog={t:[name,price,sorted(server.forms[t]),server.hints(name)] for t,(name,price) in server.stocks.items()}
    (out/'catalog.json').write_text(json.dumps(catalog))
    (out/'pools.json').write_text(json.dumps(server.pools))
    (out/'fresh-9b2a6c.html').write_text("""<!doctype html><title>TickerIQ local reset</title>
<meta name="referrer" content="no-referrer">
<style>body{background:#10171e;color:white;font:20px system-ui;margin:10%}button{padding:1em;font:inherit}</style>
<h1>TickerIQ</h1><p id="status"></p><button>Back up and clear quiz progress in this browser</button>
<script>
const keys=['tickerIQ-v1','tickerIQ-retry-v1','tickerIQ-hint-v1']
const data=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))
const statusLine=document.querySelector('p')
statusLine.textContent=Object.keys(JSON.parse(data[keys[0]]||'{}')).length+' saved quizzes on this profile'
document.querySelector('button').onclick=()=>{
 if(keys.some(k=>localStorage.getItem(k)!==data[k]))return location.reload()
 const backup='tickerIQ-private-backup-'+Date.now()
 const raw=JSON.stringify(data)
 localStorage.setItem(backup,raw)
 if(localStorage.getItem(backup)!==raw)return
 keys.forEach(k=>localStorage.removeItem(k))
 if(keys.every(k=>localStorage.getItem(k)===null))location.replace('./?v=27cfa55')
}
</script>""")
