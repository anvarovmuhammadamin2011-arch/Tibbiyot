import uuid
from typing import Any, Literal, get_args

from fastapi import APIRouter, Query
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy import func, select

from app.api.deps import DB, ConsentedUser
from app.core.errors import ApiError
from app.models import SyncChange
from app.services import care, records

router = APIRouter(prefix="/sync", tags=["sync"])
EntityName = Literal[
    "metric",
    "water",
    "checklist",
    "habit",
    "sleep",
    "survey",
    "meal",
    "meal_plan",
    "shopping",
    "medication",
    "medication_log",
    "reminder",
]
assert set(get_args(EntityName)) == set(care.ENTITIES)


class Change(BaseModel):
    entity: EntityName
    id: uuid.UUID
    op: Literal["upsert", "delete"] = "upsert"
    data: dict[str, Any] | None = None


class PushIn(BaseModel):
    changes: list[Change] = Field(max_length=200)


class PushResult(BaseModel):
    id: uuid.UUID
    status: Literal["applied", "duplicate", "deleted", "rejected"]
    # Kunlik yozuv boshqa qurilmada allaqachon ochilgan bo'lsa, server_id undan farq qiladi.
    server_id: uuid.UUID | None = None
    code: str | None = None
    record: dict[str, Any] | None = None


class PushOut(BaseModel):
    results: list[PushResult]


class PulledChange(BaseModel):
    entity: str
    id: uuid.UUID
    record: dict[str, Any]


class PullOut(BaseModel):
    changes: list[PulledChange]
    cursor: int
    has_more: bool


@router.post("/push")
async def push(data: PushIn, user: ConsentedUser, db: DB) -> PushOut:
    await records.lock_user(db, user)
    results = []
    for change in data.changes:
        spec = records.ENTITIES[change.entity]
        try:
            # Bitta yaroqsiz yozuv butun navbatni to'xtatmasligi uchun har biri o'z savepoint'ida.
            async with db.begin_nested():
                if change.op == "delete":
                    status = await records.soft_delete(db, user, change.entity, change.id)
                    results.append(PushResult(id=change.id, status=status, server_id=change.id))
                    continue
                payload = spec.schema.model_validate(change.data or {})
                row, status = await records.upsert(db, user, change.entity, change.id, payload)
                record = spec.out.model_validate(row).model_dump(mode="json")
            results.append(PushResult(id=change.id, status=status, server_id=row.id, record=record))
        except ApiError as exc:
            results.append(PushResult(id=change.id, status="rejected", code=exc.code))
        except ValidationError:
            results.append(PushResult(id=change.id, status="rejected", code="validation_error"))
    await db.commit()
    return PushOut(results=results)


@router.get("/pull")
async def pull(
    user: ConsentedUser, db: DB, cursor: int = Query(0, ge=0), limit: int = Query(200, ge=1, le=500)
) -> PullOut:
    last = func.max(SyncChange.seq).label("last")
    rows = (
        await db.execute(
            select(SyncChange.entity, SyncChange.entity_id, last)
            .where(SyncChange.user_id == user.id, SyncChange.seq > cursor)
            .group_by(SyncChange.entity, SyncChange.entity_id)
            .order_by(last)
            .limit(limit + 1)
        )
    ).all()
    page, has_more = rows[:limit], len(rows) > limit
    by_entity: dict[str, dict[uuid.UUID, dict[str, Any]]] = {}
    for name in {r.entity for r in page}:
        if name == "profile":
            by_entity[name] = {user.id: await records.profile(db, user)}
            continue
        spec = records.ENTITIES[name]
        ids = [r.entity_id for r in page if r.entity == name]
        found = await db.scalars(select(spec.model).where(spec.model.user_id == user.id, spec.model.id.in_(ids)))
        by_entity[name] = {row.id: spec.out.model_validate(row).model_dump(mode="json") for row in found}
    changes = [PulledChange(entity=r.entity, id=r.entity_id, record=by_entity[r.entity][r.entity_id]) for r in page]
    return PullOut(changes=changes, cursor=page[-1].last if page else cursor, has_more=has_more)
