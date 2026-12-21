import unittest
import server

class Answers(unittest.TestCase):
    def test_spelling_and_names(self):
        for ticker,guess in [('CMG','Chipolte'),('CMG','chipotle'),('ABNB','Air B&B'),
                             ('ABNB','Airbn'),('ANET','Arsita'),('ADSK','Autodsek'),
                             ('HSIC','Henry Shine'),('HSIC','Henry Shein'),('AIT','Applied Industrial Tech'),
                             ('BLDR','Builder First Source'),('CRS','Carpentr'),('PPG','PPG'),
                             ('CEG','Constelation Energey'),('AAPL','Aple'),('MSFT','Microsft')]:
            with self.subTest(guess=guess):self.assertTrue(server.match(ticker,guess))
    def test_different_companies(self):
        for ticker,guess in [('CEG','Constellation Brands'),('AIT','Applied Materials'),
                             ('GOOG','Apple'),('CMG','CMG'),('HSIC','Henry Ford'),
                             ('NVR','NVS'),('PPG','PPL'),('AAPL','App'),('AMAT','Applied'),
                             ('ADSK',''),('CMG','pizza')]:
            with self.subTest(guess=guess):self.assertFalse(server.match(ticker,guess))
    def test_catalog(self):
        for t,(name,_) in server.stocks.items():
            self.assertTrue(server.match(t,name),t)
