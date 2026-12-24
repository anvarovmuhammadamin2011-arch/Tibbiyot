import logging
import time
import uuid

from fastapi import APIRouter, FastAPI, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import text

from app.api import auth, care, health_data, me, reference, sharing, sync
from app.core.config import get_settings
from app.core.db import get_engine
from app.core.errors import install_error_handlers

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("app.request")

app = FastAPI(title="Соғлом ҳаёт 30+ API", version="0.1.0")
install_error_handlers(app)

v1 = APIRouter(prefix="/api/v1")
for module in (auth, me, sync, health_data, care, sharing, reference):
    v1.include_router(module.router)
app.include_router(v1)


class HealthOut(BaseModel):
    status: str
    database: str
    environment: str


@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Faqat marshrut shabloni yoziladi: ID, telefon, token va tibbiy qiymat logga tushmaydi."""
    started, request_id = time.perf_counter(), uuid.uuid4().hex[:12]
    response = await call_next(request)
    route = getattr(request.scope.get("route"), "path", "-")
    elapsed = (time.perf_counter() - started) * 1000
    log.info("%s %s %s %.0fms id=%s", request.method, route, response.status_code, elapsed, request_id)
    response.headers["X-Request-ID"] = request_id
    return response


@app.get("/health", tags=["health"], responses={503: {"model": HealthOut}})
async def health() -> HealthOut:
    env = get_settings().app_env
    try:
        async with get_engine().connect() as connection:
            await connection.execute(text("SELECT 1"))
    except Exception:
        return JSONResponse(HealthOut(status="error", database="down", environment=env).model_dump(), 503)
    return HealthOut(status="ok", database="up", environment=env)
