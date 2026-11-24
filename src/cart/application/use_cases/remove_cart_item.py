import logging
from cart.domain.interfaces.cart_repo import ICartRepository
from cart.domain.entities.cart import Cart

logger = logging.getLogger(__name__)


class RemoveCartItemUseCase:
    def __init__(self, cart_repo: ICartRepository):
        self.cart_repo = cart_repo

    async def execute(self, user_id: int, product_id: int) -> Cart:
        logger.info("Removing item from cart for user_id=%d, product_id=%d", user_id, product_id)
        # Load cart
        cart = await self.cart_repo.get_by_user_id(user_id)

        # If no cart exists → nothing to remove
        if cart is None:
            logger.info("No cart found for user_id=%d, returning empty cart", user_id)
            return Cart(user_id=user_id, items=[])

        # Remove item using domain entity logic
        cart.remove_item(product_id)

        # Persist changes
        await self.cart_repo.save(cart)
        logger.info("Item removed from cart for user_id=%d, product_id=%d", user_id, product_id)

        return cart