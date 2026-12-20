from datetime import datetime
from dataclasses import dataclass

from catalog.domain.entities.product import Product

@dataclass
class Message:
    id: int | None = None
    conversation_id: int | None = None
    role: str = ""
    content: str = ""
    created_at: datetime | None = None


@dataclass
class SendMessageResult:
    message: Message
    products: list[Product]