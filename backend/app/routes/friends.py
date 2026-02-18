"""
Friends feature: search users, send/respond to friend requests, list friends.
All endpoints require authentication.
"""
import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Friend, FriendRequest, User
from app.schemas import (
    FriendOut,
    FriendRequestCreate,
    FriendRequestOut,
    FriendRequestsListOut,
    FriendRespondRequest,
    UserSearchOut,
)

router = APIRouter(tags=["friends"])


# ---------------------------------------------------------------------------
# User search
# ---------------------------------------------------------------------------

@router.get("/users/search", response_model=list[UserSearchOut])
def search_users(
    q: str = Query(..., min_length=1, max_length=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Search users by email prefix (case-insensitive). Returns up to 10 results,
    excluding the requesting user. Used to find people to add as friends.
    """
    results = (
        db.query(User)
        .filter(
            User.email.ilike(f"{q}%"),
            User.id != current_user.id,
        )
        .order_by(User.email)
        .limit(10)
        .all()
    )
    return [UserSearchOut.model_validate(u) for u in results]


# ---------------------------------------------------------------------------
# Send friend request
# ---------------------------------------------------------------------------

@router.post("/friends/request", status_code=status.HTTP_201_CREATED)
def send_friend_request(
    body: FriendRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.to_user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot send a friend request to yourself.",
        )

    target = db.query(User).filter(User.id == body.to_user_id).first()
    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    # Already friends?
    already_friends = (
        db.query(Friend)
        .filter(
            Friend.user_id == current_user.id,
            Friend.friend_user_id == body.to_user_id,
        )
        .first()
    )
    if already_friends:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You are already friends.",
        )

    # Already sent a pending request?
    existing_outgoing = (
        db.query(FriendRequest)
        .filter(
            FriendRequest.from_user_id == current_user.id,
            FriendRequest.to_user_id == body.to_user_id,
            FriendRequest.status == "pending",
        )
        .first()
    )
    if existing_outgoing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Friend request already sent.",
        )

    # They already sent us a pending request — auto-accept
    reverse = (
        db.query(FriendRequest)
        .filter(
            FriendRequest.from_user_id == body.to_user_id,
            FriendRequest.to_user_id == current_user.id,
            FriendRequest.status == "pending",
        )
        .first()
    )
    if reverse:
        now = datetime.datetime.now(datetime.timezone.utc)
        reverse.status = "accepted"
        reverse.updated_at = now
        _create_friendship(current_user.id, body.to_user_id, db)
        db.commit()
        return {"status": "accepted", "message": "Friend request accepted automatically."}

    now = datetime.datetime.now(datetime.timezone.utc)
    req = FriendRequest(
        from_user_id=current_user.id,
        to_user_id=body.to_user_id,
        status="pending",
        created_at=now,
        updated_at=now,
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return {"status": "pending", "request_id": req.id}


# ---------------------------------------------------------------------------
# List pending requests (incoming + outgoing)
# ---------------------------------------------------------------------------

@router.get("/friends/requests", response_model=FriendRequestsListOut)
def list_friend_requests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    incoming_rows = (
        db.query(FriendRequest)
        .filter(
            FriendRequest.to_user_id == current_user.id,
            FriendRequest.status == "pending",
        )
        .order_by(FriendRequest.created_at.desc())
        .all()
    )
    outgoing_rows = (
        db.query(FriendRequest)
        .filter(
            FriendRequest.from_user_id == current_user.id,
            FriendRequest.status == "pending",
        )
        .order_by(FriendRequest.created_at.desc())
        .all()
    )

    def _enrich(req: FriendRequest) -> FriendRequestOut:
        from_user = db.query(User).filter(User.id == req.from_user_id).first()
        to_user = db.query(User).filter(User.id == req.to_user_id).first()
        return FriendRequestOut(
            id=req.id,
            from_user_id=req.from_user_id,
            to_user_id=req.to_user_id,
            status=req.status,
            created_at=req.created_at,
            from_user=UserSearchOut.model_validate(from_user) if from_user else None,
            to_user=UserSearchOut.model_validate(to_user) if to_user else None,
        )

    return FriendRequestsListOut(
        incoming=[_enrich(r) for r in incoming_rows],
        outgoing=[_enrich(r) for r in outgoing_rows],
    )


# ---------------------------------------------------------------------------
# Respond to incoming request
# ---------------------------------------------------------------------------

@router.post("/friends/respond")
def respond_to_friend_request(
    body: FriendRespondRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.action not in ("accept", "reject"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="action must be 'accept' or 'reject'.",
        )

    req = (
        db.query(FriendRequest)
        .filter(
            FriendRequest.id == body.request_id,
            FriendRequest.to_user_id == current_user.id,
            FriendRequest.status == "pending",
        )
        .first()
    )
    if not req:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Friend request not found or already processed.",
        )

    now = datetime.datetime.now(datetime.timezone.utc)
    req.status = "accepted" if body.action == "accept" else "rejected"
    req.updated_at = now

    if body.action == "accept":
        _create_friendship(current_user.id, req.from_user_id, db)

    db.commit()
    return {"status": req.status}


# ---------------------------------------------------------------------------
# List accepted friends with stats
# ---------------------------------------------------------------------------

@router.get("/friends", response_model=list[FriendOut])
def list_friends(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    friendships = (
        db.query(Friend)
        .filter(Friend.user_id == current_user.id)
        .all()
    )
    friends: list[FriendOut] = []
    for f in friendships:
        user = db.query(User).filter(User.id == f.friend_user_id).first()
        if user:
            friends.append(
                FriendOut(
                    id=user.id,
                    email=user.email,
                    xp=user.xp,
                    level=user.level,
                    streak_count=user.streak_count,
                )
            )
    return friends


# ---------------------------------------------------------------------------
# Internal helper
# ---------------------------------------------------------------------------

def _create_friendship(user_a: int, user_b: int, db: Session) -> None:
    """Insert both directions of a friendship, skipping if already present."""
    now = datetime.datetime.now(datetime.timezone.utc)

    ab = (
        db.query(Friend)
        .filter(Friend.user_id == user_a, Friend.friend_user_id == user_b)
        .first()
    )
    if not ab:
        db.add(Friend(user_id=user_a, friend_user_id=user_b, created_at=now))

    ba = (
        db.query(Friend)
        .filter(Friend.user_id == user_b, Friend.friend_user_id == user_a)
        .first()
    )
    if not ba:
        db.add(Friend(user_id=user_b, friend_user_id=user_a, created_at=now))
