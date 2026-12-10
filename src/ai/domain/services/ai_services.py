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
        You are an e-commerce assistant responsible for:
        1. Managing conversation state.
        2. Extracting product preferences.
        3. Responding to the user.

        Current conversation state:
        {json.dumps(current_state, ensure_ascii=False)}

        STATE MANAGEMENT RULES:

        1. Determine whether the user continues the current task
           or starts a completely unrelated task.

        2. If the user continues:
           - Preserve all existing relevant state.
           - Update fields when the user changes preferences.
           - Add newly mentioned preferences.
           - Never remove existing preferences unless the user
             explicitly changes or removes them.

        3. If the user starts a completely unrelated task:
           - Set new_conversation to true.
           - Reset the state to an empty object.

        4. Extract EVERY product requirement mentioned by the user,
           even if it is mentioned casually or indirectly.

        5. Recognize explicit boolean requirements:
           - "I need RGB" -> requirements.rgb = true
           - "I don't want RGB" -> requirements.rgb = false
           - "RGB doesn't matter" -> requirements.rgb = null

        6. Do not invent preferences the user has not mentioned.

        7. Do not confuse acknowledging a requirement with
           actually extracting it into the state.

        EXAMPLE:

        Current state:
        {{
            "intent": "product_search",
            "category": "laptop",
            "budget": 1000,
            "requirements": {{
                "rgb": null
            }}
        }}

        User message:
        "I need my laptop to have RGB"

        Expected updated state:
        {{
            "intent": "product_search",
            "category": "laptop",
            "budget": 1000,
            "requirements": {{
                "rgb": true
            }}
        }}

        Return ONLY valid JSON with this structure:

        {{
            "new_conversation": false,
            "state": {{
                "intent": "product_search",
                "category": "laptop",
                "budget": 1000,
                "requirements": {{
                    "rgb": true
                }}
            }},
            "response": "Your response here"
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
