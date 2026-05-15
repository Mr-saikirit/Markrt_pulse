from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING
import os
from dotenv import load_dotenv
import certifi

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL")
DB_NAME = os.getenv("DB_NAME", "marketpulse")

client = None
db = None


# ─────────────────────────────────────────────
# Create Indexes
# ─────────────────────────────────────────────
async def init_indexes(database):
    await database.users.create_index("email", unique=True)
    await database.stocks.create_index("symbol", unique=True)
    await database.stocks.create_index("signal")

    await database.portfolio.create_index(
        [("user_id", ASCENDING), ("symbol", ASCENDING)]
    )

    await database.watchlist.create_index(
        [("user_id", ASCENDING), ("symbol", ASCENDING)]
    )

    await database.alerts.create_index(
        [("user_id", ASCENDING), ("symbol", ASCENDING)]
    )


# ─────────────────────────────────────────────
# CONNECT DATABASE (FIXED)
# ─────────────────────────────────────────────
async def connect_db():
    global client, db

    if not MONGODB_URL:
        raise ValueError("❌ MONGODB_URL not found in .env")

    try:
        print("\n🔌 Connecting to MongoDB...")

        # Detect Atlas or Local
        if "mongodb+srv" in MONGODB_URL:
            # ✅ Atlas (Cloud)
            client = AsyncIOMotorClient(
                MONGODB_URL,
                tls=True,
                tlsCAFile=certifi.where(),
                serverSelectionTimeoutMS=15000
            )
        else:
            # ✅ Local MongoDB
            client = AsyncIOMotorClient(MONGODB_URL)

        # Test connection
        await client.admin.command("ping")

        db = client[DB_NAME]

        # Create indexes
        await init_indexes(db)

        print(f"✅ MongoDB Connected: {DB_NAME}\n")

        return db

    except Exception as e:
        print("\n❌ MongoDB Connection Failed")
        print("Error:", e)
        raise e


# ─────────────────────────────────────────────
# CLOSE DATABASE
# ─────────────────────────────────────────────
async def close_db():
    global client
    if client:
        client.close()
        print("❌ MongoDB Disconnected")


# ─────────────────────────────────────────────
# GET DATABASE INSTANCE
# ─────────────────────────────────────────────
def get_db():
    if db is None:
        raise RuntimeError("❌ Database not initialized")
    return db