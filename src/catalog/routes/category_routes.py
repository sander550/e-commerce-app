import logging
from catalog.application.use_cases.list_categories import ListCategoriesUseCase
from fastapi import APIRouter, Depends
from core.application.use_case_factories.catalog_factories import get_list_categories_use_case

router = APIRouter(prefix="/categories", tags=["Categories"])
logger = logging.getLogger(__name__)

@router.get("/")
async def list_categories(use_case: ListCategoriesUseCase = Depends(get_list_categories_use_case)):
    try:
        logger.info("Listing categories")
        categories = await use_case.execute()
        logger.info("Returning %d categories", len(categories))
        return {"categories": categories}
    except Exception as e:
        logger.error("Error listing categories: %s", str(e))
        return {"error": str(e)}