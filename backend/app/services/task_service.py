from datetime import datetime
from app.models.task import Task
from app.models.project import Project
from app.models.user import User
from app.models.progress_log import ProgressLog
from app.models.task_comment import TaskComment
from app.models.notification import Notification
from app.models.task_workflow import TaskBlocker, DeadlineExtensionRequest, TaskReviewHistory
from app.extensions import db
from app.utils.permissions import PermissionChecker

class TaskService:
    @staticmethod
    def create_task(data, assigned_by):
        actor = db.session.get(User, assigned_by)
        project = db.session.get(Project, data.get('project_id'))
        if not actor or not project:
            return None, "Project not found"
        if not PermissionChecker.can_manage_project(actor, project):
            return None, "Access denied"

        task = Task(assigned_by=assigned_by, **data)
        db.session.add(task)
        db.session.commit()

        if task.assigned_to:
            notification = Notification(
                user_id=task.assigned_to,
                title="New Task Assigned",
                message=f"You have been assigned a new task: {task.title}",
                type="INFO"
            )
            db.session.add(notification)
            db.session.commit()

        return task.to_dict(), None

    @staticmethod
    def get_task(task_id):
        return db.session.get(Task, task_id)

    @staticmethod
    def get_task_for_user(task_id, user_id):
        task = db.session.get(Task, task_id)
        if not task:
            return None
        user = db.session.get(User, user_id)
        if not user or not PermissionChecker.can_view_task(user, task):
            return None
        return task

    @staticmethod
    def get_all_tasks(page=1, per_page=20, status=None, project_id=None, assigned_to=None, user_id=None):
        query = Task.query
        user = db.session.get(User, user_id) if user_id else None
        if user:
            if user.role == 'PROJECT_MANAGER':
                query = query.join(Project).filter(Project.manager_id == user.id)
            elif user.role == 'DEPARTMENT_HEAD':
                from app.models.department import Department
                department = Department.query.filter_by(department_head_id=user.id).first()
                if not department:
                    query = query.filter(False)
                else:
                    query = query.join(Project).filter(Project.department_id == department.id)
            elif user.role == 'EMPLOYEE':
                query = query.filter(Task.assigned_to == user.id)
            elif user.role == 'CLIENT':
                query = query.join(Project).filter(Project.client_id == user.id)
            elif user.role not in ['ADMIN', 'VIEWER']:
                query = query.filter(False)
        if status:
            query = query.filter_by(status=status)
        if project_id:
            query = query.filter_by(project_id=project_id)
        if assigned_to:
            query = query.filter_by(assigned_to=assigned_to)
        return query.paginate(page=page, per_page=per_page, error_out=False)

    @staticmethod
    def update_task(task_id, data):
        task = db.session.get(Task, task_id)
        if not task:
            return None, "Task not found"

        # project_id is accepted by the schema for UI compatibility but must not be changed here
        IMMUTABLE_FIELDS = {'id', 'created_at', 'assigned_by', 'project_id'}
        for key, value in data.items():
            if hasattr(task, key) and key not in IMMUTABLE_FIELDS and value is not None:
                setattr(task, key, value)

        db.session.commit()
        return task.to_dict(), None

    @staticmethod
    def update_task_for_user(task_id, data, user_id):
        task = db.session.get(Task, task_id)
        if not task:
            return None, "Task not found"
        user = db.session.get(User, user_id)
        if not user or not PermissionChecker.can_manage_task(user, task):
            return None, "Access denied"
        return TaskService.update_task(task_id, data)

    @staticmethod
    def delete_task(task_id):
        task = db.session.get(Task, task_id)
        if not task:
            return False, "Task not found"

        db.session.delete(task)
        db.session.commit()
        return True, None

    @staticmethod
    def update_task_status(task_id, new_status, user_id):
        task = db.session.get(Task, task_id)
        if not task:
            return None, "Task not found"
        user = db.session.get(User, user_id)
        can_change_status = (
            PermissionChecker.can_manage_task(user, task)
            or (user and user.role == 'EMPLOYEE' and task.assigned_to == user.id)
        )
        if not user or not can_change_status:
            return None, "Access denied"

        old_status = task.status
        task.status = new_status

        if new_status == 'COMPLETED':
            task.completed_at = datetime.utcnow()
            task.progress = 100

        log = ProgressLog(
            task_id=task_id,
            employee_id=user_id,
            old_status=old_status,
            new_status=new_status,
            note=f"Status changed from {old_status} to {new_status}"
        )
        db.session.add(log)

        if task.assigned_by:
            notification = Notification(
                user_id=task.assigned_by,
                title="Task Status Updated",
                message=f"Task '{task.title}' status changed to {new_status}",
                type="INFO"
            )
            db.session.add(notification)

        db.session.commit()
        return task.to_dict(), None

    @staticmethod
    def update_task_progress(task_id, new_progress, user_id, note=None):
        task = db.session.get(Task, task_id)
        if not task:
            return None, "Task not found"
        user = db.session.get(User, user_id)
        if not user or not PermissionChecker.can_update_task_progress(user, task):
            return None, "Access denied"

        old_progress = task.progress
        old_status = task.status
        task.progress = new_progress

        if new_progress > 0 and new_progress < 100 and task.status == 'PENDING':
            task.status = 'IN_PROGRESS'

        if new_progress == 100:
            task.status = 'COMPLETED'
            task.completed_at = datetime.utcnow()

        log = ProgressLog(
            task_id=task_id,
            employee_id=user_id,
            old_progress=old_progress,
            new_progress=new_progress,
            old_status=old_status,
            new_status=task.status,
            note=note
        )
        db.session.add(log)
        db.session.commit()

        return task.to_dict(), None

    @staticmethod
    def submit_task(task_id, user_id):
        task = db.session.get(Task, task_id)
        if not task:
            return None, "Task not found"
        if task.assigned_to != int(user_id):
            return None, "Access denied"

        task.status = 'SUBMITTED'
        db.session.commit()

        if task.assigned_by:
            notification = Notification(
                user_id=task.assigned_by,
                title="Task Submitted for Review",
                message=f"Task '{task.title}' has been submitted for review",
                type="INFO"
            )
            db.session.add(notification)
            db.session.commit()

        return task.to_dict(), None

    @staticmethod
    def approve_task(task_id, user_id):
        task = db.session.get(Task, task_id)
        if not task:
            return None, "Task not found"
        user = db.session.get(User, user_id)
        if not user or not PermissionChecker.can_approve_task(user, task):
            return None, "Access denied"

        old_status = task.status
        task.status = 'COMPLETED'
        task.completed_at = datetime.utcnow()
        task.progress = 100
        db.session.add(TaskReviewHistory(
            task_id=task.id,
            reviewer_id=user.id,
            action='APPROVE',
            old_status=old_status,
            new_status=task.status
        ))
        db.session.commit()

        if task.assigned_to:
            notification = Notification(
                user_id=task.assigned_to,
                title="Task Approved",
                message=f"Your task '{task.title}' has been approved",
                type="SUCCESS"
            )
            db.session.add(notification)
            db.session.commit()

        return task.to_dict(), None

    @staticmethod
    def reject_task(task_id, user_id, reason):
        task = db.session.get(Task, task_id)
        if not task:
            return None, "Task not found"
        user = db.session.get(User, user_id)
        if not user or not PermissionChecker.can_approve_task(user, task):
            return None, "Access denied"

        old_status = task.status
        task.status = 'REWORK_REQUIRED'
        db.session.add(TaskReviewHistory(
            task_id=task.id,
            reviewer_id=user.id,
            action='REJECT',
            comment=reason,
            old_status=old_status,
            new_status=task.status
        ))
        db.session.commit()

        if task.assigned_to:
            notification = Notification(
                user_id=task.assigned_to,
                title="Task Rejected",
                message=f"Your task '{task.title}' requires rework. Reason: {reason}",
                type="WARNING"
            )
            db.session.add(notification)
            db.session.commit()

        return task.to_dict(), None

    @staticmethod
    def request_rework(task_id, user_id, reason):
        return TaskService.reject_task(task_id, user_id, reason)

    @staticmethod
    def reassign_task(task_id, user_id, assigned_to, reason=None):
        task = db.session.get(Task, task_id)
        if not task:
            return None, "Task not found"
        user = db.session.get(User, user_id)
        assignee = db.session.get(User, assigned_to) if assigned_to else None
        if not user or not PermissionChecker.can_manage_task(user, task):
            return None, "Access denied"
        if not assignee or assignee.role != 'EMPLOYEE':
            return None, "Assigned employee not found"

        old_assignee = task.assigned_to
        old_status = task.status
        task.assigned_to = assignee.id
        if task.status == 'PENDING':
            task.status = 'ASSIGNED'
        db.session.add(TaskReviewHistory(
            task_id=task.id,
            reviewer_id=user.id,
            action='REASSIGN',
            comment=reason,
            old_status=old_status,
            new_status=task.status
        ))
        db.session.add(Notification(
            user_id=assignee.id,
            title="Task Assigned",
            message=f"You have been assigned task: {task.title}",
            type="INFO",
            link_url=f"/employee/tasks/{task.id}"
        ))
        db.session.commit()
        return task.to_dict(), None

    @staticmethod
    def report_blocker(task_id, user_id, title, description=None):
        task = db.session.get(Task, task_id)
        user = db.session.get(User, user_id)
        if not task or not user or task.assigned_to != user.id:
            return None, "Access denied"
        blocker = TaskBlocker(
            task_id=task.id,
            reported_by=user.id,
            title=title,
            description=description
        )
        db.session.add(blocker)
        if task.assigned_by:
            db.session.add(Notification(
                user_id=task.assigned_by,
                title="Task Blocker Reported",
                message=f"{user.name} reported a blocker on {task.title}",
                type="WARNING",
                link_url=f"/manager/tasks/{task.id}"
            ))
        db.session.commit()
        return blocker.to_dict(), None

    @staticmethod
    def request_deadline_extension(task_id, user_id, requested_deadline, reason):
        task = db.session.get(Task, task_id)
        user = db.session.get(User, user_id)
        if not task or not user or task.assigned_to != user.id:
            return None, "Access denied"
        request = DeadlineExtensionRequest(
            task_id=task.id,
            requested_by=user.id,
            old_deadline=task.deadline,
            requested_deadline=requested_deadline,
            reason=reason
        )
        db.session.add(request)
        if task.assigned_by:
            db.session.add(Notification(
                user_id=task.assigned_by,
                title="Deadline Extension Requested",
                message=f"{user.name} requested a deadline extension for {task.title}",
                type="INFO",
                link_url=f"/manager/tasks/{task.id}"
            ))
        db.session.commit()
        return request.to_dict(), None

    @staticmethod
    def add_comment(task_id, user_id, comment, visibility='INTERNAL'):
        task = db.session.get(Task, task_id)
        user = db.session.get(User, user_id)
        if not task or not user or not PermissionChecker.can_view_task(user, task):
            return None, "Task not found"
        task_comment = TaskComment(
            task_id=task_id,
            user_id=user_id,
            comment=comment,
            visibility=visibility
        )
        db.session.add(task_comment)
        db.session.commit()
        return task_comment.to_dict(), None

    @staticmethod
    def get_task_comments(task_id):
        comments = TaskComment.query.filter_by(task_id=task_id).order_by(TaskComment.created_at.desc()).all()
        return [c.to_dict() for c in comments]

    @staticmethod
    def get_task_comments_for_user(task_id, user_id):
        task = db.session.get(Task, task_id)
        user = db.session.get(User, user_id)
        if not task or not user or not PermissionChecker.can_view_task(user, task):
            return None
        query = TaskComment.query.filter_by(task_id=task_id)
        if user.role == 'CLIENT':
            query = query.filter_by(visibility='CLIENT_VISIBLE')
        elif user.role == 'EMPLOYEE':
            query = query.filter(
                (TaskComment.visibility != 'PRIVATE') | (TaskComment.user_id == user.id)
            )
        return [c.to_dict() for c in query.order_by(TaskComment.created_at.desc()).all()]

    @staticmethod
    def get_employee_tasks(user_id):
        tasks = Task.query.filter_by(assigned_to=user_id).all()
        return [t.to_dict() for t in tasks]

    @staticmethod
    def get_employee_task_models(user_id):
        return Task.query.filter_by(assigned_to=user_id).order_by(Task.deadline.asc(), Task.updated_at.desc()).all()

    @staticmethod
    def get_delayed_tasks():
        return Task.query.filter_by(status='DELAYED').all()
