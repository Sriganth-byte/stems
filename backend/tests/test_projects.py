import pytest
from app import create_app
from app.extensions import db
from app.models.user import User
from app.models.project import Project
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

def test_create_project(client, app):
    with app.app_context():
        manager = User(name="Manager", email="manager@example.com", role="PROJECT_MANAGER")
        manager.set_password("Manager@123")
        db.session.add(manager)
        db.session.commit()
        token = create_access_token(identity=str(manager.id))

    response = client.post('/api/projects',
        headers={'Authorization': f'Bearer {token}'},
        json={
            'title': 'New Test Project',
            'description': 'A project for testing',
            'priority': 'HIGH'
        })

    assert response.status_code == 201
    data = response.get_json()
    assert data['success'] is True
    assert data['data']['title'] == 'New Test Project'

def test_get_projects(client, app):
    with app.app_context():
        admin = User(name="Admin", email="admin@example.com", role="ADMIN")
        admin.set_password("Admin@123")
        db.session.add(admin)
        db.session.commit()
        token = create_access_token(identity=str(admin.id))

    response = client.get('/api/projects',
        headers={'Authorization': f'Bearer {token}'})

    assert response.status_code == 200

def test_update_project(client, app):
    with app.app_context():
        manager = User(name="Manager", email="manager@example.com", role="PROJECT_MANAGER")
        manager.set_password("Manager@123")
        db.session.add(manager)
        db.session.flush()
        project = Project(title="Original Title", manager_id=manager.id)
        db.session.add(project)
        db.session.commit()
        project_id = project.id
        token = create_access_token(identity=str(manager.id))

    response = client.put(f'/api/projects/{project_id}',
        headers={'Authorization': f'Bearer {token}'},
        json={'title': 'Updated Title'})

    assert response.status_code == 200
    data = response.get_json()
    assert data['data']['title'] == 'Updated Title'

def test_manager_cannot_update_unassigned_project(client, app):
    with app.app_context():
        manager = User(name="Manager", email="manager@example.com", role="PROJECT_MANAGER")
        manager.set_password("Manager@123")
        other_manager = User(name="Other Manager", email="other.manager@example.com", role="PROJECT_MANAGER")
        other_manager.set_password("Manager@123")
        db.session.add_all([manager, other_manager])
        db.session.flush()
        project = Project(title="Other Project", manager_id=other_manager.id)
        db.session.add(project)
        db.session.commit()
        project_id = project.id
        token = create_access_token(identity=str(manager.id))

    response = client.put(f'/api/projects/{project_id}',
        headers={'Authorization': f'Bearer {token}'},
        json={'title': 'Should Not Update'})

    assert response.status_code == 403

# TODO: Add tests for:
# - Project deletion
# - Project stats
# - Project tasks listing
# - Client project access
