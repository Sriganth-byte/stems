SENSITIVE_KEYS = {
    "password",
    "password_hash",
    "token",
    "secret",
    "jwt",
    "audit_log",
    "admin_notes",
    "security",
}

CLIENT_HIDDEN_KEYS = {
    "assigned_to",
    "assigned_by",
    "manager_id",
    "employee",
    "assignee",
    "estimated_hours",
    "internal_risk",
}


def sanitize_value(value):
    if isinstance(value, dict):
        return sanitize_dict(value)
    if isinstance(value, list):
        return [sanitize_value(item) for item in value]
    return value


def sanitize_dict(data, client_safe=False):
    hidden = SENSITIVE_KEYS | (CLIENT_HIDDEN_KEYS if client_safe else set())
    clean = {}
    for key, value in (data or {}).items():
        normalized = str(key).lower()
        if any(blocked in normalized for blocked in hidden):
            continue
        clean[key] = sanitize_value(value)
    return clean


def sanitize_collection(items, client_safe=False):
    return [sanitize_dict(item, client_safe=client_safe) for item in items]


def viewer_safe_actions(actions):
    blocked_words = ("assign", "reassign", "delete", "update", "create", "approve", "reject", "escalate")
    return [
        action for action in actions or []
        if not any(word in str(action).lower() for word in blocked_words)
    ]


def action_previews_for_role(role, actions):
    if role == "VIEWER":
        return []
    return [{"label": action, "requires_confirmation": True} for action in actions or []]
