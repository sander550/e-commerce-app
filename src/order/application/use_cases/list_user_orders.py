import logging
from order.domain.entities.order import Order
from order.domain.interfaces.order_repo import IOrderRepository

logger = logging.getLogger(__name__)


class ListUserOrdersUseCase:
    def __init__(self, order_repo: IOrderRepository):
        self.order_repo = order_repo

    async def execute(self, user_id: int):
        logger.info("Listing orders for user_id=%d", user_id)
        orders = await self.order_repo.list_by_user_id(user_id)
        logger.info("Retrieved %d orders for user_id=%d", len(orders), user_id)
        return orders