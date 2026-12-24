import uuid
from datetime import datetime, timedelta
from typing import Annotated, Literal

from fastapi import APIRouter, Response
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from sqlalchemy import select

from app.api.auth import Phone
from app.api.deps import DB, ConsentedUser
from app.api.health_data import Limit, Offset, Page, _page
from app.core.errors import not_found
from app.core.security import utcnow
from app.models import FamilyLink, HealthMetric, MealLog, Notification, ShareLink, User
from app.services import family, sharing
from app.services.care import MealOut
from app.services.records import MetricOut, lock_user
from app.services.texts import DISCLAIMER

router = APIRouter()
Relation = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)]


class InviteIn(BaseModel):
    phone: Phone
    relation: Relation
    # owner: men ma'lumotimni ulashaman; viewer: yaqinimning ma'lumotini ko'rmoqchiman
    my_role: Literal["owner", "viewer"]
    scopes: list[family.Scope] = []


class InviteOut(BaseModel):
    id: uuid.UUID
    status: str
    expires_at: datetime


class IncomingOut(BaseModel):
    id: uuid.UUID
    from_name: str | None
    from_phone: str
    relation: str
    my_role: Literal["owner", "viewer"]
    scopes: list[str]
    expires_at: datetime


class AcceptIn(BaseModel):
    scopes: list[family.Scope] | None = None


class MemberOut(BaseModel):
    id: uuid.UUID
    name: str | None
    phone: str
    relation: str
    my_role: Literal["owner", "viewer"]
    scopes: list[str]


class ScopesIn(BaseModel):
    scopes: list[family.Scope]


class MemberData(BaseModel):
    name: str | None
    phone: str
    scopes: list[str]
    metrics: list[MetricOut]
    meals: list[MealOut]


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    kind: str
    family_link_id: uuid.UUID
    measured_at: datetime
    created_at: datetime
    read_at: datetime | None


class ShareIn(BaseModel):
    hours: int = Field(24, ge=1, le=168)


class ShareOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    created_at: datetime
    expires_at: datetime
    revoked_at: datetime | None
    last_opened_at: datetime | None
    open_count: int


class ShareCreated(ShareOut):
    # Havola: <veb manzil>/shared#<token>. # dan keyingi qism serverga yuborilmaydi va logga tushmaydi.
    token: str


class OpenIn(BaseModel):
    token: Annotated[str, StringConstraints(min_length=20, max_length=100)]


class SharedReport(BaseModel):
    full_name: str | None
    birth_year: int | None
    gender: str | None
    height_cm: float | None
    period_start: datetime
    period_end: datetime
    expires_at: datetime
    disclaimer: str
    metrics: list[MetricOut]


def _member(link: FamilyLink, person: User, me: User) -> MemberOut:
    return MemberOut(
        id=link.id,
        name=person.full_name,
        phone=person.phone_number,
        relation=link.relation,
        my_role="owner" if link.owner_id == me.id else "viewer",
        scopes=link.scopes,
    )


@router.post("/family/invites", status_code=201, tags=["family"])
async def create_invite(data: InviteIn, user: ConsentedUser, db: DB) -> InviteOut:
    await lock_user(db, user)
    link = await family.invite(db, user, data.phone, data.relation, data.my_role == "owner", data.scopes)
    await db.commit()
    return InviteOut(id=link.id, status=link.status, expires_at=link.expires_at)


@router.get("/family/invites", tags=["family"])
async def incoming_invites(user: ConsentedUser, db: DB) -> list[IncomingOut]:
    return [
        IncomingOut(
            id=link.id,
            from_name=inviter.full_name,
            from_phone=inviter.phone_number,
            relation=link.relation,
            my_role="owner" if link.owner_id is None else "viewer",
            scopes=link.scopes,
            expires_at=link.expires_at,
        )
        for link, inviter in await family.incoming(db, user)
    ]


@router.post("/family/invites/{link_id}/accept", status_code=204, tags=["family"])
async def accept_invite(link_id: uuid.UUID, data: AcceptIn, user: ConsentedUser, db: DB) -> None:
    await lock_user(db, user)
    await family.accept(db, user, link_id, data.scopes)
    await db.commit()


@router.post("/family/invites/{link_id}/decline", status_code=204, tags=["family"])
async def decline_invite(link_id: uuid.UUID, user: ConsentedUser, db: DB) -> None:
    await family.decline(db, user, link_id)
    await db.commit()


