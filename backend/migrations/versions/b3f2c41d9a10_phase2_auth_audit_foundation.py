"""Phase 2 auth and audit foundation

Revision ID: b3f2c41d9a10
Revises: 49deb16cd4a0
Create Date: 2026-05-13 20:05:00.000000

"""
from alembic import op
import sqlalchemy as sa


revision = 'b3f2c41d9a10'
down_revision = '49deb16cd4a0'
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if 'audit_logs' in tables:
        existing_columns = {column['name'] for column in inspector.get_columns('audit_logs')}
        with op.batch_alter_table('audit_logs') as batch_op:
            if 'actor_name' not in existing_columns:
                batch_op.add_column(sa.Column('actor_name', sa.String(length=100), nullable=True))
            if 'old_value' not in existing_columns:
                batch_op.add_column(sa.Column('old_value', sa.Text(), nullable=True))
            if 'new_value' not in existing_columns:
                batch_op.add_column(sa.Column('new_value', sa.Text(), nullable=True))
            if 'ip_address' not in existing_columns:
                batch_op.add_column(sa.Column('ip_address', sa.String(length=64), nullable=True))
            if 'user_agent' not in existing_columns:
                batch_op.add_column(sa.Column('user_agent', sa.String(length=255), nullable=True))

    if 'token_blocklist' not in tables:
        op.create_table(
            'token_blocklist',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('jti', sa.String(length=36), nullable=False),
            sa.Column('token_type', sa.String(length=16), nullable=False),
            sa.Column('user_id', sa.Integer(), nullable=False),
            sa.Column('created_at', sa.DateTime(), nullable=False),
            sa.ForeignKeyConstraint(['user_id'], ['users.id']),
            sa.PrimaryKeyConstraint('id'),
            sa.UniqueConstraint('jti')
        )
        op.create_index(op.f('ix_token_blocklist_jti'), 'token_blocklist', ['jti'], unique=False)
        op.create_index(op.f('ix_token_blocklist_user_id'), 'token_blocklist', ['user_id'], unique=False)


def downgrade():
    op.drop_index(op.f('ix_token_blocklist_user_id'), table_name='token_blocklist')
    op.drop_index(op.f('ix_token_blocklist_jti'), table_name='token_blocklist')
    op.drop_table('token_blocklist')

    with op.batch_alter_table('audit_logs') as batch_op:
        batch_op.drop_column('user_agent')
        batch_op.drop_column('ip_address')
        batch_op.drop_column('new_value')
        batch_op.drop_column('old_value')
        batch_op.drop_column('actor_name')
