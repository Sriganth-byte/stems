from flask import Blueprint, request, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.services.file_service import FileService
from app.utils.response import success_response, error_response


file_bp = Blueprint('files', __name__, url_prefix='/api')


@file_bp.route('/files/upload', methods=['POST'])
@jwt_required()
def upload_file():
    entity_type = request.form.get('entity_type')
    entity_id = request.form.get('entity_id', type=int)
    visibility = request.form.get('visibility', 'INTERNAL')
    file = request.files.get('file')
    if entity_type == 'project':
        result, error = FileService.upload_project_file(entity_id, get_jwt_identity(), file, visibility)
    elif entity_type == 'task':
        result, error = FileService.upload_task_file(entity_id, get_jwt_identity(), file, visibility)
    else:
        return error_response("entity_type must be project or task", status_code=400)
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("File uploaded", result, 201)


@file_bp.route('/files/<int:attachment_id>/download', methods=['GET'])
@jwt_required()
def download_file(attachment_id):
    attachment, error = FileService.resolve_attachment(attachment_id, get_jwt_identity())
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 404)
    return send_file(attachment.file_path, as_attachment=True, download_name=attachment.original_filename)


@file_bp.route('/tasks/<int:task_id>/attachments', methods=['GET'])
@jwt_required()
def task_attachments(task_id):
    result, error = FileService.list_task_files(task_id, get_jwt_identity())
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 404)
    return success_response("Task attachments", result)


@file_bp.route('/tasks/<int:task_id>/attachments', methods=['POST'])
@jwt_required()
def upload_task_attachment(task_id):
    result, error = FileService.upload_task_file(task_id, get_jwt_identity(), request.files.get('file'), request.form.get('visibility', 'INTERNAL'))
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Task attachment uploaded", result, 201)


@file_bp.route('/tasks/<int:task_id>/attachments/<int:attachment_id>', methods=['DELETE'])
@jwt_required()
def delete_task_attachment(task_id, attachment_id):
    ok, error = FileService.delete_task_file(task_id, attachment_id, get_jwt_identity())
    if not ok:
        return error_response(error, status_code=403 if error == "Access denied" else 404)
    return success_response("Task attachment deleted")


@file_bp.route('/projects/<int:project_id>/attachments', methods=['GET'])
@jwt_required()
def project_attachments(project_id):
    result, error = FileService.list_project_files(project_id, get_jwt_identity())
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 404)
    return success_response("Project attachments", result)


@file_bp.route('/projects/<int:project_id>/attachments', methods=['POST'])
@jwt_required()
def upload_project_attachment(project_id):
    result, error = FileService.upload_project_file(project_id, get_jwt_identity(), request.files.get('file'), request.form.get('visibility', 'INTERNAL'))
    if error:
        return error_response(error, status_code=403 if error == "Access denied" else 400)
    return success_response("Project attachment uploaded", result, 201)


@file_bp.route('/projects/<int:project_id>/attachments/<int:attachment_id>', methods=['DELETE'])
@jwt_required()
def delete_project_attachment(project_id, attachment_id):
    ok, error = FileService.delete_project_file(project_id, attachment_id, get_jwt_identity())
    if not ok:
        return error_response(error, status_code=403 if error == "Access denied" else 404)
    return success_response("Project attachment deleted")
