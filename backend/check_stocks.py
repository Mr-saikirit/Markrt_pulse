import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

async def run():
    client = AsyncIOMotorClient('mongodb://localhost:27017')
    db = client['marketpulse']
    stocks = await db.stocks.find().to_list(100)
    print(f'Total stocks in DB: {len(stocks)}')
    for s in stocks:
        print(f"Name: {s.get('name')}, Symbol: {s.get('symbol')}, Price: {s.get('current_price')}")

if __name__ == '__main__':
    asyncio.run(run())
