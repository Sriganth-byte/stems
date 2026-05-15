from flask import Blueprint, request
from flask_jwt_extended import jwt_required

from app.services.settings_service import SettingsService
from app.utils.decorators import role_required
from app.utils.response import success_response, error_response


settings_bp = Blueprint('settings', __name__, url_prefix='/api/settings')


@settings_bp.route('', methods=['GET'])
@jwt_required()
@role_required('ADMIN')
def list_settings():
    return success_response("Settings", SettingsService.list_settings())


@settings_bp.route('/public', methods=['GET'])
def public_settings():
    return success_response("Public settings", SettingsService.list_settings(public_only=True))


@settings_bp.route('', methods=['POST'])
@jwt_required()
@role_required('ADMIN')
def create_setting():
    data = request.get_json() or {}
    if not data.get('key'):
        return error_response("Setting key is required", status_code=400)
    return success_response("Setting saved", SettingsService.upsert_setting(data), 201)


@settings_bp.route('/<key>', methods=['PUT'])
@jwt_required()
@role_required('ADMIN')
def update_setting(key):
    setting, error = SettingsService.update_setting(key, request.get_json() or {})
    if error:
        return error_response(error, status_code=404)
    return success_response("Setting updated", setting)


@settings_bp.route('/<key>', methods=['DELETE'])
@jwt_required()
@role_required('ADMIN')
def delete_setting(key):
    ok, error = SettingsService.delete_setting(key)
    if not ok:
        return error_response(error, status_code=404)
    return success_response("Setting deleted")
