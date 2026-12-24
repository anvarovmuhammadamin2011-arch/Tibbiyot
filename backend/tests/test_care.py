from datetime import timedelta

from sqlalchemy import select

from app.core.security import utcnow
from app.domain.calc import local_day
from app.models import Recipe


async def put(api, headers, path, row_id, body):
    reply = await api.put(f"{path}/{row_id}", json=body, headers=headers)
    return reply.status_code, reply.json()


async def test_foods_and_portions(api, login, new_id, now):
    foods = (await api.get("/foods", params={"q": "ПАЛОВ"})).json()
    assert [(f["id"], f["steps"], f["minutes"]) for f in foods] == [("palov", 13000, 130)]
    headers = await login()
    body = {"food_id": "palov", "portion_modifier": "heavy", "logged_at": now}
    row_id = new_id()
    _, meal = await put(api, headers, "/meals", row_id, body)
    assert (meal["calories_kcal"], meal["required_steps"], meal["walking_minutes"]) == (812.5, 16250, 165)
    _, meal = await put(api, headers, "/meals", row_id, {**body, "portion_modifier": "light"})
    assert (meal["calories_kcal"], meal["version"]) == (520, 2)
    unknown = {"food_name": "Уй таоми", "portion_unit": "коса", "logged_at": now}
    _, meal = await put(api, headers, "/meals", new_id(), unknown)
    assert meal["calories_kcal"] is None and meal["required_steps"] is None
    assert (await api.get("/meals", headers=headers)).json()["total"] == 2


async def test_meal_validation_and_pregnancy(api, login, new_id, now):
    headers = await login(gender="female", is_pregnant=True)
    _, meal = await put(api, headers, "/meals", new_id(), {"food_id": "palov", "logged_at": now})
    assert meal["calories_kcal"] is None and meal["walking_minutes"] is None
    cases = {
        "food_unknown": {"food_id": "x"},
        "food_required": {"food_name": "Нон"},
        "food_fields_conflict": {"food_id": "palov", "kcal": 10},
        "validation_error": {"food_name": "Нон", "portion_unit": "грамм"},
    }
    for code, body in cases.items():
        status, reply = await put(api, headers, "/meals", new_id(), {**body, "logged_at": now})
        assert (status, reply["code"]) == (422, code)


async def test_recipe_match_and_season(api, db):
    found = (await api.get("/recipes/match", params={"have": ["pomidor", "bodring", "piyoz", "kashnich"]})).json()
    assert found[0]["recipe"]["title_uz"] == "Помидор ва бодринг салати" and found[0]["missing"] == []
    recipes = (await api.get("/recipes")).json()
    assert len(recipes) == 24 and {r["cooking_method"] for r in recipes} <= {"salad", "dimlama", "steam", "oven"}
    assert {r["status"] for r in recipes} == {"draft"}
    season = (await api.get("/season/current?month=7")).json()
    flags = [p["in_season"] for p in season["products"]]
    assert flags == sorted(flags, reverse=True) and season["products"][0]["in_season"] and len(flags) == 11
    assert (await api.get("/season/current?month=13")).status_code == 422


async def test_drafts_hidden_in_prod(api, db, monkeypatch):
    from app.core.config import get_settings

    monkeypatch.setattr(get_settings(), "app_env", "prod")
    assert (await api.get("/recipes")).json() == []
    assert (await api.get("/rules/current")).json()["code"] == "rules_not_approved"


async def test_plan_makes_shopping_list_once(api, login, new_id, db):
    headers = await login()
    today = local_day(utcnow())
    ids = dict((await db.execute(select(Recipe.slug, Recipe.id))).all())
    plan = {"plan_date": str(today), "slots": {"lunch": ids["mosh_shorva"]}}
    await put(api, headers, "/meal-plans", new_id(), plan)
    _, merged = await put(api, headers, "/meal-plans", new_id(), {**plan, "slots": {"dinner": ids["sabzi_bug"]}})
    assert merged["slots"] == {"lunch": ids["mosh_shorva"], "dinner": ids["sabzi_bug"]}
    later = {"plan_date": str(today + timedelta(days=7)), "slots": {"lunch": ids["chalop"]}}
    await put(api, headers, "/meal-plans", new_id(), later)

    url = f"/shopping/from-plan?start={today}"
    items = {i["name"]: i for i in (await api.post(url, headers=headers)).json()}
    assert set(items) == {"мош", "сабзи", "пиёз", "кашнич", "шивит"}
    assert items["сабзи"]["amount"] == "1 дона; 3 дона"
    carrot = {"name": "сабзи", "amount": "1 дона; 3 дона", "checked": True, "source": "plan"}
    await put(api, headers, "/shopping", items["сабзи"]["id"], carrot)
    await api.delete(f"/shopping/{items['мош']['id']}", headers=headers)
    again = {i["name"]: i["checked"] for i in (await api.post(url, headers=headers)).json()}
    assert "мош" not in again and again["сабзи"] and len(again) == 4
    status, reply = await put(api, headers, "/meal-plans", new_id(), {**plan, "slots": {"lunch": 9999}})
    assert (status, reply["code"]) == (422, "recipe_unknown")


async def test_medication_and_reminders(api, login, new_id, now):
    mine, other = await login(), await login("+998907654321")
    med_id = new_id()
    body = {"name": "Дори", "instructions": "Шифокор айтганидек", "times": ["20:00", "08:00", "08:00"]}
    _, med = await put(api, mine, "/medications", med_id, body)
    assert med["times"] == ["08:00", "20:00"]
    log = {"medication_id": med_id, "scheduled_at": now, "taken_at": now}
    log_id = new_id()
    assert (await put(api, mine, "/medication-logs", log_id, log))[0] == 200
    assert (await put(api, other, "/medication-logs", new_id(), log))[0] == 404
    assert (await api.delete(f"/medication-logs/{log_id}", headers=mine)).status_code == 204
    assert (await put(api, mine, "/medications", new_id(), {**body, "times": ["25:00"]}))[0] == 422

    first = {"kind": "sleep", "times": ["22:30"]}
    _, one = await put(api, mine, "/reminders", new_id(), first)
    _, two = await put(api, mine, "/reminders", new_id(), {**first, "times": ["22:00"], "enabled": False})
    assert one["id"] == two["id"] and two["times"] == ["22:00"] and one["weekdays"] == list(range(7))
    pulled = (await api.get("/sync/pull", headers=mine)).json()["changes"]
    assert {"medication", "medication_log", "reminder"} <= {c["entity"] for c in pulled}


async def test_demo_seed_is_idempotent(api, db, sms):
    from app.cli import DEMO_PHONE, seed_demo

    await seed_demo(db)
    await seed_demo(db)
    await api.post("/auth/otp/request", json={"phone": DEMO_PHONE})
    reply = await api.post("/auth/otp/verify", json={"phone": DEMO_PHONE, "code": sms.codes[DEMO_PHONE]})
    headers = {"Authorization": f"Bearer {reply.json()['access_token']}"}
    assert reply.json()["is_new"] is False
    metrics = (await api.get("/metrics", headers=headers)).json()
    assert metrics["total"] == 21 and {m["traffic_status"] for m in metrics["items"]} == {"green", "yellow", "red"}
    assert (await api.get("/me", headers=headers)).json()["bmi"] == 25.7
