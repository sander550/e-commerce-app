from datetime import datetime
from dataclasses import dataclass, field


@dataclass
class Conversation:
    id: int | None = None
    user_id: int | None = None
    anonymous_session_id: str | None = None
    title: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None