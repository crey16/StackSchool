"""add progress and attempts tables, update users for streak

Revision ID: 003
Revises: 002
Create Date: 2026-02-17
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "003"
down_revision: Union[str, None] = "002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # --- update users: rename streak -> streak_count, add last_active_date ---
    op.alter_column("users", "streak", new_column_name="streak_count")
    op.add_column("users", sa.Column("last_active_date", sa.Date(), nullable=True))

    # --- attempts ---
    op.create_table(
        "attempts",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False, index=True),
        sa.Column("lesson_id", sa.Integer(), sa.ForeignKey("lessons.id"), nullable=True),
        sa.Column("scenario_id", sa.Integer(), sa.ForeignKey("scenarios.id"), nullable=True),
        sa.Column("is_correct", sa.Boolean(), nullable=False),
        sa.Column("selected_choice_id", sa.String(10), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_attempts_id", "attempts", ["id"])

    # --- progress ---
    op.create_table(
        "progress",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False, index=True),
        sa.Column("lesson_id", sa.Integer(), sa.ForeignKey("lessons.id"), nullable=False, index=True),
        sa.Column("status", sa.String(20), nullable=False, server_default="in_progress"),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("attempts_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("best_score", sa.Integer(), nullable=False, server_default="0"),
    )
    op.create_index("ix_progress_id", "progress", ["id"])


def downgrade() -> None:
    op.drop_table("progress")
    op.drop_table("attempts")
    op.drop_column("users", "last_active_date")
    op.alter_column("users", "streak_count", new_column_name="streak")
