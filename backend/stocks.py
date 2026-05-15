from fastapi import APIRouter, HTTPException, Depends, Query, File, UploadFile, BackgroundTasks
from database import get_db
from auth import get_current_user
from ai_engine import fetch_and_analyze_stock, get_historical_data, get_historical_data_async, NSE_STOCKS
from vision_engine import analyze_chart_image
from datetime import datetime, timedelta
from pydantic import BaseModel
from typing import List
import asyncio
import pandas as pd
import yfinance as yf
from difflib import get_close_matches

router = APIRouter()


def _parse_dt(value) -> datetime:
    """Safely parse last_updated whether it's a string or datetime."""
    if value is None:
        return datetime.min
    if isinstance(value, datetime):
        return value.replace(tzinfo=None)
    if isinstance(value, str):
        try:
            return datetime.fromisoformat(
                value.replace("Z", "").replace("+00:00", "")
            )
        except Exception:
            return datetime.min
    return datetime.min


def _is_market_open() -> bool:
    from datetime import timedelta
    ist = datetime.utcnow() + timedelta(hours=5, minutes=30)
    t = ist.hour * 60 + ist.minute
    return ist.weekday() < 5 and (9 * 60 + 15) <= t <= (15 * 60 + 30)


def _clean_stock(stock: dict) -> dict:
    """Remove MongoDB _id and serialise datetime fields."""
    stock["id"] = str(stock.pop("_id", None))
    if isinstance(stock.get("last_updated"), datetime):
        stock["last_updated"] = stock["last_updated"].isoformat()
    return stock


# ─── Routes ──────────────────────────────────────────────────────────────────

@router.get("/stocks")
async def get_all_stocks(
    limit: int = Query(50, le=100),
    skip: int = 0,
    signal: str = None
):
    db = get_db()
    query = {}
    if signal:
        query["signal"] = signal.upper()

    # Only return stocks that have a real price
    query["current_price"] = {"$exists": True, "$ne": None}

    stocks = await db.stocks.find(query).skip(skip).limit(limit).to_list(limit)
    result = [_clean_stock(s) for s in stocks]

    return {
        "stocks": result,
        "total": await db.stocks.count_documents(query),
        "skip": skip,
        "limit": limit
    }


@router.get("/stocks/overview")
async def market_overview():
    db = get_db()

    # Get stocks that actually have price data
    all_stocks = await db.stocks.find(
        {"current_price": {"$exists": True, "$ne": None}}
    ).to_list(200)

    for s in all_stocks:
        _clean_stock(s)

    buy_signals  = [s for s in all_stocks if s.get("signal") == "BUY"]
    sell_signals = [s for s in all_stocks if s.get("signal") == "SELL"]

    gainers = sorted(all_stocks, key=lambda x: x.get("price_change_pct") or 0, reverse=True)[:5]
    losers  = sorted(all_stocks, key=lambda x: x.get("price_change_pct") or 0)[:5]

    return {
        "total_stocks": len(all_stocks),
        "buy_signals":  len(buy_signals),
        "sell_signals": len(sell_signals),
        "hold_signals": len(all_stocks) - len(buy_signals) - len(sell_signals),
        "top_gainers":  gainers,
        "top_losers":   losers,
        "recent_buy_signals": sorted(buy_signals, key=lambda x: x.get("confidence") or 0, reverse=True)[:5],
        "last_updated": datetime.utcnow().isoformat()
    }


@router.get("/stock/{symbol}")
async def get_stock(symbol: str, background_tasks: BackgroundTasks):
    db = get_db()
    symbol = symbol.upper()

    stock = await db.stocks.find_one({"symbol": symbol})
    stale = (datetime.utcnow() - _parse_dt(stock.get("last_updated") if stock else None)) > timedelta(minutes=10)

    if not stock or stale or not stock.get("current_price"):
        fresh = await fetch_and_analyze_stock(symbol)
        if not fresh:
            suggestions = get_close_matches(symbol, NSE_STOCKS, n=5, cutoff=0.6)
            msg = f"Stock '{symbol}' not found"
            if suggestions:
                msg += f". Did you mean: {', '.join(suggestions)}?"
            raise HTTPException(404, msg)

        await db.stocks.update_one({"symbol": symbol}, {"$set": fresh}, upsert=True)
        fresh.pop("_id", None)
        return fresh

    return _clean_stock(stock)


@router.get("/signal/{symbol}")
async def get_signal(symbol: str, background_tasks: BackgroundTasks):
    db = get_db()
    symbol = symbol.upper()

    stock = await db.stocks.find_one({"symbol": symbol})
    stale = (datetime.utcnow() - _parse_dt(stock.get("last_updated") if stock else None)) > timedelta(minutes=10)

    if not stock or stale or not stock.get("current_price"):
        fresh = await fetch_and_analyze_stock(symbol)
        if not fresh:
            raise HTTPException(404, f"Stock {symbol} not found")
        await db.stocks.update_one({"symbol": symbol}, {"$set": fresh}, upsert=True)
        return _signal_response(symbol, fresh)

    return _signal_response(symbol, stock)


