from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from marshmallow import ValidationError
from app.schemas.task_schema import (
    task_create_schema, task_update_schema, task_schema, tasks_schema,
    task_status_update_schema, task_progress_update_schema,
    task_comment_create_schema, task_comments_schema
)
from app.services.task_service import TaskService
from app.services.audit_service import AuditService
from app.utils.response import success_response, error_response, paginated_response
from app.utils.decorators import role_required, roles_required, read_only_allowed

task_bp = Blueprint('task', __name__, url_prefix='/api/tasks')

@task_bp.route('', methods=['POST'])
@jwt_required()
@read_only_allowed()
def create_task():
    try:
        data = task_create_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    user_id = get_jwt_identity()
    task, error = TaskService.create_task(data, user_id)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)

    AuditService.log_action(
        actor_id=user_id,
        action='CREATE_TASK',
        entity_type='Task',
        entity_id=task['id']
    )

    return success_response("Task created successfully", task, 201)

@task_bp.route('', methods=['GET'])
@jwt_required()
def get_tasks():
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    status = request.args.get('status')
    project_id = request.args.get('project_id', type=int)
    assigned_to = request.args.get('assigned_to', type=int)

    pagination = TaskService.get_all_tasks(page, per_page, status, project_id, assigned_to, get_jwt_identity())
    return paginated_response(
        tasks_schema.dump(pagination.items),
        pagination.page,
        pagination.per_page,
        pagination.total
    )

@task_bp.route('/<int:task_id>', methods=['GET'])
@jwt_required()
def get_task(task_id):
    task = TaskService.get_task_for_user(task_id, get_jwt_identity())
    if not task:
        return error_response("Task not found", status_code=404)

    return success_response("Task retrieved", task.to_dict())

@task_bp.route('/<int:task_id>', methods=['PUT'])
@jwt_required()
@read_only_allowed()
def update_task(task_id):
    try:
        data = task_update_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    user_id = get_jwt_identity()
    old_task = TaskService.get_task_for_user(task_id, user_id)
    old_task_data = old_task.to_dict() if old_task else None
    task, error = TaskService.update_task_for_user(task_id, data, user_id)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)

    AuditService.log_action(
        actor_id=user_id,
        action='UPDATE_TASK',
        entity_type='Task',
        entity_id=task_id,
        old_value=old_task_data,
        new_value=task
    )

    return success_response("Task updated successfully", task)

@task_bp.route('/<int:task_id>', methods=['DELETE'])
@jwt_required()
@role_required('ADMIN')
def delete_task(task_id):
    success, error = TaskService.delete_task(task_id)
    if not success:
        return error_response(error, status_code=400)

    AuditService.log_action(
        actor_id=get_jwt_identity(),
        action='DELETE_TASK',
        entity_type='Task',
        entity_id=task_id
    )

    return success_response("Task deleted successfully")

@task_bp.route('/<int:task_id>/status', methods=['PATCH'])
@jwt_required()
@read_only_allowed()
def update_task_status(task_id):
    try:
        data = task_status_update_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    user_id = get_jwt_identity()
    task, error = TaskService.update_task_status(task_id, data['status'], user_id)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)

    AuditService.log_action(
        actor_id=user_id,
        action='UPDATE_TASK_STATUS',
        entity_type='Task',
        entity_id=task_id,
        details={'new_status': data['status']},
        new_value=task
    )

    return success_response("Task status updated", task)

@task_bp.route('/<int:task_id>/progress', methods=['PATCH'])
@jwt_required()
@read_only_allowed()
def update_task_progress(task_id):
    try:
        data = task_progress_update_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    user_id = get_jwt_identity()
    task, error = TaskService.update_task_progress(
        task_id, data['progress'], user_id, data.get('note')
    )
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)

    return success_response("Task progress updated", task)

@task_bp.route('/<int:task_id>/submit', methods=['POST'])
@jwt_required()
def submit_task(task_id):
    user_id = get_jwt_identity()
    task, error = TaskService.submit_task(task_id, user_id)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)

    AuditService.log_action(
        actor_id=user_id,
        action='SUBMIT_TASK',
        entity_type='Task',
        entity_id=task_id
    )

    return success_response("Task submitted for review", task)

@task_bp.route('/<int:task_id>/approve', methods=['POST'])
@jwt_required()
@roles_required(['ADMIN', 'PROJECT_MANAGER'])
def approve_task(task_id):
    user_id = get_jwt_identity()
    task, error = TaskService.approve_task(task_id, user_id)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)

    AuditService.log_action(
        actor_id=user_id,
        action='APPROVE_TASK',
        entity_type='Task',
        entity_id=task_id
    )

    return success_response("Task approved", task)

@task_bp.route('/<int:task_id>/reject', methods=['POST'])
@jwt_required()
@roles_required(['ADMIN', 'PROJECT_MANAGER'])
def reject_task(task_id):
    data = request.get_json() or {}
    reason = data.get('reason', 'No reason provided')
    user_id = get_jwt_identity()

    task, error = TaskService.reject_task(task_id, user_id, reason)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)

    AuditService.log_action(
        actor_id=user_id,
        action='REJECT_TASK',
        entity_type='Task',
        entity_id=task_id,
        details={'reason': reason}
    )

    return success_response("Task rejected", task)

@task_bp.route('/<int:task_id>/comments', methods=['GET'])
@jwt_required()
def get_task_comments(task_id):
    comments = TaskService.get_task_comments_for_user(task_id, get_jwt_identity())
    if comments is None:
        return error_response("Task not found", status_code=404)
    return success_response("Task comments", comments)

@task_bp.route('/<int:task_id>/comments', methods=['POST'])
@jwt_required()
def add_task_comment(task_id):
    try:
        data = task_comment_create_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    user_id = get_jwt_identity()
    comment, error = TaskService.add_comment(
        task_id, user_id, data['comment'], data.get('visibility', 'INTERNAL')
    )
    if error:
        return error_response(error, status_code=404 if error == "Task not found" else 400)

    return success_response("Comment added", comment, 201)

@task_bp.route('/delayed', methods=['GET'])
@jwt_required()
@roles_required(['ADMIN', 'DEPARTMENT_HEAD', 'PROJECT_MANAGER'])
def get_delayed_tasks():
    tasks = TaskService.get_delayed_tasks()
    return success_response("Delayed tasks", [t.to_dict() for t in tasks])
