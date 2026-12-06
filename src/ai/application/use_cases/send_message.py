import logging

from core.config.settings import settings
from ai.domain.entities.message import Message
from ai.domain.interfaces.ai_repo import IAIRepository
from core.infrastructure.ollama import OllamaClient
from ai.domain.entities.agent_state import AgentState
from ai.domain.services.ai_services import AIServices

logger = logging.getLogger(__name__)

class SendMessageUseCase:

    def __init__(
        self,
        ai_repo: IAIRepository,
        ollama_client: OllamaClient,
        ai_services: AIServices,
    ):
        self.ai_repo = ai_repo
        self.ollama_client = ollama_client
        self.ai_service = ai_services

    async def execute(
        self,
        conversation_id: int,
        user_id: int,
        content: str,
    ) -> Message:

        logger.info(
            "Sending message to conversation_id=%d, user_id=%d",
            conversation_id,
            user_id,
        )

        # CHECK CONVERSATION
        conversation = await self.ai_repo.get_conversation(
            conversation_id
        )

        if not conversation:
            raise ValueError("Conversation not found")

        # CHECK OWNERSHIP
        if conversation.user_id != user_id:
            raise ValueError(
                "You do not have permission to access this conversation"
            )

        # VALIDATE CONTENT
        content = content.strip()

        if not content:
            raise ValueError("Message cannot be empty")

        # SAVE USER MESSAGE
        user_message = Message(
            id=None,
            conversation_id=conversation_id,
            role="user",
            content=content,
        )

        saved_user_message = await self.ai_repo.add_message(
            user_message
        )

        # GET AGENT STATE
        agent_state = await self.ai_repo.get_agent_state(
            conversation_id
        )

        # CREATE INITIAL STATE IF IT DOESN'T EXIST
        if not agent_state:
            agent_state = await self.ai_repo.create_agent_state(
                AgentState(
                    conversation_id=conversation_id,
                    state={},
                )
            )

        # GET CONVERSATION HISTORY
        messages = await self.ai_repo.get_messages(
            conversation_id
        )

        recent_messages = messages[-10:]

        # CONVERT HISTORY TO LLM FORMAT
        history = [
            {
                "role": message.role,
                "content": message.content,
            }
            for message in recent_messages
        ]

        # SINGLE LLM CALL: determine new topic, update state, generate response
        result = await self.ai_service.generate_response_with_state(
            current_state=agent_state.state,
            user_message=content,
            history=history,
        )

        is_new_topic = result["new_conversation"]
        agent_state.state = result["state"]
        ai_content = result["response"]

        if is_new_topic:
            logger.info(
                "New topic detected: conversation_id=%d",
                conversation_id,
            )

        # SAVE UPDATED STATE
        await self.ai_repo.save_agent_state(agent_state)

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