import logging

from ai.domain.entities.message import Message, SendMessageResult
from ai.domain.interfaces.ai_repo import IAIRepository
from core.infrastructure.ollama import OllamaClient
from ai.domain.entities.agent_state import AgentState
from ai.domain.services.ai_services import AIServices
from search.application.use_cases.hybrid_search import HybridSearchUseCase

logger = logging.getLogger(__name__)

class SendMessageUseCase:

    def __init__(
        self,
        ai_repo: IAIRepository,
        ollama_client: OllamaClient,
        ai_services: AIServices,
        search_use_case: HybridSearchUseCase,
    ):
        self.ai_repo = ai_repo
        self.ollama_client = ollama_client
        self.ai_service = ai_services
        self.search_use_case = search_use_case

    async def execute(
        self,
        conversation_id: int,
        user_id: int | None = None,
        anonymous_session_id: str | None = None,
        content: str = "",
    ) -> SendMessageResult:

        logger.info(
            "Sending message to conversation_id=%d, user_id=%s, anonymous_session_id=%s",
            conversation_id,
            user_id,
            anonymous_session_id,
        )

        # CHECK CONVERSATION
        conversation = await self.ai_repo.get_conversation(
            conversation_id
        )

        if not conversation:
            raise ValueError("Conversation not found")

        # CHECK OWNERSHIP
        if user_id is not None:
            if conversation.user_id != user_id:
                raise ValueError(
                    "You do not have permission to access this conversation"
                )
        elif anonymous_session_id is not None:
            if conversation.anonymous_session_id != anonymous_session_id:
                raise ValueError(
                    "You do not have permission to access this conversation"
                )
        else:
            raise ValueError("You do not have permission to access this conversation")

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

        messages = await self.ai_repo.get_messages(
            conversation_id
        )

        history = [
            {
                "role": message.role,
                "content": message.content,
            }
            for message in messages
            if message.id != saved_user_message.id
        ][-10:]

        # SINGLE LLM CALL: UPDATE STATE AND CONFIRM THE SEARCH FILTERS
        result = await self.ai_service.generate_response_with_state(
            current_state=agent_state.state,
            user_message=content,
            history=history,
        )

        is_new_topic = result["new_conversation"]
        agent_state.state = result["state"]
        ai_content = result["response"]

        # SAVE UPDATED STATE
        await self.ai_repo.save_agent_state(agent_state)

        logger.info(
            "Agent state saved: conversation_id=%d state=%s",
            conversation_id,
            agent_state.state,
        )

        if is_new_topic:
            logger.info(
                "New topic detected: conversation_id=%d",
                conversation_id,
            )

        products = []

        # ONLY SEARCH WHEN THE LLM DECIDED A PRODUCT SEARCH IS NEEDED
        if result["search"]:
            search_query = self.ai_service.merge_message_with_state(
                agent_state.state,
                content,
            )

            try:
                products = await self.search_use_case.execute(
                    query=search_query,
                    user_id=user_id,
                    session_id=f"conversation-{conversation_id}",
                )

                products = [
                    product for product in products if product.is_active
                ][:10]

            except Exception:
                logger.exception(
                    "Product search failed: conversation_id=%d query=%s",
                    conversation_id,
                    search_query,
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
            "AI message saved: message_id=%d, conversation_id=%d, products=%d",
            saved_ai_message.id,
            conversation_id,
            len(products),
        )

        return SendMessageResult(
            message=saved_ai_message,
            products=products,
        )
