import hashlib
import hmac
import secrets
import uuid
from datetime import UTC, datetime, timedelta

import jwt

from app.core.config import get_settings
from app.core.errors import ApiError

_ALGORITHM = "HS256"


def utcnow() -> datetime:
    return datetime.now(UTC)


def keyed_hash(*parts: str) -> str:
    message = "\x00".join(parts).encode()
    return hmac.new(get_settings().secret_key.encode(), message, hashlib.sha256).hexdigest()


def new_otp() -> str:
    return f"{secrets.randbelow(10_000):04d}"


def new_refresh_token() -> str:
    return secrets.token_urlsafe(48)


def create_access_token(user_id: uuid.UUID, session_id: uuid.UUID) -> str:
    settings = get_settings()
    now = utcnow()
    claims = {
        "sub": str(user_id),
        "sid": str(session_id),
        "typ": "access",
        "iat": now,
        "exp": now + timedelta(minutes=settings.access_token_minutes),
    }
    return jwt.encode(claims, settings.secret_key, _ALGORITHM)


def decode_access_token(token: str) -> tuple[uuid.UUID, uuid.UUID]:
    try:
        claims = jwt.decode(
            token, get_settings().secret_key, [_ALGORITHM], options={"require": ["exp", "sub", "sid", "typ"]}
        )
        if claims["typ"] != "access":
            raise ApiError(401, "token_invalid")
        return uuid.UUID(claims["sub"]), uuid.UUID(claims["sid"])
    except jwt.ExpiredSignatureError:
        raise ApiError(401, "token_expired") from None
    except (jwt.InvalidTokenError, ValueError):
        raise ApiError(401, "token_invalid") from None
