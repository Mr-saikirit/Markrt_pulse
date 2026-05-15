import pandas as pd
import requests

def get_nse_stocks():
    # URL for all NSE listed equities
    url = "https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv"
    
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    }
    
    try:
        print("Downloading NSE stock list...")
        response = requests.get(url, headers=headers)
        response.raise_for_status()
        
        with open("equity.csv", "wb") as f:
            f.write(response.content)
            
        df = pd.read_csv("equity.csv")
        symbols = df['SYMBOL'].tolist()
        print(f"Successfully found {len(symbols)} stocks!")
        print("First 10:", symbols[:10])
    except Exception as e:
        print("Failed:", e)

get_nse_stocks()
