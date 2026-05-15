from flask import Blueprint, Response, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from marshmallow import ValidationError
from app.schemas.admin_schema import (
    admin_user_create_schema, admin_user_update_schema, admin_user_status_schema,
    admin_user_role_schema, admin_user_reset_password_schema,
    admin_bulk_status_schema, admin_bulk_role_schema,
    admin_dept_create_schema, admin_dept_update_schema, admin_assign_head_schema,
    admin_department_head_schema,
    admin_project_update_schema, admin_project_status_schema, admin_project_priority_schema,
    admin_project_manager_schema, admin_project_deadline_schema,
    admin_task_status_update_schema, admin_task_priority_schema, admin_task_assignee_schema,
    admin_task_progress_schema, admin_task_deadline_schema
)
from app.services.admin_service import AdminService
from app.utils.response import success_response, error_response, paginated_response as old_paginated
from app.utils.decorators import role_required

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')

def get_actor():
    identity = get_jwt_identity()
    return int(identity) if identity is not None else None

def paginated_response(items, pagination):
    return old_paginated(items, pagination['page'], pagination['limit'], pagination['total'])

# ════════════════════════════════════════════
# DASHBOARD
# ════════════════════════════════════════════

@admin_bp.route('/dashboard/summary', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def dashboard_summary():
    data = AdminService.get_dashboard_summary()
    return success_response("Dashboard summary", data)

@admin_bp.route('/dashboard/role-distribution', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def role_distribution():
    data = AdminService.get_role_distribution()
    return success_response("Role distribution", data)

@admin_bp.route('/dashboard/task-status-distribution', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def task_status_distribution():
    data = AdminService.get_task_status_distribution()
    return success_response("Task status distribution", data)

@admin_bp.route('/dashboard/department-performance', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def department_performance():
    data = AdminService.get_department_performance()
    return success_response("Department performance", data)

@admin_bp.route('/dashboard/recent-activity', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def recent_activity():
    limit = request.args.get('limit', 10, type=int)
    data = AdminService.get_recent_activity(limit)
    return success_response("Recent activity", data)

# ════════════════════════════════════════════
# USER MANAGEMENT
# ════════════════════════════════════════════

@admin_bp.route('/users', methods=['POST'])
@jwt_required()
@role_required('ADMIN')
def create_user():
    try:
        data = admin_user_create_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    user, error = AdminService.create_user(data, get_actor())
    if error:
        return error_response(error, status_code=400)

    return success_response("User created successfully", user, 201)

@admin_bp.route('/users', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_users():
    page = request.args.get('page', 1, type=int)
    limit = request.args.get('limit', 20, type=int)
    search = request.args.get('search')
    role = request.args.get('role')
    status = request.args.get('status')
    is_active = request.args.get('is_active', type=lambda v: str(v).lower() in ['true', '1', 'yes'])
    email_domain = request.args.get('email_domain')
    created_from = request.args.get('created_from') or request.args.get('created_at_from')
    created_to = request.args.get('created_to') or request.args.get('created_at_to')
    updated_from = request.args.get('updated_from') or request.args.get('updated_at_from')
    updated_to = request.args.get('updated_to') or request.args.get('updated_at_to')
    department_id = request.args.get('department_id', type=int)
    sort_by = request.args.get('sort_by', 'created_at')
    order = request.args.get('order', 'desc')

    try:
        items, pagination = AdminService.get_users(
            page=page, limit=limit, search=search, role=role,
            status=status, is_active=is_active, department_id=department_id,
            email_domain=email_domain, created_from=created_from, created_to=created_to,
            updated_from=updated_from, updated_to=updated_to,
            sort_by=sort_by, order=order
        )
    except ValueError:
        return error_response("Invalid date filter", status_code=400)
    return paginated_response(items, pagination)

@admin_bp.route('/users/summary', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def user_summary():
    return success_response("User summary", AdminService.get_user_summary())

@admin_bp.route('/users/email-domains', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def user_email_domains():
    return success_response("Email domains", AdminService.get_email_domains())

@admin_bp.route('/users/<int:user_id>', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_user(user_id):
    user = AdminService.get_user_by_id(user_id)
    if not user:
        return error_response("User not found", status_code=404)
    return success_response("User details", user)

@admin_bp.route('/users/<int:user_id>', methods=['PUT'])
@jwt_required()
@role_required('ADMIN')
def update_user(user_id):
    try:
        data = admin_user_update_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    user, error = AdminService.update_user(user_id, data, get_actor())
    if error:
        return error_response(error, status_code=400)

    return success_response("User updated successfully", user)

@admin_bp.route('/users/<int:user_id>/status', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def update_user_status(user_id):
    try:
        data = admin_user_status_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    user, error = AdminService.update_user_status(user_id, data['is_active'], get_actor())
    if error:
        return error_response(error, status_code=400)

    action = "activated" if data['is_active'] else "deactivated"
    return success_response(f"User {action}", user)

@admin_bp.route('/users/<int:user_id>/role', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def change_user_role(user_id):
    try:
        data = admin_user_role_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    user, error = AdminService.change_user_role(user_id, data['role'], get_actor())
    if error:
        return error_response(error, status_code=400)
    return success_response("User role updated", user)

@admin_bp.route('/users/<int:user_id>/reset-password', methods=['POST'])
@jwt_required()
@role_required('ADMIN')
def reset_user_password(user_id):
    try:
        data = admin_user_reset_password_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    user, error = AdminService.reset_user_password(user_id, data['password'], get_actor())
    if error:
        return error_response(error, status_code=400)
    return success_response("User password reset", user)

@admin_bp.route('/users/bulk/status', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def bulk_user_status():
    try:
        data = admin_bulk_status_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    result, error = AdminService.bulk_update_status(data['user_ids'], data['is_active'], get_actor())
    if error:
        return error_response(error, status_code=400)
    return success_response("Users status updated", result)

@admin_bp.route('/users/bulk/role', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def bulk_user_role():
    try:
        data = admin_bulk_role_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    result, error = AdminService.bulk_update_role(data['user_ids'], data['role'], get_actor())
    if error:
        return error_response(error, status_code=400)
    return success_response("Users role updated", result)

@admin_bp.route('/users/export', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def export_users():
    selected_ids = request.args.get('selected_ids', '')
    selected_ids = [x.strip() for x in selected_ids.split(',') if x.strip()]
    filters = {
        "search": request.args.get('search'),
        "role": request.args.get('role'),
        "status": request.args.get('status'),
        "email_domain": request.args.get('email_domain'),
        "created_from": request.args.get('created_from') or request.args.get('created_at_from'),
        "created_to": request.args.get('created_to') or request.args.get('created_at_to'),
        "updated_from": request.args.get('updated_from') or request.args.get('updated_at_from'),
        "updated_to": request.args.get('updated_to') or request.args.get('updated_at_to'),
        "department_id": request.args.get('department_id', type=int)
    }
    try:
        csv_data, _ = AdminService.export_users(get_actor(), selected_ids=selected_ids, **filters)
    except ValueError:
        return error_response("Invalid date filter", status_code=400)
    return Response(
        csv_data,
        mimetype='text/csv',
        headers={'Content-Disposition': 'attachment; filename=users.csv'}
    )

@admin_bp.route('/users/<int:user_id>', methods=['DELETE'])
@jwt_required()
@role_required('ADMIN')
def delete_user(user_id):
    success, msg = AdminService.delete_user(user_id, get_actor())
    if not success:
        return error_response(msg, status_code=400)
    return success_response(msg)

# ════════════════════════════════════════════
# DEPARTMENT MANAGEMENT
# ════════════════════════════════════════════

@admin_bp.route('/departments', methods=['POST'])
@jwt_required()
@role_required('ADMIN')
def create_department():
    try:
        data = admin_dept_create_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    dept, error = AdminService.create_department(data, get_actor())
    if error:
        return error_response(error, status_code=400)

    return success_response("Department created", dept, 201)

@admin_bp.route('/departments', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_departments():
    page = request.args.get('page', 1, type=int)
    limit = request.args.get('limit', 20, type=int)
    search = request.args.get('search')
    department_head_id = request.args.get('department_head_id', type=int)
    created_from = request.args.get('created_from') or request.args.get('created_at_from')
    created_to = request.args.get('created_to') or request.args.get('created_at_to')
    updated_from = request.args.get('updated_from') or request.args.get('updated_at_from')
    updated_to = request.args.get('updated_to') or request.args.get('updated_at_to')
    has_active_projects = request.args.get('has_active_projects', type=lambda v: str(v).lower() in ['true', '1', 'yes'])
    has_delayed_projects = request.args.get('has_delayed_projects', type=lambda v: str(v).lower() in ['true', '1', 'yes'])
    health_status = request.args.get('health_status')
    if health_status and health_status not in ['GOOD', 'WARNING', 'CRITICAL', 'INACTIVE']:
        return error_response("Invalid health status", status_code=400)
    sort_by = request.args.get('sort_by', 'created_at')
    order = request.args.get('order', 'desc')

    try:
        items, pagination = AdminService.get_departments(
            page=page, limit=limit, search=search, sort_by=sort_by, order=order,
            department_head_id=department_head_id, created_from=created_from,
            created_to=created_to, updated_from=updated_from, updated_to=updated_to,
            has_active_projects=has_active_projects, has_delayed_projects=has_delayed_projects,
            health_status=health_status
        )
    except ValueError:
        return error_response("Invalid date filter", status_code=400)
    return paginated_response(items, pagination)

@admin_bp.route('/departments/summary', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def departments_summary():
    return success_response("Department summary", AdminService.get_departments_summary())

@admin_bp.route('/departments/export', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def export_departments():
    filters = {
        "search": request.args.get('search'),
        "department_head_id": request.args.get('department_head_id', type=int),
        "created_from": request.args.get('created_from') or request.args.get('created_at_from'),
        "created_to": request.args.get('created_to') or request.args.get('created_at_to'),
        "updated_from": request.args.get('updated_from') or request.args.get('updated_at_from'),
        "updated_to": request.args.get('updated_to') or request.args.get('updated_at_to'),
        "has_active_projects": request.args.get('has_active_projects', type=lambda v: str(v).lower() in ['true', '1', 'yes']),
        "has_delayed_projects": request.args.get('has_delayed_projects', type=lambda v: str(v).lower() in ['true', '1', 'yes']),
        "health_status": request.args.get('health_status'),
        "sort_by": request.args.get('sort_by', 'created_at'),
        "order": request.args.get('order', 'desc')
    }
    if filters["health_status"] and filters["health_status"] not in ['GOOD', 'WARNING', 'CRITICAL', 'INACTIVE']:
        return error_response("Invalid health status", status_code=400)
    try:
        csv_data, _ = AdminService.export_departments(get_actor(), **filters)
    except ValueError:
        return error_response("Invalid date filter", status_code=400)
    return Response(
        csv_data,
        mimetype='text/csv',
        headers={'Content-Disposition': 'attachment; filename=departments.csv'}
    )

@admin_bp.route('/departments/<int:dept_id>', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_department(dept_id):
    dept = AdminService.get_department_by_id(dept_id)
    if not dept:
        return error_response("Department not found", status_code=404)
    return success_response("Department details", dept)

@admin_bp.route('/departments/<int:dept_id>/details', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_department_details(dept_id):
    dept = AdminService.get_department_details(dept_id)
    if not dept:
        return error_response("Department not found", status_code=404)
    return success_response("Department details", dept)

@admin_bp.route('/departments/<int:dept_id>/users', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_department_users(dept_id):
    if not AdminService.get_department_by_id(dept_id):
        return error_response("Department not found", status_code=404)
    return success_response("Department users", AdminService.get_department_users(dept_id))

@admin_bp.route('/departments/<int:dept_id>/projects', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_department_projects(dept_id):
    if not AdminService.get_department_by_id(dept_id):
        return error_response("Department not found", status_code=404)
    return success_response("Department projects", AdminService.get_department_projects(dept_id))

@admin_bp.route('/departments/<int:dept_id>/tasks', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_department_tasks(dept_id):
    if not AdminService.get_department_by_id(dept_id):
        return error_response("Department not found", status_code=404)
    return success_response("Department tasks", AdminService.get_department_tasks(dept_id))

@admin_bp.route('/departments/<int:dept_id>', methods=['PUT'])
@jwt_required()
@role_required('ADMIN')
def update_department(dept_id):
    try:
        data = admin_dept_update_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    dept, error = AdminService.update_department(dept_id, data, get_actor())
    if error:
        return error_response(error, status_code=400)

    return success_response("Department updated", dept)

@admin_bp.route('/departments/<int:dept_id>/assign-head', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def assign_department_head(dept_id):
    try:
        data = admin_assign_head_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    dept, error = AdminService.assign_department_head(dept_id, data['department_head_id'], get_actor())
    if error:
        return error_response(error, status_code=400)

    return success_response("Department head assigned", dept)

@admin_bp.route('/departments/<int:dept_id>/head', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def change_department_head(dept_id):
    try:
        data = admin_department_head_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    dept, error = AdminService.assign_department_head(dept_id, data['department_head_id'], get_actor())
    if error:
        return error_response(error, status_code=400)
    return success_response("Department head changed", dept)

@admin_bp.route('/departments/<int:dept_id>', methods=['DELETE'])
@jwt_required()
@role_required('ADMIN')
def delete_department(dept_id):
    success, msg = AdminService.delete_department(dept_id, get_actor())
    if not success:
        return error_response(msg, status_code=400)
    return success_response(msg)

# ════════════════════════════════════════════
# PROJECT MONITORING
# ════════════════════════════════════════════

@admin_bp.route('/projects', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_projects():
    page = request.args.get('page', 1, type=int)
    limit = request.args.get('limit', 20, type=int)
    search = request.args.get('search')
    department_id = request.args.get('department_id', type=int)
    manager_id = request.args.get('manager_id', type=int)
    status = request.args.get('status')
    priority = request.args.get('priority')
    client_id = request.args.get('client_id', type=int)
    project_type = request.args.get('project_type')
    deadline_from = request.args.get('deadline_from')
    deadline_to = request.args.get('deadline_to')
    start_from = request.args.get('start_from') or request.args.get('start_date_from')
    start_to = request.args.get('start_to') or request.args.get('start_date_to')
    completed_from = request.args.get('completed_from') or request.args.get('completed_at_from')
    completed_to = request.args.get('completed_to') or request.args.get('completed_at_to')
    due_soon = request.args.get('due_soon', type=lambda v: str(v).lower() in ['true', '1', 'yes'])
    overdue = request.args.get('overdue', type=lambda v: str(v).lower() in ['true', '1', 'yes'])
    health_status = request.args.get('health_status')
    sort_by = request.args.get('sort_by', 'created_at')
    order = request.args.get('order', 'desc')

    try:
        items, pagination = AdminService.get_projects(
            page=page, limit=limit, search=search, department_id=department_id,
            manager_id=manager_id, client_id=client_id, status=status, priority=priority,
            project_type=project_type, deadline_from=deadline_from, deadline_to=deadline_to,
            start_from=start_from, start_to=start_to, completed_from=completed_from,
            completed_to=completed_to, due_soon=due_soon, overdue=overdue,
            health_status=health_status, sort_by=sort_by, order=order
        )
    except ValueError:
        return error_response("Invalid date filter", status_code=400)
    return paginated_response(items, pagination)

@admin_bp.route('/projects/summary', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def projects_summary():
    return success_response("Project summary", AdminService.get_projects_summary())

@admin_bp.route('/projects/export', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def export_projects():
    filters = {k: request.args.get(k) for k in ['search', 'status', 'priority', 'project_type', 'deadline_from', 'deadline_to', 'health_status', 'sort_by', 'order']}
    for key in ['department_id', 'manager_id', 'client_id']:
        filters[key] = request.args.get(key, type=int)
    try:
        csv_data, _ = AdminService.export_projects(get_actor(), **filters)
    except ValueError:
        return error_response("Invalid date filter", status_code=400)
    return Response(csv_data, mimetype='text/csv', headers={'Content-Disposition': 'attachment; filename=projects.csv'})

@admin_bp.route('/projects/<int:project_id>', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_project(project_id):
    project = AdminService.get_project_by_id(project_id)
    if not project:
        return error_response("Project not found", status_code=404)
    return success_response("Project details", project)

@admin_bp.route('/projects/<int:project_id>/details', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_project_details(project_id):
    project = AdminService.get_project_report(project_id)
    if not project:
        return error_response("Project not found", status_code=404)
    return success_response("Project details", project)

@admin_bp.route('/projects/<int:project_id>/tasks', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_project_tasks(project_id):
    if not AdminService.get_project_by_id(project_id):
        return error_response("Project not found", status_code=404)
    return success_response("Project tasks", AdminService.get_project_tasks(project_id))

@admin_bp.route('/projects/<int:project_id>/team', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_project_team(project_id):
    team = AdminService.get_project_team(project_id)
    if team is None:
        return error_response("Project not found", status_code=404)
    return success_response("Project team", team)

@admin_bp.route('/projects/<int:project_id>/report', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_project_report(project_id):
    report = AdminService.get_project_report(project_id)
    if not report:
        return error_response("Project not found", status_code=404)
    return success_response("Project report", report)

@admin_bp.route('/projects/<int:project_id>', methods=['PUT'])
@jwt_required()
@role_required('ADMIN')
def update_project(project_id):
    try:
        data = admin_project_update_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    project, error = AdminService.update_project(project_id, data, get_actor())
    if error:
        return error_response(error, status_code=400)

    return success_response("Project updated", project)

@admin_bp.route('/projects/<int:project_id>/status', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def update_project_status(project_id):
    try:
        data = admin_project_status_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    project, error = AdminService.update_project_field(project_id, 'status', data['status'], get_actor())
    if error:
        return error_response(error, status_code=400)
    return success_response("Project status updated", project)

@admin_bp.route('/projects/<int:project_id>/priority', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def update_project_priority(project_id):
    try:
        data = admin_project_priority_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    project, error = AdminService.update_project_field(project_id, 'priority', data['priority'], get_actor())
    if error:
        return error_response(error, status_code=400)
    return success_response("Project priority updated", project)

@admin_bp.route('/projects/<int:project_id>/manager', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def update_project_manager(project_id):
    try:
        data = admin_project_manager_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    project, error = AdminService.update_project_field(project_id, 'manager_id', data['manager_id'], get_actor())
    if error:
        return error_response(error, status_code=400)
    return success_response("Project manager updated", project)

@admin_bp.route('/projects/<int:project_id>/deadline', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def update_project_deadline(project_id):
    try:
        data = admin_project_deadline_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    project, error = AdminService.update_project_field(project_id, 'deadline', data['deadline'], get_actor())
    if error:
        return error_response(error, status_code=400)
    return success_response("Project deadline updated", project)

@admin_bp.route('/projects/<int:project_id>', methods=['DELETE'])
@jwt_required()
@role_required('ADMIN')
def delete_project(project_id):
    success, msg = AdminService.delete_project(project_id, get_actor())
    if not success:
        return error_response(msg, status_code=400)
    return success_response(msg)

# ════════════════════════════════════════════
# TASK MONITORING
# ════════════════════════════════════════════

@admin_bp.route('/tasks', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_tasks():
    page = request.args.get('page', 1, type=int)
    limit = request.args.get('limit', 20, type=int)
    search = request.args.get('search')
    status = request.args.get('status')
    priority = request.args.get('priority')
    assigned_by = request.args.get('assigned_by', type=int)
    assigned_to = request.args.get('assigned_to', type=int)
    project_id = request.args.get('project_id', type=int)
    department_id = request.args.get('department_id', type=int)
    delayed_only = request.args.get('delayed_only', type=bool)
    start_from = request.args.get('start_from') or request.args.get('start_date_from')
    start_to = request.args.get('start_to') or request.args.get('start_date_to')
    deadline_from = request.args.get('deadline_from')
    deadline_to = request.args.get('deadline_to')
    completed_from = request.args.get('completed_from') or request.args.get('completed_at_from')
    completed_to = request.args.get('completed_to') or request.args.get('completed_at_to')
    progress_min = request.args.get('progress_min', type=int)
    progress_max = request.args.get('progress_max', type=int)
    estimated_hours_min = request.args.get('estimated_hours_min', type=float)
    estimated_hours_max = request.args.get('estimated_hours_max', type=float)
    due_soon = request.args.get('due_soon', type=lambda v: str(v).lower() in ['true', '1', 'yes'])
    overdue = request.args.get('overdue', type=lambda v: str(v).lower() in ['true', '1', 'yes'])
    blocked_only = request.args.get('blocked_only', type=lambda v: str(v).lower() in ['true', '1', 'yes'])
    submitted_only = request.args.get('submitted_only', type=lambda v: str(v).lower() in ['true', '1', 'yes'])
    risk_level = request.args.get('risk_level')
    sort_by = request.args.get('sort_by', 'created_at')
    order = request.args.get('order', 'desc')

    try:
        items, pagination = AdminService.get_tasks(
            page=page, limit=limit, search=search, status=status,
            priority=priority, assigned_by=assigned_by, assigned_to=assigned_to,
            project_id=project_id, department_id=department_id, delayed_only=delayed_only,
            start_from=start_from, start_to=start_to, deadline_from=deadline_from,
            deadline_to=deadline_to, completed_from=completed_from, completed_to=completed_to,
            progress_min=progress_min, progress_max=progress_max,
            estimated_hours_min=estimated_hours_min, estimated_hours_max=estimated_hours_max,
            due_soon=due_soon, overdue=overdue, blocked_only=blocked_only,
            submitted_only=submitted_only, risk_level=risk_level, sort_by=sort_by, order=order
        )
    except ValueError:
        return error_response("Invalid filter", status_code=400)
    return paginated_response(items, pagination)

@admin_bp.route('/tasks/summary', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def tasks_summary():
    return success_response("Task summary", AdminService.get_tasks_summary())

@admin_bp.route('/tasks/export', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def export_tasks():
    filters = {k: request.args.get(k) for k in ['search', 'status', 'priority', 'risk_level', 'deadline_from', 'deadline_to', 'sort_by', 'order']}
    for key in ['project_id', 'department_id', 'assigned_by', 'assigned_to']:
        filters[key] = request.args.get(key, type=int)
    try:
        csv_data, _ = AdminService.export_tasks(get_actor(), **filters)
    except ValueError:
        return error_response("Invalid filter", status_code=400)
    return Response(csv_data, mimetype='text/csv', headers={'Content-Disposition': 'attachment; filename=tasks.csv'})

@admin_bp.route('/tasks/<int:task_id>', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_task(task_id):
    task = AdminService.get_task_by_id(task_id)
    if not task:
        return error_response("Task not found", status_code=404)
    return success_response("Task details", task)

@admin_bp.route('/tasks/<int:task_id>/details', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_task_details(task_id):
    task = AdminService.get_task_by_id(task_id)
    if not task:
        return error_response("Task not found", status_code=404)
    return success_response("Task details", task)

@admin_bp.route('/tasks/<int:task_id>/project', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_task_project(task_id):
    project = AdminService.get_task_project(task_id)
    if not project:
        return error_response("Task or project not found", status_code=404)
    return success_response("Task project", project)

@admin_bp.route('/tasks/<int:task_id>/assignee', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_task_assignee(task_id):
    assignee = AdminService.get_task_assignee(task_id)
    if not assignee:
        return error_response("Task assignee not found", status_code=404)
    return success_response("Task assignee", assignee)

@admin_bp.route('/tasks/<int:task_id>/report', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_task_report(task_id):
    report = AdminService.get_task_report(task_id)
    if not report:
        return error_response("Task not found", status_code=404)
    return success_response("Task report", report)

@admin_bp.route('/tasks/<int:task_id>/status', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def update_task_status(task_id):
    try:
        data = admin_task_status_update_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    task, error = AdminService.update_task_status(task_id, data, get_actor())
    if error:
        return error_response(error, status_code=400)

    return success_response("Task status updated", task)

@admin_bp.route('/tasks/<int:task_id>/priority', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def update_task_priority(task_id):
    try:
        data = admin_task_priority_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    task, error = AdminService.update_task_field(task_id, 'priority', data['priority'], get_actor())
    if error:
        return error_response(error, status_code=400)
    return success_response("Task priority updated", task)

@admin_bp.route('/tasks/<int:task_id>/assignee', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def update_task_assignee(task_id):
    try:
        data = admin_task_assignee_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    task, error = AdminService.update_task_field(task_id, 'assigned_to', data['assigned_to'], get_actor())
    if error:
        return error_response(error, status_code=400)
    return success_response("Task assignee updated", task)

@admin_bp.route('/tasks/<int:task_id>/progress', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def update_task_progress(task_id):
    try:
        data = admin_task_progress_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    task, error = AdminService.update_task_field(task_id, 'progress', data['progress'], get_actor())
    if error:
        return error_response(error, status_code=400)
    return success_response("Task progress updated", task)

@admin_bp.route('/tasks/<int:task_id>/deadline', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def update_task_deadline(task_id):
    try:
        data = admin_task_deadline_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    task, error = AdminService.update_task_field(task_id, 'deadline', data['deadline'], get_actor())
    if error:
        return error_response(error, status_code=400)
    return success_response("Task deadline updated", task)

@admin_bp.route('/tasks/<int:task_id>', methods=['DELETE'])
@jwt_required()
@role_required('ADMIN')
def delete_task(task_id):
    force = request.args.get('force', default=False, type=lambda v: str(v).lower() in ['true', '1', 'yes'])
    success, msg = AdminService.delete_task(task_id, get_actor(), force=force)
    if not success:
        return error_response(msg, status_code=400)
    return success_response(msg)

# ════════════════════════════════════════════
# REPORTS
# ════════════════════════════════════════════

@admin_bp.route('/reports/productivity', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def productivity_report():
    data = AdminService.get_productivity_report()
    return success_response("Productivity report", data)

@admin_bp.route('/reports/workload', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def workload_report():
    data = AdminService.get_workload_report()
    return success_response("Workload report", data)

@admin_bp.route('/reports/delayed-tasks', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def delayed_tasks_report():
    data = AdminService.get_delayed_tasks_report()
    return success_response("Delayed tasks report", data)

# ════════════════════════════════════════════
# AUDIT LOGS
# ════════════════════════════════════════════

@admin_bp.route('/audit-logs', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_audit_logs():
    page = request.args.get('page', 1, type=int)
    limit = request.args.get('limit', 50, type=int)
    search = request.args.get('search')
    actor_id = request.args.get('actor_id', type=int)
    action = request.args.get('action')
    entity_type = request.args.get('entity_type')
    date_from = request.args.get('date_from')
    date_to = request.args.get('date_to')

    items, pagination = AdminService.get_audit_logs(
        page=page, limit=limit, search=search, actor_id=actor_id,
        action=action, entity_type=entity_type,
        date_from=date_from, date_to=date_to
    )
    return paginated_response(items, pagination)
