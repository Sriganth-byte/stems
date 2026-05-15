import pytest
from datetime import date, datetime, timedelta
from app import create_app
from app.extensions import db
from app.models.user import User
from app.models.department import Department
from app.models.employee_profile import EmployeeProfile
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
def admin_user(app):
    with app.app_context():
        user = User(name="Admin", email="admin@example.com", role="ADMIN")
        user.set_password("Admin@123")
        db.session.add(user)
        db.session.commit()
        return user.id

@pytest.fixture
def admin_token(app, admin_user):
    with app.app_context():
        return create_access_token(identity=str(admin_user))

def test_create_user_as_admin(client, app, admin_token):
    response = client.post('/api/admin/users',
        headers={'Authorization': f'Bearer {admin_token}'},
        json={
            'name': 'New User',
            'email': 'newuser@example.com',
            'password': 'NewUser@123',
            'role': 'EMPLOYEE'
        })

    assert response.status_code == 201
    data = response.get_json()
    assert data['success'] is True
    assert data['data']['email'] == 'newuser@example.com'

def test_get_all_users(client, app, admin_user):
    with app.app_context():
        token = create_access_token(identity=str(admin_user))

    response = client.get('/api/admin/users',
        headers={'Authorization': f'Bearer {token}'})

    assert response.status_code == 200

def test_get_users_filters_search_sort_and_domain(client, app, admin_token):
    with app.app_context():
        alpha = User(name="Alpha Manager", email="alpha@acme.com", role="PROJECT_MANAGER", is_active=True)
        alpha.set_password("Test@123")
        beta = User(name="Beta Employee", email="beta@example.org", role="EMPLOYEE", is_active=False)
        beta.set_password("Test@123")
        gamma = User(name="Gamma Admin", email="gamma@acme.com", role="ADMIN", is_active=True)
        gamma.set_password("Test@123")
        alpha.created_at = datetime.utcnow() - timedelta(days=3)
        beta.created_at = datetime.utcnow() - timedelta(days=2)
        gamma.created_at = datetime.utcnow() - timedelta(days=1)
        db.session.add_all([alpha, beta, gamma])
        db.session.commit()

    response = client.get(
        '/api/admin/users?search=manager&email_domain=acme.com&sort_by=name&order=asc',
        headers={'Authorization': f'Bearer {admin_token}'}
    )

    assert response.status_code == 200
    data = response.get_json()
    assert data['data'][0]['email'] == 'alpha@acme.com'
    assert data['data'][0]['email_domain'] == 'acme.com'
    assert 'password_hash' not in data['data'][0]

    inactive = client.get(
        '/api/admin/users?status=inactive&role=EMPLOYEE',
        headers={'Authorization': f'Bearer {admin_token}'}
    )
    assert inactive.status_code == 200
    assert inactive.get_json()['data'][0]['email'] == 'beta@example.org'

def test_user_summary(client, app, admin_token):
    with app.app_context():
        user = User(name="Viewer", email="viewer@example.com", role="VIEWER", is_active=False)
        user.set_password("Viewer@123")
        db.session.add(user)
        db.session.commit()

    response = client.get('/api/admin/users/summary', headers={'Authorization': f'Bearer {admin_token}'})

    assert response.status_code == 200
    data = response.get_json()['data']
    assert data['total_users'] == 2
    assert data['active_users'] == 1
    assert data['inactive_users'] == 1
    assert data['count_by_role']['ADMIN'] == 1

def test_update_user(client, app, admin_user):
    with app.app_context():
        user = User(name="Test", email="test@example.com", role="EMPLOYEE")
        user.set_password("Test@123")
        db.session.add(user)
        db.session.commit()
        user_id = user.id
        token = create_access_token(identity=str(admin_user))

    response = client.put(f'/api/admin/users/{user_id}',
        headers={'Authorization': f'Bearer {token}'},
        json={'name': 'Updated Name'})

    assert response.status_code == 200

def test_activate_deactivate_user(client, app, admin_token):
    with app.app_context():
        user = User(name="Status Test", email="status@example.com", role="EMPLOYEE")
        user.set_password("Status@123")
        db.session.add(user)
        db.session.commit()
        user_id = user.id

    response = client.patch(
        f'/api/admin/users/{user_id}/status',
        headers={'Authorization': f'Bearer {admin_token}'},
        json={'is_active': False}
    )

    assert response.status_code == 200
    assert response.get_json()['data']['is_active'] is False

