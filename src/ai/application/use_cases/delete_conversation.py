import logging

from ai.domain.interfaces.ai_repo import IAIRepository


logger = logging.getLogger(__name__)


class DeleteConversationUseCase:

    def __init__(self, ai_repo: IAIRepository):
        self.ai_repo = ai_repo

    async def execute(self, conversation_id: int, user_id: int) -> None:

        logger.info(
            "Deleting AI conversation: conversation_id=%d, user_id=%d",
            conversation_id,
            user_id,
        )

        conversation = await self.ai_repo.get_conversation(conversation_id)

        if not conversation:
            logger.warning(
                "Conversation not found: conversation_id=%d",
                conversation_id,
            )
            raise ValueError("Conversation not found")

        if conversation.user_id != user_id:
            logger.warning(
                "User %d attempted to delete conversation %d without permission",
                user_id,
                conversation_id,
            )
            raise ValueError("You do not have permission to delete this conversation")

        await self.ai_repo.delete_conversation(conversation_id)

        logger.info(
            "AI conversation deleted: conversation_id=%d",
            conversation_id,
        )