import json
from unittest.mock import AsyncMock

import pytest

from ai.application.use_cases.create_conversation import CreateConversationUseCase
from ai.application.use_cases.delete_conversation import DeleteConversationUseCase
from ai.application.use_cases.get_conversation import GetConversationUseCase
from ai.application.use_cases.get_conversation_messages import GetConversationMessagesUseCase
from ai.application.use_cases.get_conversations import GetConversationsUseCase
from ai.application.use_cases.send_message import SendMessageUseCase
from ai.domain.services.ai_services import AIServices
from ai.infrastructure.repositories.ai_repo_impl import AIRepository
from catalog.domain.entities.product import Product


def make_product(product_id=1):
    return Product(
        id=product_id,
        name="Lenovo IdeaPad",
        description="A laptop",
        price=800.0,
        stock=5,
        category_id=1,
        image_url=None,
        is_active=True,
    )


# ---------------------------------------------------------
# USER CONVERSATION FULL FLOW
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_user_conversation_full_flow_integration(db_session):
    repo = AIRepository(db_session)
    ollama = AsyncMock()
    ai_service = AIServices(ollama)
    search_use_case = AsyncMock()

    create_uc = CreateConversationUseCase(repo)
    send_uc = SendMessageUseCase(
        ai_repo=repo,
        ollama_client=ollama,
        ai_services=ai_service,
        search_use_case=search_use_case,
    )
    get_uc = GetConversationUseCase(repo)
    list_uc = GetConversationsUseCase(repo)
    messages_uc = GetConversationMessagesUseCase(repo)
    delete_uc = DeleteConversationUseCase(repo)

    conversation = await create_uc.execute(
        user_id=7,
        title="Laptop shopping",
    )

    assert conversation.id is not None
    assert conversation.user_id == 7
    assert conversation.title == "Laptop shopping"

    product = make_product()
    search_use_case.execute.return_value = [product]

    ollama.chat.return_value = json.dumps({
        "new_conversation": False,
        "search": True,
        "state": {
            "intent": "product_search",
            "category": "laptop",
            "brand": "lenovo",
            "budget": 1000,
        },
        "response": "ignored by service",
    })

    result = await send_uc.execute(
        conversation.id,
        user_id=7,
        content="I need a lenovo laptop under 1000",
    )

    assert result.message.role == "assistant"
    assert result.message.content == (
        "OK, I'll search for laptops from lenovo under 1000."
    )
    assert result.products == [product]

    search_use_case.execute.assert_awaited_once()
    search_kwargs = search_use_case.execute.await_args.kwargs
    assert "lenovo" in search_kwargs["query"]
    assert "laptop" in search_kwargs["query"]
    assert search_kwargs["user_id"] == 7
    assert search_kwargs["session_id"] == f"conversation-{conversation.id}"

    # Conversation is persisted and retrievable by its owner.
    fetched = await get_uc.execute(conversation.id, user_id=7)
    assert fetched.id == conversation.id
    assert fetched.title == "Laptop shopping"

    # It appears in the owner list only.
    assert [
        item.id for item in await list_uc.execute(user_id=7)
    ] == [conversation.id]
    assert await list_uc.execute(user_id=8) == []

    # Both messages were persisted in order.
    messages = await messages_uc.execute(conversation.id, user_id=7)
    assert [
        (message.role, message.content)
        for message in messages
    ] == [
        ("user", "I need a lenovo laptop under 1000"),
        (
            "assistant",
            "OK, I'll search for laptops from lenovo under 1000.",
        ),
    ]

    # Agent state was persisted by the repository.
    agent_state = await repo.get_agent_state(conversation.id)
    assert agent_state is not None
    assert agent_state.state == {
        "intent": "product_search",
        "category": "laptop",
        "brand": "lenovo",
        "budget": 1000,
    }

    # Another user cannot access or delete the conversation.
    with pytest.raises(ValueError, match="do not have permission"):
        await get_uc.execute(conversation.id, user_id=8)

    with pytest.raises(ValueError, match="do not have permission"):
        await messages_uc.execute(conversation.id, user_id=8)

    with pytest.raises(ValueError, match="do not have permission"):
        await delete_uc.execute(conversation.id, user_id=8)

    # Owner deletes the conversation.
    await delete_uc.execute(conversation.id, user_id=7)

    with pytest.raises(ValueError, match="Conversation not found"):
        await get_uc.execute(conversation.id, user_id=7)


