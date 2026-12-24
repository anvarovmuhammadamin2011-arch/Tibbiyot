from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import select

from app.api.deps import DB
from app.core.config import get_settings
from app.models import District, Mahalla, Region
from app.services.rules import current_rules
from app.services.texts import DISCLAIMER

router = APIRouter(tags=["reference"])


class MahallaOut(BaseModel):
    id: int
    region: str
    district: str
    name: str


class DisclaimerOut(BaseModel):
    version: str
    text: str


@router.get("/mahallas")
async def mahallas(db: DB, q: str | None = None) -> list[MahallaOut]:
    query = select(Mahalla.id, Region.name, District.name, Mahalla.name).select_from(Mahalla)
    query = query.join(District, Mahalla.district_id == District.id).join(Region, District.region_id == Region.id)
    if q:
        query = query.where(Mahalla.name.icontains(q, autoescape=True))
    rows = await db.execute(query.order_by(Region.name, District.name, Mahalla.name).limit(500))
    return [MahallaOut(id=i, region=r, district=d, name=m) for i, r, d, m in rows]


@router.get("/rules/current")
async def rules(db: DB) -> dict[str, Any]:
    """Mobil ilova oflayn baholash uchun shu to'plamni yuklab oladi."""
    return (await current_rules(db)).payload


@router.get("/disclaimer")
async def disclaimer() -> DisclaimerOut:
    return DisclaimerOut(version=get_settings().disclaimer_version, text=DISCLAIMER)
