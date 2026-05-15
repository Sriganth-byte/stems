import logging

from flask import current_app

from app.ai.ai_tools import get_dashboard_metrics_tool, search_projects_tool, search_tasks_tool
from app.ai.context_builders import build_ai_context, context_is_empty
from app.ai.exceptions import EmptyAIContextError, UnauthorizedAIError
from app.ai.langchain_service import LangChainService
from app.ai.prompt_templates import (
    CHAT_PROMPT,
    CLIENT_SUMMARY_PROMPT,
    PROJECT_SUMMARY_PROMPT,
    REPORT_EXPLANATION_PROMPT,
    RISK_PROMPT,
    SEARCH_PARSE_PROMPT,
    STATUS_UPDATE_PROMPT,
    TASK_DESCRIPTION_PROMPT,
    TASK_SUMMARY_PROMPT,
    WORKLOAD_PROMPT,
)
from app.ai.response_parsers import (
    ensure_risk_schema,
    ensure_human_response_schema,
    ensure_status_update_schema,
    ensure_task_description_schema,
    ensure_workload_schema,
    format_human_response_markdown,
    parse_json_response,
)
from app.ai.role_context import can_access_project, can_access_task, can_suggest_actions
from app.ai.safety import action_previews_for_role, viewer_safe_actions
from app.models.ai_conversation import AIConversation, AIMessage, AIUsageLog
from app.models.user import User
from app.extensions import db


logger = logging.getLogger(__name__)


