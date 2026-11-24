import logging
import ollama
from core.config.settings import settings

logger = logging.getLogger(__name__)


class OllamaClient:
    def __init__(self):
        host = settings.OLLAMA_HOST
        self.client = ollama.Client(host=host)
        logger.info("Ollama client initialized with host=%s", host)

    def embedding(self, model: str, input: str):
        logger.debug("Requesting embedding from Ollama model=%s, input_length=%d", model, len(input))
        # Call the correct Ollama endpoint: /api/embed
        response = self.client.embed(model=model, input=input)
        logger.debug("Embedding received from Ollama")
        return response["embeddings"][0]