import yfinance as yf
import pandas as pd
import numpy as np
from fastapi import APIRouter, HTTPException
from datetime import datetime
import pytz
import asyncio

router = APIRouter()
IST = pytz.timezone("Asia/Kolkata")

# ---------------- SYMBOL FIX ---------------- #

def _nse(symbol: str) -> str:
    """Convert symbols to correct Yahoo Finance tickers"""

    sym = symbol.upper()

    mapping = {
        "NIFTY": "^NSEI",
        "NIFTY50": "^NSEI",
        "BANKNIFTY": "^NSEBANK",
        "HDFC": "HDFCBANK.NS"
    }

    if sym in mapping:
        return mapping[sym]

    if sym.startswith("^"):
        return sym

    return f"{sym}.NS"


# ---------------- EMA ---------------- #

def _ema(series, p):
    return series.ewm(span=p, adjust=False).mean()


# ---------------- RSI ---------------- #

def _rsi(close, period=14):
    delta = close.diff()
    gain = delta.clip(lower=0).rolling(period).mean()
    loss = (-delta.clip(upper=0)).rolling(period).mean()
    rs = gain / loss.replace(0, np.nan)
    return 100 - (100 / (1 + rs))


# ---------------- VWAP ---------------- #

def _vwap(df):
    tp = (df["High"] + df["Low"] + df["Close"]) / 3
    # Use timezone localized or normalized dates for groupby
    dates = df.index.tz_convert("Asia/Kolkata").date if df.index.tz is not None else df.index.date
    return (tp * df["Volume"]).groupby(dates).cumsum() / df["Volume"].groupby(dates).cumsum()


# ---------------- MACD ---------------- #

def _macd(close):
    ema12 = _ema(close, 12)
    ema26 = _ema(close, 26)
    macd = ema12 - ema26
    signal = _ema(macd, 9)
    hist = macd - signal
    return macd, signal, hist


# ---------------- MAIN ANALYSIS ---------------- #

def _analyze_intraday(symbol: str, interval: str = "5m"):

    ticker = _nse(symbol)

    period = "5d"

    try:

        df = yf.download(
            ticker,
            period=period,
            interval=interval,
            progress=False,
            auto_adjust=True,
            threads=False
        )

    except Exception:
        raise ValueError(f"Failed to download data for {symbol}")

    if df.empty or len(df) < 20:
        raise ValueError(f"Not enough intraday data for {symbol}")

    df.columns = [c[0] if isinstance(c, tuple) else c for c in df.columns]

    close = df["Close"]
    high = df["High"]
    low = df["Low"]
    volume = df["Volume"]

    # Indicators

    ema9 = _ema(close, 9)
    ema21 = _ema(close, 21)

    rsi = _rsi(close)

    vwap = _vwap(df)

    macd_line, macd_sig, macd_hist = _macd(close)

    # Current values

    price = float(close.iloc[-1])
    ema9_val = float(ema9.iloc[-1])
    ema21_val = float(ema21.iloc[-1])
    rsi_val = float(rsi.iloc[-1])
    vwap_val = float(vwap.iloc[-1])
    macd_val = float(macd_hist.iloc[-1])

    buy_score = 0
    sell_score = 0
    reasons = []

    # EMA logic

    if ema9_val > ema21_val:
        buy_score += 2
        reasons.append("🟢 EMA 9 above EMA 21 — bullish momentum")
    else:
        sell_score += 2
        reasons.append("🔴 EMA 9 below EMA 21 — bearish momentum")

    # VWAP logic

    if price > vwap_val:
        buy_score += 2
        reasons.append("🟢 Price above VWAP")
    else:
        sell_score += 2
        reasons.append("🔴 Price below VWAP")

    # RSI logic

    if rsi_val < 30:
        buy_score += 2
        reasons.append("🟢 RSI oversold")

    elif rsi_val > 70:
        sell_score += 2
        reasons.append("🔴 RSI overbought")

    # MACD

    if macd_val > 0:
        buy_score += 1
        reasons.append("🟢 MACD bullish")
    else:
        sell_score += 1
        reasons.append("🔴 MACD bearish")

    # Final signal

    if buy_score > sell_score:
        signal = "BUY"
    elif sell_score > buy_score:
        signal = "SELL"
    else:
        signal = "NEUTRAL"

    confidence = int(max(buy_score, sell_score) / (buy_score + sell_score + 1) * 100)

    atr = float((high - low).rolling(14).mean().iloc[-1])

    entry = round(price, 2)

    if signal == "BUY":

        stop = round(price - atr, 2)
        target1 = round(price + atr * 1.5, 2)
        target2 = round(price + atr * 2.5, 2)

    elif signal == "SELL":

        stop = round(price + atr, 2)
        target1 = round(price - atr * 1.5, 2)
        target2 = round(price - atr * 2.5, 2)

    else:

        stop = entry
        target1 = entry
        target2 = entry

    return {

        "symbol": symbol.upper(),
        "ticker": ticker,
        "interval": interval,
        "signal": signal,
        "confidence": confidence,

        "current_price": entry,

        "entry": entry,
        "stop_loss": stop,
        "target1": target1,
        "target2": target2,

        "rr_ratio": round((target1 - entry) / (entry - stop), 2) if entry != stop else 0,

        "indicators": {
            "rsi": round(rsi_val, 2),
            "vwap": round(vwap_val, 2),
            "ema9": round(ema9_val, 2),
            "ema21": round(ema21_val, 2),
            "macd_hist": round(macd_val, 3)
        },

        "day_stats": {
            "open": round(float(df["Open"].iloc[0]), 2),
            "high": round(float(high.max()), 2),
            "low": round(float(low.min()), 2),
            "change": round(price - float(df["Open"].iloc[0]), 2),
            "change_pct": round((price - float(df["Open"].iloc[0])) / float(df["Open"].iloc[0]) * 100, 2)
        },

        "reasons": reasons,

        "timestamp": datetime.now(IST).isoformat()
    }


