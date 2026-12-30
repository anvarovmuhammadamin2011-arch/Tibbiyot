import json
from datetime import UTC, date, datetime, time
from decimal import Decimal
from pathlib import Path

import pytest

from app.domain import calc
from app.domain.rules import RuleInputError, RuleSet, round_half_up

SHARED = Path(__file__).resolve().parents[2] / "shared"


def load(path):
    return json.loads((SHARED / path).read_text(encoding="utf-8"))


RULES = RuleSet(load("medical_rules/1.0.0.json"))
STATUS = load("test_vectors/status.json")["cases"]
CALC = load("test_vectors/calc.json")


@pytest.mark.parametrize("case", STATUS, ids=lambda c: f"{c['metric']}-{c['context']}-{c['primary']}")
def test_status_vectors(case):
    verdict = RULES.evaluate(case["metric"], case["primary"], case.get("secondary"), case["context"])
    assert (verdict.status, verdict.urgent) == (case["status"], case["urgent"])
    assert verdict.rule_version == "1.0.0"


@pytest.mark.parametrize("case", CALC["bmi"])
def test_bmi(case):
    value = calc.bmi(case["weight_kg"], case["height_cm"])
    assert str(round_half_up(value, 1)) == case["display"]
    assert RULES.evaluate("bmi", value).status == case["status"]


@pytest.mark.parametrize("case", CALC["water"])
def test_water(case):
    target = calc.water_target(case["weight_kg"], case.get("goal_ml"), case.get("limit_ml"))
    assert (target.ml, target.glasses) == (case["ml"], case["glasses"])


@pytest.mark.parametrize("case", CALC["meals"])
def test_meals(case):
    result = calc.meal_equivalent(case["kcal"], case["portion"])
    assert result.kcal == Decimal(case["result_kcal"])
    assert (result.steps, result.minutes) == (case["steps"], case["minutes"])


@pytest.mark.parametrize("case", CALC["sleep"])
def test_sleep(case):
    assert calc.sleep_minutes(time.fromisoformat(case["bed"]), time.fromisoformat(case["wake"])) == case["minutes"]


@pytest.mark.parametrize("case", CALC["survey"])
def test_survey(case):
    bmi = Decimal(case["bmi"]) if case["bmi"] else None
    verdict = RULES.evaluate_survey(
        case["answers"], case["age"], bmi, case["family_diabetes"], case["family_hypertension"]
    )
    assert verdict.status == case["status"]


def test_survey_rejects_incomplete_answers():
    with pytest.raises(RuleInputError):
        RULES.evaluate_survey({"thirst": "yes"}, 40, None, False, False)


def test_low_glucose_never_advises_walking_or_cutting_sweets():
    for context in ("fasting", "after_meal"):
        for tenths in range(10, 40):
            verdict = RULES.evaluate("glucose", Decimal(tenths) / 10, context=context)
            text = RULES.message(verdict.message_key).lower()
            assert "юринг" not in text and "ширинлик" not in text and "103" in text


def test_pregnancy_suppresses_only_body_metrics():
    assert RULES.evaluate("bmi", "31", pregnant=True).message_key == "pregnancy"
    assert RULES.evaluate("waist", "100", context="female", pregnant=True).status == "gray"
    assert RULES.evaluate("glucose", "7.0", context="fasting", pregnant=True).status == "red"


@pytest.mark.parametrize(("value", "ok"), [("0.9", False), ("1.0", True), ("35.0", True), ("35.1", False)])
def test_glucose_input_limits(value, ok):
    if ok:
        assert RULES.normalize("glucose", "primary", value) == Decimal(value)
    else:
        with pytest.raises(RuleInputError):
            RULES.normalize("glucose", "primary", value)


@pytest.mark.parametrize(
    ("field", "low", "high"), [("height_cm", 120, 220), ("weight_kg", 30, 250), ("waist_cm", 40, 200)]
)
def test_profile_limits(field, low, high):
    assert RULES.check_profile(field, low) == low
    assert RULES.check_profile(field, high) == high
    for bad in (Decimal(low) - Decimal("0.1"), Decimal(high) + Decimal("0.1")):
        with pytest.raises(RuleInputError):
            RULES.check_profile(field, bad)


def test_every_band_message_exists_and_names_no_diagnosis():
    for spec in RULES.payload["metrics"].values():
        for bands in spec["contexts"].values():
            assert "any" not in bands[-1]
            for band in bands:
                assert "диабет бор" not in RULES.message(band["message"])


def test_foods_match_formula_vectors():
    # ro'yxat o'sib boradi, shuning uchun taomlar tartib bilan emas, id bilan topiladi
    items = load("foods/foods.json")["items"]
    foods = {f["id"]: f["kcal"] for f in items}
    assert len(foods) == len(items)
    ids = ["palov", "somsa", "shorva", "oq_non", "salat"]
    assert [foods[i] for i in ids] == [c["kcal"] for c in CALC["meals"][:5]]


def test_local_day_and_week():
    # 19:30 UTC = Toshkentda ertasi kun 00:30
    assert calc.local_day(datetime(2026, 1, 1, 19, 30, tzinfo=UTC)) == date(2026, 1, 2)
    assert calc.week_start(date(2026, 1, 4)) == date(2025, 12, 29)
    assert calc.age_by_birth_year(1981, date(2026, 1, 1)) == 45
