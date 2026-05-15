import csv
from io import BytesIO, StringIO
from openpyxl import Workbook

from app.models.audit_log import AuditLog
from app.models.department import Department
from app.models.employee_profile import EmployeeProfile
from app.models.project import Project
from app.models.task import Task
from app.models.user import User


class ReportService:
    @staticmethod
    def productivity():
        users = User.query.filter(User.role.in_(['EMPLOYEE', 'PROJECT_MANAGER'])).all()
        rows = []
        for user in users:
            tasks = Task.query.filter_by(assigned_to=user.id)
            total = tasks.count()
            completed = tasks.filter_by(status='COMPLETED').count()
            delayed = tasks.filter_by(status='DELAYED').count()
            score = max(0, round(((completed / total) * 100 if total else 0) - delayed * 5, 2))
            rows.append({
                'user_id': user.id,
                'name': user.name,
                'role': user.role,
                'total_tasks': total,
                'completed_tasks': completed,
                'delayed_tasks': delayed,
                'productivity_score': score,
            })
        return rows

    @staticmethod
    def workload():
        users = User.query.filter(User.role.in_(['EMPLOYEE', 'PROJECT_MANAGER'])).all()
        return [{
            'user_id': user.id,
            'name': user.name,
            'active_tasks': Task.query.filter(Task.assigned_to == user.id, Task.status.notin_(['COMPLETED', 'CANCELLED'])).count(),
            'critical_tasks': Task.query.filter(Task.assigned_to == user.id, Task.priority == 'CRITICAL', Task.status.notin_(['COMPLETED', 'CANCELLED'])).count(),
        } for user in users]

    @staticmethod
    def delayed_tasks():
        return [task.to_dict() for task in Task.query.filter_by(status='DELAYED').all()]

    @staticmethod
    def project_progress():
        rows = []
        for project in Project.query.all():
            tasks = Task.query.filter_by(project_id=project.id)
            total = tasks.count()
            completed = tasks.filter_by(status='COMPLETED').count()
            rows.append({
                'project_id': project.id,
                'title': project.title,
                'status': project.status,
                'priority': project.priority,
                'total_tasks': total,
                'completed_tasks': completed,
                'progress': round((completed / total * 100) if total else 0, 2),
            })
        return rows

    @staticmethod
    def department_performance():
        rows = []
        for department in Department.query.all():
            tasks = Task.query.join(Project).filter(Project.department_id == department.id)
            total = tasks.count()
            completed = tasks.filter(Task.status == 'COMPLETED').count()
            delayed = tasks.filter(Task.status == 'DELAYED').count()
            rows.append({
                'department_id': department.id,
                'department_name': department.name,
                'total_tasks': total,
                'completed_tasks': completed,
                'delayed_tasks': delayed,
                'productivity_score': max(0, round(((completed / total * 100) if total else 0) - delayed * 5, 2)),
            })
        return rows

    @staticmethod
    def audit():
        return [log.to_dict() for log in AuditLog.query.order_by(AuditLog.created_at.desc()).limit(500).all()]

    @staticmethod
    def client_projects():
        return [{
            **project.to_dict(),
            'progress': next((row['progress'] for row in ReportService.project_progress() if row['project_id'] == project.id), 0),
        } for project in Project.query.filter(Project.client_id.isnot(None)).all()]

    @staticmethod
    def by_type(report_type):
        mapping = {
            'productivity': ReportService.productivity,
            'workload': ReportService.workload,
            'delayed-tasks': ReportService.delayed_tasks,
            'employee-performance': ReportService.productivity,
            'manager-performance': ReportService.productivity,
            'department-performance': ReportService.department_performance,
            'project-progress': ReportService.project_progress,
            'client-projects': ReportService.client_projects,
            'audit': ReportService.audit,
        }
        return mapping.get(report_type, ReportService.productivity)()

    @staticmethod
    def to_csv(rows):
        output = StringIO()
        if not rows:
            return ''
        writer = csv.DictWriter(output, fieldnames=list(rows[0].keys()), extrasaction='ignore')
        writer.writeheader()
        writer.writerows(rows)
        return output.getvalue()

    @staticmethod
    def to_xlsx(rows, sheet_name='Report'):
        output = BytesIO()
        workbook = Workbook()
        worksheet = workbook.active
        worksheet.title = sheet_name[:31] or 'Report'

        if rows:
            headers = list(rows[0].keys())
            worksheet.append(headers)
            for row in rows:
                worksheet.append([row.get(header) for header in headers])
        else:
            worksheet.append(['No data'])

        workbook.save(output)
        output.seek(0)
        return output.getvalue()
