from app.models.user import User
from app.models.department import Department
from app.models.project import Project
from app.models.task import Task
from app.models.employee_profile import EmployeeProfile
from app.extensions import db
from sqlalchemy import func

class DashboardService:
    @staticmethod
    def get_admin_dashboard():
        total_users = User.query.count()
        total_departments = Department.query.count()
        total_projects = Project.query.count()
        total_tasks = Task.query.count()
        completed_tasks = Task.query.filter_by(status='COMPLETED').count()
        delayed_tasks = Task.query.filter_by(status='DELAYED').count()
        pending_tasks = Task.query.filter(Task.status.in_(['PENDING', 'ASSIGNED'])).count()
        in_progress_tasks = Task.query.filter_by(status='IN_PROGRESS').count()

        departments = Department.query.all()
        department_data = []
        for dept in departments:
            projects = Project.query.filter_by(department_id=dept.id).count()
            tasks = db.session.query(Task).join(Project).filter(Project.department_id == dept.id).count()
            department_data.append({
                'id': dept.id,
                'name': dept.name,
                'projects': projects,
                'tasks': tasks
            })

        return {
            'total_users': total_users,
            'total_departments': total_departments,
            'total_projects': total_projects,
            'total_tasks': total_tasks,
            'completed_tasks': completed_tasks,
            'delayed_tasks': delayed_tasks,
            'pending_tasks': pending_tasks,
            'in_progress_tasks': in_progress_tasks,
            'departments': department_data
        }

    @staticmethod
    def get_department_head_dashboard(user_id):
        department = Department.query.filter_by(department_head_id=user_id).first()
        if not department:
            return None

        employees = EmployeeProfile.query.filter_by(department_id=department.id).count()
        projects = Project.query.filter_by(department_id=department.id).count()
        active_projects = Project.query.filter_by(department_id=department.id, status='ACTIVE').count()

        tasks_query = db.session.query(Task).join(Project).filter(Project.department_id == department.id)
        total_tasks = tasks_query.count()
        pending_tasks = tasks_query.filter(Task.status.in_(['PENDING', 'ASSIGNED'])).count()
        in_progress_tasks = tasks_query.filter_by(status='IN_PROGRESS').count()
        delayed_tasks = tasks_query.filter_by(status='DELAYED').count()
        completed_tasks = tasks_query.filter_by(status='COMPLETED').count()

        return {
            'department': department.to_dict(),
            'total_employees': employees,
            'total_projects': projects,
            'active_projects': active_projects,
            'total_tasks': total_tasks,
            'pending_tasks': pending_tasks,
            'in_progress_tasks': in_progress_tasks,
            'delayed_tasks': delayed_tasks,
            'completed_tasks': completed_tasks
        }

    @staticmethod
    def get_project_manager_dashboard(user_id):
        projects = Project.query.filter_by(manager_id=user_id).all()

        project_stats = []
        for project in projects:
            tasks = Task.query.filter_by(project_id=project.id).all()
            total_tasks = len(tasks)
            completed = len([t for t in tasks if t.status == 'COMPLETED'])
            pending = len([t for t in tasks if t.status in ['PENDING', 'ASSIGNED']])
            in_progress = len([t for t in tasks if t.status == 'IN_PROGRESS'])
            delayed = len([t for t in tasks if t.status == 'DELAYED'])

            project_stats.append({
                'project': project.to_dict(),
                'total_tasks': total_tasks,
                'completed_tasks': completed,
                'pending_tasks': pending,
                'in_progress_tasks': in_progress,
                'delayed_tasks': delayed
            })

        team_members = EmployeeProfile.query.filter_by(manager_id=user_id).all()

        return {
            'projects': project_stats,
            'team_members': [m.to_dict() for m in team_members]
        }

    @staticmethod
    def get_employee_dashboard(user_id):
        tasks = Task.query.filter_by(assigned_to=user_id).all()

        total_assigned = len(tasks)
        completed = len([t for t in tasks if t.status == 'COMPLETED'])
        in_progress = len([t for t in tasks if t.status == 'IN_PROGRESS'])
        pending = len([t for t in tasks if t.status in ['PENDING', 'ASSIGNED']])
        delayed = len([t for t in tasks if t.status == 'DELAYED'])
        submitted = len([t for t in tasks if t.status == 'SUBMITTED'])

        recent_tasks = Task.query.filter_by(assigned_to=user_id).order_by(Task.updated_at.desc()).limit(5).all()

        return {
            'total_assigned': total_assigned,
            'completed': completed,
            'in_progress': in_progress,
            'pending': pending,
            'delayed': delayed,
            'submitted': submitted,
            'recent_tasks': [t.to_dict() for t in recent_tasks]
        }

    @staticmethod
    def get_client_dashboard(user_id):
        projects = Project.query.filter_by(client_id=user_id).all()

        project_stats = []
        for project in projects:
            tasks = Task.query.filter_by(project_id=project.id).all()
            total_tasks = len(tasks)
            completed = len([t for t in tasks if t.status == 'COMPLETED'])
            progress = (completed / total_tasks * 100) if total_tasks > 0 else 0

            project_stats.append({
                'project': project.to_dict(),
                'total_tasks': total_tasks,
                'completed_tasks': completed,
                'progress': round(progress, 2)
            })

        return {
            'projects': project_stats
        }

    @staticmethod
    def get_viewer_dashboard(user_id):
        # TODO: Implement based on specific permissions
        return {
            'message': "View-only dashboard - contact admin for data access"
        }