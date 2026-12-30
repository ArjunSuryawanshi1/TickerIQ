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
    for name in ['index.html','summaries.json','voice.js','app.js','space.ttf','style.css','OFL.txt','browser.js']:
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
