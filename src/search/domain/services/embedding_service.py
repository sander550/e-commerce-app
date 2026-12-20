import logging
from core.infrastructure.ollama import OllamaClient

logger = logging.getLogger(__name__)


class EmbeddingService:
    def __init__(self, ollama_client: OllamaClient, model_name: str = "bge-large"):
        self.model_name = model_name
        self.client = ollama_client

    async def embed(self, input: str):
        logger.debug("Generating embedding for input length=%d", len(input))
        response = await self.client.embedding(model=self.model_name, input=input)
        logger.debug("Embedding generated successfully")
        return response