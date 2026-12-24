import logging
from datetime import timedelta

import pytest
from pydantic import ValidationError
from sqlalchemy import func, select, update

from app.core.config import Settings
from app.core.security import create_access_token, utcnow
from app.models import Consent, HealthMetric, OtpChallenge, RefreshToken, User

PHONE = "+998901234567"


async def _age_challenges(db, **delta):
    await db.execute(update(OtpChallenge).values(created_at=OtpChallenge.created_at - timedelta(**delta)))
    await db.commit()


async def test_register_logout_and_login_again(api, sms, login, db):
    first = await login()
    assert (await api.get("/me", headers=first)).json()["phone_number"] == PHONE
    assert (await api.post("/auth/logout", headers=first)).status_code == 204
    reply = await api.get("/me", headers=first)
    assert (reply.status_code, reply.json()["code"]) == (401, "session_revoked")

    await _age_challenges(db, seconds=61)
    await api.post("/auth/otp/request", json={"phone": PHONE})
    reply = await api.post("/auth/otp/verify", json={"phone": PHONE, "code": sms.codes[PHONE]})
    assert reply.json()["is_new"] is False
    assert await db.scalar(select(func.count()).select_from(User)) == 1


async def test_otp_is_single_use_and_stored_hashed(api, sms, db):
    await api.post("/auth/otp/request", json={"phone": PHONE})
    row = await db.scalar(select(OtpChallenge))
    assert sms.codes[PHONE] != row.code_hash and PHONE not in row.phone_hash
    body = {"phone": PHONE, "code": sms.codes[PHONE]}
    assert (await api.post("/auth/otp/verify", json=body)).status_code == 200
    assert (await api.post("/auth/otp/verify", json=body)).json()["code"] == "otp_invalid"


async def test_otp_three_attempts(api, sms):
    await api.post("/auth/otp/request", json={"phone": PHONE})
    good = sms.codes[PHONE]
    bad = "0000" if good != "0000" else "1111"
    codes = [(await api.post("/auth/otp/verify", json={"phone": PHONE, "code": bad})).json()["code"] for _ in range(3)]
    assert codes == ["otp_invalid", "otp_invalid", "otp_attempts_exceeded"]
    reply = await api.post("/auth/otp/verify", json={"phone": PHONE, "code": good})
    assert reply.json()["code"] == "otp_attempts_exceeded"


async def test_otp_expires_after_two_minutes(api, sms, db):
    await api.post("/auth/otp/request", json={"phone": PHONE})
    await db.execute(update(OtpChallenge).values(expires_at=OtpChallenge.expires_at - timedelta(seconds=120)))
    await db.commit()
    reply = await api.post("/auth/otp/verify", json={"phone": PHONE, "code": sms.codes[PHONE]})
    assert reply.json()["code"] == "otp_expired"


async def test_otp_phone_limits(api, sms, db):
    for _ in range(5):
        assert (await api.post("/auth/otp/request", json={"phone": PHONE})).status_code == 202
        soon = await api.post("/auth/otp/request", json={"phone": PHONE})
        assert soon.json()["code"] == "otp_resend_too_soon" and int(soon.headers["retry-after"]) <= 61
        await _age_challenges(db, seconds=61)
    reply = await api.post("/auth/otp/request", json={"phone": PHONE})
    assert (reply.status_code, reply.json()["code"], sms.count) == (429, "otp_limit", 5)


async def test_otp_ip_limit(api, sms):
    replies = [await api.post("/auth/otp/request", json={"phone": f"+99890000{i:04d}"}) for i in range(31)]
    assert [r.status_code for r in replies] == [202] * 30 + [429]


@pytest.mark.parametrize("phone", ["901234567", "+99890123456", "+79012345678", "+998901234567\n", "+99890١234567"])
async def test_phone_format_and_no_echo(api, phone):
    reply = await api.post("/auth/otp/request", json={"phone": phone})
    assert reply.status_code == 422
    assert set(reply.json()) == {"code", "message_key", "details"} and phone.strip() not in reply.text


async def test_refresh_rotation_and_reuse_closes_session(api, sms, db):
    await api.post("/auth/otp/request", json={"phone": PHONE})
    tokens = (await api.post("/auth/otp/verify", json={"phone": PHONE, "code": sms.codes[PHONE]})).json()
    fresh = (await api.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})).json()
    assert fresh["refresh_token"] != tokens["refresh_token"]
    # Javob yo'qolganda darhol qayta urinish mumkin
    assert (await api.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})).status_code == 200
    await db.execute(update(RefreshToken).values(rotated_at=RefreshToken.rotated_at - timedelta(minutes=1)))
    await db.commit()
    reply = await api.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert reply.json()["code"] == "refresh_reused"
    assert (await api.post("/auth/refresh", json={"refresh_token": fresh["refresh_token"]})).status_code == 401
    assert (await api.get("/me", headers={"Authorization": f"Bearer {fresh['access_token']}"})).status_code == 401


async def test_expired_and_forged_access_tokens(api, login, db, monkeypatch):
    await login()
    row = await db.scalar(select(RefreshToken))
    from app.core import security

    past = utcnow() - timedelta(minutes=16)
    monkeypatch.setattr(security, "utcnow", lambda: past)
    expired = create_access_token(row.user_id, row.session_id)
    monkeypatch.undo()
    for token, code in ((expired, "token_expired"), (expired[:-3] + "abc", "token_invalid"), ("x", "token_invalid")):
        reply = await api.get("/me", headers={"Authorization": f"Bearer {token}"})
        assert (reply.status_code, reply.json()["code"]) == (401, code)
    assert (await api.get("/me")).json()["code"] == "not_authenticated"