def test_prevent_deactivating_current_admin(client, app, admin_user):
    with app.app_context():
        token = create_access_token(identity=str(admin_user))

    response = client.patch(
        f'/api/admin/users/{admin_user}/status',
        headers={'Authorization': f'Bearer {token}'},
        json={'is_active': False}
    )

    assert response.status_code == 400
    assert 'own account' in response.get_json()['message']

def test_prevent_deactivating_last_active_admin(client, app, admin_token):
    with app.app_context():
        only_admin = User.query.filter_by(role="ADMIN").first()
        only_admin.id

    response = client.patch(
        f'/api/admin/users/{only_admin.id}/status',
        headers={'Authorization': f'Bearer {admin_token}'},
        json={'is_active': False}
    )

    assert response.status_code == 400
    assert 'last active ADMIN' in response.get_json()['message']

def test_change_user_role(client, app, admin_token):
    with app.app_context():
        user = User(name="Role Test", email="role@example.com", role="EMPLOYEE")
        user.set_password("Role@123")
        db.session.add(user)
        db.session.commit()
        user_id = user.id

    response = client.patch(
        f'/api/admin/users/{user_id}/role',
        headers={'Authorization': f'Bearer {admin_token}'},
        json={'role': 'VIEWER'}
    )

    assert response.status_code == 200
    assert response.get_json()['data']['role'] == 'VIEWER'

def test_reset_user_password(client, app, admin_token):
    with app.app_context():
        user = User(name="Password Test", email="password@example.com", role="EMPLOYEE")
        user.set_password("OldPass@123")
        db.session.add(user)
        db.session.commit()
        user_id = user.id

    response = client.post(
        f'/api/admin/users/{user_id}/reset-password',
        headers={'Authorization': f'Bearer {admin_token}'},
        json={'password': 'NewPass@123'}
    )

    assert response.status_code == 200
    assert 'password_hash' not in response.get_json()['data']
    with app.app_context():
        updated = db.session.get(User, user_id)
        assert updated.check_password('NewPass@123') is True

def test_bulk_status_and_role_update(client, app, admin_token):
    with app.app_context():
        first = User(name="Bulk One", email="bulk1@example.com", role="EMPLOYEE")
        first.set_password("Bulk@123")
        second = User(name="Bulk Two", email="bulk2@example.com", role="EMPLOYEE")
        second.set_password("Bulk@123")
        db.session.add_all([first, second])
        db.session.commit()
        ids = [first.id, second.id]

    status_response = client.patch(
        '/api/admin/users/bulk/status',
        headers={'Authorization': f'Bearer {admin_token}'},
        json={'user_ids': ids, 'is_active': False}
    )
    role_response = client.patch(
        '/api/admin/users/bulk/role',
        headers={'Authorization': f'Bearer {admin_token}'},
        json={'user_ids': ids, 'role': 'VIEWER'}
    )

    assert status_response.status_code == 200
    assert status_response.get_json()['data']['updated_count'] == 2
    assert role_response.status_code == 200
    assert role_response.get_json()['data']['updated_count'] == 2

def test_bulk_last_admin_protection(client, app, admin_token, admin_user):
    response = client.patch(
        '/api/admin/users/bulk/status',
        headers={'Authorization': f'Bearer {admin_token}'},
        json={'user_ids': [admin_user], 'is_active': False}
    )

    assert response.status_code == 400

def test_export_users_csv(client, app, admin_token):
    with app.app_context():
        user = User(name="Export User", email="export@example.com", role="EMPLOYEE")
        user.set_password("Export@123")
        db.session.add(user)
        db.session.commit()

    response = client.get(
        '/api/admin/users/export?role=EMPLOYEE',
        headers={'Authorization': f'Bearer {admin_token}'}
    )

    assert response.status_code == 200
    assert response.mimetype == 'text/csv'
    assert 'export@example.com' in response.get_data(as_text=True)
    assert 'password_hash' not in response.get_data(as_text=True)

