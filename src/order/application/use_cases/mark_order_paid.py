import logging
from order.domain.interfaces.order_repo import IOrderRepository

logger = logging.getLogger(__name__)


class MarkOrderPaidUseCase:
    def __init__(self, order_repo: IOrderRepository):
        self.order_repo = order_repo

    async def execute(self, order_id: int):
        logger.info("Marking order as paid for order_id=%d", order_id)
        order = await self.order_repo.get_by_id(order_id)
        if not order:
            logger.warning("Mark order paid failed: order not found for id=%d", order_id)
            raise ValueError("Order not found")

        order.status = "paid"

        saved_order = await self.order_repo.save(order)
        logger.info("Order marked as paid for order_id=%d", order_id)
        return saved_order