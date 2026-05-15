from app.models.notification import Notification
from app.extensions import db

class NotificationService:
    @staticmethod
    def create_notification(user_id, title, message, notification_type='INFO', link_url=None, commit=True):
        notification = Notification(
            user_id=user_id,
            title=title,
            message=message,
            type=notification_type,
            link_url=link_url
        )
        db.session.add(notification)
        if commit:
            db.session.commit()
        return notification.to_dict(), None

    @staticmethod
    def get_user_notifications(user_id, unread_only=False):
        query = Notification.query.filter_by(user_id=user_id).order_by(Notification.created_at.desc())
        if unread_only:
            query = query.filter_by(is_read=False)
        return query.all()

    @staticmethod
    def mark_as_read(notification_id, user_id):
        notification = Notification.query.filter_by(id=notification_id, user_id=user_id).first()
        if not notification:
            return False, "Notification not found"

        notification.is_read = True
        db.session.commit()
        return True, None

    @staticmethod
    def mark_all_as_read(user_id):
        Notification.query.filter_by(user_id=user_id, is_read=False).update({'is_read': True})
        db.session.commit()
        return True, None

    @staticmethod
    def delete_notification(notification_id, user_id):
        notification = Notification.query.filter_by(id=notification_id, user_id=user_id).first()
        if not notification:
            return False, "Notification not found"

        db.session.delete(notification)
        db.session.commit()
        return True, None

    @staticmethod
    def get_unread_count(user_id):
        return Notification.query.filter_by(user_id=user_id, is_read=False).count()
