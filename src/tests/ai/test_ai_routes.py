from datetime import datetime
from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient

from main import app

from ai.domain.entities.conversation import Conversation
from ai.domain.entities.message import Message, SendMessageResult
from catalog.domain.entities.product import Product
from core.application.use_case_factories.ai_factories import (
    get_create_conversation_use_case,
    get_delete_conversation_use_case,
    get_get_conversation_messages_use_case,
    get_get_conversation_use_case,
    get_get_conversations_use_case,
    get_send_message_use_case,
)
from core.security.dependencies import auth_optional


NOW = datetime(2026, 1, 1, 12, 0, 0)


def make_conversation(**kwargs):
    defaults = {
        "id": 5,
        "user_id": 1,
        "anonymous_session_id": None,
        "title": "New conversation",
        "created_at": NOW,
        "updated_at": NOW,
    }
    defaults.update(kwargs)
    return Conversation(**defaults)


def make_message(**kwargs):
    defaults = {
        "id": 10,
        "conversation_id": 5,
        "role": "assistant",
        "content": "OK, I'll search for laptops.",
        "created_at": NOW,
    }
    defaults.update(kwargs)
    return Message(**defaults)


def make_product(**kwargs):
    defaults = {
        "id": 1,
        "name": "Lenovo IdeaPad",
        "description": "A laptop",
        "price": 800.0,
        "stock": 5,
        "category_id": 1,
        "image_url": None,
        "is_active": True,
    }
    defaults.update(kwargs)
    return Product(**defaults)


@pytest.fixture
def client():
    app.dependency_overrides.clear()
    yield TestClient(app)
    app.dependency_overrides.clear()


# ---------------------------------------------------------
# CREATE CONVERSATION
# ---------------------------------------------------------
def test_create_conversation_post_authenticated(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = make_conversation(id=1, user_id=1)

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_create_conversation_use_case] = lambda: mock_uc
    app.dependency_overrides[get_get_conversations_use_case] = lambda: AsyncMock()

    response = client.post(
        "/ai/conversations",
        json={"title": "Laptop shopping"},
    )

    assert response.status_code == 201

    data = response.json()
    assert data["id"] == 1
    assert data["user_id"] == 1
    assert data["title"] == "New conversation"

    mock_uc.execute.assert_awaited_once_with(
        user_id=1,
        anonymous_session_id=None,
        title="Laptop shopping",
    )
    assert response.cookies.get("anonymous_session_id") is None


def test_create_conversation_post_authenticated_ignores_anonymous_cookie(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = make_conversation(id=1, user_id=1)
    mock_get_conversations_uc = AsyncMock()

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_create_conversation_use_case] = lambda: mock_uc
    app.dependency_overrides[get_get_conversations_use_case] = (
        lambda: mock_get_conversations_uc
    )

    client.cookies.set("anonymous_session_id", "session-1")

    response = client.post("/ai/conversations", json={})

    assert response.status_code == 201
    mock_get_conversations_uc.execute.assert_not_awaited()
    mock_uc.execute.assert_awaited_once_with(
        user_id=1,
        anonymous_session_id=None,
        title=None,
    )