async def test_health_data_needs_consent(api, login):
    headers = await login(consent=False)
    reply = await api.get("/metrics", headers=headers)
    assert (reply.status_code, reply.json()["details"]["missing"]) == (403, ["disclaimer", "medical_data"])
    old = await api.post("/me/consents", json={"kind": "disclaimer", "version": "0.9"}, headers=headers)
    assert old.json()["code"] == "consent_version_outdated"
    for kind in ("disclaimer", "medical_data"):
        await api.post("/me/consents", json={"kind": kind, "version": "1.0"}, headers=headers)
    assert (await api.get("/metrics", headers=headers)).status_code == 200
    await api.delete("/me/consents/medical_data", headers=headers)
    assert (await api.get("/sync/pull", headers=headers)).status_code == 403
    history = (await api.get("/me/consents", headers=headers)).json()
    assert [c["kind"] for c in history if c["revoked_at"]] == ["medical_data"]


async def test_profile_validation_and_derived_values(api, login):
    headers = await login()
    body = {"full_name": "Дилором Каримова", "birth_year": 1981, "gender": "female", "height_cm": 165, "weight_kg": 70}
    profile = (await api.patch("/me", json=body, headers=headers)).json()
    assert (profile["bmi"], profile["bmi_status"], profile["water_target_glasses"]) == (25.7, "yellow", 8)
    limited = (await api.patch("/me", json={"water_limit_ml": 1200}, headers=headers)).json()
    assert (limited["water_target_ml"], limited["water_target_source"]) == (1200, "limit")
    pregnant = (await api.patch("/me", json={"is_pregnant": True}, headers=headers)).json()
    assert (pregnant["bmi"], pregnant["bmi_status"], pregnant["bmi_message_key"]) == (None, "gray", "pregnancy")
    bad = {
        "age_below_minimum": {"birth_year": utcnow().year - 29},
        "value_out_of_range": {"height_cm": 119},
        "mahalla_unknown": {"mahalla_id": 999},
        "pregnancy_invalid": {"gender": "male"},
        "validation_error": {"phone_number": "+998901112233"},
    }
    for code, change in bad.items():
        reply = await api.patch("/me", json=change, headers=headers)
        assert (reply.status_code, reply.json()["code"]) == (422, code)
    assert (await api.get("/me", headers=headers)).json()["gender"] == "female"


async def test_delete_account_requires_code_and_removes_everything(api, sms, login, db, new_id, now):
    headers = await login()
    metric = {"metric_type": "glucose", "val_primary": 5.5, "meal_context": "fasting", "client_timestamp": now}
    await api.put(f"/metrics/{new_id()}", json=metric, headers=headers)
    exported = (await api.get("/me/export", headers=headers)).json()
    assert len(exported["metric"]) == 1 and exported["profile"]["phone_number"] == PHONE
    login_code = sms.codes[PHONE]
    refused = await api.request("DELETE", "/me", json={"code": login_code}, headers=headers)
    assert refused.status_code == 400
    await _age_challenges(db, seconds=61)
    assert (await api.post("/me/deletion/otp", headers=headers)).status_code == 202
    reply = await api.request("DELETE", "/me", json={"code": sms.codes[PHONE]}, headers=headers)
    assert reply.status_code == 204
    for model in (User, HealthMetric, Consent, RefreshToken):
        assert await db.scalar(select(func.count()).select_from(model)) == 0
    assert (await api.get("/me", headers=headers)).status_code == 401


async def test_logs_hold_no_phone_code_or_ids(api, login, caplog, new_id, now):
    caplog.set_level(logging.INFO)
    headers = await login()
    metric_id = new_id()
    body = {"metric_type": "glucose", "val_primary": 17.3, "meal_context": "fasting", "client_timestamp": now}
    await api.put(f"/metrics/{metric_id}", json=body, headers=headers)
    text = "\n".join(r.getMessage() for r in caplog.records if r.name.startswith("app"))
    assert "/metrics/{metric_id}" in text
    for secret in (PHONE, metric_id, "17.3", headers["Authorization"][7:]):
        assert secret not in text


def test_prod_refuses_dev_parts():
    with pytest.raises(ValidationError, match="SECRET_KEY, SMS_PROVIDER"):
        Settings(app_env="prod")


def test_empty_secret_is_refused_everywhere():
    with pytest.raises(ValidationError, match="32"):
        Settings(secret_key="")


async def test_worker_task_runs_in_its_own_loop(api):
    import asyncio

    from app.workers.celery_app import cleanup_expired_task

    assert await asyncio.to_thread(cleanup_expired_task) == {"otp": 0, "refresh_tokens": 0}


async def test_unhandled_error_is_generic(api, login, monkeypatch):
    import httpx

    from app.main import app
    from app.services import records

    headers = await login()

    async def boom(*_):
        raise RuntimeError("maxfiy 17.3")

    monkeypatch.setattr(records, "water_day", boom)
    transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        reply = await client.get("/api/v1/water", headers=headers)
    assert (reply.status_code, reply.json()["code"]) == (500, "internal_error") and "17.3" not in reply.text
