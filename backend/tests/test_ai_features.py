import pytest
from datetime import date, timedelta
from flask_jwt_extended import create_access_token

from app import create_app
from app.ai.ai_service import RoleAwareAIService
from app.extensions import db
from app.models.department import Department
from app.models.employee_profile import EmployeeProfile
from app.models.project import Project
from app.models.task import Task
from app.models.user import User
from app.config import Config


class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    JWT_SECRET_KEY = "test-secret-key"
    AI_CHAT_HISTORY_ENABLED = False
    AI_FALLBACK_ENABLED = True


@pytest.fixture
def app(monkeypatch):
    app = create_app(TestConfig)

    monkeypatch.setattr("app.ai.langchain_service.LangChainService.available", lambda self: True)
    monkeypatch.setattr(RoleAwareAIService, "_invoke", staticmethod(lambda user, template, variables, feature, expect_json=False: '{"risk_level":"LOW","summary":"Scoped response","reasons":[],"suggested_actions":["Review manually"]}' if expect_json else "Scoped response"))

    with app.app_context():
        db.create_all()
        yield app
        db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()


def token(user):
    return create_access_token(identity=str(user.id))


def seed_scope():
    admin = User(name="Admin", email="admin@example.com", role="ADMIN")
    head = User(name="Head", email="head@example.com", role="DEPARTMENT_HEAD")
    manager = User(name="Manager", email="manager@example.com", role="PROJECT_MANAGER")
    other_manager = User(name="Other Manager", email="other.manager@example.com", role="PROJECT_MANAGER")
    employee = User(name="Employee", email="employee@example.com", role="EMPLOYEE")
    other_employee = User(name="Other Employee", email="other.employee@example.com", role="EMPLOYEE")
    client_user = User(name="Client", email="client@example.com", role="CLIENT")
    viewer = User(name="Viewer", email="viewer@example.com", role="VIEWER")
    db.session.add_all([admin, head, manager, other_manager, employee, other_employee, client_user, viewer])
    for user in [admin, head, manager, other_manager, employee, other_employee, client_user, viewer]:
        user.set_password("Test@123")
    db.session.flush()

    dept = Department(name="Engineering", department_head_id=head.id)
    other_dept = Department(name="Marketing")
    db.session.add_all([dept, other_dept])
    db.session.flush()
    db.session.add(EmployeeProfile(user_id=employee.id, department_id=dept.id))

    project = Project(title="Scoped Project", department_id=dept.id, manager_id=manager.id, client_id=client_user.id, status="ACTIVE")
    other_project = Project(title="Other Project", department_id=other_dept.id, manager_id=other_manager.id, status="ACTIVE")
    db.session.add_all([project, other_project])
    db.session.flush()

    task = Task(title="Scoped Task", project_id=project.id, assigned_to=employee.id, status="BLOCKED", priority="URGENT", deadline=date.today() + timedelta(days=2))
    other_task = Task(title="Other Task", project_id=other_project.id, assigned_to=other_employee.id, status="PENDING")
    db.session.add_all([task, other_task])
    db.session.commit()
    return {
        "admin": admin,
        "head": head,
        "manager": manager,
        "employee": employee,
        "client": client_user,
        "viewer": viewer,
        "project": project,
        "other_project": other_project,
        "task": task,
        "other_task": other_task,
    }


def auth_header(user):
    return {"Authorization": f"Bearer {token(user)}"}


def test_ai_health_endpoint(client, app):
    with app.app_context():
        user = User(name="Admin", email="a@example.com", role="ADMIN")
        user.set_password("Test@123")
        db.session.add(user)
        db.session.commit()
        access = token(user)
    response = client.get("/api/ai/health", headers={"Authorization": f"Bearer {access}"})
    assert response.status_code == 200
    assert response.get_json()["data"]["provider"] == "ollama"


def test_ai_chat_requires_auth(client):
    response = client.post("/api/ai/chat", json={"message": "hello"})
    assert response.status_code == 401


def test_admin_can_access_project_summary(client, app):
    with app.app_context():
        data = seed_scope()
        access = token(data["admin"])
        project_id = data["other_project"].id
    response = client.post(f"/api/ai/projects/{project_id}/summary", headers={"Authorization": f"Bearer {access}"})
    assert response.status_code == 200


def test_department_head_scoped_access(client, app):
    with app.app_context():
        data = seed_scope()
        access = token(data["head"])
        other_project_id = data["other_project"].id
    response = client.post(f"/api/ai/projects/{other_project_id}/summary", headers={"Authorization": f"Bearer {access}"})
    assert response.status_code == 403


def test_project_manager_cannot_access_other_manager_project(client, app):
    with app.app_context():
        data = seed_scope()
        access = token(data["manager"])
        other_project_id = data["other_project"].id
    response = client.post(f"/api/ai/projects/{other_project_id}/summary", headers={"Authorization": f"Bearer {access}"})
    assert response.status_code == 403


def test_employee_cannot_access_another_employee_task(client, app):
    with app.app_context():
        data = seed_scope()
        access = token(data["employee"])
        other_task_id = data["other_task"].id
    response = client.post(f"/api/ai/tasks/{other_task_id}/summary", headers={"Authorization": f"Bearer {access}"})
    assert response.status_code == 403


def test_client_summary_hides_internal_assignment(client, app):
    with app.app_context():
        data = seed_scope()
        access = token(data["client"])
        project_id = data["project"].id
    response = client.post(f"/api/ai/client/projects/{project_id}/summary", headers={"Authorization": f"Bearer {access}"})
    assert response.status_code == 200
    assert "assigned_to" not in str(response.get_json()["data"])


def test_viewer_gets_no_action_previews(client, app):
    with app.app_context():
        data = seed_scope()
        access = token(data["viewer"])
    response = client.post("/api/ai/chat", headers={"Authorization": f"Bearer {access}"}, json={"message": "Suggest reassigning blocked tasks"})
    assert response.status_code == 200
    assert response.get_json()["data"]["suggested_actions"] == []


def test_natural_language_search_scopes_results(client, app):
    with app.app_context():
        data = seed_scope()
        access = token(data["employee"])
    response = client.post("/api/ai/search", headers={"Authorization": f"Bearer {access}"}, json={"message": "Show urgent blocked tasks due this week"})
    body = response.get_json()
    assert response.status_code == 200
    assert body["data"]["entity"] == "tasks"
    assert len(body["data"]["results"]) == 1


def test_ollama_unavailable_fallback(client, app, monkeypatch):
    monkeypatch.setattr(RoleAwareAIService, "_invoke", staticmethod(lambda user, template, variables, feature, expect_json=False: RoleAwareAIService._fallback(feature, variables.get("context"))))
    with app.app_context():
        data = seed_scope()
        access = token(data["manager"])
        project_id = data["project"].id
    response = client.post(f"/api/ai/projects/{project_id}/summary", headers={"Authorization": f"Bearer {access}"})
    assert response.status_code == 200
    assert "unavailable" in response.get_json()["data"]["answer"].lower()
