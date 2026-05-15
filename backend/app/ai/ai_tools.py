from datetime import date, timedelta

from app.ai.context_builders import project_summary, task_summary
from app.ai.role_context import scoped_project_query, scoped_task_query
from app.models.project import Project
from app.models.task import Task


def _apply_text_filter(query, model, text):
    if not text:
        return query
    pattern = f"%{text}%"
    return query.filter(model.title.ilike(pattern))


def _apply_task_filters(query, filters):
    filters = filters or {}
    if filters.get("priority"):
        query = query.filter(Task.priority == str(filters["priority"]).upper())
    if filters.get("status"):
        query = query.filter(Task.status == str(filters["status"]).upper())
    if filters.get("overdue"):
        query = query.filter(Task.deadline < date.today(), Task.status != "COMPLETED")
    if filters.get("due_within_days"):
        try:
            days = int(filters["due_within_days"])
            query = query.filter(Task.deadline <= date.today() + timedelta(days=days))
        except (TypeError, ValueError):
            pass
    return _apply_text_filter(query, Task, filters.get("query"))


def search_projects_tool(user, query=None, filters=None):
    project_query = scoped_project_query(user)
    filters = filters or {}
    if filters.get("status"):
        project_query = project_query.filter(Project.status == str(filters["status"]).upper())
    if filters.get("priority"):
        project_query = project_query.filter(Project.priority == str(filters["priority"]).upper())
    if filters.get("overdue"):
        project_query = project_query.filter(Project.deadline < date.today(), Project.status != "COMPLETED")
    project_query = _apply_text_filter(project_query, Project, query or filters.get("query"))
    return [project_summary(project, client_safe=user.role == "CLIENT") for project in project_query.limit(25).all()]


def search_tasks_tool(user, query=None, filters=None):
    task_query = _apply_task_filters(scoped_task_query(user), {**(filters or {}), "query": query or (filters or {}).get("query")})
    return [task_summary(task, client_safe=user.role == "CLIENT") for task in task_query.limit(25).all()]


def get_project_summary_tool(user, project_id):
    project = scoped_project_query(user).filter(Project.id == project_id).first()
    return project_summary(project, client_safe=user.role == "CLIENT") if project else None


def get_task_summary_tool(user, task_id):
    task = scoped_task_query(user).filter(Task.id == task_id).first()
    return task_summary(task, client_safe=user.role == "CLIENT") if task else None


def get_dashboard_metrics_tool(user):
    tasks = scoped_task_query(user).all()
    projects = scoped_project_query(user).all()
    return {
        "projects": len(projects),
        "tasks": len(tasks),
        "blocked_tasks": len([task for task in tasks if task.status == "BLOCKED"]),
        "overdue_tasks": len([task for task in tasks if task.deadline and task.deadline < date.today() and task.status != "COMPLETED"]),
        "completed_tasks": len([task for task in tasks if task.status == "COMPLETED"]),
    }


def suggest_task_priority(task_data):
    text = " ".join(str(task_data.get(key, "")) for key in ("title", "description", "deadline")).lower()
    if any(word in text for word in ("urgent", "blocked", "critical", "security")):
        return "URGENT"
    if any(word in text for word in ("soon", "risk", "client")):
        return "HIGH"
    return "MEDIUM"
