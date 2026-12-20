from fastapi import Depends

from ai.domain.services.ai_services import AIServices
from core.application.providers.repo_provider import RepoProvider
from core.application.providers.repo_provider import get_provider
from core.config.settings import settings
from core.infrastructure.ollama import OllamaClient

from search.application.use_cases.hybrid_search import HybridSearchUseCase
from search.domain.services.embedding_service import EmbeddingService
from search.infrastructure.vector_store.pgvector_store import PgVectorStore

from ai.application.use_cases.create_conversation import CreateConversationUseCase
from ai.application.use_cases.delete_conversation import DeleteConversationUseCase
from ai.application.use_cases.get_conversation import GetConversationUseCase
from ai.application.use_cases.get_conversations import GetConversationsUseCase
from ai.application.use_cases.get_conversation_messages import GetConversationMessagesUseCase
from ai.application.use_cases.send_message import SendMessageUseCase


def get_create_conversation_use_case(
    provider: RepoProvider = Depends(get_provider),
) -> CreateConversationUseCase:
    return CreateConversationUseCase(
        ai_repo=provider.ai_repo,
    )


def get_delete_conversation_use_case(
    provider: RepoProvider = Depends(get_provider),
) -> DeleteConversationUseCase:
    return DeleteConversationUseCase(
        ai_repo=provider.ai_repo,
    )


def get_get_conversation_use_case(
    provider: RepoProvider = Depends(get_provider),
) -> GetConversationUseCase:
    return GetConversationUseCase(
        ai_repo=provider.ai_repo,
    )


def get_get_conversations_use_case(
    provider: RepoProvider = Depends(get_provider),
) -> GetConversationsUseCase:
    return GetConversationsUseCase(
        ai_repo=provider.ai_repo,
    )


def get_get_conversation_messages_use_case(
    provider: RepoProvider = Depends(get_provider),
) -> GetConversationMessagesUseCase:
    return GetConversationMessagesUseCase(
        ai_repo=provider.ai_repo,
    )


def get_send_message_use_case(
    provider: RepoProvider = Depends(get_provider),
) -> SendMessageUseCase:
    ollama_client = OllamaClient()

    search_use_case = HybridSearchUseCase(
        embedding_service=EmbeddingService(
            ollama_client,
            settings.EMBEDDING_MODEL,
        ),
        vector_store=PgVectorStore(),
        product_repo=provider.product_repo,
    )

    return SendMessageUseCase(
        ai_repo=provider.ai_repo,
        ollama_client=ollama_client,
        ai_services=AIServices(ollama_client),
        search_use_case=search_use_case,
    )