from datetime import timedelta

import pytest
from sqlalchemy import update

from app.models import FamilyLink, ShareLink

PARENT, CHILD, STRANGER = "+998901234567", "+998907654321", "+998933333333"
RED = {"metric_type": "glucose", "val_primary": 9.9, "meal_context": "fasting", "note": "шахсий"}


async def grant_family(api, headers):
    reply = await api.post("/me/consents", json={"kind": "family", "version": "1.0"}, headers=headers)
    assert reply.status_code == 201


@pytest.fixture
def linked(api, login):
    """Farzand taklif qiladi, ota-ona ruxsatlarni tanlab qabul qiladi."""

    async def _linked(*scopes):
        parent, child = await login(PARENT, full_name="Она"), await login(CHILD, full_name="Фарзанд")
        body = {"phone": PARENT, "relation": "она", "my_role": "viewer"}
        assert (await api.post("/family/invites", json=body, headers=child)).status_code == 201
        [invite] = (await api.get("/family/invites", headers=parent)).json()
        assert (invite["from_name"], invite["my_role"]) == ("Фарзанд", "owner")
        accept = f"/family/invites/{invite['id']}/accept"
        refused = await api.post(accept, json={"scopes": list(scopes)}, headers=parent)
        assert refused.json()["details"] == {"missing": ["family"]}
        await grant_family(api, parent)
        assert (await api.post(accept, json={"scopes": list(scopes)}, headers=parent)).status_code == 204
        return parent, child, invite["id"]

    return _linked


async def add(api, headers, new_id, now, **data):
    row_id = data.pop("id", None) or new_id()
    reply = await api.put(f"/metrics/{row_id}", json={**RED, "client_timestamp": now, **data}, headers=headers)
    assert reply.status_code == 200
    return row_id


async def alerts(api, headers):
    return (await api.get("/notifications", headers=headers)).json()["items"]


async def test_red_signal_reaches_family_once(api, linked, new_id, now):
    parent, child, link_id = await linked("red_alert")
    await add(api, parent, new_id, now, val_primary=5.0)
    assert await alerts(api, child) == []
    metric = await add(api, parent, new_id, now)
    await add(api, parent, new_id, now, id=metric, note="янги изоҳ")
    [alert] = await alerts(api, child)
    assert alert["family_link_id"] == link_id and "9.9" not in str(alert)
    assert await alerts(api, parent) == []
    read = f"/notifications/{alert['id']}/read"
    assert (await api.post(read, headers=parent)).status_code == 404
    assert (await api.post(read, headers=child)).status_code == 204
    assert (await alerts(api, child))[0]["read_at"]
    # Qizil signal ruxsati o'lchovlarni ko'rish huquqini bermaydi
    data = (await api.get(f"/family/members/{link_id}/data", headers=child)).json()
    assert data["metrics"] == [] and data["meals"] == []


async def test_scopes_limit_what_is_visible(api, linked, new_id, now):
    parent, child, link_id = await linked("glucose_bp")
    await add(api, parent, new_id, now)
    weight = {"metric_type": "weight", "val_primary": 70, "meal_context": None}
    await add(api, parent, new_id, now, **weight)
    await api.put(f"/meals/{new_id()}", json={"food_id": "palov", "logged_at": now}, headers=parent)
    assert await alerts(api, child) == []
    url = f"/family/members/{link_id}"
    data = (await api.get(f"{url}/data", headers=child)).json()
    assert [(m["metric_type"], m["note"]) for m in data["metrics"]] == [("glucose", None)] and data["meals"] == []
    assert (await api.patch(url, json={"scopes": ["weight_food"]}, headers=child)).status_code == 404
    assert (await api.patch(url, json={"scopes": ["weight_food"]}, headers=parent)).status_code == 204
    data = (await api.get(f"{url}/data", headers=child)).json()
    assert [m["metric_type"] for m in data["metrics"]] == ["weight"] and len(data["meals"]) == 1
    assert (await api.get(f"{url}/data", headers=parent)).status_code == 404


@pytest.mark.parametrize("how", ["link", "family", "medical_data", "account"])
async def test_revoking_closes_access_at_once(api, linked, new_id, now, sms, db, how):
    parent, child, link_id = await linked("red_alert", "glucose_bp")
    await add(api, parent, new_id, now)
    url = f"/family/members/{link_id}"
    assert (await api.get(f"{url}/data", headers=child)).status_code == 200
    if how == "link":
        assert (await api.delete(url, headers=parent)).status_code == 204
    elif how == "account":
        from test_auth import _age_challenges

        await _age_challenges(db, seconds=61)
        await api.post("/me/deletion/otp", headers=parent)
        await api.request("DELETE", "/me", json={"code": sms.codes[PARENT]}, headers=parent)
    else:
        assert (await api.delete(f"/me/consents/{how}", headers=parent)).status_code == 204
    assert (await api.get(f"{url}/data", headers=child)).status_code == 404
    assert (await api.get("/family/members", headers=child)).json() == []
    if how in ("link", "family"):
        await add(api, parent, new_id, now)
    if how != "medical_data":
        assert await alerts(api, child) == []
    if how == "family":
        await grant_family(api, parent)
        assert (await api.get(f"{url}/data", headers=child)).status_code == 404


