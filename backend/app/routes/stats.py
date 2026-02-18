import datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import User, UserDailyActivity
from app.schemas import DailyActivityOut

router = APIRouter(prefix="/stats", tags=["stats"])


@router.get("/activity", response_model=list[DailyActivityOut])
def get_activity(
    start: datetime.date = Query(..., description="Start date YYYY-MM-DD"),
    end: datetime.date = Query(..., description="End date YYYY-MM-DD"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Returns daily activity records for the authenticated user between start and end (inclusive).
    Days with no activity are omitted — the client should treat missing dates as zero.
    """
    rows = (
        db.query(UserDailyActivity)
        .filter(
            UserDailyActivity.user_id == current_user.id,
            UserDailyActivity.date >= start,
            UserDailyActivity.date <= end,
        )
        .order_by(UserDailyActivity.date.asc())
        .all()
    )
    return rows
