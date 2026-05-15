import asyncio
from ai_engine import fetch_and_analyze_stock
from database import connect_db, close_db

async def run():
    print("Testing fetch_and_analyze_stock for RELIANCE...")
    await connect_db()
    try:
        data = await fetch_and_analyze_stock("RELIANCE")
        if data:
            print("Successfully fetched data:")
            print({k: data[k] for k in ["symbol", "name", "current_price"]})
        else:
            print("Failed to fetch data, returned None")
    finally:
        await close_db()

asyncio.run(run())
