import unittest,tempfile,json
from datetime import date,timedelta
from pathlib import Path
from unittest.mock import patch
import server

class Review(unittest.TestCase):
    def test_rollover(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(server,'history',{}), patch.object(server,'save',Path(tmp)/'progress.json'):
            day=date(2026,12,15)
            def answer(correct,wrong=False):
                t=server.state(day)['ticker']
                return server.record_answer(day,t,server.stocks[t][0],correct,{},wrong)
            answer(False)
            answer(False,True)
            self.assertEqual(len(server.state(day)['items']),1)
            server.history=json.loads(server.save.read_text())
            day+=timedelta(days=1)
            prior=json.dumps(server.history)
            self.assertEqual(server.state(day)['remaining'],0)
            for i,t in enumerate(server.deck(day)):
                self.assertEqual(server.state(day)['ticker'],t)
                answer(i!=2)
            result=server.state(day)
            self.assertEqual(result['remaining'],1)
            self.assertEqual(result['ticker'],server.deck(day)[2])
            self.assertEqual([r['ticker'] for r in result['recap']],[result['ticker']])
            self.assertEqual(answer(True)['phase'],'final')
            self.assertEqual(server.history[str(day-timedelta(days=1))],json.loads(prior)[str(day-timedelta(days=1))])
            self.assertEqual(server.state(day+timedelta(days=1))['remaining'],0)

    def test_three_misses(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(server,'history',{}), patch.object(server,'save',Path(tmp)/'progress.json'):
            day=date(2026,12,15)
            def guess(t,ok=False):
                return server.record_answer(day,t,server.stocks[t][0],ok,dict(price='12',pe='20'),wrong=not ok)
            for phase in ('daily','review'):
                for n in (1,2):
                    self.assertEqual(guess(server.pools[0][0]),dict(wrong=True,misses=n))
                    server.history=json.loads(server.save.read_text())
                    self.assertEqual(server.state(day)['misses'],n)
                result=guess(server.pools[0][0])
                self.assertFalse(result['answer']['ok'])
                self.assertEqual(result['answer']['pe'],'20')
                self.assertEqual(result['remaining'],1)
                self.assertEqual(result['misses'],0)
                if phase=='daily':
                    for ticker in server.deck(day)[1:]:guess(ticker,True)
            self.assertEqual(guess(server.pools[0][0])['misses'],1)
            self.assertEqual(guess(server.pools[0][0],True)['remaining'],0)

    def test_recap_after_15(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(server,'history',{}), patch.object(server,'save',Path(tmp)/'progress.json'):
            day=date(2026,12,15)
            for index,t in enumerate(server.deck(day)):
                self.assertEqual(server.state(day)['recap'],[])
                if index in (0,1):
                    server.record_answer(day,t,server.stocks[t][0],False,{},wrong=True)
                if index==1:
                    for _ in range(2):
                        result=server.record_answer(day,t,server.stocks[t][0],False,{},wrong=True)
                else:
                    result=server.record_answer(day,t,server.stocks[t][0],True,{})
            self.assertEqual([(r['ticker'],r['solved']) for r in result['recap']],[(server.pools[0][0],True),(server.pools[0][1],False)])
            self.assertEqual(result['ticker'],server.pools[0][1])

    def test_fifteen_new_stocks_after_legacy_quiz(self):
        start=date(2026,12,15)
        with patch.object(server,'history',{}):
            first=server.deck(start)
            server.history[str(start)]=[dict(ticker=t,ok=True) for t in server.pools[0][:35]]
            self.assertEqual(first,server.pools[0][:15])
            self.assertEqual(server.deck(start+timedelta(days=1)),server.pools[0][35:50])
            for row in server.history[str(start)][15:]:row['ok']=False
            today=server.state(start)
            self.assertEqual(today['size'],15)
            self.assertEqual(len(today['items']),15)
            self.assertEqual(today['deferred'],0)
            self.assertEqual(today['recap'],[])
            self.assertEqual(today['phase'],'final')
            self.assertEqual(server.state(start+timedelta(days=1))['remaining'],0)
            self.assertEqual(server.state(start+timedelta(days=1))['size'],15)

    def test_final_round_once(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(server,'history',{}), patch.object(server,'save',Path(tmp)/'progress.json'):
            day=date(2026,12,15)
            def play(t,ok=True):
                return server.record_answer(day,t,server.stocks[t][0],ok,{},wrong=not ok)
            for t in server.deck(day):result=play(t)
            seen=[]
            for i in range(15):
                self.assertEqual(result['phase'],'final')
                t=result['ticker']
                seen.append(t)
                result=play(t,i!=0)
                self.assertEqual(len(result['final']),i+1)
                self.assertNotEqual(result['ticker'],t)
                self.assertEqual(result['misses'],0)
                self.assertEqual(result['final'][-1]['ok'],i!=0)
                server.history=json.loads(server.save.read_text())
                self.assertEqual(server.state(day)['ticker'],result['ticker'])
            self.assertCountEqual(seen,server.deck(day))
            self.assertEqual(result['phase'],'complete')
            self.assertIsNone(result['ticker'])
            self.assertEqual(sum(row['ok'] for row in result['final']),14)
            self.assertEqual(server.state(day+timedelta(days=1))['remaining'],0)

    def test_no_immediate_repeats_even_after_misses(self):
        sp=server.pools[0]
        def rows(tickers):
            return [dict(ticker=t,ok=True,final=dict(ok=t!=sp[0],misses=0)) for t in tickers]
        with patch.object(server,'history',{'2026-01-01':rows(sp[15:]),'2026-01-02':rows(sp[:15])}):
            fresh=server.deck('2026-01-03')
            self.assertEqual(len(set(fresh)),15)
            self.assertFalse(set(fresh)&set(sp[:15]))

    def test_coverage_gate(self):
        day=date(2026,12,26)
        sp,other=server.pools
        rows=[dict(ticker=t,ok=True,final=dict(ok=True,misses=0)) for t in sp[:-1]+[sp[0],other[0]]]
        with patch.object(server,'history',{'2026-12-20':rows}):
            self.assertEqual(server.state(day)['completed'],500)
            self.assertEqual(server.state(day)['spCount'],499)
            self.assertFalse(server.state(day)["second"])
            self.assertEqual(server.state(day)["spSeen"],499)
            self.assertEqual(server.deck(day)[0],sp[-1])
            rows.append(dict(ticker=sp[-1],ok=True,final=dict(ok=False,misses=1)))
            self.assertTrue(server.state(day)['second'])
            self.assertEqual(server.state(day)['spCount'],499)
            self.assertTrue(set(server.deck(day))<=set(other))
            self.assertNotIn(other[0],server.deck(day))

    def test_full_coverage(self):
        with patch.object(server,'history',{}):
            sequence=[]
            for i in range(67):
                day=f'2026-01-01~{i:06d}'
                tickers=server.deck(day)
                self.assertEqual(len(set(tickers)),15)
                sequence.extend(tickers)
                server.history[day]=[dict(ticker=t,ok=True,final=dict(ok=False,misses=1)) for t in tickers]
            self.assertEqual(sequence[:1000],server.pools[0]+server.pools[1])
            self.assertEqual(server.mastered(),set())

    def test_resume_and_history(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(server,'history',{}), patch.object(server,'save',Path(tmp)/'progress.json'), patch.object(server,'today',return_value=date(2026,12,26)) as clock:
            for n in range(2):
                session=server.active_session()
                original=server.deck(session)
                for i in range(30):
                    t=server.state(session)['ticker']
                    if i==3:clock.return_value=date(2026,12,27)
                    result=server.record_answer(session,t,server.stocks[t][0],i!=20,{},wrong=i==20)
                    server.history=json.loads(server.save.read_text())
                    if i<29:self.assertEqual(server.active_session(),session)
                self.assertEqual(result['phase'],'complete')
                self.assertNotEqual(server.active_session(),session)
                self.assertFalse(set(original)&set(server.deck(server.active_session())))
                past=list(server.results())
                self.assertEqual(len(past),n+1)
                self.assertEqual(sum(r['ok'] for r in past[0]['final']),14)

    def test_hint_requires_unaided_review(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(server,'history',{}), patch.object(server,'save',Path(tmp)/'progress.json'):
            day=server.active_session()
            deck=server.deck(day)
            def solve(t):
                return server.record_answer(day,t,server.stocks[t][0],True,{})
            for t in deck:
                if t in (deck[0],deck[-1]):
                    for level in range(1,4):
                        self.assertIn('hint',server.record_hint(day,t,level))
                    server.history=json.loads(server.save.read_text())
                    self.assertEqual(server.state(day)['misses'],0)
                s=solve(t)
            self.assertEqual(s['remaining'],2)
            self.assertEqual([r['ticker'] for r in s['recap'] if r['hinted'] and not r['solved']],[deck[0],deck[-1]])
            for t in (deck[0],deck[-1]):
                self.assertEqual(s['phase'],'review')
                self.assertEqual(s['ticker'],t)
                for level in range(1,4):
                    self.assertIn('hint',server.record_hint(day,t,level))
                server.history=json.loads(server.save.read_text())
                s=solve(t)
            self.assertEqual(s['remaining'],2)
            for t in (deck[0],deck[-1]):
                self.assertEqual(s['ticker'],t)
                s=solve(t)
            for field in ('dailyHints','reviewHints'):
                self.assertEqual(sum(r.get(field,0) for r in s['items']),6)
            self.assertEqual(s['phase'],'final')
            self.assertTrue(server.record_hint(day,s['ticker'],1)['blocked'])
            self.assertTrue(server.record_hint(day,s['ticker'],1,True)['blocked'])

    def test_best_retry(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(server,'history',{}), patch.object(server,'save',Path(tmp)/'progress.json'):
            day=server.active_session()
            deck=server.deck(day)
            for i in range(30):
                t=server.state(day)['ticker']
                server.record_answer(day,t,server.stocks[t][0],i<25,{})
            def retry(n):
                return server.score_retry(day,{t:server.stocks[t][0] if i<n else 'wrong' for i,t in enumerate(deck)})
            self.assertTrue(server.score_retry(day,{})['stale'])
            self.assertEqual(retry(8)['best'],10)
            self.assertTrue(retry(12)['improved'])
            self.assertFalse(retry(12)['improved'])
            self.assertEqual(retry(6)['completed'],12)
            self.assertEqual(retry(6)['mastery'],0)
            server.history=json.loads(server.save.read_text())
            self.assertEqual(server.mastered(),set(deck[:12]))
            self.assertEqual(sum(r['ok'] for r in list(server.results())[0]['final']),12)

            newer=server.active_session()
            t=server.state(newer)['ticker']
            server.record_answer(newer,t,server.stocks[t][0],True,{})
            before=server.state(newer)['ticker']
            self.assertTrue(server.score_retry(newer,{t:server.stocks[t][0]})['stale'])
            self.assertTrue(server.reverse_answer(before,before)['stale'])
            self.assertEqual(server.reverse_answer(deck[0],'wrong')['mastery'],0)
            self.assertEqual(server.reverse_answer(deck[0],deck[0].lower())['mastery'],1)
            self.assertEqual(server.reverse_answer(deck[0],deck[0])['mastery'],1)
            self.assertEqual(server.reverse_answer(deck[-1],deck[-1])['mastery'],1)
            self.assertEqual(retry(15)['mastery'],2)
            server.history=json.loads(server.save.read_text())
            self.assertEqual(server.state(newer)['mastery'],2)
            passed={r['ticker'] for d in server.results() for r in d['items'] if r['reverseOK']}
            self.assertEqual(passed,{deck[0],deck[-1]})
            self.assertEqual(retry(8)['best'],15)
            self.assertEqual(list(server.results())[-1]['originalScore'],10)
            self.assertEqual(server.active_session(),newer)
            self.assertEqual(server.state(newer)['ticker'],before)
            self.assertEqual(server.state(newer)['completed'],15)

    def test_quick_quiz(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(server,'history',{}), patch.object(server,'save',Path(tmp)/'progress.json'):
            day=server.active_session()
            answers={}
            for i in range(5):
                t=server.state(day)['ticker']
                answers[t]=server.stocks[t][0]
                s=server.record_answer(day,t,answers[t],i!=0,{},wrong=i==0,quick=True)
                server.history=json.loads(server.save.read_text())
                self.assertEqual(s['size'],5)
                self.assertEqual(len(s['final']),i+1)
                if i<4:
                    self.assertEqual(server.active_session(),day)
                    self.assertEqual(s['phase'],'final')
                    self.assertTrue(server.record_hint(day,s['ticker'],1)['blocked'])
                    self.assertEqual(s['completed'],0)
            self.assertEqual(s['phase'],'complete')
            self.assertEqual(s['completed'],4)
            self.assertEqual(len(answers),5)
            self.assertTrue(next(server.results())['complete'])
            fresh=server.state(server.active_session())
            self.assertEqual(fresh['size'],15)
            self.assertNotIn(fresh['ticker'],answers)
            self.assertEqual(server.score_retry(day,answers)['best'],5)

    def test_resume_twenty(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(server,'history',{}), patch.object(server,'save',Path(tmp)/'progress.json'):
            day=server.active_session()
            server.history[day]=[dict(quizSize=20,ticker=t,ok=True) for t in server.pools[0][:20]]
            server.history[day][-1]['final']=dict(ticker=server.pools[0][19],ok=True,misses=0)
            self.assertEqual(server.active_session(),day)
            self.assertEqual(server.state(day)['size'],15)
            for _ in range(14):
                t=server.state(day)['ticker']
                server.record_answer(day,t,server.stocks[t][0],True,{})
            self.assertEqual(server.state(day)['phase'],'complete')
            self.assertEqual(server.state(server.active_session())['size'],15)
