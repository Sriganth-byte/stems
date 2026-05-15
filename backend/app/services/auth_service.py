from flask_jwt_extended import create_access_token, create_refresh_token
from app.models.user import User
from app.models.token_blocklist import TokenBlocklist
from app.extensions import db
from app.utils.validators import validate_email, validate_password

class AuthService:
    @staticmethod
    def login(email, password):
        user = User.query.filter_by(email=email).first()
        if not user:
            return None, "Invalid email or password"
        if not user.is_active:
            return None, "Account is inactive"
        if not user.check_password(password):
            return None, "Invalid email or password"

        access_token = create_access_token(identity=str(user.id))
        refresh_token = create_refresh_token(identity=str(user.id))

        return {
            "user": user.to_dict(),
            "access_token": access_token,
            "refresh_token": refresh_token
        }, None

    @staticmethod
    def register(name, email, password, role):
        if not validate_email(email):
            return None, "Invalid email format"

        validation, error = validate_password(password)
        if not validation:
            return None, error

        if User.query.filter_by(email=email).first():
            return None, "Email already registered"

        user = User(name=name, email=email, role=role)
        user.set_password(password)
        db.session.add(user)
        db.session.commit()

        return user.to_dict(), None

    @staticmethod
    def change_password(user_id, current_password, new_password):
        user = db.session.get(User, user_id)
        if not user:
            return False, "User not found"

        if not user.check_password(current_password):
            return False, "Current password is incorrect"

        validation, error = validate_password(new_password)
        if not validation:
            return False, error

        user.set_password(new_password)
        db.session.commit()

        return True, None

    @staticmethod
    def refresh_token(user_id):
        user = db.session.get(User, user_id)
        if not user or not user.is_active:
            return None

        access_token = create_access_token(identity=str(user.id))
        return access_token

    @staticmethod
    def revoke_token(jti, token_type, user_id):
        if TokenBlocklist.query.filter_by(jti=jti).first():
            return True

        revoked = TokenBlocklist(jti=jti, token_type=token_type, user_id=int(user_id))
        db.session.add(revoked)
        db.session.commit()
        return True
