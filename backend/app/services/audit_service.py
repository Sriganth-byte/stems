import json
from flask import has_request_context, request
from app.models.user import User
from app.models.audit_log import AuditLog
from app.extensions import db

class AuditService:
    @staticmethod
    def log_action(actor_id, action, entity_type, entity_id=None, details=None,
                   old_value=None, new_value=None, commit=True):
        actor = db.session.get(User, actor_id) if actor_id else None
        ip_address = None
        user_agent = None
        if has_request_context():
            ip_address = request.headers.get('X-Forwarded-For', request.remote_addr)
            if ip_address and ',' in ip_address:
                ip_address = ip_address.split(',')[0].strip()
            user_agent = request.headers.get('User-Agent')

        audit_log = AuditLog(
            actor_id=actor_id,
            actor_name=actor.name if actor else None,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            old_value=json.dumps(old_value, default=str) if old_value is not None else None,
            new_value=json.dumps(new_value, default=str) if new_value is not None else None,
            details=json.dumps(details, default=str) if details else None,
            ip_address=ip_address,
            user_agent=user_agent[:255] if user_agent else None
        )
        db.session.add(audit_log)
        if commit:
            db.session.commit()
        return audit_log.to_dict()

    @staticmethod
    def get_user_actions(user_id, limit=50):
        return AuditLog.query.filter_by(actor_id=user_id).order_by(AuditLog.created_at.desc()).limit(limit).all()

    @staticmethod
    def get_entity_logs(entity_type, entity_id):
        return AuditLog.query.filter_by(entity_type=entity_type, entity_id=entity_id).order_by(AuditLog.created_at.desc()).all()

    @staticmethod
    def get_recent_actions(limit=100):
        return AuditLog.query.order_by(AuditLog.created_at.desc()).limit(limit).all()

    @staticmethod
    def get_actions_by_type(action, limit=50):
        return AuditLog.query.filter_by(action=action).order_by(AuditLog.created_at.desc()).limit(limit).all()
