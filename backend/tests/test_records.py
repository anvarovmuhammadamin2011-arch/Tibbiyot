import asyncio
import io
import json
from datetime import UTC, date, datetime, timedelta
from pathlib import Path

import pytest
from pypdf import PdfReader
from sqlalchemy import select, update

from app.core.security import utcnow
from app.domain.calc import local_day, week_start
from app.models import HealthMetric, MedicalRules, OtpChallenge
from app.services.cleanup import cleanup_expired
from app.services.texts import DISCLAIMER

VECTORS = Path(__file__).resolve().parents[2] / "shared/test_vectors/status.json"
OTHER = "+998907654321"


def water(new_id, moment, **extra):
    return {"entity": "water", "id": new_id(), "data": {"client_timestamp": moment, **extra}}


async def push(api, headers, *changes):
    reply = await api.post("/sync/push", json={"changes": list(changes)}, headers=headers)
    assert reply.status_code == 200, reply.text
    return reply.json()["results"]


async def pull(api, headers, cursor=0, **params):
    return (await api.get("/sync/pull", params={"cursor": cursor, **params}, headers=headers)).json()


async def test_five_offline_glasses_stay_five(api, login, new_id, now):
    headers = await login()
    queue = [water(new_id, now) for _ in range(5)]
    assert {r["status"] for r in await push(api, headers, *queue)} == {"applied"}
    assert {r["status"] for r in await push(api, headers, *queue)} == {"duplicate"}
    day = (await api.get("/water", headers=headers)).json()
    assert (day["total_ml"], day["glasses"]) == (1250, 5)
    await push(api, headers, {"entity": "water", "id": queue[0]["id"], "op": "delete"})
    assert [r["status"] for r in await push(api, headers, queue[0])] == ["deleted"]
    assert (await api.get("/water", headers=headers)).json()["glasses"] == 4


async def test_parallel_devices_never_lose_events(api, login, new_id, now):
    headers = await login()
    batches = [[water(new_id, now) for _ in range(5)] for _ in range(4)]
    await asyncio.gather(*(push(api, headers, *b) for b in batches))
    assert (await api.get("/water", headers=headers)).json()["glasses"] == 20
    seen, cursor, more = set(), 0, True
    while more:
        page = await pull(api, headers, cursor, limit=3)
        seen |= {c["id"] for c in page["changes"] if c["entity"] == "water"}
        cursor, more = page["cursor"], page["has_more"]
    assert seen == {c["id"] for b in batches for c in b}
    assert (await pull(api, headers, cursor))["changes"] == []


async def test_two_devices_merge_one_day_checklist(api, login, new_id):
    headers = await login()
    today = local_day(utcnow()).isoformat()
    first = {"entity": "checklist", "id": new_id(), "data": {"log_date": today, "vegetables_done": True}}
    second = {"entity": "checklist", "id": new_id(), "data": {"log_date": today, "hygiene_done": True}}
    await push(api, headers, first)
    [result] = await push(api, headers, second)
    assert result["server_id"] == first["id"] and result["id"] == second["id"]
    assert result["record"]["vegetables_done"] and result["record"]["hygiene_done"]
    undo = {**first, "data": {"log_date": today, "vegetables_done": False}}
    [result] = await push(api, headers, undo)
    assert not result["record"]["vegetables_done"] and result["record"]["version"] == 3


async def test_bad_item_does_not_block_queue(api, login, new_id, now):
    headers = await login()
    bad = {
        "entity": "metric",
        "id": new_id(),
        "data": {"metric_type": "glucose", "val_primary": 36, "meal_context": "fasting", "client_timestamp": now},
    }
    results = await push(api, headers, water(new_id, now), bad, water(new_id, now, amount_ml=0), water(new_id, now))
    assert [(r["status"], r["code"]) for r in results] == [
        ("applied", None),
        ("rejected", "value_out_of_range"),
        ("rejected", "validation_error"),
        ("applied", None),
    ]


