import uuid
from datetime import date, timedelta
from typing import Annotated, Generic, Literal, TypeVar

from fastapi import APIRouter, Query, Response
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, BeforeValidator
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import distinct_on

from app.api.deps import DB, ConsentedUser
from app.core.security import utcnow
from app.domain import calc
from app.models import DailyChecklist, HealthMetric, SleepLog, SymptomSurvey, WeeklyHabit
from app.services import records
from app.services.records import (
    ChecklistIn,
    ChecklistOut,
    HabitIn,
    HabitOut,
    MetricIn,
    MetricOut,
    SleepIn,
    SleepOut,
    SurveyIn,
    SurveyOut,
    WaterIn,
    WaterOut,
)
from app.services.report import build_report

router = APIRouter()
T = TypeVar("T")
MetricType = Literal["glucose", "bp", "weight", "waist"]
# Query parametri matn bo'lib keladi, Literal esa butun son kutadi
Days = Annotated[Literal[7, 30, 90], BeforeValidator(int)]
Limit = Annotated[int, Query(ge=1, le=200)]
Offset = Annotated[int, Query(ge=0)]


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int


class StatusCounts(BaseModel):
    green: int = 0
    yellow: int = 0
    red: int = 0
    gray: int = 0


class MetricSummary(BaseModel):
    days: int
    metric_type: str
    counts: StatusCounts
    points: list[MetricOut]


class WaterDay(BaseModel):
    log_date: date
    total_ml: int
    glasses: int
    target_ml: int | None
    target_glasses: int | None
    target_source: str
    over_limit: bool


class Habit(BaseModel):
    key: str
    title: str


async def _put(db, user, entity: str, row_id: uuid.UUID, data):
    await records.lock_user(db, user)
    row, _ = await records.upsert(db, user, entity, row_id, data)
    result = records.ENTITIES[entity].out.model_validate(row)
    await db.commit()
    return result


async def _delete(db, user, entity: str, row_id: uuid.UUID) -> None:
    await records.lock_user(db, user)
    await records.soft_delete(db, user, entity, row_id)
    await db.commit()


async def _page(db, query, order, out, limit: int, offset: int):
    total = await db.scalar(select(func.count()).select_from(query.subquery()))
    rows = await db.scalars(query.order_by(*order).limit(limit).offset(offset))
    return {"items": [out.model_validate(r) for r in rows], "total": total}


@router.get("/metrics", tags=["metrics"])
async def list_metrics(
    user: ConsentedUser, db: DB, metric_type: MetricType | None = None, limit: Limit = 50, offset: Offset = 0
) -> Page[MetricOut]:
    query = select(HealthMetric).where(HealthMetric.user_id == user.id, HealthMetric.deleted_at.is_(None))
    if metric_type:
        query = query.where(HealthMetric.metric_type == metric_type)
    order = (HealthMetric.client_timestamp.desc(), HealthMetric.id)
    return await _page(db, query, order, MetricOut, limit, offset)


@router.get("/metrics/latest", tags=["metrics"])
async def latest_metrics(user: ConsentedUser, db: DB) -> list[MetricOut]:
    rows = await db.scalars(
        select(HealthMetric)
        .ext(distinct_on(HealthMetric.metric_type))
        .where(HealthMetric.user_id == user.id, HealthMetric.deleted_at.is_(None))
        .order_by(HealthMetric.metric_type, HealthMetric.client_timestamp.desc())
    )
    return [MetricOut.model_validate(r) for r in rows]


@router.get("/metrics/summary", tags=["metrics"])
async def metric_summary(user: ConsentedUser, db: DB, metric_type: MetricType, days: Days = 30) -> MetricSummary:
    rows = (
        await db.scalars(
            select(HealthMetric)
            .where(
                HealthMetric.user_id == user.id,
                HealthMetric.metric_type == metric_type,
                HealthMetric.deleted_at.is_(None),
                HealthMetric.client_timestamp >= utcnow() - timedelta(days=days),
            )
            .order_by(HealthMetric.client_timestamp)
        )
    ).all()
    counts = StatusCounts()
    for row in rows:
        setattr(counts, row.traffic_status, getattr(counts, row.traffic_status) + 1)
    points = [MetricOut.model_validate(r) for r in rows]
    return MetricSummary(days=days, metric_type=metric_type, counts=counts, points=points)


@router.put("/metrics/{metric_id}", tags=["metrics"])
async def put_metric(metric_id: uuid.UUID, data: MetricIn, user: ConsentedUser, db: DB) -> MetricOut:
    return await _put(db, user, "metric", metric_id, data)


@router.get("/metrics/{metric_id}", tags=["metrics"])
async def get_metric(metric_id: uuid.UUID, user: ConsentedUser, db: DB) -> MetricOut:
    return MetricOut.model_validate(await records.owned(db, user, "metric", metric_id))