def test_create_conversation_post_anonymous_new_session(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = make_conversation(
        id=2,
        user_id=None,
        title="New conversation",
    )

    app.dependency_overrides[auth_optional] = lambda: None
    app.dependency_overrides[get_create_conversation_use_case] = lambda: mock_uc
    app.dependency_overrides[get_get_conversations_use_case] = lambda: AsyncMock()

    response = client.post("/ai/conversations", json={})

    assert response.status_code == 201

    data = response.json()
    assert data["id"] == 2
    assert data["user_id"] is None

    mock_uc.execute.assert_awaited_once()
    call_kwargs = mock_uc.execute.await_args.kwargs
    assert call_kwargs["user_id"] is None
    assert call_kwargs["title"] is None
    assert call_kwargs["anonymous_session_id"] is not None
    assert call_kwargs["anonymous_session_id"] == response.cookies.get(
        "anonymous_session_id"
    )

    set_cookie = response.headers.get("set-cookie", "")
    assert "anonymous_session_id=" in set_cookie
    assert "HttpOnly" in set_cookie


def test_create_conversation_post_anonymous_existing_cookie(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = make_conversation(
        id=3,
        user_id=None,
    )
    mock_get_conversations_uc = AsyncMock()
    mock_get_conversations_uc.execute.return_value = []

    app.dependency_overrides[auth_optional] = lambda: None
    app.dependency_overrides[get_create_conversation_use_case] = lambda: mock_uc
    app.dependency_overrides[get_get_conversations_use_case] = (
        lambda: mock_get_conversations_uc
    )

    client.cookies.set("anonymous_session_id", "session-1")

    response = client.post(
        "/ai/conversations",
        json={"title": "Guest chat"},
    )

    assert response.status_code == 201

    mock_get_conversations_uc.execute.assert_awaited_once_with(
        user_id=None,
        anonymous_session_id="session-1",
    )
    mock_uc.execute.assert_awaited_once_with(
        user_id=None,
        anonymous_session_id="session-1",
        title="Guest chat",
    )
    assert response.cookies.get("anonymous_session_id") == "session-1"


def test_create_conversation_post_anonymous_limit_reached(client):
    mock_uc = AsyncMock()
    mock_get_conversations_uc = AsyncMock()
    mock_get_conversations_uc.execute.return_value = [make_conversation(user_id=None)]

    app.dependency_overrides[auth_optional] = lambda: None
    app.dependency_overrides[get_create_conversation_use_case] = lambda: mock_uc
    app.dependency_overrides[get_get_conversations_use_case] = (
        lambda: mock_get_conversations_uc
    )

    client.cookies.set("anonymous_session_id", "session-1")

    response = client.post(
        "/ai/conversations",
        json={},
    )

    assert response.status_code == 403
    assert response.json()["detail"] == (
        "Anonymous users are limited to 1 conversation. "
        "Please log in to create more."
    )
    mock_uc.execute.assert_not_awaited()


def test_create_conversation_post_value_error(client):
    mock_uc = AsyncMock()
    mock_uc.execute.side_effect = ValueError("Invalid title")

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_create_conversation_use_case] = lambda: mock_uc
    app.dependency_overrides[get_get_conversations_use_case] = lambda: AsyncMock()

    response = client.post("/ai/conversations", json={"title": "Test"})

    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid title"


def test_create_conversation_post_title_too_long(client):
    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_create_conversation_use_case] = lambda: AsyncMock()
    app.dependency_overrides[get_get_conversations_use_case] = lambda: AsyncMock()

    response = client.post(
        "/ai/conversations",
        json={"title": "x" * 256},
    )

    assert response.status_code == 422


# ---------------------------------------------------------
# LIST CONVERSATIONS
# ---------------------------------------------------------
def test_get_conversations_get_authenticated(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = [
        make_conversation(id=1, user_id=1, title="First"),
        make_conversation(id=2, user_id=1, title="Second"),
    ]

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_get_conversations_use_case] = lambda: mock_uc

    client.cookies.set("anonymous_session_id", "session-1")

    response = client.get("/ai/conversations")

    assert response.status_code == 200
    data = response.json()
    assert [item["id"] for item in data] == [1, 2]
    assert data[0]["title"] == "First"

    mock_uc.execute.assert_awaited_once_with(
        user_id=1,
        anonymous_session_id=None,
    )


