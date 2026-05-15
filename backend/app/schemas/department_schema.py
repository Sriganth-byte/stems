from marshmallow import Schema, fields, validate

class DepartmentSchema(Schema):
    id = fields.Int(dump_only=True)
    name = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    description = fields.Str()
    department_head_id = fields.Int()
    created_at = fields.DateTime(dump_only=True)
    updated_at = fields.DateTime(dump_only=True)

class DepartmentCreateSchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    description = fields.Str()
    department_head_id = fields.Int()

class DepartmentUpdateSchema(Schema):
    name = fields.Str(validate=validate.Length(min=1, max=100))
    description = fields.Str()
    department_head_id = fields.Int()

department_schema = DepartmentSchema()
departments_schema = DepartmentSchema(many=True)
department_create_schema = DepartmentCreateSchema()
department_update_schema = DepartmentUpdateSchema()