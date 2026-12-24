import asyncio
import os
import subprocess
import sys
import uuid
from datetime import UTC, datetime
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

_server = None


def pytest_configure(config):
    """CI'da TEST_DATABASE_URL beriladi, lokalda o'rnatilgan pgserver ishlatiladi."""
    global _server
    url = os.environ.get("TEST_DATABASE_URL")
    if not url:
        import localpg

        _server, url = localpg.start(BACKEND / ".pgdata", os.environ.get("TEST_DB_NAME", "soglom_test"))
    assert "test" in url.rsplit("/", 1)[-1], "testlar faqat *test* bazasida ishlaydi"
    os.environ |= {"DATABASE_URL": url, "APP_ENV": "dev"}


@pytest.fixture(scope="session")
async def database():
    from sqlalchemy import text

    from app.core.db import get_engine

    async with get_engine().begin() as connection:
        await connection.execute(text("DROP SCHEMA public CASCADE"))
        await connection.execute(text("CREATE SCHEMA public"))
        name = get_engine().url.database
        await connection.execute(text(f'ALTER DATABASE "{name}" SET synchronous_commit = off'))
    env = os.environ | {"PYTHONUTF8": "1"}
    for command in (["upgrade", "head"], ["check"]):
        arguments = [sys.executable, "-m", "alembic", *command]
        await asyncio.to_thread(subprocess.run, arguments, cwd=BACKEND, env=env, check=True)
    yield
    await get_engine().dispose()


class FakeSms:
    def __init__(self):
        self.codes: dict[str, str] = {}
        self.count = 0

    async def send_otp(self, phone, code):
        self.codes[phone] = code
        self.count += 1


@pytest.fixture
async def db(database):
    from app.core.db import get_engine, get_sessionmaker
    from app.models.base import Base
    from app.services.content import load_recipe_drafts
    from app.services.rules import load_rule_files

    # DELETE bir necha qatorli jadvallarda TRUNCATE'dan ancha tez: har indeks uchun yangi fayl ochilmaydi
    async with get_engine().begin() as connection:
        for table in reversed(Base.metadata.sorted_tables):
            if table.name != "garden_recipes":
                await connection.execute(table.delete())
    async with get_sessionmaker()() as session:
        await load_rule_files(session)
        await load_recipe_drafts(session)
        yield session


@pytest.fixture
def sms():
    return FakeSms()


@pytest.fixture
async def api(db, sms):
    import httpx

    from app.adapters.sms import get_sms_sender
    from app.main import app

    app.dependency_overrides[get_sms_sender] = lambda: sms
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test/api/v1") as client:
        yield client
    app.dependency_overrides.clear()


@pytest.fixture
def login(api, sms, db):
    """Yangi foydalanuvchi ochadi va rozilik beradi; so'rov sarlavhasini qaytaradi."""

    async def _login(phone="+998901234567", consent=True, **profile):
        assert (await api.post("/auth/otp/request", json={"phone": phone})).status_code == 202
        reply = await api.post("/auth/otp/verify", json={"phone": phone, "code": sms.codes[phone]})
        headers = {"Authorization": f"Bearer {reply.json()['access_token']}"}
        if consent:
            for kind in ("disclaimer", "medical_data"):
                body = {"kind": kind, "version": "1.0"}
                assert (await api.post("/me/consents", json=body, headers=headers)).status_code == 201
        if profile:
            assert (await api.patch("/me", json=profile, headers=headers)).status_code == 200
        return headers

    return _login


@pytest.fixture
def new_id():
    return lambda: str(uuid.uuid4())


@pytest.fixture
def now():
    return datetime.now(UTC).isoformat()
