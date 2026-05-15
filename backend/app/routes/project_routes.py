from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from marshmallow import ValidationError
from app.schemas.project_schema import project_create_schema, project_update_schema, project_schema, projects_schema
from app.services.project_service import ProjectService
from app.services.audit_service import AuditService
from app.utils.response import success_response, error_response, paginated_response
from app.utils.decorators import role_required, roles_required, read_only_allowed
from app.models.user import User
from app.extensions import db

project_bp = Blueprint('project', __name__, url_prefix='/api/projects')

@project_bp.route('', methods=['POST'])
@jwt_required()
@read_only_allowed()
def create_project():
    try:
        data = project_create_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    user_id = get_jwt_identity()
    data['manager_id'] = data.get('manager_id') or user_id
    project, error = ProjectService.create_project(data, user_id)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)

    AuditService.log_action(
        actor_id=user_id,
        action='CREATE_PROJECT',
        entity_type='Project',
        entity_id=project['id'],
        new_value=project
    )

    return success_response("Project created successfully", project, 201)

@project_bp.route('', methods=['GET'])
@jwt_required()
def get_projects():
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    status = request.args.get('status')
    department_id = request.args.get('department_id', type=int)

    user_id = get_jwt_identity()
    pagination = ProjectService.get_all_projects(page, per_page, status, department_id, user_id)

    return paginated_response(
        projects_schema.dump(pagination.items),
        pagination.page,
        pagination.per_page,
        pagination.total
    )

@project_bp.route('/<int:project_id>', methods=['GET'])
@jwt_required()
def get_project(project_id):
    project = ProjectService.get_project(project_id, get_jwt_identity())
    if not project:
        return error_response("Project not found", status_code=404)

    return success_response("Project retrieved", project.to_dict())

@project_bp.route('/<int:project_id>', methods=['PUT'])
@jwt_required()
@read_only_allowed()
def update_project(project_id):
    try:
        data = project_update_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    user_id = get_jwt_identity()
    old_project = ProjectService.get_project(project_id, user_id)
    old_project_data = old_project.to_dict() if old_project else None
    project, error = ProjectService.update_project(project_id, data, user_id)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)

    AuditService.log_action(
        actor_id=user_id,
        action='UPDATE_PROJECT',
        entity_type='Project',
        entity_id=project_id,
        old_value=old_project_data,
        new_value=project
    )

    return success_response("Project updated successfully", project)

@project_bp.route('/<int:project_id>', methods=['DELETE'])
@jwt_required()
@role_required('ADMIN')
def delete_project(project_id):
    success, error = ProjectService.delete_project(project_id)
    if not success:
        return error_response(error, status_code=400)

    AuditService.log_action(
        actor_id=get_jwt_identity(),
        action='DELETE_PROJECT',
        entity_type='Project',
        entity_id=project_id
    )

    return success_response("Project deleted successfully")

@project_bp.route('/<int:project_id>/tasks', methods=['GET'])
@jwt_required()
def get_project_tasks(project_id):
    tasks = ProjectService.get_project_tasks_for_user(project_id, get_jwt_identity())
    if tasks is None:
        return error_response("Project not found", status_code=404)
    return success_response("Project tasks", tasks)

@project_bp.route('/<int:project_id>/stats', methods=['GET'])
@jwt_required()
def get_project_stats(project_id):
    stats = ProjectService.get_project_stats(project_id)
    if not stats:
        return error_response("Project not found", status_code=404)
    return success_response("Project stats", stats)
