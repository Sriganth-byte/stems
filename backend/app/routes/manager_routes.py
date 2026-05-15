from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from marshmallow import ValidationError

from app.schemas.project_schema import project_create_schema, project_update_schema
from app.schemas.task_schema import task_create_schema, task_update_schema
from app.services.admin_service import AdminService
from app.services.project_service import ProjectService
from app.services.role_module_service import RoleModuleService
from app.services.task_service import TaskService
from app.utils.decorators import role_required
from app.utils.response import success_response, error_response


manager_bp = Blueprint('manager', __name__, url_prefix='/api/manager')


@manager_bp.route('/dashboard', methods=['GET'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def dashboard():
    return success_response("Manager dashboard", RoleModuleService.manager_dashboard(get_jwt_identity()))


@manager_bp.route('/projects', methods=['GET'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def projects():
    pagination = ProjectService.get_all_projects(
        page=request.args.get('page', 1, type=int),
        per_page=request.args.get('per_page', 20, type=int),
        status=request.args.get('status'),
        department_id=request.args.get('department_id', type=int),
        user_id=get_jwt_identity()
    )
    return success_response("Manager projects", {
        'items': [AdminService._project_enriched_dict(project) for project in pagination.items],
        'page': pagination.page,
        'per_page': pagination.per_page,
        'total': pagination.total,
        'pages': pagination.pages,
    })


@manager_bp.route('/projects', methods=['POST'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def create_project():
    try:
        data = project_create_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    project, error = ProjectService.create_project(data, get_jwt_identity())
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Project created", project, 201)


@manager_bp.route('/projects/<int:project_id>', methods=['GET'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def get_project(project_id):
    project = ProjectService.get_project(project_id, get_jwt_identity())
    if not project:
        return error_response("Project not found", status_code=404)
    return success_response("Project details", AdminService._project_enriched_dict(project))


@manager_bp.route('/projects/<int:project_id>', methods=['PUT'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def update_project(project_id):
    try:
        data = project_update_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    project, error = ProjectService.update_project(project_id, data, get_jwt_identity())
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Project updated", project)


@manager_bp.route('/projects/<int:project_id>', methods=['DELETE'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def delete_project(project_id):
    project = ProjectService.get_project(project_id, get_jwt_identity())
    if not project:
        return error_response("Project not found", status_code=404)
    ok, message = AdminService.delete_project(project_id, get_jwt_identity())
    if not ok:
        return error_response(message, status_code=400)
    return success_response(message)


@manager_bp.route('/tasks', methods=['GET'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def tasks():
    pagination = TaskService.get_all_tasks(
        page=request.args.get('page', 1, type=int),
        per_page=request.args.get('per_page', 20, type=int),
        status=request.args.get('status'),
        project_id=request.args.get('project_id', type=int),
        assigned_to=request.args.get('assigned_to', type=int),
        user_id=get_jwt_identity()
    )
    return success_response("Manager tasks", {
        'items': [AdminService._task_enriched_dict(task) for task in pagination.items],
        'page': pagination.page,
        'per_page': pagination.per_page,
        'total': pagination.total,
        'pages': pagination.pages,
    })


@manager_bp.route('/tasks', methods=['POST'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def create_task():
    try:
        data = task_create_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    task, error = TaskService.create_task(data, get_jwt_identity())
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Task created", task, 201)


@manager_bp.route('/tasks/<int:task_id>', methods=['GET'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def get_task(task_id):
    task = TaskService.get_task_for_user(task_id, get_jwt_identity())
    if not task:
        return error_response("Task not found", status_code=404)
    return success_response("Task details", AdminService._task_enriched_dict(task))


@manager_bp.route('/tasks/<int:task_id>', methods=['PUT'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def update_task(task_id):
    try:
        data = task_update_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    task, error = TaskService.update_task_for_user(task_id, data, get_jwt_identity())
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Task updated", task)


@manager_bp.route('/tasks/<int:task_id>', methods=['DELETE'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def delete_task(task_id):
    task = TaskService.get_task_for_user(task_id, get_jwt_identity())
    if not task:
        return error_response("Task not found", status_code=404)
    ok, message = AdminService.delete_task(task_id, get_jwt_identity())
    if not ok:
        return error_response(message, status_code=400)
    return success_response(message)


@manager_bp.route('/tasks/<int:task_id>/approve', methods=['POST'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def approve_task(task_id):
    task, error = TaskService.approve_task(task_id, get_jwt_identity())
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Task approved", task)


@manager_bp.route('/tasks/<int:task_id>/reject', methods=['POST'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def reject_task(task_id):
    reason = (request.get_json(silent=True) or {}).get('reason', 'Rejected by manager')
    task, error = TaskService.reject_task(task_id, get_jwt_identity(), reason)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Task rejected", task)


@manager_bp.route('/tasks/<int:task_id>/request-rework', methods=['POST'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def request_rework(task_id):
    reason = (request.get_json(silent=True) or {}).get('reason', 'Rework requested')
    task, error = TaskService.request_rework(task_id, get_jwt_identity(), reason)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Rework requested", task)


@manager_bp.route('/tasks/<int:task_id>/reassign', methods=['POST'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def reassign_task(task_id):
    data = request.get_json() or {}
    task, error = TaskService.reassign_task(task_id, get_jwt_identity(), data.get('assigned_to'), data.get('reason'))
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Task reassigned", task)


@manager_bp.route('/tasks/<int:task_id>/assign', methods=['POST'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def assign_task(task_id):
    return reassign_task(task_id)


@manager_bp.route('/team-workload', methods=['GET'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def team_workload():
    return success_response("Team workload", RoleModuleService.manager_team_workload(get_jwt_identity()))


@manager_bp.route('/task-reviews', methods=['GET'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def task_reviews():
    return success_response("Task review queue", RoleModuleService.manager_review_queue(get_jwt_identity()))


@manager_bp.route('/reports', methods=['GET'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def reports():
    return success_response("Manager reports", RoleModuleService.manager_report(get_jwt_identity()))
