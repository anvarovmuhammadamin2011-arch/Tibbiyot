import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Request
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from sqlalchemy import select, update

from app.api.auth import Code, OtpSent, client_ip, otp_sent
from app.api.deps import DB, CurrentUser, Sms
from app.core.config import get_settings
from app.core.errors import ApiError
from app.core.security import utcnow
from app.domain import calc
from app.domain.rules import RuleInputError, round_half_up
from app.models import Consent, Mahalla
from app.services import auth, family, records
from app.services.records import Num
from app.services.rules import current_rules

router = APIRouter(prefix="/me", tags=["me"])
ConsentKind = Literal["disclaimer", "medical_data", "family", "mahalla_stats", "cloud_vision"]
WaterMl = Annotated[int, Field(ge=250, le=6000)]


class ProfileOut(BaseModel):
    id: uuid.UUID
    phone_number: str
    full_name: str | None
    birth_year: int | None
    gender: str | None
    height_cm: float | None
    weight_kg: float | None
    waist_cm: float | None
    family_diabetes_history: bool | None
    family_hypertension_history: bool | None
    is_pregnant: bool
    water_limit_ml: int | None
    water_goal_ml: int | None
    language: str
    mahalla_id: int | None
    setup_complete: bool
    bmi: float | None
    bmi_status: str
    bmi_message_key: str
    water_target_ml: int | None
    water_target_glasses: int | None
    water_target_source: str


class ProfilePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    full_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)] = ""
    birth_year: int = 0
    gender: Literal["male", "female"] = "female"
    height_cm: Num | None = None
    weight_kg: Num | None = None
    waist_cm: Num | None = None
    family_diabetes_history: bool | None = None
    family_hypertension_history: bool | None = None
    is_pregnant: bool = False
    water_limit_ml: WaterMl | None = None
    water_goal_ml: WaterMl | None = None
    language: Literal["uz_Cyrl", "uz_Latn", "ru"] = "uz_Cyrl"
    mahalla_id: int | None = None


class ConsentIn(BaseModel):
    kind: ConsentKind
    version: Annotated[str, StringConstraints(min_length=1, max_length=16)]


class ConsentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    kind: str
    version: str
    granted_at: datetime
    revoked_at: datetime | None


class DeleteIn(BaseModel):
    code: Code


@router.get("")
async def get_me(user: CurrentUser, db: DB) -> ProfileOut:
    return ProfileOut.model_validate(await records.profile(db, user))


@router.patch("")
async def patch_me(data: ProfilePatch, user: CurrentUser, db: DB) -> ProfileOut:
    await records.lock_user(db, user)
    rules = await current_rules(db)
    # Standart qiymatlar ishlatilmaydi: faqat mijoz yuborgan maydonlar yoziladi.
    changes = data.model_dump(exclude_unset=True)
    if "birth_year" in changes:
        age = calc.age_by_birth_year(changes["birth_year"], calc.local_day(utcnow()))
        if age < rules.payload["profile_input"]["min_age"]:
            raise ApiError(422, "age_below_minimum")
        if age > 120:
            raise ApiError(422, "birth_year_invalid")
    for field in ("height_cm", "weight_kg", "waist_cm"):
        if changes.get(field) is not None:
            try:
                changes[field] = rules.check_profile(field, round_half_up(changes[field], 1))
            except RuleInputError as exc:
                raise ApiError(422, exc.args[0], {"field": field}) from None
    if changes.get("mahalla_id") is not None and await db.get(Mahalla, changes["mahalla_id"]) is None:
        raise ApiError(422, "mahalla_unknown")
    for field, value in changes.items():
        setattr(user, field, value)
    if user.is_pregnant and user.gender == "male":
        raise ApiError(422, "pregnancy_invalid")
    records.log_change(db, user.id, "profile", user.id)
    result = ProfileOut.model_validate(await records.profile(db, user))
    await db.commit()
    return result


@router.get("/consents")
async def list_consents(user: CurrentUser, db: DB) -> list[ConsentOut]:
    rows = await db.scalars(select(Consent).where(Consent.user_id == user.id).order_by(Consent.granted_at))
    return [ConsentOut.model_validate(r) for r in rows]


@router.post("/consents", status_code=201)
async def grant_consent(data: ConsentIn, user: CurrentUser, db: DB) -> ConsentOut:
    if data.kind == "disclaimer" and data.version != get_settings().disclaimer_version:
        raise ApiError(409, "consent_version_outdated", {"current": get_settings().disclaimer_version})
    await records.lock_user(db, user)
    active = await db.scalar(
        select(Consent).where(Consent.user_id == user.id, Consent.kind == data.kind, Consent.revoked_at.is_(None))
    )
    if active is None or active.version != data.version:
        if active is not None:
            active.revoked_at = utcnow()
            await db.flush()
        active = Consent(user_id=user.id, kind=data.kind, version=data.version, granted_at=utcnow())
        db.add(active)
    await db.commit()
    return ConsentOut.model_validate(active)


@router.delete("/consents/{kind}", status_code=204)
async def revoke_consent(kind: ConsentKind, user: CurrentUser, db: DB) -> None:
    await db.execute(
        update(Consent)
        .where(Consent.user_id == user.id, Consent.kind == kind, Consent.revoked_at.is_(None))
        .values(revoked_at=utcnow())
    )
    if kind == "family":
        await family.revoke_all_shared(db, user)
    await db.commit()


@router.get("/export")
async def export(user: CurrentUser, db: DB) -> dict[str, Any]:
    """Foydalanuvchining barcha ma'lumoti. Rozilik bekor qilingan bo'lsa ham olish mumkin."""
    result: dict[str, Any] = {
        "exported_at": utcnow().isoformat(),
        "profile": await records.profile(db, user),
        "consents": [c.model_dump(mode="json") for c in await list_consents(user, db)],
    }
    result["family"] = [
        {
            "name": person.full_name,
            "relation": link.relation,
            "i_share": link.owner_id == user.id,
            "scopes": link.scopes,
        }
        for link, person in await family.links(db, user)
    ]
    for name, spec in records.ENTITIES.items():
        rows = await db.scalars(
            select(spec.model).where(spec.model.user_id == user.id, spec.model.deleted_at.is_(None))
        )
        result[name] = [spec.out.model_validate(r).model_dump(mode="json") for r in rows]
    return result


@router.post("/deletion/otp", status_code=202)
async def deletion_otp(request: Request, user: CurrentUser, db: DB, sms: Sms) -> OtpSent:
    await auth.request_otp(db, sms, user.phone_number, client_ip(request), purpose="delete")
    return otp_sent()


@router.delete("", status_code=204)
async def delete_me(data: DeleteIn, user: CurrentUser, db: DB) -> None:
    """Akkaunt va unga bog'liq barcha yozuvlar darhol va qaytarib bo'lmaydigan tarzda o'chadi."""
    await auth.consume_otp(db, user.phone_number, data.code, purpose="delete")
    await db.delete(user)
    await db.commit()
