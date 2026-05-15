import yfinance as yf
df_raw = yf.download("RELIANCE.NS", period="2y", interval="1d", progress=False, auto_adjust=True)
print("Shape:", df_raw.shape)
print("Columns before:", df_raw.columns)
df_raw.columns = [c[0] if isinstance(c, tuple) else c for c in df_raw.columns]
print("Columns after:", df_raw.columns)
print(df_raw.head())
