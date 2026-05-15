from marshmallow import Schema, fields, validate, EXCLUDE
from app.utils.constants import TASK_STATUSES, TASK_PRIORITIES, COMMENT_VISIBILITIES

class TaskSchema(Schema):
    id = fields.Int(dump_only=True)
    title = fields.Str(required=True, validate=validate.Length(min=1, max=200))
    description = fields.Str()
    project_id = fields.Int(required=True)
    assigned_by = fields.Int()
    assigned_to = fields.Int()
    priority = fields.Str(validate=validate.OneOf(TASK_PRIORITIES))
    status = fields.Str(validate=validate.OneOf(TASK_STATUSES))
    progress = fields.Int(validate=validate.Range(min=0, max=100))
    estimated_hours = fields.Float()
    start_date = fields.Date()
    deadline = fields.Date()
    completed_at = fields.DateTime(dump_only=True)
    created_at = fields.DateTime(dump_only=True)
    updated_at = fields.DateTime(dump_only=True)

class TaskCreateSchema(Schema):
    title = fields.Str(required=True, validate=validate.Length(min=1, max=200))
    description = fields.Str()
    project_id = fields.Int(required=True)
    assigned_to = fields.Int()
    priority = fields.Str(validate=validate.OneOf(TASK_PRIORITIES))
    estimated_hours = fields.Float()
    start_date = fields.Date()
    deadline = fields.Date()

class TaskUpdateSchema(Schema):
    class Meta:
        unknown = EXCLUDE  # silently ignore unknown fields (e.g. project_id sent by frontend)

    title = fields.Str(validate=validate.Length(min=1, max=200))
    description = fields.Str(allow_none=True)
    project_id = fields.Int(load_default=None)  # accepted but not applied by the service
    assigned_to = fields.Int(allow_none=True)
    priority = fields.Str(validate=validate.OneOf(TASK_PRIORITIES))
    status = fields.Str(validate=validate.OneOf(TASK_STATUSES))
    progress = fields.Int(validate=validate.Range(min=0, max=100))
    estimated_hours = fields.Float(allow_none=True)
    start_date = fields.Date(allow_none=True)
    deadline = fields.Date(allow_none=True)

class TaskStatusUpdateSchema(Schema):
    status = fields.Str(required=True, validate=validate.OneOf(TASK_STATUSES))

class TaskProgressUpdateSchema(Schema):
    progress = fields.Int(required=True, validate=validate.Range(min=0, max=100))
    note = fields.Str()

class TaskCommentSchema(Schema):
    id = fields.Int(dump_only=True)
    task_id = fields.Int()
    user_id = fields.Int(dump_only=True)
    comment = fields.Str(required=True, validate=validate.Length(min=1))
    visibility = fields.Str(validate=validate.OneOf(COMMENT_VISIBILITIES))
    created_at = fields.DateTime(dump_only=True)

class TaskCommentCreateSchema(Schema):
    comment = fields.Str(required=True, validate=validate.Length(min=1))
    visibility = fields.Str(validate=validate.OneOf(COMMENT_VISIBILITIES))

task_schema = TaskSchema()
tasks_schema = TaskSchema(many=True)
task_create_schema = TaskCreateSchema()
task_update_schema = TaskUpdateSchema()
task_status_update_schema = TaskStatusUpdateSchema()
task_progress_update_schema = TaskProgressUpdateSchema()
task_comment_schema = TaskCommentSchema()
task_comments_schema = TaskCommentSchema(many=True)
task_comment_create_schema = TaskCommentCreateSchema()