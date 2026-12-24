"""Sof hisob-kitob funksiyalari (PROMPT.md 5-bo'lim)."""

from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

from app.domain.rules import Number, round_half_up

LOCAL_TZ = ZoneInfo("Asia/Tashkent")
GLASS_ML = 250
PORTIONS = {"light": Decimal("0.80"), "normal": Decimal("1.00"), "heavy": Decimal("1.25")}


def local_day(moment: datetime) -> date:
    return moment.astimezone(LOCAL_TZ).date()


def bmi(weight_kg: Number, height_cm: Number) -> Decimal:
    metres = Decimal(height_cm) / 100
    return Decimal(weight_kg) / (metres * metres)


@dataclass(frozen=True)
class WaterTarget:
    ml: int | None
    glasses: int | None
    source: str


def water_target(weight_kg: Number | None, goal_ml: int | None = None, limit_ml: int | None = None) -> WaterTarget:
    if limit_ml is not None:
        # Shifokor chegarasidan oshmaslik uchun pastga yaxlitlanadi.
        return WaterTarget(limit_ml, limit_ml // GLASS_ML, "limit")
    if weight_kg is not None:
        ml = int(round_half_up(Decimal(weight_kg) * 30))
        return WaterTarget(ml, int(round_half_up(Decimal(ml) / GLASS_ML)), "weight")
    if goal_ml is not None:
        return WaterTarget(goal_ml, int(round_half_up(Decimal(goal_ml) / GLASS_ML)), "goal")
    return WaterTarget(None, None, "none")


@dataclass(frozen=True)
class MealEquivalent:
    kcal: Decimal
    steps: int
    minutes: int


def meal_equivalent(kcal: Number, portion: str = "normal") -> MealEquivalent:
    total = Decimal(kcal) * PORTIONS[portion]
    return MealEquivalent(
        kcal=total,
        steps=int(round_half_up(total * 20)),
        minutes=int(round_half_up(total / 25)) * 5,
    )


def sleep_minutes(bed: time, wake: time) -> int:
    start = datetime.combine(date(2000, 1, 1), bed)
    end = datetime.combine(date(2000, 1, 1), wake)
    if end <= start:
        end += timedelta(days=1)
    return int((end - start).total_seconds() // 60)


def age_by_birth_year(birth_year: int, today: date) -> int:
    return today.year - birth_year


def week_start(day: date) -> date:
    return day - timedelta(days=day.weekday())
