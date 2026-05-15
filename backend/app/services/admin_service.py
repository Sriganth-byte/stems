import csv
import io
import json
from datetime import datetime
from sqlalchemy import func, case, or_
from sqlalchemy.orm import aliased
from app.extensions import db
from app.models.user import User
from app.models.department import Department
from app.models.employee_profile import EmployeeProfile
from app.models.project import Project
from app.models.task import Task
from app.models.audit_log import AuditLog
from app.services.audit_service import AuditService
from app.utils.constants import USER_ROLES, TASK_STATUSES, PROJECT_STATUSES

def paginate_query(query, page=1, limit=20):
    page = max(int(page or 1), 1)
    limit = min(max(int(limit or 20), 1), 100)
    total = query.count()
    items = query.offset((page - 1) * limit).limit(limit).all()
    pages = (total + limit - 1) // limit
    return items, {"page": page, "limit": limit, "total": total, "pages": pages}

class AdminService:
    USER_SORT_COLUMNS = {
        'name': User.name,
        'email': User.email,
        'role': User.role,
        'is_active': User.is_active,
        'created_at': User.created_at,
        'updated_at': User.updated_at,
    }

    @staticmethod
    def _actor_id(actor_id):
        return int(actor_id) if actor_id is not None else None

    @staticmethod
    def _email_domain_expr():
        return func.lower(func.substr(User.email, func.instr(User.email, '@') + 1))

    @staticmethod
    def _parse_datetime(value, end_of_day=False):
        if not value:
            return None
        text = str(value).strip()
        if not text:
            return None
        if len(text) == 10:
            suffix = "T23:59:59.999999" if end_of_day else "T00:00:00"
            text = f"{text}{suffix}"
        return datetime.fromisoformat(text)

    @staticmethod
    def _active_project_statuses():
        return ['PLANNING', 'ACTIVE', 'ON_HOLD']

    @staticmethod
    def _active_task_statuses():
        return ['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'SUBMITTED', 'REWORK_REQUIRED', 'DELAYED']

    @staticmethod
    def _to_date(value):
        if not value:
            return None
        if hasattr(value, 'date') and not isinstance(value, str):
            return value.date()
        if hasattr(value, 'isoformat') and not isinstance(value, str):
            return value
        return datetime.fromisoformat(str(value)).date()

    @staticmethod
    def _date_range_filter(query, column, date_from=None, date_to=None):
        if date_from:
            query = query.filter(column >= AdminService._to_date(date_from))
        if date_to:
            query = query.filter(column <= AdminService._to_date(date_to))
        return query

    @staticmethod
    def _normalize_ids(user_ids):
        ids = []
        for user_id in user_ids or []:
            try:
                parsed = int(user_id)
            except (TypeError, ValueError):
                continue
            if parsed not in ids:
                ids.append(parsed)
        return ids

    @staticmethod
    def _can_deactivate_user(user, actor_id):
        actor_id = AdminService._actor_id(actor_id)
        if not user:
            return "User not found"
        if user.id == actor_id:
            return "Cannot deactivate your own account"
        if user.role == 'ADMIN' and user.is_active:
            active_admins = User.query.filter_by(role='ADMIN', is_active=True).count()
            if active_admins <= 1:
                return "Cannot deactivate the last active ADMIN"
        return None

    @staticmethod
    def _build_users_query(search=None, role=None, status=None, is_active=None,
                           email_domain=None, created_from=None, created_to=None,
                           updated_from=None, updated_to=None, department_id=None):
        query = User.query

        if search:
            q = f"%{search.strip()}%"
            query = query.filter(or_(User.name.ilike(q), User.email.ilike(q), User.role.ilike(q)))
        if role:
            query = query.filter(User.role == role)
        if is_active is not None:
            query = query.filter(User.is_active == is_active)
        elif status:
            normalized = status.lower()
            if normalized == 'active':
                query = query.filter(User.is_active == True)
            elif normalized == 'inactive':
                query = query.filter(User.is_active == False)
        if email_domain:
            domain = email_domain.strip().lower().lstrip('@')
            query = query.filter(AdminService._email_domain_expr() == domain)
        if created_from:
            query = query.filter(User.created_at >= AdminService._parse_datetime(created_from))
        if created_to:
            query = query.filter(User.created_at <= AdminService._parse_datetime(created_to, True))
        if updated_from:
            query = query.filter(User.updated_at >= AdminService._parse_datetime(updated_from))
        if updated_to:
            query = query.filter(User.updated_at <= AdminService._parse_datetime(updated_to, True))
        if department_id:
            query = query.join(EmployeeProfile, User.id == EmployeeProfile.user_id, isouter=True)
            query = query.filter(EmployeeProfile.department_id == department_id)

        return query

    # ── Dashboard ──────────────────────────────────────────────

    @staticmethod
    def get_dashboard_summary():
        total_users = User.query.count()
        active_users = User.query.filter_by(is_active=True).count()
        inactive_users = total_users - active_users
        total_departments = Department.query.count()
        total_projects = Project.query.count()
        active_projects = Project.query.filter_by(status='ACTIVE').count()
        completed_projects = Project.query.filter_by(status='COMPLETED').count()
        total_tasks = Task.query.count()
        completed_tasks = Task.query.filter_by(status='COMPLETED').count()
        pending_tasks = Task.query.filter(Task.status.in_(['PENDING', 'ASSIGNED'])).count()
        delayed_tasks = Task.query.filter_by(status='DELAYED').count()
        overall_productivity = round((completed_tasks / total_tasks * 100) if total_tasks else 0, 1)

        return {
            "total_users": total_users,
            "active_users": active_users,
            "inactive_users": inactive_users,
            "total_departments": total_departments,
            "total_projects": total_projects,
            "active_projects": active_projects,
            "completed_projects": completed_projects,
            "total_tasks": total_tasks,
            "completed_tasks": completed_tasks,
            "pending_tasks": pending_tasks,
            "delayed_tasks": delayed_tasks,
            "overall_productivity": overall_productivity
        }

    @staticmethod
    def get_role_distribution():
        rows = db.session.query(User.role, func.count(User.id)).group_by(User.role).all()
        return [{"role": r, "count": c} for r, c in rows]

    @staticmethod
    def get_task_status_distribution():
        rows = db.session.query(Task.status, func.count(Task.id)).group_by(Task.status).all()
        return [{"status": s, "count": c} for s, c in rows]

    @staticmethod
    def get_department_performance():
        depts = Department.query.all()
        results = []
        for dept in depts:
            emp_count = EmployeeProfile.query.filter_by(department_id=dept.id).count()
            proj_count = Project.query.filter_by(department_id=dept.id).count()

            tasks_q = db.session.query(Task).join(Project).filter(Project.department_id == dept.id)
            completed = tasks_q.filter(Task.status == 'COMPLETED').count()
            delayed = tasks_q.filter(Task.status == 'DELAYED').count()
            total = tasks_q.count()
            score = round((completed / total * 100) if total else 0, 1)

            results.append({
                "department_id": dept.id,
                "department_name": dept.name,
                "total_employees": emp_count,
                "total_projects": proj_count,
                "completed_tasks": completed,
                "delayed_tasks": delayed,
                "productivity_score": score
            })
        return results

    @staticmethod
    def get_recent_activity(limit=10):
        logs = AuditLog.query.order_by(AuditLog.created_at.desc()).limit(limit).all()
        return [{
            "id": l.id,
            "actor_name": l.actor.name if l.actor else "Unknown",
            "action": l.action,
            "entity_type": l.entity_type,
            "entity_id": l.entity_id,
            "details": l.details,
            "created_at": l.created_at.isoformat() if l.created_at else None
        } for l in logs]

    # ── User Management ────────────────────────────────────────

    @staticmethod
    def create_user(data, actor_id):
        if User.query.filter_by(email=data['email']).first():
            return None, "Email already exists"

        role = data.get('role', 'EMPLOYEE')
        dept_id = data.get('department_id')
        user = User(
            name=data['name'],
            email=data['email'],
            role=role,
            department_id=dept_id,
            is_active=data.get('is_active', True)
        )
        user.set_password(data['password'])
        db.session.add(user)
        db.session.flush()

        if role in ['EMPLOYEE', 'PROJECT_MANAGER', 'DEPARTMENT_HEAD']:
            profile = EmployeeProfile(
                user_id=user.id,
                employee_code=data.get('employee_code', f"EMP{user.id:04d}"),
                phone=data.get('phone'),
                department_id=dept_id,
                designation=data.get('designation'),
                manager_id=data.get('manager_id'),
                skills=data.get('skills')
            )
            db.session.add(profile)

        AuditService.log_action(
            actor_id=actor_id,
            action='CREATE_USER',
            entity_type='User',
            entity_id=user.id,
            details={"name": user.name, "email": user.email, "role": user.role}
        )
        db.session.commit()
        return AdminService._user_full_dict(user), None

    @staticmethod
    def get_users(page=1, limit=20, search=None, role=None, status=None,
                  department_id=None, sort_by='created_at', order='desc',
                  email_domain=None, created_from=None, created_to=None,
                  updated_from=None, updated_to=None, is_active=None):
        query = AdminService._build_users_query(
            search=search, role=role, status=status, is_active=is_active,
            email_domain=email_domain, created_from=created_from, created_to=created_to,
            updated_from=updated_from, updated_to=updated_to, department_id=department_id
        )

        sort_col = AdminService.USER_SORT_COLUMNS.get(sort_by, User.created_at)
        query = query.order_by(sort_col.asc() if order == 'asc' else sort_col.desc(), User.id.asc())

        items, pagination = paginate_query(query, page, limit)
        return [AdminService._user_list_dict(u) for u in items], pagination

    @staticmethod
    def get_user_summary():
        total_users = User.query.count()
        active_users = User.query.filter_by(is_active=True).count()
        rows = db.session.query(User.role, func.count(User.id)).group_by(User.role).all()
        role_counts = {role: count for role, count in rows}
        return {
            "total_users": total_users,
            "active_users": active_users,
            "inactive_users": total_users - active_users,
            "count_by_role": {role: role_counts.get(role, 0) for role in USER_ROLES},
            "email_domains": AdminService.get_email_domains()
        }

    @staticmethod
    def get_email_domains():
        domain_expr = AdminService._email_domain_expr()
        rows = (
            db.session.query(domain_expr.label('domain'))
            .filter(User.email.ilike('%@%'))
            .group_by(domain_expr)
            .order_by(domain_expr)
            .all()
        )
        return [row.domain for row in rows if row.domain]

    @staticmethod
    def get_user_by_id(user_id):
        user = db.session.get(User, user_id)
        if not user:
            return None
        return AdminService._user_full_dict(user)

    @staticmethod
    def update_user(user_id, data, actor_id):
        user = db.session.get(User, user_id)
        if not user:
            return None, "User not found"

        if 'email' in data and data['email'] != user.email:
            if User.query.filter(User.email == data['email'], User.id != user_id).first():
                return None, "Email already in use"
            user.email = data['email']
        if 'name' in data:
            user.name = data['name']
        if 'role' in data:
            if user.role == 'ADMIN' and data['role'] != 'ADMIN' and user.is_active:
                active_admins = User.query.filter_by(role='ADMIN', is_active=True).count()
                if active_admins <= 1:
                    return None, "Cannot change the role of the last active ADMIN"
            user.role = data['role']

        profile = EmployeeProfile.query.filter_by(user_id=user_id).first()
        dept_id = data.get('department_id')
        if dept_id is not None:
            user.department_id = dept_id
        if profile:
            if dept_id is not None:
                profile.department_id = dept_id
            if 'designation' in data:
                profile.designation = data['designation']
            if 'phone' in data:
                profile.phone = data['phone']
            if 'manager_id' in data:
                profile.manager_id = data['manager_id']
            if 'skills' in data:
                profile.skills = data['skills']
        elif dept_id or any(k in data for k in ['designation', 'phone', 'manager_id', 'skills']):
            profile = EmployeeProfile(
                user_id=user.id,
                employee_code=f"EMP{user.id:04d}",
                department_id=dept_id,
                designation=data.get('designation'),
                phone=data.get('phone'),
                manager_id=data.get('manager_id'),
                skills=data.get('skills')
            )
            db.session.add(profile)

        AuditService.log_action(
            actor_id=actor_id,
            action='UPDATE_USER',
            entity_type='User',
            entity_id=user.id,
            details={k: data[k] for k in data if k != 'password'}
        )
        db.session.commit()
        return AdminService._user_full_dict(user), None

    @staticmethod
    def update_user_status(user_id, is_active, actor_id):
        user = db.session.get(User, user_id)
        if not user:
            return None, "User not found"
        if not is_active:
            error = AdminService._can_deactivate_user(user, actor_id)
            if error:
                return None, error
        user.is_active = is_active
        AuditService.log_action(
            actor_id=actor_id,
            action=f"{'ACTIVATE' if is_active else 'DEACTIVATE'}_USER",
            entity_type='User',
            entity_id=user.id
        )
        db.session.commit()
        return AdminService._user_full_dict(user), None

    @staticmethod
    def change_user_role(user_id, role, actor_id):
        user = db.session.get(User, user_id)
        if not user:
            return None, "User not found"
        old_role = user.role
        if old_role == 'ADMIN' and role != 'ADMIN' and user.is_active:
            active_admins = User.query.filter_by(role='ADMIN', is_active=True).count()
            if active_admins <= 1:
                return None, "Cannot change the role of the last active ADMIN"
        user.role = role
        AuditService.log_action(
            actor_id=AdminService._actor_id(actor_id),
            action='CHANGE_USER_ROLE',
            entity_type='User',
            entity_id=user.id,
            old_value={"role": old_role},
            new_value={"role": role}
        )
        db.session.commit()
        return AdminService._user_full_dict(user), None

    @staticmethod
    def reset_user_password(user_id, password, actor_id):
        user = db.session.get(User, user_id)
        if not user:
            return None, "User not found"
        user.set_password(password)
        AuditService.log_action(
            actor_id=AdminService._actor_id(actor_id),
            action='RESET_USER_PASSWORD',
            entity_type='User',
            entity_id=user.id,
            details={"email": user.email}
        )
        db.session.commit()
        return AdminService._user_full_dict(user), None

    @staticmethod
    def bulk_update_status(user_ids, is_active, actor_id):
        ids = AdminService._normalize_ids(user_ids)
        users = User.query.filter(User.id.in_(ids)).all()
        found_ids = {u.id for u in users}
        missing_ids = [i for i in ids if i not in found_ids]

        if not is_active:
            active_admins = User.query.filter_by(role='ADMIN', is_active=True).count()
            selected_active_admins = sum(1 for u in users if u.role == 'ADMIN' and u.is_active)
            if selected_active_admins and active_admins - selected_active_admins < 1:
                return None, "Cannot deactivate the last active ADMIN"

        for user in users:
            if not is_active:
                error = AdminService._can_deactivate_user(user, actor_id)
                if error:
                    return None, error

        for user in users:
            user.is_active = is_active

        AuditService.log_action(
            actor_id=AdminService._actor_id(actor_id),
            action='BULK_UPDATE_USER_STATUS',
            entity_type='User',
            details={"user_ids": ids, "is_active": is_active, "missing_ids": missing_ids}
        )
        db.session.commit()
        return {
            "updated_count": len(users),
            "missing_ids": missing_ids,
            "users": [AdminService._user_list_dict(u) for u in users]
        }, None

    @staticmethod
    def bulk_update_role(user_ids, role, actor_id):
        ids = AdminService._normalize_ids(user_ids)
        users = User.query.filter(User.id.in_(ids)).all()
        found_ids = {u.id for u in users}
        missing_ids = [i for i in ids if i not in found_ids]
        active_admins = User.query.filter_by(role='ADMIN', is_active=True).count()
        changing_active_admins = sum(1 for u in users if u.role == 'ADMIN' and u.is_active and role != 'ADMIN')
        if changing_active_admins and active_admins - changing_active_admins < 1:
            return None, "Cannot change the role of the last active ADMIN"

        old_roles = {u.id: u.role for u in users}
        for user in users:
            user.role = role

        AuditService.log_action(
            actor_id=AdminService._actor_id(actor_id),
            action='BULK_UPDATE_USER_ROLE',
            entity_type='User',
            details={"user_ids": ids, "role": role, "old_roles": old_roles, "missing_ids": missing_ids}
        )
        db.session.commit()
        return {
            "updated_count": len(users),
            "missing_ids": missing_ids,
            "users": [AdminService._user_list_dict(u) for u in users]
        }, None

    @staticmethod
    def export_users(actor_id, selected_ids=None, **filters):
        ids = AdminService._normalize_ids(selected_ids)
        query = AdminService._build_users_query(**filters)
        if ids:
            query = query.filter(User.id.in_(ids))
        users = query.order_by(User.created_at.desc(), User.id.asc()).all()

        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(['id', 'name', 'email', 'email_domain', 'role', 'is_active', 'created_at', 'updated_at'])
        for user in users:
            writer.writerow([
                user.id,
                user.name,
                user.email,
                AdminService._email_domain(user.email),
                user.role,
                'active' if user.is_active else 'inactive',
                user.created_at.isoformat() if user.created_at else '',
                user.updated_at.isoformat() if user.updated_at else ''
            ])

        AuditService.log_action(
            actor_id=AdminService._actor_id(actor_id),
            action='EXPORT_USERS',
            entity_type='User',
            details={"selected_ids": ids, "filters": filters, "exported_count": len(users)}
        )
        return output.getvalue(), len(users)

    @staticmethod
    def delete_user(user_id, actor_id):
        user = db.session.get(User, user_id)
        if not user:
            return False, "User not found"
        if user.id == actor_id:
            return False, "Cannot delete your own account"

        has_tasks = Task.query.filter(
            or_(Task.assigned_to == user_id, Task.assigned_by == user_id)
        ).first()
        if has_tasks:
            user.is_active = False
            msg = "User deactivated (has linked tasks/projects)"
        else:
            db.session.delete(user)
            msg = "User deleted"

        AuditService.log_action(
            actor_id=actor_id,
            action='DELETE_USER',
            entity_type='User',
            entity_id=user.id,
            details={"method": msg}
        )
        db.session.commit()
        return True, msg

    # ── Department Management ──────────────────────────────────

    @staticmethod
    def create_department(data, actor_id):
        name = (data.get('name') or '').strip()
        if not name:
            return None, "Department name is required"
        if Department.query.filter(func.lower(Department.name) == name.lower()).first():
            return None, "Department name already exists"

        head_id = data.get('department_head_id')
        if head_id:
            error = AdminService._validate_department_head(head_id)
            if error:
                return None, error

        dept = Department(
            name=name,
            description=data.get('description'),
            department_head_id=head_id
        )
        db.session.add(dept)
        db.session.flush()

        AuditService.log_action(
            actor_id=actor_id,
            action='CREATE_DEPARTMENT',
            entity_type='Department',
            entity_id=dept.id
        )
        db.session.commit()
        return AdminService._dept_full_dict(dept), None

    @staticmethod
    def get_departments(page=1, limit=20, search=None, sort_by='created_at', order='desc',
                        department_head_id=None, created_from=None, created_to=None,
                        updated_from=None, updated_to=None, has_active_projects=None,
                        has_delayed_projects=None, health_status=None):
        query = Department.query.outerjoin(User, Department.department_head_id == User.id)
        if search:
            q = f"%{search}%"
            query = query.filter(or_(
                Department.name.ilike(q),
                Department.description.ilike(q),
                User.name.ilike(q),
                User.email.ilike(q)
            ))
        if department_head_id:
            query = query.filter(Department.department_head_id == department_head_id)
        if created_from:
            query = query.filter(Department.created_at >= AdminService._parse_datetime(created_from))
        if created_to:
            query = query.filter(Department.created_at <= AdminService._parse_datetime(created_to, True))
        if updated_from:
            query = query.filter(Department.updated_at >= AdminService._parse_datetime(updated_from))
        if updated_to:
            query = query.filter(Department.updated_at <= AdminService._parse_datetime(updated_to, True))

        rows = [AdminService._dept_full_dict(d) for d in query.all()]
        if has_active_projects is not None:
            rows = [d for d in rows if (d['stats']['active_project_count'] > 0) == has_active_projects]
        if has_delayed_projects is not None:
            rows = [d for d in rows if (d['stats']['delayed_project_count'] > 0) == has_delayed_projects]
        if health_status:
            rows = [d for d in rows if d['health_status'] == health_status]

        sorters = {
            'name': lambda d: (d['name'] or '').lower(),
            'created_at': lambda d: d['created_at'] or '',
            'updated_at': lambda d: d['updated_at'] or '',
            'department_head_name': lambda d: (d['department_head']['name'] if d['department_head'] else '').lower(),
            'employee_count': lambda d: d['stats']['employee_count'],
            'project_count': lambda d: d['stats']['project_count'],
            'task_completion_rate': lambda d: d['stats']['completion_rate'],
            'completion_rate': lambda d: d['stats']['completion_rate'],
        }
        rows = sorted(rows, key=sorters.get(sort_by, sorters['created_at']), reverse=(order != 'asc'))
        page = max(int(page or 1), 1)
        limit = max(int(limit or 20), 1)
        total = len(rows)
        start = (page - 1) * limit
        return rows[start:start + limit], {"page": page, "limit": limit, "total": total, "pages": (total + limit - 1) // limit}

    @staticmethod
    def get_department_by_id(dept_id):
        dept = db.session.get(Department, dept_id)
        if not dept:
            return None
        return AdminService._dept_detail_dict(dept)

    @staticmethod
    def get_department_details(dept_id):
        dept = db.session.get(Department, dept_id)
        if not dept:
            return None
        data = AdminService._dept_full_dict(dept)
        data['users'] = AdminService.get_department_users(dept_id)
        data['projects'] = AdminService.get_department_projects(dept_id)
        data['tasks'] = AdminService.get_department_tasks(dept_id)
        return data

    @staticmethod
    def update_department(dept_id, data, actor_id):
        dept = db.session.get(Department, dept_id)
        if not dept:
            return None, "Department not found"
        if 'name' in data:
            name = (data.get('name') or '').strip()
            if not name:
                return None, "Department name is required"
            if name != dept.name and Department.query.filter(func.lower(Department.name) == name.lower(), Department.id != dept_id).first():
                return None, "Department name already exists"
            dept.name = name
        if 'description' in data:
            dept.description = data['description']

        head_id = data.get('department_head_id')
        if head_id is not None:
            error = AdminService._validate_department_head(head_id)
            if error:
                return None, error
            dept.department_head_id = head_id

        AuditService.log_action(
            actor_id=actor_id,
            action='UPDATE_DEPARTMENT',
            entity_type='Department',
            entity_id=dept.id
        )
        db.session.commit()
        return AdminService._dept_full_dict(dept), None

    @staticmethod
    def assign_department_head(dept_id, head_user_id, actor_id):
        dept = db.session.get(Department, dept_id)
        if not dept:
            return None, "Department not found"
        error = AdminService._validate_department_head(head_user_id)
        if error:
            return None, error

        old_head_id = dept.department_head_id
        dept.department_head_id = head_user_id
        AuditService.log_action(
            actor_id=actor_id,
            action='CHANGE_DEPARTMENT_HEAD',
            entity_type='Department',
            entity_id=dept.id,
            old_value={"department_head_id": old_head_id},
            new_value={"department_head_id": head_user_id}
        )
        db.session.commit()
        return AdminService._dept_full_dict(dept), None

    @staticmethod
    def delete_department(dept_id, actor_id):
        dept = db.session.get(Department, dept_id)
        if not dept:
            return False, "Department not found"
        dependencies = AdminService._department_delete_dependencies(dept_id)
        if dependencies['users'] or dependencies['active_projects'] or dependencies['active_tasks']:
            AuditService.log_action(
                actor_id=actor_id,
                action='DELETE_DEPARTMENT_ATTEMPT',
                entity_type='Department',
                entity_id=dept.id,
                details=dependencies
            )
            return False, "Cannot delete department with users, active projects, or active tasks."
        db.session.delete(dept)
        AuditService.log_action(
            actor_id=actor_id,
            action='DELETE_DEPARTMENT_SUCCESS',
            entity_type='Department',
            entity_id=dept.id
        )
        db.session.commit()
        return True, "Department deleted"

    @staticmethod
    def get_departments_summary():
        rows = [AdminService._dept_full_dict(d) for d in Department.query.all()]
        with_heads = sum(1 for d in rows if d['department_head'])
        best = max(rows, key=lambda d: d['stats']['completion_rate'], default=None)
        attention_rank = {'GOOD': 0, 'INACTIVE': 1, 'WARNING': 2, 'CRITICAL': 3}
        attention = max(rows, key=lambda d: (attention_rank.get(d['health_status'], 0), d['stats']['delayed_task_count']), default=None)
        return {
            "total_departments": len(rows),
            "departments_with_heads": with_heads,
            "departments_without_heads": len(rows) - with_heads,
            "total_employees": sum(d['stats']['employee_count'] for d in rows),
            "active_projects": sum(d['stats']['active_project_count'] for d in rows),
            "delayed_projects": sum(d['stats']['delayed_project_count'] for d in rows),
            "best_performing_department": AdminService._summary_department(best),
            "department_needing_attention": AdminService._summary_department(attention),
            "charts": {
                "employees_by_department": [{"name": d['name'], "value": d['stats']['employee_count']} for d in rows],
                "projects_by_department": [{"name": d['name'], "value": d['stats']['project_count']} for d in rows],
                "task_completion_by_department": [{"name": d['name'], "value": d['stats']['completion_rate']} for d in rows],
                "delayed_tasks_by_department": [{"name": d['name'], "value": d['stats']['delayed_task_count']} for d in rows],
            }
        }

    @staticmethod
    def get_department_users(dept_id):
        profiles = EmployeeProfile.query.filter_by(department_id=dept_id).all()
        return [{
            "id": p.user.id,
            "name": p.user.name,
            "email": p.user.email,
            "role": p.user.role,
            "is_active": p.user.is_active,
            "designation": p.designation,
            "employee_code": p.employee_code
        } for p in profiles if p.user]

    @staticmethod
    def get_department_projects(dept_id):
        projects = Project.query.filter_by(department_id=dept_id).order_by(Project.created_at.desc()).all()
        return [AdminService._project_list_item(p) for p in projects]

    @staticmethod
    def get_department_tasks(dept_id):
        tasks = Task.query.join(Project).filter(Project.department_id == dept_id).order_by(Task.created_at.desc()).all()
        return [{
            **t.to_dict(),
            "project_title": t.project.title if t.project else None,
            "assigned_to_name": t.assignee.name if t.assignee else None
        } for t in tasks]

    @staticmethod
    def export_departments(actor_id, **filters):
        rows, _ = AdminService.get_departments(page=1, limit=100, **filters)
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow([
            'id', 'name', 'description', 'department_head_name', 'department_head_email',
            'employee_count', 'project_manager_count', 'active_project_count',
            'completed_project_count', 'delayed_project_count', 'total_task_count',
            'completed_task_count', 'delayed_task_count', 'completion_rate', 'health_status'
        ])
        for dept in rows:
            stats = dept['stats']
            head = dept['department_head'] or {}
            writer.writerow([
                dept['id'], dept['name'], dept.get('description') or '',
                head.get('name', ''), head.get('email', ''),
                stats['employee_count'], stats['project_manager_count'],
                stats['active_project_count'], stats['completed_project_count'],
                stats['delayed_project_count'], stats['total_task_count'],
                stats['completed_task_count'], stats['delayed_task_count'],
                stats['completion_rate'], dept['health_status']
            ])
        AuditService.log_action(
            actor_id=actor_id,
            action='EXPORT_DEPARTMENTS',
            entity_type='Department',
            details={"filters": filters, "exported_count": len(rows)}
        )
        return output.getvalue(), len(rows)

    # ── Project Monitoring ─────────────────────────────────────

    @staticmethod
    def get_projects(page=1, limit=20, search=None, department_id=None,
                     manager_id=None, status=None, priority=None,
                     client_id=None, sort_by='created_at', order='desc',
                     project_type=None, deadline_from=None, deadline_to=None,
                     start_from=None, start_to=None, completed_from=None,
                     completed_to=None, due_soon=None, overdue=None,
                     health_status=None):
        Manager = aliased(User)
        Client = aliased(User)
        query = Project.query.outerjoin(Department).outerjoin(Manager, Project.manager_id == Manager.id).outerjoin(Client, Project.client_id == Client.id)
        if search:
            q = f"%{search}%"
            query = query.filter(or_(
                Project.title.ilike(q), Project.description.ilike(q),
                Department.name.ilike(q), Manager.name.ilike(q), Manager.email.ilike(q),
                Client.name.ilike(q), Client.email.ilike(q)
            ))
        if department_id:
            query = query.filter(Project.department_id == department_id)
        if manager_id:
            query = query.filter(Project.manager_id == manager_id)
        if status:
            query = query.filter(Project.status == status)
        if priority:
            query = query.filter(Project.priority == priority)
        if client_id:
            query = query.filter(Project.client_id == client_id)
        if project_type == 'CLIENT_PROJECT':
            query = query.filter(Project.client_id.isnot(None))
        elif project_type == 'INTERNAL_PROJECT':
            query = query.filter(Project.client_id.is_(None))
        query = AdminService._date_range_filter(query, Project.deadline, deadline_from, deadline_to)
        query = AdminService._date_range_filter(query, Project.start_date, start_from, start_to)
        if completed_from:
            query = query.filter(Project.completed_at >= AdminService._parse_datetime(completed_from))
        if completed_to:
            query = query.filter(Project.completed_at <= AdminService._parse_datetime(completed_to, True))

        rows = [AdminService._project_enriched_dict(p) for p in query.all()]
        if due_soon is not None:
            rows = [p for p in rows if p['timeline']['days_left'] is not None and 0 <= p['timeline']['days_left'] <= 7] if due_soon else rows
        if overdue is not None:
            rows = [p for p in rows if p['timeline']['is_overdue'] == overdue]
        if health_status:
            rows = [p for p in rows if p['health_status'] == health_status]

        sorters = {
            'title': lambda p: (p['title'] or '').lower(),
            'status': lambda p: p['status'] or '',
            'priority': lambda p: p['priority'] or '',
            'start_date': lambda p: p['start_date'] or '',
            'deadline': lambda p: p['deadline'] or '',
            'completed_at': lambda p: p['completed_at'] or '',
            'created_at': lambda p: p['created_at'] or '',
            'updated_at': lambda p: p['updated_at'] or '',
            'days_left': lambda p: p['timeline']['days_left'] if p['timeline']['days_left'] is not None else 999999,
            'progress_percentage': lambda p: p['task_stats']['progress_percentage'],
            'department_name': lambda p: (p['department']['name'] if p['department'] else '').lower(),
            'manager_name': lambda p: (p['manager']['name'] if p['manager'] else '').lower(),
            'client_name': lambda p: (p['client']['name'] if p['client'] else '').lower(),
        }
        rows = sorted(rows, key=sorters.get(sort_by, sorters['created_at']), reverse=(order != 'asc'))
        page = max(int(page or 1), 1)
        limit = max(int(limit or 20), 1)
        total = len(rows)
        start = (page - 1) * limit
        return rows[start:start + limit], {"page": page, "limit": limit, "total": total, "pages": (total + limit - 1) // limit}

    @staticmethod
    def get_project_by_id(project_id):
        p = db.session.get(Project, project_id)
        if not p:
            return None
        d = AdminService._project_enriched_dict(p)
        d['tasks'] = AdminService.get_project_tasks(project_id)
        d['team'] = AdminService.get_project_team(project_id)
        return d

    @staticmethod
    def update_project(project_id, data, actor_id):
        p = db.session.get(Project, project_id)
        if not p:
            return None, "Project not found"
        error = AdminService._validate_project_payload(data, p)
        if error:
            return None, error
        for key in ['title', 'description', 'department_id', 'manager_id',
                     'client_id', 'status', 'priority', 'deadline', 'start_date', 'completed_at']:
            if key in data:
                setattr(p, key, data[key])
        AuditService.log_action(
            actor_id=actor_id,
            action='UPDATE_PROJECT',
            entity_type='Project',
            entity_id=project_id,
            details={k: data[k] for k in data}
        )
        db.session.commit()
        return AdminService.get_project_by_id(project_id), None

    @staticmethod
    def get_projects_summary():
        rows = [AdminService._project_enriched_dict(p) for p in Project.query.all()]
        by_status = AdminService._count_rows(rows, 'status')
        by_priority = AdminService._count_rows(rows, 'priority')
        return {
            "total_projects": len(rows),
            "active_projects": by_status.get('ACTIVE', 0),
            "planning_projects": by_status.get('PLANNING', 0),
            "completed_projects": by_status.get('COMPLETED', 0),
            "urgent_projects": sum(1 for p in rows if p['priority'] == 'CRITICAL'),
            "high_priority_projects": sum(1 for p in rows if p['priority'] in ['HIGH', 'CRITICAL']),
            "due_soon_projects": sum(1 for p in rows if p['timeline']['days_left'] is not None and 0 <= p['timeline']['days_left'] <= 7),
            "overdue_projects": sum(1 for p in rows if p['timeline']['is_overdue']),
            "client_projects": sum(1 for p in rows if p['project_type'] == 'CLIENT_PROJECT'),
            "internal_projects": sum(1 for p in rows if p['project_type'] == 'INTERNAL_PROJECT'),
            "charts": {
                "projects_by_status": [{"name": k, "value": v} for k, v in by_status.items()],
                "projects_by_priority": [{"name": k, "value": v} for k, v in by_priority.items()],
                "projects_by_department": AdminService._chart_count(rows, lambda p: p['department']['name'] if p['department'] else 'Unassigned'),
                "project_health_distribution": AdminService._chart_count(rows, lambda p: p['health_status']),
                "due_soon_projects": [{"name": p['title'], "value": p['timeline']['days_left']} for p in rows if p['timeline']['days_left'] is not None and 0 <= p['timeline']['days_left'] <= 7],
                "delayed_overdue_projects": [{"name": p['title'], "value": p['task_stats']['delayed_tasks']} for p in rows if p['timeline']['is_overdue'] or p['task_stats']['delayed_tasks']]
            }
        }

    @staticmethod
    def get_project_tasks(project_id):
        return [AdminService._task_enriched_dict(t) for t in Task.query.filter_by(project_id=project_id).order_by(Task.created_at.desc()).all()]

    @staticmethod
    def get_project_team(project_id):
        project = db.session.get(Project, project_id)
        if not project:
            return None
        users = []
        for user in [project.manager, project.client]:
            if user and user.id not in [u['id'] for u in users]:
                users.append(AdminService._user_ref(user))
        assignees = User.query.join(Task, Task.assigned_to == User.id).filter(Task.project_id == project_id).all()
        for user in assignees:
            if user.id not in [u['id'] for u in users]:
                users.append(AdminService._user_ref(user))
        return users

    @staticmethod
    def get_project_report(project_id):
        project = db.session.get(Project, project_id)
        if not project:
            return None
        data = AdminService._project_enriched_dict(project)
        data['tasks'] = AdminService.get_project_tasks(project_id)
        data['team'] = AdminService.get_project_team(project_id)
        return data

    @staticmethod
    def update_project_field(project_id, field, value, actor_id):
        project = db.session.get(Project, project_id)
        if not project:
            return None, "Project not found"
        data = {field: value}
        error = AdminService._validate_project_payload(data, project)
        if error:
            return None, error
        old = getattr(project, field)
        setattr(project, field, value)
        AuditService.log_action(
            actor_id=actor_id,
            action=f"CHANGE_PROJECT_{field.upper()}",
            entity_type='Project',
            entity_id=project_id,
            old_value={field: old},
            new_value={field: value}
        )
        db.session.commit()
        return AdminService.get_project_by_id(project_id), None

    @staticmethod
    def delete_project(project_id, actor_id):
        project = db.session.get(Project, project_id)
        if not project:
            return False, "Project not found"
        active_tasks = Task.query.filter(Task.project_id == project_id, Task.status.in_(AdminService._active_task_statuses())).count()
        unresolved = Task.query.filter(Task.project_id == project_id, Task.status.in_(['DELAYED', 'BLOCKED'])).count()
        if active_tasks or unresolved:
            AuditService.log_action(actor_id=actor_id, action='DELETE_PROJECT_ATTEMPT', entity_type='Project', entity_id=project_id, details={"active_tasks": active_tasks, "unresolved_delayed_or_blocked_tasks": unresolved})
            return False, "Cannot delete project with active or unresolved delayed/blocked tasks. Archive or complete it instead."
        db.session.delete(project)
        AuditService.log_action(actor_id=actor_id, action='DELETE_PROJECT_SUCCESS', entity_type='Project', entity_id=project_id)
        db.session.commit()
        return True, "Project deleted"

    @staticmethod
    def export_projects(actor_id, **filters):
        rows, _ = AdminService.get_projects(page=1, limit=100000, **filters)
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(['id', 'title', 'project_type', 'department', 'manager', 'client', 'status', 'priority', 'deadline', 'days_left', 'progress_percentage', 'health_status'])
        for p in rows:
            writer.writerow([p['id'], p['title'], p['project_type'], p['department_name'], p['manager_name'], p['client_name'], p['status'], p['priority'], p['deadline'], p['timeline']['days_left'], p['task_stats']['progress_percentage'], p['health_status']])
        AuditService.log_action(actor_id=actor_id, action='EXPORT_PROJECTS', entity_type='Project', details={"filters": filters, "exported_count": len(rows)})
        return output.getvalue(), len(rows)

    # ── Task Monitoring ────────────────────────────────────────

    @staticmethod
    def get_tasks(page=1, limit=20, search=None, status=None, priority=None,
                  assigned_to=None, project_id=None, department_id=None,
                  delayed_only=False, sort_by='created_at', order='desc',
                  assigned_by=None, start_from=None, start_to=None,
                  deadline_from=None, deadline_to=None, completed_from=None,
                  completed_to=None, progress_min=None, progress_max=None,
                  estimated_hours_min=None, estimated_hours_max=None,
                  due_soon=None, overdue=None, blocked_only=None,
                  submitted_only=None, risk_level=None):
        Assignee = aliased(User)
        Creator = aliased(User)
        query = Task.query.join(Project).outerjoin(Assignee, Task.assigned_to == Assignee.id).outerjoin(Creator, Task.assigned_by == Creator.id)
        if search:
            q = f"%{search}%"
            query = query.filter(or_(
                Task.title.ilike(q), Task.description.ilike(q), Project.title.ilike(q),
                Assignee.name.ilike(q), Assignee.email.ilike(q), Creator.name.ilike(q), Creator.email.ilike(q),
                Task.status.ilike(q), Task.priority.ilike(q)
            ))
        if status:
            query = query.filter(Task.status == status)
        if priority:
            query = query.filter(Task.priority == priority)
        if assigned_to:
            query = query.filter(Task.assigned_to == assigned_to)
        if assigned_by:
            query = query.filter(Task.assigned_by == assigned_by)
        if project_id:
            query = query.filter(Task.project_id == project_id)
        if department_id:
            query = query.filter(Project.department_id == department_id)
        if delayed_only:
            query = query.filter(Task.status == 'DELAYED')
        query = AdminService._date_range_filter(query, Task.start_date, start_from, start_to)
        query = AdminService._date_range_filter(query, Task.deadline, deadline_from, deadline_to)
        if completed_from:
            query = query.filter(Task.completed_at >= AdminService._parse_datetime(completed_from))
        if completed_to:
            query = query.filter(Task.completed_at <= AdminService._parse_datetime(completed_to, True))
        if progress_min is not None:
            query = query.filter(Task.progress >= progress_min)
        if progress_max is not None:
            query = query.filter(Task.progress <= progress_max)
        if estimated_hours_min is not None:
            query = query.filter(Task.estimated_hours >= estimated_hours_min)
        if estimated_hours_max is not None:
            query = query.filter(Task.estimated_hours <= estimated_hours_max)
        if blocked_only:
            query = query.filter(Task.status.in_(['BLOCKED', 'DELAYED']))
        if submitted_only:
            query = query.filter(Task.status == 'SUBMITTED')

        rows = [AdminService._task_enriched_dict(t) for t in query.all()]
        if due_soon is not None:
            rows = [t for t in rows if t['timeline']['days_left'] is not None and 0 <= t['timeline']['days_left'] <= 3] if due_soon else rows
        if overdue is not None:
            rows = [t for t in rows if t['timeline']['is_overdue'] == overdue]
        if risk_level:
            rows = [t for t in rows if t['risk_level'] == risk_level]

        risk_rank = {'COMPLETED': 0, 'LOW': 1, 'MEDIUM': 2, 'HIGH': 3, 'CRITICAL': 4, 'BLOCKED': 5}
        sorters = {
            'title': lambda t: (t['title'] or '').lower(),
            'priority': lambda t: t['priority'] or '',
            'status': lambda t: t['status'] or '',
            'progress': lambda t: t['progress'] or 0,
            'estimated_hours': lambda t: t['estimated_hours'] or 0,
            'start_date': lambda t: t['start_date'] or '',
            'deadline': lambda t: t['deadline'] or '',
            'completed_at': lambda t: t['completed_at'] or '',
            'created_at': lambda t: t['created_at'] or '',
            'updated_at': lambda t: t['updated_at'] or '',
            'days_left': lambda t: t['timeline']['days_left'] if t['timeline']['days_left'] is not None else 999999,
            'risk_level': lambda t: risk_rank.get(t['risk_level'], 0),
            'project_title': lambda t: (t['project']['title'] if t['project'] else '').lower(),
            'assigned_to_name': lambda t: (t['assigned_to_user']['name'] if t['assigned_to_user'] else '').lower(),
            'assigned_by_name': lambda t: (t['assigned_by_user']['name'] if t['assigned_by_user'] else '').lower(),
        }
        rows = sorted(rows, key=sorters.get(sort_by, sorters['created_at']), reverse=(order != 'asc'))
        page = max(int(page or 1), 1)
        limit = max(int(limit or 20), 1)
        total = len(rows)
        start = (page - 1) * limit
        return rows[start:start + limit], {"page": page, "limit": limit, "total": total, "pages": (total + limit - 1) // limit}

    @staticmethod
    def get_task_by_id(task_id):
        t = db.session.get(Task, task_id)
        if not t:
            return None
        d = AdminService._task_enriched_dict(t)
        d['comments'] = [c.to_dict() for c in t.comments]
        d['progress_logs'] = [l.to_dict() for l in t.progress_logs]
        return d

    @staticmethod
    def update_task_status(task_id, data, actor_id):
        t = db.session.get(Task, task_id)
        if not t:
            return None, "Task not found"
        if data['status'] == 'COMPLETED' and (t.progress or 0) < 100:
            return None, "Cannot mark task COMPLETED if progress is less than 100"
        old = t.status
        t.status = data['status']
        AuditService.log_action(
            actor_id=actor_id,
            action='OVERRIDE_TASK_STATUS',
            entity_type='Task',
            entity_id=task_id,
            details={"from": old, "to": data['status'], "reason": data.get('reason', '')}
        )
        db.session.commit()
        return AdminService.get_task_by_id(task_id), None

    @staticmethod
    def get_tasks_summary():
        rows = [AdminService._task_enriched_dict(t) for t in Task.query.all()]
        by_status = AdminService._count_rows(rows, 'status')
        by_priority = AdminService._count_rows(rows, 'priority')
        return {
            "total_tasks": len(rows),
            "assigned_tasks": by_status.get('ASSIGNED', 0),
            "pending_tasks": by_status.get('PENDING', 0),
            "in_progress_tasks": by_status.get('IN_PROGRESS', 0),
            "blocked_tasks": sum(1 for t in rows if t['risk_level'] == 'BLOCKED'),
            "submitted_tasks": by_status.get('SUBMITTED', 0),
            "completed_tasks": by_status.get('COMPLETED', 0),
            "urgent_tasks": sum(1 for t in rows if t['priority'] == 'CRITICAL'),
            "high_priority_tasks": sum(1 for t in rows if t['priority'] in ['HIGH', 'CRITICAL']),
            "due_soon_tasks": sum(1 for t in rows if t['timeline']['days_left'] is not None and 0 <= t['timeline']['days_left'] <= 3),
            "overdue_tasks": sum(1 for t in rows if t['timeline']['is_overdue']),
            "average_progress": round(sum(t['progress'] or 0 for t in rows) / len(rows), 1) if rows else 0,
            "total_estimated_hours": sum(t['estimated_hours'] or 0 for t in rows),
            "charts": {
                "tasks_by_status": [{"name": k, "value": v} for k, v in by_status.items()],
                "tasks_by_priority": [{"name": k, "value": v} for k, v in by_priority.items()],
                "tasks_by_project": AdminService._chart_count(rows, lambda t: t['project']['title'] if t['project'] else 'Unassigned'),
                "task_progress_distribution": AdminService._progress_distribution(rows),
                "blocked_tasks_by_project": AdminService._chart_count([t for t in rows if t['risk_level'] == 'BLOCKED'], lambda t: t['project']['title'] if t['project'] else 'Unassigned'),
                "estimated_hours_by_employee": AdminService._chart_sum(rows, lambda t: t['assigned_to_user']['name'] if t['assigned_to_user'] else 'Unassigned', lambda t: t['estimated_hours'] or 0)
            }
        }

    @staticmethod
    def get_task_project(task_id):
        task = db.session.get(Task, task_id)
        return AdminService._project_enriched_dict(task.project) if task and task.project else None

    @staticmethod
    def get_task_assignee(task_id):
        task = db.session.get(Task, task_id)
        if not task or not task.assignee:
            return None
        data = AdminService._user_ref(task.assignee)
        data['workload'] = AdminService._assignee_workload(task.assigned_to)
        return data

    @staticmethod
    def get_task_report(task_id):
        return AdminService.get_task_by_id(task_id)

    @staticmethod
    def update_task_field(task_id, field, value, actor_id):
        task = db.session.get(Task, task_id)
        if not task:
            return None, "Task not found"
        error = AdminService._validate_task_field(task, field, value)
        if error:
            return None, error
        old = getattr(task, field)
        setattr(task, field, value)
        AuditService.log_action(actor_id=actor_id, action=f"CHANGE_TASK_{field.upper()}", entity_type='Task', entity_id=task_id, old_value={field: old}, new_value={field: value})
        db.session.commit()
        return AdminService.get_task_by_id(task_id), None

    @staticmethod
    def delete_task(task_id, actor_id, force=False):
        task = db.session.get(Task, task_id)
        if not task:
            return False, "Task not found"
        if task.status == 'SUBMITTED':
            AuditService.log_action(actor_id=actor_id, action='DELETE_TASK_ATTEMPT', entity_type='Task', entity_id=task_id, details={"status": task.status})
            return False, "Cannot delete submitted tasks."
        if task.status == 'COMPLETED' and not force:
            return False, "Cannot delete completed tasks unless admin confirms."
        if task.project and task.project.status in AdminService._active_project_statuses() and task.status in AdminService._active_task_statuses():
            return False, "Cannot delete task linked to an active project workflow while unsafe."
        db.session.delete(task)
        AuditService.log_action(actor_id=actor_id, action='DELETE_TASK_SUCCESS', entity_type='Task', entity_id=task_id)
        db.session.commit()
        return True, "Task deleted"

    @staticmethod
    def export_tasks(actor_id, **filters):
        rows, _ = AdminService.get_tasks(page=1, limit=100000, **filters)
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(['id', 'title', 'project', 'assigned_to', 'assigned_by', 'status', 'priority', 'progress', 'estimated_hours', 'deadline', 'days_left', 'risk_level'])
        for t in rows:
            writer.writerow([t['id'], t['title'], t['project_title'], t['assigned_to_name'], t['assigned_by_name'], t['status'], t['priority'], t['progress'], t['estimated_hours'], t['deadline'], t['timeline']['days_left'], t['risk_level']])
        AuditService.log_action(actor_id=actor_id, action='EXPORT_TASKS', entity_type='Task', details={"filters": filters, "exported_count": len(rows)})
        return output.getvalue(), len(rows)

    # ── Reports ────────────────────────────────────────────────

    @staticmethod
    def get_productivity_report():
        total_users = User.query.count()
        total_tasks = Task.query.count()
        completed = Task.query.filter_by(status='COMPLETED').count()
        delayed = Task.query.filter_by(status='DELAYED').count()
        completion_rate = round((completed / total_tasks * 100) if total_tasks else 0, 1)
        delay_rate = round((delayed / total_tasks * 100) if total_tasks else 0, 1)

        dept_perf = AdminService.get_department_performance()
        employees = User.query.filter(User.role == 'EMPLOYEE').all()
        emp_perf = []
        for e in employees:
            ts = Task.query.filter_by(assigned_to=e.id)
            tc = ts.count()
            tc_comp = ts.filter(Task.status == 'COMPLETED').count()
            tc_delay = ts.filter(Task.status == 'DELAYED').count()
            emp_perf.append({
                "id": e.id, "name": e.name,
                "total_tasks": tc, "completed": tc_comp,
                "delayed": tc_delay,
                "completion_rate": round((tc_comp / tc * 100) if tc else 0, 1)
            })

        managers = User.query.filter(User.role == 'PROJECT_MANAGER').all()
        mgr_perf = []
        for m in managers:
            projs = Project.query.filter_by(manager_id=m.id).all()
            pids = [p.id for p in projs]
            ts = Task.query.filter(Task.project_id.in_(pids)) if pids else Task.query.filter_by(id=None)
            mgr_perf.append({
                "id": m.id, "name": m.name,
                "projects": len(projs),
                "tasks": ts.count(),
                "completed": ts.filter(Task.status == 'COMPLETED').count(),
                "delayed": ts.filter(Task.status == 'DELAYED').count()
            })

        return {
            "overall": {
                "total_users": total_users,
                "total_tasks": total_tasks,
                "completed_tasks": completed,
                "delayed_tasks": delayed,
                "completion_rate": completion_rate,
                "delay_rate": delay_rate
            },
            "department_productivity": dept_perf,
            "employee_productivity": emp_perf,
            "manager_productivity": mgr_perf
        }

    @staticmethod
    def get_workload_report():
        employees = User.query.filter(User.role == 'EMPLOYEE').all()
        result = []
        for e in employees:
            ts = Task.query.filter_by(assigned_to=e.id)
            active = ts.filter(Task.status.in_(['ASSIGNED', 'IN_PROGRESS'])).count()
            high_priority = ts.filter(Task.priority.in_(['HIGH', 'CRITICAL']),
                                      Task.status.in_(['ASSIGNED', 'IN_PROGRESS'])).count()
            overdue = ts.filter(Task.deadline < datetime.now().date(),
                                Task.status.notin_(['COMPLETED', 'CANCELLED'])).count()
            workload_score = round((active * 10 + high_priority * 5 + overdue * 15) / 2, 1)
            result.append({
                "id": e.id, "name": e.name,
                "department": e.employee_profile.department.name if e.employee_profile and e.employee_profile.department else None,
                "active_tasks": active,
                "high_priority_tasks": high_priority,
                "overdue_tasks": overdue,
                "workload_score": min(workload_score, 100)
            })
        return sorted(result, key=lambda x: x['workload_score'], reverse=True)

    @staticmethod
    def get_delayed_tasks_report():
        tasks = Task.query.filter_by(status='DELAYED').order_by(Task.deadline.asc()).all()
        return [{
            "id": t.id, "title": t.title,
            "project_id": t.project_id,
            "project_title": t.project.title if t.project else None,
            "assigned_to": t.assigned_to,
            "assigned_to_name": t.assignee.name if t.assignee else None,
            "priority": t.priority,
            "deadline": t.deadline.isoformat() if t.deadline else None,
            "progress": t.progress,
            "days_overdue": (datetime.now().date() - t.deadline).days if t.deadline else 0
        } for t in tasks]

    # ── Audit Logs ─────────────────────────────────────────────

    @staticmethod
    def get_audit_logs(page=1, limit=50, search=None, actor_id=None,
                        action=None, entity_type=None, date_from=None, date_to=None):
        query = AuditLog.query
        if search:
            q = f"%{search}%"
            query = query.join(User, AuditLog.actor_id == User.id).filter(
                or_(User.name.ilike(q), AuditLog.action.ilike(q),
                    AuditLog.entity_type.ilike(q))
            )
        if actor_id:
            query = query.filter_by(actor_id=actor_id)
        if action:
            query = query.filter(AuditLog.action.ilike(f"%{action}%"))
        if entity_type:
            query = query.filter_by(entity_type=entity_type)
        if date_from:
            query = query.filter(AuditLog.created_at >= datetime.fromisoformat(date_from))
        if date_to:
            query = query.filter(AuditLog.created_at <= datetime.fromisoformat(date_to))

        query = query.order_by(AuditLog.created_at.desc())
        items, pagination = paginate_query(query, page, limit)
        return [{
            "id": l.id,
            "actor_id": l.actor_id,
            "actor_name": l.actor.name if l.actor else "Unknown",
            "action": l.action,
            "entity_type": l.entity_type,
            "entity_id": l.entity_id,
            "details": l.details,
            "created_at": l.created_at.isoformat() if l.created_at else None
        } for l in items], pagination

    # ── AI Insights ────────────────────────────────────────────

    @staticmethod
    def get_ai_insights():
        delayed_dept = db.session.query(
            Department.name,
            func.count(Task.id).label('delayed_count')
        ).join(Project, Project.department_id == Department.id
        ).join(Task, Task.project_id == Project.id
        ).filter(Task.status == 'DELAYED'
        ).group_by(Department.id, Department.name
        ).order_by(func.count(Task.id).desc()).first()

        overloaded = db.session.query(
            User.name, func.count(Task.id).label('task_count')
        ).join(Task, Task.assigned_to == User.id, isouter=True
        ).filter(User.role == 'EMPLOYEE'
        ).group_by(User.id, User.name
        ).having(func.count(Task.id) >= 5
        ).order_by(func.count(Task.id).desc()).all()

        high_risk_projects = Project.query.filter(
            Project.status == 'ACTIVE',
            Project.deadline < datetime.now().date()
        ).count()

        total_projects = Project.query.filter_by(status='ACTIVE').count()

        insights = []
        if delayed_dept:
            insights.append({
                "type": "warning",
                "title": "Delayed Tasks by Department",
                "message": f"{delayed_dept.name} has the highest number of delayed tasks ({delayed_dept.delayed_count}).",
                "severity": "high"
            })
        if overloaded:
            names = [o.name for o in overloaded[:3]]
            insights.append({
                "type": "warning",
                "title": "Overloaded Employees",
                "message": f"{', '.join(names)} have 5+ active tasks each and may need workload balancing.",
                "severity": "medium"
            })
        if high_risk_projects:
            insights.append({
                "type": "danger",
                "title": "Project Delay Risks",
                "message": f"{high_risk_projects} active project(s) have passed their deadline and are at high risk.",
                "severity": "high"
            })
        improved_dept = db.session.query(
            Department.name, func.count(Task.id).label('done')
        ).join(Project, Project.department_id == Department.id
        ).join(Task, Task.project_id == Project.id
        ).filter(Task.status == 'COMPLETED',
                 Task.updated_at >= datetime.now().date()
        ).group_by(Department.name
        ).order_by(func.count(Task.id).desc()).first()
        if improved_dept:
            insights.append({
                "type": "success",
                "title": "Productivity Improvement",
                "message": f"{improved_dept.name} completed {improved_dept.done} task(s) today - improved productivity.",
                "severity": "low"
            })
        if not insights:
            insights.append({
                "type": "info",
                "title": "All Clear",
                "message": "No major issues detected. System is running smoothly.",
                "severity": "low"
            })
        return insights

    @staticmethod
    def get_workload_suggestions():
        employees = User.query.filter(User.role == 'EMPLOYEE').all()
        suggestions = []
        for e in employees:
            active = Task.query.filter(
                Task.assigned_to == e.id,
                Task.status.in_(['ASSIGNED', 'IN_PROGRESS'])
            ).count()
            if active >= 6:
                suggestions.append({
                    "employee_id": e.id,
                    "employee_name": e.name,
                    "active_tasks": active,
                    "suggestion": f"Consider reassigning some tasks from {e.name} who has {active} active tasks.",
                    "priority": "high"
                })
            elif active >= 4:
                suggestions.append({
                    "employee_id": e.id,
                    "employee_name": e.name,
                    "active_tasks": active,
                    "suggestion": f"Monitor {e.name}'s workload ({active} active tasks).",
                    "priority": "medium"
                })
        return suggestions

    @staticmethod
    def get_ai_productivity_summary():
        summary = AdminService.get_dashboard_summary()
        insights = AdminService.get_ai_insights()
        return {
            "period": "Current",
            "summary": summary,
            "insights": insights,
            "generated_at": datetime.now().isoformat()
        }

    # ── Helper Dict Builders ───────────────────────────────────

    @staticmethod
    def _user_list_dict(user):
        profile = user.employee_profile
        return {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "email_domain": AdminService._email_domain(user.email),
            "role": user.role,
            "is_active": user.is_active,
            "department_id": user.department_id or (profile.department_id if profile else None),
            "department_name": (user.department.name if user.department else None) or (profile.department.name if profile and profile.department else None),
            "designation": profile.designation if profile else None,
            "created_at": user.created_at.isoformat() if user.created_at else None,
            "updated_at": user.updated_at.isoformat() if user.updated_at else None
        }

    @staticmethod
    def _user_full_dict(user):
        profile = user.employee_profile
        assigned = Task.query.filter_by(assigned_to=user.id)
        return {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "email_domain": AdminService._email_domain(user.email),
            "role": user.role,
            "is_active": user.is_active,
            "phone": profile.phone if profile else None,
            "department_id": user.department_id or (profile.department_id if profile else None),
            "department_name": (user.department.name if user.department else None) or (profile.department.name if profile and profile.department else None),
            "designation": profile.designation if profile else None,
            "manager_id": profile.manager_id if profile else None,
            "manager_name": profile.manager.name if profile and profile.manager else None,
            "skills": profile.skills if profile else None,
            "employee_code": profile.employee_code if profile else None,
            "joining_date": profile.joining_date.isoformat() if profile and profile.joining_date else None,
            "assigned_tasks_count": assigned.count(),
            "completed_tasks_count": assigned.filter(Task.status == 'COMPLETED').count(),
            "created_at": user.created_at.isoformat() if user.created_at else None,
            "updated_at": user.updated_at.isoformat() if user.updated_at else None
        }

    @staticmethod
    def _user_ref(user):
        if not user:
            return None
        return {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "is_active": user.is_active}

    @staticmethod
    def _department_ref(dept):
        if not dept:
            return None
        return {"id": dept.id, "name": dept.name, "description": dept.description}

    @staticmethod
    def _timeline(start_date=None, deadline=None, completed_at=None, status=None):
        start = AdminService._to_date(start_date) if start_date else None
        due = AdminService._to_date(deadline) if deadline else None
        completed = AdminService._to_date(completed_at) if completed_at else None
        today = datetime.utcnow().date()
        days_left = (due - today).days if due and not completed else None
        is_overdue = bool(due and not completed and status not in ['COMPLETED', 'CANCELLED'] and due < today)
        return {
            "duration_days": (due - start).days if start and due else None,
            "days_left": days_left,
            "is_overdue": is_overdue,
            "completed_late": bool(completed and due and completed > due),
            "completed_on_time": bool(completed and due and completed <= due)
        }

    @staticmethod
    def _project_task_stats(project_id):
        tasks = Task.query.filter_by(project_id=project_id)
        total = tasks.count()
        completed = tasks.filter(Task.status == 'COMPLETED').count()
        pending = tasks.filter(Task.status.in_(['PENDING', 'ASSIGNED'])).count()
        delayed = tasks.filter(Task.status == 'DELAYED').count()
        blocked = tasks.filter(Task.status.in_(['BLOCKED', 'REWORK_REQUIRED'])).count()
        return {
            "total_tasks": total,
            "completed_tasks": completed,
            "pending_tasks": pending,
            "delayed_tasks": delayed,
            "blocked_tasks": blocked,
            "progress_percentage": round((completed / total * 100) if total else 0, 1)
        }

    @staticmethod
    def _project_health(project, stats, timeline):
        if project.status == 'COMPLETED':
            return 'COMPLETED'
        if project.status == 'PLANNING':
            return 'PLANNING'
        if timeline['is_overdue'] and stats['progress_percentage'] < 80:
            return 'CRITICAL'
        if project.priority == 'CRITICAL' or stats['blocked_tasks'] or stats['delayed_tasks'] >= 3:
            return 'AT_RISK'
        if timeline['is_overdue'] or stats['delayed_tasks'] or stats['progress_percentage'] < 50:
            return 'NEEDS_ATTENTION'
        return 'ON_TRACK'

    @staticmethod
    def _project_enriched_dict(project):
        stats = AdminService._project_task_stats(project.id)
        timeline = AdminService._timeline(project.start_date, project.deadline, project.completed_at, project.status)
        data = project.to_dict()
        data.update({
            "department": AdminService._department_ref(project.department),
            "manager": AdminService._user_ref(project.manager),
            "client": AdminService._user_ref(project.client),
            "department_name": project.department.name if project.department else None,
            "manager_name": project.manager.name if project.manager else None,
            "client_name": project.client.name if project.client else None,
            "project_type": "CLIENT_PROJECT" if project.client_id else "INTERNAL_PROJECT",
            "timeline": timeline,
            "task_stats": stats,
            "health_status": AdminService._project_health(project, stats, timeline),
            "total_tasks": stats['total_tasks'],
            "completed_tasks": stats['completed_tasks'],
            "delayed_tasks": stats['delayed_tasks'],
            "progress": stats['progress_percentage']
        })
        return data

    @staticmethod
    def _task_risk(task, timeline):
        if task.status == 'COMPLETED':
            return 'COMPLETED'
        if task.status in ['BLOCKED', 'DELAYED']:
            return 'BLOCKED'
        if timeline['is_overdue'] and (task.progress or 0) < 80:
            return 'CRITICAL'
        if task.priority == 'CRITICAL' or (timeline['days_left'] is not None and timeline['days_left'] <= 1 and (task.progress or 0) < 90):
            return 'HIGH'
        if task.priority == 'HIGH' or (timeline['days_left'] is not None and timeline['days_left'] <= 3):
            return 'MEDIUM'
        return 'LOW'

    @staticmethod
    def _assignee_workload(user_id):
        if not user_id:
            return None
        active = Task.query.filter(Task.assigned_to == user_id, Task.status.in_(AdminService._active_task_statuses()))
        active_count = active.count()
        blocked_count = active.filter(Task.status.in_(['BLOCKED', 'DELAYED'])).count()
        urgent_count = active.filter(Task.priority.in_(['HIGH', 'CRITICAL'])).count()
        hours = sum(t.estimated_hours or 0 for t in active.all())
        level = 'LOW'
        if active_count >= 8 or hours >= 60:
            level = 'HIGH'
        elif active_count >= 4 or hours >= 30:
            level = 'MEDIUM'
        return {
            "active_task_count": active_count,
            "blocked_task_count": blocked_count,
            "urgent_task_count": urgent_count,
            "total_estimated_hours": hours,
            "workload_level": level
        }

    @staticmethod
    def _task_enriched_dict(task):
        timeline = AdminService._timeline(task.start_date, task.deadline, task.completed_at, task.status)
        project = task.project
        data = task.to_dict()
        data.update({
            "project": {"id": project.id, "title": project.title, "status": project.status, "department": AdminService._department_ref(project.department), "client": AdminService._user_ref(project.client)} if project else None,
            "assigned_by_user": AdminService._user_ref(task.creator),
            "assigned_to_user": AdminService._user_ref(task.assignee),
            "project_title": project.title if project else None,
            "assigned_to_name": task.assignee.name if task.assignee else None,
            "assigned_by_name": task.creator.name if task.creator else None,
            "timeline": timeline,
            "workload": AdminService._assignee_workload(task.assigned_to),
            "risk_level": AdminService._task_risk(task, timeline)
        })
        return data

    @staticmethod
    def _validate_project_payload(data, existing=None):
        title = data.get('title', existing.title if existing else None)
        description = data.get('description', existing.description if existing else None)
        if title is not None and not str(title).strip():
            return "Project title is required"
        if description is not None and not str(description).strip():
            return "Description is required"
        dept_id = data.get('department_id', existing.department_id if existing else None)
        if dept_id and not db.session.get(Department, dept_id):
            return "Department not found"
        manager_id = data.get('manager_id', existing.manager_id if existing else None)
        if manager_id:
            manager = db.session.get(User, manager_id)
            if not manager:
                return "Manager not found"
            if manager.role != 'PROJECT_MANAGER':
                return "Manager must have role PROJECT_MANAGER"
            if not manager.is_active:
                return "Manager must be active"
        client_id = data.get('client_id', existing.client_id if existing else None)
        if client_id:
            client = db.session.get(User, client_id)
            if not client:
                return "Client not found"
            if client.role != 'CLIENT':
                return "Client must have role CLIENT"
        start = data.get('start_date', existing.start_date if existing else None)
        deadline = data.get('deadline', existing.deadline if existing else None)
        completed = data.get('completed_at', existing.completed_at if existing else None)
        if start and deadline and AdminService._to_date(start) > AdminService._to_date(deadline):
            return "Start date cannot be after deadline"
        if start and completed and AdminService._to_date(completed) < AdminService._to_date(start):
            return "Completed date cannot be before start date"
        return None

    @staticmethod
    def _validate_task_field(task, field, value):
        if field == 'assigned_to':
            user = db.session.get(User, value)
            if not user:
                return "Assignee not found"
            if not user.is_active:
                return "Assignee must be active"
            if user.role not in ['EMPLOYEE', 'PROJECT_MANAGER', 'DEPARTMENT_HEAD']:
                return "Assignee must have a valid executable role"
        if field == 'progress':
            if task.status == 'COMPLETED' and value < 100:
                return "Cannot set progress below 100 if status is COMPLETED"
        if field == 'deadline' and task.start_date and task.start_date > value:
            return "Start date cannot be after deadline"
        return None

    @staticmethod
    def _count_rows(rows, key):
        counts = {}
        for row in rows:
            counts[row.get(key)] = counts.get(row.get(key), 0) + 1
        return counts

    @staticmethod
    def _chart_count(rows, key_fn):
        counts = {}
        for row in rows:
            key = key_fn(row) or 'Unassigned'
            counts[key] = counts.get(key, 0) + 1
        return [{"name": k, "value": v} for k, v in counts.items()]

    @staticmethod
    def _chart_sum(rows, key_fn, value_fn):
        counts = {}
        for row in rows:
            key = key_fn(row) or 'Unassigned'
            counts[key] = counts.get(key, 0) + value_fn(row)
        return [{"name": k, "value": v} for k, v in counts.items()]

    @staticmethod
    def _progress_distribution(rows):
        buckets = {'0-25': 0, '26-50': 0, '51-75': 0, '76-99': 0, '100': 0}
        for row in rows:
            progress = row.get('progress') or 0
            if progress == 100:
                buckets['100'] += 1
            elif progress > 75:
                buckets['76-99'] += 1
            elif progress > 50:
                buckets['51-75'] += 1
            elif progress > 25:
                buckets['26-50'] += 1
            else:
                buckets['0-25'] += 1
        return [{"name": k, "value": v} for k, v in buckets.items()]

    @staticmethod
    def _email_domain(email):
        if not email or '@' not in email:
            return None
        return email.rsplit('@', 1)[1].lower()

    @staticmethod
    def _dept_full_dict(dept):
        stats = AdminService._department_stats(dept.id)
        head = dept.department_head
        return {
            "id": dept.id,
            "name": dept.name,
            "description": dept.description,
            "department_head_id": dept.department_head_id,
            "department_head_name": head.name if head else None,
            "department_head": AdminService._department_head_dict(head),
            "stats": stats,
            "health_status": AdminService._department_health(dept, stats),
            "total_employees": stats['employee_count'],
            "total_projects": stats['project_count'],
            "completed_tasks": stats['completed_task_count'],
            "delayed_tasks": stats['delayed_task_count'],
            "productivity_score": stats['completion_rate'],
            "created_at": dept.created_at.isoformat() if dept.created_at else None,
            "updated_at": dept.updated_at.isoformat() if dept.updated_at else None
        }

    @staticmethod
    def _dept_detail_dict(dept):
        d = AdminService._dept_full_dict(dept)
        d['employees'] = AdminService.get_department_users(dept.id)
        d['projects'] = AdminService.get_department_projects(dept.id)
        return d

    @staticmethod
    def _department_head_dict(head):
        if not head:
            return None
        return {
            "id": head.id,
            "name": head.name,
            "email": head.email,
            "role": head.role,
            "is_active": head.is_active
        }

    @staticmethod
    def _department_stats(dept_id):
        users_q = User.query.join(EmployeeProfile, User.id == EmployeeProfile.user_id).filter(EmployeeProfile.department_id == dept_id)
        projects_q = Project.query.filter_by(department_id=dept_id)
        tasks_q = Task.query.join(Project).filter(Project.department_id == dept_id)
        total_tasks = tasks_q.count()
        completed_tasks = tasks_q.filter(Task.status == 'COMPLETED').count()
        delayed_projects = projects_q.filter(
            Project.deadline < datetime.now().date(),
            Project.status.notin_(['COMPLETED', 'CANCELLED'])
        ).count()
        return {
            "employee_count": users_q.count(),
            "project_manager_count": users_q.filter(User.role == 'PROJECT_MANAGER').count(),
            "project_count": projects_q.count(),
            "active_project_count": projects_q.filter(Project.status.in_(AdminService._active_project_statuses())).count(),
            "completed_project_count": projects_q.filter(Project.status == 'COMPLETED').count(),
            "delayed_project_count": delayed_projects,
            "total_task_count": total_tasks,
            "completed_task_count": completed_tasks,
            "delayed_task_count": tasks_q.filter(Task.status == 'DELAYED').count(),
            "completion_rate": round((completed_tasks / total_tasks * 100) if total_tasks else 0, 1)
        }

    @staticmethod
    def _department_health(dept, stats):
        if stats['employee_count'] == 0 and stats['active_project_count'] == 0:
            return 'INACTIVE'
        if not dept.department_head_id or stats['delayed_project_count'] > 0 or stats['delayed_task_count'] >= 3:
            return 'CRITICAL'
        if stats['employee_count'] == 0 or stats['active_project_count'] == 0 or stats['completion_rate'] < 60:
            return 'WARNING'
        return 'GOOD'

    @staticmethod
    def _validate_department_head(head_id):
        head = db.session.get(User, head_id)
        if not head:
            return "Department head user not found"
        if head.role != 'DEPARTMENT_HEAD':
            return "User must have DEPARTMENT_HEAD role"
        if not head.is_active:
            return "Department head must be active"
        return None

    @staticmethod
    def _department_delete_dependencies(dept_id):
        active_project_ids = [p.id for p in Project.query.filter(
            Project.department_id == dept_id,
            Project.status.in_(AdminService._active_project_statuses())
        ).all()]
        active_tasks = Task.query.join(Project).filter(
            Project.department_id == dept_id,
            Task.status.in_(AdminService._active_task_statuses())
        ).count()
        return {
            "users": EmployeeProfile.query.filter_by(department_id=dept_id).count(),
            "active_projects": len(active_project_ids),
            "active_tasks": active_tasks
        }

    @staticmethod
    def _summary_department(dept):
        if not dept:
            return None
        return {
            "id": dept['id'],
            "name": dept['name'],
            "health_status": dept['health_status'],
            "completion_rate": dept['stats']['completion_rate'],
            "delayed_task_count": dept['stats']['delayed_task_count']
        }

    @staticmethod
    def _project_list_item(project):
        tasks = Task.query.filter_by(project_id=project.id)
        return {
            **project.to_dict(),
            "manager_name": project.manager.name if project.manager else None,
            "client_name": project.client.name if project.client else None,
            "task_count": tasks.count(),
            "completed_task_count": tasks.filter(Task.status == 'COMPLETED').count(),
            "delayed_task_count": tasks.filter(Task.status == 'DELAYED').count()
        }
