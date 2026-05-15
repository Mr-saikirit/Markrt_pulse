import motor.motor_asyncio
import asyncio
import os
from dotenv import load_dotenv

load_dotenv()
MONGODB_URL = os.getenv("MONGODB_URL")

async def test_db():
    print(f"Testing connection: {MONGODB_URL}")
    client = motor.motor_asyncio.AsyncIOMotorClient(MONGODB_URL)
    db = client['marketpulse']
    try:
        # Trigger an actual network call for creating an index
        await db.users.create_index("email", unique=True)
        print("Index created successfully!")
    except Exception as e:
        print("CRASH TRACEBACK:")
        import traceback
        traceback.print_exc()

asyncio.run(test_db())
