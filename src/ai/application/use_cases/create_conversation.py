import logging

from ai.domain.entities.conversation import Conversation
from ai.domain.interfaces.ai_repo import IAIRepository


logger = logging.getLogger(__name__)


class CreateConversationUseCase:

    def __init__(self, ai_repo: IAIRepository):
        self.ai_repo = ai_repo

    async def execute(self, user_id: int | None = None, anonymous_session_id: str | None = None, title: str | None = None) -> Conversation:

        logger.info("Creating AI conversation for user_id=%s, anonymous_session_id=%s", user_id, anonymous_session_id)

        conversation = Conversation(
            id=None,
            user_id=user_id,
            anonymous_session_id=anonymous_session_id,
            title=title or "New conversation",
        )

        created_conversation = await self.ai_repo.create_conversation(conversation)

        logger.info(
            "AI conversation created: conversation_id=%d, user_id=%s, anonymous_session_id=%s",
            created_conversation.id,
            user_id,
            anonymous_session_id,
        )

        return created_conversation