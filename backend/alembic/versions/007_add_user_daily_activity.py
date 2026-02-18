"""add user_daily_activity table

Revision ID: 007
Revises: 006
Create Date: 2026-02-18
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "007"
down_revision: Union[str, None] = "006"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "user_daily_activity",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("date", sa.Date(), nullable=False),
        sa.Column("xp_earned", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("lessons_completed", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("scenarios_completed", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "date", name="uq_user_daily_activity"),
    )
    op.create_index("ix_user_daily_activity_id", "user_daily_activity", ["id"])
    op.create_index("ix_user_daily_activity_user_id", "user_daily_activity", ["user_id"])
    op.create_index("ix_user_daily_activity_date", "user_daily_activity", ["date"])


def downgrade() -> None:
    op.drop_index("ix_user_daily_activity_date", table_name="user_daily_activity")
    op.drop_index("ix_user_daily_activity_user_id", table_name="user_daily_activity")
    op.drop_index("ix_user_daily_activity_id", table_name="user_daily_activity")
    op.drop_table("user_daily_activity")
