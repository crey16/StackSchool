"""
Personalization endpoint — deterministic, rule-based (no AI).

GET /recommendations/next
  - Identifies the user's weakest skill tag (min 5 attempts).
  - If an uncompleted lesson targets that skill, returns it.
  - Otherwise returns a scenario recommendation with filters.
  - New users get the first uncompleted lesson in the Foundations module.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Lesson, Progress, SkillStats, User
from app.schemas import LessonOut, NextRecommendationOut

router = APIRouter(prefix="/recommendations", tags=["recommendations"])

_MIN_ATTEMPTS = 5
_ACCURACY_LOW = 0.40
_ACCURACY_HIGH = 0.75


def _difficulty_for_accuracy(accuracy: float) -> int:
    if accuracy < _ACCURACY_LOW:
        return 1
    if accuracy < _ACCURACY_HIGH:
        return 2
    return 3


@router.get("/next", response_model=NextRecommendationOut)
def get_next_recommendation(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # 1. Completed lesson IDs
    completed_rows = (
        db.query(Progress.lesson_id)
        .filter(
            Progress.user_id == current_user.id,
            Progress.status == "completed",
        )
        .all()
    )
    completed_ids = {row[0] for row in completed_rows}

    # 2. Skill stats with enough data
    stats = (
        db.query(SkillStats)
        .filter(
            SkillStats.user_id == current_user.id,
            SkillStats.total_attempts >= _MIN_ATTEMPTS,
        )
        .all()
    )

    # 3. Find weakest skill
    weakest_skill: str | None = None
    rec_difficulty: int = 2

    if stats:
        weakest = min(
            stats,
            key=lambda s: s.correct_attempts / s.total_attempts if s.total_attempts > 0 else 1.0,
        )
        accuracy = weakest.correct_attempts / weakest.total_attempts
        weakest_skill = weakest.skill_tag
        rec_difficulty = _difficulty_for_accuracy(accuracy)

    # 4. If we have a target skill, look for an uncompleted lesson
    if weakest_skill:
        lessons = (
            db.query(Lesson)
            .filter(Lesson.is_active == True)
            .order_by(Lesson.module_id, Lesson.order_index)
            .all()
        )
        for lesson in lessons:
            if lesson.id in completed_ids:
                continue
            skill_tags = (
                lesson.content_json.get("skill_tags", [])
                if lesson.content_json
                else []
            )
            if weakest_skill in skill_tags:
                return NextRecommendationOut(
                    type="lesson",
                    lesson_id=lesson.id,
                    lesson=LessonOut.model_validate(lesson),
                    scenario_filters=None,
                    reason=f"Your {weakest_skill.replace('_', ' ')} needs more practice",
                    skill_tag=weakest_skill,
                    difficulty=None,
                )

        # No uncompleted lesson for this skill — recommend a scenario
        return NextRecommendationOut(
            type="scenario",
            lesson_id=None,
            lesson=None,
            scenario_filters={
                "module_id": None,
                "difficulty": rec_difficulty,
                "skill_tag": weakest_skill,
            },
            reason=f"Drill your {weakest_skill.replace('_', ' ')} with a practice hand",
            skill_tag=weakest_skill,
            difficulty=rec_difficulty,
        )

    # 5. New user: recommend first uncompleted lesson
    first_lesson = (
        db.query(Lesson)
        .filter(Lesson.is_active == True)
        .order_by(Lesson.module_id, Lesson.order_index)
        .first()
    )
    if first_lesson and first_lesson.id not in completed_ids:
        return NextRecommendationOut(
            type="lesson",
            lesson_id=first_lesson.id,
            lesson=LessonOut.model_validate(first_lesson),
            scenario_filters=None,
            reason="Start here — build your poker foundation",
            skill_tag=None,
            difficulty=None,
        )

    # 6. Fallback: recommend a difficulty-2 scenario
    return NextRecommendationOut(
        type="scenario",
        lesson_id=None,
        lesson=None,
        scenario_filters={"module_id": None, "difficulty": 2, "skill_tag": None},
        reason="Keep sharpening your skills with a practice hand",
        skill_tag=None,
        difficulty=2,
    )
