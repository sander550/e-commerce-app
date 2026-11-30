import logging

from core.config.settings import settings
from ai.domain.entities.message import Message
from ai.domain.interfaces.ai_repo import IAIRepository
from core.infrastructure.ollama import OllamaClient

logger = logging.getLogger(__name__)


class SendMessageUseCase:

    def __init__(self, ai_repo: IAIRepository, ollama_client: OllamaClient):
        self.ai_repo = ai_repo
        self.ollama_client = ollama_client

    async def execute(self, conversation_id: int, user_id: int, content: str) -> Message:

        logger.info(
            "Sending message to conversation_id=%d, user_id=%d",
            conversation_id,
            user_id,
        )

        # CHECK CONVERSATION
        conversation = await self.ai_repo.get_conversation(conversation_id)

        if not conversation:
            logger.warning(
                "Conversation not found: conversation_id=%d",
                conversation_id,
            )
            raise ValueError("Conversation not found")

        # CHECK OWNERSHIP
        if conversation.user_id != user_id:
            logger.warning(
                "User %d attempted to send a message to conversation %d without permission",
                user_id,
                conversation_id,
            )
            raise ValueError(
                "You do not have permission to access this conversation"
            )

        content = content.strip()

        if not content:
            raise ValueError("Message cannot be empty")

        # CREATE USER MESSAGE
        user_message = Message(
            id=None,
            conversation_id=conversation_id,
            role="user",
            content=content,
        )

        # SAVE USER MESSAGE
        saved_user_message = await self.ai_repo.add_message(
            user_message
        )

        logger.info(
            "User message saved: message_id=%d, conversation_id=%d",
            saved_user_message.id,
            conversation_id,
        )

        messages = await self.ai_repo.get_messages(
            conversation_id
        )

        # CONVERT TO LLM FORMAT
        llm_messages = [
            {
                "role": message.role,
                "content": message.content,
            }
            for message in messages
        ]

        # CALL LLM
        ai_content = await self.ollama_client.chat(
            model=settings.CHAT_MODEL,
            messages=llm_messages,
        )

        # CREATE AI MESSAGE
        ai_message = Message(
            id=None,
            conversation_id=conversation_id,
            role="assistant",
            content=ai_content,
        )

        # SAVE AI MESSAGE
        saved_ai_message = await self.ai_repo.add_message(
            ai_message
        )

        logger.info(
            "AI message saved: message_id=%d, conversation_id=%d",
            saved_ai_message.id,
            conversation_id,
        )

        return saved_ai_message