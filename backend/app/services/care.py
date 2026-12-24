"""Ovqat, menyu, xarid, dori va eslatma yozuvlari. records.ENTITIES ro'yxatiga qo'shiladi."""

import uuid
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Annotated, Any, Literal

from pydantic import AfterValidator, AwareDatetime, Field, StringConstraints
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ApiError
from app.domain import calc
from app.models import (
    MealLog,
    MealPlan,
    Medication,
    MedicationLog,
    Reminder,
    ShoppingItem,
    User,
)
from app.services import content
from app.services.records import ENTITIES, Entity, In, Num, Out, _check_day, _check_moment, owned, upsert

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Unit = Literal["коса", "пиёла", "ликопча", "бурда", "дона", "кафт"]
Slot = Literal["breakfast", "lunch", "dinner"]


def _unique(values: list) -> list:
    return sorted(set(values))


Clock = Annotated[str, StringConstraints(pattern=r"^([01][0-9]|2[0-3]):[0-5][0-9]$")]
Times = Annotated[list[Clock], Field(min_length=1, max_length=24), AfterValidator(_unique)]


class MealIn(In):
    food_id: str | None = None
    food_name: Name | None = None
    portion_unit: Unit | None = None
    kcal: Num | None = Field(None, ge=1, le=5000)
    portion_modifier: Literal["light", "normal", "heavy"] = "normal"
    source: Literal["ai", "manual"] = "manual"
    logged_at: AwareDatetime


class MealPlanIn(In):
    plan_date: date
    slots: dict[Slot, int | None]


class ShoppingIn(In):
    name: Name
    amount: Annotated[str, StringConstraints(max_length=300)] | None = None
    checked: bool = False
    source: Literal["manual", "plan"] = "manual"


class MedicationIn(In):
    name: Name
    instructions: Annotated[str, StringConstraints(max_length=500)] | None = None
    times: Times
    enabled: bool = True


class MedicationLogIn(In):
    medication_id: uuid.UUID
    scheduled_at: AwareDatetime
    taken_at: AwareDatetime


class ReminderIn(In):
    kind: Literal["water", "gym", "sleep", "checkup"]
    times: Times
    weekdays: Annotated[
        list[Annotated[int, Field(ge=0, le=6)]], Field(min_length=1, max_length=7), AfterValidator(_unique)
    ] = list(range(7))
    enabled: bool = True


class MealOut(Out):
    food_id: str | None
    food_name: str
    portion_unit: str
    portion_modifier: str
    calories_kcal: Num | None
    required_steps: int | None
    walking_minutes: int | None
    source: str
    logged_at: datetime


class MealPlanOut(Out):
    plan_date: date
    slots: dict[str, int | None]


class ShoppingOut(Out):
    name: str
    amount: str | None
    checked: bool
    source: str


class MedicationOut(Out):
    name: str
    instructions: str | None
    times: list[str]
    enabled: bool


class MedicationLogOut(Out):
    medication_id: uuid.UUID
    scheduled_at: datetime
    taken_at: datetime


class ReminderOut(Out):
    kind: str
    times: list[str]
    weekdays: list[int]
    enabled: bool


async def _meal_values(db: AsyncSession, user: User, data: MealIn, row: MealLog | None) -> dict[str, Any]:
    _check_moment(data.logged_at)
    kcal = data.kcal
    if data.food_id is not None:
        food = content.foods().get(data.food_id)
        if food is None:
            raise ApiError(422, "food_unknown")
        if data.food_name or data.portion_unit or kcal is not None:
            raise ApiError(422, "food_fields_conflict")
        name, unit, kcal = food["name"], food["unit"], Decimal(food["kcal"])
    elif data.food_name and data.portion_unit:
        name, unit = data.food_name, data.portion_unit
    else:
        raise ApiError(422, "food_required")
    values = {
        "food_id": data.food_id,
        "food_name": name,
        "portion_unit": unit,
        "portion_modifier": data.portion_modifier,
        "source": data.source,
        "logged_at": data.logged_at,
        "calories_kcal": None,
        "required_steps": None,
        "walking_minutes": None,
    }
    if kcal is not None and not user.is_pregnant:
        result = calc.meal_equivalent(kcal, data.portion_modifier)
        values |= {
            "calories_kcal": round(result.kcal, 2),
            "required_steps": result.steps,
            "walking_minutes": result.minutes,
        }
    return values


