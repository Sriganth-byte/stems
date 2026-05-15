from datetime import date, timedelta

from flask import Blueprint
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func
from app.services.dashboard_service import DashboardService
from app.utils.response import success_response, error_response
from app.utils.decorators import role_required
from app.models.user import User
from app.extensions import db
from app.models.department import Department
from app.models.project import Project
from app.models.task import Task

dashboard_bp = Blueprint('dashboard', __name__, url_prefix='/api/dashboard')


@dashboard_bp.route('/public/landing-metrics', methods=['GET'])
def get_public_landing_metrics():
    today = date.today()
    due_soon_end = today + timedelta(days=7)

    total_tasks = Task.query.count()
    completed_tasks = Task.query.filter_by(status='COMPLETED').count()
    active_tasks = Task.query.filter(Task.status != 'COMPLETED').count()
    overdue_tasks = Task.query.filter(Task.deadline < today, Task.status != 'COMPLETED').count()
    due_soon_tasks = Task.query.filter(
        Task.deadline >= today,
        Task.deadline <= due_soon_end,
        Task.status != 'COMPLETED'
    ).count()

    total_projects = Project.query.count()
    client_projects = Project.query.filter(Project.client_id.isnot(None)).count()
    internal_projects = Project.query.filter(Project.client_id.is_(None)).count()
    avg_progress = db.session.query(func.round(func.avg(Task.progress), 1)).scalar() or 0
    completion_rate = round((completed_tasks / total_tasks) * 100, 1) if total_tasks else 0

    data = {
        'totals': {
            'users': User.query.count(),
            'active_users': User.query.filter_by(is_active=True).count(),
            'departments': Department.query.count(),
            'projects': total_projects,
            'tasks': total_tasks,
            'active_tasks': active_tasks,
            'completed_tasks': completed_tasks,
            'overdue_tasks': overdue_tasks,
            'due_soon_tasks': due_soon_tasks,
            'client_projects': client_projects,
            'internal_projects': internal_projects,
            'avg_task_progress': float(avg_progress),
            'completion_rate': completion_rate,
        },
        'users_by_role': dict(db.session.query(User.role, func.count(User.id)).group_by(User.role).all()),
        'projects_by_status': dict(db.session.query(Project.status, func.count(Project.id)).group_by(Project.status).all()),
        'projects_by_priority': dict(db.session.query(Project.priority, func.count(Project.id)).group_by(Project.priority).all()),
        'tasks_by_status': dict(db.session.query(Task.status, func.count(Task.id)).group_by(Task.status).all()),
        'tasks_by_priority': dict(db.session.query(Task.priority, func.count(Task.id)).group_by(Task.priority).all()),
        'generated_at': date.today().isoformat(),
    }
    return success_response("Public landing metrics", data)

@dashboard_bp.route('/admin', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def get_admin_dashboard():
    dashboard = DashboardService.get_admin_dashboard()
    return success_response("Admin dashboard", dashboard)

@dashboard_bp.route('/department-head', methods=['GET'])
@jwt_required()
@role_required('DEPARTMENT_HEAD')
def get_department_head_dashboard():
    user_id = get_jwt_identity()
    dashboard = DashboardService.get_department_head_dashboard(user_id)
    if not dashboard:
        return error_response("Department not found", status_code=404)
    return success_response("Department Head dashboard", dashboard)

@dashboard_bp.route('/project-manager', methods=['GET'])
@jwt_required()
@role_required('PROJECT_MANAGER')
def get_project_manager_dashboard():
    user_id = get_jwt_identity()
    dashboard = DashboardService.get_project_manager_dashboard(user_id)
    return success_response("Project Manager dashboard", dashboard)

@dashboard_bp.route('/employee', methods=['GET'])
@jwt_required()
@role_required('EMPLOYEE')
def get_employee_dashboard():
    user_id = get_jwt_identity()
    dashboard = DashboardService.get_employee_dashboard(user_id)
    return success_response("Employee dashboard", dashboard)

@dashboard_bp.route('/client', methods=['GET'])
@jwt_required()
@role_required('CLIENT')
def get_client_dashboard():
    user_id = get_jwt_identity()
    dashboard = DashboardService.get_client_dashboard(user_id)
    return success_response("Client dashboard", dashboard)

@dashboard_bp.route('/viewer', methods=['GET'])
@jwt_required()
@role_required('VIEWER')
def get_viewer_dashboard():
    user_id = get_jwt_identity()
    dashboard = DashboardService.get_viewer_dashboard(user_id)
    return success_response("Viewer dashboard", dashboard)
