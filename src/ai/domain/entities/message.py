from datetime import datetime
from dataclasses import dataclass


@dataclass
class Message:
    id: int | None = None
    conversation_id: int | None = None
    role: str = ""
    content: str = ""
    created_at: datetime | None = None