"""Versiyalangan tibbiy qoidalar mexanizmi. Chegaralar kodda emas, shared/medical_rules/*.json da."""

from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal
from typing import Any

Number = Decimal | int | str


class RuleInputError(ValueError):
    """Kiritilgan qiymat qabul qilinmaydi; args[0] - xabar kaliti."""


@dataclass(frozen=True)
class Verdict:
    status: str
    urgent: bool
    message_key: str
    rule_version: str


_OPS = {
    "lt": lambda a, b: a < b,
    "gt": lambda a, b: a > b,
    "gte": lambda a, b: a >= b,
}


def round_half_up(value: Number, decimals: int = 0) -> Decimal:
    return Decimal(value).quantize(Decimal(1).scaleb(-decimals), rounding=ROUND_HALF_UP)


class RuleSet:
    def __init__(self, payload: dict[str, Any]):
        self.payload = payload
        self.version: str = payload["version"]

    def gray(self, message_key: str = "insufficient_data") -> Verdict:
        return Verdict("gray", False, message_key, self.version)

    def message(self, key: str) -> str:
        return self.payload["messages"][key]

    def normalize(self, metric: str, field: str, value: Number) -> Decimal:
        """Qoidadagi aniqlikkacha yaxlitlaydi va kiritish chegarasini tekshiradi."""
        spec = self.payload["metrics"][metric]
        limits = spec["input"][field]
        number = round_half_up(value, spec["decimals"])
        if not Decimal(limits["min"]) <= number <= Decimal(limits["max"]):
            raise RuleInputError("value_out_of_range")
        return number

    def check_profile(self, field: str, value: Number) -> Decimal:
        limits = self.payload["profile_input"][field]
        number = Decimal(value)
        if not Decimal(limits["min"]) <= number <= Decimal(limits["max"]):
            raise RuleInputError("value_out_of_range")
        return number

    def evaluate(
        self,
        metric: str,
        primary: Number,
        secondary: Number | None = None,
        context: str = "default",
        pregnant: bool = False,
    ) -> Verdict:
        spec = self.payload["metrics"][metric]
        if pregnant and spec.get("suppressed_in_pregnancy"):
            return self.gray("pregnancy")
        fields = {"primary": Decimal(primary)}
        if secondary is not None:
            fields["secondary"] = Decimal(secondary)
        for band in spec["contexts"][context]:
            conditions = band.get("any")
            if conditions is None or any(_OPS[c["op"]](fields[c["field"]], Decimal(c["value"])) for c in conditions):
                return Verdict(band["status"], band.get("urgent", False), band["message"], self.version)
        raise AssertionError("rule set has no default band")

    def evaluate_survey(
        self,
        answers: dict[str, str],
        age: int,
        bmi: Decimal | None,
        family_diabetes: bool,
        family_hypertension: bool,
    ) -> Verdict:
        spec = self.payload["survey"]
        if set(answers) != set(spec["symptoms"]) or not set(answers.values()) <= {"yes", "no", "unknown"}:
            raise RuleInputError("survey_answers_invalid")
        values = list(answers.values())
        if values.count("unknown") >= spec["unknown_limit"]:
            return self.gray()
        score = values.count("yes") * spec["symptom_points"]
        if age >= spec["age"]["from"]:
            score += spec["age"]["points"]
        if bmi is not None:
            score += next((b["points"] for b in spec["bmi"] if bmi >= Decimal(b["from"])), 0)
        score += spec["family_diabetes_points"] * family_diabetes
        score += spec["family_hypertension_points"] * family_hypertension
        if score >= spec["red_from"]:
            return Verdict("red", False, "survey_next_step", self.version)
        if score >= spec["yellow_from"]:
            return Verdict("yellow", False, "survey_next_step", self.version)
        return Verdict("green", False, "survey_green", self.version)
