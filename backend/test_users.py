import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

async def run():
    client = AsyncIOMotorClient('mongodb://localhost:27017')
    db = client['marketpulse']
    users = await db.users.find().to_list(10)
    print(f'Total users in DB: {len(users)}')
    for u in users:
        print(f"Name: {u.get('name')}, Email: {u.get('email')}, Role: {u.get('role')}")

if __name__ == '__main__':
    asyncio.run(run())
