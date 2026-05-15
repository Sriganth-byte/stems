from datetime import datetime
from app.extensions import db

class AISuggestion(db.Model):
    __tablename__ = 'ai_suggestions'

    id = db.Column(db.Integer, primary_key=True)
    suggestion_type = db.Column(db.String(50), nullable=False)
    related_entity_type = db.Column(db.String(50))
    related_entity_id = db.Column(db.Integer)
    suggestion_text = db.Column(db.Text, nullable=False)
    risk_level = db.Column(db.String(20), default='LOW')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'suggestion_type': self.suggestion_type,
            'related_entity_type': self.related_entity_type,
            'related_entity_id': self.related_entity_id,
            'suggestion_text': self.suggestion_text,
            'risk_level': self.risk_level,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

    def __repr__(self):
        return f'<AISuggestion {self.id}>'