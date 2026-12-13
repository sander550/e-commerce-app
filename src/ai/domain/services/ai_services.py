import json
import logging
import re

from core.config.settings import settings
from core.infrastructure.ollama import OllamaClient

logger = logging.getLogger(__name__)


class AIServices:

    def __init__(self, ollama_client: OllamaClient):
        self.ollama_client = ollama_client

    @staticmethod
    def merge_message_with_state(state: dict, message: str) -> str:
        parts = [message]

        if isinstance(state, dict):
            for key in ("product", "category", "brand"):
                value = state.get(key)
                if isinstance(value, str) and value.strip():
                    parts.append(value.strip())

        return " ".join(parts).strip()

    @staticmethod
    def _sanitize_state(
        state: dict,
        user_message: str,
        current_state: dict,
    ) -> dict:
        """Drop state values the user never actually stated."""
        previous = json.dumps(current_state, ensure_ascii=False)
        words = set(
            re.findall(
                r"[a-z0-9]+",
                f"{user_message} {previous}".lower(),
            )
        )
        stems = {
            word[:-1] if word.endswith("s") and len(word) > 3 else word
            for word in words
        }
        numbers = {
            float(number)
            for number in re.findall(
                r"\d+(?:\.\d+)?",
                f"{user_message} {previous}",
            )
        }

        def stated(value) -> bool:
            if isinstance(value, bool) or value is None:
                return False
            if isinstance(value, (int, float)):
                return float(value) in numbers
            if not isinstance(value, str):
                return False
            tokens = re.findall(r"[a-z0-9]+", value.lower())
            if not tokens:
                return False
            return all(
                (
                    token[:-1]
                    if token.endswith("s") and len(token) > 3
                    else token
                )
                in stems
                for token in tokens
            )

        def feature_stated(key: str, value) -> bool:
            if isinstance(value, bool):
                return stated(key)
            if value is None:
                text = user_message.lower()
                return stated(key) and any(
                    phrase in text
                    for phrase in (
                        "doesn't matter",
                        "does not matter",
                        "don't care",
                        "no preference",
                    )
                )
            return stated(value)

        ignored_keys = {
            "type",
            "category",
            "product",
            "intent",
            "search",
            "new_conversation",
            "response",
            "state",
        }
        clean = {}

        if state.get("intent") == "product_search":
            clean["intent"] = "product_search"

        category = state.get("category")
        if isinstance(category, str) and stated(category):
            clean["category"] = category.strip().lower()

        budget = state.get("budget")
        if isinstance(budget, str):
            match = re.fullmatch(r"\s*(\d+(?:\.\d+)?)\s*", budget)
            budget = float(match.group(1)) if match else None
            if isinstance(budget, float) and budget.is_integer():
                budget = int(budget)

        if (
            isinstance(budget, (int, float))
            and not isinstance(budget, bool)
            and stated(budget)
        ):
            clean["budget"] = budget

        brand = state.get("brand")
        if isinstance(brand, str) and stated(brand):
            clean["brand"] = brand.strip()

        features = {}

        requirements = state.get("requirements")
        if isinstance(requirements, dict):
            features.update(
                {
                    key: value
                    for key, value in requirements.items()
                    if isinstance(key, str)
                    and key.lower() not in ignored_keys
                    and feature_stated(key, value)
                }
            )

        # Some models put features at the top level instead of under
        # "requirements"; move those into requirements as well.
        known_keys = {
            "intent",
            "category",
            "budget",
            "brand",
            "product",
            "requirements",
        }
        for key, value in state.items():
            if (
                isinstance(key, str)
                and key not in known_keys
                and key.lower() not in ignored_keys
                and feature_stated(key, value)
            ):
                features[key] = value

        if features:
            clean["requirements"] = features

        return clean

    async def generate_response_with_state(
        self,
        current_state: dict,
        user_message: str,
        history: list[dict],
    ) -> dict:
        """
        Single LLM call that:
        1. Decides whether a product search is needed.
        2. Determines if new topic.
        3. Updates/empties the state.
        4. Replies with the filters to search, or a normal answer.
        """
        system_prompt = f"""
You manage the conversation state of an e-commerce shopping assistant.

Current conversation state:
{json.dumps(current_state, ensure_ascii=False)}

YOUR TASK:

1. Decide whether the latest user message should trigger a product search.
2. Update the state with every product preference the user states.
3. Write the assistant reply.

SEARCH DECISION:

- Set "search": true when the user asks to find, show, browse,
  compare, or refine products.
- Also set "search": true when the user adds or changes a preference
  for the current shopping task (color, feature, brand, budget, size,
  etc.), even if they do not repeat "find" or "show".
- A request for a product type, like "I need a laptop" or
  "show me headphones", is a search.
- A message that only adds a color, feature, brand or budget is a
  refinement and is also a search when it continues the current task.
- Set "search": false for greetings, small talk, thanks, order status,
  account questions, general questions, or anything that is not about
  products.
- When "search" is false, respond normally and do NOT mention searching.

STATE RULES:

- Include ONLY what the user actually said or what is already present
  in the current state. Never invent a category, brand, budget or intent.
- When "search" is true, the state MUST keep the user's filters:
  - "intent": "product_search"
  - "category": the product type in singular lowercase
    (e.g. "phone", "laptop", "headphones")
  - "budget": a number ONLY when the user explicitly says that number.
    Never reuse a number from these instructions. Omit the field for
    vague words like "cheap" or "affordable".
  - "brand": only when the user names one
  - "requirements": an object of explicit features only
    (only features the user actually named)
  - Omit any field the user did not mention.
- EVIDENCE CHECK before returning:
  * category must be a product word the user actually said.
  * budget must be a number the user actually said. If the user only
    said "cheap", leave budget out. Never guess a number.
  * brand must be a brand the user actually said.
  * requirements must contain only features the user actually said.
    Do not add color, size or other features that were not mentioned.
  * Do not add nulls or empty strings unless the user explicitly said
    that something does not matter.
- If the user states no product preferences, keep the current state
  unchanged (or use {{}} when there is no previous state).
- If the message continues the current shopping task, preserve relevant
  fields and update only what the user changed or added.
- A message that only adds a preference still continues the task:
  "make it black" or "with RGB" must keep the existing product and add
  the new requirement. This is a refinement, so set "search": true.
- A word about a product feature does not change the category unless
  the user clearly asks for another product.
- If it starts a completely unrelated task, set new_conversation true
  and replace the state with the new task's state. If that new task is
  not about products, use {{}}.
- Store yes/no features as true or false, and "doesn't matter" as null.
  Only do this for features the user explicitly mentions.

STRUCTURAL EXAMPLE (only include values the user actually said):

user: "hello"
{{
    "new_conversation": false,
    "search": false,
    "state": {{}},
    "response": "Hello! How can I help you today?"
}}

RESPONSE RULES:

- If "search" is true: start with "OK, I'll search for ..." and name
  ONLY the filters that are present in the state you return.
- If a field is missing from the state, do not mention it in the reply.
- Never invent features, colors, brands or prices.
- If "search" is false: reply normally and naturally to the user.
- Keep the response short.

Return ONLY valid JSON with exactly these keys:

{{
    "new_conversation": false,
    "search": false,
    "state": {{}},
    "response": "Your reply here"
}}
"""

        messages = [
            {"role": "system", "content": system_prompt},
            *history,
            {"role": "user", "content": user_message},
        ]

        response = await self.ollama_client.chat(
            model=settings.CHAT_RESPONSE_MODEL,
            messages=messages,
            num_predict=350,
            format="json",
        )

        try:
            result = json.loads(response)

            new_conversation = result.get("new_conversation", False)
            search = result.get("search", False)
            state = result.get("state", {})
            ai_response = result.get("response", "")

            if not isinstance(new_conversation, bool):
                raise ValueError("Invalid new_conversation value")

            if not isinstance(search, bool):
                raise ValueError("search must be a boolean")

            if not isinstance(state, dict):
                raise ValueError("State must be a JSON object")

            if not isinstance(ai_response, str) or not ai_response.strip():
                raise ValueError("Response must be a non-empty string")

            # Accept only values backed by the message or the old state.
            # A new non-product task (e.g. "hello") must not wipe the
            # current shopping filters; only a new product search resets.
            resets_state = new_conversation and search
            base_state = {} if resets_state else current_state
            state = self._sanitize_state(
                state,
                user_message,
                base_state,
            )

            # Switching product type starts a new set of requirements.
            previous_category = current_state.get("category")
            new_category = state.get("category")
            if (
                not new_conversation
                and isinstance(previous_category, str)
                and isinstance(new_category, str)
                and previous_category.lower().rstrip("s")
                != new_category.lower().rstrip("s")
            ):
                state = self._sanitize_state(
                    state,
                    user_message,
                    {},
                )

            # A non-product message must not wipe the current shopping task.
            if not search and not state:
                state = base_state

            # Build search confirmations from the validated state so the
            # reply cannot mention filters that were not saved.
            if search:
                category = state.get("category")
                if isinstance(category, str) and category:
                    product = category if category.endswith("s") else f"{category}s"
                else:
                    product = "products"

                details = []

                brand = state.get("brand")
                if isinstance(brand, str) and brand.strip():
                    details.append(f"from {brand.strip()}")

                budget = state.get("budget")
                if isinstance(budget, (int, float)) and not isinstance(budget, bool):
                    details.append(f"under {budget}")

                requirements = state.get("requirements")
                if isinstance(requirements, dict):
                    features = []
                    for key, value in requirements.items():
                        key = str(key).replace("_", " ")
                        if isinstance(value, bool):
                            features.append(key if value else f"no {key}")
                        elif isinstance(value, (str, int, float)) and value is not None:
                            features.append(f"{value} {key}")
                    if features:
                        details.append("with " + " and ".join(features))

                ai_response = (
                    f"OK, I'll search for {product}"
                    + (f" {' '.join(details)}" if details else "")
                    + "."
                )

            return {
                "new_conversation": new_conversation,
                "search": search,
                "state": state,
                "response": ai_response.strip(),
            }

        except (json.JSONDecodeError, KeyError, TypeError, ValueError):
            logger.exception("Failed to update state and generate response")

            return {
                "new_conversation": False,
                "search": False,
                "state": current_state,
                "response": "I'm here to help with your shopping questions. What are you looking for?",
            }
