import logging
from core.config.settings import settings
from ollama import AsyncClient

logger = logging.getLogger(__name__)


class OllamaClient:

    def __init__(self):
        host = settings.OLLAMA_HOST
        self.client = AsyncClient(host=host)

    async def embedding(self, model: str, input: str):
        response = await self.client.embed(
            model=model,
            input=input,
        )

        return response["embeddings"][0]

    async def chat(self, model: str, messages: list[dict]) -> str:
        response = await self.client.chat(
            model=model,
            messages=messages,
        )

        return response["message"]["content"]