# ---------------------------------------------------------
# ANONYMOUS CONVERSATION FULL FLOW
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_anonymous_conversation_full_flow_integration(db_session):
    repo = AIRepository(db_session)
    ollama = AsyncMock()
    ai_service = AIServices(ollama)
    search_use_case = AsyncMock()

    create_uc = CreateConversationUseCase(repo)
    send_uc = SendMessageUseCase(
        ai_repo=repo,
        ollama_client=ollama,
        ai_services=ai_service,
        search_use_case=search_use_case,
    )
    get_uc = GetConversationUseCase(repo)
    list_uc = GetConversationsUseCase(repo)
    messages_uc = GetConversationMessagesUseCase(repo)
    delete_uc = DeleteConversationUseCase(repo)

    conversation = await create_uc.execute(anonymous_session_id="guest-session")

    assert conversation.id is not None
    assert conversation.user_id is None
    assert conversation.anonymous_session_id == "guest-session"

    ollama.chat.return_value = json.dumps({
        "new_conversation": False,
        "search": False,
        "state": {},
        "response": "Hello! How can I help you today?",
    })

    result = await send_uc.execute(
        conversation.id,
        anonymous_session_id="guest-session",
        content="hello",
    )

    assert result.message.role == "assistant"
    assert result.message.content == "Hello! How can I help you today?"
    assert result.products == []
    search_use_case.execute.assert_not_awaited()

    assert [
        item.id
        for item in await list_uc.execute(
            anonymous_session_id="guest-session"
        )
    ] == [conversation.id]
    assert await list_uc.execute(user_id=1) == []
    assert await list_uc.execute(anonymous_session_id="other-session") == []

    messages = await messages_uc.execute(
        conversation.id,
        anonymous_session_id="guest-session",
    )
    assert [
        (message.role, message.content)
        for message in messages
    ] == [
        ("user", "hello"),
        ("assistant", "Hello! How can I help you today?"),
    ]

    agent_state = await repo.get_agent_state(conversation.id)
    assert agent_state is not None
    assert agent_state.state == {}

    with pytest.raises(ValueError, match="do not have permission"):
        await get_uc.execute(
            conversation.id,
            anonymous_session_id="other-session",
        )

    with pytest.raises(ValueError, match="do not have permission"):
        await send_uc.execute(
            conversation.id,
            anonymous_session_id="other-session",
            content="hello again",
        )

    await delete_uc.execute(
        conversation.id,
        anonymous_session_id="guest-session",
    )

    with pytest.raises(ValueError, match="Conversation not found"):
        await get_uc.execute(
            conversation.id,
            anonymous_session_id="guest-session",
        )


# ---------------------------------------------------------
# STATE REFINEMENT ACROSS MULTIPLE MESSAGES
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_send_message_persists_conversation_state_between_messages(db_session):
    repo = AIRepository(db_session)
    ollama = AsyncMock()
    ai_service = AIServices(ollama)
    search_use_case = AsyncMock()

    create_uc = CreateConversationUseCase(repo)
    send_uc = SendMessageUseCase(
        ai_repo=repo,
        ollama_client=ollama,
        ai_services=ai_service,
        search_use_case=search_use_case,
    )
    messages_uc = GetConversationMessagesUseCase(repo)

    conversation = await create_uc.execute(user_id=1)
    product = make_product()
    search_use_case.execute.return_value = [product]

    ollama.chat.side_effect = [
        json.dumps({
            "new_conversation": False,
            "search": True,
            "state": {
                "intent": "product_search",
                "category": "laptop",
            },
            "response": "ignored",
        }),
        json.dumps({
            "new_conversation": False,
            "search": True,
            "state": {
                "intent": "product_search",
                "category": "laptop",
                "requirements": {
                    "ram": 16,
                },
            },
            "response": "ignored",
        }),
    ]

    first_result = await send_uc.execute(
        conversation.id,
        user_id=1,
        content="I need a laptop",
    )

    assert first_result.message.content == "OK, I'll search for laptops."

    state_after_first = await repo.get_agent_state(conversation.id)
    assert state_after_first is not None
    assert state_after_first.state == {
        "intent": "product_search",
        "category": "laptop",
    }

    second_result = await send_uc.execute(
        conversation.id,
        user_id=1,
        content="with 16 gb ram",
    )

    assert second_result.products == [product]

    state_after_second = await repo.get_agent_state(conversation.id)
    assert state_after_second is not None
    assert state_after_second.state == {
        "intent": "product_search",
        "category": "laptop",
        "requirements": {
            "ram": 16,
        },
    }

    # The second LLM call received the persisted state and chat history.
    second_call_messages = ollama.chat.await_args_list[1].kwargs["messages"]
    system_prompt = second_call_messages[0]["content"]
    assert "product_search" in system_prompt
    assert "laptop" in system_prompt
    assert second_call_messages[1] == {
        "role": "user",
        "content": "I need a laptop",
    }
    assert second_call_messages[2]["role"] == "assistant"
    assert second_call_messages[-1] == {
        "role": "user",
        "content": "with 16 gb ram",
    }

    assert search_use_case.execute.await_count == 2

    messages = await messages_uc.execute(conversation.id, user_id=1)

    assert [message.role for message in messages] == [
        "user",
        "assistant",
        "user",
        "assistant",
    ]
    assert [message.content for message in messages] == [
        "I need a laptop",
        "OK, I'll search for laptops.",
        "with 16 gb ram",
        "OK, I'll search for laptops with 16 ram.",
    ]