@router.delete("/metrics/{metric_id}", status_code=204, tags=["metrics"])
async def delete_metric(metric_id: uuid.UUID, user: ConsentedUser, db: DB) -> None:
    await _delete(db, user, "metric", metric_id)


@router.get("/water", tags=["daily"])
async def water(user: ConsentedUser, db: DB, day: date | None = None) -> WaterDay:
    return WaterDay.model_validate(await records.water_day(db, user, day or calc.local_day(utcnow())))


@router.put("/water/{event_id}", tags=["daily"])
async def put_water(event_id: uuid.UUID, data: WaterIn, user: ConsentedUser, db: DB) -> WaterOut:
    return await _put(db, user, "water", event_id, data)


@router.delete("/water/{event_id}", status_code=204, tags=["daily"])
async def delete_water(event_id: uuid.UUID, user: ConsentedUser, db: DB) -> None:
    await _delete(db, user, "water", event_id)


@router.get("/checklist", tags=["daily"])
async def list_checklist(user: ConsentedUser, db: DB, limit: Limit = 31, offset: Offset = 0) -> Page[ChecklistOut]:
    query = select(DailyChecklist).where(DailyChecklist.user_id == user.id, DailyChecklist.deleted_at.is_(None))
    return await _page(db, query, (DailyChecklist.log_date.desc(),), ChecklistOut, limit, offset)


@router.put("/checklist/{row_id}", tags=["daily"])
async def put_checklist(row_id: uuid.UUID, data: ChecklistIn, user: ConsentedUser, db: DB) -> ChecklistOut:
    return await _put(db, user, "checklist", row_id, data)


@router.get("/habits/catalog", tags=["daily"])
async def habit_catalog() -> list[Habit]:
    return [Habit.model_validate(h) for h in records.habit_catalog()]


@router.get("/habits", tags=["daily"])
async def list_habits(user: ConsentedUser, db: DB, limit: Limit = 12, offset: Offset = 0) -> Page[HabitOut]:
    query = select(WeeklyHabit).where(WeeklyHabit.user_id == user.id, WeeklyHabit.deleted_at.is_(None))
    return await _page(db, query, (WeeklyHabit.week_start.desc(),), HabitOut, limit, offset)


@router.put("/habits/{row_id}", tags=["daily"])
async def put_habit(row_id: uuid.UUID, data: HabitIn, user: ConsentedUser, db: DB) -> HabitOut:
    return await _put(db, user, "habit", row_id, data)


@router.get("/sleep", tags=["daily"])
async def list_sleep(user: ConsentedUser, db: DB, limit: Limit = 31, offset: Offset = 0) -> Page[SleepOut]:
    query = select(SleepLog).where(SleepLog.user_id == user.id, SleepLog.deleted_at.is_(None))
    return await _page(db, query, (SleepLog.wake_date.desc(),), SleepOut, limit, offset)


@router.put("/sleep/{row_id}", tags=["daily"])
async def put_sleep(row_id: uuid.UUID, data: SleepIn, user: ConsentedUser, db: DB) -> SleepOut:
    return await _put(db, user, "sleep", row_id, data)


@router.delete("/sleep/{row_id}", status_code=204, tags=["daily"])
async def delete_sleep(row_id: uuid.UUID, user: ConsentedUser, db: DB) -> None:
    await _delete(db, user, "sleep", row_id)


@router.get("/surveys", tags=["metrics"])
async def list_surveys(user: ConsentedUser, db: DB, limit: Limit = 12, offset: Offset = 0) -> Page[SurveyOut]:
    query = select(SymptomSurvey).where(SymptomSurvey.user_id == user.id, SymptomSurvey.deleted_at.is_(None))
    return await _page(db, query, (SymptomSurvey.client_timestamp.desc(),), SurveyOut, limit, offset)


@router.put("/surveys/{row_id}", tags=["metrics"])
async def put_survey(row_id: uuid.UUID, data: SurveyIn, user: ConsentedUser, db: DB) -> SurveyOut:
    return await _put(db, user, "survey", row_id, data)


@router.get("/reports/pdf", tags=["reports"], response_class=Response)
async def report_pdf(user: ConsentedUser, db: DB) -> Response:
    now = utcnow()
    rows = (
        await db.scalars(
            select(HealthMetric)
            .where(
                HealthMetric.user_id == user.id,
                HealthMetric.deleted_at.is_(None),
                HealthMetric.client_timestamp >= now - timedelta(days=30),
            )
            .order_by(HealthMetric.client_timestamp.desc())
        )
    ).all()
    content = await run_in_threadpool(build_report, user, rows, now)
    headers = {"Content-Disposition": 'attachment; filename="soglom-hayot-hisobot.pdf"', "Cache-Control": "no-store"}
    return Response(content, media_type="application/pdf", headers=headers)
