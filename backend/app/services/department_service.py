from app.models.department import Department
from app.models.user import User
from app.models.employee_profile import EmployeeProfile
from app.models.project import Project
from app.models.task import Task
from app.extensions import db
from sqlalchemy import func

class DepartmentService:
    @staticmethod
    def create_department(name, description=None, department_head_id=None):
        if Department.query.filter_by(name=name).first():
            return None, "Department name already exists"

        department = Department(
            name=name,
            description=description,
            department_head_id=department_head_id
        )
        db.session.add(department)
        db.session.commit()

        return department.to_dict(), None

    @staticmethod
    def get_department(department_id):
        return db.session.get(Department, department_id)

    @staticmethod
    def get_all_departments(page=1, per_page=20):
        return Department.query.paginate(page=page, per_page=per_page, error_out=False)

    @staticmethod
    def update_department(department_id, data):
        department = db.session.get(Department, department_id)
        if not department:
            return None, "Department not found"

        if 'name' in data:
            if Department.query.filter(Department.name == data['name'], Department.id != department_id).first():
                return None, "Department name already exists"
            department.name = data['name']
        if 'description' in data:
            department.description = data['description']
        if 'department_head_id' in data:
            department.department_head_id = data['department_head_id']

        db.session.commit()
        return department.to_dict(), None

    @staticmethod
    def delete_department(department_id):
        department = db.session.get(Department, department_id)
        if not department:
            return False, "Department not found"

        db.session.delete(department)
        db.session.commit()
        return True, None

    @staticmethod
    def get_department_employees(department_id):
        profiles = EmployeeProfile.query.filter_by(department_id=department_id).all()
        return [p.user.to_dict() for p in profiles]

    @staticmethod
    def get_department_projects(department_id):
        projects = Project.query.filter_by(department_id=department_id).all()
        return [p.to_dict() for p in projects]

    @staticmethod
    def get_department_stats(department_id):
        employees = EmployeeProfile.query.filter_by(department_id=department_id).count()
        projects = Project.query.filter_by(department_id=department_id).count()
        active_projects = Project.query.filter_by(department_id=department_id, status='ACTIVE').count()

        tasks_query = db.session.query(Task).join(Project).filter(Project.department_id == department_id)
        total_tasks = tasks_query.count()
        completed_tasks = tasks_query.filter(Task.status == 'COMPLETED').count()
        delayed_tasks = tasks_query.filter(Task.status == 'DELAYED').count()
        pending_tasks = tasks_query.filter(Task.status.in_(['PENDING', 'ASSIGNED'])).count()

        return {
            'employees': employees,
            'total_projects': projects,
            'active_projects': active_projects,
            'total_tasks': total_tasks,
            'completed_tasks': completed_tasks,
            'delayed_tasks': delayed_tasks,
            'pending_tasks': pending_tasks
        }