import asyncio
import json
import os
from contextlib import asynccontextmanager

from bson import ObjectId
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pymongo import ReturnDocument

from database import close_database, dishes_collection, prepare_database
from models import Dish, DishStatusUpdate


def serialize_dish(document: dict) -> dict:
    """Return only public dish fields; MongoDB's ObjectId is not JSON serializable."""
    return {
        "dishId": document["dishId"],
        "dishName": document["dishName"],
        "imageUrl": document["imageUrl"],
        "isPublished": document["isPublished"],
    }


@asynccontextmanager
async def lifespan(_: FastAPI):
    await prepare_database()
    yield
    close_database()


app = FastAPI(
    title="Dish Dashboard API",
    description="Manage dishes and stream status changes to dashboard clients.",
    version="1.0.0",
    lifespan=lifespan,
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "PATCH", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/", tags=["Health"])
async def root():
    return {"message": "Dish Dashboard API is running"}


@app.get("/api/health", tags=["Health"])
async def health_check():
    return {"status": "ok"}


@app.get("/api/dishes", response_model=list[Dish], tags=["Dishes"])
async def get_dishes():
    documents = await dishes_collection.find().sort("dishName", 1).to_list(length=None)
    return [serialize_dish(document) for document in documents]


@app.patch("/api/dishes/{dish_id}/toggle", response_model=Dish, tags=["Dishes"])
async def toggle_dish(dish_id: str):
    document = await dishes_collection.find_one_and_update(
        {"dishId": dish_id},
        [{"$set": {"isPublished": {"$not": ["$isPublished"]}}}],
        return_document=ReturnDocument.AFTER,
    )
    if document is None:
        raise HTTPException(status_code=404, detail="Dish not found")
    return serialize_dish(document)


@app.patch("/api/dishes/{dish_id}/status", response_model=Dish, tags=["Dishes"])
async def update_dish_status(dish_id: str, status: DishStatusUpdate):
    document = await dishes_collection.find_one_and_update(
        {"dishId": dish_id},
        {"$set": {"isPublished": status.is_published}},
        return_document=ReturnDocument.AFTER,
    )
    if document is None:
        raise HTTPException(status_code=404, detail="Dish not found")
    return serialize_dish(document)


@app.get("/api/dishes/stream", tags=["Dishes"])
async def stream_dish_updates(request: Request):
    async def event_generator():
        # Each client keeps a tiny snapshot. This works on Atlas free tier and also
        # notices changes made directly in MongoDB, without change-stream setup.
        previous: dict[str, dict] = {}

        while not await request.is_disconnected():
            documents = await dishes_collection.find().to_list(length=None)
            current = {
                str(document.get("_id", ObjectId())): serialize_dish(document)
                for document in documents
            }

            if previous:
                for key, dish in current.items():
                    if previous.get(key) != dish:
                        yield f"event: dish-updated\ndata: {json.dumps(dish)}\n\n"

            previous = current
            # A comment keeps proxies from considering an otherwise quiet stream idle.
            yield ": keep-alive\n\n"
            await asyncio.sleep(2)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
