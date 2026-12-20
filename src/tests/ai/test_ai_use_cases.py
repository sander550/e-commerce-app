from unittest.mock import AsyncMock, MagicMock

import pytest

from ai.application.use_cases.create_conversation import CreateConversationUseCase
from ai.application.use_cases.delete_conversation import DeleteConversationUseCase
from ai.application.use_cases.get_conversation import GetConversationUseCase
from ai.application.use_cases.get_conversation_messages import GetConversationMessagesUseCase
from ai.application.use_cases.get_conversations import GetConversationsUseCase
from ai.application.use_cases.send_message import SendMessageUseCase
from ai.domain.entities.agent_state import AgentState
from ai.domain.entities.conversation import Conversation
from ai.domain.entities.message import Message
from catalog.domain.entities.product import Product


def make_conversation(**kwargs):
    defaults = {
        "id": 5,
        "user_id": 1,
        "anonymous_session_id": None,
        "title": "New conversation",
    }
    defaults.update(kwargs)
    return Conversation(**defaults)


def make_product(product_id=1, is_active=True):
    return Product(
        id=product_id,
        name=f"Product {product_id}",
        description="Test product",
        price=10.0,
        stock=5,
        category_id=1,
        image_url=None,
        is_active=is_active,
    )


def make_send_message_use_case():
    ai_repo = AsyncMock()
    ollama_client = AsyncMock()
    ai_service = MagicMock()
    ai_service.generate_response_with_state = AsyncMock()
    ai_service.merge_message_with_state = MagicMock(return_value="laptop lenovo")
    search_use_case = AsyncMock()

    use_case = SendMessageUseCase(
        ai_repo=ai_repo,
        ollama_client=ollama_client,
        ai_services=ai_service,
        search_use_case=search_use_case,
    )

    return use_case, ai_repo, ai_service, search_use_case


# ---------------------------------------------------------
# CREATE CONVERSATION
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_create_conversation_execute_default_title():
    repo = AsyncMock()
    repo.create_conversation.return_value = make_conversation(
        id=1,
        user_id=1,
        title="New conversation",
    )

    use_case = CreateConversationUseCase(repo)

    result = await use_case.execute(user_id=1)

    assert result.id == 1
    assert result.title == "New conversation"

    repo.create_conversation.assert_awaited_once()
    created = repo.create_conversation.await_args.args[0]
    assert created.user_id == 1
    assert created.anonymous_session_id is None
    assert created.title == "New conversation"


@pytest.mark.asyncio
async def test_create_conversation_execute_custom_title_and_anonymous():
    repo = AsyncMock()
    repo.create_conversation.return_value = make_conversation(
        id=2,
        user_id=None,
        anonymous_session_id="session-1",
        title="Guest chat",
    )

    use_case = CreateConversationUseCase(repo)

    result = await use_case.execute(
        anonymous_session_id="session-1",
        title="Guest chat",
    )

    assert result.id == 2
    assert result.anonymous_session_id == "session-1"
    assert result.title == "Guest chat"

    created = repo.create_conversation.await_args.args[0]
    assert created.user_id is None
    assert created.anonymous_session_id == "session-1"
    assert created.title == "Guest chat"


# ---------------------------------------------------------
# GET CONVERSATIONS
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_get_conversations_execute_user():
    repo = AsyncMock()
    conversation = make_conversation()
    repo.get_conversations_by_user.return_value = [conversation]

    use_case = GetConversationsUseCase(repo)

    result = await use_case.execute(user_id=1)

    assert result == [conversation]
    repo.get_conversations_by_user.assert_awaited_once_with(1)
    repo.get_conversations_by_anonymous_session.assert_not_awaited()


@pytest.mark.asyncio
async def test_get_conversations_execute_anonymous():
    repo = AsyncMock()
    conversation = make_conversation(
        user_id=None,
        anonymous_session_id="session-1",
    )
    repo.get_conversations_by_anonymous_session.return_value = [conversation]

    use_case = GetConversationsUseCase(repo)

    result = await use_case.execute(anonymous_session_id="session-1")

    assert result == [conversation]
    repo.get_conversations_by_anonymous_session.assert_awaited_once_with(
        "session-1"
    )
    repo.get_conversations_by_user.assert_not_awaited()


@pytest.mark.asyncio
async def test_get_conversations_execute_no_identity():
    repo = AsyncMock()

    use_case = GetConversationsUseCase(repo)

    assert await use_case.execute() == []
    repo.get_conversations_by_user.assert_not_awaited()
    repo.get_conversations_by_anonymous_session.assert_not_awaited()


