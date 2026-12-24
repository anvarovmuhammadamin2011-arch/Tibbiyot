from datetime import timedelta

from sqlalchemy import delete
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import utcnow
from app.models import OtpChallenge, RefreshToken


async def cleanup_expired(db: AsyncSession) -> dict[str, int]:
    """OTP yozuvlari kunlik limit uchun 1 kun kerak, undan keyin o'chadi."""
    now = utcnow()
    otp = await db.execute(delete(OtpChallenge).where(OtpChallenge.created_at < now - timedelta(days=1)))
    tokens = await db.execute(delete(RefreshToken).where(RefreshToken.expires_at < now))
    await db.commit()
    return {"otp": otp.rowcount, "refresh_tokens": tokens.rowcount}
