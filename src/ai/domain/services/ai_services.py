import json
import logging

from core.config.settings import settings
from core.infrastructure.ollama import OllamaClient

logger = logging.getLogger(__name__)


class AIServices:

    def __init__(self, ollama_client: OllamaClient):
        self.ollama_client = ollama_client

    async def generate_response_with_state(
        self,
        current_state: dict,
        user_message: str,
        history: list[dict],
    ) -> dict:
        """
        Single LLM call that:
        1. Determines if new topic
        2. Updates/empties state accordingly
        3. Generates the assistant response
        """
        system_prompt = f"""
You are a helpful e-commerce assistant that also manages conversation state.

Current conversation state:
{json.dumps(current_state, ensure_ascii=False)}

Your task:
1. Determine if the user's latest message continues the current topic or starts a new one.
   - Continue if refining/changing preferences within same task.
   - New topic if completely unrelated.
2. Update the state accordingly:
   - If continuing: preserve relevant info, update with latest message.
   - If new topic: return empty state {{}}.
3. Generate a helpful response using the (updated) state and conversation history.

Return ONLY valid JSON with this exact structure:
{{
    "new_conversation": false,
    "state": {{"intent": "product_search", "category": "laptop", "budget": 1000}},
    "response": "Your helpful response here..."
}}
"""

        # Build messages: system + history + current user message
        messages = [
            {"role": "system", "content": system_prompt},
            *history,
            {"role": "user", "content": user_message},
        ]

        response = await self.ollama_client.chat(
            model=settings.CHAT_RESPONSE_MODEL,
            messages=messages,
            format="json",
        )

        try:
            result = json.loads(response)

            new_conversation = result.get("new_conversation", False)
            state = result.get("state", {})
            ai_response = result.get("response", "")

            if not isinstance(new_conversation, bool):
                raise ValueError("Invalid new_conversation value")

            if not isinstance(state, dict):
                raise ValueError("State must be a JSON object")

            if not isinstance(ai_response, str):
                raise ValueError("Response must be a string")

            if new_conversation:
                state = {}

            return {
                "new_conversation": new_conversation,
                "state": state,
                "response": ai_response,
            }

        except (json.JSONDecodeError, KeyError, TypeError, ValueError) as e:
            logger.exception("Failed to generate response with state")

            # Fallback: try to generate response without state management
            fallback_response = await self.ollama_client.chat(
                model=settings.CHAT_RESPONSE_MODEL,
                messages=[
                    {"role": "system", "content": "You are a helpful e-commerce assistant."},
                    *history,
                    {"role": "user", "content": user_message},
                ],
            )

            return {
                "new_conversation": False,
                "state": current_state,
                "response": fallback_response,
            }
