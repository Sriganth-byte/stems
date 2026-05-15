import json
import logging
from urllib import request as urlrequest
from urllib.error import HTTPError, URLError


logger = logging.getLogger(__name__)


class OllamaClient:
    def __init__(self, base_url, model, timeout=60):
        self.base_url = (base_url or "http://localhost:11434").rstrip("/")
        self.model = model or "llama3.1"
        self.timeout = timeout

    def health(self):
        try:
            with urlrequest.urlopen(f"{self.base_url}/api/tags", timeout=min(self.timeout, 5)) as response:
                return response.status == 200
        except (HTTPError, URLError, TimeoutError, OSError) as exc:
            logger.info("Ollama health check failed: %s", exc)
            return False

    def models(self):
        try:
            with urlrequest.urlopen(f"{self.base_url}/api/tags", timeout=min(self.timeout, 5)) as response:
                data = json.loads(response.read().decode("utf-8"))
                return [item.get("name") for item in data.get("models", []) if item.get("name")]
        except (HTTPError, URLError, TimeoutError, OSError, json.JSONDecodeError) as exc:
            logger.info("Ollama model list failed: %s", exc)
            return []

    def generate(self, prompt, system=None, format_json=False):
        payload = {
            "model": self.model,
            "prompt": prompt,
            "stream": False,
        }
        if system:
            payload["system"] = system
        if format_json:
            payload["format"] = "json"

        req = urlrequest.Request(
            f"{self.base_url}/api/generate",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urlrequest.urlopen(req, timeout=self.timeout) as response:
                data = json.loads(response.read().decode("utf-8"))
                return (data.get("response") or "").strip()
        except (HTTPError, URLError, TimeoutError, OSError, json.JSONDecodeError) as exc:
            logger.warning("Ollama generation failed: %s", exc)
            return None
