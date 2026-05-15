import asyncio
import logging
from ai_engine import fetch_and_analyze_stock

logging.basicConfig(level=logging.DEBUG)

async def main():
    res = await fetch_and_analyze_stock('HDFCBANK')
    print("RESULT:", res)

asyncio.run(main())
