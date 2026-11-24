import logging
from order.domain.interfaces.order_repo import IOrderRepository
from order.domain.entities.order import Order

logger = logging.getLogger(__name__)


class UpdateOrderUseCase:
    def __init__(self, order_repo: IOrderRepository):
        self.order_repo = order_repo

    async def execute(
        self,
        order_id: int,
        status: str | None = None,
        shipping_address: str | None = None,
        delivery_method: str | None = None,
    ):
        logger.info("Updating order_id=%d", order_id)
        # Validate order exists
        order = await self.order_repo.get_by_id(order_id)
        if order is None:
            logger.warning("Update order failed: order not found for id=%d", order_id)
            raise ValueError("Order does not exist")

        # Validate status
        if status is not None:
            valid_statuses = [
                "pending",
                "shipped",
                "failed",
                "payed"
            ]
            if status not in valid_statuses:
                logger.warning("Update order failed: invalid status=%s", status)
                raise ValueError("Invalid order status")

        # Validate delivery method
        if delivery_method is not None:
            valid_methods = ["standard", "express", "pickup"]
            if delivery_method not in valid_methods:
                logger.warning("Update order failed: invalid delivery_method=%s", delivery_method)
                raise ValueError("Invalid delivery method")

        # Partial update: any field the admin did not supply (None) keeps its
        # current value instead of being overwritten with null.
        new_order = Order(
            id=order_id,
            status=status if status is not None else order.status,
            shipping_address=(
                shipping_address if shipping_address is not None else order.shipping_address
            ),
            delivery_method=(
                delivery_method if delivery_method is not None else order.delivery_method
            ),

            user_id=order.user_id,
            items=order.items,
            subtotal=order.subtotal,
            tax=order.tax,
            total=order.total,
            created_at=order.created_at,
        )


        # Update fields
        updated = await self.order_repo.save(new_order)
        logger.info("Order updated successfully for id=%d", order_id)
        return updated