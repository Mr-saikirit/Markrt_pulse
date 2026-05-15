import asyncio
import logging
import os
from datetime import datetime, timedelta
from admin import update_all_stocks, add_log, _is_market_open

logger = logging.getLogger(__name__)

UPDATE_INTERVAL = int(os.getenv("UPDATE_INTERVAL_SECONDS", "300"))  # 5 minutes


async def start_scheduler():
    add_log("INFO", f"Scheduler started (interval: {UPDATE_INTERVAL}s)")

    # Short delay for DB to settle
    await asyncio.sleep(3)

    # ALWAYS do a full populate on startup — market hours don't matter here
    # This ensures the frontend has data from the moment the server starts
    add_log("INFO", "Running startup stock populate (ignoring market hours)...")
    try:
        from admin import _full_analysis_update, CORE_STOCKS
        from database import get_db
        db = get_db()

        # Check how many stocks are already in DB
        count = await db.stocks.count_documents({})
        add_log("INFO", f"Stocks currently in DB: {count}")

        if count < 10:
            add_log("INFO", "DB is sparse — running full analysis for core stocks...")
            await _full_analysis_update(CORE_STOCKS, db)
        else:
            add_log("INFO", "DB has data — running quick refresh...")
            await update_all_stocks()

    except Exception as e:
        add_log("ERROR", f"Startup populate error: {e}")

    # Continuous update loop
    while True:
        try:
            await asyncio.sleep(UPDATE_INTERVAL)

            now = datetime.utcnow()
            ist = now + timedelta(hours=5, minutes=30)

            if _is_market_open(now):
                add_log("INFO", f"Market open (IST {ist.hour:02d}:{ist.minute:02d}) — updating prices")
                await update_all_stocks()
            else:
                add_log("INFO", f"Market closed (IST {ist.hour:02d}:{ist.minute:02d}) — skipping")

        except asyncio.CancelledError:
            add_log("INFO", "Scheduler stopped")
            break
        except Exception as e:
            add_log("ERROR", f"Scheduler error: {e}")
            await asyncio.sleep(60)



































































































































