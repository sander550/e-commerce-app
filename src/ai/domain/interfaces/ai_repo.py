from abc import ABC, abstractmethod
from typing import Optional

from ai.domain.entities.conversation import Conversation
from ai.domain.entities.message import Message
from ai.domain.entities.agent_state import AgentState


class IAIRepository(ABC):

    @abstractmethod
    async def create_conversation(self, conversation: Conversation) -> Conversation:
        pass

    @abstractmethod
    async def get_conversation(self, conversation_id: int) -> Optional[Conversation]:
        pass

    @abstractmethod
    async def get_conversations_by_user(self, user_id: int) -> list[Conversation]:
        pass

    @abstractmethod
    async def get_conversations_by_anonymous_session(self, anonymous_session_id: str) -> list[Conversation]:
        pass

    @abstractmethod
    async def delete_conversation(self, conversation_id: int) -> None:
        pass

    @abstractmethod
    async def add_message(self, message: Message) -> Message:
        pass

    @abstractmethod
    async def get_messages(self, conversation_id: int) -> list[Message]:
        pass

    @abstractmethod
    async def get_agent_state(self, conversation_id: int) -> Optional[AgentState]:
        pass

    @abstractmethod
    async def save_agent_state(self, state: AgentState) -> AgentState:
        pass

    @abstractmethod
    async def create_agent_state(self, state: AgentState) -> AgentState:
        pass