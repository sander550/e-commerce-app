import json
import logging

from core.config.settings import settings
from core.infrastructure.ollama import OllamaClient

logger = logging.getLogger(__name__)


class AIServices:

    def __init__(self, ollama_client: OllamaClient):
        self.ollama_client = ollama_client

    async def determine_conversation_context(
        self,
        current_state: dict,
        user_message: str,
    ) -> dict:

        system_prompt = """
You are a stateful conversation manager.

Your task is to determine whether the user's latest message
continues the current topic or starts a new topic.

If the message continues the current topic:
- Set "new_conversation" to false.
- Update the existing state with relevant information from
  the user's latest message.
- Preserve information that remains relevant.
- Update values when the user corrects or changes them.
- Do not invent information.

If the message starts an unrelated topic:
- Set "new_conversation" to true.
- Return an empty state: {}.
- Do not carry over information from the previous topic.

A change in product preference does not automatically mean
a new conversation if the user is still pursuing the same task.

If ambiguous, prefer continuing the existing topic.

Return ONLY valid JSON in this exact format:

{
    "new_conversation": false,
    "reason": "Brief explanation",
    "state": {
        "intent": "product_search",
        "category": "laptop",
        "budget": 1000
    }
}
"""

        user_prompt = f"""
CURRENT STATE:
{json.dumps(current_state, ensure_ascii=False)}

LATEST USER MESSAGE:
{user_message}

Determine whether this is a new topic and return the appropriate
updated state.
"""

        response = await self.ollama_client.chat(
            model=settings.CHAT_STATE_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        )

        try:
            result = json.loads(response)

            new_conversation = result["new_conversation"]
            state = result["state"]

            if not isinstance(new_conversation, bool):
                raise ValueError("Invalid new_conversation value")

            if not isinstance(state, dict):
                raise ValueError("State must be a JSON object")

            if new_conversation:
                state = {}

            return {
                "new_conversation": new_conversation,
                "reason": result.get("reason", ""),
                "state": state,
            }

        except (json.JSONDecodeError, KeyError, TypeError, ValueError):
            logger.exception("Failed to determine conversation context")

            return {
                "new_conversation": False,
                "reason": "Classification failed; preserving existing state.",
                "state": current_state,
            }