def test_department_search_filter_sort_and_stats(client, app, admin_token):
    with app.app_context():
        head = User(name="Head Alpha", email="head.alpha@example.com", role="DEPARTMENT_HEAD", is_active=True)
        head.set_password("Head@123")
        manager = User(name="Manager Alpha", email="manager.alpha@example.com", role="PROJECT_MANAGER", is_active=True)
        manager.set_password("Manager@123")
        employee = User(name="Employee Alpha", email="employee.alpha@example.com", role="EMPLOYEE", is_active=True)
        employee.set_password("Employee@123")
        dept = Department(name="Analytics", description="Data operations", department_head_id=None)
        db.session.add_all([head, manager, employee, dept])
        db.session.flush()
        dept.department_head_id = head.id
        db.session.add_all([
            EmployeeProfile(user_id=manager.id, department_id=dept.id),
            EmployeeProfile(user_id=employee.id, department_id=dept.id)
        ])
        project = Project(title="Insights", department_id=dept.id, manager_id=manager.id, status="ACTIVE")
        db.session.add(project)
        db.session.flush()
        done = Task(title="Done", project_id=project.id, status="COMPLETED")
        delayed = Task(title="Delayed", project_id=project.id, status="DELAYED")
        db.session.add_all([done, delayed])
        db.session.commit()
        head_id = head.id

    response = client.get(
        '/api/admin/departments?search=head.alpha&department_head_id={}&sort_by=employee_count&order=desc'.format(head_id),
        headers={'Authorization': f'Bearer {admin_token}'}
    )

    assert response.status_code == 200
    data = response.get_json()['data'][0]
    assert data['name'] == 'Analytics'
    assert data['department_head']['email'] == 'head.alpha@example.com'
    assert data['stats']['employee_count'] == 2
    assert data['stats']['project_manager_count'] == 1
    assert data['stats']['total_task_count'] == 2
    assert data['stats']['completion_rate'] == 50.0

def test_department_summary(client, app, admin_token):
    with app.app_context():
        dept = Department(name="Summary Dept", description="Summary")
        db.session.add(dept)
        db.session.commit()

    response = client.get('/api/admin/departments/summary', headers={'Authorization': f'Bearer {admin_token}'})

    assert response.status_code == 200
    data = response.get_json()['data']
    assert data['total_departments'] >= 1
    assert 'charts' in data

def test_change_department_head_validation_and_success(client, app, admin_token):
    with app.app_context():
        dept = Department(name="Head Change", description="Change")
        head = User(name="New Head", email="newhead@example.com", role="DEPARTMENT_HEAD", is_active=True)
        head.set_password("Head@123")
        inactive = User(name="Inactive Head", email="inactivehead@example.com", role="DEPARTMENT_HEAD", is_active=False)
        inactive.set_password("Head@123")
        db.session.add_all([dept, head, inactive])
        db.session.commit()
        dept_id = dept.id
        head_id = head.id
        inactive_id = inactive.id

    bad = client.patch(
        f'/api/admin/departments/{dept_id}/head',
        headers={'Authorization': f'Bearer {admin_token}'},
        json={'department_head_id': inactive_id}
    )
    good = client.patch(
        f'/api/admin/departments/{dept_id}/head',
        headers={'Authorization': f'Bearer {admin_token}'},
        json={'department_head_id': head_id}
    )

    assert bad.status_code == 400
    assert 'active' in bad.get_json()['message']
    assert good.status_code == 200
    assert good.get_json()['data']['department_head']['id'] == head_id

def test_safe_department_delete_blocks_dependencies(client, app, admin_token):
    with app.app_context():
        user = User(name="Linked User", email="linked@example.com", role="EMPLOYEE", is_active=True)
        user.set_password("Linked@123")
        dept = Department(name="Blocked Delete", description="Blocked")
        db.session.add_all([user, dept])
        db.session.flush()
        db.session.add(EmployeeProfile(user_id=user.id, department_id=dept.id))
        db.session.commit()
        dept_id = dept.id

    response = client.delete(f'/api/admin/departments/{dept_id}', headers={'Authorization': f'Bearer {admin_token}'})

    assert response.status_code == 400
    assert 'Cannot delete department' in response.get_json()['message']

def test_department_export_csv(client, app, admin_token):
    with app.app_context():
        dept = Department(name="Export Dept", description="Exportable")
        db.session.add(dept)
        db.session.commit()

    response = client.get('/api/admin/departments/export?search=Export', headers={'Authorization': f'Bearer {admin_token}'})

    assert response.status_code == 200
    assert response.mimetype == 'text/csv'
    assert 'Export Dept' in response.get_data(as_text=True)

