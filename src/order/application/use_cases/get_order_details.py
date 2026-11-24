import logging
from order.domain.entities.order import Order
from order.domain.interfaces.order_repo import IOrderRepository

logger = logging.getLogger(__name__)


class GetOrderDetailsUseCase:
    def __init__(self, order_repo: IOrderRepository):
        self.order_repo = order_repo

    async def execute(self, user_id: int, order_id: int) -> Order:
        logger.info("Fetching order details for user_id=%d, order_id=%d", user_id, order_id)
        # 1. Load order
        order = await self.order_repo.get_by_id(order_id)
        if not order:
            logger.warning("Order not found for id=%d", order_id)
            raise ValueError("Order not found")

        # 2. Ensure user owns the order
        if order.user_id != user_id:
            logger.warning("Access denied: user_id=%d attempted to access order_id=%d owned by user_id=%d", user_id, order_id, order.user_id)
            raise PermissionError("You do not have access to this order")

        # 3. Return domain order
        logger.info("Order details retrieved for order_id=%d", order_id)
        return order