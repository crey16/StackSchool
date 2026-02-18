"""add skill_stats table for per-skill accuracy tracking

Revision ID: 004
Revises: 003
Create Date: 2026-02-17
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "004"
down_revision: Union[str, None] = "003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "skill_stats",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False, index=True),
        sa.Column("skill_tag", sa.String(100), nullable=False),
        sa.Column("total_attempts", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("correct_attempts", sa.Integer(), nullable=False, server_default="0"),
        sa.UniqueConstraint("user_id", "skill_tag", name="uq_skill_stats_user_skill"),
    )
    op.create_index("ix_skill_stats_id", "skill_stats", ["id"])


def downgrade() -> None:
    op.drop_table("skill_stats")
