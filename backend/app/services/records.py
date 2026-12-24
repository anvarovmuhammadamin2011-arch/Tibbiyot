"""Foydalanuvchi yozuvlari. REST va /sync/push bir xil shu funksiyalardan foydalanadi."""

import json
import uuid
from datetime import UTC, date, datetime, time, timedelta
from decimal import Decimal
from functools import lru_cache
from typing import Annotated, Any, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, PlainSerializer
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.errors import ApiError, not_found
from app.core.security import utcnow
from app.domain import calc
from app.domain.rules import RuleInputError, RuleSet, Verdict, round_half_up
from app.models import (
    DailyChecklist,
    HealthMetric,
    SleepLog,
    SymptomSurvey,
    SyncChange,
    User,
    WaterEvent,
    WeeklyHabit,
)
from app.models.base import Synced
from app.services import family
from app.services.rules import current_rules, rules_for

Num = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]


@lru_cache
def habit_catalog() -> list[dict[str, str]]:
    path = get_settings().shared_dir / "habits" / "habits.json"
    return json.loads(path.read_text(encoding="utf-8"))["items"]


class In(BaseModel):
    model_config = ConfigDict(extra="forbid")


class MetricIn(In):
    metric_type: Literal["glucose", "bp", "weight", "waist"]
    val_primary: Num
    val_secondary: Num | None = None
    pulse: int | None = Field(None, ge=20, le=250)
    meal_context: Literal["fasting", "after_meal"] | None = None
    note: str | None = Field(None, max_length=300)
    source: Literal["manual", "device"] = "manual"
    client_timestamp: AwareDatetime
    rule_version: str | None = None


class WaterIn(In):
    amount_ml: int = Field(250, ge=1, le=2000)
    client_timestamp: AwareDatetime


class ChecklistIn(In):
    log_date: date
    steps_count: int | None = Field(None, ge=0, le=200_000)
    water_done: bool = False
    vegetables_done: bool = False
    activity_done: bool = False
    hygiene_done: bool = False


class HabitIn(In):
    week_start: date
    habit_key: str
    days: dict[date, bool] = {}


class SleepIn(In):
    wake_date: date
    bed_time: time
    wake_time: time


class SurveyIn(In):
    answers: dict[str, Literal["yes", "no", "unknown"]]
    family_diabetes: bool
    family_hypertension: bool
    client_timestamp: AwareDatetime
    rule_version: str | None = None


