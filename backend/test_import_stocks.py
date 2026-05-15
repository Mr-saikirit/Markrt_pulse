import asyncio
from import_stocks import import_nse_stocks
from database import connect_db, close_db

async def test_import():
    db = await connect_db()
    count_before = await db.stocks.count_documents({})
    print(f"Before import: {count_before} stocks")
    inserted = await import_nse_stocks(db)
    count_after = await db.stocks.count_documents({})
    print(f"Inserted {inserted} stocks, total now {count_after}")

if __name__ == "__main__":
    asyncio.run(test_import())