async def test_water_day_uses_tashkent_date(api, login, new_id):
    headers = await login()
    await push(api, headers, water(new_id, "2026-01-01T19:30:00Z"))
    assert (await api.get("/water?day=2026-01-02", headers=headers)).json()["glasses"] == 1
    assert (await api.get("/water?day=2026-01-01", headers=headers)).json()["glasses"] == 0


async def test_water_limit_warning(api, login, new_id, now):
    headers = await login(weight_kg=70, water_limit_ml=500)
    await push(api, headers, *(water(new_id, now) for _ in range(3)))
    day = (await api.get("/water", headers=headers)).json()
    assert day["over_limit"] and day["target_glasses"] == 2


async def test_api_status_matches_shared_vectors(api, login, new_id, now):
    headers = await login(gender="female")
    changes, expected = [], []
    for case in json.loads(VECTORS.read_text(encoding="utf-8"))["cases"]:
        if case["metric"] not in ("glucose", "bp") and case["context"] != "female":
            continue
        data = {"metric_type": case["metric"], "val_primary": case["primary"], "client_timestamp": now}
        if case["metric"] == "glucose":
            data["meal_context"] = case["context"]
        if case["metric"] == "bp":
            data["val_secondary"] = case["secondary"]
        changes.append({"entity": "metric", "id": new_id(), "data": data})
        expected.append((case["status"], case["urgent"]))
    got = [r["record"] for r in await push(api, headers, *changes)]
    assert [(r["traffic_status"], r["is_urgent"]) for r in got] == expected and len(got) == 41


@pytest.mark.parametrize(
    ("data", "code"),
    [
        ({"metric_type": "glucose", "val_primary": 5}, "meal_context_required"),
        ({"metric_type": "bp", "val_primary": 120}, "secondary_required"),
        ({"metric_type": "bp", "val_primary": 80, "val_secondary": 80}, "bp_order_invalid"),
        ({"metric_type": "weight", "val_primary": 29.9}, "value_out_of_range"),
        ({"metric_type": "waist", "val_primary": 80, "pulse": 70}, "pulse_not_allowed"),
        ({"metric_type": "waist", "val_primary": 80, "client_timestamp": "2099-01-01T00:00:00Z"}, "timestamp_invalid"),
    ],
)
async def test_metric_validation(api, login, new_id, now, data, code):
    headers = await login()
    reply = await api.put(f"/metrics/{new_id()}", json={"client_timestamp": now, **data}, headers=headers)
    assert (reply.status_code, reply.json()["code"]) == (422, code)


async def test_weight_keeps_height_and_updates_profile(api, login, new_id, now):
    headers = await login(height_cm=165, weight_kg=60)
    metric_id = new_id()
    body = {"metric_type": "weight", "val_primary": 70, "client_timestamp": now}
    row = (await api.put(f"/metrics/{metric_id}", json=body, headers=headers)).json()
    assert (row["traffic_status"], row["val_secondary"]) == ("yellow", 165.0)
    older = {**body, "val_primary": 90, "client_timestamp": "2026-01-01T08:00:00Z"}
    await api.put(f"/metrics/{new_id()}", json=older, headers=headers)
    assert (await api.get("/me", headers=headers)).json()["weight_kg"] == 70
    await api.patch("/me", json={"height_cm": 200}, headers=headers)
    assert (await api.get(f"/metrics/{metric_id}", headers=headers)).json()["traffic_status"] == "yellow"
    changes = (await pull(api, headers))["changes"]
    assert {"metric", "profile"} == {c["entity"] for c in changes}


