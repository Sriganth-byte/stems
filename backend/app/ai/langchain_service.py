import json

from flask import current_app

from app.ai.ollama_client import OllamaClient
from app.ai.multi_model_service import MultiModelOllamaService
from app.ai.prompt_templates import BASE_SYSTEM_PROMPT, STRUCTURED_RESPONSE_INSTRUCTIONS

try:
    from langchain_core.prompts import PromptTemplate
    from langchain_ollama import OllamaLLM
except Exception:
    PromptTemplate = None
    OllamaLLM = None


class LangChainService:
    def __init__(self):
        self.model = current_app.config.get("OLLAMA_MODEL", "llama3.1")
        self.base_url = current_app.config.get("OLLAMA_BASE_URL", "http://localhost:11434")
        self.timeout = current_app.config.get("OLLAMA_TIMEOUT_SECONDS", 60)

    def available(self):
        return MultiModelOllamaService().available()

    def models(self):
        service = MultiModelOllamaService()
        if current_app.config.get("TESTING"):
            return {
                "configured": service.models,
                "active": service.models[:3],
                "installed": [],
            }
        return {
            "configured": service.models,
            "active": service.active_models(),
            "installed": service.installed_models(),
        }

    def _system_prompt(self, user):
        return BASE_SYSTEM_PROMPT.format(
            role=user.role,
            user_id=user.id,
            allowed_scope=self._scope(user),
        )

    def _scope(self, user):
        from app.ai.role_context import allowed_scope_description

        return allowed_scope_description(user)

    def invoke(self, user, template, variables, expect_json=False):
        if current_app.config.get("AI_ENABLE_MULTI_MODEL", True):
            response = MultiModelOllamaService().invoke(user, template, variables, expect_json=expect_json)
            if response:
                return response

        variables = {
            "structured_response_instructions": STRUCTURED_RESPONSE_INSTRUCTIONS,
            **(variables or {}),
        }
        variables = {
            key: json.dumps(value, default=str) if isinstance(value, (dict, list)) else value
            for key, value in variables.items()
        }

        if PromptTemplate and OllamaLLM:
            prompt = PromptTemplate.from_template(template)
            rendered = prompt.format(**variables)
            try:
                llm = OllamaLLM(model=self.model, base_url=self.base_url)
                response = llm.invoke(f"{self._system_prompt(user)}\n\n{rendered}")
                return response.strip() if isinstance(response, str) else str(response)
            except Exception:
                pass

        rendered = template.format(**variables)
        client = OllamaClient(self.base_url, self.model, self.timeout)
        try:
            return client.generate(rendered, system=self._system_prompt(user), format_json=expect_json)
        except TypeError:
            return client.generate(rendered, system=self._system_prompt(user))