def _signal_response(symbol, data):
    return {
        "stock":         symbol,
        "signal":        data.get("signal", "HOLD"),
        "confidence":    data.get("confidence", 50),
        "stop_loss":     data.get("stop_loss"),
        "target":        data.get("target"),
        "current_price": data.get("current_price"),
        "rsi":           data.get("rsi"),
        "reasons":       data.get("signal_reasons", []),
        "last_updated":  data.get("last_updated"),
    }


@router.get("/history/{symbol}")
async def get_stock_history(
    symbol: str,
    period: str = Query("3mo", regex="^(1d|5d|1mo|3mo|6mo|1y|2y)$")
):
    data = await get_historical_data_async(symbol, period)
    if not data:
        raise HTTPException(404, f"No history found for {symbol}")
    return {"symbol": symbol.upper(), "period": period, "data": data}


@router.post("/refresh/{symbol}")
async def refresh_stock(symbol: str, background_tasks: BackgroundTasks, current_user=Depends(get_current_user)):
    db = get_db()
    symbol = symbol.upper()
    fresh = await fetch_and_analyze_stock(symbol)
    if not fresh:
        raise HTTPException(404, f"Could not fetch data for {symbol}")
    await db.stocks.update_one({"symbol": symbol}, {"$set": fresh}, upsert=True)
    return {"message": f"Stock {symbol} refreshed", "data": fresh}


@router.get("/search/stocks")
async def search_stocks(q: str = Query(..., min_length=1)):
    db = get_db()
    query = {
        "$or": [
            {"symbol": {"$regex": q.upper(), "$options": "i"}},
            {"name":   {"$regex": q,         "$options": "i"}}
        ]
    }
    stocks = await db.stocks.find(query).limit(10).to_list(10)
    for s in stocks:
        _clean_stock(s)

    nse_matches = [s for s in NSE_STOCKS if q.upper() in s]
    return {"results": stocks, "suggestions": nse_matches[:10]}


class LivePriceRequest(BaseModel):
    symbols: List[str]


@router.post("/stocks/live")
async def get_live_prices(req: LivePriceRequest):
    if not req.symbols:
        return {"prices": {}}

    # Outside market hours return cached DB values
    if not _is_market_open():
        return await _cached_prices(req.symbols[:50])

    symbols = req.symbols[:50]
    yf_symbols = [s if s.endswith(".NS") else f"{s}.NS" for s in symbols]

    try:
        data = await asyncio.to_thread(
            yf.download, tickers=yf_symbols, period="2d", interval="1m", progress=False
        )

        if data.empty:
            return await _cached_prices(symbols)

        prices = {}
        for sym, orig in zip(yf_symbols, symbols):
            try:
                if isinstance(data.columns, pd.MultiIndex):
                    if sym not in data["Close"].columns:
                        continue
                    series = data["Close"][sym].dropna()
                else:
                    series = data["Close"].dropna()

                if series.empty:
                    continue

                curr = round(float(series.iloc[-1]), 2)
                prev = curr
                if len(series) > 1 and series.index[-1].date() != series.index[0].date():
                    prev_day = series[series.index.date < series.index[-1].date()]
                    if not prev_day.empty:
                        prev = round(float(prev_day.iloc[-1]), 2)

                change = round(curr - prev, 2)
                change_pct = round((change / prev) * 100, 2) if prev > 0 else 0
                prices[orig] = {"current_price": curr, "price_change": change, "price_change_pct": change_pct}
            except Exception:
                pass

        return {"prices": prices}

    except Exception as e:
        print(f"Live price error: {e}")
        return await _cached_prices(symbols)


async def _cached_prices(symbols: List[str]):
    db = get_db()
    prices = {}
    for sym in symbols:
        try:
            s = await db.stocks.find_one({"symbol": sym.upper()})
            if s and s.get("current_price"):
                prices[sym] = {
                    "current_price":    s.get("current_price", 0),
                    "price_change":     s.get("price_change", 0),
                    "price_change_pct": s.get("price_change_pct", 0),
                }
        except Exception:
            pass
    return {"prices": prices}


@router.post("/analyze-chart")
async def analyze_chart(file: UploadFile = File(...), current_user=Depends(get_current_user)):
    if not file.content_type.startswith("image/"):
        raise HTTPException(400, "Only image files are allowed")
    contents = await file.read()
    result = await analyze_chart_image(contents, mime_type=file.content_type)
    if result.get("error"):
        raise HTTPException(500, result["message"])
    return result