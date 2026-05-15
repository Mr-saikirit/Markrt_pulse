import asyncio
from database import connect_db, close_db

async def check():
    db = await connect_db()
    count = await db.stocks.count_documents({})
    print("Total stocks in Database:", count)
    await close_db()

asyncio.run(check())
