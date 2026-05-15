from werkzeug.exceptions import HTTPException


class AppError(Exception):
    def __init__(self, message="Error occurred", status_code=400, errors=None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.errors = errors


class ForbiddenError(AppError):
    def __init__(self, message="Access denied"):
        super().__init__(message, 403)


class NotFoundError(AppError):
    def __init__(self, message="Resource not found"):
        super().__init__(message, 404)


def register_error_handlers(app):
    from marshmallow import ValidationError
    from sqlalchemy.exc import SQLAlchemyError
    from app.extensions import db
    from app.utils.response import error_response

    @app.errorhandler(AppError)
    def handle_app_error(error):
        return error_response(error.message, error.errors, error.status_code)

    @app.errorhandler(ValidationError)
    def handle_validation_error(error):
        return error_response("Validation error", error.messages, 400)

    @app.errorhandler(HTTPException)
    def handle_http_error(error):
        return error_response(error.description or error.name, status_code=error.code or 500)

    @app.errorhandler(SQLAlchemyError)
    def handle_database_error(error):
        db.session.rollback()
        if app.config.get("TESTING"):
            raise error
        return error_response("Database operation failed", status_code=500)

    @app.errorhandler(Exception)
    def handle_unexpected_error(error):
        db.session.rollback()
        if app.config.get("TESTING"):
            raise error
        return error_response("Internal server error", status_code=500)
