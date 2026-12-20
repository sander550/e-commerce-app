from fastapi import APIRouter, Depends, HTTPException, status, Response, Request

from ai.application.dtos.ai_dtos import (
    CreateConversationRequest,
    ConversationResponse,
    SendMessageRequest,
    MessageResponse,
    SendMessageResponse,
    ProductResponse,
)

from ai.application.use_cases.create_conversation import CreateConversationUseCase
from ai.application.use_cases.delete_conversation import DeleteConversationUseCase
from ai.application.use_cases.get_conversation import GetConversationUseCase
from ai.application.use_cases.get_conversations import GetConversationsUseCase
from ai.application.use_cases.get_conversation_messages import GetConversationMessagesUseCase
from ai.application.use_cases.send_message import SendMessageUseCase

from core.application.use_case_factories.ai_factories import (
    get_create_conversation_use_case,
    get_delete_conversation_use_case,
    get_get_conversation_use_case,
    get_get_conversations_use_case,
    get_get_conversation_messages_use_case,
    get_send_message_use_case,
)

from core.security.dependencies import auth_required, auth_optional
from auth.domain.entities.user import User
import uuid

router = APIRouter(prefix="/ai", tags=["AI"])


# ---------------------------------------------------------
# CREATE CONVERSATION
# ---------------------------------------------------------

@router.post(
    "/conversations",
    response_model=ConversationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_conversation(
    request: CreateConversationRequest,
    response: Response,
    req: Request,
    current_user: User | None = Depends(auth_optional),
    use_case: CreateConversationUseCase = Depends(get_create_conversation_use_case),
    get_conversations_use_case: GetConversationsUseCase = Depends(get_get_conversations_use_case),
):
    try:
        user_id = current_user.id if current_user else None
        anonymous_session_id = None

        if user_id is None:
            # Get existing cookie (returning anonymous user)
            existing_cookie = req.cookies.get("anonymous_session_id")
            
            if existing_cookie:
                anonymous_session_id = existing_cookie
                existing = await get_conversations_use_case.execute(
                    user_id=None,
                    anonymous_session_id=anonymous_session_id,
                )
                if len(existing) >= 1:
                    raise HTTPException(
                        status_code=403, 
                        detail="Anonymous users are limited to 1 conversation. Please log in to create more."
                    )
            else:
                anonymous_session_id = str(uuid.uuid4())
            
            # Set cookie for future requests
            response.set_cookie(
                key="anonymous_session_id",
                value=anonymous_session_id,
                httponly=True,
                secure=False,  # Allow HTTP for localhost dev
                samesite="lax",
                max_age=60 * 60 * 24 * 365  # 1 year
            )
        
        return await use_case.execute(
            user_id=user_id,
            anonymous_session_id=anonymous_session_id,
            title=request.title,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ---------------------------------------------------------
# LIST CONVERSATIONS
# ---------------------------------------------------------

@router.get(
    "/conversations",
    response_model=list[ConversationResponse],
)
async def get_conversations(
    request: Request,
    current_user: User | None = Depends(auth_optional),
    use_case: GetConversationsUseCase = Depends(get_get_conversations_use_case),
):
    try:


        user_id = current_user.id if current_user else None
        anonymous_session_id = request.cookies.get("anonymous_session_id") if user_id is None else None

        return await use_case.execute(
            user_id=user_id,
            anonymous_session_id=anonymous_session_id,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ---------------------------------------------------------
# DELETE CONVERSATION
# ---------------------------------------------------------

@router.delete(
    "/conversations/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_conversation(
    conversation_id: int,
    request: Request,
    current_user: User | None = Depends(auth_optional),
    use_case: DeleteConversationUseCase = Depends(get_delete_conversation_use_case),
):
    try:
        user_id = current_user.id if current_user else None
        anonymous_session_id = request.cookies.get("anonymous_session_id") if user_id is None else None
        
        await use_case.execute(
            conversation_id=conversation_id,
            user_id=user_id,
            anonymous_session_id=anonymous_session_id,
        )
    except ValueError as e:
        raise HTTPException(status_code=404 if str(e) == "Conversation not found" else 403, detail=str(e))


# ---------------------------------------------------------
# GET CONVERSATION
# ---------------------------------------------------------

@router.get(
    "/conversations/{conversation_id}",
    response_model=ConversationResponse,
)
async def get_conversation(
    conversation_id: int,
    request: Request,
    current_user: User | None = Depends(auth_optional),
    use_case: GetConversationUseCase = Depends(get_get_conversation_use_case),
):
    try:
        user_id = current_user.id if current_user else None
        anonymous_session_id = request.cookies.get("anonymous_session_id") if user_id is None else None
        
        return await use_case.execute(
            conversation_id=conversation_id,
            user_id=user_id,
            anonymous_session_id=anonymous_session_id,
        )
    except ValueError as e:
        raise HTTPException(status_code=404 if str(e) == "Conversation not found" else 403, detail=str(e))


# ---------------------------------------------------------
# GET CONVERSATION MESSAGES
# ---------------------------------------------------------

@router.get(
    "/conversations/{conversation_id}/messages",
    response_model=list[MessageResponse],
)
async def get_conversation_messages(
    conversation_id: int,
    request: Request,
    current_user: User | None = Depends(auth_optional),
    use_case: GetConversationMessagesUseCase = Depends(get_get_conversation_messages_use_case),
):
    try:
        user_id = current_user.id if current_user else None
        anonymous_session_id = request.cookies.get("anonymous_session_id") if user_id is None else None
        
        return await use_case.execute(
            conversation_id=conversation_id,
            user_id=user_id,
            anonymous_session_id=anonymous_session_id,
        )
    except ValueError as e:
        raise HTTPException(status_code=404 if str(e) == "Conversation not found" else 403, detail=str(e))


# ---------------------------------------------------------
# SEND MESSAGE
# ---------------------------------------------------------

@router.post(
    "/conversations/{conversation_id}/messages",
    response_model=SendMessageResponse,
    status_code=status.HTTP_201_CREATED,
)
async def send_message(
    conversation_id: int,
    request: SendMessageRequest,
    req: Request,
    current_user: User | None = Depends(auth_optional),
    use_case: SendMessageUseCase = Depends(get_send_message_use_case),
):
    try:
        user_id = current_user.id if current_user else None
        anonymous_session_id = req.cookies.get("anonymous_session_id") if user_id is None else None
        
        result = await use_case.execute(
            conversation_id=conversation_id,
            user_id=user_id,
            anonymous_session_id=anonymous_session_id,
            content=request.content,
        )

        return SendMessageResponse(
            message=MessageResponse.model_validate(result.message),
            products=[
                ProductResponse.model_validate(product)
                for product in result.products
            ],
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))