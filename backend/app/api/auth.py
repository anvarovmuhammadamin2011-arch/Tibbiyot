from typing import Annotated

from fastapi import APIRouter, Request
from pydantic import BaseModel, StringConstraints

from app.api.deps import DB, SessionId, Sms
from app.core.config import get_settings
from app.services import auth

router = APIRouter(prefix="/auth", tags=["auth"])
Phone = Annotated[str, StringConstraints(pattern=r"^\+998[0-9]{9}$")]
Code = Annotated[str, StringConstraints(pattern=r"^[0-9]{4}$")]


class OtpRequest(BaseModel):
    phone: Phone


class OtpSent(BaseModel):
    expires_in: int
    resend_in: int


class OtpVerify(BaseModel):
    phone: Phone
    code: Code


class RefreshIn(BaseModel):
    refresh_token: Annotated[str, StringConstraints(max_length=200)]


class TokensOut(BaseModel):
    access_token: str
    refresh_token: str


class LoginOut(TokensOut):
    is_new: bool


def client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def otp_sent() -> OtpSent:
    settings = get_settings()
    return OtpSent(expires_in=settings.otp_ttl_seconds, resend_in=settings.otp_resend_seconds)


@router.post("/otp/request", status_code=202)
async def otp_request(data: OtpRequest, request: Request, db: DB, sms: Sms) -> OtpSent:
    await auth.request_otp(db, sms, data.phone, client_ip(request))
    return otp_sent()


@router.post("/otp/verify")
async def otp_verify(data: OtpVerify, db: DB) -> LoginOut:
    _, tokens, is_new = await auth.login(db, data.phone, data.code)
    return LoginOut(access_token=tokens.access_token, refresh_token=tokens.refresh_token, is_new=is_new)


@router.post("/refresh")
async def refresh(data: RefreshIn, db: DB) -> TokensOut:
    tokens = await auth.refresh(db, data.refresh_token)
    return TokensOut(access_token=tokens.access_token, refresh_token=tokens.refresh_token)


@router.post("/logout", status_code=204)
async def logout(session_id: SessionId, db: DB) -> None:
    await auth.revoke_session(db, session_id)