# ---------------------------------------------------------
# GET CONVERSATION
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_get_conversation_execute_user_success():
    repo = AsyncMock()
    conversation = make_conversation()
    repo.get_conversation.return_value = conversation

    use_case = GetConversationUseCase(repo)

    result = await use_case.execute(5, user_id=1)

    assert result == conversation
    repo.get_conversation.assert_awaited_once_with(5)


@pytest.mark.asyncio
async def test_get_conversation_execute_anonymous_success():
    repo = AsyncMock()
    conversation = make_conversation(
        user_id=None,
        anonymous_session_id="session-1",
    )
    repo.get_conversation.return_value = conversation

    use_case = GetConversationUseCase(repo)

    result = await use_case.execute(
        5,
        anonymous_session_id="session-1",
    )

    assert result == conversation


@pytest.mark.asyncio
async def test_get_conversation_execute_not_found():
    repo = AsyncMock()
    repo.get_conversation.return_value = None

    use_case = GetConversationUseCase(repo)

    with pytest.raises(ValueError, match="Conversation not found"):
        await use_case.execute(5, user_id=1)


@pytest.mark.asyncio
async def test_get_conversation_execute_wrong_user():
    repo = AsyncMock()
    repo.get_conversation.return_value = make_conversation(user_id=2)

    use_case = GetConversationUseCase(repo)

    with pytest.raises(ValueError, match="do not have permission"):
        await use_case.execute(5, user_id=1)


@pytest.mark.asyncio
async def test_get_conversation_execute_wrong_anonymous_session():
    repo = AsyncMock()
    repo.get_conversation.return_value = make_conversation(
        user_id=None,
        anonymous_session_id="session-1",
    )

    use_case = GetConversationUseCase(repo)

    with pytest.raises(ValueError, match="do not have permission"):
        await use_case.execute(5, anonymous_session_id="session-2")


@pytest.mark.asyncio
async def test_get_conversation_execute_no_identity():
    repo = AsyncMock()
    repo.get_conversation.return_value = make_conversation()

    use_case = GetConversationUseCase(repo)

    with pytest.raises(ValueError, match="do not have permission"):
        await use_case.execute(5)


# ---------------------------------------------------------
# GET CONVERSATION MESSAGES
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_get_conversation_messages_execute_user_success():
    repo = AsyncMock()
    repo.get_conversation.return_value = make_conversation()
    messages = [
        Message(id=1, conversation_id=5, role="user", content="hello"),
        Message(id=2, conversation_id=5, role="assistant", content="hi"),
    ]
    repo.get_messages.return_value = messages

    use_case = GetConversationMessagesUseCase(repo)

    result = await use_case.execute(5, user_id=1)

    assert result == messages
    repo.get_messages.assert_awaited_once_with(5)


@pytest.mark.asyncio
async def test_get_conversation_messages_execute_anonymous_success():
    repo = AsyncMock()
    repo.get_conversation.return_value = make_conversation(
        user_id=None,
        anonymous_session_id="session-1",
    )
    repo.get_messages.return_value = []

    use_case = GetConversationMessagesUseCase(repo)

    result = await use_case.execute(
        5,
        anonymous_session_id="session-1",
    )

    assert result == []
    repo.get_messages.assert_awaited_once_with(5)


@pytest.mark.asyncio
async def test_get_conversation_messages_execute_not_found():
    repo = AsyncMock()
    repo.get_conversation.return_value = None

    use_case = GetConversationMessagesUseCase(repo)

    with pytest.raises(ValueError, match="Conversation not found"):
        await use_case.execute(5, user_id=1)

    repo.get_messages.assert_not_awaited()


@pytest.mark.asyncio
async def test_get_conversation_messages_execute_wrong_owner():
    repo = AsyncMock()
    repo.get_conversation.return_value = make_conversation(user_id=2)

    use_case = GetConversationMessagesUseCase(repo)

    with pytest.raises(ValueError, match="do not have permission"):
        await use_case.execute(5, user_id=1)

    repo.get_messages.assert_not_awaited()


@pytest.mark.asyncio
async def test_get_conversation_messages_execute_wrong_anonymous_session():
    repo = AsyncMock()
    repo.get_conversation.return_value = make_conversation(
        user_id=None,
        anonymous_session_id="session-1",
    )

    use_case = GetConversationMessagesUseCase(repo)

    with pytest.raises(ValueError, match="do not have permission"):
        await use_case.execute(5, anonymous_session_id="session-2")


@pytest.mark.asyncio
async def test_get_conversation_messages_execute_no_identity():
    repo = AsyncMock()
    repo.get_conversation.return_value = make_conversation()

    use_case = GetConversationMessagesUseCase(repo)

    with pytest.raises(ValueError, match="do not have permission"):
        await use_case.execute(5)


