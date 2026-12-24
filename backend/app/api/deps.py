import uuid
from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.adapters.sms import SmsSender, get_sms_sender
from app.core.db import get_db
from app.core.errors import ApiError
from app.core.security import decode_access_token, utcnow
from app.models import Consent, RefreshToken, User

DB = Annotated[AsyncSession, Depends(get_db)]
Sms = Annotated[SmsSender, Depends(get_sms_sender)]
_bearer = HTTPBearer(auto_error=False)


async def current_session_id(
    db: DB, credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)]
) -> uuid.UUID:
    if credentials is None:
        raise ApiError(401, "not_authenticated")
    user_id, session_id = decode_access_token(credentials.credentials)
    # Chiqilgan seansning access tokeni 15 daqiqani kutmasdan yopiladi.
    alive = await db.scalar(
        select(RefreshToken.id)
        .where(
            RefreshToken.session_id == session_id,
            RefreshToken.user_id == user_id,
            RefreshToken.revoked_at.is_(None),
            RefreshToken.expires_at > utcnow(),
        )
        .limit(1)
    )
    if alive is None:
        raise ApiError(401, "session_revoked")
    return session_id


SessionId = Annotated[uuid.UUID, Depends(current_session_id)]


async def current_user(db: DB, session_id: SessionId) -> User:
    user = await db.scalar(
        select(User)
        .join(RefreshToken, RefreshToken.user_id == User.id)
        .where(RefreshToken.session_id == session_id)
        .limit(1)
    )
    if user is None:
        raise ApiError(401, "session_revoked")
    return user


CurrentUser = Annotated[User, Depends(current_user)]


async def consented_user(db: DB, user: CurrentUser) -> User:
    """Ogohlantirish va tibbiy ma'lumot roziligisiz sog'liq yozuvlariga kirish yo'q."""
    kinds = set(await db.scalars(select(Consent.kind).where(Consent.user_id == user.id, Consent.revoked_at.is_(None))))
    missing = sorted({"disclaimer", "medical_data"} - kinds)
    if missing:
        raise ApiError(403, "consent_required", {"missing": missing})
    return user


ConsentedUser = Annotated[User, Depends(consented_user)]
