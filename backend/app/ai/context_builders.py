from datetime import date

from flask import current_app

from app.ai.role_context import allowed_scope_description, scoped_project_query, scoped_task_query
from app.ai.safety import sanitize_collection, sanitize_dict
from app.models.department import Department
from app.models.project import Project
from app.models.task import Task
from app.models.user import User


def _date(value):
    return value.isoformat() if value else None


def project_summary(project, client_safe=False):
    data = {
        "id": project.id,
        "title": project.title,
        "description": project.description,
        "department_id": project.department_id,
        "manager_id": project.manager_id,
        "client_id": project.client_id,
        "status": project.status,
        "priority": project.priority,
        "start_date": _date(project.start_date),
        "deadline": _date(project.deadline),
        "task_count": len(project.tasks or []),
        "completed_tasks": len([task for task in project.tasks or [] if task.status == "COMPLETED"]),
    }
    return sanitize_dict(data, client_safe=client_safe)


def task_summary(task, client_safe=False):
    data = {
        "id": task.id,
        "title": task.title,
        "description": task.description,
        "project_id": task.project_id,
        "project_title": task.project.title if task.project else None,
        "assigned_to": task.assigned_to,
        "assigned_to_name": task.assignee.name if task.assignee else None,
        "priority": task.priority,
        "status": task.status,
        "progress": task.progress,
        "estimated_hours": task.estimated_hours,
        "start_date": _date(task.start_date),
        "deadline": _date(task.deadline),
    }
    return sanitize_dict(data, client_safe=client_safe)


def build_user_context(user):
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "allowed_scope": allowed_scope_description(user),
    }


def build_ai_context(user, page_context=None, project_id=None, task_id=None, include_users=False):
    max_items = current_app.config.get("AI_MAX_CONTEXT_ITEMS", 25)
    client_safe = user.role == "CLIENT"
    projects = []
    tasks = []

    project_query = scoped_project_query(user)
    task_query = scoped_task_query(user)

    if project_id:
        project_query = project_query.filter(Project.id == project_id)
        task_query = task_query.filter(Task.project_id == project_id)
    if task_id:
        task_query = task_query.filter(Task.id == task_id)

    projects = [project_summary(project, client_safe=client_safe) for project in project_query.limit(max_items).all()]
    tasks = [task_summary(task, client_safe=client_safe) for task in task_query.limit(max_items).all()]

    context = {
        "current_date": date.today().isoformat(),
        "current_user": build_user_context(user),
        "page_context": page_context or {},
        "projects": sanitize_collection(projects, client_safe=client_safe),
        "tasks": sanitize_collection(tasks, client_safe=client_safe),
    }

    if include_users and user.role == "ADMIN":
        context["users"] = [
            sanitize_dict({"id": item.id, "name": item.name, "email": item.email, "role": item.role, "is_active": item.is_active})
            for item in User.query.limit(max_items).all()
        ]

    if user.role == "DEPARTMENT_HEAD":
        departments = Department.query.filter_by(department_head_id=user.id).all()
        context["departments"] = [department.to_dict() for department in departments]

    return context


def context_is_empty(context):
    return not context.get("projects") and not context.get("tasks") and not context.get("users")
