from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from datetime import datetime,date
from zoneinfo import ZoneInfo
import json, random, re, subprocess, html, threading, unicodedata, os
os.chdir(Path(__file__).resolve().parent)
stocks=json.loads(Path('stocks.json').read_text())
lock=threading.Lock()
save=Path('progress.json')
history=json.loads(save.read_text()) if save.exists() else {}
def today():return datetime.now(ZoneInfo("America/New_York")).date()
DAILY_SIZE=15

def round_size(rows):
    size=rows[0].get('quizSize',15) if rows else DAILY_SIZE
    if size==20:
        return max(DAILY_SIZE,sum('final' in r for r in rows))
    return size

def round_rows(rows):
    # Keep previously graded tickers even when their original index was above 15.
    size=round_size(rows)
    if rows and rows[0].get('quizSize')==20 and size<20:
        return sorted(rows,key=lambda row:'final' not in row)[:size]
    return rows[:size]

pools=json.loads(Path('pools.json').read_text())
sp500=set(pools[0])
assert len(sp500)==len(set(pools[1]))==500 and sp500.union(pools[1])==stocks.keys()

def mastered(before=None):
    return {r['ticker'] for d,rows in history.items() if before is None or d<str(before)
            for r in rows if r['ticker'] in stocks and r.get('final',{}).get('ok')
            and not r['final'].get('misses')}

def progress_counts():
    completed=set()
    reverse=set()
    for rows in history.values():
        reverse.update(r['ticker'] for r in rows if r.get('reverseOK'))
        final=[r for r in rows if 'final' in r]
        if len(final)<round_size(rows) and not len(final)==len(rows)==10:
            continue
        completed.update(r['ticker'] for r in final if r['ticker'] in stocks and r['final']['ok'] and not r['final'].get('misses'))
    return dict(completed=len(completed),mastery=len(completed & reverse))

def reverse_answer(t,guess):
    row=next((r for rows in history.values() for r in rows if r['ticker']==t and not r.get('attempt')),None)
    if row is None or t not in stocks:return dict(stale=True)
    ok=guess.strip().upper().replace('.','-')==t.replace('.','-')
    if ok and not row.get('reverseOK'):
        row['reverseOK']=True
        persist()
    return dict(ok=ok,**progress_counts())

def deck(day):
    known=mastered(day)
    seen={r['ticker']:d for d in sorted(history) if d<str(day) for r in history[d] if not r.get('attempt')}
    previous=max((d for d in history if d<str(day)),default=None)
    last_set={r['ticker'] for r in history.get(previous,[]) if 'final' in r}
    # Keep a started set stable across reloads and fill the boundary round in order.
    fresh=[t for pool in pools for t in pool if t not in seen]
    repeats=sorted((t for t in pools[1] if t in seen and t not in last_set),
                   key=lambda t:(t in known,seen[t]))
    return (fresh+repeats)[:round_size(history.get(str(day)))]

def active_session():
    last=max(history,default='')
    if last:
        rows=history[last]
        # Older mixed quizzes stay in history without reopening them.
        checked=sum('final' in r for r in rows)
        focused=bool(rows and rows[0].get('quizSize')==20) or '~' in last or [r['ticker'] for r in rows]==deck(last)[:len(rows)]
        if focused and checked<round_size(rows) and not len(rows)==checked==10:
            return last
    day=str(today())
    if last<day:return day
    return last[:10]+'~'+str(int(last.partition('~')[2] or 1)+1).zfill(6)

def results():
    for key in sorted(history,reverse=True):
        items,final=[],[]
        for row in history[key]:
            if row.get('attempt'):continue
            items.append({k:row.get(k) for k in ('ticker','name','ok','missed','skipped','reverseOK','learnedOn')})
            if 'final' in row:
                f=row['final']
                final.append(dict(ticker=row['ticker'],ok=f['ok'] and not f.get('misses')))
        original=[r['originalFinal'] for r in history[key] if 'originalFinal' in r]
        yield dict(id=key,items=items,final=final,complete=bool(retry_items(key)),
                   originalScore=sum(bool(f['ok'] and not f.get('misses')) for f in original) if original else None)

