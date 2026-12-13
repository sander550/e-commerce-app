import logging

from ai.domain.entities.conversation import Conversation
from ai.domain.interfaces.ai_repo import IAIRepository


logger = logging.getLogger(__name__)


class GetConversationsUseCase:

    def __init__(self, ai_repo: IAIRepository):
        self.ai_repo = ai_repo

    async def execute(self, user_id: int) -> list[Conversation]:

        logger.info(
            "Getting AI conversations for user_id=%d",
            user_id,
        )

        conversations = await self.ai_repo.get_conversations_by_user(user_id)

        logger.info(
            "Retrieved %d conversations for user_id=%d",
            len(conversations),
            user_id,
        )

        return conversations