def test_get_conversations_get_anonymous_with_cookie(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = [
        make_conversation(
            id=3,
            user_id=None,
            anonymous_session_id="session-1",
        )
    ]

    app.dependency_overrides[auth_optional] = lambda: None
    app.dependency_overrides[get_get_conversations_use_case] = lambda: mock_uc

    client.cookies.set("anonymous_session_id", "session-1")

    response = client.get("/ai/conversations")

    assert response.status_code == 200
    assert response.json()[0]["id"] == 3

    mock_uc.execute.assert_awaited_once_with(
        user_id=None,
        anonymous_session_id="session-1",
    )


def test_get_conversations_get_anonymous_without_cookie(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = []

    app.dependency_overrides[auth_optional] = lambda: None
    app.dependency_overrides[get_get_conversations_use_case] = lambda: mock_uc

    response = client.get("/ai/conversations")

    assert response.status_code == 200
    assert response.json() == []

    mock_uc.execute.assert_awaited_once_with(
        user_id=None,
        anonymous_session_id=None,
    )


def test_get_conversations_get_value_error(client):
    mock_uc = AsyncMock()
    mock_uc.execute.side_effect = ValueError("Bad request")

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_get_conversations_use_case] = lambda: mock_uc

    response = client.get("/ai/conversations")

    assert response.status_code == 400
    assert response.json()["detail"] == "Bad request"


# ---------------------------------------------------------
# GET CONVERSATION
# ---------------------------------------------------------
def test_get_conversation_get_success(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = make_conversation(id=5, user_id=1)

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_get_conversation_use_case] = lambda: mock_uc

    response = client.get("/ai/conversations/5")

    assert response.status_code == 200
    data = response.json()
    assert data["id"] == 5
    assert data["user_id"] == 1

    mock_uc.execute.assert_awaited_once_with(
        conversation_id=5,
        user_id=1,
        anonymous_session_id=None,
    )


def test_get_conversation_get_anonymous(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = make_conversation(
        id=5,
        user_id=None,
        anonymous_session_id="session-1",
    )

    app.dependency_overrides[auth_optional] = lambda: None
    app.dependency_overrides[get_get_conversation_use_case] = lambda: mock_uc

    client.cookies.set("anonymous_session_id", "session-1")

    response = client.get("/ai/conversations/5")

    assert response.status_code == 200

    mock_uc.execute.assert_awaited_once_with(
        conversation_id=5,
        user_id=None,
        anonymous_session_id="session-1",
    )


def test_get_conversation_get_not_found(client):
    mock_uc = AsyncMock()
    mock_uc.execute.side_effect = ValueError("Conversation not found")

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_get_conversation_use_case] = lambda: mock_uc

    response = client.get("/ai/conversations/5")

    assert response.status_code == 404
    assert response.json()["detail"] == "Conversation not found"


def test_get_conversation_get_forbidden(client):
    mock_uc = AsyncMock()
    mock_uc.execute.side_effect = ValueError(
        "You do not have permission to access this conversation"
    )

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_get_conversation_use_case] = lambda: mock_uc

    response = client.get("/ai/conversations/5")

    assert response.status_code == 403


# ---------------------------------------------------------
# GET CONVERSATION MESSAGES
# ---------------------------------------------------------
def test_get_conversation_messages_get_success(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = [
        make_message(id=10, role="user", content="hello"),
        make_message(id=11, role="assistant", content="hi"),
    ]

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_get_conversation_messages_use_case] = (
        lambda: mock_uc
    )

    response = client.get("/ai/conversations/5/messages")

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    assert data[0]["role"] == "user"
    assert data[1]["content"] == "hi"

    mock_uc.execute.assert_awaited_once_with(
        conversation_id=5,
        user_id=1,
        anonymous_session_id=None,
    )


def test_get_conversation_messages_get_anonymous(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = []

    app.dependency_overrides[auth_optional] = lambda: None
    app.dependency_overrides[get_get_conversation_messages_use_case] = (
        lambda: mock_uc
    )

    client.cookies.set("anonymous_session_id", "session-1")

    response = client.get("/ai/conversations/5/messages")

    assert response.status_code == 200
    assert response.json() == []

    mock_uc.execute.assert_awaited_once_with(
        conversation_id=5,
        user_id=None,
        anonymous_session_id="session-1",
    )


def test_get_conversation_messages_get_not_found(client):
    mock_uc = AsyncMock()
    mock_uc.execute.side_effect = ValueError("Conversation not found")

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_get_conversation_messages_use_case] = (
        lambda: mock_uc
    )

    response = client.get("/ai/conversations/5/messages")

    assert response.status_code == 404


def test_get_conversation_messages_get_forbidden(client):
    mock_uc = AsyncMock()
    mock_uc.execute.side_effect = ValueError(
        "You do not have permission to access this conversation"
    )

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_get_conversation_messages_use_case] = (
        lambda: mock_uc
    )

    response = client.get("/ai/conversations/5/messages")

    assert response.status_code == 403


