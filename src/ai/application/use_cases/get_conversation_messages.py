import logging

from ai.domain.entities.message import Message
from ai.domain.interfaces.ai_repo import IAIRepository


logger = logging.getLogger(__name__)


class GetConversationMessagesUseCase:

    def __init__(self, ai_repo: IAIRepository):
        self.ai_repo = ai_repo

    async def execute(self, conversation_id: int, user_id: int | None = None, anonymous_session_id: str | None = None) -> list[Message]:

        logger.info(
            "Getting messages for conversation_id=%d, user_id=%s, anonymous_session_id=%s",
            conversation_id,
            user_id,
            anonymous_session_id,
        )

        conversation = await self.ai_repo.get_conversation(conversation_id)

        if not conversation:
            logger.warning(
                "Conversation not found: conversation_id=%d",
                conversation_id,
            )
            raise ValueError("Conversation not found")

        # Check ownership
        if user_id is not None:
            if conversation.user_id != user_id:
                logger.warning(
                    "User %d attempted to access messages in conversation %d without permission",
                    user_id,
                    conversation_id,
                )
                raise ValueError("You do not have permission to access this conversation")
        elif anonymous_session_id is not None:
            if conversation.anonymous_session_id != anonymous_session_id:
                logger.warning(
                    "Anonymous session %s attempted to access messages in conversation %d without permission",
                    anonymous_session_id,
                    conversation_id,
                )
                raise ValueError("You do not have permission to access this conversation")
        else:
            raise ValueError("You do not have permission to access this conversation")

        messages = await self.ai_repo.get_messages(conversation_id)

        logger.info(
            "Retrieved %d messages from conversation_id=%d",
            len(messages),
            conversation_id,
        )

        return messages