from datetime import datetime
from app.extensions import db

class ProgressLog(db.Model):
    __tablename__ = 'progress_logs'

    id = db.Column(db.Integer, primary_key=True)
    task_id = db.Column(db.Integer, db.ForeignKey('tasks.id'), nullable=False)
    employee_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    old_progress = db.Column(db.Integer)
    new_progress = db.Column(db.Integer)
    old_status = db.Column(db.String(20))
    new_status = db.Column(db.String(20))
    note = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    employee = db.relationship('User', backref='progress_logs')

    def to_dict(self):
        return {
            'id': self.id,
            'task_id': self.task_id,
            'employee_id': self.employee_id,
            'old_progress': self.old_progress,
            'new_progress': self.new_progress,
            'old_status': self.old_status,
            'new_status': self.new_status,
            'note': self.note,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

    def __repr__(self):
        return f'<ProgressLog task_id={self.task_id}>'