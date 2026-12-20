import json
from unittest.mock import AsyncMock, MagicMock

import pytest

from ai.domain.services.ai_services import AIServices
from core.config.settings import settings


# ---------------------------------------------------------
# MERGE MESSAGE WITH STATE
# ---------------------------------------------------------
def test_merge_message_with_state_full():
    state = {
        "product": "laptop",
        "category": "electronics",
        "brand": "lenovo",
        "budget": 1000,
    }

    result = AIServices.merge_message_with_state(state, "fast")

    assert result == "fast laptop electronics lenovo"


def test_merge_message_with_state_ignores_blank_and_invalid_values():
    state = {
        "product": "  ",
        "category": 123,
        "brand": "lenovo",
    }

    result = AIServices.merge_message_with_state(state, "fast")

    assert result == "fast lenovo"


def test_merge_message_with_state_empty_state():
    assert AIServices.merge_message_with_state({}, "hello") == "hello"
    assert AIServices.merge_message_with_state(None, "hello") == "hello"


# ---------------------------------------------------------
# SANITIZE STATE
# ---------------------------------------------------------
def test_sanitize_state_keeps_stated_values():
    state = {
        "intent": "product_search",
        "category": "laptop",
        "budget": 1000,
        "brand": "lenovo",
        "requirements": {
            "color": "black",
            "ram": 16,
        },
    }
    message = "I need a black lenovo laptop under 1000 with 16 gb ram"

    result = AIServices._sanitize_state(state, message, {})

    assert result == {
        "intent": "product_search",
        "category": "laptop",
        "budget": 1000,
        "brand": "lenovo",
        "requirements": {
            "color": "black",
            "ram": 16,
        },
    }


def test_sanitize_state_drops_invented_values():
    state = {
        "intent": "product_search",
        "category": "phone",
        "budget": 500,
        "brand": "apple",
        "requirements": {
            "color": "red",
        },
    }

    result = AIServices._sanitize_state(state, "I need a laptop", {})

    assert result == {"intent": "product_search"}


def test_sanitize_state_keeps_values_from_current_state():
    current_state = {
        "category": "laptop",
        "brand": "lenovo",
    }
    state = {
        "intent": "product_search",
        "category": "laptop",
        "brand": "lenovo",
        "requirements": {
            "color": "black",
        },
    }

    result = AIServices._sanitize_state(
        state,
        "show me cheaper ones",
        current_state,
    )

    assert result == {
        "intent": "product_search",
        "category": "laptop",
        "brand": "lenovo",
    }


def test_sanitize_state_converts_budget_string_to_number():
    state = {
        "intent": "product_search",
        "category": "laptop",
        "budget": "800",
    }

    result = AIServices._sanitize_state(
        state,
        "laptop under 800",
        {},
    )

    assert result == {
        "intent": "product_search",
        "category": "laptop",
        "budget": 800,
    }


def test_sanitize_state_drops_invalid_budget_string():
    state = {
        "intent": "product_search",
        "budget": "cheap",
    }

    result = AIServices._sanitize_state(state, "laptop", {})

    assert result == {"intent": "product_search"}


def test_sanitize_state_allows_does_not_matter_feature():
    state = {
        "intent": "product_search",
        "requirements": {
            "color": None,
        },
    }

    result = AIServices._sanitize_state(
        state,
        "color doesn't matter",
        {},
    )

    assert result == {
        "intent": "product_search",
        "requirements": {
            "color": None,
        },
    }


def test_sanitize_state_moves_top_level_features_into_requirements():
    state = {
        "intent": "product_search",
        "category": "laptop",
        "gaming": True,
    }

    result = AIServices._sanitize_state(
        state,
        "I want a gaming laptop",
        {},
    )

    assert result == {
        "intent": "product_search",
        "category": "laptop",
        "requirements": {
            "gaming": True,
        },
    }


def test_sanitize_state_ignores_reserved_requirement_keys():
    state = {
        "intent": "product_search",
        "requirements": {
            "search": True,
            "type": "laptop",
            "color": "black",
        },
    }

    result = AIServices._sanitize_state(
        state,
        "black",
        {},
    )

    assert result == {
        "intent": "product_search",
        "requirements": {
            "color": "black",
        },
    }


def test_sanitize_state_drops_non_search_intent():
    state = {
        "intent": "chit_chat",
        "category": "laptop",
    }

    result = AIServices._sanitize_state(state, "laptop", {})

    assert result == {"category": "laptop"}


