import logging
from fastapi import APIRouter, Depends, Request, Response, HTTPException
from fastapi.responses import JSONResponse

from auth.application.use_cases.register_user import RegisterUserUseCase
from auth.application.use_cases.login_user import LoginUserUseCase
from auth.application.use_cases.logout_user import LogoutUseCase
from core.security.dependencies import auth_required, auth_optional
from core.security.request_ip import get_client_ip

from auth.application.dto.auth_dto import (
    UserReadDTO,
    UserRequestDTO
)
from core.application.use_case_factories.auth_factories import (
    get_register_use_case,
    get_login_use_case,
    get_logout_use_case
)
router = APIRouter(prefix="/auth", tags=["Auth"])
logger = logging.getLogger(__name__)

# ---------------------------------------------------------
# REGISTER
# ---------------------------------------------------------
@router.post("/register")
async def register(
    dto: UserRequestDTO,
    user=Depends(auth_optional),
    use_case: RegisterUserUseCase = Depends(get_register_use_case)
):
    if user:
        logger.warning("Registration attempt while already logged in")
        raise HTTPException(400, "Already logged in")

    try:
        logger.info("Register request for email=%s", dto.email)
        result = await use_case.execute(dto.email, dto.password)
        logger.info("User registered successfully with id=%d", result["user"].id)
    except Exception as e:
        logger.error("Registration failed for email=%s: %s", dto.email, str(e))
        raise HTTPException(status_code=400, detail=str(e))

    response = JSONResponse({
        "message": "User registered",
        "user": {
            "id": result["user"].id,
            "email": result["user"].email
        }
    })

    response.set_cookie(
        key="access_token",
        value=result["access_token"],
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=60 * 15
    )

    response.set_cookie(
        key="refresh_token",
        value=result["refresh_token"],
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=60 * 60 * 24 * 7
    )

    return response


# ---------------------------------------------------------
# LOGIN
# ---------------------------------------------------------

@router.post("/login")
async def login(
    request: Request,
    dto: UserRequestDTO,
    use_case: LoginUserUseCase = Depends(get_login_use_case)
):
    ip = get_client_ip(request)

    try:
        logger.info("Login request for email=%s from ip=%s", dto.email, ip)
        result = await use_case.execute(dto.email, dto.password, ip)
        logger.info("Login successful for user_id=%d", result["user"].id)
    except ValueError as error:
        message = str(error)
        status_code = 429 if message.startswith("Too many login attempts") else 401
        logger.warning("Login failed for email=%s: %s", dto.email, message)
        raise HTTPException(status_code=status_code, detail=message)

    response = JSONResponse({
        "message": "Login successful",
        "user": {
            "id": result["user"].id,
            "email": result["user"].email
        }
    })

    response.set_cookie(
        key="access_token",
        value=result["access_token"],
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=60 * 15
    )

    response.set_cookie(
        key="refresh_token",
        value=result["refresh_token"],
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=60 * 60 * 24 * 7
    )

    return response


# ---------------------------------------------------------
# LOGOUT
# ---------------------------------------------------------
@router.post("/logout")
async def logout(
    request: Request,
    response: Response,
    use_case: LogoutUseCase = Depends(get_logout_use_case)
):
    refresh_token = request.cookies.get("refresh_token")

    try:
        logger.info("Logout request")
        await use_case.execute(refresh_token)
        logger.info("Logout successful")
    except Exception as e:
        logger.error("Logout failed: %s", str(e))
        raise HTTPException(400, detail=str(e))

    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")

    return {"success": True}


@router.get("/profile")
async def get_current_user(
    user=Depends(auth_required)
):
    if user is None:
        logger.warning("Profile access: not authenticated")
        raise HTTPException(
            status_code=401,
            detail="Not authenticated"
        )

    logger.info("Profile accessed for user_id=%d", user.id)
    return UserReadDTO(
        id=user.id,
        email=user.email,
        is_admin=user.is_admin,
        is_active=user.is_active,
        created_at=user.created_at
    )