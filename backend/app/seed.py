import os
import sys
from datetime import datetime, timedelta
from sqlalchemy import inspect, text

BACKEND_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)

from app.extensions import db
from app.models.audit_log import AuditLog
from app.models.automation_job import AutomationJob
from app.models.client_workflow import ClientApproval, ClientFeedback
from app.models.department import Department
from app.models.employee_profile import EmployeeProfile
from app.models.progress_log import ProgressLog
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.project_milestone import ProjectMilestone
from app.models.system_setting import SystemSetting
from app.models.task import Task
from app.models.task_comment import TaskComment
from app.models.task_workflow import DeadlineExtensionRequest, TaskBlocker, TaskReviewHistory
from app.models.user import User


DEFAULT_PASSWORD = "Stems@2026"
ADMIN_EMAIL = "admin@stems.com"
ADMIN_PASSWORD = "admin123"


def today():
    return datetime.now().date()


def days(offset):
    return today() + timedelta(days=offset)


def now_minus(days_back):
    return datetime.now() - timedelta(days=days_back)


def reset_database():
    db.session.remove()
    inspector = inspect(db.engine)
    tables = inspector.get_table_names()
    if tables:
        dialect = db.engine.dialect.name
        with db.engine.begin() as connection:
            if dialect == "mysql":
                connection.execute(text("SET FOREIGN_KEY_CHECKS=0"))
            for table in reversed(tables):
                connection.execute(text(f"DROP TABLE IF EXISTS `{table}`" if dialect == "mysql" else f'DROP TABLE IF EXISTS "{table}"'))
            if dialect == "mysql":
                connection.execute(text("SET FOREIGN_KEY_CHECKS=1"))
    db.create_all()


def create_user(name, email, role, password=DEFAULT_PASSWORD, active=True, created_days_ago=30, department=None):
    user = User(
        name=name,
        email=email,
        role=role,
        department=department,
        is_active=active,
        created_at=now_minus(created_days_ago),
        updated_at=now_minus(max(created_days_ago - 3, 0)),
    )
    user.set_password(password)
    db.session.add(user)
    return user


def add_profile(user, code, department, designation, manager=None, skills=""):
    user.department = department
    db.session.add(
        EmployeeProfile(
            user=user,
            employee_code=code,
            phone=f"+91-80-45{1000 + user.id:04d}" if user.id else None,
            department=department,
            designation=designation,
            manager=manager,
            skills=skills,
            joining_date=days(-420 + (user.id or 1) * 7),
            status="ACTIVE" if user.is_active else "INACTIVE",
        )
    )


def add_project(title, description, department, manager, client, status, priority, start_offset, deadline_offset, completed_offset=None):
    project = Project(
        title=title,
        description=description,
        department=department,
        manager=manager,
        client=client,
        status=status,
        priority=priority,
        start_date=days(start_offset),
        deadline=days(deadline_offset),
        completed_at=now_minus(abs(completed_offset)) if completed_offset is not None else None,
        created_at=now_minus(abs(start_offset) + 5 if start_offset < 0 else 10),
        updated_at=now_minus(1 if status != "COMPLETED" else max(abs(completed_offset or 1), 1)),
    )
    db.session.add(project)
    return project


def add_task(title, project, assigned_by, assigned_to, status, progress, priority, start_offset, deadline_offset, hours):
    completed_at = None
    if status == "COMPLETED":
        completed_at = datetime.combine(days(deadline_offset), datetime.min.time()) + timedelta(hours=16)
        if "late" in title.lower() or deadline_offset < -8:
            completed_at += timedelta(days=2)

    task = Task(
        title=title,
        description=f"{title} for {project.title}. Includes acceptance checks, owner review, and delivery evidence.",
        project=project,
        creator=assigned_by,
        assignee=assigned_to,
        priority=priority,
        status=status,
        progress=progress,
        estimated_hours=hours,
        start_date=days(start_offset),
        deadline=days(deadline_offset),
        completed_at=completed_at,
        created_at=now_minus(abs(start_offset) + 2 if start_offset < 0 else 3),
        updated_at=now_minus(1 if status != "COMPLETED" else 2),
    )
    db.session.add(task)
    return task


