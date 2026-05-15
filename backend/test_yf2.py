# test_yf2.py - run this to find the exact working method
import yfinance as yf
import pandas as pd
from datetime import date, timedelta

print(f"yfinance: {yf.__version__}")
print()

sym = "RELIANCE.NS"

# Test A: history with start/end dates
print("Test A: history(start=, end=)")
try:
    t = yf.Ticker(sym)
    end   = date.today()
    start = end - timedelta(days=365*5)
    df = t.history(start=start.strftime("%Y-%m-%d"), end=end.strftime("%Y-%m-%d"), interval="1d")
    print(f"  Rows: {len(df)}")
    print(f"  Columns: {list(df.columns)}")
    print(f"  Index type: {type(df.index)}")
    print(f"  Index tz: {df.index.tz if hasattr(df.index,'tz') else 'none'}")
    if len(df) > 0:
        print(f"  First date: {df.index[0]}")
        print(f"  Last date: {df.index[-1]}")
        print("  ✓ WORKS" if len(df) > 200 else f"  ✗ Only {len(df)} rows")
    else:
        print("  ✗ EMPTY")
except Exception as e:
    print(f"  ✗ ERROR: {e}")

print()

# Test B: history with period="max"  
print("Test B: history(period='max')")
try:
    t  = yf.Ticker(sym)
    df = t.history(period="max", interval="1d")
    print(f"  Rows: {len(df)}")
    if len(df) > 200:
        print("  ✓ WORKS")
    else:
        print(f"  ✗ Only {len(df)} rows")
except Exception as e:
    print(f"  ✗ ERROR: {e}")

print()

# Test C: yf.download with dates
print("Test C: yf.download(start=, end=)")
try:
    end   = date.today()
    start = end - timedelta(days=365*5)
    df = yf.download(sym, start=start.strftime("%Y-%m-%d"), end=end.strftime("%Y-%m-%d"),
                     interval="1d", progress=False, auto_adjust=True)
    print(f"  Rows: {len(df)}")
    print(f"  Columns: {list(df.columns)}")
    if len(df) > 200:
        print("  ✓ WORKS")
    else:
        print(f"  ✗ Only {len(df)} rows")
except Exception as e:
    print(f"  ✗ ERROR: {e}")

print()

# Test D: direct requests API (always works)
print("Test D: Direct Yahoo Finance requests API")
try:
    import requests, json
    from datetime import datetime
    end_ts   = int(datetime.now().timestamp())
    start_ts = int((datetime.now() - timedelta(days=365*5)).timestamp())
    url = f"https://query2.finance.yahoo.com/v8/finance/chart/{sym}?interval=1d&period1={start_ts}&period2={end_ts}"
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        'Accept': 'application/json',
    }
    r = requests.get(url, headers=headers, timeout=15)
    data = r.json()
    result = data.get('chart', {}).get('result', [])
    if result:
        prices = result[0]['indicators']['quote'][0]['close']
        prices = [p for p in prices if p is not None]
        print(f"  Got {len(prices)} price points")
        if len(prices) > 200:
            print("  ✓ WORKS — use this method")
        else:
            print(f"  ✗ Only {len(prices)} prices")
    else:
        print(f"  ✗ No result in response")
except Exception as e:
    print(f"  ✗ ERROR: {e}")

print()
print("Share the output above.")