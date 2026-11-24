import logging
from typing import List
from catalog.domain.entities.product import Product
from catalog.domain.interfaces.product_repo import IProductRepository

logger = logging.getLogger(__name__)


class ListProductsUseCase:
    def __init__(self, product_repo: IProductRepository):
        self.product_repo = product_repo

    async def execute(self) -> List[Product]:
        logger.info("Listing all products")
        products = await self.product_repo.list()
        logger.info("Retrieved %d products", len(products))
        return products