import logging
from catalog.domain.entities.product import Product
from catalog.domain.interfaces.product_repo import IProductRepository
from catalog.domain.interfaces.category_repo import ICategoryRepository

logger = logging.getLogger(__name__)


class GetProductDetailsUseCase:
    def __init__(self, product_repo: IProductRepository, category_repo: ICategoryRepository):
        self.product_repo = product_repo
        self.category_repo = category_repo

    async def execute(self, product_id: int) -> Product:
        logger.info("Fetching product details for id=%d", product_id)
        product = await self.product_repo.get_by_id(product_id)
        if product is None:
            logger.warning("Product not found for id=%d", product_id)
            raise ValueError("Product not found")

        category = await self.category_repo.get_by_id(product.category_id)
        if category is None:
            logger.warning("Category not found for product id=%d", product_id)
            raise ValueError("Category not found")

        product.category = category
        logger.info("Product details retrieved for id=%d", product_id)
        return product