class Out(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    version: int
    updated_at: datetime
    deleted_at: datetime | None


class MetricOut(Out):
    metric_type: str
    val_primary: Num
    val_secondary: Num | None
    pulse: int | None
    meal_context: str | None
    note: str | None
    traffic_status: str
    is_urgent: bool
    message_key: str
    rule_version: str
    source: str
    client_timestamp: datetime
    server_synced_at: datetime


class WaterOut(Out):
    amount_ml: int
    log_date: date
    client_timestamp: datetime


class ChecklistOut(Out):
    log_date: date
    steps_count: int | None
    water_done: bool
    vegetables_done: bool
    activity_done: bool
    hygiene_done: bool


class HabitOut(Out):
    week_start: date
    habit_key: str
    days: dict[date, bool]


class SleepOut(Out):
    wake_date: date
    bed_time: time
    wake_time: time
    minutes: int


class SurveyOut(Out):
    answers: dict[str, str]
    family_diabetes: bool
    family_hypertension: bool
    traffic_status: str
    message_key: str
    rule_version: str
    client_timestamp: datetime


async def lock_user(db: AsyncSession, user: User) -> None:
    """Bitta foydalanuvchining yozuvlari navbat bilan bajariladi.

    Shu tufayli sync_changes.seq tartibi commit tartibiga mos keladi va pull kursori hech narsani o'tkazib yubormaydi.
    """
    await db.refresh(user, with_for_update=True)


def log_change(db: AsyncSession, user_id: uuid.UUID, entity: str, entity_id: uuid.UUID) -> None:
    db.add(SyncChange(user_id=user_id, entity=entity, entity_id=entity_id))


def _check_moment(moment: datetime) -> None:
    if moment > utcnow() + timedelta(days=1) or moment < datetime(2000, 1, 1, tzinfo=UTC):
        raise ApiError(422, "timestamp_invalid")


def _check_day(day: date) -> None:
    if day > calc.local_day(utcnow()) + timedelta(days=1) or day < date(2000, 1, 1):
        raise ApiError(422, "date_invalid")


def current_bmi(user: User) -> Decimal | None:
    if user.is_pregnant or user.weight_kg is None or user.height_cm is None:
        return None
    return calc.bmi(user.weight_kg, user.height_cm)


def _judge(rules: RuleSet, user: User, values: dict[str, Any]) -> Verdict:
    kind, primary = values["metric_type"], values["val_primary"]
    if kind == "glucose":
        return rules.evaluate("glucose", primary, context=values["meal_context"])
    if kind == "bp":
        return rules.evaluate("bp", primary, values["val_secondary"])
    if kind == "waist":
        if user.is_pregnant:
            return rules.gray("pregnancy")
        return rules.evaluate("waist", primary, context=user.gender) if user.gender else rules.gray()
    if user.is_pregnant:
        return rules.gray("pregnancy")
    height = values["val_secondary"]
    return rules.evaluate("bmi", calc.bmi(primary, height)) if height else rules.gray()


def _clean_metric(rules: RuleSet, user: User, data: MetricIn, row: HealthMetric | None) -> dict[str, Any]:
    values = data.model_dump(exclude={"rule_version"})
    kind = data.metric_type
    if row is not None and row.metric_type != kind:
        raise ApiError(422, "metric_type_immutable")
    if (kind == "glucose") != (data.meal_context is not None):
        raise ApiError(422, "meal_context_required" if kind == "glucose" else "meal_context_not_allowed")
    if data.pulse is not None and kind != "bp":
        raise ApiError(422, "pulse_not_allowed")
    if (kind == "bp") != (data.val_secondary is not None):
        raise ApiError(422, "secondary_required" if kind == "bp" else "secondary_not_allowed")
    try:
        if kind == "weight":
            values["val_primary"] = rules.check_profile("weight_kg", round_half_up(data.val_primary, 1))
            values["val_secondary"] = row.val_secondary if row is not None else user.height_cm
        else:
            values["val_primary"] = rules.normalize(kind, "primary", data.val_primary)
        if kind == "bp":
            values["val_secondary"] = rules.normalize("bp", "secondary", data.val_secondary)
            if values["val_primary"] <= values["val_secondary"]:
                raise RuleInputError("bp_order_invalid")
    except RuleInputError as exc:
        raise ApiError(422, exc.args[0]) from None
    return values


async def _metric_values(db: AsyncSession, user: User, data: MetricIn, row: HealthMetric | None) -> dict[str, Any]:
    _check_moment(data.client_timestamp)
    rules = await rules_for(db, row.rule_version if row is not None else data.rule_version)
    values = _clean_metric(rules, user, data, row)
    judged = ("val_primary", "val_secondary", "meal_context")
    if row is None or any(getattr(row, f) != values[f] for f in judged):
        verdict = _judge(rules, user, values)
        values |= {
            "traffic_status": verdict.status,
            "is_urgent": verdict.urgent,
            "message_key": verdict.message_key,
            "rule_version": verdict.rule_version,
        }
    if row is None:
        values["server_synced_at"] = utcnow()
    return values


async def _water_values(db: AsyncSession, user: User, data: WaterIn, row: Any) -> dict[str, Any]:
    _check_moment(data.client_timestamp)
    return data.model_dump() | {"log_date": calc.local_day(data.client_timestamp)}


async def _checklist_values(db: AsyncSession, user: User, data: ChecklistIn, row: Any) -> dict[str, Any]:
    _check_day(data.log_date)
    # Faqat yuborilgan maydonlar yoziladi: ikki qurilma turli qadamni belgilasa, ikkalasi ham qoladi.
    return data.model_dump(exclude_unset=row is not None and row.deleted_at is None)


async def _habit_values(db: AsyncSession, user: User, data: HabitIn, row: WeeklyHabit | None) -> dict[str, Any]:
    _check_day(data.week_start)
    if data.week_start.weekday() != 0:
        raise ApiError(422, "week_start_invalid")
    if data.habit_key not in {h["key"] for h in habit_catalog()}:
        raise ApiError(422, "habit_unknown")
    if any(not 0 <= (day - data.week_start).days <= 6 for day in data.days):
        raise ApiError(422, "date_invalid")
    keep = row is not None and row.deleted_at is None and row.habit_key == data.habit_key
    days = (row.days if keep else {}) | {day.isoformat(): done for day, done in data.days.items()}
    return {"week_start": data.week_start, "habit_key": data.habit_key, "days": days}


async def _sleep_values(db: AsyncSession, user: User, data: SleepIn, row: Any) -> dict[str, Any]:
    _check_day(data.wake_date)
    if data.bed_time.tzinfo or data.wake_time.tzinfo or data.bed_time == data.wake_time:
        raise ApiError(422, "sleep_time_invalid")
    return data.model_dump() | {"minutes": calc.sleep_minutes(data.bed_time, data.wake_time)}


async def _survey_values(db: AsyncSession, user: User, data: SurveyIn, row: Any) -> dict[str, Any]:
    _check_moment(data.client_timestamp)
    if user.birth_year is None:
        raise ApiError(422, "profile_incomplete")
    rules = await rules_for(db, data.rule_version)
    age = calc.age_by_birth_year(user.birth_year, calc.local_day(data.client_timestamp))
    try:
        verdict = rules.evaluate_survey(
            data.answers, age, current_bmi(user), data.family_diabetes, data.family_hypertension
        )
    except RuleInputError as exc:
        raise ApiError(422, exc.args[0]) from None
    return data.model_dump() | {
        "traffic_status": verdict.status,
        "message_key": verdict.message_key,
        "rule_version": verdict.rule_version,
    }


class Entity:
    def __init__(self, model, schema, out, values, natural_key: str | None = None, immutable: bool = False):
        self.model: type[Synced] = model
        self.schema: type[In] = schema
        self.out: type[Out] = out
        self.values = values
        self.natural_key = natural_key
        self.immutable = immutable


ENTITIES: dict[str, Entity] = {
    "metric": Entity(HealthMetric, MetricIn, MetricOut, _metric_values),
    "water": Entity(WaterEvent, WaterIn, WaterOut, _water_values, immutable=True),
    "checklist": Entity(DailyChecklist, ChecklistIn, ChecklistOut, _checklist_values, "log_date"),
    "habit": Entity(WeeklyHabit, HabitIn, HabitOut, _habit_values, "week_start"),
    "sleep": Entity(SleepLog, SleepIn, SleepOut, _sleep_values, "wake_date"),
    "survey": Entity(SymptomSurvey, SurveyIn, SurveyOut, _survey_values, immutable=True),
}


async def _mirror_body_metric(db: AsyncSession, user: User, kind: str) -> None:
    """Profildagi vazn va bel doim oxirgi o'lchovga teng bo'ladi."""
    latest = await db.scalar(
        select(HealthMetric.val_primary)
        .where(HealthMetric.user_id == user.id, HealthMetric.metric_type == kind, HealthMetric.deleted_at.is_(None))
        .order_by(HealthMetric.client_timestamp.desc())
        .limit(1)
    )
    field = "weight_kg" if kind == "weight" else "waist_cm"
    if latest is not None and getattr(user, field) != latest:
        setattr(user, field, latest)
        log_change(db, user.id, "profile", user.id)


async def _after_write(db: AsyncSession, user: User, entity: str, row: Synced) -> None:
    log_change(db, user.id, entity, row.id)
    await db.flush()
    if isinstance(row, HealthMetric) and row.metric_type in ("weight", "waist"):
        await _mirror_body_metric(db, user, row.metric_type)
        await db.flush()


async def upsert(db: AsyncSession, user: User, entity: str, row_id: uuid.UUID, data: In) -> tuple[Synced, str]:
    """(yozuv, natija) qaytaradi. Chaqiruvchi avval lock_user qilgan bo'lishi shart."""
    spec = ENTITIES[entity]
    row = await db.get(spec.model, row_id)
    if row is not None and row.user_id != user.id:
        raise not_found()
    if spec.natural_key:
        column = getattr(spec.model, spec.natural_key)
        key = getattr(data, spec.natural_key)
        if row is not None and getattr(row, spec.natural_key) != key:
            raise ApiError(422, "key_immutable")
        if row is None:
            row = await db.scalar(select(spec.model).where(spec.model.user_id == user.id, column == key))
    elif row is not None and row.deleted_at is not None:
        return row, "deleted"
    if row is not None and spec.immutable:
        return row, "duplicate"

    values = await spec.values(db, user, data, row)
    if row is None:
        row = spec.model(id=row_id, user_id=user.id, **values)
        db.add(row)
        await db.flush()
        fresh = values
    else:
        changed = {k: v for k, v in values.items() if getattr(row, k) != v}
        if row.deleted_at is not None:
            changed["deleted_at"] = None
        if not changed:
            return row, "duplicate"
        for name, value in changed.items():
            setattr(row, name, value)
        row.version += 1
        fresh = changed
    await _after_write(db, user, entity, row)
    if entity == "metric" and "traffic_status" in fresh and row.traffic_status == "red":
        await family.notify_red(db, user, row)
        await db.flush()
    await db.refresh(row)
    return row, "applied"


async def owned(db: AsyncSession, user: User, entity: str, row_id: uuid.UUID) -> Synced:
    row = await db.get(ENTITIES[entity].model, row_id)
    if row is None or row.user_id != user.id:
        raise not_found()
    return row


async def soft_delete(db: AsyncSession, user: User, entity: str, row_id: uuid.UUID) -> str:
    row = await owned(db, user, entity, row_id)
    if row.deleted_at is not None:
        return "duplicate"
    row.deleted_at = utcnow()
    row.version += 1
    await _after_write(db, user, entity, row)
    return "applied"


async def water_day(db: AsyncSession, user: User, day: date) -> dict[str, Any]:
    total = await db.scalar(
        select(func.coalesce(func.sum(WaterEvent.amount_ml), 0)).where(
            WaterEvent.user_id == user.id, WaterEvent.log_date == day, WaterEvent.deleted_at.is_(None)
        )
    )
    target = calc.water_target(user.weight_kg, user.water_goal_ml, user.water_limit_ml)
    return {
        "log_date": day,
        "total_ml": total,
        "glasses": total // calc.GLASS_ML,
        "target_ml": target.ml,
        "target_glasses": target.glasses,
        "target_source": target.source,
        "over_limit": target.source == "limit" and total > target.ml,
    }


async def profile(db: AsyncSession, user: User) -> dict[str, Any]:
    rules = await current_rules(db)
    value = current_bmi(user)
    if user.is_pregnant:
        verdict = rules.gray("pregnancy")
    else:
        verdict = rules.evaluate("bmi", value) if value is not None else rules.gray()
    target = calc.water_target(user.weight_kg, user.water_goal_ml, user.water_limit_ml)

    def number(v: Decimal | None) -> float | None:
        return None if v is None else float(v)

    return {
        "id": str(user.id),
        "phone_number": user.phone_number,
        "full_name": user.full_name,
        "birth_year": user.birth_year,
        "gender": user.gender,
        "height_cm": number(user.height_cm),
        "weight_kg": number(user.weight_kg),
        "waist_cm": number(user.waist_cm),
        "family_diabetes_history": user.family_diabetes_history,
        "family_hypertension_history": user.family_hypertension_history,
        "is_pregnant": user.is_pregnant,
        "water_limit_ml": user.water_limit_ml,
        "water_goal_ml": user.water_goal_ml,
        "language": user.language,
        "mahalla_id": user.mahalla_id,
        "setup_complete": None not in (user.full_name, user.birth_year, user.gender, user.mahalla_id),
        "bmi": None if value is None else float(round_half_up(value, 1)),
        "bmi_status": verdict.status,
        "bmi_message_key": verdict.message_key,
        "water_target_ml": target.ml,
        "water_target_glasses": target.glasses,
        "water_target_source": target.source,
    }