async def _plan_values(db: AsyncSession, user: User, data: MealPlanIn, row: MealPlan | None) -> dict[str, Any]:
    today = calc.local_day(datetime.now(calc.LOCAL_TZ))
    if abs((data.plan_date - today).days) > 366:
        raise ApiError(422, "date_invalid")
    known = {r.id for r in await content.visible_recipes(db)}
    if not {v for v in data.slots.values() if v is not None} <= known:
        raise ApiError(422, "recipe_unknown")
    keep = row.slots if row is not None and row.deleted_at is None else {}
    return {"plan_date": data.plan_date, "slots": keep | data.slots}


async def _plain_values(db: AsyncSession, user: User, data: In, row: Any) -> dict[str, Any]:
    return data.model_dump()


async def _taken_values(db: AsyncSession, user: User, data: MedicationLogIn, row: Any) -> dict[str, Any]:
    _check_moment(data.scheduled_at)
    _check_moment(data.taken_at)
    await owned(db, user, "medication", data.medication_id)
    return data.model_dump()


ENTITIES |= {
    "meal": Entity(MealLog, MealIn, MealOut, _meal_values),
    "meal_plan": Entity(MealPlan, MealPlanIn, MealPlanOut, _plan_values, "plan_date"),
    "shopping": Entity(ShoppingItem, ShoppingIn, ShoppingOut, _plain_values),
    "medication": Entity(Medication, MedicationIn, MedicationOut, _plain_values),
    "medication_log": Entity(MedicationLog, MedicationLogIn, MedicationLogOut, _taken_values, immutable=True),
    "reminder": Entity(Reminder, ReminderIn, ReminderOut, _plain_values, "kind"),
}


async def shopping_from_plan(db: AsyncSession, user: User, start: date) -> list[ShoppingItem]:
    """7 kunlik menyudan xarid ro'yxati.

    ID (foydalanuvchi, hafta, mahsulot) dan hosil bo'ladi: qayta yaratish yoki ikkinchi qurilma dublikat ochmaydi.
    Foydalanuvchi belgilagan yoki o'chirgan mahsulot holati saqlanadi.
    """
    _check_day(start - timedelta(days=60))
    plans = await db.scalars(
        select(MealPlan).where(
            MealPlan.user_id == user.id,
            MealPlan.deleted_at.is_(None),
            MealPlan.plan_date >= start,
            MealPlan.plan_date < start + timedelta(days=7),
        )
    )
    recipes = {r.id: r for r in await content.visible_recipes(db)}
    needed: dict[str, tuple[str, list[str]]] = {}
    for plan in plans:
        for recipe_id in plan.slots.values():
            for item in recipes[recipe_id].ingredients if recipe_id in recipes else []:
                needed.setdefault(item["tag"], (item["name"], []))[1].append(item["amount"])
    rows = []
    for tag, (name, amounts) in sorted(needed.items()):
        row_id = uuid.uuid5(user.id, f"shopping:{start.isoformat()}:{tag}")
        old = await db.get(ShoppingItem, row_id)
        amount = "; ".join(f"{a} × {amounts.count(a)}" if amounts.count(a) > 1 else a for a in dict.fromkeys(amounts))
        checked = old.checked if old is not None else False
        data = ShoppingIn(name=name, amount=amount[:300], checked=checked, source="plan")
        row, status = await upsert(db, user, "shopping", row_id, data)
        if status != "deleted":
            rows.append(row)
    return rows
