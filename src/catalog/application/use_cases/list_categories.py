import logging
from catalog.domain.interfaces.category_repo import ICategoryRepository

logger = logging.getLogger(__name__)


class ListCategoriesUseCase:
    def __init__(self, category_repo: ICategoryRepository):
        self.category_repo = category_repo

    async def execute(self):
        logger.info("Listing all categories")
        categories = await self.category_repo.list()
        logger.info("Retrieved %d categories", len(categories))
        return categories