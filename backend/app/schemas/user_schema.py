from marshmallow import Schema, fields, validate
from app.utils.constants import USER_ROLES

class UserSchema(Schema):
    id = fields.Int(dump_only=True)
    name = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    email = fields.Email(required=True)
    role = fields.Str(validate=validate.OneOf(USER_ROLES))
    is_active = fields.Bool()
    created_at = fields.DateTime(dump_only=True)
    updated_at = fields.DateTime(dump_only=True)

class UserCreateSchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate.Length(min=8))
    role = fields.Str(required=True, validate=validate.OneOf(USER_ROLES))

class UserUpdateSchema(Schema):
    name = fields.Str(validate=validate.Length(min=1, max=100))
    email = fields.Email()
    role = fields.Str(validate=validate.OneOf(USER_ROLES))
    is_active = fields.Bool()

class LoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True)

class ChangePasswordSchema(Schema):
    current_password = fields.Str(required=True)
    new_password = fields.Str(required=True, validate=validate.Length(min=8))

class ProfileUpdateSchema(Schema):
    name = fields.Str(validate=validate.Length(min=1, max=100))
    email = fields.Email()
    phone = fields.Str(validate=validate.Length(max=20), allow_none=True)
    designation = fields.Str(validate=validate.Length(max=100), allow_none=True)
    skills = fields.Str(allow_none=True)

class EmployeeProfileSchema(Schema):
    id = fields.Int(dump_only=True)
    user_id = fields.Int()
    employee_code = fields.Str()
    phone = fields.Str()
    department_id = fields.Int()
    designation = fields.Str()
    manager_id = fields.Int()
    skills = fields.Str()
    joining_date = fields.Date()
    status = fields.Str()
    created_at = fields.DateTime(dump_only=True)
    updated_at = fields.DateTime(dump_only=True)

user_schema = UserSchema()
users_schema = UserSchema(many=True)
user_create_schema = UserCreateSchema()
user_update_schema = UserUpdateSchema()
login_schema = LoginSchema()
change_password_schema = ChangePasswordSchema()
profile_update_schema = ProfileUpdateSchema()
employee_profile_schema = EmployeeProfileSchema()
