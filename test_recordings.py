"""Check the audio library without loading the synthesis model."""
from array import array
from io import BytesIO
import sys
import unittest
import wave

from server import stocks, ticker_audio


class RecordingTests(unittest.TestCase):
    def test_every_ticker_has_playable_audio(self):
        for symbol in stocks:
            with self.subTest(symbol=symbol):
                with wave.open(BytesIO(ticker_audio(symbol))) as clip:
                    self.assertEqual(clip.getparams()[:3], (1, 2, 24000))
                    frames = clip.getnframes()
                    self.assertGreater(frames, 24000 * len(symbol) * 0.16)
                    self.assertLess(frames, 24000 * (len(symbol) + 1))
                    samples = array('h', clip.readframes(frames))
                    if sys.byteorder != 'little':
                        samples.byteswap()
                    self.assertEqual(len(samples), frames)
                    self.assertGreater(max(samples), 1000)
                    self.assertLess(max(samples), 32767)
                    self.assertGreater(min(samples), -32768)
                    self.assertFalse(any(samples[:240]))
                    self.assertFalse(any(samples[-240:]))

    def test_only_catalog_symbols(self):
        with self.assertRaises(ValueError):
            ticker_audio('../server')


if __name__ == '__main__':
    unittest.main()
