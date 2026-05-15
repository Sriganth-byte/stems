from marshmallow import Schema, fields, validate
from app.utils.constants import PROJECT_STATUSES, PROJECT_PRIORITIES

class ProjectSchema(Schema):
    id = fields.Int(dump_only=True)
    title = fields.Str(required=True, validate=validate.Length(min=1, max=200))
    description = fields.Str()
    department_id = fields.Int()
    manager_id = fields.Int()
    client_id = fields.Int()
    status = fields.Str(validate=validate.OneOf(PROJECT_STATUSES))
    priority = fields.Str(validate=validate.OneOf(PROJECT_PRIORITIES))
    start_date = fields.Date()
    deadline = fields.Date()
    completed_at = fields.DateTime(dump_only=True)
    created_at = fields.DateTime(dump_only=True)
    updated_at = fields.DateTime(dump_only=True)

class ProjectCreateSchema(Schema):
    title = fields.Str(required=True, validate=validate.Length(min=1, max=200))
    description = fields.Str()
    department_id = fields.Int()
    manager_id = fields.Int()
    client_id = fields.Int()
    status = fields.Str(validate=validate.OneOf(PROJECT_STATUSES))
    priority = fields.Str(validate=validate.OneOf(PROJECT_PRIORITIES))
    start_date = fields.Date()
    deadline = fields.Date()

class ProjectUpdateSchema(Schema):
    title = fields.Str(validate=validate.Length(min=1, max=200))
    description = fields.Str()
    department_id = fields.Int()
    manager_id = fields.Int()
    client_id = fields.Int()
    status = fields.Str(validate=validate.OneOf(PROJECT_STATUSES))
    priority = fields.Str(validate=validate.OneOf(PROJECT_PRIORITIES))
    start_date = fields.Date()
    deadline = fields.Date()

class ProjectFeedbackSchema(Schema):
    feedback = fields.Str(required=True, validate=validate.Length(min=1))
    rating = fields.Int(validate=validate.Range(min=1, max=5))

project_schema = ProjectSchema()
projects_schema = ProjectSchema(many=True)
project_create_schema = ProjectCreateSchema()
project_update_schema = ProjectUpdateSchema()
project_feedback_schema = ProjectFeedbackSchema()