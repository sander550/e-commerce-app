import logging
from cart.domain.interfaces.cart_repo import ICartRepository
from cart.domain.entities.cart import Cart

logger = logging.getLogger(__name__)


class GetCartUseCase:
    def __init__(self, cart_repo: ICartRepository):
        self.cart_repo = cart_repo

    async def execute(self, user_id: int) -> Cart:
        logger.info("Fetching cart for user_id=%d", user_id)
        # Load cart from repository
        cart = await self.cart_repo.get_by_user_id(user_id)

        # If no cart exists, return an empty one
        if cart is None:
            logger.info("No cart found for user_id=%d, returning empty cart", user_id)
            return Cart(user_id=user_id, items=[])

        logger.info("Cart retrieved for user_id=%d with %d items", user_id, len(cart.items))
        return cart