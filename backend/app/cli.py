"""python -m app.cli seed | import-mahallas FILE.csv | seed-demo | openapi FILE.json"""

import argparse
import asyncio
import csv
import json
import uuid
from datetime import timedelta
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.db import get_engine, get_sessionmaker
from app.core.security import utcnow
from app.domain.calc import LOCAL_TZ
from app.models import Consent, District, HealthMetric, Mahalla, Region, User
from app.services import care, records  # noqa: F401  care ovqat yozuvini ro'yxatga qo'shadi
from app.services.content import load_recipe_drafts
from app.services.rules import load_rule_files

# 00 bilan boshlanadigan kod O'zbekistonda operatorga berilmagan: haqiqiy odamga SMS ketmaydi.
DEMO_PHONE = "+998000000001"


async def _get_or_add(db: AsyncSession, model, **fields):
    row = await db.scalar(select(model).filter_by(**fields))
    if row is None:
        row = model(**fields)
        db.add(row)
        await db.flush()
    return row


async def import_mahallas(db: AsyncSession, path: Path) -> int:
    count = 0
    with path.open(encoding="utf-8-sig", newline="") as handle:
        for line in csv.DictReader(handle):
            region = await _get_or_add(db, Region, name=line["region"].strip())
            district = await _get_or_add(db, District, region_id=region.id, name=line["district"].strip())
            await _get_or_add(db, Mahalla, district_id=district.id, name=line["mahalla"].strip())
            count += 1
    await db.commit()
    return count


async def seed_demo(db: AsyncSession) -> None:
    settings = get_settings()
    if settings.app_env != "dev":
        raise SystemExit("Demo ma'lumot faqat dev muhitida kiritiladi")
    await import_mahallas(db, settings.shared_dir / "geo" / "dev_mahallas.csv")
    user = await db.scalar(select(User).where(User.phone_number == DEMO_PHONE))
    if user is None:
        user = await _demo_user(db)
    await _demo_records(db, user)
    await db.commit()


async def _demo_user(db: AsyncSession) -> User:
    mahalla_id = await db.scalar(select(Mahalla.id).where(Mahalla.name == "Чинобод"))
    user = User(
        phone_number=DEMO_PHONE,
        full_name="Дилором Каримова",
        birth_year=1981,
        gender="female",
        height_cm=165,
        weight_kg=70,
        waist_cm=82,
        mahalla_id=mahalla_id,
    )
    db.add(user)
    await db.flush()
    for kind in ("disclaimer", "medical_data"):
        version = get_settings().disclaimer_version
        db.add(Consent(user_id=user.id, kind=kind, version=version, granted_at=utcnow()))
    await db.flush()
    return user


async def _demo_records(db: AsyncSession, user: User) -> None:
    """30 kunlik namuna. ID'lar doimiy: qayta ishga tushirish yozuvlarni ko'paytirmaydi."""

    def row_id(name: str) -> uuid.UUID:
        return uuid.uuid5(user.id, f"demo:{name}")

    if await db.get(HealthMetric, row_id("glucose:0")):
        return
    morning = utcnow().astimezone(LOCAL_TZ).replace(hour=7, minute=30, second=0, microsecond=0) - timedelta(days=1)
    await records.lock_user(db, user)

    async def add(entity: str, name: str, **data) -> None:
        schema = records.ENTITIES[entity].schema
        await records.upsert(db, user, entity, row_id(name), schema.model_validate(data))

    for i, value in enumerate(("5.6", "5.8", "6.1", "5.7", "6.4", "5.9", "7.1", "6.2", "5.8", "5.5")):
        when = morning - timedelta(days=27 - 3 * i)
        await add(
            "metric",
            f"glucose:{i}",
            metric_type="glucose",
            val_primary=value,
            meal_context="fasting",
            client_timestamp=when,
        )
    for i, (high, low) in enumerate(((128, 82), (134, 86), (126, 80), (142, 88), (131, 84), (124, 79))):
        when = morning - timedelta(days=25 - 5 * i, minutes=-10)
        await add(
            "metric",
            f"bp:{i}",
            metric_type="bp",
            val_primary=high,
            val_secondary=low,
            pulse=70 + i,
            client_timestamp=when,
        )
    for i, value in enumerate(("71.2", "70.8", "70.5", "70.0")):
        when = morning - timedelta(days=21 - 7 * i, minutes=-20)
        await add("metric", f"weight:{i}", metric_type="weight", val_primary=value, client_timestamp=when)
    await add("metric", "waist:0", metric_type="waist", val_primary="82", client_timestamp=morning)
    for i in range(5):
        await add("water", f"water:{i}", client_timestamp=morning + timedelta(hours=2 * i))
    await add("meal", "meal:0", food_id="palov", portion_modifier="light", logged_at=morning + timedelta(hours=6))
    await add("checklist", "day:0", log_date=morning.date(), water_done=True, vegetables_done=True)
    await add("sleep", "sleep:0", wake_date=morning.date(), bed_time="22:45", wake_time="06:05")


async def run(args: argparse.Namespace) -> None:
    async with get_sessionmaker()() as db:
        if args.command == "seed":
            await load_rule_files(db)
            await load_recipe_drafts(db)
        elif args.command == "import-mahallas":
            print(await import_mahallas(db, args.file), "qator o'qildi")
        elif args.command == "seed-demo":
            await seed_demo(db)
            print("Demo telefon:", DEMO_PHONE)
    await get_engine().dispose()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("seed")
    commands.add_parser("seed-demo")
    for name in ("import-mahallas", "openapi"):
        commands.add_parser(name).add_argument("file", type=Path)
    args = parser.parse_args()
    if args.command == "openapi":
        from app.main import app

        args.file.write_text(json.dumps(app.openapi(), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        return
    asyncio.run(run(args))


if __name__ == "__main__":
    main()
