import logging
from fastapi import APIRouter, Depends
from search.application.use_cases.hybrid_search import HybridSearchUseCase
from core.application.use_case_factories.search_factories import get_search_use_case
from search.application.dto.search_dtos import MessageDTO

router = APIRouter(prefix="/search", tags=["search"])
logger = logging.getLogger(__name__)


@router.get("/")
async def search_products(q: str, use_case:
    HybridSearchUseCase = Depends(get_search_use_case)):
    try:
        logger.info("Search request for query: %s", q)
        products = await use_case.execute(query=q)
        logger.info("Search completed for query: %s, returned %d products", q, len(products))
    except Exception as e:
        logger.error("Search failed for query: %s: %s", q, str(e))
        return MessageDTO.from_message(str(e))
    return products