# ---------------- API ROUTE ---------------- #

@router.get("/intraday/{symbol}")
async def get_intraday_signal(symbol: str, interval: str = "5m"):

    try:

        loop = asyncio.get_event_loop()

        result = await loop.run_in_executor(
            None,
            _analyze_intraday,
            symbol,
            interval
        )

        return result

    except ValueError as e:

        raise HTTPException(404, str(e))

    except Exception as e:

        raise HTTPException(500, str(e))

@router.get("/intraday/{symbol}/options")
async def get_intraday_options(symbol: str):
    try:
        loop = asyncio.get_event_loop()
        result = await loop.run_in_executor(None, _analyze_intraday, symbol, "5m")
        
        signal = result["signal"]
        spot = result["current_price"]
        
        step = 50 if "NIFTY" in symbol.upper() and "BANK" not in symbol.upper() else 100 if "BANKNIFTY" in symbol.upper() else max(1, round(spot * 0.01))
        
        atm = round(spot / step) * step
        ce_strike = atm + step
        pe_strike = atm - step
        
        direction = signal
        if signal == "BUY":
            action = "BUY CE"
            rec = "CE"
            premium_entry = round(spot * 0.005, 2)
        elif signal == "SELL":
            action = "BUY PE"
            rec = "PE"
            premium_entry = round(spot * 0.005, 2)
        else:
            action = "WAIT"
            rec = "WAIT"
            premium_entry = 0

        target = round(premium_entry * 1.5, 2)
        sl = round(premium_entry * 0.5, 2)
        
        return {
            "direction": direction,
            "action": action,
            "spot_price": spot,
            "strikes": {"ce_strike": ce_strike, "pe_strike": pe_strike, "atm": atm},
            "recommended": rec,
            "premium": {"approx_entry": premium_entry, "target": target, "stop_loss": sl},
            "expiry": "Current Week",
            "lot_size": 50 if "NIFTY" in symbol.upper() else 15 if "BANKNIFTY" in symbol.upper() else 500,
            "disclaimer": "F&O trading is highly risky. This is AI generated estimation and not financial advice."
        }
    except Exception as e:
        raise HTTPException(500, str(e))