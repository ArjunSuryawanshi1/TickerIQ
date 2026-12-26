"""Retrieve prices and trailing P/E for personalized daily quizzes in batches."""
import json, subprocess
def snapshot(stocks,day):
    quotes={}
    symbols=list(stocks)
    for i in range(0,len(symbols),200):
        chunk=symbols[i:i+200]
        tickers=[exchange+':'+t.replace('-','.') for t in chunk for exchange in ('NASDAQ','NYSE','AMEX')]
        body=dict(symbols=dict(tickers=tickers),columns=['name','close','price_earnings_ttm'])
        result=subprocess.run(['curl','-fsSL','--max-time','20','--retry','2','https://scanner.tradingview.com/america/scan','-H','Content-Type: application/json','-d','@-'],input=json.dumps(body),capture_output=True,text=True)
        if result.returncode:continue
        for row in json.loads(result.stdout)['data']:
            name,price,pe=row['d']
            t=name.replace('.','-')
            if t in chunk and price:
                quotes[t]=dict(price=f'{price:,.2f}',pe=f'{pe:.2f}' if pe is not None else 'N/A',asof=f'Retrieved {day} · TradingView')
    return quotes
