
"""
Run this script ONCE to seed your MongoDB with live NSE stock data.
It works whether the market is open or closed.

Usage:
    python populate.py
"""
import asyncio
from database import connect_db, close_db
from admin import _full_analysis_update, CORE_STOCKS


async def main():
    print("=" * 60)
    print("  MarketPulse — Database Seeder")
    print("=" * 60)

    db = await connect_db()

    count = await db.stocks.count_documents({})
    print(f"\n📊 Stocks currently in DB: {count}")
    print(f"📋 Will fetch data for {len(CORE_STOCKS)} core NSE stocks\n")

    await _full_analysis_update(CORE_STOCKS, db)

    final = await db.stocks.count_documents({})
    print(f"\n✅ Done! Stocks in DB: {final}")

    # Show a sample
    samples = await db.stocks.find(
        {"current_price": {"$exists": True, "$ne": None}},
        {"symbol": 1, "current_price": 1, "signal": 1, "confidence": 1}
    ).limit(10).to_list(10)

    print("\nSample stocks:")
    for s in samples:
        print(f"  {s['symbol']:15} ₹{s.get('current_price', 'N/A'):>10}  [{s.get('signal', '?')}] {s.get('confidence', 0)}%")

    await close_db()


if __name__ == "__main__":
    asyncio.run(main())