async def test_old_status_survives_new_rules(api, login, new_id, now, db):
    headers = await login()
    metric_id = new_id()
    body = {"metric_type": "glucose", "val_primary": 6.5, "meal_context": "fasting", "client_timestamp": now}
    await api.put(f"/metrics/{metric_id}", json=body, headers=headers)
    old = await db.get(MedicalRules, "1.0.0")
    payload = json.loads(json.dumps(old.payload)) | {"version": "2.0.0"}
    payload["metrics"]["glucose"]["contexts"]["fasting"][2]["any"][0]["value"] = "6.4"
    old.status = "retired"
    await db.flush()
    db.add(MedicalRules(version="2.0.0", status="active", payload=payload))
    await db.commit()
    noted = (await api.put(f"/metrics/{metric_id}", json={**body, "note": "x"}, headers=headers)).json()
    assert (noted["traffic_status"], noted["rule_version"]) == ("yellow", "1.0.0")
    fresh = (await api.put(f"/metrics/{new_id()}", json=body, headers=headers)).json()
    assert (fresh["traffic_status"], fresh["rule_version"]) == ("red", "2.0.0")
    offline = (await api.put(f"/metrics/{new_id()}", json={**body, "rule_version": "1.0.0"}, headers=headers)).json()
    assert offline["rule_version"] == "1.0.0"


async def test_foreign_records_look_missing(api, login, new_id, now):
    mine, other = await login(), await login(OTHER)
    metric_id = new_id()
    body = {"metric_type": "glucose", "val_primary": 5, "meal_context": "fasting", "client_timestamp": now}
    await api.put(f"/metrics/{metric_id}", json=body, headers=mine)
    url = f"/metrics/{metric_id}"
    replies = [
        await api.get(url, headers=other),
        await api.put(url, json=body, headers=other),
        await api.delete(url, headers=other),
        await api.get(f"/metrics/{new_id()}", headers=other),
    ]
    assert {(r.status_code, r.json()["code"]) for r in replies} == {(404, "not_found")}
    [result] = await push(api, other, {"entity": "metric", "id": metric_id, "op": "delete"})
    assert result["code"] == "not_found"
    assert (await pull(api, other))["changes"] == []
    assert (await api.get(url, headers=mine)).json()["deleted_at"] is None


async def test_list_latest_summary_delete(api, login, new_id):
    headers = await login()
    ids = []
    for days, value in ((1, 5.0), (10, 6.5), (40, 7.5)):
        ids.append(new_id())
        moment = (datetime.now(UTC) - timedelta(days=days)).isoformat()
        body = {"metric_type": "glucose", "val_primary": value, "meal_context": "fasting", "client_timestamp": moment}
        await api.put(f"/metrics/{ids[-1]}", json=body, headers=headers)
    page = (await api.get("/metrics?limit=1&offset=1&metric_type=glucose", headers=headers)).json()
    assert page["total"] == 3 and page["items"][0]["val_primary"] == 6.5
    assert [m["id"] for m in (await api.get("/metrics/latest", headers=headers)).json()] == [ids[0]]
    for days, size in ((7, 1), (30, 2), (90, 3)):
        summary = (await api.get(f"/metrics/summary?metric_type=glucose&days={days}", headers=headers)).json()
        assert len(summary["points"]) == sum(summary["counts"].values()) == size
    assert (await api.get("/metrics/summary?metric_type=glucose&days=8", headers=headers)).status_code == 422
    assert (await api.delete(f"/metrics/{ids[0]}", headers=headers)).status_code == 204
    assert (await api.get("/metrics", headers=headers)).json()["total"] == 2


