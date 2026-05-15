import json
import logging

from flask import current_app

from app.ai.ollama_client import OllamaClient
from app.ai.prompt_templates import BASE_SYSTEM_PROMPT, STRUCTURED_RESPONSE_INSTRUCTIONS
from app.ai.role_context import allowed_scope_description


logger = logging.getLogger(__name__)


class MultiModelOllamaService:
    """Three-model local AI pipeline: draft, critique, and final polish."""

    def __init__(self):
        self.base_url = current_app.config.get("OLLAMA_BASE_URL", "http://localhost:11434")
        self.timeout = current_app.config.get("OLLAMA_TIMEOUT_SECONDS", 60)
        configured = current_app.config.get("OLLAMA_MULTI_MODELS") or []
        self.models = configured or [current_app.config.get("OLLAMA_MODEL", "llama3.1")]

    def available(self):
        return OllamaClient(self.base_url, self.models[0] if self.models else None, self.timeout).health()

    def installed_models(self):
        return OllamaClient(self.base_url, self.models[0] if self.models else None, self.timeout).models()

    def active_models(self):
        installed = set(self.installed_models())
        if not installed:
            return self.models[:3]
        selected = []
        for model in self.models:
            if model in installed or f"{model}:latest" in installed:
                selected.append(model)
        return (selected or self.models)[:3]

    def _system_prompt(self, user):
        return BASE_SYSTEM_PROMPT.format(
            role=user.role,
            user_id=user.id,
            allowed_scope=allowed_scope_description(user),
        )

    def _render(self, template, variables):
        variables = {
            "structured_response_instructions": STRUCTURED_RESPONSE_INSTRUCTIONS,
            **(variables or {}),
        }
        serialized = {
            key: json.dumps(value, default=str) if isinstance(value, (dict, list)) else value
            for key, value in variables.items()
        }
        return template.format(**serialized)

    def _generate(self, model, prompt, system, expect_json=False):
        client = OllamaClient(self.base_url, model, self.timeout)
        try:
            return client.generate(prompt, system=system, format_json=expect_json)
        except TypeError:
            return client.generate(prompt, system=system)

    def invoke(self, user, template, variables, expect_json=False):
        models = self.active_models()
        if not models:
            return None

        system = self._system_prompt(user)
        rendered = self._render(template, variables)
        primary = models[0]
        critic = models[1] if len(models) > 1 else primary
        formatter = models[2] if len(models) > 2 else primary

        draft_prompt = f"""{rendered}

Produce the strongest possible answer for the user. Use only the authorized context."""
        draft = self._generate(primary, draft_prompt, system, expect_json=expect_json)
        if not draft:
            return None

        critique_prompt = f"""Review this AI draft against the authorized-context rules.

Original task:
{rendered}

Draft:
{draft}

Return concise improvement notes. Flag unsupported claims, vague advice, missing concrete actions, or formatting problems."""
        critique = self._generate(critic, critique_prompt, system, expect_json=False) or ""

        if expect_json:
            final_prompt = f"""Create the final answer as valid JSON only.

Original task:
{rendered}

Draft:
{draft}

Quality review notes:
{critique}

Follow the requested JSON schema exactly. No markdown. No commentary outside JSON."""
        else:
            final_prompt = f"""Create the final user-facing answer.

Original task:
{rendered}

Draft:
{draft}

Quality review notes:
{critique}

Make it clear, specific, human-readable, and concise."""

        final = self._generate(formatter, final_prompt, system, expect_json=expect_json)
        return final or draft
