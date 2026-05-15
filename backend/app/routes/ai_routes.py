from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from app.ai.ai_service import RoleAwareAIService
from app.ai.exceptions import EmptyAIContextError, UnauthorizedAIError
from app.utils.response import error_response, success_response


ai_bp = Blueprint("ai", __name__, url_prefix="/api/ai")


def _current_user():
    user = RoleAwareAIService.current_user(get_jwt_identity())
    if not user or not user.is_active:
        return None
    return user


def _user_or_403():
    user = _current_user()
    if not user:
        return None, error_response("Access denied.", status_code=403)
    return user, None


def _handle_ai_errors(fn):
    try:
        return fn()
    except UnauthorizedAIError as exc:
        return error_response(str(exc), status_code=403)
    except EmptyAIContextError as exc:
        return error_response(str(exc), status_code=404)


@ai_bp.route("/health", methods=["GET"])
@jwt_required()
def health():
    data = RoleAwareAIService.health()
    # Always return 200 — let the frontend decide how to degrade gracefully.
    # Use data["ollama_available"] to show UI hints, not to block features.
    return success_response("AI health", data)


@ai_bp.route("/chat", methods=["POST"])
@jwt_required()
def chat():
    user, error = _user_or_403()
    if error:
        return error
    payload = request.get_json(silent=True) or {}
    message = payload.get("message") or payload.get("query")
    if not message:
        return error_response("Message is required", status_code=400)
    return _handle_ai_errors(lambda: success_response("AI response", RoleAwareAIService.chat(
        user,
        message,
        page_context=payload.get("page_context") or {},
        session_id=payload.get("session_id"),
    )))


@ai_bp.route("/projects/<int:project_id>/summary", methods=["POST"])
@jwt_required()
def project_summary(project_id):
    user, error = _user_or_403()
    if error:
        return error
    return _handle_ai_errors(lambda: success_response("Project summary", RoleAwareAIService.summarize_project(user, project_id)))


@ai_bp.route("/tasks/<int:task_id>/summary", methods=["POST"])
@jwt_required()
def task_summary(task_id):
    user, error = _user_or_403()
    if error:
        return error
    return _handle_ai_errors(lambda: success_response("Task summary", RoleAwareAIService.summarize_task(user, task_id)))


@ai_bp.route("/dashboard/insights", methods=["POST"])
@jwt_required()
def dashboard_insights():
    user, error = _user_or_403()
    if error:
        return error
    payload = request.get_json(silent=True) or {}
    return success_response("Dashboard insights", RoleAwareAIService.dashboard_insights(user, payload.get("page_context")))


@ai_bp.route("/projects/<int:project_id>/risk", methods=["POST"])
@jwt_required()
def project_risk(project_id):
    user, error = _user_or_403()
    if error:
        return error
    return _handle_ai_errors(lambda: success_response("Project risk", RoleAwareAIService.analyze_project_risk(user, project_id)))


@ai_bp.route("/tasks/<int:task_id>/risk", methods=["POST"])
@jwt_required()
def task_risk(task_id):
    user, error = _user_or_403()
    if error:
        return error
    return _handle_ai_errors(lambda: success_response("Task risk", RoleAwareAIService.analyze_task_risk(user, task_id)))


@ai_bp.route("/workload/suggestions", methods=["POST"])
@jwt_required()
def workload_suggestions():
    user, error = _user_or_403()
    if error:
        return error
    return success_response("Workload suggestions", RoleAwareAIService.workload_suggestions(user))


@ai_bp.route("/tasks/assignment-recommendation", methods=["POST"])
@jwt_required()
def assignment_recommendation():
    user, error = _user_or_403()
    if error:
        return error
    data = RoleAwareAIService.workload_suggestions(user)
    return success_response("Assignment recommendation", {
        "summary": data["summary"],
        "suggested_actions": data.get("suggestions", []),
    })


@ai_bp.route("/tasks/generate-description", methods=["POST"])
@jwt_required()
def generate_description():
    user, error = _user_or_403()
    if error:
        return error
    payload = request.get_json(silent=True) or {}
    title = payload.get("title")
    if not title:
        return error_response("Task title is required", status_code=400)
    return _handle_ai_errors(lambda: success_response("Task description", RoleAwareAIService.generate_task_description(
        user,
        title,
        payload.get("description", ""),
        payload.get("project_id"),
    )))


@ai_bp.route("/tasks/generate-acceptance-criteria", methods=["POST"])
@jwt_required()
def generate_acceptance_criteria():
    user, error = _user_or_403()
    if error:
        return error
    payload = request.get_json(silent=True) or {}
    result = RoleAwareAIService.generate_task_description(
        user,
        payload.get("title") or "Task",
        payload.get("description", ""),
        payload.get("project_id"),
    )
    return success_response("Acceptance criteria", {"acceptance_criteria": result.get("acceptance_criteria", [])})


@ai_bp.route("/tasks/<int:task_id>/status-update", methods=["POST"])
@jwt_required()
def status_update(task_id):
    user, error = _user_or_403()
    if error:
        return error
    payload = request.get_json(silent=True) or {}
    return _handle_ai_errors(lambda: success_response("Status update", RoleAwareAIService.generate_status_update(user, task_id, payload.get("note", ""))))


@ai_bp.route("/client/projects/<int:project_id>/summary", methods=["POST"])
@jwt_required()
def client_project_summary(project_id):
    user, error = _user_or_403()
    if error:
        return error
    return _handle_ai_errors(lambda: success_response("Client project summary", RoleAwareAIService.summarize_project(user, project_id, client_safe=True)))


@ai_bp.route("/reports/explain", methods=["POST"])
@jwt_required()
def explain_report():
    user, error = _user_or_403()
    if error:
        return error
    return success_response("Report explanation", RoleAwareAIService.explain_report(user, request.get_json(silent=True) or {}))


@ai_bp.route("/search", methods=["POST"])
@jwt_required()
def search():
    user, error = _user_or_403()
    if error:
        return error
    payload = request.get_json(silent=True) or {}
    message = payload.get("message") or payload.get("query")
    if not message:
        return error_response("Search message is required", status_code=400)
    return success_response("AI search", RoleAwareAIService.parse_search(user, message))


@ai_bp.route("/chat/sessions", methods=["GET"])
@jwt_required()
def chat_sessions():
    user, error = _user_or_403()
    if error:
        return error
    return success_response("AI chat sessions", RoleAwareAIService.sessions(user))


@ai_bp.route("/chat/sessions/<int:session_id>", methods=["GET"])
@jwt_required()
def chat_session(session_id):
    user, error = _user_or_403()
    if error:
        return error
    return _handle_ai_errors(lambda: success_response("AI chat session", RoleAwareAIService.session(user, session_id)))


@ai_bp.route("/chat/sessions/<int:session_id>", methods=["DELETE"])
@jwt_required()
def delete_chat_session(session_id):
    user, error = _user_or_403()
    if error:
        return error
    return _handle_ai_errors(lambda: (RoleAwareAIService.delete_session(user, session_id), success_response("AI chat session deleted"))[1])


@ai_bp.route("/status", methods=["GET"])
@jwt_required()
def status():
    return success_response("AI status", RoleAwareAIService.health())
