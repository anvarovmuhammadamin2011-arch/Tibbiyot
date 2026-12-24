import json

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.errors import ApiError
from app.domain.rules import RuleSet
from app.models import MedicalRules


async def load_rule_files(db: AsyncSession) -> None:
    """shared/medical_rules fayllarini bazaga draft sifatida kiritadi. Faollashtirish bu yerda qilinmaydi."""
    for path in sorted((get_settings().shared_dir / "medical_rules").glob("*.json")):
        payload = json.loads(path.read_text(encoding="utf-8"))
        row = await db.get(MedicalRules, payload["version"])
        if row is None:
            db.add(MedicalRules(version=payload["version"], payload=payload))
        elif row.payload != payload:
            if row.status != "draft":
                raise RuntimeError(f"{row.version} tasdiqlangan, uni o'zgartirib bo'lmaydi: yangi versiya oching")
            row.payload = payload
    await db.commit()


async def current_rules(db: AsyncSession) -> RuleSet:
    row = await db.scalar(select(MedicalRules).where(MedicalRules.status == "active"))
    if row is None and get_settings().app_env == "dev":
        rows = (await db.scalars(select(MedicalRules).where(MedicalRules.status == "draft"))).all()
        row = max(rows, key=lambda r: tuple(map(int, r.version.split("."))), default=None)
    if row is None:
        raise ApiError(503, "rules_not_approved")
    return RuleSet(row.payload)


async def rules_for(db: AsyncSession, version: str | None) -> RuleSet:
    """Oflayn o'lchov qurilmadagi versiya bilan baholangan bo'lsa, o'sha tasdiqlangan versiya ishlatiladi."""
    if version is not None:
        row = await db.get(MedicalRules, version)
        if row is not None and row.status in ("active", "retired"):
            return RuleSet(row.payload)
    return await current_rules(db)
