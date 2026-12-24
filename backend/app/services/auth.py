import hmac
import uuid
from dataclasses import dataclass
from datetime import timedelta

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.adapters.sms import SmsSender
from app.core.config import get_settings
from app.core.errors import ApiError
from app.core.security import create_access_token, keyed_hash, new_otp, new_refresh_token, utcnow
from app.models import OtpChallenge, RefreshToken, User

# Javob tarmoqda yo'qolsa, mijoz eski token bilan qayta urinadi; shu oraliqda bu o'g'irlik hisoblanmaydi.
ROTATION_GRACE = timedelta(seconds=30)


@dataclass(frozen=True)
class Tokens:
    access_token: str
    refresh_token: str


async def _count(db: AsyncSession, column, value: str, window: timedelta) -> int:
    query = select(func.count()).select_from(OtpChallenge)
    return await db.scalar(query.where(column == value, OtpChallenge.created_at > utcnow() - window)) or 0


async def request_otp(db: AsyncSession, sms: SmsSender, phone: str, ip: str, purpose: str = "login") -> None:
    settings = get_settings()
    phone_hash, ip_hash = keyed_hash("phone", phone), keyed_hash("ip", ip)
    # Parallel so'rovlar limitni chetlab o'tmasligi uchun
    for key in (phone_hash, ip_hash):
        await db.execute(select(func.pg_advisory_xact_lock(func.hashtextextended(key, 0))))

    now = utcnow()
    last = await db.scalar(select(func.max(OtpChallenge.created_at)).where(OtpChallenge.phone_hash == phone_hash))
    if last is not None:
        wait = settings.otp_resend_seconds - (now - last).total_seconds()
        if wait > 0:
            raise ApiError(429, "otp_resend_too_soon", {"retry_after": int(wait) + 1})
    hour, day = timedelta(hours=1), timedelta(days=1)
    if await _count(db, OtpChallenge.phone_hash, phone_hash, hour) >= settings.otp_phone_hourly_limit:
        raise ApiError(429, "otp_limit", {"retry_after": 3600})
    if await _count(db, OtpChallenge.phone_hash, phone_hash, day) >= settings.otp_phone_daily_limit:
        raise ApiError(429, "otp_limit", {"retry_after": 86400})
    if await _count(db, OtpChallenge.ip_hash, ip_hash, hour) >= settings.otp_ip_hourly_limit:
        raise ApiError(429, "otp_limit", {"retry_after": 3600})

    code, challenge_id = new_otp(), uuid.uuid4()
    db.add(
        OtpChallenge(
            id=challenge_id,
            phone_hash=phone_hash,
            ip_hash=ip_hash,
            purpose=purpose,
            code_hash=keyed_hash("otp", str(challenge_id), code),
            created_at=now,
            expires_at=now + timedelta(seconds=settings.otp_ttl_seconds),
        )
    )
    await db.commit()
    try:
        await sms.send_otp(phone, code)
    except Exception:
        raise ApiError(502, "sms_failed") from None


async def consume_otp(db: AsyncSession, phone: str, code: str, purpose: str = "login") -> None:
    """Kodni tekshiradi. Noto'g'ri urinish xatodan oldin commit qilinadi, aks holda hisoblagich orqaga qaytadi."""
    challenge = await db.scalar(
        select(OtpChallenge)
        .where(OtpChallenge.phone_hash == keyed_hash("phone", phone), OtpChallenge.purpose == purpose)
        .order_by(OtpChallenge.created_at.desc())
        .limit(1)
        .with_for_update()
    )
    if challenge is None or challenge.used_at is not None:
        raise ApiError(400, "otp_invalid")
    if challenge.expires_at <= utcnow():
        raise ApiError(400, "otp_expired")
    limit = get_settings().otp_max_attempts
    if challenge.attempts >= limit:
        raise ApiError(400, "otp_attempts_exceeded")
    if not hmac.compare_digest(challenge.code_hash, keyed_hash("otp", str(challenge.id), code)):
        challenge.attempts += 1
        left = limit - challenge.attempts
        await db.commit()
        raise ApiError(400, "otp_invalid" if left else "otp_attempts_exceeded", {"attempts_left": left})
    challenge.used_at = utcnow()


def _issue(db: AsyncSession, user_id: uuid.UUID, session_id: uuid.UUID) -> Tokens:
    now, token = utcnow(), new_refresh_token()
    db.add(
        RefreshToken(
            session_id=session_id,
            user_id=user_id,
            token_hash=keyed_hash("refresh", token),
            created_at=now,
            expires_at=now + timedelta(days=get_settings().refresh_token_days),
        )
    )
    return Tokens(create_access_token(user_id, session_id), token)


async def login(db: AsyncSession, phone: str, code: str) -> tuple[User, Tokens, bool]:
    await consume_otp(db, phone, code)
    user = await db.scalar(select(User).where(User.phone_number == phone))
    is_new = user is None
    if user is None:
        user = User(phone_number=phone)
        db.add(user)
        await db.flush()
    tokens = _issue(db, user.id, uuid.uuid4())
    await db.commit()
    return user, tokens, is_new


async def revoke_session(db: AsyncSession, session_id: uuid.UUID) -> None:
    await db.execute(
        update(RefreshToken)
        .where(RefreshToken.session_id == session_id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=utcnow())
    )
    await db.commit()


async def refresh(db: AsyncSession, token: str) -> Tokens:
    row = await db.scalar(
        select(RefreshToken).where(RefreshToken.token_hash == keyed_hash("refresh", token)).with_for_update()
    )
    now = utcnow()
    if row is None or row.revoked_at is not None or row.expires_at <= now:
        raise ApiError(401, "refresh_invalid")
    if row.rotated_at is not None and now - row.rotated_at > ROTATION_GRACE:
        # Eski token qayta ishlatildi: o'g'irlangan bo'lishi mumkin, butun seans yopiladi.
        await revoke_session(db, row.session_id)
        raise ApiError(401, "refresh_reused")
    if row.rotated_at is None:
        row.rotated_at = now
    tokens = _issue(db, row.user_id, row.session_id)
    await db.commit()
    return tokens
