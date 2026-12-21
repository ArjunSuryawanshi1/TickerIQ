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
                    self.assertEqual(guess('CMG'),dict(wrong=True,misses=n))
                    server.history=json.loads(server.save.read_text())
                    self.assertEqual(server.state(day)['misses'],n)
                result=guess('CMG')
                self.assertFalse(result['answer']['ok'])
                self.assertEqual(result['answer']['pe'],'20')
                self.assertEqual(result['remaining'],1)
                self.assertEqual(result['misses'],0)
                if phase=='daily':
                    for ticker in server.deck(day)[1:]:guess(ticker,True)
            self.assertEqual(guess('CMG')['misses'],1)
            self.assertEqual(guess('CMG',True)['remaining'],0)

    def test_recap_after_ten(self):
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
            self.assertEqual([(r['ticker'],r['solved']) for r in result['recap']],[('CMG',True),('CVS',False)])
            self.assertEqual(result['ticker'],'CVS')

    def test_ten_new_stocks_after_legacy_quiz(self):
        start=date(2026,12,15)
        with patch.object(server,'history',{}):
            decks=[server.deck(start+timedelta(days=i)) for i in range(100)]
            self.assertTrue(all(len(d)==10 for d in decks))
            self.assertEqual(len(set().union(*decks)),1000)
            server.history[str(start)]=[dict(ticker=t,ok=True) for t in decks[0]+decks[1]]
            self.assertEqual(server.deck(start+timedelta(days=1)),decks[2])
            for row in server.history[str(start)][10:]:row['ok']=False
            today=server.state(start)
            self.assertEqual(today['size'],10)
            self.assertEqual(len(today['items']),10)
            self.assertEqual(today['deferred'],0)
            self.assertEqual(today['recap'],[])
            self.assertEqual(today['phase'],'final')
            self.assertEqual(server.state(start+timedelta(days=1))['remaining'],0)
            self.assertEqual(server.state(start+timedelta(days=1))['size'],10)

    def test_final_round_once(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(server,'history',{}), patch.object(server,'save',Path(tmp)/'progress.json'):
            day=date(2026,12,15)
            def play(t,ok=True):
                return server.record_answer(day,t,server.stocks[t][0],ok,{},wrong=not ok)
            for t in server.deck(day):result=play(t)
            seen=[]
            for i in range(10):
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
            self.assertEqual(sum(row['ok'] for row in result['final']),9)
            self.assertEqual(server.state(day+timedelta(days=1))['remaining'],0)
