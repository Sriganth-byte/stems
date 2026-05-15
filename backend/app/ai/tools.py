from app.models.project import Project
from app.models.task import Task
from app.models.user import User


def get_user_tasks(user_id):
    return [task.to_dict() for task in Task.query.filter_by(assigned_to=user_id).all()]


def get_employee_workload(employee_id):
    active = Task.query.filter(Task.assigned_to == employee_id, Task.status.notin_(['COMPLETED', 'CANCELLED'])).count()
    critical = Task.query.filter(Task.assigned_to == employee_id, Task.priority == 'CRITICAL', Task.status.notin_(['COMPLETED', 'CANCELLED'])).count()
    user = User.query.get(employee_id)
    return {'employee_id': employee_id, 'employee_name': user.name if user else None, 'active_tasks': active, 'critical_tasks': critical}


def get_project_status(project_id):
    project = Project.query.get(project_id)
    if not project:
        return None
    tasks = Task.query.filter_by(project_id=project_id)
    total = tasks.count()
    completed = tasks.filter_by(status='COMPLETED').count()
    return {**project.to_dict(), 'progress': round((completed / total * 100) if total else 0, 2)}


def get_delayed_tasks(scope=None):
    return [task.to_dict() for task in Task.query.filter_by(status='DELAYED').all()]