def hints(name):
    words=name.split(' (')[0].split()
    masked=[list(w[0]+'•'*(len(w)-1)) for w in words]
    # Reveal prefixes across all words, keeping at least one character hidden.
    positions=[(i,j) for j in range(1,max(map(len,words)))
               for i,w in enumerate(words) if j<len(w)]
    count=len(positions)
    levels=[]
    for level in range(3):
        reveal=count*level//3
        for i,j in positions[:reveal]:
            masked[i][j]=words[i][j]
        clue=' '.join(''.join(w) for w in masked)
        if count in (1,2) and level:
            last=words[-1][-1].upper()
            clue+=' · '+('Ends in a number' if last.isdigit() else
                         'Ends in a vowel' if last in 'AEIOU' else 'Ends in a consonant')
            if count==1 and level==2:
                clue+=' · '+('Even' if int(last)%2==0 else 'Odd') if last.isdigit() else (' · A–M' if last<='M' else ' · N–Z')
        levels.append(clue)
    return levels

def normal(s):
    s=unicodedata.normalize('NFKD',s).lower().replace('&',' and ')
    s=re.sub(r'^the |(?:\b(?:incorporated|inc|corporation|corp|company|co|ltd|plc|llc|holdings|group|limited)\b[., ]*)+$','',s)
    return re.sub('[^a-z0-9]','',s)
aliases={'CMG':['Chipotle'],'JPM':['JP Morgan','Chase'],'AMD':['Advanced Micro Devices'],'META':['Meta'],'BRK-B':['Berkshire'],'KO':['Coke'],'MSFT':['Microsoft'],'NVDA':['Nvidia'],'DIS':['Disney'],'GE':['GE Aerospace'],'IBM':['International Business Machines'],'BAC':['BofA'],'JNJ':['J&J'],'MCD':['McDonalds'],'PG':['P&G'],'CAT':['Caterpillar'],'GOOG':['Google'],'NFLX':['Netflix'],'SBUX':['Starbucks']}
aliases.update({'ABNB':['Air B and B'],'PPG':['PPG'],'HSIC':['Schein','Henry Shine'],
                'AIT':['Applied Industrial Tech'],'CRS':['Carpenter Tech'],
                'ANET':['Arista'],'BLDR':['Builders First Source']})

def name_forms(name):
    # Keep whole words for short answers, so a fragment cannot pass by itself.
    forms={normal(name)}
    words=name.split()
    for i in range(1,len(words)):
        short=normal(' '.join(words[:i]))
        if len(short)>=5:
            forms.add(short)
    return forms-{''}

def company_forms(t):
    name=stocks[t][0]
    names=[name,*re.split('[()]',name),*aliases.get(t,[])]
    return set().union(*(name_forms(n) for n in names))

forms={t:company_forms(t) for t in stocks}
owners={}
for symbol,choices in forms.items():
    for choice in choices:
        owners.setdefault(choice,set()).add(symbol)

