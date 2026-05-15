from flask import Blueprint
from flask_jwt_extended import jwt_required
from app.services.dashboard_service import DashboardService
from app.services.admin_service import AdminService
from app.services.project_service import ProjectService
from app.services.task_service import TaskService
from app.utils.response import success_response
from app.utils.decorators import role_required

viewer_bp = Blueprint('viewer', __name__, url_prefix='/api/viewer')

@viewer_bp.route('/dashboard', methods=['GET'])
@jwt_required()
@role_required('VIEWER')
def get_viewer_dashboard():
    dashboard = DashboardService.get_viewer_dashboard(0)
    return success_response("Viewer dashboard", dashboard)

@viewer_bp.route('/reports', methods=['GET'])
@jwt_required()
@role_required('VIEWER')
def get_viewer_reports():
    # TODO: Implement based on specific permissions
    return success_response("Viewer reports", {
        "message": "Reports access is limited. Contact admin for permissions.",
        "available_reports": []
    })

@viewer_bp.route('/projects', methods=['GET'])
@jwt_required()
@role_required('VIEWER')
def get_viewer_projects():
    pagination = ProjectService.get_all_projects(user_id=None)
    return success_response("Viewer projects", [AdminService._project_enriched_dict(p) for p in pagination.items])

@viewer_bp.route('/tasks', methods=['GET'])
@jwt_required()
@role_required('VIEWER')
def get_viewer_tasks():
    pagination = TaskService.get_all_tasks(user_id=None)
    return success_response("Viewer tasks", [AdminService._task_enriched_dict(t) for t in pagination.items])
