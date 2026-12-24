from collections.abc import Sequence
from datetime import datetime, timedelta
from decimal import Decimal
from pathlib import Path

from fpdf import FPDF
from fpdf.enums import TableCellFillMode

from app.domain.calc import LOCAL_TZ, bmi
from app.domain.rules import round_half_up
from app.models import HealthMetric, User
from app.services.texts import DISCLAIMER, STATUS

ASSETS = Path(__file__).resolve().parents[1] / "assets"
CONTEXT = {"fasting": "оч қоринга", "after_meal": "овқатдан 2 соат сўнг"}
STATUS_COLOR = {"green": (23, 107, 75), "yellow": (137, 83, 9), "red": (163, 44, 54), "gray": (90, 100, 96)}
SECTIONS = {
    "glucose": "Глюкоза, ммоль/л",
    "bp": "Қон босими, мм сим. уст.",
    "weight": "Вазн, кг",
    "waist": "Бел айланаси, см",
}


def _number(value: Decimal | None) -> str:
    return "—" if value is None else f"{value.normalize():f}"


def _value(row: HealthMetric) -> tuple[str, str]:
    if row.metric_type == "glucose":
        return f"{row.val_primary:.1f}", CONTEXT[row.meal_context]
    if row.metric_type == "bp":
        pulse = f"пульс {row.pulse}" if row.pulse else "—"
        return f"{row.val_primary:.0f}/{row.val_secondary:.0f}", pulse
    if row.metric_type == "weight" and row.val_secondary:
        return _number(row.val_primary), f"ТВИ {round_half_up(bmi(row.val_primary, row.val_secondary), 1)}"
    return _number(row.val_primary), "—"


class _Report(FPDF):
    def footer(self) -> None:
        self.set_y(-12)
        self.set_font("DejaVu", size=8)
        self.set_text_color(90, 100, 96)
        self.cell(0, 6, f"{self.page_no()} / {{nb}}", align="C")


def build_report(user: User, rows: Sequence[HealthMetric], now: datetime) -> bytes:
    pdf = _Report(format="A4")
    pdf.add_font("DejaVu", fname=ASSETS / "DejaVuSans.ttf")
    pdf.add_font("DejaVu", style="B", fname=ASSETS / "DejaVuSans-Bold.ttf")
    pdf.set_title("Саломатлик ҳисоботи")
    pdf.set_auto_page_break(True, margin=18)
    pdf.add_page()

    pdf.set_font("DejaVu", "B", 18)
    pdf.set_text_color(14, 75, 53)
    pdf.cell(0, 10, "Саломатлик ҳисоботи", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("DejaVu", size=11)
    pdf.set_text_color(23, 54, 45)
    today = now.astimezone(LOCAL_TZ)
    period = f"{today - timedelta(days=30):%d.%m.%Y} – {today:%d.%m.%Y}"
    gender = {"male": "эркак", "female": "аёл"}.get(user.gender or "", "—")
    for line in (
        f"Ф.И.О.: {user.full_name or '—'}",
        f"Туғилган йили: {user.birth_year or '—'}    Жинси: {gender}    Бўйи: {_number(user.height_cm)} см",
        f"Давр: {period}",
    ):
        pdf.multi_cell(0, 7, line, new_x="LMARGIN", new_y="NEXT")
    pdf.ln(2)
    pdf.set_font("DejaVu", size=9)
    pdf.multi_cell(0, 5, DISCLAIMER, border=1, padding=2, new_x="LMARGIN", new_y="NEXT")
    pdf.ln(3)

    if not rows:
        pdf.set_font("DejaVu", size=11)
        pdf.cell(0, 8, "Охирги 30 кунда ўлчов киритилмаган.", new_x="LMARGIN", new_y="NEXT")
    for kind, title in SECTIONS.items():
        group = [r for r in rows if r.metric_type == kind]
        if not group:
            continue
        if pdf.will_page_break(30):
            pdf.add_page()
        pdf.set_font("DejaVu", "B", 13)
        pdf.set_text_color(23, 54, 45)
        pdf.cell(0, 9, title, new_x="LMARGIN", new_y="NEXT")
        pdf.set_font("DejaVu", size=10)
        with pdf.table(
            col_widths=(28, 20, 30, 24),
            line_height=6.5,
            cell_fill_color=(245, 247, 242),
            cell_fill_mode=TableCellFillMode.ROWS,
        ) as table:
            table.row(("Сана ва вақт", "Қиймат", "Изоҳ", "Ҳолат"))
            for item in group:
                value, detail = _value(item)
                line = table.row()
                line.cell(f"{item.client_timestamp.astimezone(LOCAL_TZ):%d.%m.%Y %H:%M}")
                line.cell(value)
                line.cell(detail)
                pdf.set_text_color(*STATUS_COLOR[item.traffic_status])
                line.cell(STATUS[item.traffic_status])
                pdf.set_text_color(23, 54, 45)
        pdf.ln(4)
    return bytes(pdf.output())
