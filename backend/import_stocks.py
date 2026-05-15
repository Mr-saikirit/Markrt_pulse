import pandas as pd
import asyncio
from database import connect_db, get_db

async def import_stocks():
    await connect_db()
    db = get_db()

    df = pd.read_csv("equity.csv")

    count = 0

    for _, row in df.iterrows():
        symbol = str(row.get("SYMBOL", "")).strip()

        if not symbol:
            continue

        stock_doc = {
            "symbol": symbol,
            "name": row.get("NAME OF COMPANY", ""),
            "series": row.get("SERIES", ""),
            "created_at": None
        }

        try:
            await db.stocks.update_one(
                {"symbol": symbol},
                {"$set": stock_doc},
                upsert=True
            )
            count += 1
        except Exception as e:
            print("Error:", e)

    print(f"✅ Imported {count} stocks into DB")

if __name__ == "__main__":
    asyncio.run(import_stocks())