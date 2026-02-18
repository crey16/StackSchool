import datetime
import zoneinfo

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.activity import upsert_daily_activity
from app.auth import get_current_user
from app.database import get_db
from app.models import Attempt, Scenario, SkillStats, User
from app.schemas import (
    ScenarioOut,
    ScenarioRecommendationOut,
    ScenarioSubmitRequest,
    ScenarioSubmitResponse,
    SkillStatsOut,
)

router = APIRouter(prefix="/scenarios", tags=["scenarios"])

ET = zoneinfo.ZoneInfo("America/New_York")

XP_CORRECT = 5
XP_ACCEPTABLE = 2

# Adaptive engine thresholds
_MIN_ATTEMPTS = 5
_ACCURACY_HIGH = 0.75   # above this → increase difficulty
_ACCURACY_LOW = 0.40    # below this → stay at difficulty 1
_RECENT_LOOKBACK = 5    # avoid repeating last N scenario IDs


def _recalc_level(user: User) -> None:
    user.level = (user.xp // 100) + 1


def _update_streak(user: User) -> None:
    today = datetime.datetime.now(ET).date()
    if user.last_active_date == today:
        return
    yesterday = today - datetime.timedelta(days=1)
    if user.last_active_date == yesterday:
        user.streak_count += 1
    else:
        user.streak_count = 1
    user.last_active_date = today


def _get_recent_scenario_ids(user_id: int, db: Session) -> list[int]:
    rows = (
        db.query(Attempt.scenario_id)
        .filter(
            Attempt.user_id == user_id,
            Attempt.scenario_id.isnot(None),
        )
        .order_by(Attempt.created_at.desc())
        .limit(_RECENT_LOOKBACK)
        .all()
    )
    return [row[0] for row in rows]


def _pick_scenario(
    db: Session,
    module_id: int | None,
    difficulty: int,
    skill_tag: str | None,
    exclude_ids: list[int],
) -> Scenario | None:
    """
    Try to find a scenario matching skill_tag + difficulty, excluding recently seen.
    Falls back progressively: skill only → difficulty only → any → include recent.
    """
    base = db.query(Scenario).filter(Scenario.is_active == True)
    if module_id is not None:
        base = base.filter(Scenario.module_id == module_id)

    if exclude_ids:
        base_excl = base.filter(Scenario.id.notin_(exclude_ids))
    else:
        base_excl = base

    # 1. Exact match: skill_tag + difficulty
    if skill_tag:
        q = base_excl.filter(
            Scenario.skill_tag == skill_tag,
            Scenario.difficulty == difficulty,
        )
        scenario = q.order_by(func.random()).first()
        if scenario:
            return scenario

        # 2. Same skill, any difficulty
        q = base_excl.filter(Scenario.skill_tag == skill_tag)
        scenario = q.order_by(func.random()).first()
        if scenario:
            return scenario

    # 3. Any scenario matching difficulty
    q = base_excl.filter(Scenario.difficulty == difficulty)
    scenario = q.order_by(func.random()).first()
    if scenario:
        return scenario

    # 4. Any scenario (still excluding recent)
    scenario = base_excl.order_by(func.random()).first()
    if scenario:
        return scenario

    # 5. Full fallback: ignore recent exclusion
    scenario = base.order_by(func.random()).first()
    return scenario


def _adaptive_params(user_id: int, db: Session) -> tuple[str | None, int]:
    """
    Return (target_skill_tag, target_difficulty) based on user's weakest skill.
    Defaults to (None, 1) when insufficient data.
    """
    stats = (
        db.query(SkillStats)
        .filter(
            SkillStats.user_id == user_id,
            SkillStats.total_attempts >= _MIN_ATTEMPTS,
        )
        .all()
    )

    if not stats:
        return None, 1

    weakest = min(stats, key=lambda s: s.correct_attempts / s.total_attempts)
    accuracy = weakest.correct_attempts / weakest.total_attempts

    if accuracy > _ACCURACY_HIGH:
        difficulty = 2
    else:
        difficulty = 1

    return weakest.skill_tag, difficulty


@router.get("/recommendation", response_model=ScenarioRecommendationOut)
def get_recommendation(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stats = (
        db.query(SkillStats)
        .filter(
            SkillStats.user_id == current_user.id,
            SkillStats.total_attempts >= _MIN_ATTEMPTS,
        )
        .all()
    )

    if not stats:
        return ScenarioRecommendationOut(
            recommended_skill_tag=None,
            recommended_difficulty=1,
            reason="Getting started - play a few hands to unlock personalized training",
        )

    weakest = min(stats, key=lambda s: s.correct_attempts / s.total_attempts)
    accuracy = weakest.correct_attempts / weakest.total_attempts
    pct = int(accuracy * 100)

    if accuracy > _ACCURACY_HIGH:
        difficulty = 2
        reason = f"Strong at {weakest.skill_tag} ({pct}% accuracy) - moving to harder scenarios"
    elif accuracy < _ACCURACY_LOW:
        difficulty = 1
        reason = f"Building {weakest.skill_tag} fundamentals ({pct}% accuracy)"
    else:
        difficulty = 1
        reason = f"Practicing {weakest.skill_tag} ({pct}% accuracy)"

    return ScenarioRecommendationOut(
        recommended_skill_tag=weakest.skill_tag,
        recommended_difficulty=difficulty,
        reason=reason,
    )


@router.get("/random", response_model=ScenarioOut)
def get_random_scenario(
    module_id: int | None = Query(default=None),
    difficulty: int | None = Query(default=None),
    skill_tag: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exclude_ids = _get_recent_scenario_ids(current_user.id, db)

    if difficulty is not None or skill_tag is not None:
        # Explicit params requested — use them directly
        target_difficulty = difficulty if difficulty is not None else 1
        scenario = _pick_scenario(db, module_id, target_difficulty, skill_tag, exclude_ids)
    else:
        # Adaptive selection
        adaptive_skill_tag, target_difficulty = _adaptive_params(current_user.id, db)
        scenario = _pick_scenario(db, module_id, target_difficulty, adaptive_skill_tag, exclude_ids)

    if not scenario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No matching scenario found.",
        )
    return scenario


@router.post("/submit", response_model=ScenarioSubmitResponse)
def submit_scenario(
    body: ScenarioSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scenario = db.query(Scenario).filter(Scenario.id == body.scenario_id).first()
    if not scenario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scenario not found.",
        )

    sj = scenario.scenario_json
    evaluation = sj.get("evaluation", {})
    correct_choice_id = evaluation.get("correct_choice_id", "")
    acceptable_choice_ids = evaluation.get("acceptable_choice_ids", [])

    is_correct = body.selected_choice_id == correct_choice_id
    is_acceptable = body.selected_choice_id in acceptable_choice_ids

    xp_awarded = 0
    if is_correct:
        xp_awarded = XP_CORRECT
    elif is_acceptable:
        xp_awarded = XP_ACCEPTABLE

    # XP exploit protection: only award XP on first attempt per scenario per day (ET)
    today_et = datetime.datetime.now(ET).date()
    today_start_et = datetime.datetime.combine(today_et, datetime.time.min).replace(
        tzinfo=ET
    )
    today_start_utc = today_start_et.astimezone(datetime.timezone.utc)

    prior_today = (
        db.query(Attempt)
        .filter(
            Attempt.user_id == current_user.id,
            Attempt.scenario_id == body.scenario_id,
            Attempt.created_at >= today_start_utc,
        )
        .first()
    )
    if prior_today:
        xp_awarded = 0

    # Award XP
    if xp_awarded > 0:
        current_user.xp += xp_awarded
        _recalc_level(current_user)

    # Update streak
    _update_streak(current_user)

    # Record attempt
    attempt = Attempt(
        user_id=current_user.id,
        lesson_id=None,
        scenario_id=body.scenario_id,
        is_correct=is_correct or is_acceptable,
        selected_choice_id=body.selected_choice_id,
    )
    db.add(attempt)

    # Update skill stats
    skill_tag = scenario.skill_tag
    skill_stat = (
        db.query(SkillStats)
        .filter(
            SkillStats.user_id == current_user.id,
            SkillStats.skill_tag == skill_tag,
        )
        .first()
    )
    if skill_stat:
        skill_stat.total_attempts += 1
        if is_correct or is_acceptable:
            skill_stat.correct_attempts += 1
    else:
        skill_stat = SkillStats(
            user_id=current_user.id,
            skill_tag=skill_tag,
            total_attempts=1,
            correct_attempts=1 if (is_correct or is_acceptable) else 0,
        )
        db.add(skill_stat)

    # Record scenario in daily activity
    upsert_daily_activity(current_user.id, db, xp_delta=xp_awarded, scenarios_delta=1)

    db.commit()

    return ScenarioSubmitResponse(
        is_correct=is_correct,
        xp_awarded=xp_awarded,
        correct_choice_id=correct_choice_id,
        explanation=sj.get("explanation", ""),
        rule_of_thumb=sj.get("rule_of_thumb", ""),
    )


@router.get("/skill-stats", response_model=list[SkillStatsOut])
def get_skill_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(SkillStats)
        .filter(SkillStats.user_id == current_user.id)
        .order_by(SkillStats.skill_tag)
        .all()
    )
    return rows
