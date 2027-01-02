# TickerIQ

A daily ticker-symbol quiz with 15 companies, same-day review, and a one-guess final check. Choose voice, text, or both. Completed counts distinct correct tickers in the best completed Final Check of each quiz. History keeps the original score visible after a higher retry. Continue is available immediately after each answer. Open Company summaries on the results screen to review one flashcard every 15 seconds. The deck pauses in background tabs and supports manual navigation, pause and replay. After each standard, quick or retry quiz, a separate company-to-ticker quiz shuffles the same stocks, scores one guess each and saves unfinished rounds in this browser. On Saturday in New York time, continue from those results to Saturday Mastery. It asks for every company first answered from Sunday through Saturday, without a size limit. Older records use their quiz date when no answer date exists. Correct reverse answers stay out of future rounds. Mastery counts stocks passed in both directions. A paused weekly quiz resumes in the same browser that Saturday. Ties preserve the earlier result.

## Run locally

Use Python 3.9+ with time zone data and curl. From the project directory, run `python3 server.py`. On macOS you can also double-click `Start Quiz.command`.

Open [TickerIQ](http://localhost:8765/) in your browser. For phone access, connect to the same Wi-Fi and use the computer's LAN IP address on port 8765. The server listens on all interfaces and shares progress across devices without authentication. Use it on a trusted network.

Before starting a new quiz, choose Standard (15 stocks) or Quick Quiz (5 stocks). Quick Quiz is a single pass with one guess per ticker and no hints. It saves progress and supports retries from History.

In Standard, hints work during the first round and review. A hinted ticker returns for an unaided try. The hint summary lets you start Final Check or choose Not now and study the answers. Final Check and retries have no hints.

Reopen to resume an unfinished round, even across midnight. Finishing Final Check loads the next set automatically. Use History → Quiz scores → Retry quiz to replay any completed set in shuffled order. An unfinished retry resumes in the same browser, and completing it returns you to the current quiz. Only higher scores replace your best. Scores are stored locally in `progress.json` and excluded from Git.

## Data and audio

The first pool covers 500 distinct S&P 500 companies, checked against [SPY holdings](https://www.ssga.com/us/en/intermediary/library-content/products/fund-data/etfs/us/holdings-daily-us-en-spy.xlsx) on December 23, 2026. GOOG, FOX and NWS each represent their company once. Coverage counts each answered ticker once, including misses. New quizzes use unseen S&P tickers first. After the 500th, the same quiz continues into the next 500. The other 500 come from a December 15, 2026 [CompaniesMarketCap](https://companiesmarketcap.com/usa/largest-companies-in-the-usa-by-market-cap/) snapshot. The website uses a daily [TradingView](https://www.tradingview.com/) snapshot. [Stock Analysis](https://stockanalysis.com/) supplies prices and trailing P/E when available. Quotes may be delayed. The short company profiles use [TradingView industry information](https://www.tradingview.com/markets/stocks-usa/sectorandindustry-industry/) and reported employee counts. Additional sources include [Mobility Global](https://ir.mobilityglobal.com/company-information) and [Vylor](https://stockanalysis.com/stocks/vylr/company/).

The Kokoro Heart voice spells each multi-letter ticker in a single take. Single-letter tickers use the individually cleaned letter recordings. To regenerate multi-letter WAV files from the local model, run `python3 record_tickers.py`. No model download is needed to play. The optional voice_assets.py generator uses local ONNX assets, NumPy and ONNX Runtime. Space Grotesk is bundled under the SIL Open Font License in dist/OFL.txt.

## Tests

Run `python3 -m unittest test_answers test_review test_recordings` and `node test_voice.js`.

## GitHub Pages

[Play TickerIQ](https://arjunsuryawanshi1.github.io/TickerIQ/). The browser saves scores locally on each device. History lists quiz results and lets you search for a ticker’s Final Check scores. Quotes are dated snapshots. If a quote is unavailable the quiz shows the original catalog price and marks P/E unavailable.

Build with `python3 build_pages.py public` and run `node test_pages.cjs` to check the browser quiz. Only publish the generated assets in public.

GitHub Actions rebuilds the site at 02:37 UTC each day and on pushes to main. The workflow can also be run manually from the Actions tab.
