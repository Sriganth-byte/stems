from app.ai.tools import get_user_tasks, get_project_status


def retrieve_user_context(user_id):
    return {'tasks': get_user_tasks(user_id)}


def retrieve_project_context(project_id):
    return {'project': get_project_status(project_id)}
