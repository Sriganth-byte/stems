from flask import Blueprint, request
from flask_jwt_extended import jwt_required

from app.services.automation_service import AutomationService
from app.utils.decorators import role_required
from app.utils.response import success_response, error_response


automation_bp = Blueprint('automation', __name__, url_prefix='/api/automation')


@automation_bp.route('/jobs', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def list_jobs():
    return success_response("Automation jobs", AutomationService.list_jobs())


@automation_bp.route('/jobs', methods=['POST'])
@jwt_required()
@role_required('ADMIN')
def create_job():
    data = request.get_json() or {}
    if not data.get('name') or not data.get('job_type'):
        return error_response("name and job_type are required", status_code=400)
    return success_response("Automation job created", AutomationService.create_job(data), 201)


@automation_bp.route('/jobs/<int:job_id>/toggle', methods=['PATCH'])
@jwt_required()
@role_required('ADMIN')
def toggle_job(job_id):
    job, error = AutomationService.toggle_job(job_id, (request.get_json() or {}).get('is_active', True))
    if error:
        return error_response(error, status_code=404)
    return success_response("Automation job updated", job)


@automation_bp.route('/jobs/<int:job_id>/run', methods=['POST'])
@jwt_required()
@role_required('ADMIN')
def run_job(job_id):
    job, error = AutomationService.run_job(job_id)
    if error:
        return error_response(error, status_code=404)
    return success_response("Automation job completed", job)


@automation_bp.route('/run/overdue-check', methods=['POST'])
@jwt_required()
@role_required('ADMIN')
def overdue_check():
    return success_response("Overdue check completed", AutomationService.run_overdue_check())


@automation_bp.route('/run/deadline-reminders', methods=['POST'])
@jwt_required()
@role_required('ADMIN')
def deadline_reminders():
    return success_response("Deadline reminders completed", AutomationService.run_deadline_reminders())


@automation_bp.route('/run/workload-check', methods=['POST'])
@jwt_required()
@role_required('ADMIN')
def workload_check():
    return success_response("Workload check completed", AutomationService.run_workload_check())


@automation_bp.route('/run/daily-summary', methods=['POST'])
@jwt_required()
@role_required('ADMIN')
def daily_summary():
    return success_response("Daily summary completed", AutomationService.run_by_type('daily_summary'))