def test_project_search_filter_sort_summary_and_health(client, app, admin_token):
    with app.app_context():
        dept = Department(name="Project Dept", description="Projects")
        manager = User(name="Project Manager", email="pm@example.com", role="PROJECT_MANAGER", is_active=True)
        manager.set_password("Manager@123")
        client_user = User(name="Client User", email="client@example.com", role="CLIENT", is_active=True)
        client_user.set_password("Client@123")
        db.session.add_all([dept, manager, client_user])
        db.session.flush()
        project = Project(
            title="Client Portal",
            description="Portal delivery",
            department_id=dept.id,
            manager_id=manager.id,
            client_id=client_user.id,
            status="ACTIVE",
            priority="HIGH",
            start_date=date.today() - timedelta(days=5),
            deadline=date.today() + timedelta(days=5)
        )
        db.session.add(project)
        db.session.flush()
        db.session.add_all([
            Task(title="Finished", description="Done", project_id=project.id, status="COMPLETED", progress=100),
            Task(title="Open", description="Todo", project_id=project.id, status="ASSIGNED", progress=25)
        ])
        db.session.commit()

    response = client.get(
        '/api/admin/projects?search=portal&project_type=CLIENT_PROJECT&sort_by=progress_percentage&order=desc',
        headers={'Authorization': f'Bearer {admin_token}'}
    )
    summary = client.get('/api/admin/projects/summary', headers={'Authorization': f'Bearer {admin_token}'})

    assert response.status_code == 200
    data = response.get_json()['data'][0]
    assert data['department']['name'] == 'Project Dept'
    assert data['manager']['email'] == 'pm@example.com'
    assert data['client']['email'] == 'client@example.com'
    assert data['project_type'] == 'CLIENT_PROJECT'
    assert data['task_stats']['progress_percentage'] == 50.0
    assert data['health_status'] in ['ON_TRACK', 'NEEDS_ATTENTION', 'AT_RISK']
    assert summary.status_code == 200
    assert summary.get_json()['data']['total_projects'] >= 1

def test_project_patch_endpoints_safe_delete_and_export(client, app, admin_token):
    with app.app_context():
        dept = Department(name="Patch Project Dept", description="Projects")
        manager = User(name="Patch Manager", email="patchpm@example.com", role="PROJECT_MANAGER", is_active=True)
        manager.set_password("Manager@123")
        db.session.add_all([dept, manager])
        db.session.flush()
        project = Project(title="Patch Project", description="Patchable", department_id=dept.id, manager_id=manager.id, status="PLANNING", priority="LOW", start_date=date.today(), deadline=date.today() + timedelta(days=10))
        db.session.add(project)
        db.session.flush()
        task = Task(title="Active Task", description="Active", project_id=project.id, status="ASSIGNED", progress=10)
        db.session.add(task)
        db.session.commit()
        project_id = project.id
        manager_id = manager.id

    status_res = client.patch(f'/api/admin/projects/{project_id}/status', headers={'Authorization': f'Bearer {admin_token}'}, json={'status': 'ACTIVE'})
    priority_res = client.patch(f'/api/admin/projects/{project_id}/priority', headers={'Authorization': f'Bearer {admin_token}'}, json={'priority': 'CRITICAL'})
    manager_res = client.patch(f'/api/admin/projects/{project_id}/manager', headers={'Authorization': f'Bearer {admin_token}'}, json={'manager_id': manager_id})
    deadline_res = client.patch(f'/api/admin/projects/{project_id}/deadline', headers={'Authorization': f'Bearer {admin_token}'}, json={'deadline': (date.today() + timedelta(days=20)).isoformat()})
    delete_res = client.delete(f'/api/admin/projects/{project_id}', headers={'Authorization': f'Bearer {admin_token}'})
    export_res = client.get('/api/admin/projects/export?search=Patch', headers={'Authorization': f'Bearer {admin_token}'})

    assert status_res.status_code == 200
    assert priority_res.status_code == 200
    assert manager_res.status_code == 200
    assert deadline_res.status_code == 200
    assert delete_res.status_code == 400
    assert 'active' in delete_res.get_json()['message']
    assert export_res.status_code == 200
    assert 'Patch Project' in export_res.get_data(as_text=True)

