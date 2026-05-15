from app.models.user import User
from app.models.employee_profile import EmployeeProfile
from app.extensions import db

class UserService:
    @staticmethod
    def create_user(name, email, password, role):
        if User.query.filter_by(email=email).first():
            return None, "Email already exists"

        user = User(name=name, email=email, role=role)
        user.set_password(password)
        db.session.add(user)
        db.session.commit()

        return user.to_dict(), None

    @staticmethod
    def get_user(user_id):
        return db.session.get(User, user_id)

    @staticmethod
    def get_all_users(page=1, per_page=20):
        return User.query.paginate(page=page, per_page=per_page, error_out=False)

    @staticmethod
    def update_user(user_id, data):
        user = db.session.get(User, user_id)
        if not user:
            return None, "User not found"

        if 'name' in data:
            user.name = data['name']
        if 'email' in data:
            if User.query.filter(User.email == data['email'], User.id != user_id).first():
                return None, "Email already in use"
            user.email = data['email']
        if 'role' in data:
            user.role = data['role']
        if 'department_id' in data:
            user.department_id = data['department_id']
        if 'is_active' in data:
            user.is_active = data['is_active']

        db.session.commit()
        return user.to_dict(), None

    @staticmethod
    def delete_user(user_id):
        user = db.session.get(User, user_id)
        if not user:
            return False, "User not found"

        db.session.delete(user)
        db.session.commit()
        return True, None

    @staticmethod
    def get_users_by_role(role):
        return User.query.filter_by(role=role).all()

    @staticmethod
    def get_employee_profile(user_id):
        return EmployeeProfile.query.filter_by(user_id=user_id).first()

    @staticmethod
    def get_my_profile(user_id):
        user = db.session.get(User, user_id)
        if not user:
            return None, "User not found"

        profile = EmployeeProfile.query.filter_by(user_id=user_id).first()
        department = user.department or (profile.department if profile and profile.department else None)
        manager = profile.manager if profile and profile.manager else None

        return {
            **user.to_dict(),
            "profile": {
                "employee_code": profile.employee_code if profile else None,
                "phone": profile.phone if profile else None,
                "department_id": user.department_id or (profile.department_id if profile else None),
                "department_name": department.name if department else None,
                "designation": profile.designation if profile else None,
                "manager_id": profile.manager_id if profile else None,
                "manager_name": manager.name if manager else None,
                "skills": profile.skills if profile else None,
                "joining_date": profile.joining_date.isoformat() if profile and profile.joining_date else None,
                "status": profile.status if profile else None,
            }
        }, None

    @staticmethod
    def update_my_profile(user_id, data):
        user = db.session.get(User, user_id)
        if not user:
            return None, "User not found"

        if 'email' in data and data['email'] != user.email:
            if User.query.filter(User.email == data['email'], User.id != user_id).first():
                return None, "Email already in use"
            user.email = data['email']

        if 'name' in data:
            user.name = data['name']

        profile_fields = {'phone', 'designation', 'skills'}
        if any(field in data for field in profile_fields):
            profile = EmployeeProfile.query.filter_by(user_id=user_id).first()
            if not profile:
                profile = EmployeeProfile(user_id=user_id, status='ACTIVE' if user.is_active else 'INACTIVE')
                db.session.add(profile)

            for field in profile_fields:
                if field in data:
                    setattr(profile, field, data[field])

        db.session.commit()
        return UserService.get_my_profile(user_id)

    @staticmethod
    def create_employee_profile(user_id, data):
        user = db.session.get(User, user_id)
        if user and 'department_id' in data:
            user.department_id = data.get('department_id')
        profile = EmployeeProfile(user_id=user_id, **data)
        db.session.add(profile)
        db.session.commit()
        return profile.to_dict(), None

    @staticmethod
    def update_employee_profile(user_id, data):
        profile = EmployeeProfile.query.filter_by(user_id=user_id).first()
        if not profile:
            return None, "Profile not found"

        for key, value in data.items():
            if hasattr(profile, key):
                setattr(profile, key, value)
        if 'department_id' in data and profile.user:
            profile.user.department_id = data.get('department_id')

        db.session.commit()
        return profile.to_dict(), None