# ---------------------------------------------------------
# DELETE CONVERSATION
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_delete_conversation_execute_user_success():
    repo = AsyncMock()
    repo.get_conversation.return_value = make_conversation()

    use_case = DeleteConversationUseCase(repo)

    await use_case.execute(5, user_id=1)

    repo.delete_conversation.assert_awaited_once_with(5)


@pytest.mark.asyncio
async def test_delete_conversation_execute_anonymous_success():
    repo = AsyncMock()
    repo.get_conversation.return_value = make_conversation(
        user_id=None,
        anonymous_session_id="session-1",
    )

    use_case = DeleteConversationUseCase(repo)

    await use_case.execute(5, anonymous_session_id="session-1")

    repo.delete_conversation.assert_awaited_once_with(5)


@pytest.mark.asyncio
async def test_delete_conversation_execute_not_found():
    repo = AsyncMock()
    repo.get_conversation.return_value = None

    use_case = DeleteConversationUseCase(repo)

    with pytest.raises(ValueError, match="Conversation not found"):
        await use_case.execute(5, user_id=1)

    repo.delete_conversation.assert_not_awaited()


@pytest.mark.asyncio
async def test_delete_conversation_execute_wrong_user():
    repo = AsyncMock()
    repo.get_conversation.return_value = make_conversation(user_id=2)

    use_case = DeleteConversationUseCase(repo)

    with pytest.raises(ValueError, match="do not have permission"):
        await use_case.execute(5, user_id=1)

    repo.delete_conversation.assert_not_awaited()


@pytest.mark.asyncio
async def test_delete_conversation_execute_wrong_anonymous_session():
    repo = AsyncMock()
    repo.get_conversation.return_value = make_conversation(
        user_id=None,
        anonymous_session_id="session-1",
    )

    use_case = DeleteConversationUseCase(repo)

    with pytest.raises(ValueError, match="do not have permission"):
        await use_case.execute(5, anonymous_session_id="session-2")

    repo.delete_conversation.assert_not_awaited()


@pytest.mark.asyncio
async def test_delete_conversation_execute_no_identity():
    repo = AsyncMock()
    repo.get_conversation.return_value = make_conversation()

    use_case = DeleteConversationUseCase(repo)

    with pytest.raises(ValueError, match="do not have permission"):
        await use_case.execute(5)

    repo.delete_conversation.assert_not_awaited()


# ---------------------------------------------------------
# SEND MESSAGE
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_send_message_execute_without_search():
    use_case, ai_repo, ai_service, search_use_case = make_send_message_use_case()

    saved_user_message = Message(
        id=10,
        conversation_id=5,
        role="user",
        content="hello",
    )
    saved_ai_message = Message(
        id=11,
        conversation_id=5,
        role="assistant",
        content="Hi there!",
    )
    agent_state = AgentState(
        conversation_id=5,
        state={"category": "laptop"},
    )

    ai_repo.get_conversation.return_value = make_conversation()
    ai_repo.add_message.side_effect = [saved_user_message, saved_ai_message]
    ai_repo.get_agent_state.return_value = agent_state
    ai_repo.get_messages.return_value = [saved_user_message]
    ai_service.generate_response_with_state.return_value = {
        "new_conversation": False,
        "search": False,
        "state": {"category": "laptop"},
        "response": "Hi there!",
    }

    result = await use_case.execute(
        5,
        user_id=1,
        content="  hello  ",
    )

    assert result.message == saved_ai_message
    assert result.products == []

    first_message = ai_repo.add_message.await_args_list[0].args[0]
    assert first_message.role == "user"
    assert first_message.content == "hello"

    second_message = ai_repo.add_message.await_args_list[1].args[0]
    assert second_message.role == "assistant"
    assert second_message.content == "Hi there!"

    ai_service.generate_response_with_state.assert_awaited_once_with(
        current_state={"category": "laptop"},
        user_message="hello",
        history=[],
    )
    ai_repo.save_agent_state.assert_awaited_once()
    assert agent_state.state == {"category": "laptop"}

    ai_repo.create_agent_state.assert_not_awaited()
    search_use_case.execute.assert_not_awaited()


