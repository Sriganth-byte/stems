from marshmallow import Schema, fields, validate
from app.utils.constants import USER_ROLES, PROJECT_STATUSES, PROJECT_PRIORITIES, TASK_STATUSES, TASK_PRIORITIES

class AdminUserCreateSchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate.Length(min=8))
    role = fields.Str(required=True, validate=validate.OneOf(USER_ROLES))
    is_active = fields.Bool(missing=True)
    department_id = fields.Int(allow_none=True, missing=None)
    designation = fields.Str(allow_none=True, missing=None)
    phone = fields.Str(allow_none=True, missing=None)
    manager_id = fields.Int(allow_none=True, missing=None)
    skills = fields.Str(allow_none=True, missing=None)
    employee_code = fields.Str(allow_none=True, missing=None)

class AdminUserUpdateSchema(Schema):
    name = fields.Str(validate=validate.Length(min=1, max=100))
    email = fields.Email()
    role = fields.Str(validate=validate.OneOf(USER_ROLES))
    department_id = fields.Int(allow_none=True)
    designation = fields.Str(allow_none=True)
    phone = fields.Str(allow_none=True)
    manager_id = fields.Int(allow_none=True)
    skills = fields.Str(allow_none=True)

class AdminUserStatusSchema(Schema):
    is_active = fields.Bool(required=True)

class AdminUserRoleSchema(Schema):
    role = fields.Str(required=True, validate=validate.OneOf(USER_ROLES))

class AdminUserResetPasswordSchema(Schema):
    password = fields.Str(required=True, validate=validate.Length(min=8))

class AdminBulkStatusSchema(Schema):
    user_ids = fields.List(fields.Int(), required=True, validate=validate.Length(min=1))
    is_active = fields.Bool(required=True)

class AdminBulkRoleSchema(Schema):
    user_ids = fields.List(fields.Int(), required=True, validate=validate.Length(min=1))
    role = fields.Str(required=True, validate=validate.OneOf(USER_ROLES))

class AdminDepartmentCreateSchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    description = fields.Str(allow_none=True, missing=None)
    department_head_id = fields.Int(allow_none=True, missing=None)

class AdminDepartmentUpdateSchema(Schema):
    name = fields.Str(validate=validate.Length(min=1, max=100))
    description = fields.Str(allow_none=True)
    department_head_id = fields.Int(allow_none=True)

class AdminAssignHeadSchema(Schema):
    department_head_id = fields.Int(required=True)

class AdminDepartmentHeadSchema(Schema):
    department_head_id = fields.Int(required=True, allow_none=False)

class AdminProjectUpdateSchema(Schema):
    title = fields.Str(validate=validate.Length(min=1, max=200))
    description = fields.Str()
    department_id = fields.Int()
    manager_id = fields.Int()
    client_id = fields.Int()
    status = fields.Str(validate=validate.OneOf(PROJECT_STATUSES))
    priority = fields.Str(validate=validate.OneOf(PROJECT_PRIORITIES))
    deadline = fields.Date()
    start_date = fields.Date()
    completed_at = fields.DateTime(allow_none=True)

class AdminProjectStatusSchema(Schema):
    status = fields.Str(required=True, validate=validate.OneOf(PROJECT_STATUSES))

class AdminProjectPrioritySchema(Schema):
    priority = fields.Str(required=True, validate=validate.OneOf(PROJECT_PRIORITIES))

class AdminProjectManagerSchema(Schema):
    manager_id = fields.Int(required=True)

class AdminProjectDeadlineSchema(Schema):
    deadline = fields.Date(required=True)

class AdminTaskStatusUpdateSchema(Schema):
    status = fields.Str(required=True, validate=validate.OneOf(TASK_STATUSES))
    reason = fields.Str(allow_none=True, missing=None)

class AdminTaskPrioritySchema(Schema):
    priority = fields.Str(required=True, validate=validate.OneOf(TASK_PRIORITIES))

class AdminTaskAssigneeSchema(Schema):
    assigned_to = fields.Int(required=True)

class AdminTaskProgressSchema(Schema):
    progress = fields.Int(required=True, validate=validate.Range(min=0, max=100))

class AdminTaskDeadlineSchema(Schema):
    deadline = fields.Date(required=True)

admin_user_create_schema = AdminUserCreateSchema()
admin_user_update_schema = AdminUserUpdateSchema()
admin_user_status_schema = AdminUserStatusSchema()
admin_user_role_schema = AdminUserRoleSchema()
admin_user_reset_password_schema = AdminUserResetPasswordSchema()
admin_bulk_status_schema = AdminBulkStatusSchema()
admin_bulk_role_schema = AdminBulkRoleSchema()
admin_dept_create_schema = AdminDepartmentCreateSchema()
admin_dept_update_schema = AdminDepartmentUpdateSchema()
admin_assign_head_schema = AdminAssignHeadSchema()
admin_department_head_schema = AdminDepartmentHeadSchema()
admin_project_update_schema = AdminProjectUpdateSchema()
admin_project_status_schema = AdminProjectStatusSchema()
admin_project_priority_schema = AdminProjectPrioritySchema()
admin_project_manager_schema = AdminProjectManagerSchema()
admin_project_deadline_schema = AdminProjectDeadlineSchema()
admin_task_status_update_schema = AdminTaskStatusUpdateSchema()
admin_task_priority_schema = AdminTaskPrioritySchema()
admin_task_assignee_schema = AdminTaskAssigneeSchema()
admin_task_progress_schema = AdminTaskProgressSchema()
admin_task_deadline_schema = AdminTaskDeadlineSchema()
