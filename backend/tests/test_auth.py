import pytest
from app import create_app
from app.extensions import db
from app.models.user import User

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

def test_login_success(client, app):
    with app.app_context():
        user = User(name="Test User", email="test@example.com", role="ADMIN")
        user.set_password("Test@123")
        db.session.add(user)
        db.session.commit()

    response = client.post('/api/auth/login', json={
        'email': 'test@example.com',
        'password': 'Test@123'
    })

    assert response.status_code == 200
    data = response.get_json()
    assert data['success'] is True
    assert 'access_token' in data['data']

def test_login_invalid_credentials(client, app):
    response = client.post('/api/auth/login', json={
        'email': 'nonexistent@example.com',
        'password': 'wrongpassword'
    })

    assert response.status_code == 401
    data = response.get_json()
    assert data['success'] is False

def test_get_current_user(client, app):
    with app.app_context():
        user = User(name="Test User", email="test@example.com", role="ADMIN")
        user.set_password("Test@123")
        db.session.add(user)
        db.session.commit()

        from flask_jwt_extended import create_access_token
        token = create_access_token(identity=str(user.id))

    response = client.get('/api/auth/me', headers={'Authorization': f'Bearer {token}'})
    assert response.status_code == 200

# TODO: Add more tests:
# - Test registration
# - Test password change
# - Test token refresh
# - Test role-based access
