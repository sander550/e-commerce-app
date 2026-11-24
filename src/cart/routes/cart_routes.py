import logging
from fastapi import APIRouter, Depends, HTTPException
from core.security.dependencies import auth_required

from cart.application.use_cases.get_cart import GetCartUseCase
from cart.application.use_cases.clear_cart import ClearCartUseCase
from cart.application.use_cases.calculate_cart_totals import CalculateCartTotalsUseCase
from cart.application.use_cases.remove_cart_item import RemoveCartItemUseCase
from cart.application.use_cases.update_cart_item_quantity import UpdateCartItemQuantityUseCase
from cart.application.use_cases.add_item_to_cart import AddItemToCartUseCase

from core.application.use_case_factories.cart_factories import (
    get_add_item_use_case,
    get_remove_item_use_case,
    get_update_quantity_use_case,
    get_clear_cart_use_case,
    get_cart_use_case,
    get_cart_totals_use_case
)

from cart.application.dto.cart_dto import (
    CartResponseDTO,
    CartTotalsResponseDTO,
    AddItemToCartDTO,
    UpdateQuantityDTO
)
router = APIRouter(prefix="/cart", tags=["Cart"])
logger = logging.getLogger(__name__)


# ---------------------------------------------------------
# GET CART
# ---------------------------------------------------------
@router.get("/", response_model=CartResponseDTO)
async def get_cart(
    user=Depends(auth_required),
    use_case: GetCartUseCase = Depends(get_cart_use_case)
):
    try:
        logger.info("Get cart request for user_id=%d", user.id)
        cart = await use_case.execute(user.id)
        logger.info("Returning cart for user_id=%d with %d items", user.id, len(cart.items))
        return CartResponseDTO.from_domain(cart)
    except Exception as e:

        logger.error("Get cart failed for user_id=%d: %s", user.id, str(e))
        raise HTTPException(400, str(e))


# ---------------------------------------------------------
# ADD ITEM TO CART
# ---------------------------------------------------------
@router.post("/add", response_model=CartResponseDTO)
async def add_item(
    dto: AddItemToCartDTO,
    user=Depends(auth_required),
    use_case: AddItemToCartUseCase = Depends(get_add_item_use_case)
):
    try:
        logger.info("Add item request for user_id=%d, product_id=%d, quantity=%d", user.id, dto.product_id, dto.quantity)
        cart = await use_case.execute(
            user_id=user.id,
            product_id=dto.product_id,
            quantity=dto.quantity
        )

        logger.info("Item added to cart for user_id=%d", user.id)
        return CartResponseDTO.from_domain(cart)
    except Exception as e:
        logger.error("Add item failed for user_id=%d: %s", user.id, str(e))
        raise HTTPException(400, str(e))


# ---------------------------------------------------------
# REMOVE ITEM FROM CART
# ---------------------------------------------------------
@router.delete("/item/{product_id}", response_model=CartResponseDTO)
async def remove_item(
    product_id: int,
    user=Depends(auth_required),
    use_case: RemoveCartItemUseCase = Depends(get_remove_item_use_case)
):
    try:
        logger.info("Remove item request for user_id=%d, product_id=%d", user.id, product_id)
        cart = await use_case.execute(user.id, product_id)
        logger.info("Item removed from cart for user_id=%d", user.id)
        return CartResponseDTO.from_domain(cart)
    except Exception as e:
        logger.error("Remove item failed for user_id=%d: %s", user.id, str(e))
        raise HTTPException(400, str(e))


# ---------------------------------------------------------
# UPDATE ITEM QUANTITY
# ---------------------------------------------------------
@router.put("/item/{product_id}", response_model=CartResponseDTO)
async def update_item_quantity(
    product_id: int,
    dto: UpdateQuantityDTO,
    user=Depends(auth_required),
    use_case: UpdateCartItemQuantityUseCase = Depends(get_update_quantity_use_case)
):
    try:
        logger.info("Update quantity request for user_id=%d, product_id=%d, quantity=%d", user.id, product_id, dto.quantity)
        cart = await use_case.execute(
            user_id=user.id,
            product_id=product_id,
            quantity=dto.quantity
        )
        logger.info("Quantity updated for user_id=%d", user.id)
        return CartResponseDTO.from_domain(cart)
    except Exception as e:
        logger.error("Update quantity failed for user_id=%d: %s", user.id, str(e))
        raise HTTPException(400, str(e))


# ---------------------------------------------------------
# CLEAR CART
# ---------------------------------------------------------
@router.post("/clear")
async def clear_cart(
    user=Depends(auth_required),
    use_case: ClearCartUseCase = Depends(get_clear_cart_use_case)
):
    try:
        logger.info("Clear cart request for user_id=%d", user.id)
        await use_case.execute(user.id)
        logger.info("Cart cleared for user_id=%d", user.id)
        return {"message": "Cart cleared"}
    except Exception as e:
        logger.error("Clear cart failed for user_id=%d: %s", user.id, str(e))
        raise HTTPException(400, str(e))


# ---------------------------------------------------------
# CART TOTALS
# ---------------------------------------------------------
@router.get("/totals", response_model=CartTotalsResponseDTO)
async def get_cart_totals(
    user=Depends(auth_required),
    use_case: CalculateCartTotalsUseCase = Depends(get_cart_totals_use_case)
):
    try:
        logger.info("Get cart totals request for user_id=%d", user.id)
        totals = await use_case.execute(user.id)
        logger.info("Returning cart totals for user_id=%d: subtotal=%.2f, total=%.2f", user.id, totals.subtotal, totals.total)
        return CartTotalsResponseDTO.from_domain(totals)
    except Exception as e:
        logger.error("Get cart totals failed for user_id=%d: %s", user.id, str(e))
        raise HTTPException(400, str(e))