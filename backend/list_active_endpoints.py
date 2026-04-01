import asyncio
from sqlalchemy import select
from database import AsyncSessionLocal
from models import APIEndpoint

async def list_endpoints():
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(APIEndpoint))
        endpoints = result.scalars().all()
        print(f"{'Path':<25} | {'Model':<25} | {'Template'}")
        print("-" * 80)
        for ep in endpoints:
            print(f"{ep.path:<25} | {ep.model:<25} | {ep.prompt_template}")

if __name__ == "__main__":
    asyncio.run(list_endpoints())
