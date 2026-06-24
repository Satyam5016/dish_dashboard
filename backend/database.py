import os

import certifi
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
MONGODB_DB = os.getenv("MONGODB_DB", "dish_dashboard")

client_options = {}
if MONGODB_URI.startswith("mongodb+srv://"):
    client_options["tlsCAFile"] = certifi.where()

client = AsyncIOMotorClient(MONGODB_URI, **client_options)
database = client[MONGODB_DB]
dishes_collection = database["dishes"]


async def prepare_database() -> None:
    """Ensure MongoDB enforces the unique dishId from our schema."""
    await dishes_collection.create_index("dishId", unique=True)


def close_database() -> None:
    client.close()
