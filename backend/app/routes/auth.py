import datetime
import hashlib
import logging
import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import (
    create_access_token,
    create_refresh_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.database import get_db
from app.models import PasswordResetToken, RefreshToken, User
from app.password_utils import validate_password
from app.schemas import (
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    RefreshRequest,
    ResetPasswordRequest,
    ResetPasswordResponse,
    Token,
    UserLogin,
    UserOut,
    UserRegister,
)

router = APIRouter(prefix="/auth", tags=["auth"])
logger = logging.getLogger("app.auth")

_RESET_TOKEN_EXPIRE_MINUTES = 30

# ---------------------------------------------------------------------------
# Generic success message for forgot-password to prevent account enumeration
# ---------------------------------------------------------------------------
_FORGOT_PASSWORD_RESPONSE = ForgotPasswordResponse(
    message="If that email is registered, a password reset link has been sent."
)


def _hash_token(plain: str) -> str:
    return hashlib.sha256(plain.encode()).hexdigest()


@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(body: UserRegister, db: Session = Depends(get_db)):
    pw_error = validate_password(body.password)
    if pw_error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=pw_error,
        )

    existing = db.query(User).filter(User.email == body.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    user = User(
        email=body.email,
        hashed_password=hash_password(body.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id, db)
    return Token(access_token=access_token, refresh_token=refresh_token)


@router.post("/login", response_model=Token)
def login(body: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email).first()
    if not user or not verify_password(body.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id, db)
    return Token(access_token=access_token, refresh_token=refresh_token)


@router.post("/refresh", response_model=Token)
def refresh(body: RefreshRequest, db: Session = Depends(get_db)):
    now = datetime.datetime.now(datetime.timezone.utc)

    rt = (
        db.query(RefreshToken)
        .filter(
            RefreshToken.token == body.refresh_token,
            RefreshToken.revoked == False,
            RefreshToken.expires_at > now,
        )
        .first()
    )
    if not rt:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    user = db.query(User).filter(User.id == rt.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )

    # Rotate: revoke old refresh token and issue a new one
    rt.revoked = True
    db.commit()

    access_token = create_access_token(user.id)
    new_refresh_token = create_refresh_token(user.id, db)
    return Token(access_token=access_token, refresh_token=new_refresh_token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(body: RefreshRequest, db: Session = Depends(get_db)):
    rt = db.query(RefreshToken).filter(RefreshToken.token == body.refresh_token).first()
    if rt and not rt.revoked:
        rt.revoked = True
        db.commit()


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return current_user


# ---------------------------------------------------------------------------
# Forgot Password (Phase 9)
# ---------------------------------------------------------------------------

@router.post("/forgot-password", response_model=ForgotPasswordResponse)
def forgot_password(body: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """
    Initiate password reset. Always returns the same generic message to prevent
    account enumeration attacks, regardless of whether the email exists.

    TODO: Integrate email service here (e.g. SendGrid, Postmark, AWS SES).
    For now, the raw reset token is logged to the server console for development use.
    """
    user = db.query(User).filter(User.email == body.email).first()
    if not user:
        # No account found — return generic success (no leakage)
        return _FORGOT_PASSWORD_RESPONSE

    # Generate a cryptographically secure random token
    plain_token = secrets.token_urlsafe(32)
    token_hash = _hash_token(plain_token)

    expires_at = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(
        minutes=_RESET_TOKEN_EXPIRE_MINUTES
    )

    reset_token = PasswordResetToken(
        user_id=user.id,
        token_hash=token_hash,
        expires_at=expires_at,
    )
    db.add(reset_token)
    db.commit()

    # -----------------------------------------------------------------
    # TODO: Replace this console log with your email service integration.
    # Example: send_reset_email(to=user.email, token=plain_token)
    # -----------------------------------------------------------------
    logger.warning(
        "[DEV] Password reset token for %s: %s (expires in %d minutes)",
        user.email,
        plain_token,
        _RESET_TOKEN_EXPIRE_MINUTES,
    )

    return _FORGOT_PASSWORD_RESPONSE


@router.post("/reset-password", response_model=ResetPasswordResponse)
def reset_password(body: ResetPasswordRequest, db: Session = Depends(get_db)):
    """
    Complete password reset using the token provided.
    Validates token, updates password, marks token used, and invalidates all refresh tokens.
    """
    pw_error = validate_password(body.new_password or "")
    if pw_error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=pw_error,
        )

    now = datetime.datetime.now(datetime.timezone.utc)
    token_hash = _hash_token(body.token)

    reset_token = (
        db.query(PasswordResetToken)
        .filter(
            PasswordResetToken.token_hash == token_hash,
            PasswordResetToken.used == False,
            PasswordResetToken.expires_at > now,
        )
        .first()
    )

    if not reset_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token.",
        )

    user = db.query(User).filter(User.id == reset_token.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token.",
        )

    # Update password
    user.hashed_password = hash_password(body.new_password)

    # Mark token as used
    reset_token.used = True

    # Invalidate all existing refresh tokens for this user
    db.query(RefreshToken).filter(
        RefreshToken.user_id == user.id,
        RefreshToken.revoked == False,
    ).update({"revoked": True})

    db.commit()

    return ResetPasswordResponse(message="Password reset successfully. Please log in with your new password.")
