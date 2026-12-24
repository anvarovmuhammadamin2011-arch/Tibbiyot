import uuid
from datetime import date, datetime, time
from decimal import Decimal
from typing import Any

from sqlalchemy import BigInteger, CheckConstraint, ForeignKey, Identity, Index, Numeric, String, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, Synced


def _one_of(column: str, *values: str) -> CheckConstraint:
    options = ", ".join(f"'{v}'" for v in values)
    return CheckConstraint(f"{column} IN ({options})", name=column)


class Region(Base):
    __tablename__ = "regions"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True)


class District(Base):
    __tablename__ = "districts"
    __table_args__ = (UniqueConstraint("region_id", "name"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    region_id: Mapped[int] = mapped_column(ForeignKey("regions.id"))
    name: Mapped[str] = mapped_column(String(120))


class Mahalla(Base):
    __tablename__ = "mahallas"
    __table_args__ = (UniqueConstraint("district_id", "name"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    district_id: Mapped[int] = mapped_column(ForeignKey("districts.id"))
    name: Mapped[str] = mapped_column(String(160))


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        _one_of("gender", "male", "female"),
        _one_of("language", "uz_Cyrl", "uz_Latn", "ru"),
    )
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    phone_number: Mapped[str] = mapped_column(String(16), unique=True)
    full_name: Mapped[str | None] = mapped_column(String(120))
    birth_year: Mapped[int | None]
    gender: Mapped[str | None] = mapped_column(String(8))
    height_cm: Mapped[Decimal | None] = mapped_column(Numeric(5, 1))
    weight_kg: Mapped[Decimal | None] = mapped_column(Numeric(5, 1))
    waist_cm: Mapped[Decimal | None] = mapped_column(Numeric(5, 1))
    family_diabetes_history: Mapped[bool | None]
    family_hypertension_history: Mapped[bool | None]
    is_pregnant: Mapped[bool] = mapped_column(default=False)
    water_limit_ml: Mapped[int | None]
    water_goal_ml: Mapped[int | None]
    language: Mapped[str] = mapped_column(String(8), default="uz_Cyrl")
    mahalla_id: Mapped[int | None] = mapped_column(ForeignKey("mahallas.id"))
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())


class OtpChallenge(Base):
    __tablename__ = "otp_challenges"
    __table_args__ = (Index(None, "phone_hash", "created_at"), Index(None, "ip_hash", "created_at"))
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    phone_hash: Mapped[str] = mapped_column(String(64))
    ip_hash: Mapped[str] = mapped_column(String(64))
    purpose: Mapped[str] = mapped_column(String(16))
    code_hash: Mapped[str] = mapped_column(String(64))
    attempts: Mapped[int] = mapped_column(default=0)
    created_at: Mapped[datetime]
    expires_at: Mapped[datetime]
    used_at: Mapped[datetime | None]


class RefreshToken(Base):
    """session_id bitta kirish seansining barcha almashtirilgan tokenlarini bog'laydi."""

    __tablename__ = "refresh_tokens"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    session_id: Mapped[uuid.UUID] = mapped_column(index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    created_at: Mapped[datetime]
    expires_at: Mapped[datetime]
    rotated_at: Mapped[datetime | None]
    revoked_at: Mapped[datetime | None]


class Consent(Base):
    __tablename__ = "consents"
    __table_args__ = (
        _one_of("kind", "disclaimer", "medical_data", "family", "mahalla_stats", "cloud_vision"),
        Index("uq_consents_active", "user_id", "kind", unique=True, postgresql_where="revoked_at IS NULL"),
    )
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(24))
    version: Mapped[str] = mapped_column(String(16))
    granted_at: Mapped[datetime]
    revoked_at: Mapped[datetime | None]


class MedicalRules(Base):
    __tablename__ = "medical_rules"
    __table_args__ = (
        _one_of("status", "draft", "active", "retired"),
        Index("uq_medical_rules_one_active", "status", unique=True, postgresql_where="status = 'active'"),
    )
    version: Mapped[str] = mapped_column(String(16), primary_key=True)
    status: Mapped[str] = mapped_column(String(8), default="draft")
    payload: Mapped[dict[str, Any]] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())


class HealthMetric(Synced, Base):
    __tablename__ = "health_metrics"
    __table_args__ = (
        _one_of("metric_type", "glucose", "bp", "weight", "waist"),
        _one_of("traffic_status", "green", "yellow", "red", "gray"),
        _one_of("source", "manual", "device"),
        Index(None, "user_id", "metric_type", "client_timestamp"),
    )
    metric_type: Mapped[str] = mapped_column(String(8))
    val_primary: Mapped[Decimal] = mapped_column(Numeric(6, 1))
    # bp: pastki bosim; weight: o'lchov paytidagi bo'y (sm), TVI keyin ham o'zgarmasligi uchun
    val_secondary: Mapped[Decimal | None] = mapped_column(Numeric(6, 1))
    pulse: Mapped[int | None]
    meal_context: Mapped[str | None] = mapped_column(String(12))
    note: Mapped[str | None] = mapped_column(String(300))
    traffic_status: Mapped[str] = mapped_column(String(6))
    is_urgent: Mapped[bool]
    message_key: Mapped[str] = mapped_column(String(48))
    rule_version: Mapped[str] = mapped_column(ForeignKey("medical_rules.version"))
    source: Mapped[str] = mapped_column(String(8), default="manual")
    client_timestamp: Mapped[datetime]
    server_synced_at: Mapped[datetime]


class WaterEvent(Synced, Base):
    __tablename__ = "water_events"
    __table_args__ = (CheckConstraint("amount_ml BETWEEN 1 AND 2000", name="amount"),)
    amount_ml: Mapped[int]
    log_date: Mapped[date] = mapped_column(index=True)
    client_timestamp: Mapped[datetime]


class DailyChecklist(Synced, Base):
    """water_glasses bu yerda saqlanmaydi: u water_events dan hisoblanadi."""

    __tablename__ = "daily_checklist"
    __table_args__ = (UniqueConstraint("user_id", "log_date"),)
    log_date: Mapped[date]
    steps_count: Mapped[int | None]
    water_done: Mapped[bool] = mapped_column(default=False)
    vegetables_done: Mapped[bool] = mapped_column(default=False)
    activity_done: Mapped[bool] = mapped_column(default=False)
    hygiene_done: Mapped[bool] = mapped_column(default=False)


class WeeklyHabit(Synced, Base):
    __tablename__ = "weekly_habits"
    __table_args__ = (UniqueConstraint("user_id", "week_start"),)
    week_start: Mapped[date]
    habit_key: Mapped[str] = mapped_column(String(32))
    days: Mapped[dict[str, bool]] = mapped_column(JSONB, default=dict)


class SleepLog(Synced, Base):
    __tablename__ = "sleep_logs"
    __table_args__ = (UniqueConstraint("user_id", "wake_date"),)
    wake_date: Mapped[date]
    bed_time: Mapped[time]
    wake_time: Mapped[time]
    minutes: Mapped[int]


class SymptomSurvey(Synced, Base):
    __tablename__ = "symptom_surveys"
    answers: Mapped[dict[str, str]] = mapped_column(JSONB)
    family_diabetes: Mapped[bool]
    family_hypertension: Mapped[bool]
    traffic_status: Mapped[str] = mapped_column(String(6))
    message_key: Mapped[str] = mapped_column(String(48))
    rule_version: Mapped[str] = mapped_column(ForeignKey("medical_rules.version"))
    client_timestamp: Mapped[datetime]


class SyncChange(Base):
    __tablename__ = "sync_changes"
    __table_args__ = (Index(None, "user_id", "seq"),)
    seq: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    entity: Mapped[str] = mapped_column(String(24))
    entity_id: Mapped[uuid.UUID]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())


