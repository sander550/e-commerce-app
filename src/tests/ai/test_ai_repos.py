import pytest

from ai.domain.entities.agent_state import AgentState
from ai.domain.entities.conversation import Conversation
from ai.domain.entities.message import Message
from ai.infrastructure.repositories.ai_repo_impl import AIRepository


# ---------------------------------------------------------
# CONVERSATIONS
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_create_and_get_conversation(db_session):
    repo = AIRepository(db_session)

    conversation = await repo.create_conversation(
        Conversation(
            user_id=1,
            title="Shopping chat",
        )
    )

    assert conversation.id is not None
    assert conversation.user_id == 1
    assert conversation.anonymous_session_id is None
    assert conversation.title == "Shopping chat"
    assert conversation.created_at is not None
    assert conversation.updated_at is not None

    fetched = await repo.get_conversation(conversation.id)

    assert fetched is not None
    assert fetched.id == conversation.id
    assert fetched.user_id == 1
    assert fetched.title == "Shopping chat"


@pytest.mark.asyncio
async def test_get_conversation_not_found(db_session):
    repo = AIRepository(db_session)

    assert await repo.get_conversation(99999) is None


@pytest.mark.asyncio
async def test_get_conversations_by_user(db_session):
    repo = AIRepository(db_session)

    first = await repo.create_conversation(
        Conversation(user_id=1, title="First")
    )
    second = await repo.create_conversation(
        Conversation(user_id=1, title="Second")
    )
    await repo.create_conversation(
        Conversation(user_id=2, title="Other user")
    )

    conversations = await repo.get_conversations_by_user(1)

    assert {conversation.id for conversation in conversations} == {
        first.id,
        second.id,
    }
    assert all(
        conversation.user_id == 1
        for conversation in conversations
    )


@pytest.mark.asyncio
async def test_get_conversations_by_anonymous_session(db_session):
    repo = AIRepository(db_session)

    first = await repo.create_conversation(
        Conversation(
            anonymous_session_id="session-1",
            title="Anonymous one",
        )
    )
    second = await repo.create_conversation(
        Conversation(
            anonymous_session_id="session-1",
            title="Anonymous two",
        )
    )
    await repo.create_conversation(
        Conversation(
            anonymous_session_id="session-2",
            title="Other session",
        )
    )

    conversations = await repo.get_conversations_by_anonymous_session(
        "session-1"
    )

    assert {conversation.id for conversation in conversations} == {
        first.id,
        second.id,
    }
    assert all(
        conversation.anonymous_session_id == "session-1"
        for conversation in conversations
    )


@pytest.mark.asyncio
async def test_delete_conversation(db_session):
    repo = AIRepository(db_session)

    conversation = await repo.create_conversation(
        Conversation(user_id=1, title="To delete")
    )

    await repo.delete_conversation(conversation.id)

    assert await repo.get_conversation(conversation.id) is None


@pytest.mark.asyncio
async def test_delete_nonexistent_conversation(db_session):
    repo = AIRepository(db_session)

    # Must not raise when the conversation does not exist.
    await repo.delete_conversation(99999)


# ---------------------------------------------------------
# MESSAGES
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_add_and_get_messages(db_session):
    repo = AIRepository(db_session)

    conversation = await repo.create_conversation(
        Conversation(user_id=1, title="Chat")
    )
    other = await repo.create_conversation(
        Conversation(user_id=1, title="Other chat")
    )

    user_message = await repo.add_message(
        Message(
            conversation_id=conversation.id,
            role="user",
            content="I need a laptop",
        )
    )
    assistant_message = await repo.add_message(
        Message(
            conversation_id=conversation.id,
            role="assistant",
            content="OK, I'll search for laptops.",
        )
    )
    await repo.add_message(
        Message(
            conversation_id=other.id,
            role="user",
            content="Unrelated message",
        )
    )

    assert user_message.id is not None
    assert user_message.conversation_id == conversation.id
    assert user_message.role == "user"
    assert user_message.content == "I need a laptop"
    assert user_message.created_at is not None

    assert assistant_message.id is not None
    assert assistant_message.role == "assistant"

    messages = await repo.get_messages(conversation.id)

    assert [
        (message.role, message.content)
        for message in messages
    ] == [
        ("user", "I need a laptop"),
        ("assistant", "OK, I'll search for laptops."),
    ]


@pytest.mark.asyncio
async def test_get_messages_empty(db_session):
    repo = AIRepository(db_session)

    assert await repo.get_messages(99999) == []


# ---------------------------------------------------------
# AGENT STATE
# ---------------------------------------------------------
@pytest.mark.asyncio
async def test_get_agent_state_not_found(db_session):
    repo = AIRepository(db_session)

    assert await repo.get_agent_state(99999) is None


@pytest.mark.asyncio
async def test_create_agent_state(db_session):
    repo = AIRepository(db_session)

    conversation = await repo.create_conversation(
        Conversation(user_id=1, title="Chat")
    )

    created = await repo.create_agent_state(
        AgentState(
            conversation_id=conversation.id,
            state={"category": "laptop"},
        )
    )

    assert created.conversation_id == conversation.id
    assert created.state == {"category": "laptop"}
    assert created.updated_at is not None

    fetched = await repo.get_agent_state(conversation.id)

    assert fetched is not None
    assert fetched.conversation_id == conversation.id
    assert fetched.state == {"category": "laptop"}


@pytest.mark.asyncio
async def test_save_agent_state_creates_when_missing(db_session):
    repo = AIRepository(db_session)

    conversation = await repo.create_conversation(
        Conversation(user_id=1, title="Chat")
    )

    saved = await repo.save_agent_state(
        AgentState(
            conversation_id=conversation.id,
            state={"category": "phone", "budget": 500},
        )
    )

    assert saved.conversation_id == conversation.id
    assert saved.state == {"category": "phone", "budget": 500}

    fetched = await repo.get_agent_state(conversation.id)

    assert fetched is not None
    assert fetched.state == {"category": "phone", "budget": 500}


@pytest.mark.asyncio
async def test_save_agent_state_updates_existing(db_session):
    repo = AIRepository(db_session)

    conversation = await repo.create_conversation(
        Conversation(user_id=1, title="Chat")
    )

    await repo.create_agent_state(
        AgentState(
            conversation_id=conversation.id,
            state={"category": "laptop"},
        )
    )

    updated = await repo.save_agent_state(
        AgentState(
            conversation_id=conversation.id,
            state={"category": "laptop", "brand": "lenovo"},
        )
    )

    assert updated.state == {"category": "laptop", "brand": "lenovo"}

    fetched = await repo.get_agent_state(conversation.id)

    assert fetched is not None
    assert fetched.state == {"category": "laptop", "brand": "lenovo"}
