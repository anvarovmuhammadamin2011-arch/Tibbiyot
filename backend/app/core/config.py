from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_SECRET = "dev-only-secret-change-me-0123456789abcdef"


def _default_shared_dir() -> Path:
    return Path(__file__).resolve().parents[3] / "shared"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=("../.env", ".env"), extra="ignore")

    app_env: Literal["dev", "prod"] = "dev"
    database_url: str = "postgresql+asyncpg://soglom:soglom@localhost:5432/soglom"
    redis_url: str = "redis://localhost:6379/0"
    secret_key: str = DEV_SECRET
    shared_dir: Path = _default_shared_dir()

    sms_provider: Literal["dev"] = "dev"

    access_token_minutes: int = 15
    refresh_token_days: int = 30
    otp_ttl_seconds: int = 120
    otp_max_attempts: int = 3
    otp_resend_seconds: int = 60
    otp_phone_hourly_limit: int = 5
    otp_phone_daily_limit: int = 10
    otp_ip_hourly_limit: int = 30

    disclaimer_version: str = "1.0"

    @model_validator(mode="after")
    def _check_secrets(self) -> "Settings":
        if len(self.secret_key) < 32:
            raise ValueError("SECRET_KEY kamida 32 belgi bo'lishi kerak")
        if self.app_env == "prod":
            problems = []
            if self.secret_key == DEV_SECRET:
                problems.append("SECRET_KEY")
            if self.sms_provider == "dev":
                problems.append("SMS_PROVIDER")
            if problems:
                raise ValueError(f"prod muhitida dev qiymatlar taqiqlangan: {', '.join(problems)}")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