class Recipe(Base):
    __tablename__ = "garden_recipes"
    __table_args__ = (
        _one_of("status", "draft", "review", "approved", "published"),
        _one_of("cooking_method", "salad", "dimlama", "steam", "oven"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(48), unique=True)
    title_uz: Mapped[str] = mapped_column(String(160))
    cooking_method: Mapped[str] = mapped_column(String(12))
    ingredients: Mapped[list[dict[str, str]]] = mapped_column(JSONB)
    steps_uz: Mapped[list[str]] = mapped_column(JSONB)
    status: Mapped[str] = mapped_column(String(12), default="draft")
    source: Mapped[str] = mapped_column(String(300))


class MealLog(Synced, Base):
    __tablename__ = "meals_activity_log"
    __table_args__ = (
        _one_of("portion_modifier", "light", "normal", "heavy"),
        _one_of("source", "ai", "manual"),
        Index(None, "user_id", "logged_at"),
    )
    food_id: Mapped[str | None] = mapped_column(String(32))
    food_name: Mapped[str] = mapped_column(String(120))
    portion_unit: Mapped[str] = mapped_column(String(12))
    portion_modifier: Mapped[str] = mapped_column(String(8))
    # Kaloriyasi noma'lum taomda va homiladorlikda baho bo'lmaydi
    calories_kcal: Mapped[Decimal | None] = mapped_column(Numeric(7, 2))
    required_steps: Mapped[int | None]
    walking_minutes: Mapped[int | None]
    source: Mapped[str] = mapped_column(String(8))
    logged_at: Mapped[datetime]


class MealPlan(Synced, Base):
    __tablename__ = "meal_plans"
    __table_args__ = (UniqueConstraint("user_id", "plan_date"),)
    plan_date: Mapped[date]
    slots: Mapped[dict[str, int | None]] = mapped_column(JSONB)


class ShoppingItem(Synced, Base):
    __tablename__ = "shopping_items"
    __table_args__ = (_one_of("source", "manual", "plan"),)
    name: Mapped[str] = mapped_column(String(120))
    amount: Mapped[str | None] = mapped_column(String(300))
    checked: Mapped[bool] = mapped_column(default=False)
    source: Mapped[str] = mapped_column(String(8))


class Medication(Synced, Base):
    __tablename__ = "medications"
    name: Mapped[str] = mapped_column(String(120))
    instructions: Mapped[str | None] = mapped_column(String(500))
    times: Mapped[list[str]] = mapped_column(JSONB)
    enabled: Mapped[bool] = mapped_column(default=True)


class MedicationLog(Synced, Base):
    __tablename__ = "medication_logs"
    medication_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("medications.id", ondelete="CASCADE"))
    scheduled_at: Mapped[datetime]
    taken_at: Mapped[datetime]


