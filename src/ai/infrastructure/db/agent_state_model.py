from datetime import datetime
from typing import Any, TYPE_CHECKING

from sqlalchemy import ForeignKey, DateTime, JSON, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from core.infrastructure.database import Base

if TYPE_CHECKING:
    from ai.infrastructure.db.conversation_model import ConversationModel

class AgentStateModel(Base):
    __tablename__ = "ai_agent_states"

    conversation_id: Mapped[int] = mapped_column(ForeignKey("ai_conversations.id"), primary_key=True)
    state: Mapped[dict[str, Any]] = mapped_column(
        JSON().with_variant(JSONB(), "postgresql"),
        nullable=False,
        default=dict,
    )
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    conversation: Mapped["ConversationModel"] = relationship(back_populates="agent_state")