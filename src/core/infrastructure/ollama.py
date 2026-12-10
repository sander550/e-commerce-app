import logging

import httpx
from ollama import AsyncClient

from core.config.settings import settings

logger = logging.getLogger(__name__)


class OllamaClient:

    def __init__(self):
        host = settings.OLLAMA_HOST
        self.client = AsyncClient(host=host)

        # Disable thinking
        self.http_client = httpx.AsyncClient(
            base_url=host,
            timeout=180.0,
        )

    async def embedding(self, model: str, input: str):
        response = await self.client.embed(
            model=model,
            input=input,
        )

        return response["embeddings"][0]

    async def chat(
        self,
        model: str,
        messages: list[dict],
        num_predict: int = 200,
        format: str | None = None,
    ) -> str:

        payload = {
            "model": model,
            "messages": messages,
            "think": False,
            "stream": False,
            "options": {
                "num_predict": num_predict,
                "temperature": 0,
            },
        }

        if format:
            payload["format"] = format

        response = await self.http_client.post(
            "/api/chat",
            json=payload,
        )
        response.raise_for_status()

        data = response.json()
        message = data["message"]
        return message.get("content", "")