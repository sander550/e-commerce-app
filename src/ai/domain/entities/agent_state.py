from dataclasses import dataclass, field
from typing import Any
from datetime import datetime


@dataclass
class AgentState:
    conversation_id: int
    state: dict[str, Any] = field(default_factory=dict)
    updated_at: datetime | None = None