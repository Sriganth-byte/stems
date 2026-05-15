from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.services.project_service import ProjectService
from app.services.dashboard_service import DashboardService
from app.services.admin_service import AdminService
from app.models.attachment import ProjectAttachment
from app.models.client_workflow import ClientApproval, ClientFeedback
from app.models.project_milestone import ProjectMilestone
from app.models.task_comment import TaskComment
from app.models.task import Task
from app.extensions import db
from app.utils.response import success_response, error_response
from app.utils.decorators import role_required
from app.models.project import Project

client_bp = Blueprint('client', __name__, url_prefix='/api/client')

@client_bp.route('/projects', methods=['GET'])
@jwt_required()
@role_required('CLIENT')
def get_client_projects():
    user_id = get_jwt_identity()
    projects = Project.query.filter_by(client_id=user_id).all()
    return success_response("Client projects", [client_safe_project(project) for project in projects])

@client_bp.route('/projects/<int:project_id>', methods=['GET'])
@jwt_required()
@role_required('CLIENT')
def get_client_project(project_id):
    user_id = get_jwt_identity()
    project = Project.query.filter_by(id=project_id, client_id=user_id).first()
    if not project:
        return error_response("Project not found", status_code=404)

    return success_response("Project details", client_safe_project(project, include_tasks=True))

@client_bp.route('/projects/<int:project_id>/feedback', methods=['POST'])
@jwt_required()
@role_required('CLIENT')
def add_project_feedback(project_id):
    user_id = get_jwt_identity()
    data = request.get_json()
    feedback = data.get('feedback')

    if not feedback:
        return error_response("Feedback is required", status_code=400)

    result, error = ProjectService.add_feedback(project_id, user_id, feedback)
    if error:
        return error_response(error, status_code=400)

    return success_response("Feedback submitted", result)

@client_bp.route('/projects/<int:project_id>/milestones', methods=['GET'])
@jwt_required()
@role_required('CLIENT')
def get_project_milestones(project_id):
    user_id = get_jwt_identity()
    project = Project.query.filter_by(id=project_id, client_id=user_id).first()
    if not project:
        return error_response("Project not found", status_code=404)
    milestones = ProjectMilestone.query.filter_by(project_id=project_id).order_by(ProjectMilestone.due_date.asc()).all()
    return success_response("Project milestones", [m.to_dict() for m in milestones])

@client_bp.route('/projects/<int:project_id>/deliverables', methods=['GET'])
@jwt_required()
@role_required('CLIENT')
def get_project_deliverables(project_id):
    user_id = get_jwt_identity()
    project = Project.query.filter_by(id=project_id, client_id=user_id).first()
    if not project:
        return error_response("Project not found", status_code=404)
    files = ProjectAttachment.query.filter_by(project_id=project_id, visibility='CLIENT_VISIBLE').all()
    return success_response("Project deliverables", [f.to_dict() for f in files])

@client_bp.route('/projects/<int:project_id>/comments', methods=['GET'])
@jwt_required()
@role_required('CLIENT')
def get_project_comments(project_id):
    user_id = get_jwt_identity()
    project = Project.query.filter_by(id=project_id, client_id=user_id).first()
    if not project:
        return error_response("Project not found", status_code=404)
    comments = TaskComment.query.join(Task).filter(
        Task.project_id == project_id,
        TaskComment.visibility == 'CLIENT_VISIBLE'
    ).order_by(TaskComment.created_at.desc()).all()
    return success_response("Project comments", [c.to_dict() for c in comments])

@client_bp.route('/projects/<int:project_id>/approve', methods=['POST'])
@jwt_required()
@role_required('CLIENT')
def approve_project(project_id):
    user_id = get_jwt_identity()
    project = Project.query.filter_by(id=project_id, client_id=user_id).first()
    if not project:
        return error_response("Project not found", status_code=404)
    data = request.get_json(silent=True) or {}
    from datetime import datetime
    approval = ClientApproval(
        project_id=project_id,
        client_id=user_id,
        status='APPROVED',
        comment=data.get('comment'),
        approved_at=datetime.utcnow()
    )
    db.session.add(approval)
    db.session.commit()
    return success_response("Project approved", approval.to_dict(), 201)

@client_bp.route('/projects/<int:project_id>/request-changes', methods=['POST'])
@jwt_required()
@role_required('CLIENT')
def request_changes(project_id):
    user_id = get_jwt_identity()
    project = Project.query.filter_by(id=project_id, client_id=user_id).first()
    if not project:
        return error_response("Project not found", status_code=404)
    data = request.get_json() or {}
    feedback = ClientFeedback(
        project_id=project_id,
        client_id=user_id,
        feedback=data.get('feedback') or data.get('changes') or 'Change requested',
        status='CHANGE_REQUESTED'
    )
    db.session.add(feedback)
    db.session.commit()
    return success_response("Changes requested", feedback.to_dict(), 201)

@client_bp.route('/dashboard', methods=['GET'])
@jwt_required()
@role_required('CLIENT')
def get_client_dashboard():
    user_id = get_jwt_identity()
    dashboard = DashboardService.get_client_dashboard(user_id)
    return success_response("Client dashboard", dashboard)


def client_safe_project(project, include_tasks=False):
    enriched = AdminService._project_enriched_dict(project)
    data = {
        "id": enriched["id"],
        "title": enriched["title"],
        "description": enriched["description"],
        "status": enriched["status"],
        "priority": enriched["priority"],
        "start_date": enriched["start_date"],
        "deadline": enriched["deadline"],
        "completed_at": enriched["completed_at"],
        "manager": enriched["manager"],
        "manager_name": enriched["manager_name"],
        "timeline": enriched["timeline"],
        "progress": enriched["task_stats"]["progress_percentage"],
        "task_summary": {
            "total_tasks": enriched["task_stats"]["total_tasks"],
            "completed_tasks": enriched["task_stats"]["completed_tasks"],
            "pending_tasks": enriched["task_stats"]["pending_tasks"],
        }
    }
    if include_tasks:
        data["tasks"] = [{
            "id": task.id,
            "title": task.title,
            "status": task.status,
            "progress": task.progress,
            "deadline": task.deadline.isoformat() if task.deadline else None,
        } for task in Task.query.filter_by(project_id=project.id).all()]
    return data