# ---------------------------------------------------------
# DELETE CONVERSATION
# ---------------------------------------------------------
def test_delete_conversation_delete_success(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = None

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_delete_conversation_use_case] = lambda: mock_uc

    response = client.delete("/ai/conversations/5")

    assert response.status_code == 204

    mock_uc.execute.assert_awaited_once_with(
        conversation_id=5,
        user_id=1,
        anonymous_session_id=None,
    )


def test_delete_conversation_delete_anonymous(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = None

    app.dependency_overrides[auth_optional] = lambda: None
    app.dependency_overrides[get_delete_conversation_use_case] = lambda: mock_uc

    client.cookies.set("anonymous_session_id", "session-1")

    response = client.delete("/ai/conversations/5")

    assert response.status_code == 204

    mock_uc.execute.assert_awaited_once_with(
        conversation_id=5,
        user_id=None,
        anonymous_session_id="session-1",
    )


def test_delete_conversation_delete_not_found(client):
    mock_uc = AsyncMock()
    mock_uc.execute.side_effect = ValueError("Conversation not found")

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_delete_conversation_use_case] = lambda: mock_uc

    response = client.delete("/ai/conversations/5")

    assert response.status_code == 404


def test_delete_conversation_delete_forbidden(client):
    mock_uc = AsyncMock()
    mock_uc.execute.side_effect = ValueError(
        "You do not have permission to delete this conversation"
    )

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_delete_conversation_use_case] = lambda: mock_uc

    response = client.delete("/ai/conversations/5")

    assert response.status_code == 403


# ---------------------------------------------------------
# SEND MESSAGE
# ---------------------------------------------------------
def test_send_message_post_success(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = SendMessageResult(
        message=make_message(),
        products=[make_product()],
    )

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_send_message_use_case] = lambda: mock_uc

    response = client.post(
        "/ai/conversations/5/messages",
        json={"content": "I need a laptop"},
    )

    assert response.status_code == 201

    data = response.json()
    assert data["message"]["id"] == 10
    assert data["message"]["role"] == "assistant"
    assert data["message"]["content"] == "OK, I'll search for laptops."
    assert len(data["products"]) == 1
    assert data["products"][0]["id"] == 1
    assert data["products"][0]["name"] == "Lenovo IdeaPad"

    mock_uc.execute.assert_awaited_once_with(
        conversation_id=5,
        user_id=1,
        anonymous_session_id=None,
        content="I need a laptop",
    )


def test_send_message_post_anonymous(client):
    mock_uc = AsyncMock()
    mock_uc.execute.return_value = SendMessageResult(
        message=make_message(content="Hello!"),
        products=[],
    )

    app.dependency_overrides[auth_optional] = lambda: None
    app.dependency_overrides[get_send_message_use_case] = lambda: mock_uc

    client.cookies.set("anonymous_session_id", "session-1")

    response = client.post(
        "/ai/conversations/5/messages",
        json={"content": "hello"},
    )

    assert response.status_code == 201
    assert response.json()["products"] == []

    mock_uc.execute.assert_awaited_once_with(
        conversation_id=5,
        user_id=None,
        anonymous_session_id="session-1",
        content="hello",
    )


def test_send_message_post_value_error(client):
    mock_uc = AsyncMock()
    mock_uc.execute.side_effect = ValueError("Message cannot be empty")

    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_send_message_use_case] = lambda: mock_uc

    response = client.post(
        "/ai/conversations/5/messages",
        json={"content": "hello"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Message cannot be empty"


def test_send_message_post_empty_content_validation(client):
    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_send_message_use_case] = lambda: AsyncMock()

    response = client.post(
        "/ai/conversations/5/messages",
        json={"content": ""},
    )

    assert response.status_code == 422


def test_send_message_post_content_too_long_validation(client):
    app.dependency_overrides[auth_optional] = lambda: 1
    app.dependency_overrides[get_send_message_use_case] = lambda: AsyncMock()

    response = client.post(
        "/ai/conversations/5/messages",
        json={"content": "x" * 10001},
    )

    assert response.status_code == 422
