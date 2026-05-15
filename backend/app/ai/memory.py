import json
from app.extensions import db
from app.models.ai_conversation import AIConversation, AIMessage


def save_message(conversation_id, role, content, metadata=None):
    message = AIMessage(
        conversation_id=conversation_id,
        role=role,
        content=content,
        metadata_json=json.dumps(metadata or {})
    )
    db.session.add(message)
    db.session.commit()
    return message.to_dict()


def get_or_create_conversation(user_id, title='AI Conversation', scope_type=None, scope_id=None):
    conversation = AIConversation(user_id=user_id, title=title, scope_type=scope_type, scope_id=scope_id)
    db.session.add(conversation)
    db.session.commit()
    return conversation
