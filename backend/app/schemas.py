import datetime
from typing import Any

from pydantic import BaseModel, EmailStr, model_validator


# ---------------------------------------------------------------------------
# Auth schemas (Phase 1)
# ---------------------------------------------------------------------------

class UserRegister(BaseModel):
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


class UserOut(BaseModel):
    id: int
    email: str
    xp: int
    level: int
    streak_count: int
    last_active_date: datetime.date | None
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Content schemas (Phase 2)
# ---------------------------------------------------------------------------

class ModuleOut(BaseModel):
    id: int
    title: str
    description: str
    order_index: int
    is_active: bool
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


class LessonOut(BaseModel):
    id: int
    module_id: int
    lesson_type: str
    title: str
    order_index: int
    content_json: dict[str, Any]
    estimated_time_seconds: int | None = None
    difficulty: int | None = None
    version: int
    is_active: bool
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


class ScenarioOut(BaseModel):
    id: int
    module_id: int
    skill_tag: str
    difficulty: int
    scenario_json: dict[str, Any]
    version: int
    is_active: bool
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


class ContentVersion(BaseModel):
    content_version: int


# ---------------------------------------------------------------------------
# Progress schemas (Phase 4)
# ---------------------------------------------------------------------------

class AttemptCreate(BaseModel):
    lesson_id: int | None = None
    scenario_id: int | None = None
    is_correct: bool
    selected_choice_id: str


class AttemptOut(BaseModel):
    id: int
    lesson_id: int | None
    scenario_id: int | None
    is_correct: bool
    selected_choice_id: str
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


class LessonCompleteRequest(BaseModel):
    lesson_id: int


class LessonCompleteResponse(BaseModel):
    xp_earned: int
    total_xp: int
    level: int
    streak_count: int


class ProgressOut(BaseModel):
    lesson_id: int
    status: str
    completed_at: datetime.datetime | None

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Scenario schemas (Phase 5)
# ---------------------------------------------------------------------------

class ScenarioSubmitRequest(BaseModel):
    scenario_id: int
    selected_choice_id: str


class ScenarioSubmitResponse(BaseModel):
    is_correct: bool
    xp_awarded: int
    correct_choice_id: str
    explanation: str
    rule_of_thumb: str


class SkillStatsOut(BaseModel):
    skill_tag: str
    total_attempts: int
    correct_attempts: int

    model_config = {"from_attributes": True}


class ScenarioRecommendationOut(BaseModel):
    recommended_skill_tag: str | None
    recommended_difficulty: int
    reason: str


# ---------------------------------------------------------------------------
# Next Recommendation (Phase 7)
# ---------------------------------------------------------------------------

class NextRecommendationOut(BaseModel):
    type: str  # "lesson" | "scenario"
    lesson_id: int | None = None
    lesson: LessonOut | None = None
    scenario_filters: dict[str, Any] | None = None
    reason: str
    skill_tag: str | None = None
    difficulty: int | None = None


# ---------------------------------------------------------------------------
# Activity / Stats (Phase 9)
# ---------------------------------------------------------------------------

class DailyActivityOut(BaseModel):
    date: datetime.date
    xp_earned: int
    lessons_completed: int
    scenarios_completed: int

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Password Reset (Phase 9)
# ---------------------------------------------------------------------------

class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ForgotPasswordResponse(BaseModel):
    message: str


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


class ResetPasswordResponse(BaseModel):
    message: str


# ---------------------------------------------------------------------------
# Daily Content (Phase 10)
# ---------------------------------------------------------------------------

class DailyContentOut(BaseModel):
    date: datetime.date
    content_type: str  # "lesson" | "scenario"
    lesson: LessonOut | None = None
    scenario: ScenarioOut | None = None
    title: str
    estimated_time_seconds: int
    is_completed: bool = False


class DailyCompleteResponse(BaseModel):
    xp_awarded: int
    already_completed: bool
    total_xp: int


# ---------------------------------------------------------------------------
# Friends (Phase 10)
# ---------------------------------------------------------------------------

class UserSearchOut(BaseModel):
    id: int
    email: str
    xp: int
    level: int
    streak_count: int

    model_config = {"from_attributes": True}


class FriendRequestCreate(BaseModel):
    to_user_id: int


class FriendRespondRequest(BaseModel):
    request_id: int
    action: str  # "accept" | "reject"


class FriendRequestOut(BaseModel):
    id: int
    from_user_id: int
    to_user_id: int
    status: str
    created_at: datetime.datetime
    from_user: UserSearchOut | None = None
    to_user: UserSearchOut | None = None


class FriendRequestsListOut(BaseModel):
    incoming: list[FriendRequestOut]
    outgoing: list[FriendRequestOut]


class FriendOut(BaseModel):
    id: int
    email: str
    xp: int
    level: int
    streak_count: int
