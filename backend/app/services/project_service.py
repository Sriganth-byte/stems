from datetime import datetime
from app.models.project import Project
from app.models.task import Task
from app.models.user import User
from app.models.department import Department
from app.models.employee_profile import EmployeeProfile
from app.models.client_workflow import ClientFeedback
from app.extensions import db
from app.utils.permissions import PermissionChecker

class ProjectService:
    @staticmethod
    def create_project(data, user_id):
        user = db.session.get(User, user_id)
        if not user or not user.is_active:
            return None, "Access denied"

        if user.role == 'PROJECT_MANAGER':
            data['manager_id'] = user.id
        elif user.role == 'DEPARTMENT_HEAD':
            department = Department.query.filter_by(department_head_id=user.id).first()
            if not department:
                return None, "Department not found"
            data['department_id'] = department.id
        elif user.role != 'ADMIN':
            return None, "Access denied"

        project = Project(**data)
        db.session.add(project)
        db.session.commit()
        return project.to_dict(), None

    @staticmethod
    def get_project(project_id, user_id=None):
        project = db.session.get(Project, project_id)
        if not project:
            return None
        if user_id is None:
            return project
        user = db.session.get(User, user_id)
        if not user or not PermissionChecker.can_view_project(user, project):
            return None
        return project

    @staticmethod
    def get_all_projects(page=1, per_page=20, status=None, department_id=None, user_id=None):
        query = Project.query
        user = db.session.get(User, user_id) if user_id else None
        if user:
            if user.role == 'DEPARTMENT_HEAD':
                department = Department.query.filter_by(department_head_id=user.id).first()
                if not department:
                    return Project.query.filter(False).paginate(page=page, per_page=per_page, error_out=False)
                query = query.filter(Project.department_id == department.id)
            elif user.role == 'PROJECT_MANAGER':
                query = query.filter(Project.manager_id == user.id)
            elif user.role == 'EMPLOYEE':
                query = query.join(Task).filter(Task.assigned_to == user.id).distinct()
            elif user.role == 'CLIENT':
                query = query.filter(Project.client_id == user.id)
            elif user.role not in ['ADMIN', 'VIEWER']:
                query = query.filter(False)
        if status:
            query = query.filter_by(status=status)
        if department_id:
            query = query.filter_by(department_id=department_id)
        return query.paginate(page=page, per_page=per_page, error_out=False)

    @staticmethod
    def update_project(project_id, data, user_id=None):
        project = db.session.get(Project, project_id)
        if not project:
            return None, "Project not found"
        if user_id is not None:
            user = db.session.get(User, user_id)
            if not user or not PermissionChecker.can_manage_project(user, project):
                return None, "Access denied"

        for key, value in data.items():
            if hasattr(project, key) and key not in ['id', 'created_at']:
                setattr(project, key, value)

        db.session.commit()
        return project.to_dict(), None

    @staticmethod
    def delete_project(project_id):
        project = db.session.get(Project, project_id)
        if not project:
            return False, "Project not found"

        db.session.delete(project)
        db.session.commit()
        return True, None

    @staticmethod
    def get_project_tasks(project_id):
        tasks = Task.query.filter_by(project_id=project_id).all()
        return [t.to_dict() for t in tasks]

    @staticmethod
    def get_project_tasks_for_user(project_id, user_id):
        project = ProjectService.get_project(project_id, user_id)
        if not project:
            return None
        user = db.session.get(User, user_id)
        query = Task.query.filter_by(project_id=project_id)
        if user.role == 'EMPLOYEE':
            query = query.filter_by(assigned_to=user.id)
        return [t.to_dict() for t in query.all()]

    @staticmethod
    def get_project_stats(project_id):
        project = db.session.get(Project, project_id)
        if not project:
            return None

        tasks = Task.query.filter_by(project_id=project_id).all()
        total_tasks = len(tasks)
        completed_tasks = len([t for t in tasks if t.status == 'COMPLETED'])
        in_progress_tasks = len([t for t in tasks if t.status == 'IN_PROGRESS'])
        pending_tasks = len([t for t in tasks if t.status in ['PENDING', 'ASSIGNED']])
        delayed_tasks = len([t for t in tasks if t.status == 'DELAYED'])

        progress_percentage = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0

        return {
            'total_tasks': total_tasks,
            'completed_tasks': completed_tasks,
            'in_progress_tasks': in_progress_tasks,
            'pending_tasks': pending_tasks,
            'delayed_tasks': delayed_tasks,
            'progress_percentage': round(progress_percentage, 2)
        }

    @staticmethod
    def get_client_projects(client_id):
        projects = Project.query.filter_by(client_id=client_id).all()
        return [p.to_dict() for p in projects]

    @staticmethod
    def add_feedback(project_id, user_id, feedback):
        project = Project.query.filter_by(id=project_id, client_id=user_id).first()
        if not project:
            return None, "Project not found"

        record = ClientFeedback(project_id=project_id, client_id=user_id, feedback=feedback)
        db.session.add(record)
        db.session.commit()
        return record.to_dict(), None
