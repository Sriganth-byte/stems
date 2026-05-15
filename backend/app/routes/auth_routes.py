from flask import Blueprint, request
from flask_jwt_extended import (
    jwt_required, get_jwt_identity, create_access_token, create_refresh_token,
    get_jwt, decode_token
)
from marshmallow import ValidationError
from app.schemas.user_schema import login_schema, change_password_schema, user_schema, profile_update_schema
from app.services.auth_service import AuthService
from app.services.user_service import UserService
from app.utils.response import success_response, error_response
from app.models.user import User
from app.models.audit_log import AuditLog
from app.extensions import db

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

@auth_bp.route('/login', methods=['POST'])
def login():
    try:
        data = login_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    user, error = AuthService.login(data['email'], data['password'])
    if error:
        return error_response(error, status_code=401)

    return success_response("Login successful", user)

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    if not user:
        return error_response("User not found", status_code=404)
    if not user.is_active:
        return error_response("Account is inactive", status_code=403)

    return success_response("User retrieved", user.to_dict())

@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    user_id = get_jwt_identity()
    profile, error = UserService.get_my_profile(user_id)
    if error:
        return error_response(error, status_code=404)
    return success_response("Profile retrieved", profile)

@auth_bp.route('/profile', methods=['PATCH'])
@jwt_required()
def update_profile():
    user_id = get_jwt_identity()
    try:
        data = profile_update_schema.load(request.get_json() or {})
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    if not data:
        return error_response("No profile changes provided", status_code=400)

    profile, error = UserService.update_my_profile(user_id, data)
    if error:
        return error_response(error, status_code=400)

    actor_name = profile.get('name') if profile else None
    db.session.add(AuditLog(
        actor_id=int(user_id),
        actor_name=actor_name,
        action='UPDATE_PROFILE',
        entity_type='User',
        entity_id=int(user_id),
        details='User updated their own profile.'
    ))
    db.session.commit()
    return success_response("Profile updated", profile)

@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    if not user or not user.is_active:
        return error_response("Account is inactive", status_code=403)
    refresh_jwt = get_jwt()
    access_token = create_access_token(identity=str(user_id))
    refresh_token = create_refresh_token(identity=str(user_id))
    AuthService.revoke_token(refresh_jwt["jti"], refresh_jwt["type"], user_id)
    return success_response("Token refreshed", {
        "access_token": access_token,
        "refresh_token": refresh_token
    })

@auth_bp.route('/logout', methods=['POST'])
@jwt_required()
def logout():
    token = get_jwt()
    user_id = get_jwt_identity()
    AuthService.revoke_token(token["jti"], token["type"], user_id)
    data = request.get_json(silent=True) or {}
    refresh_token = data.get("refresh_token")
    if refresh_token:
        try:
            decoded = decode_token(refresh_token)
            if str(decoded.get("sub")) == str(user_id):
                AuthService.revoke_token(decoded["jti"], decoded["type"], user_id)
        except Exception:
            pass
    return success_response("Logged out successfully")

@auth_bp.route('/change-password', methods=['POST'])
@jwt_required()
def change_password():
    user_id = get_jwt_identity()
    try:
        data = change_password_schema.load(request.get_json())
    except ValidationError as err:
        return error_response("Validation error", err.messages, 400)

    success, error = AuthService.change_password(user_id, data['current_password'], data['new_password'])
    if not success:
        return error_response(error, status_code=400)

    return success_response("Password changed successfully")
