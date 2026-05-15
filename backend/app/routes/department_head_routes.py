from datetime import datetime

from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from marshmallow import ValidationError

from app.schemas.admin_schema import admin_user_create_schema, admin_user_update_schema, admin_user_status_schema
from app.schemas.project_schema import project_create_schema, project_update_schema
from app.schemas.task_schema import task_create_schema, task_update_schema, task_status_update_schema
from app.services.role_module_service import RoleModuleService
from app.utils.decorators import roles_required
from app.utils.response import success_response, error_response


department_head_bp = Blueprint('department_head', __name__, url_prefix='/api/department-head')


def _service_response(message, result):
    data, error = result
    if error:
        return error_response(error, status_code=404)
    return success_response(message, data)


@department_head_bp.route('/dashboard', methods=['GET'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def dashboard():
    return _service_response("Department dashboard", RoleModuleService.department_dashboard(get_jwt_identity()))


@department_head_bp.route('/employees', methods=['GET'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def employees():
    return _service_response("Department employees", RoleModuleService.department_employees(get_jwt_identity()))


@department_head_bp.route('/employees', methods=['POST'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def create_employee():
    try:
        data = admin_user_create_schema.load(request.get_json() or {})
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    result, error = RoleModuleService.create_department_employee(get_jwt_identity(), data)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Department employee created", result, 201)


@department_head_bp.route('/employees/<int:employee_id>', methods=['PUT'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def update_employee(employee_id):
    try:
        data = admin_user_update_schema.load(request.get_json() or {})
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    result, error = RoleModuleService.update_department_employee(get_jwt_identity(), employee_id, data)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Department employee updated", result)


@department_head_bp.route('/employees/<int:employee_id>/status', methods=['PATCH'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def update_employee_status(employee_id):
    try:
        data = admin_user_status_schema.load(request.get_json() or {})
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    result, error = RoleModuleService.update_department_employee_status(get_jwt_identity(), employee_id, data['is_active'])
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Department employee status updated", result)


@department_head_bp.route('/projects', methods=['GET'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def projects():
    return _service_response("Department projects", RoleModuleService.department_projects(get_jwt_identity()))


@department_head_bp.route('/projects', methods=['POST'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def create_project():
    try:
        data = project_create_schema.load(request.get_json() or {})
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    result, error = RoleModuleService.create_department_project(get_jwt_identity(), data)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Department project created", result, 201)


@department_head_bp.route('/projects/<int:project_id>', methods=['PUT'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def update_project(project_id):
    try:
        data = project_update_schema.load(request.get_json() or {})
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    result, error = RoleModuleService.update_department_project(get_jwt_identity(), project_id, data)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Department project updated", result)


@department_head_bp.route('/projects/<int:project_id>', methods=['DELETE'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def delete_project(project_id):
    ok, message = RoleModuleService.delete_department_project(get_jwt_identity(), project_id)
    if not ok:
        return error_response(message, status_code=400)
    return success_response(message)


@department_head_bp.route('/tasks', methods=['GET'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def tasks():
    return _service_response("Department tasks", RoleModuleService.department_tasks(get_jwt_identity()))


@department_head_bp.route('/tasks', methods=['POST'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def create_task():
    try:
        data = task_create_schema.load(request.get_json() or {})
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    result, error = RoleModuleService.create_department_task(get_jwt_identity(), data)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Department task created", result, 201)


@department_head_bp.route('/tasks/<int:task_id>', methods=['PUT'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def update_task(task_id):
    try:
        data = task_update_schema.load(request.get_json() or {})
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    result, error = RoleModuleService.update_department_task(get_jwt_identity(), task_id, data)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Department task updated", result)


@department_head_bp.route('/tasks/<int:task_id>/status', methods=['PATCH'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def update_task_status(task_id):
    try:
        data = task_status_update_schema.load(request.get_json() or {})
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)
    result, error = RoleModuleService.update_department_task(get_jwt_identity(), task_id, {'status': data['status']})
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Department task status updated", result)


@department_head_bp.route('/tasks/<int:task_id>', methods=['DELETE'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def delete_task(task_id):
    ok, message = RoleModuleService.delete_department_task(get_jwt_identity(), task_id)
    if not ok:
        return error_response(message, status_code=400)
    return success_response(message)


@department_head_bp.route('/workload', methods=['GET'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def workload():
    return _service_response("Department workload", RoleModuleService.department_workload(get_jwt_identity()))


@department_head_bp.route('/delayed-tasks', methods=['GET'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def delayed_tasks():
    data, error = RoleModuleService.department_tasks(get_jwt_identity())
    if error:
        return error_response(error, status_code=404)
    return success_response("Delayed tasks", [
        task for task in data
        if task.get('deadline')
        and task.get('status') not in ['COMPLETED', 'CANCELLED']
        and task.get('deadline') < datetime.utcnow().date().isoformat()
    ])


@department_head_bp.route('/managers-performance', methods=['GET'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def managers_performance():
    return _service_response("Managers performance", RoleModuleService.department_manager_performance(get_jwt_identity()))


@department_head_bp.route('/reports', methods=['GET'])
@jwt_required()
@roles_required(['DEPARTMENT_HEAD'])
def reports():
    report_data, error = RoleModuleService.department_report(get_jwt_identity())
    if error:
        return error_response(error, status_code=404)
    return success_response("Department reports", report_data)
