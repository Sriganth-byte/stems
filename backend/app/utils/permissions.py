from functools import wraps
from flask import jsonify
from flask_jwt_extended import get_jwt_identity
from app.models.user import User
from app.models.department import Department
from app.models.employee_profile import EmployeeProfile
from app.models.task import Task
from app.extensions import db

class PermissionChecker:
    @staticmethod
    def can_manage_user(user, target_user):
        if user.role == 'ADMIN':
            return True
        return False

    @staticmethod
    def can_manage_department(user, department_id):
        if user.role == 'ADMIN':
            return True
        if user.role == 'DEPARTMENT_HEAD':
            dept = db.session.get(Department, department_id)
            return dept and dept.department_head_id == user.id
        return False

    @staticmethod
    def can_view_department(user, department_id):
        if user.role == 'ADMIN':
            return True
        if user.role == 'DEPARTMENT_HEAD':
            dept = db.session.get(Department, department_id)
            return dept and dept.department_head_id == user.id
        if user.role == 'PROJECT_MANAGER':
            emp = EmployeeProfile.query.filter_by(user_id=user.id).first()
            return emp and emp.department_id == department_id
        return False

    @staticmethod
    def can_manage_project(user, project):
        if user.role == 'ADMIN':
            return True
        if user.role == 'DEPARTMENT_HEAD':
            dept = db.session.get(Department, project.department_id)
            return dept and dept.department_head_id == user.id
        if user.role == 'PROJECT_MANAGER':
            return project.manager_id == user.id
        return False

    @staticmethod
    def can_view_project(user, project):
        if user.role == 'ADMIN':
            return True
        if user.role == 'DEPARTMENT_HEAD':
            dept = db.session.get(Department, project.department_id)
            return dept and dept.department_head_id == user.id
        if user.role == 'PROJECT_MANAGER':
            return project.manager_id == user.id
        if user.role == 'EMPLOYEE':
            return Task.query.filter_by(project_id=project.id, assigned_to=user.id).first() is not None
        if user.role == 'CLIENT':
            return project.client_id == user.id
        if user.role == 'VIEWER':
            return True
        return False

    @staticmethod
    def can_manage_task(user, task):
        if user.role == 'ADMIN':
            return True
        if user.role == 'PROJECT_MANAGER':
            project = task.project
            return project.manager_id == user.id
        if user.role == 'DEPARTMENT_HEAD':
            if not task.project:
                return False
            # Use the same fallback as RoleModuleService.get_department_for_head
            department = Department.query.filter_by(department_head_id=user.id).first()
            if not department:
                profile = EmployeeProfile.query.filter_by(user_id=user.id).first()
                if profile and profile.department_id:
                    department = db.session.get(Department, profile.department_id)
            if not department:
                return False
            return task.project.department_id == department.id
        return False

    @staticmethod
    def can_view_task(user, task):
        if user.role == 'ADMIN':
            return True
        if user.role == 'DEPARTMENT_HEAD':
            return PermissionChecker.can_view_project(user, task.project)
        if user.role == 'PROJECT_MANAGER':
            return task.project and task.project.manager_id == user.id
        if user.role == 'EMPLOYEE':
            return task.assigned_to == user.id
        if user.role == 'CLIENT':
            return task.project and task.project.client_id == user.id
        if user.role == 'VIEWER':
            return True
        return False

    @staticmethod
    def can_update_task_progress(user, task):
        if user.role == 'EMPLOYEE':
            return task.assigned_to == user.id
        return False

    @staticmethod
    def can_approve_task(user, task):
        if user.role == 'ADMIN':
            return True
        if user.role == 'PROJECT_MANAGER':
            project = task.project
            return project and project.manager_id == user.id
        if user.role == 'DEPARTMENT_HEAD':
            return task.project and PermissionChecker.can_manage_project(user, task.project)
        return False


def check_permission(permission_fn):
    def wrapper(fn):
        @wraps(fn)
        def decorator(*args, **kwargs):
            identity = get_jwt_identity()
            user = db.session.get(User, identity)
            if not user or not user.is_active:
                return jsonify({
                    "success": False,
                    "message": "Access denied."
                }), 403
            return fn(*args, **kwargs)
        return decorator
    return decorator

# TODO: Add more granular permission checks
# TODO: Add department-scoped permission checks
# TODO: Add project-scoped permission checks
