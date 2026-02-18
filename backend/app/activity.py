"""
Shared helper for upserting the user_daily_activity row.
Called from progress.py (lesson complete, attempt) and scenarios.py (submit).
"""
import datetime
import zoneinfo

from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from app.models import UserDailyActivity

ET = zoneinfo.ZoneInfo("America/New_York")


def upsert_daily_activity(
    user_id: int,
    db: Session,
    xp_delta: int = 0,
    lessons_delta: int = 0,
    scenarios_delta: int = 0,
) -> None:
    """
    Atomically insert or increment the user's daily activity row for today (ET).
    Safe to call multiple times per request — uses PostgreSQL ON CONFLICT DO UPDATE.
    """
    today = datetime.datetime.now(ET).date()
    now_utc = datetime.datetime.now(datetime.timezone.utc)

    stmt = (
        pg_insert(UserDailyActivity)
        .values(
            user_id=user_id,
            date=today,
            xp_earned=xp_delta,
            lessons_completed=lessons_delta,
            scenarios_completed=scenarios_delta,
            created_at=now_utc,
        )
        .on_conflict_do_update(
            constraint="uq_user_daily_activity",
            set_={
                "xp_earned": UserDailyActivity.xp_earned + xp_delta,
                "lessons_completed": UserDailyActivity.lessons_completed + lessons_delta,
                "scenarios_completed": UserDailyActivity.scenarios_completed + scenarios_delta,
            },
        )
    )
    db.execute(stmt)
