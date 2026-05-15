from datetime import datetime
from app.extensions import db

class EmployeeProfile(db.Model):
    __tablename__ = 'employee_profiles'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, unique=True)
    employee_code = db.Column(db.String(50), unique=True)
    phone = db.Column(db.String(20))
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id'), nullable=True)
    designation = db.Column(db.String(100))
    manager_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    skills = db.Column(db.Text)
    joining_date = db.Column(db.Date)
    status = db.Column(db.String(20), default='ACTIVE')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    manager = db.relationship('User', foreign_keys=[manager_id], backref='team_members')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'employee_code': self.employee_code,
            'phone': self.phone,
            'department_id': self.department_id,
            'designation': self.designation,
            'manager_id': self.manager_id,
            'skills': self.skills,
            'joining_date': self.joining_date.isoformat() if self.joining_date else None,
            'status': self.status,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

    def __repr__(self):
        return f'<EmployeeProfile user_id={self.user_id}>'