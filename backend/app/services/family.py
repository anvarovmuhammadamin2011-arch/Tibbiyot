"""Oilaviy ulashish. Kirish huquqi har so'rovda shu yerda tekshiriladi, nusxasi hech qayerda saqlanmaydi."""

import uuid
from datetime import timedelta
from typing import Literal

from sqlalchemy import and_, delete, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ApiError, not_found
from app.core.security import keyed_hash, utcnow
from app.models import Consent, FamilyLink, HealthMetric, Notification, User

Scope = Literal["red_alert", "glucose_bp", "weight_food"]
INVITE_TTL = timedelta(days=7)
MAX_PENDING = 10


def _phone_hash(phone: str) -> str:
    return keyed_hash("family", phone)


def _has_family_consent(user_id):
    """Tibbiy ma'lumot roziligi ham amalda bo'lishi kerak: u bekor bo'lsa, oilaga ham yopiladi."""

    def active(kind: str):
        query = select(Consent.id).where(Consent.kind == kind, Consent.revoked_at.is_(None))
        return query.where(Consent.user_id == user_id).exists()

    return and_(active("family"), active("medical_data"))


async def _require_owner_consent(db: AsyncSession, user: User) -> None:
    if not await db.scalar(select(_has_family_consent(user.id))):
        raise ApiError(403, "consent_required", {"missing": ["family"]})


async def invite(
    db: AsyncSession, user: User, phone: str, relation: str, as_owner: bool, scopes: list[str]
) -> FamilyLink:
    """Raqam ro'yxatdan o'tganmi yoki yo'qmi, taklif qiluvchiga bildirilmaydi."""
    if phone == user.phone_number:
        raise ApiError(422, "invite_self")
    if as_owner:
        await _require_owner_consent(db, user)
    elif scopes:
        # Nima ko'rinishini faqat ma'lumot egasi tanlaydi
        raise ApiError(422, "scopes_owner_only")
    now, hashed = utcnow(), _phone_hash(phone)
    pending = (
        await db.scalars(
            select(FamilyLink).where(
                FamilyLink.inviter_id == user.id, FamilyLink.status == "pending", FamilyLink.expires_at > now
            )
        )
    ).all()
    if len(pending) >= MAX_PENDING:
        raise ApiError(429, "invite_limit")
    if any(p.invitee_hash == hashed and (p.owner_id == user.id) == as_owner for p in pending):
        raise ApiError(409, "invite_exists")
    link = FamilyLink(
        owner_id=user.id if as_owner else None,
        viewer_id=None if as_owner else user.id,
        inviter_id=user.id,
        invitee_hash=hashed,
        relation=relation,
        scopes=sorted(set(scopes)),
        created_at=now,
        expires_at=now + INVITE_TTL,
    )
    db.add(link)
    return link


async def incoming(db: AsyncSession, user: User) -> list[tuple[FamilyLink, User]]:
    rows = await db.execute(
        select(FamilyLink, User)
        .join(User, User.id == FamilyLink.inviter_id)
        .where(
            FamilyLink.invitee_hash == _phone_hash(user.phone_number),
            FamilyLink.status == "pending",
            FamilyLink.expires_at > utcnow(),
        )
        .order_by(FamilyLink.created_at)
    )
    return [(link, inviter) for link, inviter in rows]


async def _own_invite(db: AsyncSession, user: User, link_id: uuid.UUID) -> FamilyLink:
    link = await db.get(FamilyLink, link_id, with_for_update=True, populate_existing=True)
    if link is None or link.invitee_hash != _phone_hash(user.phone_number) or link.status != "pending":
        raise not_found()
    if link.expires_at <= utcnow():
        raise ApiError(410, "invite_expired")
    return link


