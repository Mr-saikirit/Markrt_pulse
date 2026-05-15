import asyncio
from admin import system_logs
import populate

# The populate script has already run, so the `admin.py` module in this process is fresh.
# We need to run update_all_stocks inside a script and print system_logs
from admin import update_all_stocks
from database import connect_db, close_db

async def check():
    await connect_db()
    try:
        await update_all_stocks()
        for log in system_logs:
            print(f"[{log['level']}] {log['message']}")
    finally:
        await close_db()

asyncio.run(check())
