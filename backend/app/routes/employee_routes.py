from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.services.dashboard_service import DashboardService
from app.services.task_service import TaskService
from app.services.user_service import UserService
from app.utils.response import success_response, error_response, paginated_response
from app.utils.decorators import roles_required

employee_bp = Blueprint('employee', __name__, url_prefix='/api/employees')

@employee_bp.route('/me/dashboard', methods=['GET'])
@jwt_required()
@roles_required(['EMPLOYEE', 'PROJECT_MANAGER', 'DEPARTMENT_HEAD', 'ADMIN'])
def get_my_dashboard():
    user_id = get_jwt_identity()
    dashboard = DashboardService.get_employee_dashboard(user_id)
    return success_response("Employee dashboard", dashboard)

@employee_bp.route('/me/tasks', methods=['GET'])
@jwt_required()
@roles_required(['EMPLOYEE', 'PROJECT_MANAGER', 'DEPARTMENT_HEAD', 'ADMIN'])
def get_my_tasks():
    user_id = get_jwt_identity()
    tasks = TaskService.get_employee_tasks(user_id)
    return success_response("My tasks", tasks)

@employee_bp.route('/me/performance', methods=['GET'])
@jwt_required()
@roles_required(['EMPLOYEE'])
def get_my_performance():
    user_id = get_jwt_identity()
    dashboard = DashboardService.get_employee_dashboard(user_id)
    return success_response("Employee performance", dashboard)

@employee_bp.route('/me/profile', methods=['GET'])
@jwt_required()
@roles_required(['EMPLOYEE', 'PROJECT_MANAGER', 'DEPARTMENT_HEAD', 'ADMIN'])
def get_my_profile():
    user_id = get_jwt_identity()
    profile = UserService.get_employee_profile(user_id)
    if not profile:
        return error_response("Profile not found", status_code=404)
    return success_response("Profile", profile.to_dict())

@employee_bp.route('/<int:employee_id>/tasks', methods=['GET'])
@jwt_required()
@roles_required(['PROJECT_MANAGER', 'DEPARTMENT_HEAD', 'ADMIN'])
def get_employee_tasks(employee_id):
    tasks = TaskService.get_employee_tasks(employee_id)
    return success_response("Employee tasks", tasks)