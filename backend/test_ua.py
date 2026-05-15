import yfinance as yf
import requests
import io
import pandas as pd

# Test direct generic request with a custom user agent to bypass the block
url = "https://query2.finance.yahoo.com/v8/finance/chart/RELIANCE.NS"
headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
}
response = requests.get(url, headers=headers)
print("Status:", response.status_code)
if response.status_code == 200:
    print(response.json()['chart']['result'][0]['meta']['regularMarketPrice'])
