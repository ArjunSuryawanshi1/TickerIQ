"""Build the public quiz using only an explicit list of public assets."""
import json, sys, time
from pathlib import Path
from datetime import date, timedelta
import server
server.history={}
out=Path(sys.argv[1] if len(sys.argv)>1 else 'public')
out.mkdir(exist_ok=True)
start=date(2026,12,14)
def daily(day):
    # The launch quiz had twenty stocks. Keep subsequent dates aligned.
    index=(day-start).days % 100
    return server.deck(start+timedelta(days=index+1))
def refresh():
    quotes={}
    for delta in (0,1,2):
        for ticker in daily(server.today()+timedelta(days=delta)):
            q=server.quote(ticker)
            quotes[ticker]=q
            time.sleep(.25)
    (out/'quotes.json').write_text(json.dumps(quotes))
if __name__=='__main__':
    if '--assets-only' not in sys.argv:refresh()
    for name in ['index.html','voice.js','app.js','space.ttf','style.css','OFL.txt','browser.js']:
        data=(Path('dist')/name).read_bytes()
        if name=='index.html':
            data=data.replace(b'href="/',b'href="').replace(b'src="/',b'src="').replace(b'<script defer src="voice.js"',b'<script defer src="browser.js"></script><script defer src="voice.js"')
        if name=='style.css':data=data.replace(b'url(/space.ttf)',b'url(space.ttf)')
        if name=='voice.js':data=data.replace(b"'/speech-v6/'",b"'speech-v6/'")
        (out/name).write_bytes(data)
    (out/'.nojekyll').touch()
    (out/'speech-v6').mkdir(exist_ok=True)
    for ticker in server.stocks:
        (out/'speech-v6'/(ticker+'.wav')).write_bytes(server.ticker_audio(ticker))
    catalog={t:[name,price,sorted(server.forms[t])] for t,(name,price) in server.stocks.items()}
    (out/'catalog.json').write_text(json.dumps(catalog))
    decks=[daily(start+timedelta(days=i)) for i in range(100)]
    (out/'decks.json').write_text(json.dumps(decks))