@pytest.mark.asyncio
async def test_send_message_execute_creates_initial_agent_state():
    use_case, ai_repo, ai_service, _ = make_send_message_use_case()

    saved_user_message = Message(
        id=10,
        conversation_id=5,
        role="user",
        content="hello",
    )
    saved_ai_message = Message(
        id=11,
        conversation_id=5,
        role="assistant",
        content="Hello!",
    )

    ai_repo.get_conversation.return_value = make_conversation()
    ai_repo.add_message.side_effect = [saved_user_message, saved_ai_message]
    ai_repo.get_agent_state.return_value = None
    ai_repo.create_agent_state.return_value = AgentState(
        conversation_id=5,
        state={},
    )
    ai_repo.get_messages.return_value = [saved_user_message]
    ai_service.generate_response_with_state.return_value = {
        "new_conversation": False,
        "search": False,
        "state": {},
        "response": "Hello!",
    }

    await use_case.execute(5, user_id=1, content="hello")

    ai_repo.create_agent_state.assert_awaited_once_with(
        AgentState(conversation_id=5, state={})
    )
    ai_service.generate_response_with_state.assert_awaited_once_with(
        current_state={},
        user_message="hello",
        history=[],
    )


@pytest.mark.asyncio
async def test_send_message_execute_with_search_filters_inactive_products():
    use_case, ai_repo, ai_service, search_use_case = make_send_message_use_case()

    saved_user_message = Message(
        id=10,
        conversation_id=5,
        role="user",
        content="find laptop",
    )
    saved_ai_message = Message(
        id=11,
        conversation_id=5,
        role="assistant",
        content="OK, I'll search for laptops.",
    )
    agent_state = AgentState(
        conversation_id=5,
        state={"category": "laptop", "brand": "lenovo"},
    )
    active_product = make_product(1, is_active=True)
    inactive_product = make_product(2, is_active=False)

    ai_repo.get_conversation.return_value = make_conversation()
    ai_repo.add_message.side_effect = [saved_user_message, saved_ai_message]
    ai_repo.get_agent_state.return_value = agent_state
    ai_repo.get_messages.return_value = [saved_user_message]
    ai_service.generate_response_with_state.return_value = {
        "new_conversation": False,
        "search": True,
        "state": {
            "intent": "product_search",
            "category": "laptop",
            "brand": "lenovo",
        },
        "response": "OK, I'll search for laptops from lenovo.",
    }
    search_use_case.execute.return_value = [active_product, inactive_product]

    result = await use_case.execute(
        5,
        user_id=1,
        content="find laptop",
    )

    assert result.message == saved_ai_message
    assert result.products == [active_product]

    ai_service.merge_message_with_state.assert_called_once_with(
        agent_state.state,
        "find laptop",
    )
    search_use_case.execute.assert_awaited_once_with(
        query="laptop lenovo",
        user_id=1,
        session_id="conversation-5",
    )
    assert agent_state.state == {
        "intent": "product_search",
        "category": "laptop",
        "brand": "lenovo",
    }
    ai_repo.save_agent_state.assert_awaited_once()


@pytest.mark.asyncio
async def test_send_message_execute_search_limited_to_ten_products():
    use_case, ai_repo, ai_service, search_use_case = make_send_message_use_case()

    saved_user_message = Message(id=10, conversation_id=5, role="user", content="laptop")
    saved_ai_message = Message(id=11, conversation_id=5, role="assistant", content="OK")
    agent_state = AgentState(conversation_id=5, state={"category": "laptop"})

    ai_repo.get_conversation.return_value = make_conversation()
    ai_repo.add_message.side_effect = [saved_user_message, saved_ai_message]
    ai_repo.get_agent_state.return_value = agent_state
    ai_repo.get_messages.return_value = [saved_user_message]
    ai_service.generate_response_with_state.return_value = {
        "new_conversation": False,
        "search": True,
        "state": {"intent": "product_search", "category": "laptop"},
        "response": "OK",
    }
    search_use_case.execute.return_value = [
        make_product(product_id) for product_id in range(1, 13)
    ]

    result = await use_case.execute(5, user_id=1, content="laptop")

    assert len(result.products) == 10
    assert [product.id for product in result.products] == list(range(1, 11))


@pytest.mark.asyncio
async def test_send_message_execute_handles_search_failure():
    use_case, ai_repo, ai_service, search_use_case = make_send_message_use_case()

    saved_user_message = Message(id=10, conversation_id=5, role="user", content="laptop")
    saved_ai_message = Message(id=11, conversation_id=5, role="assistant", content="OK")

    ai_repo.get_conversation.return_value = make_conversation()
    ai_repo.add_message.side_effect = [saved_user_message, saved_ai_message]
    ai_repo.get_agent_state.return_value = AgentState(conversation_id=5, state={})
    ai_repo.get_messages.return_value = [saved_user_message]
    ai_service.generate_response_with_state.return_value = {
        "new_conversation": False,
        "search": True,
        "state": {"intent": "product_search", "category": "laptop"},
        "response": "OK",
    }
    search_use_case.execute.side_effect = Exception("search unavailable")

    result = await use_case.execute(5, user_id=1, content="laptop")

    assert result.message == saved_ai_message
    assert result.products == []
    ai_repo.save_agent_state.assert_awaited_once()


