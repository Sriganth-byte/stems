import pytest
from app import create_app
from app.extensions import db
from app.models.user import User
from app.models.project import Project
from app.models.task import Task
from flask_jwt_extended import create_access_token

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

@pytest.fixture
def setup_data(app):
    with app.app_context():
        manager = User(name="Manager", email="manager@example.com", role="PROJECT_MANAGER")
        manager.set_password("Manager@123")
        db.session.add(manager)

        employee = User(name="Employee", email="employee@example.com", role="EMPLOYEE")
        employee.set_password("Employee@123")
        db.session.add(employee)
        db.session.flush()

        project = Project(title="Test Project", manager_id=manager.id)
        db.session.add(project)

        db.session.commit()
        return {'manager_id': manager.id, 'employee_id': employee.id, 'project_id': project.id}

def test_create_task(client, app, setup_data):
    with app.app_context():
        token = create_access_token(identity=str(setup_data['manager_id']))

    response = client.post('/api/tasks',
        headers={'Authorization': f'Bearer {token}'},
        json={
            'title': 'Test Task',
            'description': 'Test Description',
            'project_id': setup_data['project_id'],
            'assigned_to': setup_data['employee_id'],
            'priority': 'HIGH'
        })

    assert response.status_code == 201

def test_update_task_progress(client, app, setup_data):
    with app.app_context():
        task = Task(
            title="Test Task",
            project_id=setup_data['project_id'],
            assigned_by=setup_data['manager_id'],
            assigned_to=setup_data['employee_id'],
            status='IN_PROGRESS',
            progress=0
        )
        db.session.add(task)
        db.session.commit()
        task_id = task.id
        token = create_access_token(identity=str(setup_data['employee_id']))

    response = client.patch(f'/api/tasks/{task_id}/progress',
        headers={'Authorization': f'Bearer {token}'},
        json={'progress': 50, 'note': 'Halfway done'})

    assert response.status_code == 200
    data = response.get_json()
    assert data['data']['progress'] == 50

def test_submit_task(client, app, setup_data):
    with app.app_context():
        task = Task(
            title="Test Task",
            project_id=setup_data['project_id'],
            assigned_by=setup_data['manager_id'],
            assigned_to=setup_data['employee_id'],
            status='IN_PROGRESS',
            progress=100
        )
        db.session.add(task)
        db.session.commit()
        task_id = task.id
        token = create_access_token(identity=str(setup_data['employee_id']))

    response = client.post(f'/api/tasks/{task_id}/submit',
        headers={'Authorization': f'Bearer {token}'})

    assert response.status_code == 200

def test_employee_cannot_update_another_employee_task(client, app, setup_data):
    with app.app_context():
        other_employee = User(name="Other", email="other@example.com", role="EMPLOYEE")
        other_employee.set_password("Employee@123")
        db.session.add(other_employee)
        db.session.flush()
        task = Task(
            title="Private Task",
            project_id=setup_data['project_id'],
            assigned_by=setup_data['manager_id'],
            assigned_to=other_employee.id,
            status='IN_PROGRESS',
            progress=0
        )
        db.session.add(task)
        db.session.commit()
        task_id = task.id
        token = create_access_token(identity=str(setup_data['employee_id']))

    response = client.patch(f'/api/tasks/{task_id}/progress',
        headers={'Authorization': f'Bearer {token}'},
        json={'progress': 50})

    assert response.status_code == 403

def test_employee_portal_tasks_returns_enriched_tasks(client, app, setup_data):
    with app.app_context():
        task = Task(
            title="Portal Task",
            project_id=setup_data['project_id'],
            assigned_by=setup_data['manager_id'],
            assigned_to=setup_data['employee_id'],
            status='IN_PROGRESS',
            progress=35
        )
        db.session.add(task)
        db.session.commit()
        token = create_access_token(identity=str(setup_data['employee_id']))

    response = client.get('/api/employee/tasks',
        headers={'Authorization': f'Bearer {token}'})

    assert response.status_code == 200
    data = response.get_json()
    assert data['data'][0]['title'] == 'Portal Task'
    assert data['data'][0]['project_title'] == 'Test Project'
    assert data['data'][0]['assigned_by_name'] == 'Manager'
    assert data['data'][0]['assigned_to_name'] == 'Employee'
    assert 'timeline' in data['data'][0]
    assert 'risk_level' in data['data'][0]

# TODO: Add tests for:
# - Task approval
# - Task rejection
# - Task comments
# - Status updates
