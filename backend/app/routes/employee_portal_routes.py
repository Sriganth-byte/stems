from datetime import date
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.services.dashboard_service import DashboardService
from app.services.admin_service import AdminService
from app.services.task_service import TaskService
from app.utils.decorators import role_required
from app.utils.response import success_response, error_response


employee_portal_bp = Blueprint('employee_portal', __name__, url_prefix='/api/employee')


@employee_portal_bp.route('/dashboard', methods=['GET'])
@jwt_required()
@role_required('EMPLOYEE')
def dashboard():
    return success_response("Employee dashboard", DashboardService.get_employee_dashboard(get_jwt_identity()))


@employee_portal_bp.route('/tasks', methods=['GET'])
@jwt_required()
@role_required('EMPLOYEE')
def tasks():
    tasks = TaskService.get_employee_task_models(get_jwt_identity())
    return success_response("Employee tasks", [AdminService._task_enriched_dict(task) for task in tasks])


@employee_portal_bp.route('/tasks/<int:task_id>', methods=['GET'])
@jwt_required()
@role_required('EMPLOYEE')
def task_details(task_id):
    task = TaskService.get_task_for_user(task_id, get_jwt_identity())
    if not task:
        return error_response("Task not found", status_code=404)
    return success_response("Task details", AdminService._task_enriched_dict(task))


@employee_portal_bp.route('/tasks/<int:task_id>/progress', methods=['PATCH'])
@jwt_required()
@role_required('EMPLOYEE')
def update_progress(task_id):
    data = request.get_json() or {}
    task, error = TaskService.update_task_progress(task_id, data.get('progress'), get_jwt_identity(), data.get('note'))
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Progress updated", task)


@employee_portal_bp.route('/tasks/<int:task_id>/status', methods=['PATCH'])
@jwt_required()
@role_required('EMPLOYEE')
def update_status(task_id):
    data = request.get_json() or {}
    task, error = TaskService.update_task_status(task_id, data.get('status'), get_jwt_identity())
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Status updated", task)


@employee_portal_bp.route('/tasks/<int:task_id>/submit', methods=['POST'])
@jwt_required()
@role_required('EMPLOYEE')
def submit(task_id):
    task, error = TaskService.submit_task(task_id, get_jwt_identity())
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Task submitted", task)


@employee_portal_bp.route('/tasks/<int:task_id>/blocker', methods=['POST'])
@jwt_required()
@role_required('EMPLOYEE')
def blocker(task_id):
    data = request.get_json() or {}
    result, error = TaskService.report_blocker(task_id, get_jwt_identity(), data.get('title'), data.get('description'))
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Blocker reported", result, 201)


@employee_portal_bp.route('/tasks/<int:task_id>/notes', methods=['POST'])
@jwt_required()
@role_required('EMPLOYEE')
def notes(task_id):
    data = request.get_json() or {}
    comment, error = TaskService.add_comment(task_id, get_jwt_identity(), data.get('note') or data.get('comment'), 'PRIVATE')
    if error:
        return error_response(error, status_code=404 if error == "Task not found" else 400)
    return success_response("Note added", comment, 201)


@employee_portal_bp.route('/tasks/<int:task_id>/request-extension', methods=['POST'])
@jwt_required()
@role_required('EMPLOYEE')
def request_extension(task_id):
    data = request.get_json() or {}
    try:
        requested_deadline = date.fromisoformat(data.get('requested_deadline'))
    except Exception:
        return error_response("Valid requested_deadline is required", status_code=400)
    result, error = TaskService.request_deadline_extension(
        task_id, get_jwt_identity(), requested_deadline, data.get('reason', '')
    )
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Deadline extension requested", result, 201)


@employee_portal_bp.route('/performance', methods=['GET'])
@jwt_required()
@role_required('EMPLOYEE')
def performance():
    return success_response("Employee performance", DashboardService.get_employee_dashboard(get_jwt_identity()))
