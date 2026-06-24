import asyncio
import json
from pathlib import Path

from pymongo import UpdateOne

from database import close_database, dishes_collection, prepare_database
from models import Dish

DATA_FILE = Path(__file__).with_name("dishes.json")


async def seed_database() -> None:
    with DATA_FILE.open(encoding="utf-8") as file:
        raw_dishes = json.load(file)

    dishes = [Dish.model_validate(item).model_dump(by_alias=True) for item in raw_dishes]
    await prepare_database()

    if not dishes:
        print("No dishes found in dishes.json.")
        return

    operations = [
        UpdateOne({"dishId": dish["dishId"]}, {"$set": dish}, upsert=True)
        for dish in dishes
    ]
    result = await dishes_collection.bulk_write(operations)
    print(
        f"Seed complete: {result.upserted_count} inserted, "
        f"{result.modified_count} updated, {len(dishes)} processed."
    )


async def main() -> None:
    try:
        await seed_database()
    finally:
        close_database()


if __name__ == "__main__":
    asyncio.run(main())
