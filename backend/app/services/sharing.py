"""Shifokor uchun muddatli havola. Token faqat bir marta qaytariladi, bazada hash saqlanadi."""

import secrets
import uuid
from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ApiError, not_found
from app.core.security import keyed_hash, utcnow
from app.models import Consent, HealthMetric, ShareLink, User

REPORT_DAYS = 30
MAX_ACTIVE = 10


async def create(db: AsyncSession, user: User, hours: int) -> tuple[ShareLink, str]:
    now = utcnow()
    active = await db.scalar(
        select(func.count())
        .select_from(ShareLink)
        .where(ShareLink.user_id == user.id, ShareLink.revoked_at.is_(None), ShareLink.expires_at > now)
    )
    if active >= MAX_ACTIVE:
        raise ApiError(429, "share_limit")
    token = secrets.token_urlsafe(32)
    link = ShareLink(
        user_id=user.id,
        token_hash=keyed_hash("share", token),
        created_at=now,
        expires_at=now + timedelta(hours=hours),
        open_count=0,
    )
    db.add(link)
    return link, token


async def revoke(db: AsyncSession, user: User, link_id: uuid.UUID) -> None:
    link = await db.get(ShareLink, link_id)
    if link is None or link.user_id != user.id:
        raise not_found()
    if link.revoked_at is None:
        link.revoked_at = utcnow()


async def open_link(db: AsyncSession, token: str) -> tuple[ShareLink, User, list[HealthMetric]]:
    """Muddati o'tgan, bekor qilingan va mavjud bo'lmagan havola bir xil javob beradi."""
    now = utcnow()
    row = (
        await db.execute(
            select(ShareLink, User)
            .join(User, User.id == ShareLink.user_id)
            .where(
                ShareLink.token_hash == keyed_hash("share", token),
                ShareLink.revoked_at.is_(None),
                ShareLink.expires_at > now,
                select(Consent.id)
                .where(Consent.user_id == User.id, Consent.kind == "medical_data", Consent.revoked_at.is_(None))
                .exists(),
            )
            .with_for_update(of=ShareLink)
        )
    ).first()
    if row is None:
        raise ApiError(404, "share_unavailable")
    link, user = row
    metrics = await db.scalars(
        select(HealthMetric)
        .where(
            HealthMetric.user_id == user.id,
            HealthMetric.deleted_at.is_(None),
            HealthMetric.client_timestamp >= link.created_at - timedelta(days=REPORT_DAYS),
            # Havoladan keyin kiritilgan o'lchov ko'rinmaydi: bemor faqat o'sha paytdagi holatni ulashgan
            HealthMetric.server_synced_at <= link.created_at,
        )
        .order_by(HealthMetric.client_timestamp.desc())
    )
    link.last_opened_at, link.open_count = now, link.open_count + 1
    return link, user, list(metrics)
