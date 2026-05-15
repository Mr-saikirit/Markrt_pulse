import yfinance as yf
import time

symbols = ["RELIANCE.NS", "TCS.NS", "INFY.NS", "HDFCBANK.NS", "ITC.NS", "SBIN.NS"] * 5 # 30 symbols

start = time.time()
data = yf.download(symbols, period="1d", interval="1m")
print(f"Downloaded in {time.time() - start:.2f} seconds")
if not data.empty:
    print(data['Close'].iloc[-1])
