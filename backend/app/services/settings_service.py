from app.extensions import db
from app.models.system_setting import SystemSetting


class SettingsService:
    DEFAULTS = {
        'enable_ai_suggestions': ('true', 'boolean', 'Enable AI suggestions', False),
        'enable_email_notifications': ('false', 'boolean', 'Enable email notifications', False),
        'default_task_priority': ('MEDIUM', 'string', 'Default task priority', True),
        'allow_client_feedback': ('true', 'boolean', 'Allow client feedback', True),
        'allow_viewer_exports': ('false', 'boolean', 'Allow viewer exports', True),
        'max_upload_size_mb': ('10', 'integer', 'Maximum upload size in MB', True),
        'allowed_file_extensions': ('pdf,docx,xlsx,png,jpg,jpeg,zip,txt,csv', 'string', 'Allowed upload extensions', True),
        'password_min_length': ('8', 'integer', 'Minimum password length', False),
        'session_timeout_minutes': ('1440', 'integer', 'Session timeout minutes', False),
        'enable_automation_jobs': ('true', 'boolean', 'Enable automation jobs', False),
        'enable_deadline_reminders': ('true', 'boolean', 'Enable deadline reminders', False),
    }

    @staticmethod
    def ensure_defaults():
        for key, (value, value_type, description, is_public) in SettingsService.DEFAULTS.items():
            if not SystemSetting.query.filter_by(key=key).first():
                db.session.add(SystemSetting(
                    key=key,
                    value=value,
                    value_type=value_type,
                    description=description,
                    is_public=is_public
                ))
        db.session.commit()

    @staticmethod
    def list_settings(public_only=False):
        SettingsService.ensure_defaults()
        query = SystemSetting.query
        if public_only:
            query = query.filter_by(is_public=True)
        return [setting.to_dict() for setting in query.order_by(SystemSetting.key.asc()).all()]

    @staticmethod
    def upsert_setting(data):
        setting = SystemSetting.query.filter_by(key=data['key']).first()
        if not setting:
            setting = SystemSetting(key=data['key'])
            db.session.add(setting)
        setting.value = data.get('value')
        setting.value_type = data.get('value_type', setting.value_type or 'string')
        setting.description = data.get('description', setting.description)
        setting.is_public = data.get('is_public', setting.is_public or False)
        db.session.commit()
        return setting.to_dict()

    @staticmethod
    def update_setting(key, data):
        setting = SystemSetting.query.filter_by(key=key).first()
        if not setting:
            return None, "Setting not found"
        setting.value = data.get('value', setting.value)
        setting.value_type = data.get('value_type', setting.value_type)
        setting.description = data.get('description', setting.description)
        if 'is_public' in data:
            setting.is_public = data['is_public']
        db.session.commit()
        return setting.to_dict(), None

    @staticmethod
    def delete_setting(key):
        setting = SystemSetting.query.filter_by(key=key).first()
        if not setting:
            return False, "Setting not found"
        db.session.delete(setting)
        db.session.commit()
        return True, None
