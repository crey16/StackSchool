"""add estimated_time_seconds and difficulty to lessons table

Revision ID: 006
Revises: 005
Create Date: 2026-02-17
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "006"
down_revision: Union[str, None] = "005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "lessons",
        sa.Column(
            "estimated_time_seconds",
            sa.Integer(),
            nullable=True,
            server_default="300",
        ),
    )
    op.add_column(
        "lessons",
        sa.Column(
            "difficulty",
            sa.Integer(),
            nullable=True,
            server_default="1",
        ),
    )


def downgrade() -> None:
    op.drop_column("lessons", "difficulty")
    op.drop_column("lessons", "estimated_time_seconds")
