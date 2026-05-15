from app.models.user import User


def allowed_scope_for_user(user_id):
    user = User.query.get(user_id)
    if not user:
        return {'role': None, 'scope': 'none'}
    if user.role == 'ADMIN':
        return {'role': user.role, 'scope': 'all'}
    if user.role == 'CLIENT':
        return {'role': user.role, 'scope': 'client_projects'}
    if user.role == 'EMPLOYEE':
        return {'role': user.role, 'scope': 'own_tasks'}
    if user.role == 'PROJECT_MANAGER':
        return {'role': user.role, 'scope': 'managed_projects'}
    if user.role == 'DEPARTMENT_HEAD':
        return {'role': user.role, 'scope': 'own_department'}
    return {'role': user.role, 'scope': 'read_only'}


def sanitize_context_for_role(user, context):
    if not user:
        return {}
    if user.role == 'CLIENT':
        return {k: v for k, v in context.items() if k not in {'employee_productivity', 'private_comments', 'audit_logs'}}
    if user.role == 'EMPLOYEE':
        return {k: v for k, v in context.items() if k not in {'all_users', 'audit_logs'}}
    return context
