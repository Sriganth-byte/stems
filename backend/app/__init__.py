from flask import Flask
from flask_cors import CORS
from app.config import Config
from app.extensions import db, migrate, jwt, bcrypt
import app.models
from app.routes.auth_routes import auth_bp
from app.routes.admin_routes import admin_bp
from app.routes.department_routes import department_bp
from app.routes.employee_routes import employee_bp
from app.routes.project_routes import project_bp
from app.routes.task_routes import task_bp
from app.routes.dashboard_routes import dashboard_bp
from app.routes.client_routes import client_bp
from app.routes.viewer_routes import viewer_bp
from app.routes.department_head_routes import department_head_bp
from app.routes.manager_routes import manager_bp
from app.routes.employee_portal_routes import employee_portal_bp
from app.routes.file_routes import file_bp
from app.routes.settings_routes import settings_bp
from app.routes.automation_routes import automation_bp
from app.routes.report_routes import report_bp
from app.routes.ai_routes import ai_bp
from app.models.token_blocklist import TokenBlocklist
from app.utils.errors import register_error_handlers

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    bcrypt.init_app(app)

    CORS(app, origins=app.config['CORS_ORIGINS'], supports_credentials=True)
    register_error_handlers(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(department_bp)
    app.register_blueprint(employee_bp)
    app.register_blueprint(project_bp)
    app.register_blueprint(task_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(client_bp)
    app.register_blueprint(viewer_bp)
    app.register_blueprint(department_head_bp)
    app.register_blueprint(manager_bp)
    app.register_blueprint(employee_portal_bp)
    app.register_blueprint(file_bp)
    app.register_blueprint(settings_bp)
    app.register_blueprint(automation_bp)
    app.register_blueprint(report_bp)
    app.register_blueprint(ai_bp)

    @app.route('/')
    def index():
        return {'message': 'Smart Task & Employee Management System API', 'version': '1.0.0'}

    @app.route('/health')
    def health():
        return {'status': 'healthy'}

    @app.route('/api/health')
    def api_health():
        return {'success': True, 'status': 'healthy'}

    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return {'success': False, 'message': 'Token has expired'}, 401

    @jwt.invalid_token_loader
    def invalid_token_callback(error):
        return {'success': False, 'message': 'Invalid token'}, 401

    @jwt.unauthorized_loader
    def missing_token_callback(error):
        return {'success': False, 'message': 'Authorization required'}, 401

    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(jwt_header, jwt_payload):
        return TokenBlocklist.query.filter_by(jti=jwt_payload["jti"]).first() is not None

    return app