# ---------------------------------------------------------
# GENERATE RESPONSE WITH STATE
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_generate_response_with_state_search():
    ollama = AsyncMock()
    ollama.chat.return_value = json.dumps({
        "new_conversation": False,
        "search": True,
        "state": {
            "intent": "product_search",
            "category": "laptop",
            "budget": 1000,
            "brand": "lenovo",
            "requirements": {
                "color": "black",
            },
        },
        "response": "I will ignore this reply",
    })

    service = AIServices(ollama)

    result = await service.generate_response_with_state(
        current_state={},
        user_message="I need a black lenovo laptop under 1000",
        history=[{"role": "user", "content": "hello"}],
    )

    assert result == {
        "new_conversation": False,
        "search": True,
        "state": {
            "intent": "product_search",
            "category": "laptop",
            "budget": 1000,
            "brand": "lenovo",
            "requirements": {
                "color": "black",
            },
        },
        "response": (
            "OK, I'll search for laptops from lenovo "
            "under 1000 with black color."
        ),
    }

    ollama.chat.assert_awaited_once()
    kwargs = ollama.chat.await_args.kwargs
    assert kwargs["model"] == settings.CHAT_RESPONSE_MODEL
    assert kwargs["format"] == "json"
    assert kwargs["num_predict"] == 350
    assert kwargs["messages"][-1] == {
        "role": "user",
        "content": "I need a black lenovo laptop under 1000",
    }
    assert {"role": "user", "content": "hello"} in kwargs["messages"]


@pytest.mark.asyncio
async def test_generate_response_with_state_no_search():
    ollama = AsyncMock()
    ollama.chat.return_value = json.dumps({
        "new_conversation": False,
        "search": False,
        "state": {},
        "response": "Hello! How can I help you today?",
    })

    service = AIServices(ollama)

    result = await service.generate_response_with_state(
        current_state={},
        user_message="hello",
        history=[],
    )

    assert result == {
        "new_conversation": False,
        "search": False,
        "state": {},
        "response": "Hello! How can I help you today?",
    }


@pytest.mark.asyncio
async def test_generate_response_with_state_non_product_message_preserves_state():
    ollama = AsyncMock()
    ollama.chat.return_value = json.dumps({
        "new_conversation": False,
        "search": False,
        "state": {},
        "response": "You're welcome!",
    })

    current_state = {
        "intent": "product_search",
        "category": "laptop",
    }

    service = AIServices(ollama)

    result = await service.generate_response_with_state(
        current_state=current_state,
        user_message="thanks",
        history=[],
    )

    assert result["search"] is False
    assert result["state"] == current_state
    assert result["response"] == "You're welcome!"


@pytest.mark.asyncio
async def test_generate_response_with_state_new_product_task_resets_state():
    ollama = AsyncMock()
    ollama.chat.return_value = json.dumps({
        "new_conversation": True,
        "search": True,
        "state": {
            "intent": "product_search",
            "category": "headphones",
            "requirements": {
                "color": "black",
            },
        },
        "response": "ignored",
    })

    service = AIServices(ollama)

    result = await service.generate_response_with_state(
        current_state={
            "intent": "product_search",
            "category": "laptop",
            "requirements": {
                "color": "black",
            },
        },
        user_message="show me headphones",
        history=[],
    )

    assert result["new_conversation"] is True
    assert result["search"] is True
    assert result["state"] == {
        "intent": "product_search",
        "category": "headphones",
    }
    assert result["response"] == "OK, I'll search for headphones."


@pytest.mark.asyncio
async def test_generate_response_with_state_switching_category_drops_old_requirements():
    ollama = AsyncMock()
    ollama.chat.return_value = json.dumps({
        "new_conversation": False,
        "search": True,
        "state": {
            "intent": "product_search",
            "category": "headphones",
            "requirements": {
                "color": "black",
            },
        },
        "response": "ignored",
    })

    service = AIServices(ollama)

    result = await service.generate_response_with_state(
        current_state={
            "intent": "product_search",
            "category": "laptop",
            "requirements": {
                "color": "black",
            },
        },
        user_message="show me headphones",
        history=[],
    )

    assert result["state"] == {
        "intent": "product_search",
        "category": "headphones",
    }
    assert result["response"] == "OK, I'll search for headphones."


@pytest.mark.asyncio
async def test_generate_response_with_state_invalid_json_fallback():
    ollama = AsyncMock()
    ollama.chat.return_value = "not valid json"

    service = AIServices(ollama)
    current_state = {"category": "laptop"}

    result = await service.generate_response_with_state(
        current_state=current_state,
        user_message="find something",
        history=[],
    )

    assert result == {
        "new_conversation": False,
        "search": False,
        "state": current_state,
        "response": (
            "I'm here to help with your shopping questions. "
            "What are you looking for?"
        ),
    }


@pytest.mark.asyncio
async def test_generate_response_with_state_invalid_search_type_fallback():
    ollama = AsyncMock()
    ollama.chat.return_value = json.dumps({
        "new_conversation": False,
        "search": "yes",
        "state": {},
        "response": "Hello",
    })

    service = AIServices(ollama)

    result = await service.generate_response_with_state(
        current_state={},
        user_message="hello",
        history=[],
    )

    assert result["search"] is False
    assert result["state"] == {}
    assert result["response"].startswith("I'm here to help")


@pytest.mark.asyncio
async def test_generate_response_with_state_empty_response_fallback():
    ollama = AsyncMock()
    ollama.chat.return_value = json.dumps({
        "new_conversation": False,
        "search": False,
        "state": {},
        "response": "   ",
    })

    service = AIServices(ollama)

    result = await service.generate_response_with_state(
        current_state={},
        user_message="hello",
        history=[],
    )

    assert result["search"] is False
    assert result["response"].startswith("I'm here to help")
