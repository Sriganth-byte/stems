from datetime import datetime
from app.extensions import db


class ClientFeedback(db.Model):
    __tablename__ = 'client_feedback'

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id'), nullable=False, index=True)
    client_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    feedback = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(20), default='OPEN')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    project = db.relationship('Project', backref=db.backref('client_feedback', cascade='all, delete-orphan'))
    client = db.relationship('User', foreign_keys=[client_id])

    def to_dict(self):
        return {
            'id': self.id,
            'project_id': self.project_id,
            'client_id': self.client_id,
            'client_name': self.client.name if self.client else None,
            'feedback': self.feedback,
            'status': self.status,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }


class ClientApproval(db.Model):
    __tablename__ = 'client_approvals'

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id'), nullable=False, index=True)
    client_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    status = db.Column(db.String(20), default='PENDING')
    comment = db.Column(db.Text)
    approved_at = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    project = db.relationship('Project', backref=db.backref('client_approvals', cascade='all, delete-orphan'))
    client = db.relationship('User', foreign_keys=[client_id])

    def to_dict(self):
        return {
            'id': self.id,
            'project_id': self.project_id,
            'client_id': self.client_id,
            'client_name': self.client.name if self.client else None,
            'status': self.status,
            'comment': self.comment,
            'approved_at': self.approved_at.isoformat() if self.approved_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }
