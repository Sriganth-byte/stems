from functools import wraps
from flask import jsonify
from flask_jwt_extended import get_jwt_identity
from app.models.user import User
from app.extensions import db

def _identity_as_int(identity):
    try:
        return int(identity)
    except (TypeError, ValueError):
        return identity

def role_required(*roles):
    def wrapper(fn):
        @wraps(fn)
        def decorator(*args, **kwargs):
            identity = get_jwt_identity()
            user = db.session.get(User, _identity_as_int(identity))
            if not user or not user.is_active or user.role not in roles:
                return jsonify({
                    "success": False,
                    "message": "Access denied. Insufficient permissions."
                }), 403
            return fn(*args, **kwargs)
        return decorator
    return wrapper

def roles_required(role_list):
    def wrapper(fn):
        @wraps(fn)
        def decorator(*args, **kwargs):
            identity = get_jwt_identity()
            user = db.session.get(User, _identity_as_int(identity))
            if not user or not user.is_active or user.role not in role_list:
                return jsonify({
                    "success": False,
                    "message": "Access denied. Insufficient permissions."
                }), 403
            return fn(*args, **kwargs)
        return decorator
    return wrapper

def active_user_required():
    def wrapper(fn):
        @wraps(fn)
        def decorator(*args, **kwargs):
            identity = get_jwt_identity()
            user = db.session.get(User, _identity_as_int(identity))
            if not user or not user.is_active:
                return jsonify({
                    "success": False,
                    "message": "Account is inactive."
                }), 403
            return fn(*args, **kwargs)
        return decorator
    return wrapper

def read_only_allowed():
    def wrapper(fn):
        @wraps(fn)
        def inner(*args, **kwargs):
            identity = get_jwt_identity()
            user = db.session.get(User, _identity_as_int(identity))
            if not user or not user.is_active:
                return jsonify({
                    "success": False,
                    "message": "Access denied."
                }), 403
            if user.role == 'VIEWER':
                return jsonify({
                    "success": False,
                    "message": "Read-only access. Cannot perform this action."
                }), 403
            return fn(*args, **kwargs)
        return inner
    return wrapper
