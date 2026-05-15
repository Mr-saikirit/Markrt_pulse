import yfinance as yf
import traceback

ticker = "^NSEI"
try:
    print(f"Fetching {ticker}")
    t = yf.Ticker(ticker)
    fi = t.fast_info
    print("Fast info keys:", dir(fi))
    last = getattr(fi, "last_price", None) or getattr(fi, "regularMarketPrice", None)
    prev = getattr(fi, "previous_close", None) or getattr(fi, "regularMarketPreviousClose", None)
    if last is None or prev is None:
        hist = t.history(period="2d", interval="1d")
        print("History:", hist)
except Exception as e:
    with open("err.txt", "w") as f:
        traceback.print_exc(file=f)
    print(f"Error: {e}")
