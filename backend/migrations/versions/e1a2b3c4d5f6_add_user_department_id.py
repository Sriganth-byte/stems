"""add user department id

Revision ID: e1a2b3c4d5f6
Revises: d8e7f6a5b4c3
Create Date: 2026-05-14 12:00:00.000000
"""

from alembic import op
import sqlalchemy as sa


revision = 'e1a2b3c4d5f6'
down_revision = 'd8e7f6a5b4c3'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('users', sa.Column('department_id', sa.Integer(), nullable=True))
    op.create_foreign_key('fk_users_department_id_departments', 'users', 'departments', ['department_id'], ['id'])
    op.execute("""
        UPDATE users
        SET department_id = (
            SELECT employee_profiles.department_id
            FROM employee_profiles
            WHERE employee_profiles.user_id = users.id
        )
        WHERE EXISTS (
            SELECT 1 FROM employee_profiles WHERE employee_profiles.user_id = users.id
        )
    """)


def downgrade():
    op.drop_constraint('fk_users_department_id_departments', 'users', type_='foreignkey')
    op.drop_column('users', 'department_id')
