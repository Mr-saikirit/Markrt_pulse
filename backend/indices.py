import requests
import asyncio
from fastapi import APIRouter
from datetime import datetime
import pytz

router = APIRouter()
IST = pytz.timezone("Asia/Kolkata")

INDICES = [
    {"name": "NIFTY 50",       "symbol": "^NSEI", "category": "Broad Market"},
    {"name": "SENSEX",         "symbol": "^BSESN", "category": "Broad Market"},
    {"name": "NIFTY BANK",     "symbol": "^NSEBANK", "category": "Sectoral"},
    {"name": "NIFTY IT",       "symbol": "^CNXIT", "category": "Sectoral"},
    {"name": "NIFTY MIDCAP",   "symbol": "NIFTY_MIDCAP_100.NS", "category": "Broad Market"},
    {"name": "INDIA VIX",      "symbol": "^INDIAVIX", "category": "Volatility"},
]

def _fetch_index(symbol: str) -> dict:
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "application/json",
    }
    try:
        url  = f"https://query2.finance.yahoo.com/v8/finance/chart/{symbol}?interval=1d&range=5d"
        r    = requests.get(url, headers=headers, timeout=10)
        data = r.json()
        res  = data.get("chart", {}).get("result", [])
        if not res:
            return None
        meta  = res[0].get("meta", {})
        price = meta.get("regularMarketPrice", 0)
        prev  = meta.get("chartPreviousClose") or meta.get("previousClose", price)
        chg   = round(price - prev, 2)
        pct   = round((chg / prev) * 100, 2) if prev else 0
        return {
            "symbol":     symbol,
            "last":       round(float(price), 2),
            "change":     chg,
            "change_pct": pct,
            "is_up":      chg >= 0,
        }
    except Exception:
        return None


def _fetch_all_sync():
    results = []
    for idx in INDICES:
        data = _fetch_index(idx["symbol"])
        if data:
            results.append({"name": idx["name"], "category": idx.get("category", "Broad Market"), **data})
    return results


@router.get("/indices")
async def get_indices():
    loop = asyncio.get_event_loop()
    data = await loop.run_in_executor(None, _fetch_all_sync)

    now = datetime.now(IST)
    weekday = now.weekday()
    hour    = now.hour
    minute  = now.minute
    market_open = (
        weekday < 5 and
        (hour > 9 or (hour == 9 and minute >= 15)) and
        (hour < 15 or (hour == 15 and minute <= 30))
    )

    return {
        "indices":     data,
        "market_open": market_open,
        "timestamp":   now.isoformat(),
    }