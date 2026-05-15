from flask import Blueprint, Response, request
from flask_jwt_extended import jwt_required

from app.services.report_service import ReportService
from app.utils.decorators import roles_required
from app.utils.response import success_response, error_response


report_bp = Blueprint('reports', __name__, url_prefix='/api/reports')


def _report(report_type):
    return success_response(f"{report_type} report", ReportService.by_type(report_type))


@report_bp.route('/productivity', methods=['GET'])
@jwt_required()
@roles_required(['ADMIN', 'DEPARTMENT_HEAD', 'PROJECT_MANAGER', 'VIEWER'])
def productivity():
    return _report('productivity')


@report_bp.route('/workload', methods=['GET'])
@jwt_required()
@roles_required(['ADMIN', 'DEPARTMENT_HEAD', 'PROJECT_MANAGER', 'VIEWER'])
def workload():
    return _report('workload')


@report_bp.route('/delayed-tasks', methods=['GET'])
@jwt_required()
@roles_required(['ADMIN', 'DEPARTMENT_HEAD', 'PROJECT_MANAGER', 'VIEWER'])
def delayed_tasks():
    return _report('delayed-tasks')


@report_bp.route('/employee-performance', methods=['GET'])
@jwt_required()
@roles_required(['ADMIN', 'DEPARTMENT_HEAD', 'PROJECT_MANAGER'])
def employee_performance():
    return _report('employee-performance')


@report_bp.route('/manager-performance', methods=['GET'])
@jwt_required()
@roles_required(['ADMIN', 'DEPARTMENT_HEAD'])
def manager_performance():
    return _report('manager-performance')


@report_bp.route('/department-performance', methods=['GET'])
@jwt_required()
@roles_required(['ADMIN', 'DEPARTMENT_HEAD', 'VIEWER'])
def department_performance():
    return _report('department-performance')


@report_bp.route('/project-progress', methods=['GET'])
@jwt_required()
@roles_required(['ADMIN', 'DEPARTMENT_HEAD', 'PROJECT_MANAGER', 'CLIENT', 'VIEWER'])
def project_progress():
    return _report('project-progress')


@report_bp.route('/client-projects', methods=['GET'])
@jwt_required()
@roles_required(['ADMIN', 'CLIENT', 'VIEWER'])
def client_projects():
    return _report('client-projects')


@report_bp.route('/audit', methods=['GET'])
@jwt_required()
@roles_required(['ADMIN'])
def audit():
    return _report('audit')


@report_bp.route('/export', methods=['GET'])
@jwt_required()
@roles_required(['ADMIN', 'DEPARTMENT_HEAD', 'PROJECT_MANAGER', 'VIEWER'])
def export():
    report_type = request.args.get('type', 'productivity')
    fmt = request.args.get('format', 'csv').lower()
    rows = ReportService.by_type(report_type)
    if fmt == 'csv':
        return Response(
            ReportService.to_csv(rows),
            mimetype='text/csv',
            headers={'Content-Disposition': f'attachment; filename={report_type}.csv'}
        )
    if fmt == 'xlsx':
        return Response(
            ReportService.to_xlsx(rows, report_type),
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            headers={'Content-Disposition': f'attachment; filename={report_type}.xlsx'}
        )
    if fmt == 'pdf':
        return error_response("PDF export is not enabled yet. Add a PDF renderer dependency to activate this format.", status_code=501)
    return error_response("Unsupported export format", status_code=400)
