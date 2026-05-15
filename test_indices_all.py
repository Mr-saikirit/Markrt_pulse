import asyncio
import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), "backend"))

from backend.indices import _fetch_all

async def main():
    print("Testing _fetch_all()...")
    res = await _fetch_all()
    print("Result length:", len(res))
    if len(res) > 0:
        print("First item:", res[0])
    else:
        print("Empty result!")

if __name__ == "__main__":
    asyncio.run(main())
