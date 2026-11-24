import logging
from cart.domain.interfaces.cart_repo import ICartRepository

logger = logging.getLogger(__name__)


class ClearCartUseCase:
    def __init__(self, cart_repo: ICartRepository):
        self.cart_repo = cart_repo

    async def execute(self, user_id: int) -> None:
        logger.info("Clearing cart for user_id=%d", user_id)
        # If cart does not exist, nothing to clear
        cart = await self.cart_repo.get_by_user_id(user_id)
        if cart is None:
            logger.info("No cart found for user_id=%d, nothing to clear", user_id)
            return

        # Clear items directly in DB
        await self.cart_repo.clear(user_id)
        logger.info("Cart cleared for user_id=%d", user_id)