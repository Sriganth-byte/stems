import pytest
from datetime import datetime, timedelta
from flask_jwt_extended import create_access_token

from app import create_app
from app.extensions import db
from app.models.notification import Notification
from app.models.project import Project
from app.models.task import Task
from app.models.user import User
from app.ai.ollama_client import OllamaClient


@pytest.fixture
def app():
    app = create_app()
    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    app.config['JWT_SECRET_KEY'] = 'test-secret-key'

    with app.app_context():
        db.create_all()
        yield app
        db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()


def _user(role='ADMIN'):
    user = User(name=role.title(), email=f'{role.lower()}@example.com', role=role)
    user.set_password('Password@123')
    db.session.add(user)
    db.session.commit()
    return user


def test_notification_list_and_read(client, app):
    with app.app_context():
        user = _user('EMPLOYEE')
        db.session.add(Notification(user_id=user.id, title='Hello', message='World', type='INFO'))
        db.session.commit()
        token = create_access_token(identity=str(user.id))

    response = client.get('/api/notifications', headers={'Authorization': f'Bearer {token}'})
    assert response.status_code == 200
    notification_id = response.get_json()['data'][0]['id']

    read_response = client.patch(
        f'/api/notifications/{notification_id}/read',
        headers={'Authorization': f'Bearer {token}'}
    )
    assert read_response.status_code == 200


def test_admin_can_manage_settings(client, app):
    with app.app_context():
        admin = _user('ADMIN')
        token = create_access_token(identity=str(admin.id))

    response = client.post(
        '/api/settings',
        headers={'Authorization': f'Bearer {token}'},
        json={'key': 'test_setting', 'value': 'enabled', 'value_type': 'string', 'is_public': True}
    )
    assert response.status_code == 201

    public_response = client.get('/api/settings/public')
    assert public_response.status_code == 200
    assert any(item['key'] == 'test_setting' for item in public_response.get_json()['data'])


def test_viewer_cannot_create_settings(client, app):
    with app.app_context():
        viewer = _user('VIEWER')
        token = create_access_token(identity=str(viewer.id))

    response = client.post(
        '/api/settings',
        headers={'Authorization': f'Bearer {token}'},
        json={'key': 'blocked', 'value': 'true'}
    )
    assert response.status_code == 403


def test_admin_can_export_csv_report(client, app):
    with app.app_context():
        admin = _user('ADMIN')
        token = create_access_token(identity=str(admin.id))

    response = client.get(
        '/api/reports/export?type=productivity&format=csv',
        headers={'Authorization': f'Bearer {token}'}
    )
    assert response.status_code == 200
    assert response.mimetype == 'text/csv'


def test_admin_can_export_xlsx_report(client, app):
    with app.app_context():
        admin = _user('ADMIN')
        token = create_access_token(identity=str(admin.id))

    response = client.get(
        '/api/reports/export?type=productivity&format=xlsx',
        headers={'Authorization': f'Bearer {token}'}
    )
    assert response.status_code == 200
    assert response.mimetype == 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'


def test_deadline_reminders_do_not_duplicate_notifications(client, app):
    with app.app_context():
        admin = _user('ADMIN')
        employee = _user('EMPLOYEE')
        project = Project(title='Reminder Project')
        db.session.add(project)
        db.session.flush()
        task = Task(
            title='Due Tomorrow',
            project_id=project.id,
            assigned_to=employee.id,
            status='IN_PROGRESS',
            deadline=datetime.utcnow().date() + timedelta(days=1)
        )
        db.session.add(task)
        db.session.commit()
        token = create_access_token(identity=str(admin.id))
        employee_id = employee.id

    first_response = client.post(
        '/api/automation/run/deadline-reminders',
        headers={'Authorization': f'Bearer {token}'}
    )
    second_response = client.post(
        '/api/automation/run/deadline-reminders',
        headers={'Authorization': f'Bearer {token}'}
    )

    assert first_response.status_code == 200
    assert second_response.status_code == 200
    assert first_response.get_json()['data']['notifications_created'] == 1
    assert second_response.get_json()['data']['notifications_created'] == 0

    with app.app_context():
        count = Notification.query.filter_by(user_id=employee_id, title='Deadline Approaching').count()
        assert count == 1


def test_ollama_provider_falls_back_when_unavailable(client, app, monkeypatch):
    monkeypatch.setattr(OllamaClient, 'generate', lambda self, prompt, system=None: None)

    with app.app_context():
        app.config['AI_PROVIDER'] = 'ollama'
        admin = _user('ADMIN')
        token = create_access_token(identity=str(admin.id))

    response = client.post(
        '/api/ai/generate-task-description',
        headers={'Authorization': f'Bearer {token}'},
        json={'title': 'Create employee login API'}
    )

    assert response.status_code == 200
    payload = response.get_json()['data']
    assert 'Create employee login API' in payload['description']
