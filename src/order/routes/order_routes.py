import logging
from fastapi import APIRouter, Depends, HTTPException
from core.security.dependencies import auth_required
from order.application.use_cases.place_order import PlaceOrderUseCase
from order.application.use_cases.get_order_details import GetOrderDetailsUseCase
from order.application.use_cases.list_user_orders import ListUserOrdersUseCase
from order.application.use_cases.delete_order import DeleteOrderUseCase


from order.application.dto.order_dto import OrderResponseDTO, PlaceOrderDTO

from core.application.use_case_factories.order_factories import (
    get_place_order_use_case,
    get_get_order_details_use_case,
    get_list_user_orders_use_case,
    get_delete_order_use_case
)

router = APIRouter(prefix="/orders", tags=["orders"])
logger = logging.getLogger(__name__)


# ---------------------------------------------------------
# CREATE ORDER FROM CART
# ---------------------------------------------------------
@router.post("/", response_model=OrderResponseDTO)
async def place_order(
    dto: PlaceOrderDTO,
    user=Depends(auth_required),
    use_case: PlaceOrderUseCase = Depends(get_place_order_use_case)
):
    try:
        logger.info("Place order request for user_id=%d", user.id)
        order = await use_case.execute(user.id, dto.shipping_address, dto.delivery_method)
        logger.info("Order placed successfully with id=%d for user_id=%d", order.id, user.id)
        return OrderResponseDTO.from_domain(order)
    except Exception as e:
        logger.error("Place order failed for user_id=%d: %s", user.id, str(e))
        raise HTTPException(400, str(e))


# ---------------------------------------------------------
# LIST USER ORDERS
# ---------------------------------------------------------
@router.get("/list", response_model=list[OrderResponseDTO])
async def list_user_orders(
    user=Depends(auth_required),
    use_case: ListUserOrdersUseCase = Depends(get_list_user_orders_use_case)
):
    try:
        logger.info("Listing orders for user_id=%d", user.id)
        orders = await use_case.execute(user.id)

        logger.info("Returning %d orders for user_id=%d", len(orders), user.id)
        return [OrderResponseDTO.from_domain(o) for o in orders]
    except Exception as e:
        logger.error("List orders failed for user_id=%d: %s", user.id, str(e))
        raise HTTPException(400, str(e))


# ---------------------------------------------------------
# GET ORDER DETAILS
# ---------------------------------------------------------
@router.get("/{order_id}", response_model=OrderResponseDTO)
async def get_order_details(
    order_id: int,
    user=Depends(auth_required),
    use_case: GetOrderDetailsUseCase = Depends(get_get_order_details_use_case)
):
    try:
        logger.info("Fetching order details for user_id=%d, order_id=%d", user.id, order_id)
        order = await use_case.execute(user.id, order_id)
        logger.info("Returning order details for order_id=%d", order_id)
        return OrderResponseDTO.from_domain(order)
    except Exception as e:
        logger.error("Get order details failed for user_id=%d, order_id=%d: %s", user.id, order_id, str(e))
        raise HTTPException(400, str(e))


@router.delete("/{order_id}")
async def delete_order(
    order_id: int,
    user=Depends(auth_required),
    use_case: DeleteOrderUseCase = Depends(get_delete_order_use_case)
):
    try:
        logger.info("Delete order request for user_id=%d, order_id=%d", user.id, order_id)
        return await use_case.execute(user.id, order_id)
    except Exception as e:
        logger.error("Delete order failed for user_id=%d, order_id=%d: %s", user.id, order_id, str(e))
        raise HTTPException(400, str(e))