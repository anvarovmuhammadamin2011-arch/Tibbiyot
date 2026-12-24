import uuid
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Query
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select

from app.api.deps import DB, ConsentedUser
from app.api.health_data import Limit, Offset, Page, _delete, _page, _put
from app.core.security import utcnow
from app.domain import calc
from app.services import care, content, records

router = APIRouter()


class FoodOut(BaseModel):
    id: str
    name: str
    unit: str
    kcal: int
    approximate: bool
    steps: int
    minutes: int


class Ingredient(BaseModel):
    tag: str
    name: str
    amount: str


class RecipeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title_uz: str
    cooking_method: str
    ingredients: list[Ingredient]
    steps_uz: list[str]
    status: str
    source: str


class RecipeMatch(BaseModel):
    recipe: RecipeOut
    missing: list[str]


class Product(BaseModel):
    tag: str
    name: str
    in_season: bool


class SeasonOut(BaseModel):
    month: int
    status: str
    products: list[Product]


def _month() -> int:
    return calc.local_day(utcnow()).month


@router.get("/foods", tags=["food"])
async def foods(q: str | None = None) -> list[FoodOut]:
    result = []
    for item in content.foods().values():
        if q is None or q.strip().lower() in item["name"].lower():
            equal = calc.meal_equivalent(item["kcal"])
            result.append(FoodOut(**item, steps=equal.steps, minutes=equal.minutes))
    return result


@router.get("/season/current", tags=["food"])
async def season_current(month: Annotated[int | None, Query(ge=1, le=12)] = None) -> SeasonOut:
    month = month or _month()
    fresh = content.season()["months"][str(month)]
    products = [Product(**p, in_season=p["tag"] in fresh) for p in content.season()["products"]]
    products.sort(key=lambda p: not p.in_season)
    return SeasonOut(month=month, status=content.season()["status"], products=products)


@router.get("/recipes", tags=["food"])
async def recipes(db: DB) -> list[RecipeOut]:
    return [RecipeOut.model_validate(r) for r in await content.visible_recipes(db)]


@router.get("/recipes/match", tags=["food"])
async def recipes_match(db: DB, have: Annotated[list[str], Query(min_length=1, max_length=30)]) -> list[RecipeMatch]:
    found = content.match(await content.visible_recipes(db), set(have), _month())
    return [RecipeMatch(recipe=RecipeOut.model_validate(r), missing=missing) for r, missing in found]


@router.post("/shopping/from-plan", tags=["food"])
async def shopping_from_plan(user: ConsentedUser, db: DB, start: date) -> list[care.ShoppingOut]:
    await records.lock_user(db, user)
    rows = [care.ShoppingOut.model_validate(r) for r in await care.shopping_from_plan(db, user, start)]
    await db.commit()
    return rows


def _crud(path: str, entity: str, order: str, tag: str) -> None:
    """Oddiy yozuvlar uchun ro'yxat, saqlash (PUT, mijoz ID'si bilan) va o'chirish."""
    spec = records.ENTITIES[entity]
    schema, out, model = spec.schema, spec.out, spec.model

    @router.get(path, tags=[tag], name=f"list_{entity}")
    async def _list(user: ConsentedUser, db: DB, limit: Limit = 50, offset: Offset = 0) -> Page[out]:
        query = select(model).where(model.user_id == user.id, model.deleted_at.is_(None))
        return await _page(db, query, (getattr(model, order).desc(), model.id), out, limit, offset)

    @router.put(path + "/{row_id}", tags=[tag], name=f"put_{entity}")
    async def _save(row_id: uuid.UUID, data: schema, user: ConsentedUser, db: DB) -> out:
        return await _put(db, user, entity, row_id, data)

    @router.delete(path + "/{row_id}", status_code=204, tags=[tag], name=f"delete_{entity}")
    async def _remove(row_id: uuid.UUID, user: ConsentedUser, db: DB) -> None:
        await _delete(db, user, entity, row_id)


_crud("/meals", "meal", "logged_at", "food")
_crud("/meal-plans", "meal_plan", "plan_date", "food")
_crud("/shopping", "shopping", "name", "food")
_crud("/medications", "medication", "name", "care")
_crud("/medication-logs", "medication_log", "scheduled_at", "care")
_crud("/reminders", "reminder", "kind", "care")