def add_audit(actor, action, entity_type, entity_id, details):
    db.session.add(
        AuditLog(
            actor_id=actor.id,
            actor_name=actor.name,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details,
            ip_address="127.0.0.1",
            user_agent="seed-script",
        )
    )


def seed_data(reset=True):
    if reset:
        reset_database()

    users = {
        "admins": [
            create_user("Ananya Rao", ADMIN_EMAIL, "ADMIN", ADMIN_PASSWORD, True, 160),
            create_user("Vikram Mehta", "vikram.mehta@stems.com", "ADMIN", active=True, created_days_ago=120),
            create_user("Priya Nair", "priya.nair@stems.com", "ADMIN", active=False, created_days_ago=90),
        ],
        "heads": [
            create_user("Meera Iyer", "meera.iyer@stems.com", "DEPARTMENT_HEAD", active=True, created_days_ago=110),
            create_user("Sanjay Kulkarni", "sanjay.kulkarni@stems.com", "DEPARTMENT_HEAD", active=True, created_days_ago=105),
            create_user("Farah Khan", "farah.khan@stems.com", "DEPARTMENT_HEAD", active=True, created_days_ago=98),
            create_user("Rohan Desai", "rohan.desai@stems.com", "DEPARTMENT_HEAD", active=True, created_days_ago=92),
        ],
        "managers": [
            create_user("Nisha Kapoor", "nisha.kapoor@stems.com", "PROJECT_MANAGER", active=True, created_days_ago=88),
            create_user("Arjun Menon", "arjun.menon@stems.com", "PROJECT_MANAGER", active=True, created_days_ago=82),
            create_user("Leena Thomas", "leena.thomas@stems.com", "PROJECT_MANAGER", active=True, created_days_ago=76),
            create_user("Rahul Bansal", "rahul.bansal@stems.com", "PROJECT_MANAGER", active=True, created_days_ago=71),
            create_user("Tanvi Shah", "tanvi.shah@stems.com", "PROJECT_MANAGER", active=False, created_days_ago=66),
        ],
        "employees": [
            create_user("Aditi Sharma", "aditi.sharma@stems.com", "EMPLOYEE", active=True, created_days_ago=64),
            create_user("Bharat Reddy", "bharat.reddy@stems.com", "EMPLOYEE", active=True, created_days_ago=62),
            create_user("Chirag Patel", "chirag.patel@stems.com", "EMPLOYEE", active=True, created_days_ago=60),
            create_user("Deepa Krishnan", "deepa.krishnan@stems.com", "EMPLOYEE", active=True, created_days_ago=58),
            create_user("Esha Verma", "esha.verma@stems.com", "EMPLOYEE", active=True, created_days_ago=56),
            create_user("Faiz Ahmed", "faiz.ahmed@stems.com", "EMPLOYEE", active=True, created_days_ago=54),
            create_user("Gauri Joshi", "gauri.joshi@stems.com", "EMPLOYEE", active=True, created_days_ago=52),
            create_user("Harish Kumar", "harish.kumar@stems.com", "EMPLOYEE", active=True, created_days_ago=50),
            create_user("Isha Sen", "isha.sen@stems.com", "EMPLOYEE", active=True, created_days_ago=48),
            create_user("Jatin Shah", "jatin.shah@stems.com", "EMPLOYEE", active=True, created_days_ago=46),
            create_user("Kavya Pillai", "kavya.pillai@stems.com", "EMPLOYEE", active=True, created_days_ago=44),
            create_user("Lakshya Singh", "lakshya.singh@stems.com", "EMPLOYEE", active=True, created_days_ago=42),
            create_user("Maya Suresh", "maya.suresh@stems.com", "EMPLOYEE", active=True, created_days_ago=40),
            create_user("Neil Dutta", "neil.dutta@stems.com", "EMPLOYEE", active=True, created_days_ago=38),
            create_user("Oviya Raman", "oviya.raman@stems.com", "EMPLOYEE", active=True, created_days_ago=36),
            create_user("Parth Joshi", "parth.joshi@stems.com", "EMPLOYEE", active=False, created_days_ago=34),
        ],
        "clients": [
            create_user("Neha Agarwal", "neha.agarwal@orbitretail.in", "CLIENT", active=True, created_days_ago=30),
            create_user("Manish Gupta", "manish.gupta@mednova.in", "CLIENT", active=True, created_days_ago=28),
            create_user("Ritika Sood", "ritika.sood@fintrust.in", "CLIENT", active=True, created_days_ago=26),
            create_user("Dev Malhotra", "dev.malhotra@logixmart.in", "CLIENT", active=True, created_days_ago=24),
        ],
        "viewers": [
            create_user("Asha Menon", "asha.menon@stems.com", "VIEWER", active=True, created_days_ago=22),
            create_user("Kabir Sethi", "kabir.sethi@stems.com", "VIEWER", active=True, created_days_ago=20),
            create_user("Maya Choudhary", "maya.choudhary@stems.com", "VIEWER", active=False, created_days_ago=18),
        ],
    }
    db.session.commit()

    departments = [
        Department(name="Product Engineering", description="Platform engineering, integrations, QA, and release delivery.", department_head=users["heads"][0]),
        Department(name="Operations Automation", description="Workflow automation, back-office systems, and process optimization.", department_head=users["heads"][1]),
        Department(name="Client Success", description="Client onboarding, feedback, acceptance, and reporting.", department_head=users["heads"][2]),
        Department(name="Data and Insights", description="Reporting, analytics, forecasting, and executive insight delivery.", department_head=users["heads"][3]),
        Department(name="Corporate Projects", description="Internal governance initiatives awaiting a dedicated department head."),
    ]
    db.session.add_all(departments)
    db.session.commit()

    for index, admin in enumerate(users["admins"], 1):
        add_profile(admin, f"ADM-{index:03d}", departments[index % 4], "System Administrator", skills="RBAC, audit controls, system settings")
    for index, head in enumerate(users["heads"], 1):
        add_profile(head, f"HOD-{index:03d}", departments[index - 1], "Department Head", skills="Portfolio governance, risk reviews, resource planning")
    for index, manager in enumerate(users["managers"], 1):
        add_profile(manager, f"PM-{index:03d}", departments[(index - 1) % 4], "Project Manager", manager=users["heads"][(index - 1) % 4], skills="Delivery planning, risk management, stakeholder reporting")
    designations = ["Software Engineer", "QA Analyst", "Business Analyst", "Automation Specialist", "Data Analyst"]
    for index, employee in enumerate(users["employees"], 1):
        add_profile(employee, f"EMP-{index:03d}", departments[(index - 1) % 4], designations[(index - 1) % len(designations)], manager=users["managers"][(index - 1) % 4], skills="React, Flask, SQL, testing, documentation")
    for index, viewer in enumerate(users["viewers"], 1):
        add_profile(viewer, f"VIEW-{index:03d}", departments[index % 4], "Reporting Analyst", manager=users["heads"][index % 4], skills="Dashboards, controls, compliance reviews")
    db.session.commit()

    projects = [
        add_project("FinTrust Payroll Control Center", "Payroll approval workflow with variance checks and finance dashboards.", departments[1], users["managers"][0], users["clients"][2], "ACTIVE", "HIGH", -32, 28),
        add_project("LogixMart Inventory Operations Hub", "Warehouse receiving, reorder automation, and inventory exception management.", departments[0], users["managers"][1], users["clients"][3], "ACTIVE", "HIGH", -24, 45),
        add_project("MedNova Patient Service Portal", "Appointment booking, discharge summary review, and client approval workflow.", departments[0], users["managers"][2], users["clients"][1], "PLANNING", "MEDIUM", 4, 74),
        add_project("Orbit Retail Commerce Launch", "Product catalog readiness, checkout stability, and go-live reporting.", departments[2], users["managers"][3], users["clients"][0], "ACTIVE", "URGENT", -18, 10),
        add_project("Executive Insights Rollout", "Internal performance dashboards and workload reporting.", departments[3], users["managers"][0], None, "COMPLETED", "MEDIUM", -86, -8, completed_offset=-7),
        add_project("Employee Self-Service Refresh", "Internal task productivity workspace and profile improvements.", departments[4], users["managers"][1], None, "ACTIVE", "MEDIUM", -12, 30),
        add_project("Client Reporting Portal", "Client-safe project progress, timelines, approvals, and downloadable reports.", departments[2], users["managers"][2], users["clients"][0], "ACTIVE", "HIGH", -40, -3),
        add_project("Department Governance Cleanup", "Operational cleanup for ownership, safe delete checks, and role visibility.", departments[3], users["managers"][0], None, "COMPLETED", "LOW", -60, -20, completed_offset=-23),
        add_project("Mobile Workforce Pilot", "Tablet-friendly task board and field update workflow.", departments[1], users["managers"][3], None, "PLANNING", "LOW", 12, 90),
        add_project("Audit Evidence Automation", "Evidence capture, export, and audit trail review for management workflows.", departments[4], users["managers"][1], None, "ACTIVE", "URGENT", -28, 6),
    ]
    db.session.commit()

    employees = users["employees"]
    managers = users["managers"]
    for project_index, project in enumerate(projects):
        team = [project.manager, departments[project.department_id - 1].department_head] if project.department_id and departments[project.department_id - 1].department_head else [project.manager]
        team.extend(employees[(project_index + offset) % 15] for offset in range(4))
        for member in {person.id: person for person in team}.values():
            db.session.add(ProjectMember(project=project, user=member, role_on_project=member.role if member.role != "EMPLOYEE" else "CONTRIBUTOR"))
    db.session.commit()

    for project in projects:
        milestone_statuses = ["COMPLETED", "IN_PROGRESS", "PENDING"] if project.status != "COMPLETED" else ["COMPLETED", "COMPLETED", "COMPLETED"]
        for index, status in enumerate(milestone_statuses, 1):
            db.session.add(
                ProjectMilestone(
                    project=project,
                    title=f"{project.title} milestone {index}",
                    description=f"Delivery checkpoint {index} for {project.title}.",
                    due_date=project.start_date + timedelta(days=index * 18),
                    status=status,
                    completed_at=now_minus(24 - index) if status == "COMPLETED" else None,
                )
            )
    db.session.commit()

    task_patterns = [
        ("Requirements alignment", "COMPLETED", 100, "MEDIUM", -20, -10, 12),
        ("Data model and access review", "IN_PROGRESS", 65, "HIGH", -12, 5, 18),
        ("Frontend workflow polish", "IN_PROGRESS", 45, "MEDIUM", -7, 12, 22),
        ("API validation coverage", "SUBMITTED", 100, "HIGH", -8, 2, 16),
        ("Late integration fix", "BLOCKED", 35, "URGENT", -6, -1, 14),
        ("UAT evidence pack", "PENDING", 10, "LOW", 1, 18, 10),
    ]
    tasks = []
    for project_index, project in enumerate(projects):
        for pattern_index, (suffix, status, progress, priority, start_offset, deadline_offset, hours) in enumerate(task_patterns):
            if project.status == "COMPLETED":
                status, progress = "COMPLETED", 100
                deadline_offset = -35 + pattern_index * 3
            if project.status == "PLANNING" and pattern_index > 2:
                status, progress = "ASSIGNED", 0
                deadline_offset = 20 + pattern_index * 6
            assignee = employees[(project_index * 3 + pattern_index) % 15]
            title = f"{project.title}: {suffix}"
            tasks.append(add_task(title, project, project.manager or managers[0], assignee, status, progress, priority, start_offset, deadline_offset, hours))
    db.session.commit()

    for task in tasks:
        first_progress = min(task.progress, 30)
        db.session.add(
            ProgressLog(
                task=task,
                employee_id=task.assigned_to,
                old_progress=0,
                new_progress=first_progress,
                old_status="ASSIGNED",
                new_status="IN_PROGRESS" if first_progress else task.status,
                note="Initial checkpoint recorded from project execution activity.",
                created_at=task.created_at + timedelta(days=1),
            )
        )
        if task.progress > first_progress:
            db.session.add(
                ProgressLog(
                    task=task,
                    employee_id=task.assigned_to,
                    old_progress=first_progress,
                    new_progress=task.progress,
                    old_status="IN_PROGRESS",
                    new_status=task.status,
                    note="Progress updated after owner review and supporting evidence.",
                    created_at=task.updated_at,
                )
            )
        db.session.add(TaskComment(task=task, user_id=task.assigned_by, comment=f"Track delivery evidence and blockers for {task.title}.", visibility="INTERNAL"))
        if task.status == "BLOCKED":
            db.session.add(
                TaskBlocker(
                    task=task,
                    reported_by=task.assigned_to,
                    title=f"Dependency blocking {task.title}",
                    description="A dependent input or approval is missing and needs manager action.",
                    status="OPEN",
                )
            )
            db.session.add(
                DeadlineExtensionRequest(
                    task=task,
                    requested_by=task.assigned_to,
                    old_deadline=task.deadline,
                    requested_deadline=task.deadline + timedelta(days=7),
                    reason="Blocked dependency requires timeline adjustment.",
                    status="PENDING",
                    reviewed_by=task.assigned_by,
                )
            )
        if task.status == "SUBMITTED":
            db.session.add(
                TaskReviewHistory(
                    task=task,
                    reviewer_id=task.assigned_by,
                    action="SUBMITTED_FOR_REVIEW",
                    comment="Task submitted with completion evidence.",
                    old_status="IN_PROGRESS",
                    new_status="SUBMITTED",
                )
            )
    db.session.commit()

    for project in [p for p in projects if p.client_id]:
        db.session.add(ClientFeedback(project=project, client_id=project.client_id, feedback=f"Client review notes for {project.title}. Please keep milestones and progress current.", status="OPEN"))
        approval_status = "APPROVED" if project.status == "COMPLETED" else "PENDING"
        db.session.add(ClientApproval(project=project, client_id=project.client_id, status=approval_status, comment=f"{approval_status.title()} delivery checkpoint for {project.title}.", approved_at=datetime.now() if approval_status == "APPROVED" else None))
    db.session.commit()

    settings = [
        ("company_name", "Smart Task Employee Management System", "string", True, "Public system display name."),
        ("workday_start", "09:30", "string", True, "Default workday start time."),
        ("workday_end", "18:30", "string", True, "Default workday end time."),
        ("deadline_alert_days", "3", "number", False, "Days before deadline to flag due-soon work."),
        ("client_feedback_required", "true", "boolean", False, "Require feedback when clients request changes."),
        ("viewer_export_enabled", "true", "boolean", False, "Allow read-only report exports for viewer role."),
    ]
    for key, value, value_type, is_public, description in settings:
        db.session.add(SystemSetting(key=key, value=value, value_type=value_type, is_public=is_public, description=description))

    jobs = [
        ("Daily overdue task scan", "OVERDUE_TASK_SCAN", "0 9 * * *", "SUCCESS"),
        ("Deadline reminder dispatch", "DEADLINE_REMINDER", "0 10 * * *", "IDLE"),
        ("Weekly workload balance report", "WORKLOAD_CHECK", "0 17 * * 5", "SUCCESS"),
    ]
    for name, job_type, schedule, status in jobs:
        db.session.add(AutomationJob(name=name, job_type=job_type, schedule=schedule, is_active=True, last_run_at=now_minus(1), next_run_at=datetime.now() + timedelta(days=1), status=status, result="Seeded operational job state."))
    db.session.commit()

    add_audit(users["admins"][0], "SEED_RESET", "System", None, "Database cleared and seeded with production-style sample data.")
    add_audit(users["admins"][0], "CREATE", "User", users["managers"][0].id, "Created project manager accounts during seed.")
    add_audit(users["managers"][0], "UPDATE", "Task", tasks[0].id, "Updated task progress as part of seeded workflow.")
    add_audit(users["clients"][0], "COMMENT", "Project", projects[3].id, "Client feedback added during seeded review workflow.")
    db.session.commit()

    print("Database cleared and seeded successfully.")
    print(f"Admin login: {ADMIN_EMAIL} / {ADMIN_PASSWORD}")
    print(f"Default password for all other seeded users: {DEFAULT_PASSWORD}")
    print(f"Seeded {User.query.count()} users, {Department.query.count()} departments, {Project.query.count()} projects, and {Task.query.count()} tasks.")


if __name__ == "__main__":
    from app import create_app

    app = create_app()
    with app.app_context():
        seed_data(reset=True)