async def accept(db: AsyncSession, user: User, link_id: uuid.UUID, scopes: list[str] | None) -> FamilyLink:
    link = await _own_invite(db, user, link_id)
    if link.owner_id is None:
        await _require_owner_consent(db, user)
        if not scopes:
            raise ApiError(422, "scopes_required")
        link.owner_id, link.scopes = user.id, sorted(set(scopes))
    elif scopes is not None:
        raise ApiError(422, "scopes_owner_only")
    else:
        link.viewer_id = user.id
    duplicate = await db.scalar(
        select(FamilyLink.id).where(
            FamilyLink.owner_id == link.owner_id,
            FamilyLink.viewer_id == link.viewer_id,
            FamilyLink.status == "active",
        )
    )
    if duplicate:
        raise ApiError(409, "link_exists")
    link.status, link.consented_at = "active", utcnow()
    return link


async def decline(db: AsyncSession, user: User, link_id: uuid.UUID) -> None:
    (await _own_invite(db, user, link_id)).status = "declined"


async def links(db: AsyncSession, user: User) -> list[tuple[FamilyLink, User]]:
    """Faol bog'lanishlar va narigi tomondagi odam."""
    rows = await db.execute(
        select(FamilyLink, User)
        .join(
            User,
            or_(
                (FamilyLink.owner_id == user.id) & (User.id == FamilyLink.viewer_id),
                (FamilyLink.viewer_id == user.id) & (User.id == FamilyLink.owner_id),
            ),
        )
        .where(FamilyLink.status == "active", _has_family_consent(FamilyLink.owner_id))
        .order_by(FamilyLink.created_at)
    )
    return [(link, person) for link, person in rows]


async def set_scopes(db: AsyncSession, user: User, link_id: uuid.UUID, scopes: list[str]) -> FamilyLink:
    link = await db.get(FamilyLink, link_id, with_for_update=True, populate_existing=True)
    if link is None or link.owner_id != user.id or link.status != "active":
        raise not_found()
    await _require_owner_consent(db, user)
    link.scopes = sorted(set(scopes))
    if "red_alert" not in scopes:
        await db.execute(delete(Notification).where(Notification.family_link_id == link.id))
    return link


async def revoke(db: AsyncSession, user: User, link_id: uuid.UUID) -> None:
    link = await db.get(FamilyLink, link_id, with_for_update=True, populate_existing=True)
    if link is None or user.id not in (link.owner_id, link.viewer_id) or link.status not in ("active", "pending"):
        raise not_found()
    link.status, link.revoked_at = "revoked", utcnow()
    await db.execute(delete(Notification).where(Notification.family_link_id == link.id))


async def revoke_all_shared(db: AsyncSession, owner: User) -> None:
    """Oila roziligi bekor qilinganda: qayta rozilik eski bog'lanishlarni o'zi tiriltirmasligi kerak."""
    rows = await db.scalars(
        select(FamilyLink)
        .where(FamilyLink.owner_id == owner.id, FamilyLink.status.in_(("active", "pending")))
        .with_for_update()
    )
    for link in rows:
        link.status, link.revoked_at = "revoked", utcnow()
        await db.execute(delete(Notification).where(Notification.family_link_id == link.id))


async def viewable(db: AsyncSession, viewer: User, link_id: uuid.UUID) -> tuple[FamilyLink, User]:
    row = (
        await db.execute(
            select(FamilyLink, User)
            .join(User, User.id == FamilyLink.owner_id)
            .where(
                FamilyLink.id == link_id,
                FamilyLink.viewer_id == viewer.id,
                FamilyLink.status == "active",
                _has_family_consent(FamilyLink.owner_id),
            )
        )
    ).first()
    if row is None:
        raise not_found()
    return row[0], row[1]


async def notify_red(db: AsyncSession, owner: User, metric: HealthMetric) -> None:
    # Qulf: ayni paytda bekor qilinayotgan bog'lanishga xabar tushib qolmasin
    viewers = await db.scalars(
        select(FamilyLink)
        .where(
            FamilyLink.owner_id == owner.id,
            FamilyLink.status == "active",
            FamilyLink.scopes.contains(["red_alert"]),
            _has_family_consent(FamilyLink.owner_id),
        )
        .with_for_update(read=True)
    )
    for link in viewers:
        db.add(
            Notification(
                user_id=link.viewer_id,
                family_link_id=link.id,
                kind="family_red_alert",
                measured_at=metric.client_timestamp,
                created_at=utcnow(),
            )
        )