async def test_invites_reveal_nothing_and_are_limited(api, login, db):
    parent, stranger = await login(PARENT), await login(STRANGER)
    body = {"phone": CHILD, "relation": "ўғил", "my_role": "owner", "scopes": ["red_alert"]}
    assert (await api.post("/family/invites", json=body, headers=parent)).json()["code"] == "consent_required"
    await grant_family(api, parent)
    unknown = await api.post("/family/invites", json=body, headers=parent)
    known = await api.post("/family/invites", json={**body, "phone": STRANGER}, headers=parent)
    assert unknown.status_code == known.status_code == 201 and set(unknown.json()) == set(known.json())
    assert (await api.post("/family/invites", json=body, headers=parent)).json()["code"] == "invite_exists"
    accept = f"/family/invites/{unknown.json()['id']}/accept"
    assert (await api.post(accept, json={}, headers=stranger)).status_code == 404
    for code, change in {"invite_self": {"phone": PARENT}, "scopes_owner_only": {"my_role": "viewer"}}.items():
        reply = await api.post("/family/invites", json={**body, **change}, headers=parent)
        assert reply.json()["code"] == code
    mine = f"/family/invites/{known.json()['id']}"
    await db.execute(update(FamilyLink).values(expires_at=FamilyLink.expires_at - timedelta(days=8)))
    await db.commit()
    assert (await api.get("/family/invites", headers=stranger)).json() == []
    assert (await api.post(f"{mine}/accept", json={}, headers=stranger)).json()["code"] == "invite_expired"


async def test_owner_invite_and_decline(api, login):
    parent, child = await login(PARENT), await login(CHILD)
    await grant_family(api, parent)
    body = {"phone": CHILD, "relation": "қиз", "my_role": "owner", "scopes": ["glucose_bp"]}
    first = (await api.post("/family/invites", json=body, headers=parent)).json()["id"]
    assert (await api.post(f"/family/invites/{first}/decline", headers=child)).status_code == 204
    second = (await api.post("/family/invites", json=body, headers=parent)).json()["id"]
    accept = f"/family/invites/{second}/accept"
    more = await api.post(accept, json={"scopes": ["weight_food"]}, headers=child)
    assert more.json()["code"] == "scopes_owner_only"
    assert (await api.post(accept, json={}, headers=child)).status_code == 204
    [member] = (await api.get("/family/members", headers=child)).json()
    assert (member["my_role"], member["scopes"]) == ("viewer", ["glucose_bp"])
    assert (await api.get("/me/export", headers=parent)).json()["family"][0]["i_share"] is True


async def test_doctor_link_lifecycle(api, login, new_id, now, db):
    parent, stranger = await login(PARENT, full_name="Дилором"), await login(STRANGER)
    await add(api, parent, new_id, now)
    link = (await api.post("/share-links", json={}, headers=parent)).json()
    await add(api, parent, new_id, now, val_primary=5.1)
    opened = await api.post("/shared/open", json={"token": link["token"]})
    report = opened.json()
    assert opened.headers["cache-control"] == "no-store" and "phone" not in opened.text
    assert [m["val_primary"] for m in report["metrics"]] == [9.9] and report["full_name"] == "Дилором"
    [listed] = (await api.get("/share-links", headers=parent)).json()
    assert listed["open_count"] == 1 and "token" not in listed
    assert (await api.delete(f"/share-links/{link['id']}", headers=stranger)).status_code == 404

    second = (await api.post("/share-links", json={"hours": 1}, headers=parent)).json()
    await db.execute(
        update(ShareLink)
        .where(ShareLink.id == second["id"])
        .values(expires_at=ShareLink.expires_at - timedelta(hours=1))
    )
    await db.commit()
    await api.delete(f"/share-links/{link['id']}", headers=parent)
    for token in (link["token"], second["token"], "x" * 43):
        reply = await api.post("/shared/open", json={"token": token})
        assert (reply.status_code, reply.json()["code"]) == (404, "share_unavailable")
    third = (await api.post("/share-links", json={}, headers=parent)).json()
    await api.delete("/me/consents/medical_data", headers=parent)
    assert (await api.post("/shared/open", json={"token": third["token"]})).status_code == 404
