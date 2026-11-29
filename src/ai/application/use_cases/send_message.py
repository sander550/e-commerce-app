import logging

from ai.domain.entities.message import Message
from ai.domain.interfaces.ai_repo import IAIRepository


logger = logging.getLogger(__name__)


class SendMessageUseCase:

    def __init__(self, ai_repo: IAIRepository):
        self.ai_repo = ai_repo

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
            raise ValueError("You do not have permission to access this conversation")

        # VALIDATE MESSAGE
        if not content.strip():
            raise ValueError("Message cannot be empty")

        # CREATE DOMAIN ENTITY
        message = Message(
            id=None,
            conversation_id=conversation_id,
            role="user",
            content=content.strip(),
        )

        # SAVE MESSAGE
        saved_message = await self.ai_repo.add_message(message)

        logger.info(
            "Message saved: message_id=%d, conversation_id=%d",
            saved_message.id,
            conversation_id,
        )

        return saved_message