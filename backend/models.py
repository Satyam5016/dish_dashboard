from pydantic import BaseModel, ConfigDict, Field


class Dish(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    dish_id: str = Field(alias="dishId")
    dish_name: str = Field(alias="dishName")
    image_url: str = Field(alias="imageUrl")
    is_published: bool = Field(alias="isPublished")


class DishStatusUpdate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    is_published: bool = Field(alias="isPublished")
