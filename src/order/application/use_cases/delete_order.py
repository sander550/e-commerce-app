import logging
from order.domain.interfaces.order_repo import IOrderRepository

logger = logging.getLogger(__name__)


class DeleteOrderUseCase:
    def __init__(self, order_repo: IOrderRepository):
        self.order_repo = order_repo

    async def execute(self, user_id: int, order_id: int) -> bool:
        logger.info("Deleting order for user_id=%d, order_id=%d", user_id, order_id)
        # Fetch order
        order = await self.order_repo.get_by_id(order_id)
        if not order:
            logger.warning("Delete order failed: order not found for id=%d", order_id)
            raise Exception("Order not found")

        # Ensure user owns the order
        if order.user_id != user_id:
            logger.warning("Delete order failed: unauthorized access by user_id=%d to order_id=%d", user_id, order_id)
            raise Exception("Unauthorized")

        # Delete
        await self.order_repo.delete(order_id)
        logger.info("Order deleted successfully for order_id=%d", order_id)
        return True