@pytest.mark.asyncio
async def test_send_message_execute_anonymous_success():
    use_case, ai_repo, ai_service, search_use_case = make_send_message_use_case()

    saved_user_message = Message(id=10, conversation_id=5, role="user", content="hello")
    saved_ai_message = Message(id=11, conversation_id=5, role="assistant", content="Hi")

    ai_repo.get_conversation.return_value = make_conversation(
        user_id=None,
        anonymous_session_id="session-1",
    )
    ai_repo.add_message.side_effect = [saved_user_message, saved_ai_message]
    ai_repo.get_agent_state.return_value = AgentState(conversation_id=5, state={})
    ai_repo.get_messages.return_value = [saved_user_message]
    ai_service.generate_response_with_state.return_value = {
        "new_conversation": False,
        "search": False,
        "state": {},
        "response": "Hi",
    }

    result = await use_case.execute(
        5,
        anonymous_session_id="session-1",
        content="hello",
    )

    assert result.message == saved_ai_message
    search_use_case.execute.assert_not_awaited()


@pytest.mark.asyncio
async def test_send_message_execute_conversation_not_found():
    use_case, ai_repo, _, _ = make_send_message_use_case()
    ai_repo.get_conversation.return_value = None

    with pytest.raises(ValueError, match="Conversation not found"):
        await use_case.execute(5, user_id=1, content="hello")

    ai_repo.add_message.assert_not_awaited()


@pytest.mark.asyncio
async def test_send_message_execute_wrong_user():
    use_case, ai_repo, _, _ = make_send_message_use_case()
    ai_repo.get_conversation.return_value = make_conversation(user_id=2)

    with pytest.raises(ValueError, match="do not have permission"):
        await use_case.execute(5, user_id=1, content="hello")

    ai_repo.add_message.assert_not_awaited()


@pytest.mark.asyncio
async def test_send_message_execute_wrong_anonymous_session():
    use_case, ai_repo, _, _ = make_send_message_use_case()
    ai_repo.get_conversation.return_value = make_conversation(
        user_id=None,
        anonymous_session_id="session-1",
    )

    with pytest.raises(ValueError, match="do not have permission"):
        await use_case.execute(
            5,
            anonymous_session_id="session-2",
            content="hello",
        )

    ai_repo.add_message.assert_not_awaited()


@pytest.mark.asyncio
async def test_send_message_execute_no_identity():
    use_case, ai_repo, _, _ = make_send_message_use_case()
    ai_repo.get_conversation.return_value = make_conversation()

    with pytest.raises(ValueError, match="do not have permission"):
        await use_case.execute(5, content="hello")

    ai_repo.add_message.assert_not_awaited()


@pytest.mark.asyncio
async def test_send_message_execute_empty_content():
    use_case, ai_repo, _, _ = make_send_message_use_case()
    ai_repo.get_conversation.return_value = make_conversation()

    with pytest.raises(ValueError, match="Message cannot be empty"):
        await use_case.execute(5, user_id=1, content="   ")

    ai_repo.add_message.assert_not_awaited()


@pytest.mark.asyncio
async def test_send_message_execute_history_excludes_new_message_and_limits_to_ten():
    use_case, ai_repo, ai_service, _ = make_send_message_use_case()

    saved_user_message = Message(
        id=13,
        conversation_id=5,
        role="user",
        content="latest",
    )
    saved_ai_message = Message(
        id=14,
        conversation_id=5,
        role="assistant",
        content="reply",
    )
    old_messages = [
        Message(
            id=index,
            conversation_id=5,
            role="user" if index % 2 else "assistant",
            content=f"msg-{index}",
        )
        for index in range(1, 13)
    ]

    ai_repo.get_conversation.return_value = make_conversation()
    ai_repo.add_message.side_effect = [saved_user_message, saved_ai_message]
    ai_repo.get_agent_state.return_value = AgentState(conversation_id=5, state={})
    ai_repo.get_messages.return_value = old_messages + [saved_user_message]
    ai_service.generate_response_with_state.return_value = {
        "new_conversation": False,
        "search": False,
        "state": {},
        "response": "reply",
    }

    await use_case.execute(5, user_id=1, content="latest")

    history = ai_service.generate_response_with_state.await_args.kwargs["history"]

    assert len(history) == 10
    assert history == [
        {
            "role": message.role,
            "content": message.content,
        }
        for message in old_messages[2:]
    ]
