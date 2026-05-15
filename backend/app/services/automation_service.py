import json
from datetime import datetime, timedelta

from app.extensions import db
from app.models.ai_suggestion import AISuggestion
from app.models.automation_job import AutomationJob
from app.models.notification import Notification
from app.models.task import Task


class AutomationService:
    @staticmethod
    def list_jobs():
        return [job.to_dict() for job in AutomationJob.query.order_by(AutomationJob.created_at.desc()).all()]

    @staticmethod
    def create_job(data):
        job = AutomationJob(
            name=data.get('name'),
            job_type=data.get('job_type'),
            schedule=data.get('schedule', 'manual'),
            is_active=data.get('is_active', True)
        )
        db.session.add(job)
        db.session.commit()
        return job.to_dict()

    @staticmethod
    def toggle_job(job_id, is_active):
        job = db.session.get(AutomationJob, job_id)
        if not job:
            return None, "Job not found"
        job.is_active = is_active
        db.session.commit()
        return job.to_dict(), None

    @staticmethod
    def run_overdue_check():
        today = datetime.utcnow().date()
        tasks = Task.query.filter(Task.deadline < today, Task.status.notin_(['COMPLETED', 'CANCELLED', 'DELAYED'])).all()
        for task in tasks:
            task.status = 'DELAYED'
            if task.assigned_to:
                db.session.add(Notification(
                    user_id=task.assigned_to,
                    title='Task Overdue',
                    message=f"Task '{task.title}' is overdue.",
                    type='WARNING',
                    link_url=f"/employee/tasks/{task.id}"
                ))
        db.session.commit()
        return {'delayed_tasks_marked': len(tasks)}

    @staticmethod
    def run_deadline_reminders():
        target = datetime.utcnow().date() + timedelta(days=1)
        tasks = Task.query.filter(Task.deadline == target, Task.status.notin_(['COMPLETED', 'CANCELLED'])).all()
        created = 0
        for task in tasks:
            if task.assigned_to:
                existing = Notification.query.filter_by(
                    user_id=task.assigned_to,
                    title='Deadline Approaching',
                    link_url=f"/employee/tasks/{task.id}",
                    is_read=False
                ).first()
                if existing:
                    continue
                db.session.add(Notification(
                    user_id=task.assigned_to,
                    title='Deadline Approaching',
                    message=f"Task '{task.title}' is due tomorrow.",
                    type='INFO',
                    link_url=f"/employee/tasks/{task.id}"
                ))
                created += 1
        db.session.commit()
        return {'notifications_created': created}

    @staticmethod
    def run_workload_check():
        rows = db.session.query(Task.assigned_to).filter(
            Task.assigned_to.isnot(None),
            Task.status.notin_(['COMPLETED', 'CANCELLED'])
        ).all()
        user_ids = sorted({row[0] for row in rows})
        suggestions = 0
        for user_id in user_ids:
            active = Task.query.filter(Task.assigned_to == user_id, Task.status.notin_(['COMPLETED', 'CANCELLED'])).count()
            critical = Task.query.filter(Task.assigned_to == user_id, Task.priority == 'CRITICAL', Task.status.notin_(['COMPLETED', 'CANCELLED'])).count()
            if active > 8 or critical > 3:
                db.session.add(AISuggestion(
                    suggestion_type='WORKLOAD',
                    related_entity_type='User',
                    related_entity_id=user_id,
                    suggestion_text=f'Employee has {active} active tasks and {critical} critical tasks. Consider rebalancing workload.',
                    risk_level='HIGH'
                ))
                suggestions += 1
        db.session.commit()
        return {'suggestions_created': suggestions}

    @staticmethod
    def run_job(job_id):
        job = db.session.get(AutomationJob, job_id)
        if not job:
            return None, "Job not found"
        result = AutomationService.run_by_type(job.job_type)
        job.last_run_at = datetime.utcnow()
        job.status = 'SUCCESS'
        job.result = json.dumps(result)
        db.session.commit()
        return job.to_dict(), None

    @staticmethod
    def run_by_type(job_type):
        if job_type == 'overdue_check':
            return AutomationService.run_overdue_check()
        if job_type == 'deadline_reminders':
            return AutomationService.run_deadline_reminders()
        if job_type == 'workload_check':
            return AutomationService.run_workload_check()
        if job_type == 'daily_summary':
            return {'summary': 'Daily summary job completed'}
        return {'message': f'No handler for {job_type}'}
