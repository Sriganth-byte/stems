from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.services.department_service import DepartmentService
from app.services.dashboard_service import DashboardService
from app.utils.response import success_response, error_response, paginated_response
from app.utils.decorators import role_required, roles_required
from app.models.department import Department

department_bp = Blueprint('department', __name__, url_prefix='/api/departments')

@department_bp.route('/my-department/dashboard', methods=['GET'])
@jwt_required()
@role_required('DEPARTMENT_HEAD')
def get_my_department_dashboard():
    user_id = get_jwt_identity()
    dashboard = DashboardService.get_department_head_dashboard(user_id)
    if not dashboard:
        return error_response("Department not found", status_code=404)

    return success_response("Department dashboard", dashboard)

@department_bp.route('/my-department/projects', methods=['GET'])
@jwt_required()
@role_required('DEPARTMENT_HEAD')
def get_my_department_projects():
    user_id = get_jwt_identity()
    department = Department.query.filter_by(department_head_id=user_id).first()
    if not department:
        return error_response("Department not found", status_code=404)

    projects = DepartmentService.get_department_projects(department.id)
    return success_response("Department projects", projects)

@department_bp.route('/my-department/employees', methods=['GET'])
@jwt_required()
@role_required('DEPARTMENT_HEAD')
def get_my_department_employees():
    user_id = get_jwt_identity()
    department = Department.query.filter_by(department_head_id=user_id).first()
    if not department:
        return error_response("Department not found", status_code=404)

    employees = DepartmentService.get_department_employees(department.id)
    return success_response("Department employees", employees)

@department_bp.route('/my-department/performance', methods=['GET'])
@jwt_required()
@role_required('DEPARTMENT_HEAD')
def get_my_department_performance():
    user_id = get_jwt_identity()
    department = Department.query.filter_by(department_head_id=user_id).first()
    if not department:
        return error_response("Department not found", status_code=404)

    stats = DepartmentService.get_department_stats(department.id)
    return success_response("Department performance", stats)

@department_bp.route('/<int:department_id>/stats', methods=['GET'])
@jwt_required()
@roles_required(['ADMIN', 'DEPARTMENT_HEAD'])
def get_department_stats(department_id):
    stats = DepartmentService.get_department_stats(department_id)
    return success_response("Department stats", stats)

@department_bp.route('/<int:department_id>/employees', methods=['GET'])
@jwt_required()
@roles_required(['ADMIN', 'DEPARTMENT_HEAD'])
def get_department_employees(department_id):
    employees = DepartmentService.get_department_employees(department_id)
    return success_response("Department employees", employees)

@department_bp.route('/<int:department_id>/projects', methods=['GET'])
@jwt_required()
@roles_required(['ADMIN', 'DEPARTMENT_HEAD'])
def get_department_projects(department_id):
    projects = DepartmentService.get_department_projects(department_id)
    return success_response("Department projects", projects)