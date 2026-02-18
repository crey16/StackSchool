"""
Password strength validation shared by register and reset-password endpoints.
"""
import re

_SPECIAL_CHARS_RE = re.compile(r"[!@#$%^&*()\-_=+\[\]{};':\"\\|,.<>/?`~]")

_WEAK_PASSWORDS = {
    "password",
    "password1",
    "password8",
    "12345678",
    "qwerty123",
    "poker123",
    "poker1234",
    "abc12345",
    "letmein1",
    "welcome1",
    "iloveyou",
    "sunshine1",
    "baseball1",
}


def validate_password(password: str) -> str | None:
    """
    Check password strength rules.
    Returns a user-friendly error message string if the password is invalid,
    or None if it is acceptable.
    """
    if len(password) < 8:
        return "Password must be at least 8 characters."
    if not re.search(r"[A-Z]", password):
        return "Password must contain at least one uppercase letter."
    if not re.search(r"[a-z]", password):
        return "Password must contain at least one lowercase letter."
    if not re.search(r"\d", password):
        return "Password must contain at least one digit (0-9)."
    if not _SPECIAL_CHARS_RE.search(password):
        return "Password must contain at least one special character (!@#$%^&* etc.)."
    if password.lower() in _WEAK_PASSWORDS:
        return "That password is too common. Please choose a stronger one."
    return None