class RoleAwareAIService:
    unavailable_message = "AI assistant is currently unavailable. Please try again later."
    unreliable_message = "I could not generate a reliable response for this request."

    @staticmethod
    def health():
        enabled = current_app.config.get("AI_ENABLED", True)
        provider = "ollama"
        model = current_app.config.get("OLLAMA_MODEL", "llama3.1")
        service = LangChainService()
        available = service.available() if enabled else False
        model_info = service.models() if enabled else {"configured": [], "active": [], "installed": []}
        return {
            "enabled": enabled,
            "provider": provider,
            "model": model,
            "models": model_info.get("active") or [model],
            "configured_models": model_info.get("configured", []),
            "ollama_available": available,
            "multi_model": current_app.config.get("AI_ENABLE_MULTI_MODEL", True),
        }

    @staticmethod
    def _fallback(feature, context=None):
        if not current_app.config.get("AI_FALLBACK_ENABLED", True):
            return None
        metrics = {}
        if context:
            metrics = {
                "projects": len(context.get("projects", [])),
                "tasks": len(context.get("tasks", [])),
            }
        return f"I can help with {feature}, but the local AI model is unavailable. I found {metrics.get('projects', 0)} accessible projects and {metrics.get('tasks', 0)} accessible tasks in your role scope."

    @staticmethod
    def _invoke(user, template, variables, feature, expect_json=False):
        if not current_app.config.get("AI_ENABLED", True):
            response = RoleAwareAIService._fallback(feature, variables.get("context"))
            RoleAwareAIService._log_usage(user, feature, "fallback")
            return response
        response = LangChainService().invoke(user, template, variables, expect_json=expect_json)
        if response:
            RoleAwareAIService._log_usage(user, feature, "success")
            return response
        RoleAwareAIService._log_usage(user, feature, "fallback", "Ollama unavailable or empty response")
        return RoleAwareAIService._fallback(feature, variables.get("context"))

    @staticmethod
    def _ensure_project(user, project_id):
        if not can_access_project(user, project_id):
            raise UnauthorizedAIError("I cannot access that information from your current role.")

    @staticmethod
    def _ensure_task(user, task_id):
        if not can_access_task(user, task_id):
            raise UnauthorizedAIError("I cannot access that information from your current role.")

    @staticmethod
    def summarize_project(user, project_id, client_safe=False):
        RoleAwareAIService._ensure_project(user, project_id)
        context = build_ai_context(user, project_id=project_id)
        if context_is_empty(context):
            raise EmptyAIContextError("I do not have enough accessible data to answer that.")
        template = CLIENT_SUMMARY_PROMPT if client_safe or user.role == "CLIENT" else PROJECT_SUMMARY_PROMPT
        answer = RoleAwareAIService._invoke(user, template, {"context": context}, "project summary", expect_json=True)
        data = ensure_human_response_schema(answer, default_title="Project Summary")
        data["citations"] = context.get("projects", [])
        return data

    @staticmethod
    def summarize_task(user, task_id):
        RoleAwareAIService._ensure_task(user, task_id)
        context = build_ai_context(user, task_id=task_id)
        if context_is_empty(context):
            raise EmptyAIContextError("I do not have enough accessible data to answer that.")
        answer = RoleAwareAIService._invoke(user, TASK_SUMMARY_PROMPT, {"context": context}, "task summary", expect_json=True)
        data = ensure_human_response_schema(answer, default_title="Task Summary")
        data["citations"] = context.get("tasks", [])
        return data

    @staticmethod
    def dashboard_insights(user, page_context=None):
        context = build_ai_context(user, page_context=page_context)
        context["metrics"] = get_dashboard_metrics_tool(user)
        answer = RoleAwareAIService._invoke(user, CHAT_PROMPT, {
            "context": context,
            "message": "Generate dashboard insights and attention areas.",
        }, "dashboard insights", expect_json=True)
        return ensure_human_response_schema(
            answer or RoleAwareAIService.unreliable_message,
            default_title="Dashboard Insights",
            metrics=context["metrics"],
        )

    @staticmethod
    def analyze_project_risk(user, project_id):
        RoleAwareAIService._ensure_project(user, project_id)
        context = build_ai_context(user, project_id=project_id)
        response = RoleAwareAIService._invoke(user, RISK_PROMPT, {"context": context}, "project risk", expect_json=True)
        return ensure_risk_schema(response)

    @staticmethod
    def analyze_task_risk(user, task_id):
        RoleAwareAIService._ensure_task(user, task_id)
        context = build_ai_context(user, task_id=task_id)
        response = RoleAwareAIService._invoke(user, RISK_PROMPT, {"context": context}, "task risk", expect_json=True)
        return ensure_risk_schema(response)

    @staticmethod
    def workload_suggestions(user):
        context = build_ai_context(user)
        response = RoleAwareAIService._invoke(user, WORKLOAD_PROMPT, {"context": context}, "workload suggestions", expect_json=True)
        data = ensure_workload_schema(response)
        if user.role == "VIEWER":
            data["suggestions"] = viewer_safe_actions(data.get("suggestions", []))
        return data

    @staticmethod
    def generate_task_description(user, title, description="", project_id=None):
        if project_id:
            RoleAwareAIService._ensure_project(user, project_id)
        context = build_ai_context(user, project_id=project_id)
        response = RoleAwareAIService._invoke(user, TASK_DESCRIPTION_PROMPT, {
            "context": context,
            "title": title,
            "description": description or "",
        }, "task description", expect_json=True)
        return ensure_task_description_schema(response)

    @staticmethod
    def generate_status_update(user, task_id, note):
        RoleAwareAIService._ensure_task(user, task_id)
        context = build_ai_context(user, task_id=task_id)
        response = RoleAwareAIService._invoke(user, STATUS_UPDATE_PROMPT, {
            "context": context,
            "note": note or "",
        }, "status update", expect_json=True)
        return ensure_status_update_schema(response)

    @staticmethod
    def explain_report(user, report_request):
        context = build_ai_context(user, page_context=report_request)
        answer = RoleAwareAIService._invoke(user, REPORT_EXPLANATION_PROMPT, {
            "context": context,
            "report_request": report_request or {},
        }, "report explanation", expect_json=True)
        return ensure_human_response_schema(answer or RoleAwareAIService.unreliable_message, default_title="Report Explanation")

    @staticmethod
    def parse_search(user, message):
        response = RoleAwareAIService._invoke(user, SEARCH_PARSE_PROMPT, {"message": message}, "natural language search", expect_json=True)
        parsed = parse_json_response(response)
        filters = parsed.get("filters", {}) if isinstance(parsed, dict) else {}
        text = filters.get("query")
        lowered = message.lower()
        if "blocked" in lowered:
            filters["status"] = "BLOCKED"
        if "urgent" in lowered:
            filters["priority"] = "URGENT"
        if "overdue" in lowered:
            filters["overdue"] = True
        if "this week" in lowered:
            filters["due_within_days"] = 7
        entity = parsed.get("entity") if isinstance(parsed, dict) else None
        if not entity:
            entity = "projects" if "project" in lowered else "tasks"
        results = search_projects_tool(user, text, filters) if entity == "projects" else search_tasks_tool(user, text, filters)
        return {"entity": entity, "filters": filters, "results": results, "explanation": "Results are limited to your current role access."}

    @staticmethod
    def chat(user, message, page_context=None, session_id=None):
        page_context = page_context or {}
        lowered = (message or "").lower()

        if "search" in lowered or "show" in lowered or "find" in lowered:
            search = RoleAwareAIService.parse_search(user, message)
            answer_data = {
                "title": "Search Results",
                "summary": f"I found {len(search['results'])} authorized {search['entity']} matching that request.",
                "metrics": [{"label": "Results", "value": len(search["results"]), "status": "neutral"}],
                "sections": [{
                    "heading": "Scope",
                    "items": ["Results are limited to records available to your current role."]
                }],
                "actions": [],
            }
            answer = format_human_response_markdown(answer_data)
            return RoleAwareAIService._chat_response(user, answer, session_id, message, page_context, citations=search["results"], structured_response=answer_data)

        selected_project_id = page_context.get("selected_project_id")
        selected_task_id = page_context.get("selected_task_id")
        if selected_project_id and "risk" in lowered:
            data = RoleAwareAIService.analyze_project_risk(user, int(selected_project_id))
            return RoleAwareAIService._chat_response(user, data["answer"], session_id, message, page_context, suggested_actions=data.get("suggested_actions", []), structured_response=data)
        if selected_task_id and ("status update" in lowered or "write update" in lowered):
            data = RoleAwareAIService.generate_status_update(user, int(selected_task_id), message)
            return RoleAwareAIService._chat_response(user, data["answer"], session_id, message, page_context, suggested_actions=[data.get("suggested_next_step")] if data.get("suggested_next_step") else [], structured_response=data)

        context = build_ai_context(user, page_context=page_context, project_id=selected_project_id, task_id=selected_task_id)
        answer = RoleAwareAIService._invoke(user, CHAT_PROMPT, {"context": context, "message": message}, "AI chat", expect_json=True)
        data = ensure_human_response_schema(answer or RoleAwareAIService.unreliable_message, default_title="AI Response")
        return RoleAwareAIService._chat_response(user, data["answer"], session_id, message, page_context, structured_response=data)

    @staticmethod
    def _chat_response(user, answer, session_id, message, page_context, citations=None, suggested_actions=None, structured_response=None):
        suggested_actions = suggested_actions or []
        if not can_suggest_actions(user):
            suggested_actions = []
        session_id = RoleAwareAIService._store_chat(user, session_id, message, answer, page_context)
        return {
            "answer": answer,
            "structured_response": structured_response,
            "suggested_actions": action_previews_for_role(user.role, suggested_actions),
            "citations": citations or [],
            "session_id": session_id,
            "models": (current_app.config.get("OLLAMA_MULTI_MODELS") or [current_app.config.get("OLLAMA_MODEL", "llama3.1")])[:3],
        }

    @staticmethod
    def _store_chat(user, session_id, message, answer, page_context):
        if not current_app.config.get("AI_CHAT_HISTORY_ENABLED", True):
            return session_id
        try:
            conversation = None
            if session_id:
                conversation = AIConversation.query.filter_by(id=session_id, user_id=user.id).first()
            if not conversation:
                conversation = AIConversation(
                    user_id=user.id,
                    title=(message or "AI Conversation")[:120],
                    scope_type=page_context.get("current_page") if page_context else None,
                    scope_id=page_context.get("selected_project_id") or page_context.get("selected_task_id") if page_context else None,
                )
                db.session.add(conversation)
                db.session.flush()
            db.session.add(AIMessage(conversation_id=conversation.id, role="user", content=(message or "")[:4000]))
            db.session.add(AIMessage(conversation_id=conversation.id, role="assistant", content=(answer or "")[:4000]))
            db.session.commit()
            return conversation.id
        except Exception as exc:
            db.session.rollback()
            logger.warning("Failed to store AI chat history: %s", exc)
            return session_id

    @staticmethod
    def _log_usage(user, feature, status, error_message=None):
        try:
            db.session.add(AIUsageLog(
                user_id=user.id,
                role=user.role,
                feature_name=feature,
                status=status,
                error_message=(error_message or "")[:500] or None,
            ))
            db.session.commit()
        except Exception as exc:
            db.session.rollback()
            logger.warning("Failed to log AI usage: %s", exc)

    @staticmethod
    def sessions(user):
        return [item.to_dict() for item in AIConversation.query.filter_by(user_id=user.id).order_by(AIConversation.updated_at.desc()).all()]

    @staticmethod
    def session(user, session_id):
        conversation = AIConversation.query.filter_by(id=session_id, user_id=user.id).first()
        if not conversation:
            raise UnauthorizedAIError("I cannot access that information from your current role.")
        data = conversation.to_dict()
        data["messages"] = [message.to_dict() for message in conversation.messages]
        return data

    @staticmethod
    def delete_session(user, session_id):
        conversation = AIConversation.query.filter_by(id=session_id, user_id=user.id).first()
        if not conversation:
            raise UnauthorizedAIError("I cannot access that information from your current role.")
        db.session.delete(conversation)
        db.session.commit()

    @staticmethod
    def current_user(user_id):
        return db.session.get(User, int(user_id))
