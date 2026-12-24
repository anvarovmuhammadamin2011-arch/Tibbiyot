"""shared/ papkasidagi kontent: taomlar, mavsum taqvimi va retsept qoralamalari."""

import json
from functools import lru_cache
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import Recipe


def _load(path: str) -> dict[str, Any]:
    return json.loads((get_settings().shared_dir / path).read_text(encoding="utf-8"))


@lru_cache
def foods() -> dict[str, dict[str, Any]]:
    return {item["id"]: item for item in _load("foods/foods.json")["items"]}


@lru_cache
def season() -> dict[str, Any]:
    return _load("season/calendar.json")


async def load_recipe_drafts(db: AsyncSession) -> None:
    """Faqat yangi retseptni qo'shadi: muharrir o'zgartirgan matn ustidan yozilmaydi."""
    data = _load("recipes/recipes.json")
    known = set(await db.scalars(select(Recipe.slug)))
    for item in data["items"]:
        if item["slug"] not in known:
            db.add(Recipe(**item, source=data["source"]))
    await db.commit()


async def visible_recipes(db: AsyncSession) -> list[Recipe]:
    statuses = ["published"] + (["draft"] if get_settings().app_env == "dev" else [])
    return list(await db.scalars(select(Recipe).where(Recipe.status.in_(statuses)).order_by(Recipe.title_uz)))


def season_tags(recipe: Recipe, month: int) -> list[str]:
    fresh = set(season()["months"][str(month)])
    return [i["tag"] for i in recipe.ingredients if i["tag"] in fresh]


def match(recipes: list[Recipe], have: set[str], month: int) -> list[tuple[Recipe, list[str]]]:
    """Yetishmayotgani kam va uydagisi ko'p retsept birinchi; teng bo'lsa mavsumiysi oldinda."""
    found = []
    for recipe in recipes:
        tags = {i["tag"] for i in recipe.ingredients}
        if tags & have:
            missing = [i["name"] for i in recipe.ingredients if i["tag"] not in have]
            share = len(tags & have) / len(tags)
            found.append((-share, len(missing), -len(season_tags(recipe, month)), recipe.title_uz, recipe, missing))
    return [(row[4], row[5]) for row in sorted(found, key=lambda row: row[:4])]
