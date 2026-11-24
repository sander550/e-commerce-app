import logging
from cart.domain.interfaces.cart_repo import ICartRepository
from cart.domain.entities.cart import Cart
from catalog.domain.interfaces.product_repo import IProductRepository

logger = logging.getLogger(__name__)


class UpdateCartItemQuantityUseCase:
    def __init__(self, cart_repo: ICartRepository, product_repo: IProductRepository):
        self.cart_repo = cart_repo
        self.product_repo = product_repo


    async def execute(self, user_id: int, product_id: int, quantity: int):
        logger.info("Updating cart item quantity for user_id=%d, product_id=%d, quantity=%d", user_id, product_id, quantity)
        # Load cart
        cart = await self.cart_repo.get_by_user_id(user_id)

        # If no cart exists → return empty cart
        if cart is None:
            logger.info("No cart found for user_id=%d, returning empty cart", user_id)
            return Cart(user_id=user_id, items=[])

        # If quantity is zero → remove item
        if quantity <= 0:
            logger.info("Quantity <= 0, removing item for user_id=%d, product_id=%d", user_id, product_id)
            cart.remove_item(product_id)
        else:
            product = await self.product_repo.get_by_id(product_id)
            if product.stock < quantity:
                logger.warning("Not enough stock for user_id=%d, product_id=%d, requested=%d, available=%d", user_id, product_id, quantity, product.stock)
                raise ValueError("Not enough stock")

            cart.update_quantity(product_id, quantity)
            logger.info("Quantity updated for user_id=%d, product_id=%d, new_quantity=%d", user_id, product_id, quantity)

        # Persist changes
        await self.cart_repo.save(cart)

        return cart