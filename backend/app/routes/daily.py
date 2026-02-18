"""
Daily content endpoint.
All authenticated users see the same lesson or scenario for the current day.
Selection is deterministic: SHA-256(YYYY-MM-DD) % len(eligible_pool).
XP is awarded once per user per day via user_daily_completions.
"""
import datetime
import hashlib
import zoneinfo

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.activity import upsert_daily_activity
from app.auth import get_current_user
from app.database import get_db
from app.models import DailyContent, Lesson, Scenario, User, UserDailyCompletion
from app.schemas import DailyCompleteResponse, DailyContentOut, LessonOut, ScenarioOut

router = APIRouter(prefix="/daily", tags=["daily"])

ET = zoneinfo.ZoneInfo("America/New_York")
XP_DAILY_COMPLETE = 15


def _today_et() -> datetime.date:
    return datetime.datetime.now(ET).date()


def _select_daily_content(date: datetime.date, db: Session) -> DailyContent:
    """
    Deterministically choose today's content using a hash of the date string.
    Prefers lessons with difficulty 1-3 that have an estimated_time_seconds set.
    Falls back to scenarios if no eligible lessons exist.
    """
    date_str = date.isoformat()
    hash_int = int(hashlib.sha256(date_str.encode()).hexdigest(), 16)

    lessons = (
        db.query(Lesson)
        .filter(
            Lesson.is_active == True,
            Lesson.estimated_time_seconds != None,
            Lesson.difficulty != None,
            Lesson.difficulty <= 3,
        )
        .order_by(Lesson.id)
        .all()
    )

    if lessons:
        chosen = lessons[hash_int % len(lessons)]
        daily = DailyContent(
            date=date,
            content_type="lesson",
            lesson_id=chosen.id,
        )
        db.add(daily)
        db.commit()
        db.refresh(daily)
        return daily

    # Fallback to scenario if no eligible lessons
    scenarios = (
        db.query(Scenario)
        .filter(Scenario.is_active == True)
        .order_by(Scenario.id)
        .all()
    )
    if not scenarios:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="No content available for the daily lesson right now.",
        )

    chosen_scenario = scenarios[hash_int % len(scenarios)]
    daily = DailyContent(
        date=date,
        content_type="scenario",
        scenario_id=chosen_scenario.id,
    )
    db.add(daily)
    db.commit()
    db.refresh(daily)
    return daily


@router.get("", response_model=DailyContentOut)
def get_daily(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Return today's daily content.
    If today's entry does not exist yet it is created on first call (any user triggers it).
    The same content is returned for all users on the same date.
    """
    today = _today_et()

    daily = db.query(DailyContent).filter(DailyContent.date == today).first()
    if not daily:
        daily = _select_daily_content(today, db)

    lesson_out: LessonOut | None = None
    scenario_out: ScenarioOut | None = None
    estimated_time = 300

    if daily.content_type == "lesson" and daily.lesson_id:
        lesson = db.query(Lesson).filter(Lesson.id == daily.lesson_id).first()
        if lesson:
            lesson_out = LessonOut.model_validate(lesson)
            estimated_time = lesson.estimated_time_seconds or 300

    elif daily.content_type == "scenario" and daily.scenario_id:
        scenario = db.query(Scenario).filter(Scenario.id == daily.scenario_id).first()
        if scenario:
            scenario_out = ScenarioOut.model_validate(scenario)
            estimated_time = 120

    completion = (
        db.query(UserDailyCompletion)
        .filter(
            UserDailyCompletion.user_id == current_user.id,
            UserDailyCompletion.date == today,
        )
        .first()
    )

    return DailyContentOut(
        date=today,
        content_type=daily.content_type,
        lesson=lesson_out,
        scenario=scenario_out,
        title="Daily Lesson",
        estimated_time_seconds=estimated_time,
        is_completed=completion is not None,
    )


@router.post("/complete", response_model=DailyCompleteResponse)
def complete_daily(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Mark today's daily content as completed for the authenticated user.
    Awards XP only once per day. Subsequent calls return xp_awarded=0 and
    already_completed=True but do not error — replay is allowed.
    """
    today = _today_et()

    daily = db.query(DailyContent).filter(DailyContent.date == today).first()
    if not daily:
        daily = _select_daily_content(today, db)

    # Idempotent: already completed today
    existing = (
        db.query(UserDailyCompletion)
        .filter(
            UserDailyCompletion.user_id == current_user.id,
            UserDailyCompletion.date == today,
        )
        .first()
    )
    if existing:
        return DailyCompleteResponse(
            xp_awarded=0,
            already_completed=True,
            total_xp=current_user.xp,
        )

    content_id = daily.lesson_id or daily.scenario_id or 0

    completion = UserDailyCompletion(
        user_id=current_user.id,
        date=today,
        content_type=daily.content_type,
        content_id=content_id,
        xp_awarded=XP_DAILY_COMPLETE,
    )
    db.add(completion)

    # Award XP and recalculate level
    current_user.xp += XP_DAILY_COMPLETE
    current_user.level = (current_user.xp // 100) + 1

    # Update streak using same logic as lesson_complete
    yesterday = today - datetime.timedelta(days=1)
    if current_user.last_active_date != today:
        if current_user.last_active_date == yesterday:
            current_user.streak_count += 1
        else:
            current_user.streak_count = 1
        current_user.last_active_date = today

    # Track in daily activity aggregates
    lessons_delta = 1 if daily.content_type == "lesson" else 0
    scenarios_delta = 1 if daily.content_type == "scenario" else 0
    upsert_daily_activity(
        current_user.id,
        db,
        xp_delta=XP_DAILY_COMPLETE,
        lessons_delta=lessons_delta,
        scenarios_delta=scenarios_delta,
    )

    db.commit()
    db.refresh(current_user)

    return DailyCompleteResponse(
        xp_awarded=XP_DAILY_COMPLETE,
        already_completed=False,
        total_xp=current_user.xp,
    )
