import logging
import uuid
from fastapi import APIRouter, Depends
from search.application.use_cases.hybrid_search import HybridSearchUseCase
from core.application.use_case_factories.search_factories import get_search_use_case
from search.application.dto.search_dtos import MessageDTO
from core.security.dependencies import auth_optional

router = APIRouter(prefix="/search", tags=["search"])
logger = logging.getLogger(__name__)


@router.get("/")
async def search_products(
    q: str,
    use_case: HybridSearchUseCase = Depends(get_search_use_case),
    user_id: int | None = Depends(auth_optional),
):
    session_id = str(uuid.uuid4())[:8]

    logger.info("Search request session_id=%s user_id=%s query=%s",session_id, user_id, q)

    try:
        products = await use_case.execute(query=q, user_id=user_id, session_id=session_id)
        logger.info("Search completed session_id=%s user_id=%s query=%s results=%d",
            session_id,
            user_id,
            q,
            len(products),
        )
    except Exception as e:
        logger.error(
            "Search failed session_id=%s user_id=%s query=%s: %s",session_id, user_id, q, str(e))
        return MessageDTO.from_message(str(e))

    return products