@router.get("/family/members", tags=["family"])
async def members(user: ConsentedUser, db: DB) -> list[MemberOut]:
    return [_member(link, person, user) for link, person in await family.links(db, user)]


@router.patch("/family/members/{link_id}", status_code=204, tags=["family"])
async def change_scopes(link_id: uuid.UUID, data: ScopesIn, user: ConsentedUser, db: DB) -> None:
    await family.set_scopes(db, user, link_id, data.scopes)
    await db.commit()


@router.delete("/family/members/{link_id}", status_code=204, tags=["family"])
async def revoke_member(link_id: uuid.UUID, user: ConsentedUser, db: DB) -> None:
    await family.revoke(db, user, link_id)
    await db.commit()


@router.get("/family/members/{link_id}/data", tags=["family"])
async def member_data(link_id: uuid.UUID, user: ConsentedUser, db: DB) -> MemberData:
    link, owner = await family.viewable(db, user, link_id)
    kinds = []
    if "glucose_bp" in link.scopes:
        kinds += ["glucose", "bp"]
    if "weight_food" in link.scopes:
        kinds += ["weight", "waist"]
    since = utcnow() - timedelta(days=30)
    metrics = await db.scalars(
        select(HealthMetric)
        .where(
            HealthMetric.user_id == owner.id,
            HealthMetric.metric_type.in_(kinds),
            HealthMetric.deleted_at.is_(None),
            HealthMetric.client_timestamp >= since,
        )
        .order_by(HealthMetric.client_timestamp.desc())
    )
    meals = []
    if "weight_food" in link.scopes:
        meals = await db.scalars(
            select(MealLog)
            .where(MealLog.user_id == owner.id, MealLog.deleted_at.is_(None), MealLog.logged_at >= since)
            .order_by(MealLog.logged_at.desc())
        )
    # Shaxsiy izoh ulashish ruxsatiga kirmaydi
    shown = [MetricOut.model_validate(m).model_copy(update={"note": None}) for m in metrics]
    return MemberData(
        name=owner.full_name,
        phone=owner.phone_number,
        scopes=link.scopes,
        metrics=shown,
        meals=[MealOut.model_validate(m) for m in meals],
    )


@router.get("/notifications", tags=["care"])
async def notifications(user: ConsentedUser, db: DB, limit: Limit = 50, offset: Offset = 0) -> Page[NotificationOut]:
    query = select(Notification).where(Notification.user_id == user.id)
    return await _page(db, query, (Notification.created_at.desc(),), NotificationOut, limit, offset)


@router.post("/notifications/{notification_id}/read", status_code=204, tags=["care"])
async def read_notification(notification_id: uuid.UUID, user: ConsentedUser, db: DB) -> None:
    row = await db.get(Notification, notification_id)
    if row is None or row.user_id != user.id:
        raise not_found()
    row.read_at = row.read_at or utcnow()
    await db.commit()


@router.post("/share-links", status_code=201, tags=["reports"])
async def create_share(data: ShareIn, user: ConsentedUser, db: DB) -> ShareCreated:
    await lock_user(db, user)
    link, token = await sharing.create(db, user, data.hours)
    await db.commit()
    return ShareCreated(**ShareOut.model_validate(link).model_dump(), token=token)


@router.get("/share-links", tags=["reports"])
async def list_shares(user: ConsentedUser, db: DB) -> list[ShareOut]:
    rows = await db.scalars(
        select(ShareLink).where(ShareLink.user_id == user.id).order_by(ShareLink.created_at.desc()).limit(50)
    )
    return [ShareOut.model_validate(r) for r in rows]


@router.delete("/share-links/{link_id}", status_code=204, tags=["reports"])
async def revoke_share(link_id: uuid.UUID, user: ConsentedUser, db: DB) -> None:
    await sharing.revoke(db, user, link_id)
    await db.commit()


@router.post("/shared/open", tags=["reports"])
async def open_shared(data: OpenIn, db: DB, response: Response) -> SharedReport:
    link, owner, metrics = await sharing.open_link(db, data.token)
    report = SharedReport(
        full_name=owner.full_name,
        birth_year=owner.birth_year,
        gender=owner.gender,
        height_cm=None if owner.height_cm is None else float(owner.height_cm),
        period_start=link.created_at - timedelta(days=sharing.REPORT_DAYS),
        period_end=link.created_at,
        expires_at=link.expires_at,
        disclaimer=DISCLAIMER,
        metrics=[MetricOut.model_validate(m) for m in metrics],
    )
    await db.commit()
    response.headers["Cache-Control"] = "no-store"
    return report