def close_spelling(a,b):
    # Adjacent swapped letters count as one edit, as do insertions and deletions.
    if min(len(a),len(b))<4:return False
    limit=min(4,max(len(a),len(b))//4)
    if abs(len(a)-len(b))>limit:return False
    previous=list(range(len(b)+1))
    older=None
    for i,x in enumerate(a,1):
        row=[i]
        for j,y in enumerate(b,1):
            cost=min(previous[j]+1,row[j-1]+1,previous[j-1]+(x!=y))
            if i>1 and j>1 and x==b[j-2] and a[i-2]==y:
                cost=min(cost,older[j-2]+1)
            row.append(cost)
        if min(row)>limit:return False
        older,previous=previous,row
    return previous[-1]<=limit

def match(t,guess,full=''):
    g=normal(guess.strip())
    if not g:return False
    if g==normal(stocks[t][0]) or (full and g==normal(full)):return True
    if g in owners:return owners[g]=={t}
    choices=forms[t] | name_forms(full)
    return any(len(owners.get(key,()))<=1 and (g==key or close_spelling(g,key))
               for key in choices)
quotes={}
def quote(t):
    key=(today(),t)
    if key in quotes:return quotes[key]
    url='https://stockanalysis.com/stocks/'+t.lower().replace('-','.')+'/'
    q=dict(price=stocks[t][1],pe='Unavailable',asof='Catalog snapshot',full='')
    try:
        s=subprocess.check_output(['curl','-fsSL','--max-time','6',url],text=True)
        s=re.sub(r"<!--.*?-->","",s,flags=re.S)
        full=html.unescape(re.search(r'<h1[^>]*>(.*?) \('+re.escape(t.replace('-','.'))+r'\)</h1>',s)[1])
        price=re.search(r'<div [^>]*class="text-4xl font-bold[^"]*">([\d,.]+)</div>',s)[1]
        stamp=re.search(r'(?:At close:|Last trade:|As of)\s*</span>\s*([^<]+)',s)
        pe=re.search(r'>PE Ratio</td><td[^>]*>([^<]+)',s)[1]
        q=dict(price=price,pe=pe,asof=(stamp[1] if stamp else 'Retrieved '+str(today()))+' · Stock Analysis',full=full)
        quotes[key]=q
    except Exception as e: print(t,e,flush=True)
    return q
def pending_records(day):
    rows=history.get(str(day),[])
    return [row for row in round_rows(rows) if not row['ok'] or row.get('needsRetry')]

def state(day):
    rows=history.get(str(day),[])
    size=round_size(rows)
    items=[r for r in round_rows(rows) if not r.get('attempt')]
    pending=pending_records(day)
    queue=sorted(pending,key=lambda r:r.get('order',0))
    current=deck(day)[len(items)] if len(items)<size else (queue[0]['ticker'] if queue else None)
    misses=max((r.get('misses',0) for r in pending if r['ticker']==current
                and r.get('missDay')==str(day)),default=0)
    phase='daily' if len(items)<size else 'review'
    final=[]
    if size==5:
        final=[r['final'] for r in items]
        phase='complete' if len(final)==size else 'final'
        if phase=='complete':current=None
        pending=[]
    elif current is None:
        order=items.copy()
        random.Random('final-'+str(day)).shuffle(order)
        final=[dict(row['final'],ok=row['final']['ok'] and not row['final']['misses']) for row in order if 'final' in row]
        phase='complete' if len(final)==size else 'final'
        if phase=='final':
            active=next(row for row in order if 'final' not in row)
            current=active['ticker']
            misses=0
    recap=[]
    if len(items)>=size:
        for row in items:
            t=row['ticker']
            if row['ok'] and not row.get('hinted') and not row.get('missed') and not row.get('skipped'):
                continue
            recap.append(dict(ticker=t,name=stocks[t][0],solved=row['ok'] and not row.get('needsRetry'),hinted=row.get('hinted',False),
                              skipped=row.get('skipped',False),missed=row.get('missed',False) or row.get('attempt',False)))
    known=mastered()
    seen={r['ticker'] for d,records in history.items() if d<=str(day)
          for r in records if not r.get('attempt') and r['ticker'] in stocks}
    return dict(**progress_counts(),spCount=len(known & sp500),second=sp500<=seen,
                spSeen=len(seen & sp500),seenCount=len(seen),
                session=str(day),day=str(day)[:10],phase=phase,final=final,size=size,deferred=0,items=items,reviewed=[],ticker=current,misses=misses,recap=recap,
                remaining=len({r['ticker'] for r in pending}),carry=0,
                days=len({k[:10] for k in history}),total=sum(map(len,history.values())),
                right=sum(r['ok'] for a in history.values() for r in a))

def persist():
    tmp=save.with_suffix('.tmp')
    tmp.write_text(json.dumps(history))
    tmp.replace(save)

def record_hint(day,t,level,practice=False):
    current=state(day)
    if practice or current['phase'] not in ('daily','review') or current['ticker']!=t:
        return dict(blocked=True)
    rows=history.setdefault(str(day),[])
    row=next((r for r in rows if r['ticker']==t),None)
    if row is None:
        row=dict(ticker=t,attempt=True,ok=False,quizSize=round_size(rows))
        rows.append(row)
    row['hinted']=True
    row['activeHint']=True
    counter='reviewHints' if current['phase']=='review' else 'dailyHints'
    row[counter]=row.get(counter,0)+1
    persist()
    return dict(hint=hints(stocks[t][0])[level-1])

def record_answer(day,t,name,ok,q,wrong=False,quick=False):
    items=history.setdefault(str(day),[])
    if (quick and not items) or round_size(items)==5:
        answer=dict(ticker=t,name=name,ok=ok,isFinal=True,**q)
        items.append(dict(answer,learnedOn=str(today()),quizSize=5,final=dict(answer,misses=int(not ok))))
        persist()
        return dict(**state(day),answer=answer)
    if state(day)['phase']=='final':
        row=next(r for r in round_rows(items) if r['ticker']==t)
        count=int(not ok)
        row.pop('finalMisses',None)
        row['final']=dict(ticker=t,name=name,ok=ok,misses=count)
        persist()
        return dict(**state(day),answer=dict(ticker=t,name=name,ok=ok,isFinal=True,**q))
    review=sum(not r.get('attempt') for r in items)>=round_size(items)
    pending=pending_records(day)
    matches=[r for r in pending if r['ticker']==t]
    previous=next((r for r in items if r['ticker']==t),None)
    if wrong:
        if not review and previous is None:
            previous=dict(ticker=t,ok=False,attempt=True,quizSize=round_size(items))
            items.append(previous)
        target=matches[0] if review else previous
        target['missed']=True
        count=1+(target.get('misses',0) if target.get('missDay')==str(day) else 0)
        if count<3:
            target.update(misses=count,missDay=str(day))
            persist()
            return dict(wrong=True,misses=count)
        # The third miss reveals the quote and queues this ticker for review.
    hinted=bool(previous and previous.get('hinted'))
    record=dict(ticker=t,name=name,ok=ok,hinted=hinted,needsRetry=bool(previous and previous.pop('activeHint',not review and hinted)),**q)
    if not review:record['learnedOn']=str(today())
    if review:
        record['order']=1+max((r.get('order',0) for r in pending),default=0)
    elif previous is None:
        items.append(dict(record,quizSize=round_size(items)))
    if ok:
        record['solvedOn']=str(day)
    for row in matches:
        if ok or review or row is previous:
            row.pop('attempt',None)
            row.pop('misses',None)
            row.pop('missDay',None)
            if ok:row.pop('finalRetry',None)
            row.update(record)
    persist()
    return dict(**state(day),answer=record)

def retry_items(day):
    rows=history.get(day,[])
    graded=[r for r in rows if 'final' in r]
    if len(graded)>=round_size(rows) or len(graded)==len(rows)==10:
        return graded
    return []

def score_retry(day,answers):
    # Regrade the complete set, never combining wins from different attempts.
    items=retry_items(day)
    if (not items or not isinstance(answers,dict)
            or set(answers)!={r['ticker'] for r in items}
            or not all(isinstance(g,str) and g.strip() for g in answers.values())):
        return dict(stale=True)
    wins={r['ticker'] for r in items if match(r['ticker'],answers[r['ticker']],r.get('full',''))}
    best=sum(bool(r['final']['ok'] and not r['final'].get('misses')) for r in items)
    improved=len(wins)>best
    if improved:
        for row in items:
            ok=row['ticker'] in wins
            row.setdefault('originalFinal',row['final'])
            row['final']=dict(row['final'],ok=ok,misses=int(not ok))
        persist()
    known=mastered()
    return dict(best=max(best,len(wins)),improved=improved,**progress_counts(),spCount=len(known & sp500))

def ticker_audio(symbol):
    if symbol not in stocks:
        raise ValueError('Unknown ticker')
    folder='letters' if len(symbol)==1 else 'recordings'
    return (Path(folder)/(symbol+'.wav')).read_bytes()

class Handler(BaseHTTPRequestHandler):
    def reply(self,data,ctype='application/json',status=200):
        if not isinstance(data,bytes):data=json.dumps(data).encode()
        self.send_response(status);self.send_header('Content-Type',ctype);self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
    def do_GET(self):
        if self.path.startswith(('/speech/','/speech-v2/','/speech-v3/','/speech-v4/','/speech-v5/','/speech-v6/')) and self.path.endswith('.wav'):
            symbol=self.path.rsplit('/',1)[1][:-4]
            if symbol not in stocks:return self.send_error(404)
            try:data=ticker_audio(symbol)
            except Exception as exc:
                print(exc,flush=True)
                return self.send_error(503)
            size=len(data)
            requested=re.fullmatch(r'bytes=(\d+)-(\d*)',self.headers.get('Range',''))
            start,end=0,size-1
            if requested:
                start=int(requested[1])
                end=min(end,int(requested[2] or end))
                if start>end:return self.send_error(416)
            self.send_response(206 if requested else 200)
            if requested:self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
            self.send_header('Accept-Ranges','bytes')
            self.send_header('Content-Type','audio/wav')
            self.send_header('Cache-Control','public, max-age=86400')
            self.send_header('Content-Length',str(end-start+1))
            self.end_headers()
            self.wfile.write(data[start:end+1])
            return
        if self.path=='/api/history':
            with lock:self.reply(list(results()))
        elif self.path=='/api/state':
            with lock:self.reply(state(active_session()))
        elif self.path in ['/','/summaries.json','/space.ttf','/app.js','/voice.js','/style.css']:
            self.reply(Path('dist'+('/index.html' if self.path=='/' else self.path)).read_bytes(),{'/':'text/html; charset=utf-8','/summaries.json':'application/json','/space.ttf':'font/ttf','/app.js':'text/javascript','/voice.js':'text/javascript','/style.css':'text/css'}[self.path])
        else:self.send_error(404)
    def do_POST(self):
        if self.path!='/api/answer' or self.headers.get('Content-Type')!='application/json':return self.send_error(400)
        try:
            b=json.loads(self.rfile.read(min(32768,int(self.headers['Content-Length']))))
            t=b['ticker'];action=b['action'];guess=str(b.get('guess','')).strip()
            if action not in ('hint','guess','reverse') or (action!='hint' and not guess):return self.send_error(400)
        except Exception:return self.send_error(400)
        with lock:
            if action=='reverse':return self.reply(reverse_answer(t,guess))
            practice=b.get('practice') is True
            day=b.get('session') if practice else active_session()
            if (practice and day not in history) or b.get('session',day)!=day:
                return self.reply(dict(stale=True))
            if practice:
                row=next((r for r in retry_items(day) if r['ticker']==t),None)
                if not row:return self.reply(dict(stale=True))
            elif state(day)['ticker']!=t:return self.reply(dict(stale=True))
        name=stocks[t][0]
        if action=='hint':
            level=b.get('level',1)
            if type(level) is not int or not 1<=level<=3:return self.send_error(400)
            with lock:
                if day!=active_session():return self.reply(dict(blocked=True))
                return self.reply(record_hint(day,t,level,practice))
        if practice:
            ok=match(t,guess,row.get('full',''))
            result={}
            if 'retryAnswers' in b:
                with lock:
                    result=score_retry(day,b['retryAnswers'])
            return self.reply(dict(answer=dict(row,ok=ok,isFinal=True),**result))
        q=quote(t)
        ok=action=='guess' and match(t,guess,q.get('full',''))
        with lock:
            if day!=active_session() or state(day)['ticker']!=t:return self.reply(dict(stale=True))
            self.reply(record_answer(day,t,name,ok,q,wrong=not ok and action=='guess',quick=b.get('quick') is True))
if __name__=='__main__':ThreadingHTTPServer(('0.0.0.0',8765),Handler).serve_forever()
