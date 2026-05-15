import asyncio
from datetime import datetime

import pytest

# since tests in this repo are simple scripts we won't pull in pytest framework,
# but we'll mimic the structure so that running the file prints debug output.

from stocks import _is_market_open, get_live_prices, _get_cached_prices
from database import connect_db, close_db

class LiveReq:
    def __init__(self, symbols):
        self.symbols = symbols

async def test_market_flag():
    # this will print whether the function thinks the market is open
    print(f"Market open? {_is_market_open()}")
    # verify we can force a closed market
    closed = _is_market_open(datetime(2023, 1, 1, 0, 0))
    print(f"Jan 1 2023 midnight IST -> open? {closed}")

async def test_fallback_cache():
    db = await connect_db()
    # insert a dummy stock document
    await db.stocks.update_one({"symbol": "DUMMY"}, {"$set": {"current_price": 123}}, upsert=True)
    await close_db()
    # monkey‑patch the helper to simulate closed market
    import stocks as stocks_mod
    stocks_mod._is_market_open = lambda now=None: False
    resp = await get_live_prices(LiveReq(["DUMMY"]))
    print("live prices response when market closed (should use cache):", resp)

if __name__ == "__main__":
    asyncio.run(test_market_flag())
    asyncio.run(test_fallback_cache())
