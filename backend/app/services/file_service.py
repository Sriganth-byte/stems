import os
import uuid
from flask import current_app
from werkzeug.utils import secure_filename

from app.extensions import db
from app.models.attachment import ProjectAttachment, TaskAttachment
from app.models.project import Project
from app.models.task import Task
from app.models.user import User
from app.services.audit_service import AuditService
from app.services.notification_service import NotificationService
from app.utils.permissions import PermissionChecker


class FileService:
    @staticmethod
    def _allowed_extension(filename):
        allowed = {item.strip().lower() for item in current_app.config.get('ALLOWED_FILE_EXTENSIONS', [])}
        return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed

    @staticmethod
    def _validate_file(file):
        if not file or not file.filename:
            return "File is required"
        if not FileService._allowed_extension(file.filename):
            return "File type is not allowed"
        file.seek(0, os.SEEK_END)
        size = file.tell()
        file.seek(0)
        max_bytes = current_app.config.get('MAX_UPLOAD_SIZE_MB', 10) * 1024 * 1024
        if size > max_bytes:
            return f"File size exceeds {current_app.config.get('MAX_UPLOAD_SIZE_MB', 10)}MB"
        return None

    @staticmethod
    def _store_file(file, subfolder):
        upload_root = current_app.config.get('UPLOAD_FOLDER', 'uploads')
        folder = os.path.join(upload_root, subfolder)
        os.makedirs(folder, exist_ok=True)
        original = secure_filename(file.filename)
        extension = original.rsplit('.', 1)[1].lower()
        filename = f"{uuid.uuid4().hex}.{extension}"
        path = os.path.join(folder, filename)
        file.save(path)
        return filename, original, path, os.path.getsize(path)

    @staticmethod
    def upload_project_file(project_id, user_id, file, visibility='INTERNAL'):
        project = db.session.get(Project, project_id)
        user = db.session.get(User, user_id)
        if not project or not user or not PermissionChecker.can_manage_project(user, project):
            return None, "Access denied"
        error = FileService._validate_file(file)
        if error:
            return None, error
        filename, original, path, size = FileService._store_file(file, f"projects/{project_id}")
        attachment = ProjectAttachment(
            project_id=project_id,
            uploaded_by=user_id,
            filename=filename,
            original_filename=original,
            file_path=path,
            mime_type=file.mimetype,
            size_bytes=size,
            visibility=visibility
        )
        db.session.add(attachment)
        if visibility == 'CLIENT_VISIBLE' and project.client_id:
            NotificationService.create_notification(
                project.client_id,
                "New Deliverable Uploaded",
                f"A new deliverable was uploaded for {project.title}",
                "INFO",
                f"/client/projects/{project.id}",
                commit=False
            )
        db.session.commit()
        AuditService.log_action(user_id, 'FILE_UPLOADED', 'ProjectAttachment', attachment.id, new_value=attachment.to_dict())
        return attachment.to_dict(), None

    @staticmethod
    def upload_task_file(task_id, user_id, file, visibility='INTERNAL'):
        task = db.session.get(Task, task_id)
        user = db.session.get(User, user_id)
        if not task or not user or not PermissionChecker.can_view_task(user, task):
            return None, "Access denied"
        if user.role == 'CLIENT':
            return None, "Access denied"
        error = FileService._validate_file(file)
        if error:
            return None, error
        filename, original, path, size = FileService._store_file(file, f"tasks/{task_id}")
        attachment = TaskAttachment(
            task_id=task_id,
            uploaded_by=user_id,
            filename=filename,
            original_filename=original,
            file_path=path,
            mime_type=file.mimetype,
            size_bytes=size,
            visibility=visibility
        )
        db.session.add(attachment)
        db.session.commit()
        AuditService.log_action(user_id, 'FILE_UPLOADED', 'TaskAttachment', attachment.id, new_value=attachment.to_dict())
        return attachment.to_dict(), None

    @staticmethod
    def list_project_files(project_id, user_id):
        project = db.session.get(Project, project_id)
        user = db.session.get(User, user_id)
        if not project or not user or not PermissionChecker.can_view_project(user, project):
            return None, "Access denied"
        query = ProjectAttachment.query.filter_by(project_id=project_id)
        if user.role == 'CLIENT':
            query = query.filter_by(visibility='CLIENT_VISIBLE')
        return [item.to_dict() for item in query.order_by(ProjectAttachment.created_at.desc()).all()], None

    @staticmethod
    def list_task_files(task_id, user_id):
        task = db.session.get(Task, task_id)
        user = db.session.get(User, user_id)
        if not task or not user or not PermissionChecker.can_view_task(user, task):
            return None, "Access denied"
        query = TaskAttachment.query.filter_by(task_id=task_id)
        if user.role == 'CLIENT':
            query = query.filter_by(visibility='CLIENT_VISIBLE')
        elif user.role == 'EMPLOYEE':
            query = query.filter((TaskAttachment.visibility != 'PRIVATE') | (TaskAttachment.uploaded_by == user.id))
        return [item.to_dict() for item in query.order_by(TaskAttachment.created_at.desc()).all()], None

    @staticmethod
    def resolve_attachment(attachment_id, user_id):
        user = db.session.get(User, user_id)
        project_attachment = db.session.get(ProjectAttachment, attachment_id)
        if project_attachment:
            project = project_attachment.project
            if not user or not PermissionChecker.can_view_project(user, project):
                return None, "Access denied"
            if user.role == 'CLIENT' and project_attachment.visibility != 'CLIENT_VISIBLE':
                return None, "Access denied"
            return project_attachment, None
        task_attachment = db.session.get(TaskAttachment, attachment_id)
        if task_attachment:
            task = task_attachment.task
            if not user or not PermissionChecker.can_view_task(user, task):
                return None, "Access denied"
            if user.role == 'CLIENT' and task_attachment.visibility != 'CLIENT_VISIBLE':
                return None, "Access denied"
            return task_attachment, None
        return None, "File not found"

    @staticmethod
    def delete_project_file(project_id, attachment_id, user_id):
        attachment = ProjectAttachment.query.filter_by(id=attachment_id, project_id=project_id).first()
        user = db.session.get(User, user_id)
        if not attachment or not user or not PermissionChecker.can_manage_project(user, attachment.project):
            return False, "Access denied"
        path = attachment.file_path
        db.session.delete(attachment)
        db.session.commit()
        if path and os.path.exists(path):
            os.remove(path)
        AuditService.log_action(user_id, 'FILE_DELETED', 'ProjectAttachment', attachment_id)
        return True, None

    @staticmethod
    def delete_task_file(task_id, attachment_id, user_id):
        attachment = TaskAttachment.query.filter_by(id=attachment_id, task_id=task_id).first()
        user = db.session.get(User, user_id)
        if not attachment or not user or not PermissionChecker.can_manage_task(user, attachment.task):
            return False, "Access denied"
        path = attachment.file_path
        db.session.delete(attachment)
        db.session.commit()
        if path and os.path.exists(path):
            os.remove(path)
        AuditService.log_action(user_id, 'FILE_DELETED', 'TaskAttachment', attachment_id)
        return True, None