class Reminder(Synced, Base):
    __tablename__ = "reminders"
    __table_args__ = (
        UniqueConstraint("user_id", "kind"),
        _one_of("kind", "water", "gym", "sleep", "checkup"),
    )
    kind: Mapped[str] = mapped_column(String(12))
    times: Mapped[list[str]] = mapped_column(JSONB)
    weekdays: Mapped[list[int]] = mapped_column(JSONB)
    enabled: Mapped[bool] = mapped_column(default=True)


class FamilyLink(Base):
    """owner - ma'lumot egasi (ota-ona), viewer - ko'ruvchi. Taklif qabul qilinguncha biri bo'sh turadi."""

    __tablename__ = "family_links"
    __table_args__ = (_one_of("status", "pending", "active", "declined", "revoked"),)
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    owner_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    viewer_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    inviter_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    invitee_hash: Mapped[str] = mapped_column(String(64), index=True)
    relation: Mapped[str] = mapped_column(String(40))
    status: Mapped[str] = mapped_column(String(8), default="pending")
    scopes: Mapped[list[str]] = mapped_column(JSONB, default=list)
    created_at: Mapped[datetime]
    expires_at: Mapped[datetime]
    consented_at: Mapped[datetime | None]
    revoked_at: Mapped[datetime | None]


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (Index(None, "user_id", "created_at"),)
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    family_link_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("family_links.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(24))
    # Tibbiy qiymat yozilmaydi: matn qulf ekranida ko'rinishi mumkin
    measured_at: Mapped[datetime]
    created_at: Mapped[datetime]
    read_at: Mapped[datetime | None]


class ShareLink(Base):
    __tablename__ = "share_links"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    created_at: Mapped[datetime]
    expires_at: Mapped[datetime]
    revoked_at: Mapped[datetime | None]
    last_opened_at: Mapped[datetime | None]
    open_count: Mapped[int] = mapped_column(default=0)
