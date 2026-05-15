import asyncio
from main import app
from database import connect_db, close_db
from fastapi.testclient import TestClient

client = TestClient(app)

async def test_register():
    await connect_db()
    try:
        response = client.post("/register", json={
            "name": "tester",
            "email": "tester@test.com",
            "password": "password123"
        })
        print("Status Code:", response.status_code)
        print("Response:", response.json())
    finally:
        await close_db()

asyncio.run(test_register())
