import datetime
import zoneinfo

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.activity import upsert_daily_activity
from app.auth import get_current_user
from app.database import get_db
from app.models import Attempt, Lesson, Progress, User
from app.schemas import (
    AttemptCreate,
    AttemptOut,
    LessonCompleteRequest,
    LessonCompleteResponse,
    ProgressOut,
)

router = APIRouter(prefix="/progress", tags=["progress"])

ET = zoneinfo.ZoneInfo("America/New_York")

XP_LESSON_COMPLETE = 10
XP_CORRECT_ANSWER = 2


def _today_et() -> datetime.date:
    return datetime.datetime.now(ET).date()


def _update_streak(user: User) -> None:
    today = _today_et()
    if user.last_active_date == today:
        return
    yesterday = today - datetime.timedelta(days=1)
    if user.last_active_date == yesterday:
        user.streak_count += 1
    else:
        user.streak_count = 1
    user.last_active_date = today


def _recalc_level(user: User) -> None:
    user.level = (user.xp // 100) + 1


@router.post("/attempts", response_model=AttemptOut, status_code=status.HTTP_201_CREATED)
def record_attempt(
    body: AttemptCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    attempt = Attempt(
        user_id=current_user.id,
        lesson_id=body.lesson_id,
        scenario_id=body.scenario_id,
        is_correct=body.is_correct,
        selected_choice_id=body.selected_choice_id,
    )
    db.add(attempt)

    if body.is_correct:
        current_user.xp += XP_CORRECT_ANSWER
        _recalc_level(current_user)
        # Track XP in daily activity
        upsert_daily_activity(current_user.id, db, xp_delta=XP_CORRECT_ANSWER)

    db.commit()
    db.refresh(attempt)
    return attempt


@router.post("/lesson-complete", response_model=LessonCompleteResponse)
def lesson_complete(
    body: LessonCompleteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lesson = db.query(Lesson).filter(Lesson.id == body.lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    existing = (
        db.query(Progress)
        .filter(Progress.user_id == current_user.id, Progress.lesson_id == body.lesson_id)
        .first()
    )

    xp_earned = 0

    if existing and existing.status == "completed":
        # Already completed — no additional XP, just update streak
        _update_streak(current_user)
        db.commit()
        db.refresh(current_user)
        return LessonCompleteResponse(
            xp_earned=0,
            total_xp=current_user.xp,
            level=current_user.level,
            streak_count=current_user.streak_count,
        )

    xp_earned = XP_LESSON_COMPLETE
    current_user.xp += xp_earned
    _recalc_level(current_user)
    _update_streak(current_user)

    now = datetime.datetime.now(datetime.timezone.utc)

    if existing:
        existing.status = "completed"
        existing.completed_at = now
        existing.attempts_count += 1
    else:
        progress = Progress(
            user_id=current_user.id,
            lesson_id=body.lesson_id,
            status="completed",
            completed_at=now,
            attempts_count=1,
            best_score=0,
        )
        db.add(progress)

    # Record lesson completion in daily activity
    upsert_daily_activity(current_user.id, db, xp_delta=xp_earned, lessons_delta=1)

    db.commit()
    db.refresh(current_user)
    return LessonCompleteResponse(
        xp_earned=xp_earned,
        total_xp=current_user.xp,
        level=current_user.level,
        streak_count=current_user.streak_count,
    )


@router.get("/lessons", response_model=list[ProgressOut])
def list_progress(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Progress)
        .filter(Progress.user_id == current_user.id, Progress.status == "completed")
        .all()
    )
    return rows
