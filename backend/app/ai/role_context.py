from app.models.department import Department
from app.models.project import Project
from app.models.task import Task


def allowed_scope_description(user):
    scopes = {
        "ADMIN": "all system projects, tasks, departments, reports, and users except sensitive secret fields",
        "DEPARTMENT_HEAD": "only projects, tasks, and employees in departments headed by the current user",
        "PROJECT_MANAGER": "only projects assigned to the current manager and tasks under those projects",
        "EMPLOYEE": "only tasks assigned to the current employee",
        "CLIENT": "only the current client's projects with client-safe fields",
        "VIEWER": "read-only visible summary data",
    }
    return scopes.get(user.role, "no AI data scope")


def department_ids_for_head(user):
    # Primary lookup: departments where user is set as the department_head
    dept_ids = [d.id for d in Department.query.filter_by(department_head_id=user.id).all()]
    if dept_ids:
        return dept_ids
    # Fallback: look up via EmployeeProfile.department_id (some setups use this path)
    from app.models.employee_profile import EmployeeProfile
    profile = EmployeeProfile.query.filter_by(user_id=user.id).first()
    if profile and profile.department_id:
        return [profile.department_id]
    return []


def scoped_project_query(user):
    query = Project.query
    if user.role == "ADMIN":
        return query
    if user.role == "DEPARTMENT_HEAD":
        return query.filter(Project.department_id.in_(department_ids_for_head(user)))
    if user.role == "PROJECT_MANAGER":
        return query.filter(Project.manager_id == user.id)
    if user.role == "EMPLOYEE":
        return query.join(Task).filter(Task.assigned_to == user.id).distinct()
    if user.role == "CLIENT":
        return query.filter(Project.client_id == user.id)
    if user.role == "VIEWER":
        return query
    return query.filter(False)


def scoped_task_query(user):
    query = Task.query.join(Project)
    if user.role == "ADMIN":
        return Task.query
    if user.role == "DEPARTMENT_HEAD":
        return query.filter(Project.department_id.in_(department_ids_for_head(user)))
    if user.role == "PROJECT_MANAGER":
        return query.filter(Project.manager_id == user.id)
    if user.role == "EMPLOYEE":
        return Task.query.filter(Task.assigned_to == user.id)
    if user.role == "CLIENT":
        return query.filter(Project.client_id == user.id)
    if user.role == "VIEWER":
        return Task.query
    return Task.query.filter(False)


def can_access_project(user, project_id):
    return scoped_project_query(user).filter(Project.id == project_id).first() is not None


def can_access_task(user, task_id):
    return scoped_task_query(user).filter(Task.id == task_id).first() is not None


def can_suggest_actions(user):
    return user.role not in ("CLIENT", "VIEWER")
