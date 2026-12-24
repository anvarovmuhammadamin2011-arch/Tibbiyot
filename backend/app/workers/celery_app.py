import asyncio

from celery import Celery
from celery.schedules import crontab
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

from app.core.config import get_settings
from app.services.cleanup import cleanup_expired

celery_app = Celery("soglom", broker=get_settings().redis_url)
celery_app.conf.update(
    timezone="Asia/Tashkent",
    task_ignore_result=True,
    beat_schedule={"cleanup-expired": {"task": "cleanup_expired", "schedule": crontab(minute=15)}},
)


async def _cleanup() -> dict[str, int]:
    # Har vazifa yangi event loop'da ishlaydi, shuning uchun umumiy engine ishlatilmaydi.
    engine = create_async_engine(get_settings().database_url)
    try:
        async with AsyncSession(engine) as db:
            return await cleanup_expired(db)
    finally:
        await engine.dispose()


@celery_app.task(name="cleanup_expired")
def cleanup_expired_task() -> dict[str, int]:
    return asyncio.run(_cleanup())
