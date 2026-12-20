from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ai.domain.entities.conversation import Conversation
from ai.domain.entities.message import Message
from ai.domain.entities.agent_state import AgentState

from ai.infrastructure.db.conversation_model import ConversationModel
from ai.infrastructure.db.message_model import MessageModel
from ai.infrastructure.db.agent_state_model import AgentStateModel

from ai.domain.interfaces.ai_repo import IAIRepository


class AIRepository(IAIRepository):

    def __init__(self, db: AsyncSession):
        self.db = db

    # ---------------------------------------------------------
    # INTERNAL MAPPERS
    # ---------------------------------------------------------

    def _conversation_to_domain(
        self,
        model: ConversationModel,
    ) -> Conversation:
        return Conversation(
            id=model.id,
            user_id=model.user_id,
            anonymous_session_id=model.anonymous_session_id,
            title=model.title,
            created_at=model.created_at,
            updated_at=model.updated_at,
        )

    def _message_to_domain(
        self,
        model: MessageModel,
    ) -> Message:
        return Message(
            id=model.id,
            conversation_id=model.conversation_id,
            role=model.role,
            content=model.content,
            created_at=model.created_at,
        )

    def _agent_state_to_domain(
        self,
        model: AgentStateModel,
    ) -> AgentState:
        return AgentState(
            conversation_id=model.conversation_id,
            state=model.state,
            updated_at=model.updated_at,
        )

    # ---------------------------------------------------------
    # CONVERSATIONS
    # ---------------------------------------------------------

    async def create_conversation(
        self,
        conversation: Conversation,
    ) -> Conversation:
        model = ConversationModel(
            user_id=conversation.user_id,
            anonymous_session_id=conversation.anonymous_session_id,
            title=conversation.title,
        )

        self.db.add(model)
        await self.db.flush()
        await self.db.commit()

        return self._conversation_to_domain(model)

    async def get_conversation(
        self,
        conversation_id: int,
    ) -> Optional[Conversation]:
        result = await self.db.execute(
            select(ConversationModel)
            .where(ConversationModel.id == conversation_id)
        )

        model = result.scalar_one_or_none()

        return self._conversation_to_domain(model) if model else None

    async def get_conversations_by_user(
        self,
        user_id: int,
    ) -> list[Conversation]:
        result = await self.db.execute(
            select(ConversationModel)
            .where(ConversationModel.user_id == user_id)
            .order_by(ConversationModel.updated_at.desc())
        )

        models = result.scalars().all()

        return [
            self._conversation_to_domain(model)
            for model in models
        ]

    async def get_conversations_by_anonymous_session(
        self,
        anonymous_session_id: str,
    ) -> list[Conversation]:
        result = await self.db.execute(
            select(ConversationModel)
            .where(ConversationModel.anonymous_session_id == anonymous_session_id)
            .order_by(ConversationModel.updated_at.desc())
        )

        models = result.scalars().all()

        return [
            self._conversation_to_domain(model)
            for model in models
        ]

    async def delete_conversation(
        self,
        conversation_id: int,
    ) -> None:
        result = await self.db.execute(
            select(ConversationModel)
            .where(ConversationModel.id == conversation_id)
        )

        model = result.scalar_one_or_none()

        if model:
            await self.db.delete(model)
            await self.db.commit()

    # ---------------------------------------------------------
    # MESSAGES
    # ---------------------------------------------------------

    async def add_message(
        self,
        message: Message,
    ) -> Message:
        model = MessageModel(
            conversation_id=message.conversation_id,
            role=message.role,
            content=message.content,
        )

        self.db.add(model)
        await self.db.flush()
        await self.db.commit()

        return self._message_to_domain(model)

    async def get_messages(
        self,
        conversation_id: int,
    ) -> list[Message]:
        result = await self.db.execute(
            select(MessageModel)
            .where(MessageModel.conversation_id == conversation_id)
            .order_by(MessageModel.created_at)
        )

        models = result.scalars().all()

        return [
            self._message_to_domain(model)
            for model in models
        ]

    # ---------------------------------------------------------
    # AGENT STATE
    # ---------------------------------------------------------

    async def get_agent_state(
        self,
        conversation_id: int,
    ) -> Optional[AgentState]:
        result = await self.db.execute(
            select(AgentStateModel)
            .where(
                AgentStateModel.conversation_id == conversation_id
            )
        )

        model = result.scalar_one_or_none()

        return self._agent_state_to_domain(model) if model else None

    async def save_agent_state(
        self,
        state: AgentState,
    ) -> AgentState:
        result = await self.db.execute(
            select(AgentStateModel)
            .where(
                AgentStateModel.conversation_id
                == state.conversation_id
            )
        )

        model = result.scalar_one_or_none()

        if model:
            model.state = state.state
        else:
            model = AgentStateModel(
                conversation_id=state.conversation_id,
                state=state.state,
            )

            self.db.add(model)

        await self.db.flush()
        await self.db.commit()
        await self.db.refresh(model)

        return self._agent_state_to_domain(model)

    async def create_agent_state(
            self,
            agent_state: AgentState,
    ) -> AgentState:
        model = AgentStateModel(
            conversation_id=agent_state.conversation_id,
            state=agent_state.state,
        )

        self.db.add(model)
        await self.db.commit()
        await self.db.refresh(model)

        return self._agent_state_to_domain(model)