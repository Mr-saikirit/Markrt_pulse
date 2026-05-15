import yfinance as yf
print("yfinance version:", yf.__version__)
tkr = yf.Ticker("RELIANCE.NS")
df = tkr.history(period="2y")
print("History Shape:", df.shape)
print("History Columns:", df.columns)
if getattr(df, 'empty', True):
    print("History DataFrame is empty")
else:
    print(df.head())