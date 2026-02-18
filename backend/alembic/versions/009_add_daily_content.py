"""add daily_content and user_daily_completions tables

Revision ID: 009
Revises: 008
Create Date: 2026-02-18
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "009"
down_revision: Union[str, None] = "008"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "daily_content",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("date", sa.Date(), nullable=False),
        sa.Column("content_type", sa.String(20), nullable=False),
        sa.Column("lesson_id", sa.Integer(), nullable=True),
        sa.Column("scenario_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["lesson_id"], ["lessons.id"]),
        sa.ForeignKeyConstraint(["scenario_id"], ["scenarios.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("date", name="uq_daily_content_date"),
    )
    op.create_index("ix_daily_content_id", "daily_content", ["id"])
    op.create_index("ix_daily_content_date", "daily_content", ["date"])

    op.create_table(
        "user_daily_completions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("date", sa.Date(), nullable=False),
        sa.Column("content_type", sa.String(20), nullable=False),
        sa.Column("content_id", sa.Integer(), nullable=False),
        sa.Column("xp_awarded", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "date", name="uq_user_daily_completion"),
    )
    op.create_index("ix_user_daily_completions_id", "user_daily_completions", ["id"])
    op.create_index("ix_user_daily_completions_user_id", "user_daily_completions", ["user_id"])
    op.create_index("ix_user_daily_completions_date", "user_daily_completions", ["date"])


def downgrade() -> None:
    op.drop_index("ix_user_daily_completions_date", table_name="user_daily_completions")
    op.drop_index("ix_user_daily_completions_user_id", table_name="user_daily_completions")
    op.drop_index("ix_user_daily_completions_id", table_name="user_daily_completions")
    op.drop_table("user_daily_completions")
    op.drop_index("ix_daily_content_date", table_name="daily_content")
    op.drop_index("ix_daily_content_id", table_name="daily_content")
    op.drop_table("daily_content")
