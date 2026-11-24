import logging
from order.domain.interfaces.order_repo import IOrderRepository

logger = logging.getLogger(__name__)


class DeleteOrderUseCase:
    def __init__(self, order_repo: IOrderRepository):
        self.order_repo = order_repo

    async def execute(self, order_id: int):
        logger.info("Deleting order_id=%d", order_id)
        order = await self.order_repo.get_by_id(order_id)
        if order is None:
            logger.warning("Delete order failed: order not found for id=%d", order_id)
            raise ValueError("Order does not exist")

        await self.order_repo.delete(order_id)
        logger.info("Order deleted successfully for id=%d", order_id)