async def test_habit_sleep_and_survey(api, login, new_id, now):
    headers = await login(birth_year=1981, gender="female")
    monday = week_start(local_day(utcnow()))
    keys = [h["key"] for h in (await api.get("/habits/catalog")).json()]
    row_id = new_id()
    body = {"week_start": str(monday), "habit_key": keys[0], "days": {str(monday): True}}
    await api.put(f"/habits/{row_id}", json=body, headers=headers)
    body["days"] = {str(monday + timedelta(days=1)): True}
    merged = (await api.put(f"/habits/{new_id()}", json=body, headers=headers)).json()
    assert merged["id"] == row_id and len(merged["days"]) == 2
    switched = (await api.put(f"/habits/{row_id}", json={**body, "habit_key": keys[1]}, headers=headers)).json()
    assert len(switched["days"]) == 1
    assert (await api.get("/habits", headers=headers)).json()["total"] == 1
    wrong = await api.put(f"/habits/{new_id()}", json={**body, "habit_key": "x"}, headers=headers)
    assert wrong.json()["code"] == "habit_unknown"

    sleep = {"wake_date": str(monday), "bed_time": "22:45", "wake_time": "06:05"}
    sleep_id = new_id()
    assert (await api.put(f"/sleep/{sleep_id}", json=sleep, headers=headers)).json()["minutes"] == 440
    await api.delete(f"/sleep/{sleep_id}", headers=headers)
    assert (await api.put(f"/sleep/{new_id()}", json=sleep, headers=headers)).json()["deleted_at"] is None

    answers = dict.fromkeys(["dry_mouth", "sleepy_after_meal", "fatigue", "thirst", "headache"], "yes")
    survey = {"answers": answers, "family_diabetes": False, "family_hypertension": False, "client_timestamp": now}
    result = (await api.put(f"/surveys/{new_id()}", json=survey, headers=headers)).json()
    assert result["traffic_status"] == "red" and "score" not in json.dumps(result)


async def test_pdf_has_cyrillic_and_only_last_30_days(api, login, new_id):
    headers = await login(full_name="Ўткир Ғуломов Ҳақбердиевич Қ.", birth_year=1980, gender="male", height_cm=175)
    for days, value in ((2, 7.4), (35, 12.3)):
        moment = (datetime.now(UTC) - timedelta(days=days)).isoformat()
        body = {"metric_type": "glucose", "val_primary": value, "meal_context": "fasting", "client_timestamp": moment}
        await api.put(f"/metrics/{new_id()}", json=body, headers=headers)
    reply = await api.get("/reports/pdf", headers=headers)
    assert reply.headers["content-type"] == "application/pdf"
    text = " ".join("".join(p.extract_text() for p in PdfReader(io.BytesIO(reply.content)).pages).split())
    for part in ("Ўткир Ғуломов Ҳақбердиевич Қ.", "7.4", "Хавф сигнали", DISCLAIMER):
        assert part in text
    assert "12.3" not in text


async def test_reference_and_health(api, db):
    from app.cli import import_mahallas
    from app.core.config import get_settings

    path = get_settings().shared_dir / "geo/dev_mahallas.csv"
    assert await import_mahallas(db, path) == await import_mahallas(db, path) == 3
    found = (await api.get("/mahallas", params={"q": "чино"})).json()
    assert [(m["region"], m["district"], m["name"]) for m in found] == [("Андижон", "Балиқчи", "Чинобод")]
    assert (await api.get("/disclaimer")).json()["text"] == DISCLAIMER
    assert (await api.get("/rules/current")).json()["version"] == "1.0.0"
    reply = await api.get("http://test/health")
    assert (reply.status_code, reply.json()["database"]) == (200, "up")
    assert (await api.get("/nope")).json()["code"] == "not_found"


async def test_cleanup_keeps_recent_otp(api, db):
    for phone in ("+998901111111", "+998902222222"):
        await api.post("/auth/otp/request", json={"phone": phone})
    first = await db.scalar(select(OtpChallenge.id).limit(1))
    past = utcnow() - timedelta(days=2)
    await db.execute(update(OtpChallenge).where(OtpChallenge.id == first).values(created_at=past))
    await db.commit()
    assert (await cleanup_expired(db))["otp"] == 1
    assert len((await db.scalars(select(OtpChallenge))).all()) == 1


async def test_metric_rows_keep_local_types(api, login, new_id, now, db):
    headers = await login(gender="male", waist_cm=90)
    body = {"metric_type": "waist", "val_primary": 94.04, "client_timestamp": now}
    await api.put(f"/metrics/{new_id()}", json=body, headers=headers)
    row = await db.scalar(select(HealthMetric))
    assert (str(row.val_primary), row.traffic_status) == ("94.0", "green")
    assert isinstance(local_day(row.client_timestamp), date)
