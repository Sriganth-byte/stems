from marshmallow import Schema, fields

class DashboardStatsSchema(Schema):
    total_users = fields.Int()
    total_departments = fields.Int()
    total_projects = fields.Int()
    total_tasks = fields.Int()
    completed_tasks = fields.Int()
    delayed_tasks = fields.Int()
    pending_tasks = fields.Int()
    in_progress_tasks = fields.Int()

class DepartmentStatsSchema(Schema):
    department_id = fields.Int()
    department_name = fields.Str()
    total_employees = fields.Int()
    active_projects = fields.Int()
    pending_tasks = fields.Int()
    delayed_tasks = fields.Int()
    completed_tasks = fields.Int()

class ProjectStatsSchema(Schema):
    project_id = fields.Int()
    project_title = fields.Str()
    total_tasks = fields.Int()
    completed_tasks = fields.Int()
    in_progress_tasks = fields.Int()
    pending_tasks = fields.Int()
    progress_percentage = fields.Float()

class EmployeeStatsSchema(Schema):
    employee_id = fields.Int()
    employee_name = fields.Str()
    total_assigned = fields.Int()
    completed = fields.Int()
    in_progress = fields.Int()
    delayed = fields.Int()
    average_completion_time = fields.Float()

class TaskProgressSchema(Schema):
    task_id = fields.Int()
    task_title = fields.Str()
    old_progress = fields.Int()
    new_progress = fields.Int()
    old_status = fields.Str()
    new_status = fields.Str()
    note = fields.Str()
    created_at = fields.DateTime()

dashboard_stats_schema = DashboardStatsSchema()
department_stats_schema = DepartmentStatsSchema()
project_stats_schema = ProjectStatsSchema()
employee_stats_schema = EmployeeStatsSchema()
task_progress_schema = TaskProgressSchema()