def test_task_search_filter_sort_summary_risk_workload_and_patches(client, app, admin_token):
    with app.app_context():
        dept = Department(name="Task Dept", description="Tasks")
        manager = User(name="Task Manager", email="taskpm@example.com", role="PROJECT_MANAGER", is_active=True)
        manager.set_password("Manager@123")
        employee = User(name="Task Employee", email="employee.task@example.com", role="EMPLOYEE", is_active=True)
        employee.set_password("Employee@123")
        db.session.add_all([dept, manager, employee])
        db.session.flush()
        project = Project(title="Task Project", description="Task delivery", department_id=dept.id, manager_id=manager.id, status="ACTIVE", priority="HIGH", start_date=date.today(), deadline=date.today() + timedelta(days=5))
        db.session.add(project)
        db.session.flush()
        task = Task(title="Critical Task", description="Risky", project_id=project.id, assigned_by=manager.id, assigned_to=employee.id, status="ASSIGNED", priority="CRITICAL", progress=20, estimated_hours=8, start_date=date.today(), deadline=date.today() - timedelta(days=1))
        db.session.add(task)
        db.session.commit()
        task_id = task.id
        employee_id = employee.id

    response = client.get('/api/admin/tasks?search=critical&overdue=true&sort_by=risk_level&order=desc', headers={'Authorization': f'Bearer {admin_token}'})
    summary = client.get('/api/admin/tasks/summary', headers={'Authorization': f'Bearer {admin_token}'})
    priority_res = client.patch(f'/api/admin/tasks/{task_id}/priority', headers={'Authorization': f'Bearer {admin_token}'}, json={'priority': 'HIGH'})
    assignee_res = client.patch(f'/api/admin/tasks/{task_id}/assignee', headers={'Authorization': f'Bearer {admin_token}'}, json={'assigned_to': employee_id})
    progress_res = client.patch(f'/api/admin/tasks/{task_id}/progress', headers={'Authorization': f'Bearer {admin_token}'}, json={'progress': 80})
    deadline_res = client.patch(f'/api/admin/tasks/{task_id}/deadline', headers={'Authorization': f'Bearer {admin_token}'}, json={'deadline': (date.today() + timedelta(days=2)).isoformat()})
    export_res = client.get('/api/admin/tasks/export?search=Critical', headers={'Authorization': f'Bearer {admin_token}'})

    assert response.status_code == 200
    data = response.get_json()['data'][0]
    assert data['project']['title'] == 'Task Project'
    assert data['assigned_to_user']['email'] == 'employee.task@example.com'
    assert data['risk_level'] in ['CRITICAL', 'HIGH', 'BLOCKED']
    assert data['workload']['active_task_count'] >= 1
    assert summary.status_code == 200
    assert priority_res.status_code == 200
    assert assignee_res.status_code == 200
    assert progress_res.status_code == 200
    assert deadline_res.status_code == 200
    assert export_res.status_code == 200
    assert 'Critical Task' in export_res.get_data(as_text=True)

def test_task_safe_delete_blocks_submitted(client, app, admin_token):
    with app.app_context():
        project = Project(title="Submitted Project", description="Submitted", status="ACTIVE")
        db.session.add(project)
        db.session.flush()
        task = Task(title="Submitted Task", description="Submitted", project_id=project.id, status="SUBMITTED", progress=90)
        db.session.add(task)
        db.session.commit()
        task_id = task.id

    response = client.delete(f'/api/admin/tasks/{task_id}', headers={'Authorization': f'Bearer {admin_token}'})

    assert response.status_code == 400
    assert 'submitted' in response.get_json()['message'].lower()

def test_delete_user(client, app, admin_user):
    with app.app_context():
        user = User(name="Test", email="test@example.com", role="EMPLOYEE")
        user.set_password("Test@123")
        db.session.add(user)
        db.session.commit()
        user_id = user.id
        token = create_access_token(identity=str(admin_user))

    response = client.delete(f'/api/admin/users/{user_id}',
        headers={'Authorization': f'Bearer {token}'})

    assert response.status_code == 200

# TODO: Add tests for:
# - Employee profile creation
# - Role-based access control
# - Department assignment
