import logging
from catalog.domain.interfaces.product_repo import IProductRepository
from order.domain.interfaces.order_repo import IOrderRepository

logger = logging.getLogger(__name__)


class UpdateStockUseCase:
    def __init__(self, order_repo: IOrderRepository, product_repo: IProductRepository):
        self.order_repo = order_repo
        self.product_repo = product_repo

    async def execute(self, order_id: int):
        logger.info("Updating stock for order_id=%d", order_id)
        order = await self.order_repo.get_by_id(order_id)
        if not order:
            logger.warning("Order not found for id=%d", order_id)
            raise ValueError("Order not found")

        for item in order.items:
            product = await self.product_repo.get_by_id(item.product_id)
            if not product:
                logger.warning("Product not found for id=%d", item.product_id)
                raise ValueError("Product not found")

            new_stock = product.stock - item.quantity
            if new_stock < 0:
                new_stock = 0

            product.stock = new_stock
            await self.product_repo.update(product)
            logger.info("Updated stock for product_id=%d to %d", item.product_id, new_stock)
        
        logger.info("Stock update completed for order_id=%d", order_id)