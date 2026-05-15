from datetime import datetime
from sqlalchemy import func

from app.extensions import db
from app.models.department import Department
from app.models.employee_profile import EmployeeProfile
from app.models.project import Project
from app.models.task import Task
from app.models.user import User
from app.services.admin_service import AdminService
from app.services.task_service import TaskService
from app.services.project_service import ProjectService


def _task_summary(query):
    total = query.count()
    completed = query.filter(Task.status == 'COMPLETED').count()
    delayed = query.filter(
        Task.status.notin_(['COMPLETED', 'CANCELLED']),
        Task.deadline < datetime.utcnow().date(),
    ).count()
    submitted = query.filter(Task.status == 'SUBMITTED').count()
    in_progress = query.filter(Task.status == 'IN_PROGRESS').count()
    pending = query.filter(Task.status.in_(['PENDING', 'ASSIGNED'])).count()
    return {
        'total_tasks': total,
        'completed_tasks': completed,
        'delayed_tasks': delayed,
        'submitted_tasks': submitted,
        'in_progress_tasks': in_progress,
        'pending_tasks': pending,
        'completion_rate': round((completed / total * 100) if total else 0, 2),
        'delay_rate': round((delayed / total * 100) if total else 0, 2),
    }


def _as_int(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return value


def _task_chart(rows, key):
    counts = {}
    for row in rows:
        value = row.get(key) or 'UNKNOWN'
        counts[value] = counts.get(value, 0) + 1
    return [{'name': name, 'value': value} for name, value in counts.items()]


def _employee_payload(profile):
    user = profile.user if profile else None
    if not user:
        return None
    total = Task.query.filter_by(assigned_to=user.id).count()
    completed = Task.query.filter_by(assigned_to=user.id, status='COMPLETED').count()
    active = Task.query.filter(Task.assigned_to == user.id, Task.status.notin_(['COMPLETED', 'CANCELLED'])).count()
    overdue = Task.query.filter(Task.assigned_to == user.id, Task.deadline < datetime.utcnow().date(), Task.status.notin_(['COMPLETED', 'CANCELLED'])).count()
    return {
        **profile.to_dict(),
        'name': user.name,
        'email': user.email,
        'role': user.role,
        'is_active': user.is_active,
        'department_name': profile.department.name if profile.department else None,
        'manager_name': profile.manager.name if profile.manager else None,
        'active_tasks': active,
        'completed_tasks': completed,
        'overdue_tasks': overdue,
        'completion_rate': round((completed / total * 100) if total else 0, 1),
    }


class RoleModuleService:
    @staticmethod
    def get_department_for_head(user_id):
        user_id = _as_int(user_id)
        department = Department.query.filter_by(department_head_id=user_id).first()
        if department:
            return department

        profile = EmployeeProfile.query.filter_by(user_id=user_id).first()
        if profile and profile.department_id:
            return db.session.get(Department, profile.department_id)

        return None

    @staticmethod
    def department_dashboard(user_id):
        user_id = _as_int(user_id)
        department = RoleModuleService.get_department_for_head(user_id)
        if not department:
            return None, "Department not found"

        task_query = Task.query.join(Project).filter(Project.department_id == department.id)
        project_query = Project.query.filter(Project.department_id == department.id)
        summary = _task_summary(task_query)
        summary.update({
            'department': department.to_dict(),
            'total_employees': EmployeeProfile.query.filter_by(department_id=department.id).count(),
            'department_managers': User.query.join(EmployeeProfile, User.id == EmployeeProfile.user_id).filter(EmployeeProfile.department_id == department.id, User.role == 'PROJECT_MANAGER').count(),
            'total_projects': project_query.count(),
            'active_projects': project_query.filter(Project.status == 'ACTIVE').count(),
            'completed_projects': project_query.filter(Project.status == 'COMPLETED').count(),
            'overdue_projects': project_query.filter(Project.deadline < datetime.utcnow().date(), Project.status.notin_(['COMPLETED', 'CANCELLED'])).count(),
            'high_priority_work': task_query.filter(Task.priority.in_(['HIGH', 'CRITICAL']), Task.status.notin_(['COMPLETED', 'CANCELLED'])).count(),
            'charts': {
                'projects_by_status': _task_chart([p.to_dict() for p in project_query.all()], 'status'),
                'tasks_by_status': _task_chart([t.to_dict() for t in task_query.all()], 'status'),
                'tasks_by_priority': _task_chart([t.to_dict() for t in task_query.all()], 'priority'),
                'tasks_by_assignee': RoleModuleService.department_assignee_spread(department.id),
                'manager_delivery_spread': RoleModuleService.department_manager_delivery_spread(department.id),
            },
            'attention': {
                'blocked_tasks': [AdminService._task_enriched_dict(t) for t in task_query.filter(Task.status.in_(['DELAYED', 'REWORK_REQUIRED'])).limit(8).all()],
                'due_soon_tasks': [AdminService._task_enriched_dict(t) for t in task_query.filter(Task.deadline >= datetime.utcnow().date(), Task.status.notin_(['COMPLETED', 'CANCELLED'])).order_by(Task.deadline.asc()).limit(8).all()],
                'overdue_tasks': [AdminService._task_enriched_dict(t) for t in task_query.filter(Task.deadline < datetime.utcnow().date(), Task.status.notin_(['COMPLETED', 'CANCELLED'])).limit(8).all()],
            }
        })
        return summary, None

    @staticmethod
    def department_employees(user_id):
        department = RoleModuleService.get_department_for_head(user_id)
        if not department:
            return None, "Department not found"
        profiles = EmployeeProfile.query.filter_by(department_id=department.id).all()
        return [_employee_payload(profile) for profile in profiles if profile.user], None

    @staticmethod
    def department_projects(user_id):
        department = RoleModuleService.get_department_for_head(user_id)
        if not department:
            return None, "Department not found"
        return [AdminService._project_enriched_dict(project) for project in Project.query.filter_by(department_id=department.id).all()], None

    @staticmethod
    def department_tasks(user_id):
        department = RoleModuleService.get_department_for_head(user_id)
        if not department:
            return None, "Department not found"
        tasks = Task.query.join(Project).filter(Project.department_id == department.id).all()
        return [AdminService._task_enriched_dict(task) for task in tasks], None

    @staticmethod
    def department_workload(user_id):
        employees, error = RoleModuleService.department_employees(user_id)
        if error:
            return None, error
        return [{
            'user_id': employee['user_id'],
            'name': employee['name'],
            'active_tasks': employee['active_tasks'],
            'completed_tasks': employee['completed_tasks'],
            'overdue_tasks': employee.get('overdue_tasks', 0),
            'completion_rate': employee.get('completion_rate', 0),
            'workload_level': 'HIGH' if employee['active_tasks'] > 8 else 'MEDIUM' if employee['active_tasks'] >= 4 else 'LOW',
        } for employee in employees], None

    @staticmethod
    def department_assignee_spread(department_id):
        rows = (
            db.session.query(User.name, func.count(Task.id))
            .join(Task, Task.assigned_to == User.id)
            .join(Project, Project.id == Task.project_id)
            .filter(Project.department_id == department_id)
            .group_by(User.name)
            .order_by(func.count(Task.id).desc())
            .all()
        )
        return [{'name': name, 'value': count} for name, count in rows]

    @staticmethod
    def department_manager_delivery_spread(department_id):
        managers = User.query.join(Project, Project.manager_id == User.id).filter(Project.department_id == department_id).distinct().all()
        spread = []
        for manager in managers:
            task_query = Task.query.join(Project).filter(Project.department_id == department_id, Project.manager_id == manager.id)
            total = task_query.count()
            completed = task_query.filter(Task.status == 'COMPLETED').count()
            overdue = task_query.filter(Task.deadline < datetime.utcnow().date(), Task.status.notin_(['COMPLETED', 'CANCELLED'])).count()
            spread.append({
                'name': manager.name,
                'total': total,
                'completed': completed,
                'overdue': overdue,
                'completion_rate': round((completed / total * 100) if total else 0, 1),
            })
        return spread

    @staticmethod
    def department_report(user_id):
        dashboard, error = RoleModuleService.department_dashboard(user_id)
        if error:
            return None, error
        workload, _ = RoleModuleService.department_workload(user_id)
        managers, _ = RoleModuleService.department_manager_performance(user_id)
        department_id = dashboard['department']['id']
        tasks = [AdminService._task_enriched_dict(t) for t in Task.query.join(Project).filter(Project.department_id == department_id).all()]
        projects = [AdminService._project_enriched_dict(p) for p in Project.query.filter_by(department_id=department_id).all()]
        return {
            'summary': dashboard,
            'workload': workload,
            'managers': managers,
            'spread': {
                'task_status': dashboard['charts']['tasks_by_status'],
                'task_priority': dashboard['charts']['tasks_by_priority'],
                'project_status': dashboard['charts']['projects_by_status'],
                'task_assignee': RoleModuleService.department_assignee_spread(department_id),
                'manager_delivery': RoleModuleService.department_manager_delivery_spread(department_id),
                'project_health': _task_chart(projects, 'health_status'),
                'task_risk': _task_chart(tasks, 'risk_level'),
            },
        }, None

    @staticmethod
    def create_department_employee(user_id, data):
        department = RoleModuleService.get_department_for_head(user_id)
        if not department:
            return None, "Department not found"
        data['department_id'] = department.id
        data['role'] = data.get('role') or 'EMPLOYEE'
        if data['role'] not in ['EMPLOYEE', 'PROJECT_MANAGER']:
            return None, "Department heads can create employees or project managers only"
        user, error = AdminService.create_user(data, user_id)
        return user, error

    @staticmethod
    def update_department_employee(user_id, employee_id, data):
        department = RoleModuleService.get_department_for_head(user_id)
        target = db.session.get(User, employee_id)
        if not department or not target:
            return None, "Employee not found"
        if target.department_id != department.id and not (target.employee_profile and target.employee_profile.department_id == department.id):
            return None, "Access denied"
        data['department_id'] = department.id
        if data.get('role') and data['role'] not in ['EMPLOYEE', 'PROJECT_MANAGER']:
            return None, "Department heads can manage employees or project managers only"
        return AdminService.update_user(employee_id, data, user_id)

    @staticmethod
    def update_department_employee_status(user_id, employee_id, is_active):
        department = RoleModuleService.get_department_for_head(user_id)
        target = db.session.get(User, employee_id)
        if not department or not target:
            return None, "Employee not found"
        if target.id == int(user_id):
            return None, "Cannot update your own status"
        if target.department_id != department.id and not (target.employee_profile and target.employee_profile.department_id == department.id):
            return None, "Access denied"
        if target.role not in ['EMPLOYEE', 'PROJECT_MANAGER']:
            return None, "Department heads can update employees or project managers only"
        return AdminService.update_user_status(employee_id, is_active, user_id)

    @staticmethod
    def create_department_project(user_id, data):
        department = RoleModuleService.get_department_for_head(user_id)
        if not department:
            return None, "Department not found"
        data['department_id'] = department.id
        if not data.get('manager_id'):
            manager = User.query.join(EmployeeProfile, EmployeeProfile.user_id == User.id).filter(
                EmployeeProfile.department_id == department.id,
                User.role == 'PROJECT_MANAGER',
                User.is_active == True,
            ).first()
            data['manager_id'] = manager.id if manager else int(user_id)
        return ProjectService.create_project(data, user_id)

    @staticmethod
    def update_department_project(user_id, project_id, data):
        department = RoleModuleService.get_department_for_head(user_id)
        project = db.session.get(Project, project_id)
        if not department or not project or project.department_id != department.id:
            return None, "Project not found"
        data['department_id'] = department.id
        return ProjectService.update_project(project_id, data, user_id)

    @staticmethod
    def delete_department_project(user_id, project_id):
        department = RoleModuleService.get_department_for_head(user_id)
        project = db.session.get(Project, project_id)
        if not department or not project or project.department_id != department.id:
            return False, "Project not found"
        return AdminService.delete_project(project_id, user_id)

    @staticmethod
    def create_department_task(user_id, data):
        department = RoleModuleService.get_department_for_head(user_id)
        project = db.session.get(Project, data.get('project_id'))
        if not department or not project or project.department_id != department.id:
            return None, "Project not found"
        assignee = db.session.get(User, data.get('assigned_to')) if data.get('assigned_to') else None
        if assignee and assignee.department_id != department.id and not (assignee.employee_profile and assignee.employee_profile.department_id == department.id):
            return None, "Assignee must belong to your department"
        return TaskService.create_task(data, user_id)

    @staticmethod
    def update_department_task(user_id, task_id, data):
        department = RoleModuleService.get_department_for_head(user_id)
        task = db.session.get(Task, task_id)
        if not department or not task or not task.project or task.project.department_id != department.id:
            return None, "Task not found"
        if data.get('assigned_to'):
            assignee = db.session.get(User, data.get('assigned_to'))
            if not assignee or (assignee.department_id != department.id and not (assignee.employee_profile and assignee.employee_profile.department_id == department.id)):
                return None, "Assignee must belong to your department"
        return TaskService.update_task_for_user(task_id, data, user_id)

    @staticmethod
    def delete_department_task(user_id, task_id):
        department = RoleModuleService.get_department_for_head(user_id)
        task = db.session.get(Task, task_id)
        if not department or not task or not task.project or task.project.department_id != department.id:
            return False, "Task not found"
        return AdminService.delete_task(task_id, user_id)

    @staticmethod
    def department_manager_performance(user_id):
        department = RoleModuleService.get_department_for_head(user_id)
        if not department:
            return None, "Department not found"
        managers = User.query.join(EmployeeProfile, EmployeeProfile.user_id == User.id).filter(
            EmployeeProfile.department_id == department.id,
            User.role == 'PROJECT_MANAGER'
        ).all()
        data = []
        for manager in managers:
            task_query = Task.query.join(Project).filter(Project.manager_id == manager.id)
            item = _task_summary(task_query)
            item.update({'manager_id': manager.id, 'manager_name': manager.name})
            data.append(item)
        return data, None

    @staticmethod
    def manager_dashboard(user_id):
        user_id = _as_int(user_id)
        projects = Project.query.filter_by(manager_id=user_id).all()
        task_query = Task.query.join(Project).filter(Project.manager_id == user_id)
        task_rows = [t.to_dict() for t in task_query.all()]
        summary = _task_summary(task_query)
        summary.update({
            'total_projects': len(projects),
            'active_projects': len([p for p in projects if p.status == 'ACTIVE']),
            'completed_projects': len([p for p in projects if p.status == 'COMPLETED']),
            'projects_due_soon': len([p for p in projects if p.deadline and p.deadline >= datetime.utcnow().date() and (p.deadline - datetime.utcnow().date()).days <= 7]),
            'overdue_tasks': task_query.filter(Task.deadline < datetime.utcnow().date(), Task.status.notin_(['COMPLETED', 'CANCELLED'])).count(),
            'team_members_involved': len({row[0] for row in db.session.query(Task.assigned_to).join(Project).filter(Project.manager_id == user_id, Task.assigned_to.isnot(None)).distinct().all()}),
            'projects': [AdminService._project_enriched_dict(p) for p in projects[:5]],
            'review_queue_count': task_query.filter(Task.status == 'SUBMITTED').count(),
            'charts': {
                'projects_by_status': _task_chart([p.to_dict() for p in projects], 'status'),
                'tasks_by_status': _task_chart(task_rows, 'status'),
                'tasks_by_priority': _task_chart(task_rows, 'priority'),
                'tasks_by_assignee': RoleModuleService.manager_assignee_spread(user_id),
                'project_health': _task_chart([AdminService._project_enriched_dict(p) for p in projects], 'health_status'),
            },
            'attention': {
                'blocked_tasks': [AdminService._task_enriched_dict(t) for t in task_query.filter(Task.status.in_(['DELAYED', 'REWORK_REQUIRED'])).limit(8).all()],
                'submitted_tasks': [AdminService._task_enriched_dict(t) for t in task_query.filter(Task.status == 'SUBMITTED').limit(8).all()],
                'overdue_tasks': [AdminService._task_enriched_dict(t) for t in task_query.filter(Task.deadline < datetime.utcnow().date(), Task.status.notin_(['COMPLETED', 'CANCELLED'])).limit(8).all()],
            }
        })
        return summary

    @staticmethod
    def manager_assignee_spread(user_id):
        rows = (
            db.session.query(User.name, func.count(Task.id))
            .join(Task, Task.assigned_to == User.id)
            .join(Project, Project.id == Task.project_id)
            .filter(Project.manager_id == _as_int(user_id))
            .group_by(User.name)
            .order_by(func.count(Task.id).desc())
            .all()
        )
        return [{'name': name, 'value': count} for name, count in rows]

    @staticmethod
    def manager_report(user_id):
        dashboard = RoleModuleService.manager_dashboard(user_id)
        workload = RoleModuleService.manager_team_workload(user_id)
        reviews = RoleModuleService.manager_review_queue(user_id)
        projects = Project.query.filter_by(manager_id=_as_int(user_id)).all()
        tasks = Task.query.join(Project).filter(Project.manager_id == _as_int(user_id)).all()
        return {
            'summary': dashboard,
            'workload': workload,
            'reviews': reviews,
            'spread': {
                'project_status': dashboard['charts']['projects_by_status'],
                'task_status': dashboard['charts']['tasks_by_status'],
                'task_priority': dashboard['charts']['tasks_by_priority'],
                'task_assignee': RoleModuleService.manager_assignee_spread(user_id),
                'project_health': _task_chart([AdminService._project_enriched_dict(p) for p in projects], 'health_status'),
                'task_risk': _task_chart([AdminService._task_enriched_dict(t) for t in tasks], 'risk_level'),
            },
        }

    @staticmethod
    def manager_team_workload(user_id):
        uid = _as_int(user_id)
        project_ids = [p.id for p in Project.query.filter_by(manager_id=uid).all()]
        assignee_ids = [row[0] for row in db.session.query(Task.assigned_to).filter(
            Task.project_id.in_(project_ids),
            Task.assigned_to.isnot(None)
        ).distinct().all()]
        users = User.query.filter(User.id.in_(assignee_ids)).all() if assignee_ids else []
        return [{
            'user_id': user.id,
            'name': user.name,
            'active_tasks': Task.query.filter(
                Task.assigned_to == user.id,
                Task.project_id.in_(project_ids),
                Task.status.notin_(['COMPLETED', 'CANCELLED'])
            ).count(),
            'completed_tasks': Task.query.filter(
                Task.assigned_to == user.id,
                Task.project_id.in_(project_ids),
                Task.status == 'COMPLETED'
            ).count(),
            'critical_tasks': Task.query.filter(
                Task.assigned_to == user.id,
                Task.project_id.in_(project_ids),
                Task.priority == 'CRITICAL',
                Task.status.notin_(['COMPLETED', 'CANCELLED'])
            ).count(),
            'overdue_tasks': Task.query.filter(
                Task.assigned_to == user.id,
                Task.project_id.in_(project_ids),
                Task.deadline < datetime.utcnow().date(),
                Task.status.notin_(['COMPLETED', 'CANCELLED'])
            ).count(),
            'estimated_hours': round(sum(
                t.estimated_hours or 0
                for t in Task.query.filter(
                    Task.assigned_to == user.id,
                    Task.project_id.in_(project_ids),
                    Task.status.notin_(['COMPLETED', 'CANCELLED'])
                ).all()
            ), 1),
        } for user in users]

    @staticmethod
    def manager_review_queue(user_id):
        uid = _as_int(user_id)
        tasks = Task.query.join(Project).filter(Project.manager_id == uid, Task.status == 'SUBMITTED').order_by(Task.updated_at.desc()).all()
        return [AdminService._task_enriched_dict(task) for task in tasks]
